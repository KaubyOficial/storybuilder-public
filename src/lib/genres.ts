export const GENRE_PRESETS = [
  'Romance',
  'Fantasia',
  'Ficção Científica',
  'Mistério',
  'Suspense',
  'Terror',
  'Drama',
  'Aventura',
  'Histórico',
  'Distopia',
  'Realismo Mágico',
  'Literário',
] as const;

export type GenrePreset = (typeof GENRE_PRESETS)[number];
