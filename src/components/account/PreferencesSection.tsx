import { useEffect, useState } from "react"
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
} from "@dnd-kit/core"
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { GripVertical } from "lucide-react"
import { useAuth } from "@/hooks/useAuth"
import { authClient } from "@/lib/auth-client"
import { DEFAULT_THEME, isValidThemeId, THEMES } from "@/contexts/ThemeContext"
import type { AuthErrorContext } from "@/components/auth/types"
import {
  DEFAULT_PRINT_PREFERENCES,
  PRINT_PLACEMENTS,
  resolvePrintPreferences,
  type PrintPlacement,
  type PrintPlacementKey,
  type PrintPreferences,
} from "@/lib/printPreferences"

const DEFAULT_ERROR_MESSAGE = "Unable to save. Try again."

type PrintToggleKey = Exclude<keyof PrintPreferences, PrintPlacementKey | "printOrder">

const PLACEMENT_LABELS: Record<PrintPlacement, string> = { header: "Header", footer: "Footer", none: "None" }

const PRINT_ELEMENT_LABELS: Record<PrintPlacementKey, string> = {
  printCategory: "Category",
  printDifficulty: "Difficulty",
  printServings: "Servings",
  printPrepTime: "Prep time",
  printCookTime: "Cook time",
}

const PRINT_PREFERENCE_TOGGLES: { key: PrintToggleKey; label: string }[] = [
  { key: "printShowIngredients", label: "Ingredients" },
  { key: "printShowInstructions", label: "Instructions" },
  { key: "printShowNotes", label: "Notes" },
  { key: "printShowPersonalNotes", label: "Personal Notes" },
  { key: "printShowImage", label: "Recipe Image" },
]

type SaveStatus = "idle" | "saving" | "success" | "error"

function elementLabel(id: string | number): string {
  return PRINT_ELEMENT_LABELS[id as PrintPlacementKey] ?? String(id)
}

// dnd-kit's defaults read the raw sortable id (e.g. "printPrepTime"); use the visible labels.
const ORDER_ANNOUNCEMENTS: Announcements = {
  onDragStart: ({ active }) => `Picked up ${elementLabel(active.id)}.`,
  onDragOver: ({ active, over }) =>
    over ? `${elementLabel(active.id)} is over ${elementLabel(over.id)}.` : undefined,
  onDragEnd: ({ active, over }) =>
    over
      ? `${elementLabel(active.id)} was dropped over ${elementLabel(over.id)}.`
      : `${elementLabel(active.id)} was dropped.`,
  onDragCancel: ({ active }) => `Reordering ${elementLabel(active.id)} was cancelled.`,
}

interface SortableElementRowProps {
  elementKey: PrintPlacementKey
  placement: PrintPlacement
  onSelectPlacement: (key: PrintPlacementKey, placement: PrintPlacement) => void
  disabled: boolean
}

function SortableElementRow({ elementKey, placement: current, onSelectPlacement, disabled }: SortableElementRowProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: elementKey, disabled })
  const label = PRINT_ELEMENT_LABELS[elementKey]

  return (
    <div
      ref={setNodeRef}
      data-testid={`print-order-row-${elementKey}`}
      style={{ transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.5 : 1 }}
      className="flex flex-col gap-2 rounded-lg border border-[var(--theme-border)] bg-[var(--theme-surface)] px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-center gap-3">
        <button
          type="button"
          {...attributes}
          {...listeners}
          className="text-[var(--theme-fg-subtle)] hover:text-[var(--theme-fg-muted)] cursor-grab active:cursor-grabbing flex-shrink-0 touch-none focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent)] rounded"
          aria-label={`Reorder ${label}`}
        >
          <GripVertical className="w-5 h-5" />
        </button>
        <span className="text-sm font-medium text-[var(--theme-fg)]">{label}</span>
      </div>
      <div
        role="radiogroup"
        aria-label={`${label} placement`}
        className="inline-flex gap-2"
        onKeyDown={(e) => {
          if (e.key !== "ArrowRight" && e.key !== "ArrowDown" && e.key !== "ArrowLeft" && e.key !== "ArrowUp") {
            return
          }
          e.preventDefault()
          const currentIndex = PRINT_PLACEMENTS.indexOf(current)
          const delta = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1
          const nextIndex = (currentIndex + delta + PRINT_PLACEMENTS.length) % PRINT_PLACEMENTS.length
          onSelectPlacement(elementKey, PRINT_PLACEMENTS[nextIndex])
          const buttons = e.currentTarget.querySelectorAll<HTMLButtonElement>('button[role="radio"]')
          buttons[nextIndex]?.focus()
        }}
      >
        {PRINT_PLACEMENTS.map((placement) => (
          <button
            key={placement}
            type="button"
            role="radio"
            disabled={disabled}
            aria-checked={current === placement}
            tabIndex={current === placement ? 0 : -1}
            onClick={() => onSelectPlacement(elementKey, placement)}
            className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent)] ${
              current === placement
                ? "border-[var(--theme-accent)] bg-[var(--theme-surface-hover)] text-[var(--theme-fg)]"
                : "border-[var(--theme-border)] text-[var(--theme-fg-muted)]"
            }`}
          >
            {PLACEMENT_LABELS[placement]}
          </button>
        ))}
      </div>
    </div>
  )
}

export default function PreferencesSection() {
  const { session, isPending } = useAuth()
  const [selectedTheme, setSelectedTheme] = useState(DEFAULT_THEME)
  const [printPreferences, setPrintPreferences] = useState<PrintPreferences>(DEFAULT_PRINT_PREFERENCES)
  const [hasEdited, setHasEdited] = useState(false)
  const [status, setStatus] = useState<SaveStatus>("idle")
  const [errorMessage, setErrorMessage] = useState(DEFAULT_ERROR_MESSAGE)

  useEffect(() => {
    if (hasEdited) return
    const sessionTheme = session?.user?.theme
    if (isValidThemeId(sessionTheme)) {
      setSelectedTheme(sessionTheme)
    }
    setPrintPreferences(resolvePrintPreferences(session))
  }, [session, hasEdited])

  // Edits are frozen while a save is in flight so a later save cannot overlap it
  // and the success/error feedback always describes what was actually sent.
  const isSaving = status === "saving"

  function selectTheme(id: (typeof THEMES)[number]["id"]) {
    if (isSaving) return
    setHasEdited(true)
    setSelectedTheme(id)
    setStatus("idle")
  }

  function selectPlacement(key: PrintPlacementKey, placement: PrintPlacement) {
    if (isSaving) return
    setHasEdited(true)
    setPrintPreferences((prev) => ({ ...prev, [key]: placement }))
    setStatus("idle")
  }

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  function handleOrderDragEnd({ active, over }: DragEndEvent) {
    if (isSaving || !over || active.id === over.id) return
    setHasEdited(true)
    setPrintPreferences((prev) => {
      const from = prev.printOrder.indexOf(active.id as PrintPlacementKey)
      const to = prev.printOrder.indexOf(over.id as PrintPlacementKey)
      if (from < 0 || to < 0) return prev
      return { ...prev, printOrder: arrayMove(prev.printOrder, from, to) }
    })
    setStatus("idle")
  }

  function togglePrintPreference(key: PrintToggleKey) {
    if (isSaving) return
    setHasEdited(true)
    setPrintPreferences((prev) => ({ ...prev, [key]: !prev[key] }))
    setStatus("idle")
  }

  if (isPending) {
    return (
      <div data-testid="settings-loading" className="animate-pulse space-y-3">
        <div className="h-8 w-1/3 rounded bg-[var(--theme-border)]" />
        <div className="h-24 w-full rounded bg-[var(--theme-border)]" />
      </div>
    )
  }

  async function handleSave() {
    const themeToSave = isValidThemeId(selectedTheme) ? selectedTheme : DEFAULT_THEME
    setStatus("saving")
    try {
      const { printOrder, ...printFields } = printPreferences
      await authClient.updateUser(
        { theme: themeToSave, ...printFields, printElementOrder: printOrder.join(",") },
        {
          onSuccess: () => setStatus("success"),
          onError: (ctx: AuthErrorContext) => {
            console.error("Failed to save preferences (theme and print):", ctx.error)
            setErrorMessage(ctx.error.message || DEFAULT_ERROR_MESSAGE)
            setStatus("error")
          },
        },
      )
    } catch (error) {
      // Defense-in-depth: onError above handles the documented Better-Auth
      // resolve-with-error contract. This catches the unexpected case where the
      // call itself rejects (e.g. a network-level exception), so the UI never
      // gets stuck on "saving" with no feedback.
      console.error("Unexpected error saving preferences (theme and print):", error)
      setErrorMessage(DEFAULT_ERROR_MESSAGE)
      setStatus("error")
    }
  }

  return (
    <div className="rounded-xl border border-[var(--theme-border)] bg-[var(--theme-surface)] p-6 space-y-6">
      <h2 className="text-xl font-bold text-[var(--theme-fg)]">Preferences</h2>
      <div>
        <h3 className="text-lg font-bold text-[var(--theme-fg)] mb-1">Theme</h3>
        <p className="text-sm text-[var(--theme-fg-muted)]">
          Choose how My CookBooks looks. Your selection is saved to your account.
        </p>
      </div>

      <div
        role="radiogroup"
        aria-label="Theme"
        className="grid grid-cols-1 sm:grid-cols-2 gap-3"
        onKeyDown={(e) => {
          if (e.key !== "ArrowRight" && e.key !== "ArrowDown" && e.key !== "ArrowLeft" && e.key !== "ArrowUp") {
            return
          }
          e.preventDefault()
          const currentIndex = THEMES.findIndex((t) => t.id === selectedTheme)
          const delta = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1
          const nextIndex = (currentIndex + delta + THEMES.length) % THEMES.length
          const nextTheme = THEMES[nextIndex]
          selectTheme(nextTheme.id)
          const buttons = e.currentTarget.querySelectorAll<HTMLButtonElement>('button[role="radio"]')
          buttons[nextIndex]?.focus()
        }}
      >
        {THEMES.map((t) => (
          <button
            key={t.id}
            type="button"
            role="radio"
            aria-checked={selectedTheme === t.id}
            tabIndex={selectedTheme === t.id ? 0 : -1}
            onClick={() => selectTheme(t.id)}
            className={`rounded-lg border px-4 py-3 text-left text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent)] ${
              selectedTheme === t.id
                ? "border-[var(--theme-accent)] bg-[var(--theme-surface-hover)] text-[var(--theme-fg)]"
                : "border-[var(--theme-border)] text-[var(--theme-fg-muted)]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div>
        <h3 className="text-lg font-bold text-[var(--theme-fg)] mb-1">Print Preferences</h3>
        <p className="text-sm text-[var(--theme-fg-muted)] mb-4">
          Choose which sections print with your recipes. Applies to both single-recipe and cookbook printing (Personal Notes only ever prints from a recipe's own page).
        </p>

        <h4 className="text-base font-bold text-[var(--theme-fg)] mb-1">Recipe details</h4>
        <p className="text-sm text-[var(--theme-fg-muted)] mb-3">
          Choose where each detail prints: in the header under the title, in the footer at the end of the recipe, or not at all.
        </p>
        <div
          data-testid="print-layout-sketch"
          aria-hidden="true"
          className="mb-4 max-w-xs rounded-lg border border-[var(--theme-border)] bg-[var(--theme-surface-raised)] p-3 space-y-2 text-xs text-[var(--theme-fg-muted)]"
        >
          <div data-testid="print-sketch-header" className="rounded border border-dashed border-[var(--theme-border)] px-2 py-1">
            Header: under the title
          </div>
          <div data-testid="print-sketch-body" className="rounded border border-[var(--theme-border-muted)] px-2 py-4 text-center">
            Ingredients and instructions
          </div>
          <div data-testid="print-sketch-footer" className="rounded border border-dashed border-[var(--theme-border)] px-2 py-1">
            Footer: end of the recipe
          </div>
        </div>
        <p className="text-sm text-[var(--theme-fg-muted)] mb-3">
          Drag to set the order. Footer position sets left, center and right.
        </p>
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleOrderDragEnd}
          accessibility={{ announcements: ORDER_ANNOUNCEMENTS }}
        >
          <SortableContext items={printPreferences.printOrder} strategy={verticalListSortingStrategy}>
            <div className="space-y-3 mb-6">
              {printPreferences.printOrder.map((key) => (
                <SortableElementRow
                  key={key}
                  elementKey={key}
                  placement={printPreferences[key]}
                  onSelectPlacement={selectPlacement}
                  disabled={isSaving}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>

        <h4 className="text-base font-bold text-[var(--theme-fg)] mb-3">Sections</h4>
        <div className="space-y-3">
          {PRINT_PREFERENCE_TOGGLES.map(({ key, label }) => (
            <label
              key={key}
              className="flex items-center justify-between gap-4 rounded-lg border border-[var(--theme-border)] px-4 py-3 cursor-pointer"
            >
              <span className="text-sm font-medium text-[var(--theme-fg)]">{label}</span>
              <input
                type="checkbox"
                checked={printPreferences[key]}
                onChange={() => togglePrintPreference(key)}
                className="w-4 h-4 rounded border-[var(--theme-border)] bg-[var(--theme-surface-raised)] text-[var(--theme-accent)] accent-[var(--theme-accent)] focus:ring-[var(--theme-accent)]"
              />
            </label>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={handleSave}
          disabled={isSaving}
          className="rounded-lg bg-[var(--theme-accent)] hover:bg-[var(--theme-accent-hover)] px-4 py-2.5 text-sm font-semibold text-white transition-colors disabled:opacity-50"
        >
          Save Changes
        </button>
        {status === "success" && (
          <p data-testid="settings-success" className="text-sm text-[var(--theme-fg-muted)]">
            Saved.
          </p>
        )}
        {status === "error" && (
          <p data-testid="settings-error" role="alert" className="text-sm text-[var(--theme-error)]">
            {errorMessage}
          </p>
        )}
      </div>
    </div>
  )
}
