import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'

vi.mock('@tanstack/react-router', async () => {
  const { createRouterMock } = await import('@/test-helpers/mocks')
  return createRouterMock({ params: { recipeId: 'r1' } })
})

const mockPageLayout = vi.fn()
vi.mock('@/components/layout/PageLayout', () => ({
  default: ({ children, role }: { children: React.ReactNode; role?: string }) => {
    mockPageLayout({ role })
    return <div>{children}</div>
  },
}))

const mockRecipeDetail = vi.fn()
vi.mock('@/components/recipes/RecipeDetail', () => ({
  default: (props: RecipeDetailProps) => {
    mockRecipeDetail(props)
    return (
      <div>
        {props.actions}
        <div data-testid="personal-note">{props.personalNote ?? 'null'}</div>
      </div>
    )
  },
}))
vi.mock('@/components/recipes/RelatedRecipesSection', () => ({ default: () => null }))
vi.mock('@/components/recipes/DeleteConfirmModal', () => ({ default: () => null }))
vi.mock('@/components/recipes/ExportButton', () => ({ default: () => null }))
vi.mock('@/components/recipes/PrivateRecipeNotes', () => ({ default: () => null }))
vi.mock('@/components/ui/Breadcrumb', () => ({ default: () => null }))

const mockUseAuth = vi.fn()
vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => mockUseAuth(),
}))

const mockUseTierEntitlements = vi.fn()
vi.mock('@/hooks/useTierEntitlements', () => ({
  useTierEntitlements: () => mockUseTierEntitlements(),
}))

const mockUseQuery = vi.fn()
const mockUseMutation = vi.fn()
vi.mock('@tanstack/react-query', () => ({
  useQuery: (...args: unknown[]) => mockUseQuery(...args),
  useMutation: (...args: unknown[]) => mockUseMutation(...args),
  useQueryClient: () => ({ invalidateQueries: vi.fn() }),
}))

vi.mock('@/lib/trpc', () => ({
  trpc: {
    recipes: {
      byId: { queryOptions: ({ id }: { id: string }) => ({ queryKey: ['recipes', 'byId', id] }) },
      isMarked: { queryOptions: ({ id }: { id: string }) => ({ queryKey: ['recipes', 'isMarked', id] }) },
      toggleMarked: { mutationOptions: (opts: unknown) => opts },
      delete: { mutationOptions: (opts: unknown) => opts },
    },
    privateRecipeNotes: {
      get: { queryOptions: ({ recipeId }: { recipeId: string }) => ({ queryKey: ['privateRecipeNotes', 'get', recipeId] }) },
    },
  },
}))

import { RecipeDetailPage } from '@/routes/recipes/$recipeId'
import type { RecipeDetailProps } from '@/components/recipes/RecipeDetail'

const baseRecipe = {
  id: 'r1',
  name: 'Test Recipe',
  userId: 'user1',
  marked: true,
  imageUrl: null,
  notes: null,
  prepTime: null,
  cookTime: null,
  servings: null,
  difficulty: null,
  classificationId: null,
  sourceId: null,
  mealIds: [],
  courseIds: [],
  preparationIds: [],
}

describe('RecipeDetailPage sharedBy attribution', () => {
  beforeEach(() => {
    mockUseMutation.mockReturnValue({ mutate: vi.fn(), isPending: false })
    mockUseTierEntitlements.mockReturnValue({ canUsePrivateRecipeNotes: true })
  })

  it('shows "Shared by {name}" and hides Edit/Delete when sharedBy is set', () => {
    mockUseAuth.mockReturnValue({ isLoggedIn: true, userId: 'recipient', isPending: false, session: { user: { id: 'recipient' } } })
    mockUseQuery.mockReturnValue({
      data: { ...baseRecipe, userId: 'owner1', sharedBy: { id: 'owner1', name: 'Alex' } },
      isLoading: false,
    })

    render(<RecipeDetailPage />)

    expect(screen.getByText('Shared by Alex')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /edit recipe/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /delete recipe/i })).not.toBeInTheDocument()
  })

  it('omits the attribution copy when sharedBy is null', () => {
    mockUseAuth.mockReturnValue({ isLoggedIn: true, userId: 'owner1', isPending: false, session: { user: { id: 'owner1' } } })
    mockUseQuery.mockReturnValue({
      data: { ...baseRecipe, userId: 'owner1', sharedBy: null },
      isLoading: false,
    })

    render(<RecipeDetailPage />)

    expect(screen.queryByText(/Shared by/)).not.toBeInTheDocument()
  })

  it('keeps Edit/Delete controls present on the owner\'s own content (regression guard)', () => {
    mockUseAuth.mockReturnValue({ isLoggedIn: true, userId: 'owner1', isPending: false, session: { user: { id: 'owner1' } } })
    mockUseQuery.mockReturnValue({
      data: { ...baseRecipe, userId: 'owner1', sharedBy: null },
      isLoading: false,
    })

    render(<RecipeDetailPage />)

    expect(screen.getByRole('link', { name: /edit recipe/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /delete recipe/i })).toBeInTheDocument()
  })
})

describe('RecipeDetailPage', () => {
  beforeEach(() => {
    mockUseAuth.mockReturnValue({ isLoggedIn: true, userId: 'user1', isPending: false, session: { user: { id: 'user1' } } })
    mockUseMutation.mockReturnValue({ mutate: vi.fn(), isPending: false })
    mockUseTierEntitlements.mockReturnValue({ canUsePrivateRecipeNotes: true })
  })

  it('derives Save/Saved button state from recipe.marked, not a separate isMarked query', () => {
    // byId returns marked: true; isMarked (if still called) returns marked: false
    // After fix: button shows "Saved" (reads recipe.marked = true)
    // Before fix: button shows "Save" (reads markedData.marked = false)
    mockUseQuery.mockImplementation(({ queryKey }: { queryKey: unknown[] }) => {
      if (Array.isArray(queryKey) && queryKey[1] === 'isMarked') {
        return { data: { marked: false } }
      }
      return { data: { ...baseRecipe, marked: true }, isLoading: false }
    })

    render(<RecipeDetailPage />)

    expect(screen.getByRole('button', { name: /saved/i })).toBeInTheDocument()
  })

  it('renders the ShareButton and PrintButton next to each other in the actions slot', () => {
    mockUseQuery.mockReturnValue({ data: baseRecipe, isLoading: false })

    render(<RecipeDetailPage />)

    const shareButton = screen.getByRole('button', { name: /share/i })
    const printButton = screen.getByRole('button', { name: /print/i })

    expect(shareButton).toBeInTheDocument()
    expect(printButton).toBeInTheDocument()
    expect(shareButton.nextElementSibling).toBe(printButton)
  })

  it('lets the actions row wrap and stays hidden in print', () => {
    mockUseQuery.mockReturnValue({ data: baseRecipe, isLoading: false })

    render(<RecipeDetailPage />)

    const actions = screen.getByRole('button', { name: /share/i }).parentElement
    expect(actions).toHaveClass('flex', 'flex-wrap', 'print:hidden')
  })
})

describe('RecipeDetailPage ad-eligible role', () => {
  beforeEach(() => {
    mockPageLayout.mockClear()
    mockUseAuth.mockReturnValue({ isLoggedIn: false, userId: undefined, isPending: false, session: null })
    mockUseMutation.mockReturnValue({ mutate: vi.fn(), isPending: false })
    mockUseTierEntitlements.mockReturnValue({ canUsePrivateRecipeNotes: true })
  })

  it('passes role="public-content" on the loading branch', () => {
    mockUseQuery.mockReturnValue({ data: undefined, isLoading: true })

    render(<RecipeDetailPage />)

    expect(mockPageLayout).toHaveBeenCalledWith({ role: 'public-content' })
  })

  it('passes role="public-content" on the not-found branch', () => {
    mockUseQuery.mockReturnValue({ data: undefined, isLoading: false })

    render(<RecipeDetailPage />)

    expect(mockPageLayout).toHaveBeenCalledWith({ role: 'public-content' })
  })

  it('passes role="public-content" on the success branch, for anonymous and authenticated viewers alike', () => {
    mockUseQuery.mockReturnValue({ data: baseRecipe, isLoading: false })

    render(<RecipeDetailPage />)

    expect(mockPageLayout).toHaveBeenCalledWith({ role: 'public-content' })
  })
})

describe('RecipeDetailPage personalNoteBody gating', () => {
  const queryMock = (noteBody: string | null | undefined) =>
    ({ queryKey }: { queryKey: unknown[] }) => {
      if (Array.isArray(queryKey) && queryKey[0] === 'privateRecipeNotes') {
        return {
          data: noteBody == null ? { hasNote: false, note: null } : { hasNote: true, note: { body: noteBody, updatedAt: new Date() } },
          isLoading: false,
        }
      }
      return { data: baseRecipe, isLoading: false }
    }

  beforeEach(() => {
    mockUseMutation.mockReturnValue({ mutate: vi.fn(), isPending: false })
  })

  it('passes null to RecipeDetail for an anonymous viewer', () => {
    mockUseAuth.mockReturnValue({ isLoggedIn: false, userId: undefined, isPending: false, session: undefined })
    mockUseTierEntitlements.mockReturnValue({ canUsePrivateRecipeNotes: true })
    mockUseQuery.mockImplementation(queryMock('My saved note'))

    render(<RecipeDetailPage />)

    expect(screen.getByTestId('personal-note')).toHaveTextContent('null')
  })

  it('passes null for a logged-in user below the required tier, regardless of a stored note', () => {
    mockUseAuth.mockReturnValue({ isLoggedIn: true, userId: 'user1', isPending: false, session: { user: { id: 'user1' } } })
    mockUseTierEntitlements.mockReturnValue({ canUsePrivateRecipeNotes: false })
    mockUseQuery.mockImplementation(queryMock('My saved note'))

    render(<RecipeDetailPage />)

    expect(screen.getByTestId('personal-note')).toHaveTextContent('null')
  })

  it('passes null for an entitled user with no saved note', () => {
    mockUseAuth.mockReturnValue({ isLoggedIn: true, userId: 'user1', isPending: false, session: { user: { id: 'user1' } } })
    mockUseTierEntitlements.mockReturnValue({ canUsePrivateRecipeNotes: true })
    mockUseQuery.mockImplementation(queryMock(null))

    render(<RecipeDetailPage />)

    expect(screen.getByTestId('personal-note')).toHaveTextContent('null')
  })

  it('passes null for an entitled user whose saved note is whitespace-only', () => {
    mockUseAuth.mockReturnValue({ isLoggedIn: true, userId: 'user1', isPending: false, session: { user: { id: 'user1' } } })
    mockUseTierEntitlements.mockReturnValue({ canUsePrivateRecipeNotes: true })
    mockUseQuery.mockImplementation(queryMock('   \n  '))

    render(<RecipeDetailPage />)

    expect(screen.getByTestId('personal-note')).toHaveTextContent('null')
  })

  it('passes the trimmed note body for a logged-in, entitled user with a non-empty note', () => {
    mockUseAuth.mockReturnValue({ isLoggedIn: true, userId: 'user1', isPending: false, session: { user: { id: 'user1' } } })
    mockUseTierEntitlements.mockReturnValue({ canUsePrivateRecipeNotes: true })
    mockUseQuery.mockImplementation(queryMock('  My saved note  '))

    render(<RecipeDetailPage />)

    expect(screen.getByTestId('personal-note')).toHaveTextContent('My saved note')
  })

  it('passes null when the private note query errors, rather than leaking stale data', () => {
    mockUseAuth.mockReturnValue({ isLoggedIn: true, userId: 'user1', isPending: false, session: { user: { id: 'user1' } } })
    mockUseTierEntitlements.mockReturnValue({ canUsePrivateRecipeNotes: true })
    mockUseQuery.mockImplementation(({ queryKey }: { queryKey: unknown[] }) => {
      if (Array.isArray(queryKey) && queryKey[0] === 'privateRecipeNotes') {
        return { data: undefined, isError: true, isLoading: false }
      }
      return { data: baseRecipe, isLoading: false }
    })

    render(<RecipeDetailPage />)

    expect(screen.getByTestId('personal-note')).toHaveTextContent('null')
  })

  it('passes null when the private note query errors even if stale cached note data is still present', () => {
    mockUseAuth.mockReturnValue({ isLoggedIn: true, userId: 'user1', isPending: false, session: { user: { id: 'user1' } } })
    mockUseTierEntitlements.mockReturnValue({ canUsePrivateRecipeNotes: true })
    mockUseQuery.mockImplementation(({ queryKey }: { queryKey: unknown[] }) => {
      if (Array.isArray(queryKey) && queryKey[0] === 'privateRecipeNotes') {
        return {
          data: { hasNote: true, note: { body: 'Stale note from a previous successful fetch', updatedAt: new Date() } },
          isError: true,
          isLoading: false,
        }
      }
      return { data: baseRecipe, isLoading: false }
    })

    render(<RecipeDetailPage />)

    expect(screen.getByTestId('personal-note')).toHaveTextContent('null')
  })

  it('does not enable the private note query for a logged-in user below the required tier', () => {
    mockUseAuth.mockReturnValue({ isLoggedIn: true, userId: 'user1', isPending: false, session: { user: { id: 'user1' } } })
    mockUseTierEntitlements.mockReturnValue({ canUsePrivateRecipeNotes: false })
    mockUseQuery.mockImplementation(queryMock('My saved note'))

    render(<RecipeDetailPage />)

    const privateNoteCalls = mockUseQuery.mock.calls.filter((args: unknown[]) => {
      const opts = args[0] as { queryKey?: unknown[] } | undefined
      return Array.isArray(opts?.queryKey) && opts.queryKey[0] === 'privateRecipeNotes'
    })
    const lastCall = privateNoteCalls[privateNoteCalls.length - 1] as [{ enabled?: boolean }] | undefined
    expect(lastCall?.[0].enabled).toBe(false)
  })
})

describe('RecipeDetailPage printPreferences wiring', () => {
  beforeEach(() => {
    mockRecipeDetail.mockClear()
    mockUseMutation.mockReturnValue({ mutate: vi.fn(), isPending: false })
    mockUseTierEntitlements.mockReturnValue({ canUsePrivateRecipeNotes: true })
    mockUseQuery.mockImplementation(({ queryKey }: { queryKey: unknown[] }) => {
      if (Array.isArray(queryKey) && queryKey[0] === 'privateRecipeNotes') {
        return { data: { hasNote: false, note: null }, isLoading: false }
      }
      return { data: baseRecipe, isLoading: false }
    })
  })

  it('resolves printPreferences from the session and passes it to RecipeDetail', () => {
    mockUseAuth.mockReturnValue({
      isLoggedIn: true,
      userId: 'user1',
      isPending: false,
      session: { user: { id: 'user1', printShowInstructions: false } },
    })

    render(<RecipeDetailPage />)

    expect(mockRecipeDetail).toHaveBeenCalledTimes(1)
    expect(mockRecipeDetail.mock.calls[0][0].printPreferences).toMatchObject({
      printCategory: 'footer',
      printDifficulty: 'header',
      printServings: 'header',
      printPrepTime: 'header',
      printCookTime: 'header',
      printShowIngredients: true,
      printShowInstructions: false,
      printShowNotes: true,
      printShowPersonalNotes: true,
    })
  })

  it('defaults printPreferences to the new-account defaults for an anonymous/logged-out viewer', () => {
    mockUseAuth.mockReturnValue({ isLoggedIn: false, userId: undefined, isPending: false, session: null })

    render(<RecipeDetailPage />)

    expect(mockRecipeDetail.mock.calls[0][0].printPreferences).toMatchObject({
      printCategory: 'footer',
      printDifficulty: 'none',
      printServings: 'none',
      printPrepTime: 'none',
      printCookTime: 'none',
      printShowIngredients: true,
      printShowInstructions: true,
      printShowNotes: true,
      printShowPersonalNotes: true,
    })
  })

  it('does not change the private-note query enablement when printShowPersonalNotes is false', () => {
    mockUseAuth.mockReturnValue({
      isLoggedIn: true,
      userId: 'user1',
      isPending: false,
      session: { user: { id: 'user1', printShowPersonalNotes: false } },
    })

    render(<RecipeDetailPage />)

    const privateNoteCalls = mockUseQuery.mock.calls.filter((args: unknown[]) => {
      const opts = args[0] as { queryKey?: unknown[] } | undefined
      return Array.isArray(opts?.queryKey) && opts.queryKey[0] === 'privateRecipeNotes'
    })
    const lastCall = privateNoteCalls[privateNoteCalls.length - 1] as [{ enabled?: boolean }] | undefined
    expect(lastCall?.[0].enabled).toBe(true)
  })
})
