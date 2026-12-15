// Service worker mínimo, só para tornar o app instalável ("Adicionar à Tela de Início").
// Intencionalmente NÃO faz cache de dados/API nem funciona offline: ver memory/DECISIONS.md
// ("PWA instalável sem sync offline"). Sem isso, Chrome/Safari não oferecem instalar o app.

self.addEventListener('install', () => {
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim())
})

// Sem listener de 'fetch': todas as requisições seguem direto para a rede, como se não houvesse
// service worker nenhum — isso é proposital.
