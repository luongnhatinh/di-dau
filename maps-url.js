function mapsURL(value) {
  try {
    const u = new URL(value);
    if (u.protocol !== 'https:' || u.username || u.password || u.port)
      return null;
    if (
      u.hostname === 'maps.app.goo.gl' ||
      (u.hostname === 'goo.gl' && u.pathname.startsWith('/maps/')) ||
      /^maps\.google\.(com|com\.vn|vn)$/.test(u.hostname) ||
      (/^(www\.)?google\.(com|com\.vn|vn)$/.test(u.hostname) &&
        /^\/maps(\/|$)/.test(u.pathname))
    )
      return u;
  } catch {}
  return null;
}
if (typeof module !== 'undefined') module.exports = mapsURL;
