/**
 * Registra o service worker apenas no build de produção.
 * Em desenvolvimento o Vite continua com HMR e sem cache interveniente.
 */
export function registerServiceWorker() {
  if (!import.meta.env.PROD) return
  if (!('serviceWorker' in navigator)) return

  function register() {
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {
      // PWA é um enhancement: falha de registro não impede o app de funcionar.
    })
  }

  if (document.readyState === 'complete') {
    register()
  } else {
    window.addEventListener('load', register, { once: true })
  }
}
