import { saveFileInArtifact, saveFileOnWeb, type SaveFile } from './files.ts';

export { copyText, type SaveFileResult } from './files.ts';
export { loadText, saveText, watchStorage } from './storage.ts';

export const saveFile: SaveFile =
  import.meta.env.MODE === 'artifact' ? saveFileInArtifact : saveFileOnWeb;

/** Where "All tools" goes. On the site it stays on the same host, so it also works locally. */
export const homeUrl = (siteUrl: string): string =>
  import.meta.env.MODE === 'artifact' ? siteUrl : '/';
