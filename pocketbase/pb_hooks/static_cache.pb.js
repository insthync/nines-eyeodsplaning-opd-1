// Without Cache-Control, browsers may reuse an old index.html for days, and with it the
// old ?v= asset URLs. "no-cache" still allows caching but requires a check (304) first.
routerUse((e) => {
  const path = e.request.url.path;
  if (!path.startsWith("/api/") && !path.startsWith("/_/")) {
    e.response.header().set("Cache-Control", "no-cache");
  }
  return e.next();
});
