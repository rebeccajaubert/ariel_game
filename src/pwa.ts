export async function registerOfflineShell(status: HTMLElement) {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  status.hidden = false
  status.textContent = 'Préparation de l’accès hors ligne…'
  try {
    await navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`)
    const ready = () => {
      if (!navigator.serviceWorker.controller) return
      status.textContent = 'Disponible hors ligne'
      navigator.serviceWorker.removeEventListener('controllerchange', ready)
    }
    navigator.serviceWorker.addEventListener('controllerchange', ready)
    ready()
  } catch {
    status.textContent = 'Accès hors ligne indisponible. Recharge la page pour réessayer.'
  }
}
