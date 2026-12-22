/* Страница объекта для заказчика (С-4, К-4).
   Экран рисует общий компонент object-view.js: тот же, что в кабинете исполнителя в разделе «Заказы».
   Здесь — только вид заказчика: смотреть материалы, согласовать или написать замечание. */
import { OBJ_SETS, objBuild } from "./object-data.js?v=ob3";
import { objCreate, objHtml } from "./object-view.js?v=ob3";

const root = document.documentElement;
const pref = matchMedia("(prefers-color-scheme: dark)");
const themeBtn = document.querySelector("[data-testid=button-theme]");
let manual = false;
const setTheme = (d) => { root.dataset.theme = d ? "dark" : "light"; themeBtn.setAttribute("aria-label", d ? "Включить светлую тему" : "Включить тёмную тему"); themeBtn.setAttribute("aria-pressed", String(d)); };
setTheme(pref.matches);
pref.addEventListener("change", ({ matches }) => { if (!manual) setTheme(matches); });
themeBtn.addEventListener("click", () => { manual = true; setTheme(root.dataset.theme !== "dark"); });

const P = new URLSearchParams(location.search);
const who = { studio: P.get("by") || "Дизайн-студия · демо", lead: P.get("lead") || "Мария Левина, дизайнер", phone: "+7 918 444 55 66" };
let set = OBJ_SETS[P.get("set")] ? P.get("set") : "design";
const view = document.getElementById("ob-view"), objs = {};
const obj = () => (objs[set] ||= objCreate({ id: `page-${set}`, data: objBuild({ set }), view: "client", tab: P.get("tab"), room: P.get("room"), section: P.get("section"), who, change: render }));

function render(top) {
  const x = obj();
  view.innerHTML = objHtml(x);
  document.querySelectorAll(".kp-demo [data-set]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.set === set)));
  document.title = `${x.d.title} · RemCard`;
  const q = new URLSearchParams(P);
  q.delete("view"); q.set("set", set); q.set("tab", x.tab);
  x.tab === "rooms" && x.room ? q.set("room", x.room) : q.delete("room");
  q.delete("section");
  history.replaceState(null, "", `${location.pathname}?${q}`);
  if (top) window.scrollTo(0, 0);
}
document.addEventListener("click", (e) => {
  const sw = e.target.closest(".kp-demo [data-set]");
  if (!sw) return;
  set = sw.dataset.set; const x = obj(); x.tab = "overview"; x.asking = "";
  render(true);
});
render();
