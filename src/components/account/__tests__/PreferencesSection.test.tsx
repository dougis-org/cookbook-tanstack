import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, act, within, fireEvent } from '@testing-library/react'

const mockUseAuth = vi.fn()
vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => mockUseAuth(),
}))

const mockUpdateUser = vi.fn()
vi.mock('@/lib/auth-client', () => ({
  authClient: {
    updateUser: (...args: unknown[]) => mockUpdateUser(...args),
  },
}))

import { useAuth } from '@/hooks/useAuth'
import PreferencesSection from '@/components/account/PreferencesSection'

function authState(
  theme: string | undefined,
  isPending = false,
  printPrefs: Partial<Record<string, boolean | string>> = {},
) {
  return {
    session: { user: { id: 'u1', theme, ...printPrefs } },
    isPending,
    isLoggedIn: true,
  }
}

type UpdateUserOpts = { onSuccess?: () => void; onError?: (ctx: { error: { message?: string } }) => void }

function mockUpdateUserSuccess() {
  mockUpdateUser.mockImplementation((_body: unknown, opts: UpdateUserOpts) => {
    opts.onSuccess?.()
    return Promise.resolve({ data: {} })
  })
}

function mockUpdateUserError(message = 'Something went wrong') {
  mockUpdateUser.mockImplementation((_body: unknown, opts: UpdateUserOpts) => {
    opts.onError?.({ error: { message } })
    return Promise.resolve({ error: { message } })
  })
}

function renderPreferencesWithTheme(theme: string | undefined, isPending = false) {
  mockUseAuth.mockReturnValue(authState(theme, isPending))
  return render(<PreferencesSection />)
}

function clickThemeRadio(name: RegExp) {
  act(() => {
    screen.getByRole('radio', { name }).click()
  })
}

async function clickSave() {
  await act(async () => {
    screen.getByRole('button', { name: /save/i }).click()
  })
}

describe('PreferencesSection — theme selection', () => {
  beforeEach(() => {
    mockUpdateUser.mockReset()
  })

  it('shows a loading state while the session is pending', () => {
    renderPreferencesWithTheme(undefined, true)
    expect(screen.getByTestId('settings-loading')).toBeInTheDocument()
  })

  it('renders the current theme as selected', () => {
    renderPreferencesWithTheme('dark-greens')
    expect(screen.getByRole('radio', { name: /dark \(greens\)/i })).toHaveAttribute('aria-checked', 'true')
  })

  it('syncs the selection once a late-arriving session resolves', () => {
    mockUseAuth.mockReturnValue(authState(undefined, true))
    const { rerender } = render(<PreferencesSection />)
    expect(screen.getByTestId('settings-loading')).toBeInTheDocument()

    mockUseAuth.mockReturnValue(authState('light-warm', false))
    rerender(<PreferencesSection />)

    expect(screen.getByRole('radio', { name: /light \(warm\)/i })).toHaveAttribute('aria-checked', 'true')
  })

  it('does not clobber an in-progress manual pick when the session value changes (unsaved edit survives a session refresh)', () => {
    const { rerender } = renderPreferencesWithTheme('dark')

    clickThemeRadio(/light \(warm\)/i)
    expect(screen.getByRole('radio', { name: /light \(warm\)/i })).toHaveAttribute('aria-checked', 'true')

    mockUseAuth.mockReturnValue(authState('dark-greens'))
    rerender(<PreferencesSection />)

    expect(screen.getByRole('radio', { name: /light \(warm\)/i })).toHaveAttribute('aria-checked', 'true')
  })

  it('ignores an invalid session theme value and falls back to the default', () => {
    renderPreferencesWithTheme('not-a-real-theme')
    expect(screen.getByRole('radio', { name: /dark \(blues\)/i })).toHaveAttribute('aria-checked', 'true')
  })

  it('calls authClient.updateUser with the newly selected theme on save', async () => {
    mockUpdateUserSuccess()
    renderPreferencesWithTheme('dark')

    clickThemeRadio(/light \(warm\)/i)
    await clickSave()

    expect(mockUpdateUser).toHaveBeenCalledTimes(1)
    expect(mockUpdateUser).toHaveBeenCalledWith(
      {
        theme: 'light-warm',
        // session has no placement fields: legacy resolution (meta shown => header)
        printCategory: 'footer',
        printDifficulty: 'header',
        printServings: 'header',
        printPrepTime: 'header',
        printCookTime: 'header',
        printElementOrder: 'printPrepTime,printCookTime,printServings,printDifficulty,printCategory',
        printShowIngredients: true,
        printShowInstructions: true,
        printShowNotes: true,
        printShowPersonalNotes: true,
        printShowImage: false,
      },
      expect.objectContaining({ onSuccess: expect.any(Function), onError: expect.any(Function) }),
    )
  })

  it('shows a success state after a successful save', async () => {
    mockUpdateUserSuccess()
    renderPreferencesWithTheme('dark')

    await clickSave()

    expect(screen.getByTestId('settings-success')).toBeInTheDocument()
  })

  it('resets a stale success/error message when a new theme is picked', async () => {
    mockUpdateUserSuccess()
    renderPreferencesWithTheme('dark')

    await clickSave()
    expect(screen.getByTestId('settings-success')).toBeInTheDocument()

    clickThemeRadio(/light \(warm\)/i)

    expect(screen.queryByTestId('settings-success')).not.toBeInTheDocument()
  })

  it('shows an inline error and keeps the selection when the API rejects the update (no thrown exception)', async () => {
    mockUpdateUserError('Your session has expired')
    renderPreferencesWithTheme('dark')

    clickThemeRadio(/light \(warm\)/i)
    await clickSave()

    expect(screen.getByTestId('settings-error')).toBeInTheDocument()
    expect(screen.getByTestId('settings-error').textContent).toBe('Your session has expired')
    expect(screen.getByRole('radio', { name: /light \(warm\)/i })).toHaveAttribute('aria-checked', 'true')
  })

  it('shows an inline error when authClient.updateUser rejects outright (not just via onError)', async () => {
    mockUpdateUser.mockRejectedValue(new Error('network exception'))
    renderPreferencesWithTheme('dark')

    await clickSave()

    expect(screen.getByTestId('settings-error')).toBeInTheDocument()
    expect(screen.getByTestId('settings-error').textContent).toBe('Unable to save. Try again.')
  })

  it('falls back to a generic error message when the API error has none', async () => {
    mockUpdateUser.mockImplementation((_body: unknown, opts: UpdateUserOpts) => {
      opts.onError?.({ error: {} })
      return Promise.resolve({ error: {} })
    })
    renderPreferencesWithTheme('dark')

    await clickSave()

    expect(screen.getByTestId('settings-error').textContent).toBe('Unable to save. Try again.')
  })

  it('replaces the error state with success on a successful retry, without reloading', async () => {
    mockUpdateUserError()
    renderPreferencesWithTheme('dark')

    await clickSave()
    expect(screen.getByTestId('settings-error')).toBeInTheDocument()

    mockUpdateUserSuccess()
    await clickSave()

    expect(screen.queryByTestId('settings-error')).not.toBeInTheDocument()
    expect(screen.getByTestId('settings-success')).toBeInTheDocument()
  })

  it('reflects the new theme in a sibling useAuth()/useSession() consumer right after save, without a manual refetch', async () => {
    mockUseAuth.mockReturnValue(authState('dark'))

    function SiblingThemeConsumer() {
      const { session } = useAuth()
      return <span data-testid="sibling-theme">{session?.user?.theme}</span>
    }

    const { rerender } = render(
      <>
        <PreferencesSection />
        <SiblingThemeConsumer />
      </>,
    )
    expect(screen.getByTestId('sibling-theme').textContent).toBe('dark')

    // Simulates Better-Auth's default signal-based session refresh: a successful
    // updateUser call updates what useAuth()/useSession() returns immediately,
    // without the caller needing to invoke refetch() itself.
    mockUpdateUser.mockImplementation((body: { theme: string }, opts: UpdateUserOpts) => {
      mockUseAuth.mockReturnValue(authState(body.theme))
      opts.onSuccess?.()
      return Promise.resolve({ data: {} })
    })

    clickThemeRadio(/light \(warm\)/i)
    await clickSave()
    rerender(
      <>
        <PreferencesSection />
        <SiblingThemeConsumer />
      </>,
    )

    expect(screen.getByTestId('sibling-theme').textContent).toBe('light-warm')
  })
})

describe('PreferencesSection — print preferences', () => {
  beforeEach(() => {
    mockUpdateUser.mockReset()
  })

  it('renders a switch for each section toggle, defaulting to on', () => {
    renderPreferencesWithTheme('dark')
    for (const name of [
      /ingredients/i,
      /instructions/i,
      /^notes$/i,
      /personal notes/i,
    ]) {
      expect(screen.getByRole('checkbox', { name })).toBeChecked()
    }
  })

  it('reflects an off preference from the session', () => {
    mockUseAuth.mockReturnValue(authState('dark', false, { printShowIngredients: false }))
    render(<PreferencesSection />)
    expect(screen.getByRole('checkbox', { name: /ingredients/i })).not.toBeChecked()
  })

  it('toggling one preference does not affect the others', () => {
    renderPreferencesWithTheme('dark')
    act(() => {
      screen.getByRole('checkbox', { name: /instructions/i }).click()
    })
    expect(screen.getByRole('checkbox', { name: /instructions/i })).not.toBeChecked()
    expect(screen.getByRole('checkbox', { name: /ingredients/i })).toBeChecked()
    expect(screen.getByRole('checkbox', { name: /^notes$/i })).toBeChecked()
  })

  it('saves toggled print preferences alongside theme', async () => {
    mockUpdateUserSuccess()
    renderPreferencesWithTheme('dark')

    act(() => {
      screen.getByRole('checkbox', { name: /personal notes/i }).click()
    })
    await clickSave()

    expect(mockUpdateUser).toHaveBeenCalledWith(
      expect.objectContaining({ printShowPersonalNotes: false }),
      expect.anything(),
    )
  })

  it('a failed save keeps the toggle state as the user left it', async () => {
    mockUpdateUserError()
    renderPreferencesWithTheme('dark')

    act(() => {
      screen.getByRole('checkbox', { name: /^notes$/i }).click()
    })
    await clickSave()

    expect(screen.getByTestId('settings-error')).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: /^notes$/i })).not.toBeChecked()
  })
})

describe('PreferencesSection — recipe image preference', () => {
  beforeEach(() => {
    mockUpdateUser.mockReset()
  })

  it('renders a Recipe Image toggle that is off by default', () => {
    renderPreferencesWithTheme('dark')
    expect(screen.getByRole('checkbox', { name: 'Recipe Image' })).not.toBeChecked()
  })

  it('reflects an on preference from the session', () => {
    mockUseAuth.mockReturnValue(authState('dark', false, { printShowImage: true }))
    render(<PreferencesSection />)
    expect(screen.getByRole('checkbox', { name: 'Recipe Image' })).toBeChecked()
  })

  it('saves printShowImage: true and shows success', async () => {
    mockUpdateUserSuccess()
    renderPreferencesWithTheme('dark')

    act(() => {
      screen.getByRole('checkbox', { name: 'Recipe Image' }).click()
    })
    await clickSave()

    expect(mockUpdateUser).toHaveBeenCalledWith(
      expect.objectContaining({ printShowImage: true }),
      expect.anything(),
    )
    expect(screen.getByTestId('settings-success')).toBeInTheDocument()
  })

  it('a failed save keeps the Recipe Image toggle as the user left it', async () => {
    mockUpdateUserError()
    renderPreferencesWithTheme('dark')

    act(() => {
      screen.getByRole('checkbox', { name: 'Recipe Image' }).click()
    })
    await clickSave()

    expect(screen.getByTestId('settings-error')).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: 'Recipe Image' })).toBeChecked()
  })
})

describe('PreferencesSection — print placements', () => {
  beforeEach(() => {
    mockUpdateUser.mockReset()
  })

  function renderNewAccount() {
    mockUseAuth.mockReturnValue(
      authState('dark', false, {
        printCategory: 'footer',
        printDifficulty: 'none',
        printServings: 'none',
        printPrepTime: 'none',
        printCookTime: 'none',
      }),
    )
    return render(<PreferencesSection />)
  }

  const ELEMENTS = ['Category', 'Difficulty', 'Servings', 'Prep time', 'Cook time']

  function group(label: string) {
    return screen.getByRole('radiogroup', { name: `${label} placement` })
  }

  function selectedIn(label: string) {
    const radios = within(group(label)).getAllByRole('radio')
    return radios.filter((r) => r.getAttribute('aria-checked') === 'true').map((r) => r.textContent)
  }

  it('renders a Header / Footer / None radiogroup for each of the five elements', () => {
    renderNewAccount()
    for (const label of ELEMENTS) {
      expect(within(group(label)).getAllByRole('radio').map((r) => r.textContent)).toEqual(['Header', 'Footer', 'None'])
    }
  })

  it('shows exactly one selected option per element reflecting the session', () => {
    mockUseAuth.mockReturnValue(authState('dark', false, { printCategory: 'footer', printServings: 'header' }))
    render(<PreferencesSection />)
    expect(selectedIn('Category')).toEqual(['Footer'])
    expect(selectedIn('Servings')).toEqual(['Header'])
    for (const label of ELEMENTS) expect(selectedIn(label)).toHaveLength(1)
  })

  it('resolves a legacy session (printShowMeta false, no placements) to None for the four meta elements', () => {
    mockUseAuth.mockReturnValue(authState('dark', false, { printShowMeta: false }))
    render(<PreferencesSection />)
    expect(selectedIn('Category')).toEqual(['Footer'])
    expect(selectedIn('Difficulty')).toEqual(['None'])
    expect(selectedIn('Cook time')).toEqual(['None'])
  })

  it('no longer renders the Meta toggle but keeps the other section toggles', () => {
    renderNewAccount()
    expect(screen.queryByRole('checkbox', { name: /prep\/cook time, servings, difficulty/i })).not.toBeInTheDocument()
    expect(screen.getAllByRole('checkbox')).toHaveLength(5)
  })

  it('saves a changed placement with the other four placements and shows success', async () => {
    mockUpdateUserSuccess()
    renderNewAccount()

    act(() => {
      within(group('Difficulty')).getByRole('radio', { name: 'Footer' }).click()
    })
    await clickSave()

    expect(mockUpdateUser).toHaveBeenCalledWith(
      expect.objectContaining({
        printCategory: 'footer',
        printDifficulty: 'footer',
        printServings: 'none',
        printPrepTime: 'none',
        printCookTime: 'none',
      }),
      expect.anything(),
    )
    expect(mockUpdateUser.mock.calls[0][0]).not.toHaveProperty('printShowMeta')
    expect(screen.getByTestId('settings-success')).toBeInTheDocument()
  })

  it('arrow keys move selection and focus to the adjacent option, wrapping around', () => {
    renderNewAccount()
    const radios = within(group('Category')).getAllByRole('radio')
    // Category starts on Footer (index 1)
    fireEvent.keyDown(radios[1], { key: 'ArrowRight' })
    expect(selectedIn('Category')).toEqual(['None'])
    expect(within(group('Category')).getByRole('radio', { name: 'None' })).toHaveFocus()

    fireEvent.keyDown(radios[2], { key: 'ArrowRight' })
    expect(selectedIn('Category')).toEqual(['Header'])

    fireEvent.keyDown(radios[0], { key: 'ArrowLeft' })
    expect(selectedIn('Category')).toEqual(['None'])

    fireEvent.keyDown(radios[2], { key: 'ArrowUp' })
    expect(selectedIn('Category')).toEqual(['Footer'])

    fireEvent.keyDown(radios[1], { key: 'ArrowDown' })
    expect(selectedIn('Category')).toEqual(['None'])
  })

  it('only the selected option in a group is in the tab order', () => {
    renderNewAccount()
    const radios = within(group('Servings')).getAllByRole('radio')
    expect(radios.map((r) => r.getAttribute('tabindex'))).toEqual(['-1', '-1', '0'])
  })

  it('renders the static layout sketch with header, body and footer zones', () => {
    renderNewAccount()
    const sketch = screen.getByTestId('print-layout-sketch')
    expect(within(sketch).getByTestId('print-sketch-header')).toBeInTheDocument()
    expect(within(sketch).getByTestId('print-sketch-body')).toBeInTheDocument()
    expect(within(sketch).getByTestId('print-sketch-footer')).toBeInTheDocument()
  })

  it('does not overwrite an unsaved placement edit when the session refreshes', () => {
    const { rerender } = renderNewAccount()
    act(() => {
      within(group('Category')).getByRole('radio', { name: 'Header' }).click()
    })
    mockUseAuth.mockReturnValue(authState('dark', false, { printCategory: 'none' }))
    rerender(<PreferencesSection />)
    expect(selectedIn('Category')).toEqual(['Header'])
  })

  it('a failed save shows the error and keeps the placement as the user left it', async () => {
    mockUpdateUserError('Invalid placement')
    renderNewAccount()
    act(() => {
      within(group('Cook time')).getByRole('radio', { name: 'Header' }).click()
    })
    await clickSave()
    expect(screen.getByTestId('settings-error').textContent).toBe('Invalid placement')
    expect(selectedIn('Cook time')).toEqual(['Header'])
  })
})

describe('PreferencesSection — print element order', () => {
  const realRect = Element.prototype.getBoundingClientRect
  beforeEach(() => {
    mockUpdateUser.mockReset()
    // jsdom has no layout: give each sortable row a distinct vertical slot so
    // dnd-kit's keyboard coordinate getter can find the next row.
    Element.prototype.getBoundingClientRect = function (this: Element) {
      const row = this.closest('[data-testid^="print-order-row-"]')
      const rows = Array.from(this.ownerDocument.querySelectorAll('[data-testid^="print-order-row-"]'))
      const top = row && row === this ? rows.indexOf(row) * 100 : 0
      return { x: 0, y: top, top, left: 0, right: 300, bottom: top + 80, width: 300, height: 80, toJSON() {} } as DOMRect
    }
  })
  afterEach(() => {
    Element.prototype.getBoundingClientRect = realRect
  })

  const DEFAULT_LABELS = ['Prep time', 'Cook time', 'Servings', 'Difficulty', 'Category']

  function renderWithOrder(order?: string, extra: Record<string, string> = {}) {
    mockUseAuth.mockReturnValue(
      authState('dark', false, {
        printCategory: 'footer',
        printDifficulty: 'none',
        printServings: 'none',
        printPrepTime: 'none',
        printCookTime: 'none',
        ...(order ? { printElementOrder: order } : {}),
        ...extra,
      }),
    )
    return render(<PreferencesSection />)
  }

  function rowLabels() {
    return screen
      .getAllByRole('radiogroup')
      .map((g) => g.getAttribute('aria-label') ?? '')
      .filter((l) => l.endsWith(' placement'))
      .map((l) => l.replace(' placement', ''))
  }

  function handle(label: string) {
    return screen.getByRole('button', { name: `Reorder ${label}` })
  }

  async function startKeyboardDrag(h: HTMLElement) {
    h.focus()
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    try {
      await act(async () => {
        fireEvent.keyDown(h, { key: ' ', code: 'Space' })
      })
      // dnd-kit installs its document keydown listener on the next timer turn.
      act(() => vi.advanceTimersByTime(0))
    } finally {
      vi.useRealTimers()
    }
  }

  async function keyboardMoveDown(label: string) {
    const h = handle(label)
    await startKeyboardDrag(h)
    await act(async () => {
      fireEvent.keyDown(h, { key: 'ArrowDown', code: 'ArrowDown' })
    })
    await act(async () => {
      fireEvent.keyDown(h, { key: ' ', code: 'Space' })
    })
  }

  it('renders all five rows in the default order, including none rows', () => {
    renderWithOrder()
    expect(rowLabels()).toEqual(DEFAULT_LABELS)
  })

  it('renders rows in the stored order', () => {
    renderWithOrder('printCategory,printServings,printPrepTime,printCookTime,printDifficulty')
    expect(rowLabels()).toEqual(['Category', 'Servings', 'Prep time', 'Cook time', 'Difficulty'])
  })

  it('gives each handle a per-element accessible name', () => {
    renderWithOrder()
    for (const label of DEFAULT_LABELS) expect(handle(label)).toBeInTheDocument()
  })

  it('moves a row with the keyboard (Space, arrow, Space)', async () => {
    renderWithOrder()
    await keyboardMoveDown('Prep time')
    expect(rowLabels()).toEqual(['Cook time', 'Prep time', 'Servings', 'Difficulty', 'Category'])
  })

  it('a none row is movable and keeps its placement', async () => {
    renderWithOrder()
    await keyboardMoveDown('Prep time')
    expect(
      within(screen.getByRole('radiogroup', { name: 'Prep time placement' }))
        .getAllByRole('radio')
        .filter((r) => r.getAttribute('aria-checked') === 'true')
        .map((r) => r.textContent),
    ).toEqual(['None'])
  })

  it('saves the order as a comma-separated string and no array printOrder key', async () => {
    mockUpdateUserSuccess()
    renderWithOrder()
    await keyboardMoveDown('Prep time')
    await clickSave()
    const body = mockUpdateUser.mock.calls[0][0]
    expect(body.printElementOrder).toBe('printCookTime,printPrepTime,printServings,printDifficulty,printCategory')
    expect(body).not.toHaveProperty('printOrder')
    expect(body.printPrepTime).toBe('none')
  })

  it('a failed save shows an error and keeps the user order', async () => {
    mockUpdateUserError('Nope')
    renderWithOrder()
    await keyboardMoveDown('Prep time')
    await clickSave()
    expect(screen.getByTestId('settings-error').textContent).toBe('Nope')
    expect(rowLabels()).toEqual(['Cook time', 'Prep time', 'Servings', 'Difficulty', 'Category'])
  })

  it('announces reordering with element labels, not internal keys', async () => {
    renderWithOrder()
    const h = handle('Prep time')
    await startKeyboardDrag(h)
    await act(async () => {
      fireEvent.keyDown(h, { key: 'ArrowDown', code: 'ArrowDown' })
    })
    const live = Array.from(document.querySelectorAll('[aria-live]')).map((n) => n.textContent).join(' ')
    await act(async () => {
      fireEvent.keyDown(h, { key: 'Escape', code: 'Escape' })
    })
    expect(live).toContain('Prep time')
    expect(live).not.toMatch(/print[A-Z]/)
  })

  it('explains that footer position sets left, center and right', () => {
    renderWithOrder()
    expect(screen.getByText(/footer position sets left, center and right/i)).toBeInTheDocument()
  })
})

describe('PreferencesSection — edits while a save is pending', () => {
  beforeEach(() => {
    mockUpdateUser.mockReset()
  })

  it('ignores edits and keeps Save disabled until the pending save settles', async () => {
    let finish: () => void = () => {}
    mockUpdateUser.mockImplementation((_body: unknown, opts: UpdateUserOpts) =>
      new Promise((resolve) => {
        finish = () => {
          opts.onSuccess?.()
          resolve({ data: {} })
        }
      }),
    )
    mockUseAuth.mockReturnValue(authState('dark', false, { printCategory: 'footer', printServings: 'none' }))
    render(<PreferencesSection />)

    await clickSave()
    const save = screen.getByRole('button', { name: /save/i })
    expect(save).toBeDisabled()

    // A placement click, a theme pick and a keyboard reorder are all ignored while saving.
    act(() => {
      within(screen.getByRole('radiogroup', { name: 'Servings placement' })).getByRole('radio', { name: 'Header' }).click()
    })
    clickThemeRadio(/light \(warm\)/i)
    const handle = screen.getByRole('button', { name: 'Reorder Prep time' })
    handle.focus()
    await act(async () => {
      fireEvent.keyDown(handle, { key: ' ', code: 'Space' })
    })
    await act(async () => {
      fireEvent.keyDown(handle, { key: 'ArrowDown', code: 'ArrowDown' })
    })
    await act(async () => {
      fireEvent.keyDown(handle, { key: ' ', code: 'Space' })
    })

    expect(save).toBeDisabled()
    expect(
      within(screen.getByRole('radiogroup', { name: 'Servings placement' }))
        .getAllByRole('radio')
        .filter((r) => r.getAttribute('aria-checked') === 'true')
        .map((r) => r.textContent),
    ).toEqual(['None'])
    expect(screen.getByRole('radio', { name: /light \(warm\)/i })).toHaveAttribute('aria-checked', 'false')
    expect(mockUpdateUser).toHaveBeenCalledTimes(1)

    await act(async () => {
      finish()
    })
    expect(screen.getByRole('button', { name: /save/i })).not.toBeDisabled()
    expect(screen.getByTestId('settings-success')).toBeInTheDocument()
  })
})
