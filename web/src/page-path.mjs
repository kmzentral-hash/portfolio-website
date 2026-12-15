/** @param {string} pathname */
export function normalizePagePath(pathname) {
  return pathname.replace(/\/+$/, '').toLowerCase() || '/'
}
