import { db } from '@/db/schema';
import type {
  Annotation,
  Arc,
  Chapter,
  Character,
  ColorTag,
  DocumentEntity,
  McGuffin,
  OpenLoop,
  Project,
  Scene,
  WorldPage,
} from '@/types';
import { BaseRepo } from './baseRepo';

export const projectsRepo = new BaseRepo<Project>(db.projects);
export const charactersRepo = new BaseRepo<Character>(db.characters);
export const mcguffinsRepo = new BaseRepo<McGuffin>(db.mcguffins);
export const chaptersRepo = new BaseRepo<Chapter>(db.chapters);
export const documentsRepo = new BaseRepo<DocumentEntity>(db.documents);
export const scenesRepo = new BaseRepo<Scene>(db.scenes);
export const arcsRepo = new BaseRepo<Arc>(db.arcs);
export const openLoopsRepo = new BaseRepo<OpenLoop>(db.openLoops);
export const colorTagsRepo = new BaseRepo<ColorTag>(db.colorTags);
export const annotationsRepo = new BaseRepo<Annotation>(db.annotations);
export const worldPagesRepo = new BaseRepo<WorldPage>(db.worldPages);
