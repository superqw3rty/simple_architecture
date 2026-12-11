export function parseTtl(value: string | undefined, fallback: number): number {
  if (!value) {
    return fallback;
  }

  const seconds = Number(value);
  return Number.isSafeInteger(seconds) && seconds > 0 ? seconds : fallback;
}
