/** Парсинг .xlsx / .csv в браузере — как partner/routes.js (П-М5). */

export async function readXlsxSpreadsheet(buf: ArrayBuffer): Promise<string[][]> {
  const u = new Uint8Array(buf);
  const v = new DataView(buf);
  const td = new TextDecoder();
  let e = u.length - 22;
  while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e -= 1;
  if (e < 0) throw new Error("zip");

  const cnt = v.getUint16(e + 10, true);
  const files: Record<string, { m: number; cs: number; lo: number }> = {};
  let o = v.getUint32(e + 16, true);
  for (let k = 0; k < cnt; k += 1) {
    const nl = v.getUint16(o + 28, true);
    const name = td.decode(u.subarray(o + 46, o + 46 + nl));
    files[name] = {
      m: v.getUint16(o + 10, true),
      cs: v.getUint32(o + 20, true),
      lo: v.getUint32(o + 42, true),
    };
    o += 46 + nl + v.getUint16(o + 30, true) + v.getUint16(o + 32, true);
  }

  const get = async (name: string) => {
    const f = files[name];
    if (!f) return "";
    const st =
      f.lo + 30 + v.getUint16(f.lo + 26, true) + v.getUint16(f.lo + 28, true);
    const raw = u.slice(st, st + f.cs);
    return f.m === 0
      ? td.decode(raw)
      : new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream("deflate-raw")))
          .text();
  };

  const xml = (t: string) => new DOMParser().parseFromString(t || "<x/>", "application/xml");
  const ss = [...xml(await get("xl/sharedStrings.xml")).getElementsByTagName("si")].map((si) =>
    [...si.getElementsByTagName("t")]
      .filter((t) => t.parentNode?.nodeName !== "rPh")
      .map((t) => t.textContent)
      .join(""),
  );
  const sheet = Object.keys(files)
    .filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/.test(k))
    .sort((x, y) => x.length - y.length || (x < y ? -1 : 1))[0];
  if (!sheet) throw new Error("sheet");

  return [...xml(await get(sheet)).getElementsByTagName("row")].map((row) => {
    const out: string[] = [];
    [...row.getElementsByTagName("c")].forEach((c) => {
      const col =
        [...(c.getAttribute("r") || "A").replace(/\d/g, "")].reduce(
          (n, ch) => n * 26 + ch.charCodeAt(0) - 64,
          0,
        ) - 1;
      const t = c.getAttribute("t");
      const val = c.getElementsByTagName("v")[0]?.textContent ?? "";
      out[col] =
        t === "s"
          ? (ss[+val] ?? "")
          : t === "inlineStr"
            ? [...c.getElementsByTagName("t")].map((x) => x.textContent).join("")
            : val;
    });
    return Array.from(out, (x) => String(x ?? "").trim());
  });
}

export function readCsvSpreadsheet(buf: ArrayBuffer): string[][] {
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(buf);
  } catch {
    text = new TextDecoder("windows-1251").decode(buf);
  }
  const first = text.replace(/^\uFEFF/, "").split(/\r?\n/)[0] || "";
  const sep = [";", "\t", ","].sort(
    (x, y) => first.split(y).length - first.split(x).length,
  )[0];

  return text
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .map((line) => {
      const out: string[] = [];
      let cur = "";
      let q = false;
      for (let k = 0; k < line.length; k += 1) {
        const ch = line[k];
        if (q) {
          if (ch === '"' && line[k + 1] === '"') {
            cur += '"';
            k += 1;
          } else if (ch === '"') q = false;
          else cur += ch;
        } else if (ch === '"') q = true;
        else if (ch === sep) {
          out.push(cur);
          cur = "";
        } else cur += ch;
      }
      out.push(cur);
      return out.map((x) => x.trim());
    });
}

export async function readRatesSpreadsheetFile(file: File): Promise<string[][]> {
  const buf = await file.arrayBuffer();
  return /\.csv$/i.test(file.name) ? readCsvSpreadsheet(buf) : readXlsxSpreadsheet(buf);
}