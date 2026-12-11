import { describe, it, expect, vi, beforeEach } from "vitest"
import { render, screen, fireEvent, act } from "@testing-library/react"

type HookState = {
  canInstall: boolean
  isInstalled: boolean
  isIos: boolean
  promptInstall: () => Promise<string>
}
let hook: HookState
vi.mock("@/lib/pwa/useInstallPrompt", () => ({ useInstallPrompt: () => hook }))

import InstallAppButton from "@/components/pwa/InstallAppButton"

beforeEach(() => {
  hook = { canInstall: false, isInstalled: false, isIos: false, promptInstall: vi.fn().mockResolvedValue("accepted") }
})

const FILTERED = /(^|[\s_-])(ad|ads|adv|sponsor|sponsored|promo|promotion|banner)([\s_-]|$)/i

function collectAttrs(root: Element): string[] {
  const out: string[] = []
  root.querySelectorAll("*").forEach((el) => {
    for (const a of Array.from(el.attributes)) {
      if (a.name === "class" || a.name === "id" || a.name.startsWith("data-")) out.push(a.value)
    }
  })
  return out
}

describe("InstallAppButton visibility", () => {
  it("T16: renders nothing on unsupported browsers", () => {
    const { container } = render(<InstallAppButton />)
    expect(container).toBeEmptyDOMElement()
  })

  it("T11: Chromium installable renders button and click calls promptInstall", () => {
    hook.canInstall = true
    render(<InstallAppButton />)
    fireEvent.click(screen.getByRole("button", { name: "Install App" }))
    expect(hook.promptInstall).toHaveBeenCalledTimes(1)
  })

  it("T12: entry disappears once canInstall turns false", () => {
    hook.canInstall = true
    const { container, rerender } = render(<InstallAppButton />)
    hook = { ...hook, canInstall: false }
    rerender(<InstallAppButton />)
    expect(container).toBeEmptyDOMElement()
  })

  it("T13: standalone renders nothing", () => {
    hook.canInstall = true
    hook.isInstalled = true
    const { container } = render(<InstallAppButton />)
    expect(container).toBeEmptyDOMElement()
  })

  it("T14: iOS Safari renders button", () => {
    hook.isIos = true
    render(<InstallAppButton />)
    expect(screen.getByRole("button", { name: "Install App" })).toBeInTheDocument()
  })

  it("T15: iOS standalone renders nothing", () => {
    hook.isIos = true
    hook.isInstalled = true
    const { container } = render(<InstallAppButton />)
    expect(container).toBeEmptyDOMElement()
  })

  it("calls onNavigate after Chromium activation", async () => {
    hook.canInstall = true
    const onNavigate = vi.fn()
    render(<InstallAppButton onNavigate={onNavigate} />)
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Install App" }))
    })
    expect(onNavigate).toHaveBeenCalled()
  })
})

describe("iOS instructions dialog", () => {
  beforeEach(() => {
    hook.isIos = true
  })

  it("T17: opens accessible dialog with focus inside and copy", () => {
    render(<InstallAppButton />)
    fireEvent.click(screen.getByRole("button", { name: "Install App" }))
    const dialog = screen.getByRole("dialog")
    expect(dialog).toHaveAttribute("aria-modal", "true")
    expect(dialog).toHaveAccessibleName()
    expect(dialog).toHaveTextContent("Tap Share, then Add to Home Screen.")
    expect(dialog.contains(document.activeElement)).toBe(true)
  })

  it("T18: Escape closes and restores focus to trigger", () => {
    render(<InstallAppButton />)
    const trigger = screen.getByRole("button", { name: "Install App" })
    trigger.focus()
    fireEvent.click(trigger)
    fireEvent.keyDown(document, { key: "Escape" })
    expect(screen.queryByRole("dialog")).toBeNull()
    expect(document.activeElement).toBe(trigger)
  })

  it("traps Tab inside the dialog", () => {
    render(<InstallAppButton />)
    fireEvent.click(screen.getByRole("button", { name: "Install App" }))
    const gotIt = screen.getByRole("button", { name: "Got It" })
    expect(fireEvent.keyDown(gotIt, { key: "Tab" })).toBe(false)
    expect(fireEvent.keyDown(gotIt, { key: "Tab", shiftKey: true })).toBe(false)
    expect(document.activeElement).toBe(gotIt)
  })

  it("T19: Got It closes the dialog", () => {
    render(<InstallAppButton />)
    fireEvent.click(screen.getByRole("button", { name: "Install App" }))
    fireEvent.click(screen.getByRole("button", { name: "Got It" }))
    expect(screen.queryByRole("dialog")).toBeNull()
  })
})

describe("markup safety", () => {
  it("T21: no filtered class/id/data values and no emoji in any state", () => {
    const states: Partial<HookState>[] = [{ canInstall: true }, { isIos: true }]
    for (const s of states) {
      hook = { ...hook, canInstall: false, isIos: false, ...s }
      const { container, unmount } = render(<InstallAppButton />)
      if (s.isIos) fireEvent.click(screen.getByRole("button", { name: "Install App" }))
      const values = collectAttrs(container).concat(collectAttrs(document.body))
      for (const v of values) {
        expect(v).not.toMatch(FILTERED)
        expect(v).not.toContain("adsbygoogle")
      }
      expect(document.body.textContent).not.toMatch(/\p{Extended_Pictographic}/u)
      unmount()
    }
  })
})
