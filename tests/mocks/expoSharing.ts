// Stand-in for expo-sharing. Records what would have been shared so tests
// can assert the export actually handed off a file.

let available = true;
const shared: { uri: string; options: any }[] = [];

export async function isAvailableAsync(): Promise<boolean> {
  return available;
}

export async function shareAsync(uri: string, options?: any): Promise<void> {
  shared.push({ uri, options });
}

export function __setAvailable(next: boolean): void {
  available = next;
}

export function __shared(): { uri: string; options: any }[] {
  return shared;
}

export function __reset(): void {
  available = true;
  shared.length = 0;
}
