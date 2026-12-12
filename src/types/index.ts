export type Project = {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  metadata: {
    genre: string;
    themes: string[];
    premise: string;
    synopsis: string;
    targetWordCount?: number;
  };
};

export type Character = {
  id: string;
  projectId: string;
  name: string;
  role: 'protagonist' | 'antagonist' | 'supporting' | 'minor';
  description: string;
  arc: string;
  color: string;
};

export type McGuffin = {
  id: string;
  projectId: string;
  name: string;
  description: string;
  significance: string;
};

export type Chapter = {
  id: string;
  projectId: string;
  order: number;
  title: string;
};

export type DocumentEntity = {
  chapterId: string;
  content: object;
  wordCount: number;
};

export type DocumentHistoryEntry = {
  id: string;
  chapterId: string;
  /** ISO timestamp the snapshot was taken. */
  createdAt: string;
  /** Frozen copy of the ProseMirror doc at snapshot time. */
  content: object;
  wordCount: number;
};

export type Scene = {
  id: string;
  projectId: string;
  chapterId?: string;
  order: number;
  title: string;
  whatHappens: string;
  objective: string;
  context: string;
  charactersPresent: string[];
  mcguffinLocations: Array<{ mcguffinId: string; location: string }>;
  /**
   * Start of the scene's region inside a chapter. Kept named `textAnchor` (not
   * `startAnchor`) for backwards compatibility with data and the many code
   * paths that already read it.
   */
  textAnchor?: TextAnchor;
  /**
   * End of the scene's region. When absent, the scene occupies a single block
   * (`textAnchor`) — this is how every pre-region scene reads, so no migration
   * is needed. Must live in the same chapter as `textAnchor`.
   */
  textAnchorEnd?: TextAnchor;
};

export type TextAnchor = { chapterId: string; blockId: string };

export type Arc = {
  id: string;
  projectId: string;
  type: 'main' | 'subplot';
  name: string;
  startSceneId?: string;
  endSceneId?: string;
  startAnchor?: TextAnchor;
  endAnchor?: TextAnchor;
  color: string;
  description: string;
};

export type OpenLoop = {
  id: string;
  projectId: string;
  name: string;
  introducedSceneId: string;
  resolvedSceneId?: string;
  introducedAnchor?: TextAnchor;
  resolvedAnchor?: TextAnchor;
  description: string;
};

export type ColorTag = {
  id: string;
  projectId: string;
  label: string;
  color: string;
  shortcut?: string;
  description?: string;
};

export type Annotation = {
  id: string;
  projectId: string;
  chapterId: string;
  // Anchor of the START block + offset within that block's content.
  blockId: string;
  rangeFrom: number;
  rangeTo: number;
  // When set, the annotation spans multiple top-level blocks and ends at
  // `endRangeTo` inside `endBlockId`. `rangeTo` is then ignored.
  endBlockId?: string;
  endRangeTo?: number;
  colorTagId: string;
  note?: string;
};

export type WorldPage = {
  id: string;
  projectId: string;
  order: number;
  title: string;
  content: object;
};
