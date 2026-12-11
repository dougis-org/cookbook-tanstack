import type { ThemeId } from '@/contexts/ThemeContext'

// Browser-chrome colors per theme. Must equal `--theme-bg` in
// design-system/tokens/colors-and-type.css (enforced by theme-colors.test.ts).
export const THEME_COLORS: Record<ThemeId, string> = {
  dark: '#0f172a',
  'dark-greens': '#103c48',
  'light-cool': '#f1f5f9',
  'light-warm': '#fffbeb',
}

const DEFAULT_COLOR = THEME_COLORS.dark

export function getThemeColor(id: string): string {
  return Object.prototype.hasOwnProperty.call(THEME_COLORS, id)
    ? THEME_COLORS[id as ThemeId]
    : DEFAULT_COLOR
}

export function applyThemeColor(id: string): void {
  if (typeof document === 'undefined') return
  let meta = document.head.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
  if (!meta) {
    meta = document.createElement('meta')
    meta.name = 'theme-color'
    document.head.appendChild(meta)
  }
  meta.setAttribute('content', getThemeColor(id))
}

function serialize(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c')
}

// Inline pre-paint script: sets the html class and the theme-color meta before first paint.
// Migrates legacy 'light' -> 'light-cool'. Only theme data is serialized (escaped for <script>).
export function buildThemeInitScript(ids: readonly string[], colors: Record<string, string>): string {
  // The SSR <meta> sits later in <head> than this script, so on first run it may not exist yet.
  // Create a temporary one (correct color before paint), then hand over to the SSR tag on
  // DOMContentLoaded so exactly one tag remains for React to hydrate.
  return `{var c=${serialize(colors)},ids=${serialize(ids)},t="dark";try{var s=localStorage.getItem("cookbook-theme");if(s==="light"){s="light-cool";try{localStorage.setItem("cookbook-theme","light-cool");}catch(e){}}if(ids.indexOf(s)>-1){t=s;}}catch(e){}document.documentElement.className=t;var q='meta[name="theme-color"]',m=document.querySelector(q);if(m){m.setAttribute("content",c[t]);}else{m=document.createElement("meta");m.name="theme-color";m.setAttribute("data-theme-init","");m.setAttribute("content",c[t]);document.head.appendChild(m);document.addEventListener("DOMContentLoaded",function(){var a=document.querySelectorAll(q),k=null,i;for(i=0;i<a.length;i++){if(!a[i].hasAttribute("data-theme-init")){k=a[i];}}if(k){k.setAttribute("content",c[t]);m.remove();}else{m.removeAttribute("data-theme-init");}});}}`
}
