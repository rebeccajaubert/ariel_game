export async function registerOfflineShell(status: HTMLElement) {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  status.hidden = false
  status.textContent = 'Preparing offline access…'
  try {
    await navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`)
    const ready = () => {
      if (!navigator.serviceWorker.controller) return
      status.textContent = 'Available offline'
      navigator.serviceWorker.removeEventListener('controllerchange', ready)
    }
    navigator.serviceWorker.addEventListener('controllerchange', ready)
    ready()
  } catch {
    status.textContent = 'Offline access unavailable. Reload to try again.'
  }
}
