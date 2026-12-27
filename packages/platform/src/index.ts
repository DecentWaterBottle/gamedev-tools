import { saveFileInArtifact, saveFileOnWeb, type SaveFile } from './files.ts';

export { copyText, type SaveFileResult } from './files.ts';
export { loadText, saveText } from './storage.ts';

export const saveFile: SaveFile =
  import.meta.env.MODE === 'artifact' ? saveFileInArtifact : saveFileOnWeb;
