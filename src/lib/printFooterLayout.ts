export type FooterAlignment = 'left' | 'center' | 'right'

/**
 * Alignment for each print footer column. With n items, the first floor(n/2)
 * are left-aligned, the last floor(n/2) right-aligned, and the middle item of
 * an odd count greater than one is centered. A single item is left-aligned.
 */
export function footerAlignments(count: number): FooterAlignment[] {
  const half = Math.floor(count / 2)
  return Array.from({ length: count }, (_, i) => {
    if (i < half) return 'left'
    if (i >= count - half) return 'right'
    return count === 1 ? 'left' : 'center'
  })
}
