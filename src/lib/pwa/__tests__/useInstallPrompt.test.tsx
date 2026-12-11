import { describe, it, expect, vi, afterEach, beforeEach } from "vitest"
import { renderHook, act } from "@testing-library/react"
import { renderToString } from "react-dom/server"
import { isIosSafari, useInstallPrompt } from "@/lib/pwa/useInstallPrompt"

const IPHONE_UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1"
const IPAD_DESKTOP_UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15"

type MqlListener = (e: { matches: boolean }) => void

function mockMatchMedia(matches: boolean) {
  const listeners = new Set<MqlListener>()
  const mql = {
    matches,
    addEventListener: (_: string, l: MqlListener) => listeners.add(l),
    removeEventListener: (_: string, l: MqlListener) => listeners.delete(l),
  }
  window.matchMedia = vi.fn().mockReturnValue(mql) as unknown as typeof window.matchMedia
  return { mql, listeners }
}

function makePromptEvent(outcome: "accepted" | "dismissed") {
  const e = new Event("beforeinstallprompt", { cancelable: true }) as Event & {
    prompt: ReturnType<typeof vi.fn>
    userChoice: Promise<{ outcome: string }>
  }
  e.prompt = vi.fn().mockResolvedValue(undefined)
  e.userChoice = Promise.resolve({ outcome })
  return e
}

beforeEach(() => {
  mockMatchMedia(false)
})
afterEach(() => {
  vi.restoreAllMocks()
  delete (navigator as unknown as Record<string, unknown>).standalone
})

describe("isIosSafari", () => {
  it("detects iPhone Safari", () => {
    expect(isIosSafari(IPHONE_UA, "iPhone", 5)).toBe(true)
  })
  it("T7: detects iPadOS desktop-class UA", () => {
    expect(isIosSafari(IPAD_DESKTOP_UA, "MacIntel", 5)).toBe(true)
  })
  it("rejects common iOS in-app webviews", () => {
    for (const tag of ["FBAN/FBIOS", "Instagram 300.0", "Line/13.0", "GSA/300", "MicroMessenger/8"]) {
      expect(isIosSafari(`${IPHONE_UA} ${tag}`, "iPhone", 5)).toBe(false)
    }
  })
  it("rejects a real Mac (no touch)", () => {
    expect(isIosSafari(IPAD_DESKTOP_UA, "MacIntel", 0)).toBe(false)
  })
  it("T8: rejects CriOS/FxiOS", () => {
    expect(isIosSafari(IPHONE_UA + " CriOS/120", "iPhone", 5)).toBe(false)
    expect(isIosSafari(IPHONE_UA + " FxiOS/120", "iPhone", 5)).toBe(false)
  })
})

describe("useInstallPrompt", () => {
  it("starts empty", () => {
    const { result } = renderHook(() => useInstallPrompt())
    expect(result.current.canInstall).toBe(false)
    expect(result.current.isInstalled).toBe(false)
  })

  it("T1: beforeinstallprompt sets canInstall and prevents default", () => {
    const { result } = renderHook(() => useInstallPrompt())
    const e = makePromptEvent("accepted")
    act(() => {
      window.dispatchEvent(e)
    })
    expect(result.current.canInstall).toBe(true)
    expect(e.defaultPrevented).toBe(true)
  })

  it("T2: accepted prompt calls prompt once and clears canInstall", async () => {
    const { result } = renderHook(() => useInstallPrompt())
    const e = makePromptEvent("accepted")
    act(() => {
      window.dispatchEvent(e)
    })
    let outcome
    await act(async () => {
      outcome = await result.current.promptInstall()
    })
    expect(e.prompt).toHaveBeenCalledTimes(1)
    expect(outcome).toBe("accepted")
    expect(result.current.canInstall).toBe(false)
  })

  it("T3: dismissed prompt clears canInstall without throwing", async () => {
    const { result } = renderHook(() => useInstallPrompt())
    act(() => {
      window.dispatchEvent(makePromptEvent("dismissed"))
    })
    let outcome
    await act(async () => {
      outcome = await result.current.promptInstall()
    })
    expect(outcome).toBe("dismissed")
    expect(result.current.canInstall).toBe(false)
  })

  it("promptInstall resolves unavailable without a stashed event", async () => {
    const { result } = renderHook(() => useInstallPrompt())
    let outcome
    await act(async () => {
      outcome = await result.current.promptInstall()
    })
    expect(outcome).toBe("unavailable")
  })

  it("T4: appinstalled sets isInstalled and clears canInstall", () => {
    const { result } = renderHook(() => useInstallPrompt())
    act(() => {
      window.dispatchEvent(makePromptEvent("accepted"))
    })
    act(() => {
      window.dispatchEvent(new Event("appinstalled"))
    })
    expect(result.current.isInstalled).toBe(true)
    expect(result.current.canInstall).toBe(false)
  })

  it("T5: standalone display-mode yields isInstalled", () => {
    mockMatchMedia(true)
    const { result } = renderHook(() => useInstallPrompt())
    expect(result.current.isInstalled).toBe(true)
  })

  it("display-mode change event marks installed", () => {
    const { mql, listeners } = mockMatchMedia(false)
    const { result } = renderHook(() => useInstallPrompt())
    act(() => {
      listeners.forEach((l) => l({ matches: true }))
    })
    expect(mql.matches).toBe(false)
    expect(result.current.isInstalled).toBe(true)
  })

  it("T6: navigator.standalone yields isInstalled", () => {
    Object.defineProperty(navigator, "standalone", { value: true, configurable: true })
    const { result } = renderHook(() => useInstallPrompt())
    expect(result.current.isInstalled).toBe(true)
  })

  it("T9: unmount removes listeners", () => {
    const add = vi.spyOn(window, "addEventListener")
    const remove = vi.spyOn(window, "removeEventListener")
    const { unmount } = renderHook(() => useInstallPrompt())
    unmount()
    for (const name of ["beforeinstallprompt", "appinstalled"]) {
      const added = add.mock.calls.find((c) => c[0] === name)
      expect(added).toBeTruthy()
      expect(remove).toHaveBeenCalledWith(name, added![1])
    }
  })

  it("T10: server render yields initial empty state; hydrate logs no warning", async () => {
    function Probe() {
      const s = useInstallPrompt()
      return <span>{s.canInstall || s.isIos || s.isInstalled ? "x" : ""}</span>
    }
    expect(renderToString(<Probe />)).toBe("<span></span>")

    Object.defineProperty(navigator, "userAgent", { value: IPHONE_UA, configurable: true })
    const err = vi.spyOn(console, "error").mockImplementation(() => {})
    const { hydrateRoot } = await import("react-dom/client")
    const el = document.createElement("div")
    // Server markup for the initial (empty) state is a single empty span.
    el.appendChild(document.createElement("span"))
    document.body.appendChild(el)
    await act(async () => {
      hydrateRoot(el, <Probe />)
    })
    expect(err).not.toHaveBeenCalled()
    expect(el.textContent).toBe("x")
  })
})
