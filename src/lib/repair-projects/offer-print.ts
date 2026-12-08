/** Печать листа КП — как partner/routes.js printSheet + .rt-printing в CSS. */
export function printOfferSheet(source: HTMLElement | null): boolean {
  if (!source || typeof document === "undefined") return false;
  let box = document.getElementById("rt-print");
  if (!box) {
    box = document.createElement("div");
    box.id = "rt-print";
    document.body.append(box);
  }
  box.innerHTML = source.outerHTML;
  document.documentElement.classList.add("rt-printing");
  const done = () => {
    document.documentElement.classList.remove("rt-printing");
    box!.innerHTML = "";
  };
  window.addEventListener("afterprint", done, { once: true });
  window.print();
  return true;
}