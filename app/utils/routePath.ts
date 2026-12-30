export function normalizeRoutePath(path: string): string {
  return path.replace(/\/+$/, '') || '/'
}
