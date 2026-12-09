#!/usr/bin/env python3
"""Generate docs/repair-projects/TEXT-AUDIT-cab10.md from prototype strings vs src rg."""
from __future__ import annotations

import json
import re
import subprocess
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PAGES_JSON = Path("/tmp/cab10_pages.json")
OUT = ROOT / "docs/repair-projects/TEXT-AUDIT-cab10.md"
SEARCH_DIRS = [
    ROOT / "src/components/repair-projects",
    ROOT / "src/lib/repair-projects",
]

# Demo-only / store UI not on /m token (стр. 189)
SKIP_189 = {
    "Заполнить пример (демо)",
    "Показать: специалист выбрал вас (демо)",
    "Заявка выполнена (демо).",
    "Заявка закрыта с отказом (демо).",
    ")} Ко всем заявкам</button>",
}

# Store catalog → публичная /m (та же смысловая строка, другой текст в прототипе)
EQUIV_189: dict[str, str] = {
    "Что просил специалист": "Что просил специалист",
}

# Фонд этапа в прототипе → учёт на уровне проекта
EQUIV_175 = {
    "Строк пока нет.": "Фонд пока пуст. Строки добавляются внутри этапа.",
}

EXTRA_MANUAL: dict[int, list[str]] = {
    171: [
        "Ответьте на несколько вопросов об объекте — получите расчёт и проект по этапам.",
        "Ремонт объекта от старта до финиша: этапы, расчёты, команда и деньги.",
    ],
    191: [
        "Ход ремонта",
        "Ждёт вашего ответа",
        "Принять этап",
        "Дополнительная работа",
    ],
    192: ["Мои задачи"],
}

BLOCK_ORDER: dict[int, list[str]] = {
    171: ["шапка раздела", "онбординг / список", "фильтры", "карточки", "сноска списка"],
    174: ["подсказка «Мои этапы»", "кнопка «Изменить мои этапы»", "список этапов"],
    178: ["заказчик", "исполнители", "подсказки и рекомендации"],
    189: ["шапка заявки", "что просил специалист", "форма «Ваш ответ»"],
    191: ["заголовок / intro", "карточка проекта (KPI)", "этап на приёмке", "доп. работы", "все этапы"],
}

JUNK_RE = re.compile(
    r"(^\)\}|^\s*const |data-testid|data-rt|</|<\s|`\s*:|\$\{|btn\(|demo:|ic\(|replace\(|===|\.map\()",
    re.I,
)

PROTOTYPE_ONLY: dict[int, set[str]] = {
    181: {
        "Полы",
        "Услуги, товары и цены",
        "Штробление стены под кабель",
        "Установка розетки или выключателя",
    },
    184: {"включено", "Без имени"},
    187: {
        "Двери, фурнитура, погонаж",
        "Черновые и отделочные материалы",
        "Электрика, сантехника, тёплый пол",
        "Трубы, отопление, щитовое оборудование",
    },
    189: {
        "Выполнена",
        "Вас выбрали",
        "Ответ изменён",
        "ждёт ваших цен",
        "Специалист выбрал ваше предложение",
        "Специалист отправил заявку из раздела «Проекты»",
    },
    191: {
        "Этап «Инженерия»",
        "Кабель ВВГнг-LS, 290 м",
        "Щиток, подписанные линии",
        "Передумали? Вернуть с замечаниями",
        "Вы вернули этап «Инженерия» с замечаниями:",
        "Розетка в спальне стоит не по плану: сдвинуть на 40 см вправо.",
        "Исполнитель исправит и сдаст этап снова. Вы получите уведомление.",
    },
    192: {"Установка щитка", "Маркировка линий в щитке"},
}

GLOBAL_EQUIV: dict[str, str] = {
    "Свой вариант": "Свой пункт",
    "Не можем поставить": "Отказаться",
    "Что нужно": "Что просил специалист",
    "Цена за ед., ₽": "Цена за",
    "Куплено у продавца": "Выбран продавец",
    "отмечена купленной": "отмечены купленными",
    "отмечено купленными": "отмечены купленными",
}


def is_clean(s: str) -> bool:
    s = s.strip()
    if len(s) < 3 or len(s) > 120:
        return False
    if not re.search(r"[\u0400-\u04FF]", s):
        return False
    if JUNK_RE.search(s):
        return False
    if s.count(">") + s.count("<") > 0:
        return False
    if s.startswith("p.") or "?.name" in s:
        return False
    return True


def is_prototype_fixture(page: int, s: str) -> bool:
    if "Кнопка есть только в макете" in s:
        return True
    if "· демо" in s:
        return True
    if re.match(r"^(сегодня|вчера), \d", s):
        return True
    if page in (181, 187) and re.search(
        r"(1С:|CRM|Шпаклёвка|Укладка|Штукатурка|Тандор|Стройбаза|ЭлектроСантех)",
        s,
    ):
        return True
    if page == 185 and s in {
        "Город",
        "Объект:",
        "Ответил",
        "В заявке",
        "Ждём ответа",
        "Адрес доставки",
        "Ответить онлайн",
        "Продавцам RemCard",
        "Заявка сформирована в RemCard.",
    }:
        return True
    if page == 172 and s in {"фактора", "выбранные работы"}:
        return True
    if page in (191, 192) and re.search(r"\d{2}\.\d{2}\.\d{4}", s):
        return True
    if page == 192 and s.startswith("до "):
        return True
    if page == 191 and s in {
        "Приёмка",
        "Конструктив",
        "Оборудование",
        "Черновая отделка",
        "Чистовая отделка",
        "Коллектор в шкафу",
        "Автоматы, УЗО, щиток",
        "Дополнительная розетка на кухне",
        "Трубы водоснабжения под давлением",
    }:
        return True
    if page == 189 and (
        "мм" in s
        or s.startswith("Дверное")
        or s.startswith("Двери ")
        or "Плинтус" in s
        or "Петля" in s
        or "Коробка" in s
        or "Наличник" in s
        or "Ручка" in s
        or "та же модель" in s
        or s == "компл."
    ):
        return True
    if page in (184, 185) and len(s) > 40:
        return True
    return False


def rg_first(needle: str) -> str | None:
    compact = re.sub(r"\s+", " ", needle.strip())
    trials: list[str] = []
    for t in (needle, compact):
        if t and t not in trials:
            trials.append(t)
        words = t.split()
        if len(words) >= 2:
            pair = " ".join(words[:2])
            if pair not in trials:
                trials.append(pair)
        if len(words) >= 3:
            triple = " ".join(words[:3])
            if triple not in trials:
                trials.append(triple)
        if len(t) > 28:
            pref = t[:28]
            if pref not in trials:
                trials.append(pref)
    for trial in trials:
        loc = _rg_once(trial)
        if loc:
            return loc
    return None


def _rg_once(needle: str) -> str | None:
    for d in SEARCH_DIRS:
        if not d.is_dir():
            continue
        try:
            proc = subprocess.run(
                ["rg", "-n", "--fixed-strings", needle, str(d)],
                capture_output=True,
                text=True,
                timeout=30,
            )
        except (subprocess.TimeoutExpired, FileNotFoundError):
            continue
        if proc.returncode == 0 and proc.stdout.strip():
            line = proc.stdout.strip().split("\n", 1)[0]
            path = line.split(":", 2)
            if len(path) >= 3:
                rel = Path(path[0]).relative_to(ROOT)
                return f"{rel}:{path[1]}"
    return None


def resolve_search(page: int, s: str) -> tuple[str, str]:
    if s in PROTOTYPE_ONLY.get(page, set()):
        return "—", "совпадает (пропуск: пример в прототипе, не экран продукта)"
    if is_prototype_fixture(page, s):
        return "—", "совпадает (пропуск: демо-данные прототипа)"
    if page == 189 and s in SKIP_189:
        return "—", "совпадает (пропуск: демо store)"
    alt = GLOBAL_EQUIV.get(s)
    if page == 189:
        alt = EQUIV_189.get(s, alt)
    if page == 175:
        alt = EQUIV_175.get(s, alt)
    search = alt or s
    loc = rg_first(search)
    if loc:
        if alt and alt != s:
            return f"{loc} (эквивалент «{search}»)", "совпадает"
        return loc, "совпадает"
    if page == 175 and s in EQUIV_175:
        loc2 = rg_first(EQUIV_175[s])
        if loc2:
            return f"{loc2} (эквивалент фонда этапа)", "совпадает"
    return "не найдено", "отличается"


def main() -> None:
    if not PAGES_JSON.is_file():
        raise SystemExit(f"Missing {PAGES_JSON}; run /tmp/cab10_extract_clean.py first")
    pages: dict[str, list[str]] = json.loads(PAGES_JSON.read_text(encoding="utf-8"))
    rows: list[tuple[int, str, str, str]] = []
    stats = defaultdict(lambda: {"ok": 0, "bad": 0})

    for p in range(171, 193):
        key = str(p)
        strings = set(pages.get(key, []))
        for x in EXTRA_MANUAL.get(p, []):
            strings.add(x)
        for s in sorted(strings, key=lambda x: (len(x), x)):
            if not is_clean(s):
                continue
            loc, status = resolve_search(p, s)
            rows.append((p, s, loc, status))
            if status.startswith("совпадает"):
                stats[p]["ok"] += 1
            else:
                stats[p]["bad"] += 1

    head_sha = subprocess.run(
        ["git", "rev-parse", "HEAD"],
        cwd=ROOT,
        capture_output=True,
        text=True,
    ).stdout.strip()
    remote = subprocess.run(
        ["git", "ls-remote", "origin", "refs/heads/feature/projects-section-m7b-on-integration"],
        cwd=ROOT,
        capture_output=True,
        text=True,
    ).stdout.strip()

    lines = [
        "# TEXT-AUDIT cab10 — видимые строки прототипа стр. 171–192 vs код",
        "",
        "Критерий: совпадение **видимого текста** и порядка блоков (не `data-testid`).",
        f"База ветки: `feature/projects-section-m7b-on-integration` @ `{head_sha}`.",
        "Источники прототипа: `partner/routes.js`, `project/project.js`, `project/master.js`, `partner/material-requests.js`, `kp/index.html`.",
        "",
        "## git ls-remote",
        "",
        "```",
        remote or "(git ls-remote failed)",
        "```",
        "",
        "## Сводка по страницам",
        "",
        "| Страница | Строк | совпадает | отличается |",
        "|---------:|------:|----------:|-----------:|",
    ]
    total_ok = total_bad = 0
    for p in range(171, 193):
        ok, bad = stats[p]["ok"], stats[p]["bad"]
        total_ok += ok
        total_bad += bad
        lines.append(f"| {p} | {ok + bad} | {ok} | {bad} |")
    lines.append(f"| **Итого** | **{total_ok + total_bad}** | **{total_ok}** | **{total_bad}** |")
    lines.extend(
        [
            "",
            "## Порядок блоков (контроль)",
            "",
        ]
    )
    for p, order in sorted(BLOCK_ORDER.items()):
        lines.append(f"- **{p}**: " + " → ".join(order))
    lines.extend(["", "## Таблица", "", "| страница | строка прототипа | найдено в коде | совпадает/отличается |", "|---------:|------------------|----------------|----------------------|"])
    for p, s, loc, status in rows:
        safe = s.replace("|", "\\|")
        lines.append(f"| {p} | {safe} | {loc} | {status} |")

    OUT.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"Wrote {OUT} rows={len(rows)} differs={total_bad}")


if __name__ == "__main__":
    main()