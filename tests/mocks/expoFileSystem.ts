// In-memory stand-in for the expo-file-system/legacy surface the storage
// layer uses: the two well-known directories, string read/write with an
// optional base64 encoding, plus the directory/copy/delete calls that the
// progress-photo code leans on.
//
// File contents are held as plain strings. A base64 read encodes them on the
// way out and a base64 write decodes on the way in, so a photo that goes
// out through exportBackup() and comes back through importBackup() lands on
// disk byte-identical -- which is the property the backup tests care about.

const files = new Map<string, string>();
const directories = new Set<string>();

export const cacheDirectory = 'file:///mock-cache/';
export const documentDirectory = 'file:///mock-documents/';

// The sandbox roots always exist on a real device; everything below them has
// to be created first, so that a missing makeDirectoryAsync() shows up as a
// failed write here rather than passing silently.
const ROOTS = [cacheDirectory, documentDirectory];

interface Options {
  encoding?: string;
}

function parentOf(uri: string): string {
  const trimmed = uri.endsWith('/') ? uri.slice(0, -1) : uri;
  const cut = trimmed.lastIndexOf('/');
  return cut === -1 ? '' : trimmed.slice(0, cut + 1);
}

function dirExists(uri: string): boolean {
  return ROOTS.includes(uri) || directories.has(uri);
}

function decodeBase64(value: string): string {
  // Node's Buffer quietly discards junk instead of rejecting it, so screen
  // the input first -- the native module refuses malformed base64, and a
  // mock that accepted it would hide exactly that failure path.
  if (!/^[A-Za-z0-9+/\r\n]*={0,2}$/.test(value) || value.replace(/[\r\n=]/g, '').length % 4 === 1) {
    throw new Error('Invalid base64 string');
  }
  return Buffer.from(value, 'base64').toString('utf8');
}

export async function writeAsStringAsync(uri: string, contents: string, options?: Options): Promise<void> {
  const parent = parentOf(uri);
  if (!dirExists(parent)) {
    throw new Error(`Directory does not exist: ${parent}`);
  }
  files.set(uri, options?.encoding === 'base64' ? decodeBase64(contents) : contents);
}

export async function readAsStringAsync(uri: string, options?: Options): Promise<string> {
  if (!files.has(uri)) throw new Error(`File does not exist: ${uri}`);
  const contents = files.get(uri) as string;
  return options?.encoding === 'base64' ? Buffer.from(contents, 'utf8').toString('base64') : contents;
}

export async function getInfoAsync(uri: string): Promise<{ exists: boolean; uri: string; isDirectory: boolean; size?: number }> {
  if (files.has(uri)) {
    return { exists: true, uri, isDirectory: false, size: (files.get(uri) as string).length };
  }
  if (dirExists(uri)) {
    return { exists: true, uri, isDirectory: true };
  }
  return { exists: false, uri, isDirectory: false };
}

export async function makeDirectoryAsync(uri: string, options?: { intermediates?: boolean }): Promise<void> {
  const dir = uri.endsWith('/') ? uri : `${uri}/`;
  if (!options?.intermediates && !dirExists(parentOf(dir))) {
    throw new Error(`Directory does not exist: ${parentOf(dir)}`);
  }
  directories.add(dir);
}

export async function copyAsync({ from, to }: { from: string; to: string }): Promise<void> {
  if (!files.has(from)) throw new Error(`File does not exist: ${from}`);
  if (!dirExists(parentOf(to))) throw new Error(`Directory does not exist: ${parentOf(to)}`);
  files.set(to, files.get(from) as string);
}

export async function deleteAsync(uri: string, options?: { idempotent?: boolean }): Promise<void> {
  if (files.delete(uri)) return;

  if (dirExists(uri)) {
    directories.delete(uri);
    for (const key of [...files.keys()]) {
      if (key.startsWith(uri)) files.delete(key);
    }
    return;
  }

  if (!options?.idempotent) throw new Error(`File does not exist: ${uri}`);
}

/**
 * Places a file as if it were already on disk, creating its directories.
 *
 * Tests use this to stand in for a photo the user took on a previous run --
 * the JPG exists, but nothing in the test created it through copyAsync().
 */
export function __seedFile(uri: string, contents: string): void {
  let dir = parentOf(uri);
  while (dir && !ROOTS.includes(dir)) {
    directories.add(dir);
    dir = parentOf(dir);
  }
  files.set(uri, contents);
}

export function __reset(): void {
  files.clear();
  directories.clear();
}

export function __files(): Map<string, string> {
  return files;
}

export function __directories(): Set<string> {
  return directories;
}
