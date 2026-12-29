// Browser storage can be missing, full or blocked, so every call is allowed to fail.

export function loadText(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** Changes made in another tab arrive as storage events. Returns how to stop listening. */
export function watchStorage(onChange: () => void) {
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener('storage', onChange);
  };
}

/** Returns whether it was saved. */
export function saveText(key: string, text: string): boolean {
  try {
    localStorage.setItem(key, text);
    return true;
  } catch {
    return false;
  }
}
