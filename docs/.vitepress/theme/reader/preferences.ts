export const preferenceKey = 'suzhe.type.v1'
export const defaults = { font: 'system', size: 17, leading: 1.88 }
export type Preferences = typeof defaults

export function readPreferences() {
  try {
    const saved = JSON.parse(localStorage.getItem(preferenceKey) || 'null')
    if (
      saved &&
      ['system', 'maple', 'serif'].includes(saved.font) &&
      Number.isInteger(saved.size) &&
      saved.size >= 15 &&
      saved.size <= 22 &&
      typeof saved.leading === 'number' &&
      saved.leading >= 1.6 &&
      saved.leading <= 2.2
    ) {
      return saved as Preferences
    }
  } catch {
    /* The reader works without persistent storage. */
  }
  return { ...defaults }
}
export function applyPreferences(prefs: Preferences) {
  const root = document.documentElement
  root.dataset.readerFont = prefs.font
  root.style.setProperty('--reader-size', prefs.size + 'px')
  root.style.setProperty('--reader-leading', String(prefs.leading))
}
