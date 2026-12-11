(() => {
  const q = new URLSearchParams(location.search);
  const full = q.get("ver") === "full";
  document.body.classList.add(full ? "is-full" : "is-client");
  if (q.get("embed") === "1") document.body.classList.add("is-embed");
  if (!full) document.querySelectorAll("section.sheet.full-only").forEach((s) => s.remove());
  const sheets = [...document.querySelectorAll(".sheet")];
  sheets.forEach((s, i) => s.querySelectorAll("[data-page]").forEach((n) => { n.textContent = `стр. ${i + 1} из ${sheets.length}`; }));
  const root = document.getElementById("sheets");
  const fit = () => {
    if (window.matchMedia("print").matches) { root.style.zoom = ""; return; }
    const pad = window.innerWidth < 600 ? 16 : 48;
    root.style.zoom = Math.min(1, (window.innerWidth - pad) / 794).toFixed(4);
  };
  fit();
  window.addEventListener("resize", fit);
  window.addEventListener("beforeprint", () => { root.style.zoom = ""; });
  window.addEventListener("afterprint", fit);
})();
