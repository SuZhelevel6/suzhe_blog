export const ico = (name) => `<svg class="ico" aria-hidden="true"><use href="#a-${name}"/></svg>`
export function controls(root) {
  const $ = (s, r = root) => r.querySelector(s)
  const $$ = (s, r = root) => Array.from(r.querySelectorAll(s))
  function choices(id, cb, defaultValue = 0) {
    const buttons = $$('button[data-value]', $(id))
    const select = (v) => {
      buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.value === String(v))))
      cb(Number(v))
    }
    buttons.forEach((b) => b.addEventListener('click', () => select(b.dataset.value)))
    select(defaultValue)
    return select
  }
  return { $, $$, choices }
}
