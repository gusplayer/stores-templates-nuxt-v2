// server-middleware/redirect-moved-stores.js
// CommonJS (Nuxt 2 + Vercel)
//
// Stores that moved to Tiendy: every visit to their old address on Komercia
// goes to the same page of the new store, so old links, ads and bookmarks keep
// working after the cutover. Tiendy understands Komercia's paths
// (/productos/<slug>, /productos?category=…, /blog/…, /wa/<id>/…), so the path
// and the query string travel as they are; only the cart has another name.
//
// A store is listed here only on the cutover date its owner agreed. Until then
// its Komercia site stays open and the Komercia bridge copies its new products,
// changes and sales to Tiendy (ventas-ai, docs/32).
//
// 302 on purpose: while a store is in transition it can come back to Komercia
// by removing its line, and no browser keeps the redirect cached.

// Komercia subdomain (<subdomain>.komercia.store), in lowercase -> its Tiendy address.
const BY_SUBDOMAIN = {
  // bebook: 'https://bebook.tiendy.co',
}

// The store's own domain, when it still points at Komercia -> its Tiendy address.
const BY_HOST = {
  // 'www.bebook.com.co': 'https://bebook.tiendy.co',
}

// Komercia path -> Tiendy path, where the name changed.
const RENAMED = {
  '/cart': '/carrito',
}

function targetFor(host) {
  const h = String(host || '').toLowerCase().split(':')[0]
  if (BY_HOST[h]) return BY_HOST[h]
  const m = h.match(/^([a-z0-9-]+)\.komercia\.store$/)
  return m ? BY_SUBDOMAIN[m[1]] || null : null
}

function redirectMovedStores(req, res, next) {
  const host = req.headers['x-forwarded-host'] || req.headers.host || ''
  const target = targetFor(host)
  if (!target) return next()

  const url = req.url || '/'
  // The build's own files keep loading for a page already open.
  if (url.startsWith('/_nuxt/')) return next()

  // Only the first '?' separates the path: a value may carry another one.
  const cut = url.indexOf('?')
  const pathname = cut === -1 ? url : url.slice(0, cut)
  const query = cut === -1 ? '' : url.slice(cut + 1)
  const path = RENAMED[pathname] || pathname
  const location = target.replace(/\/$/, '') + path + (query ? '?' + query : '')

  res.writeHead(302, { Location: location, 'Cache-Control': 'no-store' })
  return res.end()
}

module.exports = redirectMovedStores
module.exports.targetFor = targetFor
module.exports.BY_SUBDOMAIN = BY_SUBDOMAIN
module.exports.BY_HOST = BY_HOST
