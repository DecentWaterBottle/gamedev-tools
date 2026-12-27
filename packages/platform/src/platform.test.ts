// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { saveFileInArtifact } from './files.ts';
import { loadText, saveText } from './storage.ts';

afterEach(() => {
  vi.restoreAllMocks();
  delete window.claude;
});

describe('storage', () => {
  it('returns what was saved', () => {
    expect(loadText('missing')).toBeNull();
    expect(saveText('key', 'value')).toBe(true);
    expect(loadText('key')).toBe('value');
  });

  it('carries on when storage is blocked', () => {
    const blocked = () => {
      throw new Error('blocked');
    };
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked);
    expect(loadText('key')).toBeNull();
    expect(saveText('key', 'value')).toBe(false);
  });
});

describe('saving a file in an artifact', () => {
  const withSave = (save: () => Promise<unknown>) => {
    window.claude = { use: () => Promise.resolve({ save }) };
  };

  it('asks Claude to save it', async () => {
    const save = vi.fn(() => Promise.resolve({ status: 'saved' }));
    withSave(save);
    expect(await saveFileInArtifact('a.json', '{}')).toBe('saved');
    expect(save).toHaveBeenCalledExactlyOnceWith({ filename: 'a.json', data: '{}' });
  });

  it('says when the viewer declined', async () => {
    withSave(() => Promise.reject(Object.assign(new Error('no'), { code: 'declined' })));
    expect(await saveFileInArtifact('a.json', '{}')).toBe('declined');
  });

  it('says when it is not available', async () => {
    expect(await saveFileInArtifact('a.json', '{}')).toBe('unavailable');
    window.claude = { use: () => Promise.resolve(null) };
    expect(await saveFileInArtifact('a.json', '{}')).toBe('unavailable');
    withSave(() => Promise.reject(new Error('broken')));
    expect(await saveFileInArtifact('a.json', '{}')).toBe('unavailable');
  });
});
