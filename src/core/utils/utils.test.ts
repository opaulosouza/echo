import { describe, expect, it } from 'vitest'
import { isAppError } from '../domain/errors'
import { chunk } from './chunk'
import { sleep } from './sleep'
import { decodeHtmlEntities, normalizeName, truncate } from './text'

describe('chunk', () => {
  it('splits items into batches of the given size', () => {
    expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]])
  })

  it('returns no batches for an empty list', () => {
    expect(chunk([], 40)).toEqual([])
  })

  it('rejects invalid sizes', () => {
    expect(() => chunk([1], 0)).toThrow(RangeError)
    expect(() => chunk([1], 1.5)).toThrow(RangeError)
  })
})

describe('decodeHtmlEntities', () => {
  it('decodes named, decimal and hex entities', () => {
    expect(decodeHtmlEntities('Rock &amp; Roll &#x27;n&#39; &quot;more&quot;')).toBe(
      `Rock & Roll 'n' "more"`,
    )
  })

  it('keeps unknown entities untouched', () => {
    expect(decodeHtmlEntities('&unknown; &#xZZ;')).toBe('&unknown; &#xZZ;')
  })

  it('keeps out-of-range code points untouched', () => {
    expect(decodeHtmlEntities('&#99999999;')).toBe('&#99999999;')
  })
})

describe('truncate', () => {
  it('keeps short values', () => {
    expect(truncate('abc', 5)).toBe('abc')
  })

  it('cuts long values with an ellipsis within the limit', () => {
    const result = truncate('a'.repeat(310), 300)
    expect(Array.from(result)).toHaveLength(300)
    expect(result.endsWith('…')).toBe(true)
  })

  it('does not split surrogate pairs', () => {
    expect(truncate('🎵🎵🎵🎵', 3)).toBe('🎵🎵…')
  })
})

describe('normalizeName', () => {
  it('ignores case and surrounding spaces', () => {
    expect(normalizeName('  Road Trip ')).toBe(normalizeName('road trip'))
  })
})

describe('sleep', () => {
  it('resolves after the delay', async () => {
    await expect(sleep(1)).resolves.toBeUndefined()
  })

  it('rejects with ABORTED when the signal fires', async () => {
    const controller = new AbortController()
    const pending = sleep(10_000, controller.signal)
    controller.abort()
    await expect(pending).rejects.toSatisfy((error) => isAppError(error, 'ABORTED'))
  })

  it('rejects immediately when already aborted', async () => {
    await expect(sleep(10, AbortSignal.abort())).rejects.toSatisfy((error) =>
      isAppError(error, 'ABORTED'),
    )
  })
})
