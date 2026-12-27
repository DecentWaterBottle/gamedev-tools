export type SaveFileResult = 'saved' | 'declined' | 'unavailable';
export type SaveFile = (filename: string, text: string) => Promise<SaveFileResult>;

export const saveFileOnWeb: SaveFile = (filename, text) => {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  // Some browsers read the file after the click has finished.
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 10_000);
  return Promise.resolve('saved');
};

interface Downloads {
  save: (file: { filename: string; data: string }) => Promise<unknown>;
}

declare global {
  interface Window {
    claude?: { use?: (capability: 'downloads') => Promise<Downloads | null> };
  }
}

/** Artifacts can't start downloads. They ask Claude to, and the viewer can say no. */
export const saveFileInArtifact: SaveFile = async (filename, text) => {
  try {
    const downloads = await window.claude?.use?.('downloads');
    if (!downloads) return 'unavailable';
    await downloads.save({ filename, data: text });
    return 'saved';
  } catch (error) {
    const declined = error instanceof Object && 'code' in error && error.code === 'declined';
    return declined ? 'declined' : 'unavailable';
  }
};

/** Returns whether it was copied. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
