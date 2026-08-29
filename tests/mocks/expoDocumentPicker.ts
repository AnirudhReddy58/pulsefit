// Stand-in for expo-document-picker. Tests queue the result the picker
// should return before triggering an import.

type PickResult = { canceled: true } | { canceled: false; assets: { uri: string }[] };

let nextResult: PickResult = { canceled: true };

export async function getDocumentAsync(_options?: any): Promise<PickResult> {
  return nextResult;
}

export function __setNextResult(result: PickResult): void {
  nextResult = result;
}

export function __reset(): void {
  nextResult = { canceled: true };
}
