import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, within } from '@testing-library/react'

// Composition test: real RecipeDetail inside the cookbook print route, so the
// footer row (one grid column per footer item, with `#N` printFooter as the
// last column, aligned by position) is exercised end to end. Other cookbook print tests mock RecipeDetail.

vi.mock('@tanstack/react-router', async () => {
  const { createRouterMock } = await import('@/test-helpers/mocks')
  return createRouterMock({ params: { cookbookId: 'cb1' }, search: { displayonly: '1' } })
})

vi.mock('@/components/ui/Breadcrumb', () => ({ default: () => null }))
vi.mock('@/components/ui/PrintButton', () => ({ default: () => null }))

type MockAuthState = {
  session: { user: Record<string, unknown> } | null
  isPending: boolean
  isLoggedIn: boolean
  userId: string | null
}
const mockUseAuth = vi.fn<() => MockAuthState>()
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => mockUseAuth() }))

const mockUseQuery = vi.fn()
vi.mock('@tanstack/react-query', () => ({
  useQuery: (...args: unknown[]) => mockUseQuery(...args),
}))

vi.mock('@/lib/trpc', () => ({
  trpc: {
    cookbooks: {
      printById: {
        queryOptions: ({ id }: { id: string }) => ({ queryKey: ['cookbooks', 'printById', id] }),
      },
    },
  },
}))

import { CookbookPrintPage } from '@/routes/cookbooks.$cookbookId_.print'

function makeRecipe(id: string, index: number, overrides: Record<string, unknown> = {}) {
  return {
    id,
    userId: 'u1',
    name: `Recipe ${index + 1}`,
    ingredients: 'Flour',
    instructions: 'Mix',
    notes: null,
    servings: 4,
    prepTime: 15,
    cookTime: 30,
    difficulty: 'medium',
    classificationName: 'Soups',
    orderIndex: index,
    chapterId: null,
    ...overrides,
  }
}

const printData = (recipes: ReturnType<typeof makeRecipe>[]) => ({
  name: 'My Cookbook',
  description: null,
  chapters: [],
  recipes,
})

function renderPrint(user: Record<string, unknown>, recipes: ReturnType<typeof makeRecipe>[]) {
  signedInWith(user)
  mockUseQuery.mockReturnValue({ isLoading: false, data: printData(recipes) })
  return render(<CookbookPrintPage />).container
}

function signedInWith(user: Record<string, unknown>) {
  mockUseAuth.mockReturnValue({
    session: { user: { id: 'u1', ...user } },
    isPending: false,
    isLoggedIn: true,
    userId: 'u1',
  })
}

describe('CookbookPrintPage — footer row composition with the real RecipeDetail', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockUseAuth.mockReturnValue({ session: null, isPending: false, isLoggedIn: false, userId: null })
  })

  it('puts footer items and #N in a single footer row', () => {
    const container = renderPrint({ printCategory: 'footer', printServings: 'footer' }, [makeRecipe('r1', 0)])

    const rows = container.querySelectorAll<HTMLElement>('[data-testid="print-footer-row"]')
    expect(rows).toHaveLength(1)
    const row = within(rows[0])
    const cells = row.getAllByTestId('print-footer-item')
    expect(cells.map((c) => c.textContent)).toEqual(['Serves: 4', 'Soups', '#1'])
    expect(cells.map((c) => c.className.match(/text-(left|center|right)/)?.[0])).toEqual(['text-left', 'text-center', 'text-right'])
    expect(rows[0].style.gridTemplateColumns).toBe('repeat(3, 1fr)')
    expect(row.getByTestId('cookbook-recipe-position-label')).toHaveTextContent('#1')
  })

  it('renders only #N in the footer row when every element is none', () => {
    const container = renderPrint({
      printCategory: 'none',
      printDifficulty: 'none',
      printServings: 'none',
      printPrepTime: 'none',
      printCookTime: 'none',
    }, [makeRecipe('r1', 0)])

    const row = container.querySelector<HTMLElement>('[data-testid="print-footer-row"]')
    expect(row).not.toBeNull()
    const cells = within(row!).getAllByTestId('print-footer-item')
    expect(cells).toHaveLength(1)
    expect(cells[0]).toHaveTextContent(/^#1$/)
    expect(cells[0]).toHaveClass('text-left')
  })

  it('renders exactly one footer row per recipe, each with its own #N', () => {
    const container = renderPrint({ printCategory: 'footer' }, [makeRecipe('r1', 0), makeRecipe('r2', 1), makeRecipe('r3', 2)])

    const sections = Array.from(container.querySelectorAll<HTMLElement>('.cookbook-recipe-section'))
    expect(sections).toHaveLength(3)
    sections.forEach((section, i) => {
      const rows = section.querySelectorAll('[data-testid="print-footer-row"]')
      expect(rows).toHaveLength(1)
      expect(rows[0]).toHaveTextContent(new RegExp(`#${i + 1}$`))
    })
    expect(container.querySelectorAll('[data-testid="print-footer-row"]')).toHaveLength(3)
  })

  it('keeps header items out of the footer row', () => {
    const container = renderPrint({ printCategory: 'footer', printPrepTime: 'header' }, [makeRecipe('r1', 0)])

    expect(container.querySelector('[data-testid="print-meta-line"]')).toHaveTextContent('Prep: 15m')
    expect(container.querySelector('[data-testid="print-footer-row"]')).not.toHaveTextContent('Prep:')
  })
})
