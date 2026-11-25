const palette = [
  '#3E4F6E',
  '#7A4A33',
  '#2F6B67',
  '#6E6A3A',
  '#6B3A5E',
  '#5A4C2E',
  '#3F3566',
  '#7A3B3B',
  '#33586E',
  '#7A5E2E',
  '#3A4A55',
  '#4E3A2E',
] as const

function hash(value: string): number {
  let result = 0
  for (let index = 0; index < value.length; index += 1) {
    result = (result * 31 + value.charCodeAt(index)) >>> 0
  }
  return result
}

export function coverColor(seed: string): string {
  return palette[hash(seed) % palette.length] ?? palette[0]
}

export function coverLetter(name: string): string {
  const letter = Array.from(name.trim()).find((character) => /\p{L}|\p{N}/u.test(character))
  return (letter ?? '♪').toUpperCase()
}
