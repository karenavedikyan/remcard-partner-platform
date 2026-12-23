import { readdirSync, statSync } from "node:fs";
import path from "node:path";

function collectPageRoutes(appDir: string, segments: string[]): string[] {
  const routes: string[] = [];
  for (const ent of readdirSync(appDir)) {
    const full = path.join(appDir, ent);
    if (!statSync(full).isDirectory()) {
      if (ent === "page.tsx") {
        routes.push(segments.length ? `/${segments.join("/")}` : "/");
      }
      continue;
    }
    if (ent.startsWith("(") && ent.endsWith(")")) {
      routes.push(...collectPageRoutes(full, segments));
      continue;
    }
    const segment = ent.startsWith("[") && ent.endsWith("]") ? `:${ent.slice(1, -1)}` : ent;
    routes.push(...collectPageRoutes(full, [...segments, segment]));
  }
  return routes;
}

let cachedRoutes: string[] | null = null;

export function listAppPageRoutes(): string[] {
  if (!cachedRoutes) {
    const appDir = path.join(process.cwd(), "src/app");
    cachedRoutes = [...new Set(collectPageRoutes(appDir, []))];
  }
  return cachedRoutes;
}

export function pathnameHasAppPage(pathname: string): boolean {
  const bare = pathname.split("?")[0] || "/";
  const normalized = bare === "/" ? "/" : bare.replace(/\/$/, "");
  const routes = listAppPageRoutes();
  if (routes.includes(normalized)) return true;
  const parts = normalized === "/" ? [] : normalized.split("/").filter(Boolean);
  return routes.some((route) => {
    const rparts = route === "/" ? [] : route.split("/").filter(Boolean);
    if (rparts.length !== parts.length) return false;
    return rparts.every((seg, i) => seg.startsWith(":") || seg === parts[i]);
  });
}