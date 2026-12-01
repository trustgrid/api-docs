export async function restoreLegacyBookmark(location, history, fetchLinks = fetch) {
  if (location.pathname !== '/' || !location.hash.startsWith('#tag/')) return;

  const links = await fetchLinks('/legacy-links.json')
    .then(response => response.ok ? response.json() : {})
    .catch(() => ({}));
  const path = links[location.hash];
  if (path) history.replaceState(null, '', path + location.search);
}
