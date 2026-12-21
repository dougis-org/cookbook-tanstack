import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { scaleQuantity } from '@/lib/servings'
import { footerAlignments, type FooterAlignment } from '@/lib/printFooterLayout'
import { formatMinutesOrNA } from '@/lib/recipeDisplay'
import type { Recipe, TaxonomyItem } from '@/types/recipe'
import ClassificationBadge from '@/components/ui/ClassificationBadge'
import CardImage from '@/components/ui/CardImage'
import TaxonomyBadge from '@/components/ui/TaxonomyBadge'
import { PRINT_HEADING_DENSITY_PAGE, PRINT_HEADING_DENSITY_SECTION } from '@/components/printHeadingDensity'
import { DEFAULT_PRINT_PREFERENCES, type PrintPlacementKey, type PrintPreferences } from '@/lib/printPreferences'

export interface RecipeDetailProps {
  recipe: Recipe & {
    meals?: TaxonomyItem[]
    courses?: TaxonomyItem[]
    preparations?: TaxonomyItem[]
    classificationName?: string | null
    sourceName?: string | null
    sourceUrl?: string | null
    addedByName?: string | null
  }
  actions?: ReactNode
  /** Trailing content for print surfaces (e.g. a cookbook-print page number), rendered inside the content container. Rendered unconditionally — visibility for screen media is the caller's responsibility. */
  printFooter?: ReactNode
  /** Current user's own saved private recipe note, resolved and tier-gated by the caller. Renders a print-only "Personal Notes" section when non-empty. */
  personalNote?: string | null
  /** Resolved per-user print section preferences (see resolvePrintPreferences). Defaults to all-shown when omitted. */
  printPreferences?: PrintPreferences
}

function RecipeMetaItem({
  label,
  value,
  className = '',
}: {
  label: string
  value: string
  className?: string
}) {
  return (
    <div>
      <p className="text-sm text-[var(--theme-fg-subtle)]">{label}</p>
      <p className={`text-lg font-semibold text-[var(--theme-fg)] ${className}`}>{value}</p>
    </div>
  )
}

function NutritionItem({ value, unit = '', label }: { value: number; unit?: string; label: string }) {
  return (
    <div className="text-center">
      <p className="text-2xl font-bold text-[var(--theme-accent)]">{value}{unit}</p>
      <p className="text-sm text-[var(--theme-fg-subtle)]">{label}</p>
    </div>
  )
}

function TaxonomyBadges({
  items,
  variant,
}: {
  items?: TaxonomyItem[]
  variant: 'meal' | 'course' | 'preparation'
}) {
  return <>{items?.map((item) => <TaxonomyBadge key={item.id} name={item.name} variant={variant} />)}</>
}

/**
 * Split a text blob into lines for display.
 * - Leading and trailing blank lines are removed.
 * - Consecutive internal blank lines are collapsed to a single `''`.
 * - `''` entries in the returned array are blank-line sentinels; callers
 *   render them as visual spacers rather than content items.
 *
 * @internal exported for testing only
 */
export function splitLines(text: string | null): string[] {
  if (!text) return []
  const lines = text.split('\n')
  // Trim leading blank lines
  let start = 0
  while (start < lines.length && lines[start].trim().length === 0) start++
  // Trim trailing blank lines
  let end = lines.length - 1
  while (end >= start && lines[end].trim().length === 0) end--
  if (start > end) return []
  // Collapse consecutive internal blank lines
  const result: string[] = []
  let prevBlank = false
  for (let i = start; i <= end; i++) {
    const isBlank = lines[i].trim().length === 0
    if (isBlank) {
      if (!prevBlank) result.push('')
    } else {
      result.push(lines[i])
    }
    prevBlank = isBlank
  }
  return result
}

function isSafeUrl(url: string): boolean {
  try {
    const { protocol } = new URL(url)
    return protocol === 'http:' || protocol === 'https:'
  } catch {
    return false
  }
}

const PRINT_META_SEPARATOR = ' · '

/** Text for one placeable print element, or null when the recipe has no value for it. */
function printMetaText(key: PrintPlacementKey, recipe: Recipe, servings: number): string | null {
  switch (key) {
    case 'printPrepTime':
      return recipe.prepTime ? `Prep: ${recipe.prepTime}m` : null
    case 'printCookTime':
      return recipe.cookTime ? `Cook: ${recipe.cookTime}m` : null
    case 'printServings':
      return recipe.servings != null ? `Serves: ${servings}` : null
    case 'printDifficulty':
      return recipe.difficulty != null
        ? recipe.difficulty.charAt(0).toUpperCase() + recipe.difficulty.slice(1)
        : null
    case 'printCategory':
      return recipe.classificationName || null
  }
}

interface FooterCell {
  key: string
  content: ReactNode
  isNode: boolean
}

const FOOTER_ALIGN_CLASS: Record<FooterAlignment, string> = {
  left: 'text-left',
  center: 'text-center',
  right: 'text-right',
}

interface PrintMetaItem {
  key: PrintPlacementKey
  text: string
}

function printMetaItems(
  zone: 'header' | 'footer',
  prefs: PrintPreferences,
  recipe: Recipe,
  servings: number,
): PrintMetaItem[] {
  return prefs.printOrder.filter((key) => prefs[key] === zone)
    .map((key) => ({ key, text: printMetaText(key, recipe, servings) }))
    .filter((item): item is PrintMetaItem => item.text !== null)
}

// skipcq: JS-R1005 -- pre-existing component-wide complexity from its many conditional
// sections. The personalNote print section adds one more conditional branch;
// prior changes replaced inline prepTime/cookTime ternaries with formatMinutesOrNA()
// calls, which reduced local branching elsewhere in the same function.
export default function RecipeDetail({
  recipe,
  actions,
  printFooter,
  personalNote,
  printPreferences = DEFAULT_PRINT_PREFERENCES,
}: RecipeDetailProps) {
  const recipeServings = recipe.servings ?? 1
  const ingredientLines = useMemo(() => splitLines(recipe.ingredients), [recipe.ingredients])
  const [currentServings, setCurrentServings] = useState(recipeServings)
  const scaledIngredientLines = useMemo(() => {
    if (recipe.servings == null || currentServings === recipe.servings) return ingredientLines
    const factor = currentServings / recipe.servings
    return ingredientLines.map((line) => (line === '' ? line : scaleQuantity(line, factor)))
  }, [currentServings, ingredientLines, recipe.servings])
  const headerItems = printMetaItems('header', printPreferences, recipe, currentServings).map(({ text }) => text)
  if (recipe.addedByName) headerItems.push(`Added by: ${recipe.addedByName}`)
  const headerLine = headerItems.join(PRINT_META_SEPARATOR)
  const footerCells: FooterCell[] = printMetaItems('footer', printPreferences, recipe, currentServings).map(
    ({ key, text }) => ({ key, content: text, isNode: false }),
  )
  if (printFooter) footerCells.push({ key: 'footer-node', content: printFooter, isNode: true })
  const footerAligns = footerAlignments(footerCells.length)
  const instructionLines = useMemo(() => splitLines(recipe.instructions), [recipe.instructions])
  const instructionSteps = useMemo(() => {
    let stepNumber = 0
    return instructionLines.map((line) => {
      if (line === '') return { isSpacer: true as const }
      stepNumber++
      return { isSpacer: false as const, content: line, number: stepNumber }
    })
  }, [instructionLines])
  const trimmedNotes = recipe.notes?.trim() || null
  const trimmedPersonalSource = recipe.personalSourceName?.trim() || null
  const hasNutrition =
    recipe.calories != null ||
    recipe.fat != null ||
    recipe.cholesterol != null ||
    recipe.sodium != null ||
    recipe.protein != null

  useEffect(() => {
    setCurrentServings(recipeServings)
  }, [recipe.id, recipeServings])

  return (
    <div className="max-w-4xl mx-auto">
      <div
        data-testid="recipe-detail-card"
        className="bg-[var(--theme-surface)] rounded-lg shadow-lg overflow-hidden print:bg-transparent print:rounded-none print:shadow-none"
      >
        {/* Header Image */}
        <CardImage
          src={recipe.imageUrl}
          alt={recipe.name}
          className="h-96 bg-[var(--theme-surface-hover)] print:hidden"
          data-testid="recipe-detail-image"
        />

        {/* Recipe Content */}
        <div className="p-4 lg:p-8 print:p-8">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between lg:gap-4 print:flex-row print:items-start print:justify-between print:gap-4 mb-4">
            <div
              className="flex-1 flex flex-col print:flex-row print:items-baseline print:justify-between"
              data-testid="title-source-wrapper"
            >
              <h1
                className={`text-4xl font-bold text-[var(--theme-fg)] ${PRINT_HEADING_DENSITY_PAGE}`}
              >
                {recipe.name}
              </h1>
              {/* Source — directly below title on screen; inline right of title on print */}
              {recipe.sourceName && (
                <p className="text-sm text-[var(--theme-fg-subtle)] mb-4 print:mb-0">
                  Source:{" "}
                  {recipe.sourceUrl && isSafeUrl(recipe.sourceUrl) ? (
                    <a
                      href={recipe.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[var(--theme-accent)] hover:text-[var(--theme-accent-hover)] transition-colors underline"
                    >
                      {recipe.sourceName}
                    </a>
                  ) : (
                    <span>{recipe.sourceName}</span>
                  )}
                  {trimmedPersonalSource && (
                    <> · {trimmedPersonalSource}</>
                  )}
                </p>
              )}
            </div>
            {actions && <div className="shrink-0 print:hidden" data-testid="actions-wrapper">{actions}</div>}
          </div>

          {/* Print-only image row: opt-in, fixed height and center crop (see print.css) */}
          {printPreferences.printShowImage && recipe.imageUrl && isSafeUrl(recipe.imageUrl) && (
            <div className="recipe-print-image hidden print:block" data-testid="recipe-print-image">
              <img src={recipe.imageUrl} alt={recipe.name} />
            </div>
          )}

          {/* Classification + taxonomy tags */}
          {((recipe.classificationId && recipe.classificationName) ||
            recipe.meals?.length ||
            recipe.courses?.length ||
            recipe.preparations?.length) && (
            <div
              className="flex flex-wrap gap-2 mb-4 print:hidden"
              data-testid="chiclet-wrapper"
            >
              {recipe.classificationId && recipe.classificationName && (
                <ClassificationBadge
                  classificationId={recipe.classificationId}
                  classificationName={recipe.classificationName}
                  linkable
                />
              )}
              <TaxonomyBadges items={recipe.meals} variant="meal" />
              <TaxonomyBadges items={recipe.courses} variant="course" />
              <TaxonomyBadges
                items={recipe.preparations}
                variant="preparation"
              />
            </div>
          )}

          {/* Recipe Meta */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8 p-4 bg-[var(--theme-bg)] rounded-lg print:hidden">
            <RecipeMetaItem
              label="Prep Time"
              value={formatMinutesOrNA(recipe.prepTime)}
            />
            <RecipeMetaItem
              label="Cook Time"
              value={formatMinutesOrNA(recipe.cookTime)}
            />
            <div>
              <p className="text-sm text-[var(--theme-fg-subtle)]">
                Servings
              </p>
              {recipe.servings == null ? (
                <p className="text-lg font-semibold text-[var(--theme-fg)]">
                  N/A
                </p>
              ) : (
                <div className="flex flex-wrap items-center gap-2 text-lg font-semibold text-[var(--theme-fg)]">
                  <div className="flex items-center gap-2 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() =>
                        setCurrentServings((prev) => Math.max(1, prev - 1))
                      }
                      disabled={currentServings <= 1}
                      aria-label="Decrease servings"
                      className="print:hidden h-7 w-7 rounded border border-[var(--theme-border)] text-sm disabled:opacity-40"
                    >
                      -
                    </button>
                    <span aria-live="polite" className="min-w-6 text-center">
                      {currentServings}
                    </span>
                    <button
                      type="button"
                      onClick={() => setCurrentServings((prev) => prev + 1)}
                      aria-label="Increase servings"
                      className="print:hidden h-7 w-7 rounded border border-[var(--theme-border)] text-sm"
                    >
                      +
                    </button>
                  </div>
                  {currentServings !== recipeServings && (
                    <button
                      type="button"
                      onClick={() => setCurrentServings(recipeServings)}
                      className="print:hidden rounded border border-[var(--theme-border)] px-2 py-1 text-xs font-medium"
                    >
                      Reset
                    </button>
                  )}
                </div>
              )}
            </div>
            <RecipeMetaItem
              label="Difficulty"
              value={recipe.difficulty ?? "N/A"}
              className="capitalize"
            />
          </div>

          {headerLine && (
            <p
              data-testid="print-meta-line"
              className="hidden print:block text-sm text-[var(--theme-fg-muted)] mb-8"
            >
              {headerLine}
            </p>
          )}

          {/* Ingredients Section */}
          <section
            className={`mb-8 print:mb-4 ${printPreferences.printShowIngredients ? '' : 'print:hidden'}`}
          >
            <h2
              className={`text-2xl font-bold text-[var(--theme-fg)] mb-4 ${PRINT_HEADING_DENSITY_SECTION}`}
            >
              Ingredients
            </h2>
            {ingredientLines.length > 0 ? (
              <ul className="space-y-2 print:columns-2 print:gap-x-8 print:space-y-1">
                {scaledIngredientLines.map((line, i) =>
                  line === "" ? (
                    <li
                      key={i}
                      className="recipe-ingredient-spacer h-2"
                      aria-hidden="true"
                      role="presentation"
                    />
                  ) : (
                    <li
                      key={i}
                      className="recipe-ingredient-item print-list-item flex items-center text-[var(--theme-fg-muted)]"
                    >
                      <span className="w-2 h-2 bg-[var(--theme-accent)] rounded-full mr-3 shrink-0 print:hidden"></span>
                      {line}
                    </li>
                  ),
                )}
              </ul>
            ) : (
              <p className="text-[var(--theme-fg-subtle)]">
                No ingredients listed
              </p>
            )}
          </section>

          {/* Instructions Section */}
          <section
            className={`mb-8 print:mb-4 ${printPreferences.printShowInstructions ? '' : 'print:hidden'}`}
          >
            <h2
              className={`text-2xl font-bold text-[var(--theme-fg)] mb-4 ${PRINT_HEADING_DENSITY_SECTION}`}
            >
              Instructions
            </h2>
            {instructionLines.length > 0 ? (
              <ol className="space-y-4 print:space-y-1">
                {instructionSteps.map((step, index) =>
                  step.isSpacer ? (
                    <li
                      key={index}
                      className="recipe-instruction-spacer h-2"
                      aria-hidden="true"
                      role="presentation"
                    />
                  ) : (
                    <li
                      key={index}
                      className="recipe-instruction-step print-list-item flex gap-4 print:block text-[var(--theme-fg-muted)]"
                    >
                      <span className="shrink-0 w-8 h-8 bg-[var(--theme-accent)] text-white rounded-full flex items-center justify-center font-semibold print:hidden">
                        {step.number}
                      </span>
                      <p className="flex-1 pt-1 print:pt-0">{step.content}</p>
                    </li>
                  ),
                )}
              </ol>
            ) : (
              <p className="text-[var(--theme-fg-subtle)]">
                No instructions provided
              </p>
            )}
          </section>

          {/* Notes Section */}
          {trimmedNotes && (
            <section
              className={`mb-8 print:mb-4 ${printPreferences.printShowNotes ? '' : 'print:hidden'}`}
            >
              <h2
                className={`text-2xl font-bold text-[var(--theme-fg)] mb-4 ${PRINT_HEADING_DENSITY_SECTION}`}
              >
                Notes
              </h2>
              <p className="whitespace-pre-wrap text-[var(--theme-fg-muted)]">
                {trimmedNotes}
              </p>
            </section>
          )}

          {/* Personal Notes Section (print-only) */}
          {personalNote && printPreferences.printShowPersonalNotes && (
            <section className="hidden print:block mb-8 print:mb-4">
              <h2
                className={`text-2xl font-bold text-[var(--theme-fg)] mb-4 ${PRINT_HEADING_DENSITY_SECTION}`}
              >
                Personal Notes
              </h2>
              <p className="whitespace-pre-wrap text-[var(--theme-fg-muted)]">
                {personalNote}
              </p>
            </section>
          )}

          {/* Nutrition Panel */}
          {hasNutrition && (
            <section className="mb-8 print:mb-4">
              <h2
                className={`text-2xl font-bold text-[var(--theme-fg)] mb-4 ${PRINT_HEADING_DENSITY_SECTION}`}
              >
                Nutrition
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 p-4 bg-[var(--theme-bg)] rounded-lg">
                {recipe.calories != null && (
                  <NutritionItem value={recipe.calories} label="Calories" />
                )}
                {recipe.fat != null && (
                  <NutritionItem value={recipe.fat} unit="g" label="Fat" />
                )}
                {recipe.cholesterol != null && (
                  <NutritionItem
                    value={recipe.cholesterol}
                    unit="mg"
                    label="Cholesterol"
                  />
                )}
                {recipe.sodium != null && (
                  <NutritionItem
                    value={recipe.sodium}
                    unit="mg"
                    label="Sodium"
                  />
                )}
                {recipe.protein != null && (
                  <NutritionItem
                    value={recipe.protein}
                    unit="g"
                    label="Protein"
                  />
                )}
              </div>
            </section>
          )}

          {footerCells.length > 0 && (
            <div
              data-testid="print-footer-row"
              className="print-footer-row hidden print:grid items-baseline gap-4 mt-4 pt-2 border-t border-[var(--theme-print-border)] text-sm text-[var(--theme-print-fg-muted)] print:break-inside-avoid"
              style={{ gridTemplateColumns: `repeat(${footerCells.length}, 1fr)` }}
            >
              {footerCells.map((cell, i) => (
                <span
                  key={cell.key}
                  data-testid="print-footer-item"
                  className={FOOTER_ALIGN_CLASS[footerAligns[i]]}
                >
                  {cell.isNode ? <span data-testid="print-footer-node">{cell.content}</span> : cell.content}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
