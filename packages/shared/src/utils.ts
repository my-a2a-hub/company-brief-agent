export function asLine(value: unknown) {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() || null : null
}
