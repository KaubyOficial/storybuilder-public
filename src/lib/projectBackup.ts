import { exportProject, type ProjectExport } from './projectExport';

const BACKUP_PREFIX = 'sb:backup:';
const MAX_BACKUPS_PER_PROJECT = 5;
const MAX_BACKUP_BYTES = 4 * 1024 * 1024; // ~4MB ceiling per snapshot

export type BackupRecord = {
  /** localStorage key */
  key: string;
  projectId: string;
  projectTitle: string;
  createdAt: string;
  sizeBytes: number;
};

/**
 * Internal: get all backup keys for a given projectId, sorted oldest-first.
 */
function listBackupKeys(projectId?: string): string[] {
  const out: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (!k || !k.startsWith(BACKUP_PREFIX)) continue;
    if (projectId) {
      const parts = k.slice(BACKUP_PREFIX.length).split(':');
      if (parts[0] !== projectId) continue;
    }
    out.push(k);
  }
  // Keys end with ":<timestamp>" — timestamp is ms since epoch, sortable lex.
  return out.sort();
}

/**
 * Take a fresh snapshot of a project and persist it in localStorage. Quota
 * guard: if the serialized payload is >4MB, we skip (returning null) so we
 * don't blow up the 5-10MB localStorage budget. Caller decides whether to
 * surface a warning to the user.
 */
export async function createBackup(
  projectId: string,
): Promise<{ ok: true; record: BackupRecord } | { ok: false; reason: 'too-large' | 'quota' }> {
  const snap = await exportProject(projectId);
  const json = JSON.stringify(snap);
  const sizeBytes = new Blob([json]).size;
  if (sizeBytes > MAX_BACKUP_BYTES) {
    return { ok: false, reason: 'too-large' };
  }
  const ts = Date.now();
  const key = `${BACKUP_PREFIX}${projectId}:${ts}`;
  try {
    localStorage.setItem(key, json);
  } catch {
    // QuotaExceededError or similar — purge oldest of this project and retry.
    purgeProject(projectId, 0);
    try {
      localStorage.setItem(key, json);
    } catch {
      return { ok: false, reason: 'quota' };
    }
  }
  purgeProject(projectId, MAX_BACKUPS_PER_PROJECT);
  return {
    ok: true,
    record: {
      key,
      projectId,
      projectTitle: snap.project.title,
      createdAt: new Date(ts).toISOString(),
      sizeBytes,
    },
  };
}

/**
 * Drop oldest backups for a project until at most `keep` remain. Pass 0 to
 * clear all of them (used by the quota-recovery path).
 */
function purgeProject(projectId: string, keep: number): void {
  const keys = listBackupKeys(projectId);
  const toDrop = Math.max(0, keys.length - keep);
  for (let i = 0; i < toDrop; i++) {
    localStorage.removeItem(keys[i]);
  }
}

/**
 * List all backups, newest-first. Reads metadata from each snapshot but the
 * payload itself is kept in localStorage.
 */
export function listBackups(): BackupRecord[] {
  const out: BackupRecord[] = [];
  for (const key of listBackupKeys()) {
    const raw = localStorage.getItem(key);
    if (!raw) continue;
    const sizeBytes = new Blob([raw]).size;
    let projectTitle = '(sem título)';
    let projectId = '';
    let createdAt = '';
    try {
      const parsed = JSON.parse(raw) as ProjectExport;
      projectTitle = parsed.project.title;
      projectId = parsed.project.id;
      createdAt = parsed.exportedAt;
    } catch {
      // ignore — fall through with defaults
    }
    if (!createdAt) {
      const ts = Number(key.split(':').at(-1));
      createdAt = Number.isFinite(ts) ? new Date(ts).toISOString() : '';
    }
    out.push({ key, projectId, projectTitle, createdAt, sizeBytes });
  }
  return out.reverse();
}

export function readBackup(key: string): ProjectExport | null {
  const raw = localStorage.getItem(key);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as ProjectExport;
  } catch {
    return null;
  }
}

export function deleteBackup(key: string): void {
  localStorage.removeItem(key);
}

export type BackupDiff = {
  chapters: { before: number; after: number };
  scenes: { before: number; after: number };
  characters: { before: number; after: number };
  words: { before: number; after: number };
};

/**
 * Compare a backup snapshot against the current state of the project on
 * disk. Used by the restore preview so the user sees what they're about to
 * overwrite.
 */
export async function diffBackupAgainstCurrent(snap: ProjectExport): Promise<BackupDiff> {
  const current = await exportProject(snap.project.id).catch(() => null);
  const wordCountOf = (doc: { content: unknown } | undefined): number => {
    if (!doc) return 0;
    const text = JSON.stringify(doc.content);
    return text.split(/\s+/).filter(Boolean).length;
  };
  const totalWords = (exp: ProjectExport | null) => {
    if (!exp) return 0;
    return exp.documents.reduce(
      (acc, d) => acc + wordCountOf(d as unknown as { content: unknown }),
      0,
    );
  };
  return {
    chapters: { before: current?.chapters.length ?? 0, after: snap.chapters.length },
    scenes: { before: current?.scenes.length ?? 0, after: snap.scenes.length },
    characters: { before: current?.characters.length ?? 0, after: snap.characters.length },
    words: { before: totalWords(current), after: totalWords(snap) },
  };
}

export const BACKUP_INTERVAL_MS = 60 * 60 * 1000; // 1h default
export { MAX_BACKUPS_PER_PROJECT, MAX_BACKUP_BYTES };
