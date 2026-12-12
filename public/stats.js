const refresh = document.querySelector("button"),
  box = document.querySelector("#data");
refresh.onclick = async () => {
  refresh.disabled = true;
  refresh.textContent = "Checking…";
  try {
    const r = await fetch("/api/counts", { signal: AbortSignal.timeout(8000) });
    const data = await r.json();
    if (!r.ok) throw Error();
    box.innerHTML =
      Object.entries({
        visit: "Page loads",
        sample: "Sample maps",
        map: "Imported maps",
        import_error: "Failed imports",
        download: "Download clicks",
        share: "Share handoffs",
      })
        .map(
          ([k, v]) =>
            "<p>" + v + "<b>" + Number(data[k]).toLocaleString() + "</b></p>",
        )
        .join("") +
      "<small>Checked " +
      new Date().toLocaleTimeString() +
      "</small>";
  } catch {
    box.textContent = "Totals unavailable. Try again.";
  } finally {
    refresh.disabled = false;
    refresh.textContent = "Refresh";
  }
};
refresh.click();
