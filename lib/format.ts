/** Appends the respectful address "bhai" (lower case, no space) to a person's first name
 * wherever it's shown on screen — "Hansaj Parmar" reads as "Hansajbhai Parmar", "Hansaj" alone
 * as "Hansajbhai" — display only, never written back to displayName/username, which stay
 * exactly as the member set them. */
export function withBhai(name: string): string {
  const [first, ...rest] = name.trim().split(' ')
  if (!first) return name
  return [`${first}bhai`, ...rest].join(' ')
}
