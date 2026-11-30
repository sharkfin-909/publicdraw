/**
 * Google Analytics (GA4, `public.gaId`), in production builds only, so local
 * development never reports itself as traffic. An empty NUXT_PUBLIC_GA_ID
 * turns it off.
 *
 * Page views are sent here, one per page, never by GA on its own: a receipt's
 * address carries the entrant's salt in its fragment (#…), and that is theirs,
 * not Google's. So every page_location is the address without the fragment,
 * and the stream's "page changes based on browser history events" must stay
 * off, or GA would count each page twice with addresses of its own.
 */
export default defineNuxtPlugin((nuxtApp) => {
  const id = (useRuntimeConfig().public.gaId as string) || ''
  if (import.meta.dev || !/^G-[A-Z0-9]+$/.test(id)) return

  const w = window as unknown as { dataLayer: unknown[]; gtag: (...args: unknown[]) => void }
  w.dataLayer = w.dataLayer || []
  w.gtag = function gtag() {
    // gtag.js reads the arguments object itself, not an array.
    // eslint-disable-next-line prefer-rest-params
    w.dataLayer.push(arguments)
  }
  w.gtag('js', new Date())
  w.gtag('config', id, { send_page_view: false })

  const script = document.createElement('script')
  script.async = true
  script.src = `https://www.googletagmanager.com/gtag/js?id=${id}`
  document.head.appendChild(script)

  // Once the page has rendered and its head has been written (the title lands
  // a frame after page:finish), so the title is the new page's own.
  nuxtApp.hook('page:finish', () => {
    requestAnimationFrame(() =>
      setTimeout(() =>
        w.gtag('event', 'page_view', {
          page_location: location.origin + location.pathname + location.search,
          page_title: document.title,
        }),
      ),
    )
  })
})
