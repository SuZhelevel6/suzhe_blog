// Only emitted on the Android system index. The static host cannot see query
// strings, so choose from its three pre-rendered panels before the first paint.
// Handle taps during the module download, then hand off to SystemLayers.vue.
export const systemLayerHead = `(() => {
  const root = document.documentElement
  const url = new URL(location.href)
  function select(id) {
    if (id === 'kernel' || id === 'framework') root.dataset.initialLayer = id
    else delete root.dataset.initialLayer
  }
  select(url.searchParams.get('layer'))
  function earlyClick(event) {
    const hit = event.target.closest('.system-layers [data-pick]')
    if (!hit) return
    const id = hit.dataset.pick
    select(id)
    const next = new URL(location.href)
    next.searchParams.set('layer', id)
    history.replaceState(history.state, '', next)
  }
  document.addEventListener('click', earlyClick)
  document.addEventListener('sz:layers-ready', () => {
    document.removeEventListener('click', earlyClick)
    delete root.dataset.initialLayer
  }, { once: true })
})()`
