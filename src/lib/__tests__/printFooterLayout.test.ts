import { describe, expect, it } from 'vitest'
import { footerAlignments } from '@/lib/printFooterLayout'

describe('footerAlignments', () => {
  it('returns nothing for 0 items and left for a single item', () => {
    expect(footerAlignments(0)).toEqual([])
    expect(footerAlignments(1)).toEqual(['left'])
  })

  it('handles two and three items', () => {
    expect(footerAlignments(2)).toEqual(['left', 'right'])
    expect(footerAlignments(3)).toEqual(['left', 'center', 'right'])
  })

  it('handles four, five and six items', () => {
    expect(footerAlignments(4)).toEqual(['left', 'left', 'right', 'right'])
    expect(footerAlignments(5)).toEqual(['left', 'left', 'center', 'right', 'right'])
    expect(footerAlignments(6)).toEqual(['left', 'left', 'left', 'right', 'right', 'right'])
  })
})
