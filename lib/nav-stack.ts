/** In-app pages visited since the last full load, so back links know whether there is anywhere to go back to. */
const stack: string[] = []

export function trackPath(path: string) {
  if (stack[stack.length - 1] === path) return
  if (stack[stack.length - 2] === path) stack.pop()
  else stack.push(path)
}

export const canGoBack = () => stack.length > 1
