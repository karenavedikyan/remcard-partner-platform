import { readFileSync } from "node:fs";
import path from "node:path";

const FONT_DIR = path.join(process.cwd(), "src/fonts/manrope");

type OgFont = {
  name: string;
  data: ArrayBuffer;
  weight: 600 | 700 | 800;
  style: "normal";
};

let cached: OgFont[] | null = null;

/** Static Manrope instances for Satori (variable TTF does not expose weights). */
export function linkPreviewOgFonts(): OgFont[] {
  if (cached) return cached;
  const load = (file: string, weight: 600 | 700 | 800): OgFont => {
    const bytes = readFileSync(path.join(FONT_DIR, file));
    const copy = new Uint8Array(bytes.length);
    copy.set(bytes);
    return {
      name: "Manrope",
      data: copy.buffer,
      weight,
      style: "normal",
    };
  };
  cached = [
    load("Manrope-SemiBold.ttf", 600),
    load("Manrope-Bold.ttf", 700),
    load("Manrope-ExtraBold.ttf", 800),
  ];
  return cached;
}

export const LINK_PREVIEW_OG_FONT_FAMILY = "Manrope";