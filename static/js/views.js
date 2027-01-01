(() => {
  for (const element of document.querySelectorAll("[data-mj-views]")) {
    const path = new URL(element.dataset.mjViews, location.origin).pathname;
    const key = "mjk2-view:" + path;
    let counted = false;
    try { counted = sessionStorage.getItem(key) === "1"; } catch {}
    const request = counted
      ? fetch("/api/views?path=" + encodeURIComponent(path))
      : fetch("/api/views", {
          method: "POST",
          headers: {"Content-Type": "application/json"},
          body: JSON.stringify({path})
        });
    request.then(response => {
      if (!response.ok) throw new Error("Views unavailable");
      return response.json();
    }).then(data => {
      if (!Number.isSafeInteger(data.views)) return;
      element.textContent = data.views.toLocaleString("zh-TW");
      try { sessionStorage.setItem(key, "1"); } catch {}
    }).catch(() => { element.textContent = "—"; });
  }
})();
