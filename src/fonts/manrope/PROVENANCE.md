# Manrope (vendored)

Licensed under the SIL Open Font License 1.1 — see `OFL.txt`.

## Source

| Field | Value |
|-------|-------|
| **Upstream** | [google/fonts](https://github.com/google/fonts) `ofl/manrope` |
| **Pinned commit** | `b31870aff700ab7a1d74fa0c6887d95beb9e0037` |
| **Canonical file** | `Manrope[wght].ttf` (vendored as `Manrope-VariableFont_wght.ttf`) |
| **Designer upstream** | [googlefonts/manrope](https://github.com/googlefonts/manrope) per `METADATA.pb` |

Subsets in the official build include **latin** and **cyrillic** (plus cyrillic-ext, latin-ext, and others). RemCard PROF uses the variable `wght` axis **400–800** via `next/font/local` in `src/app/layout.tsx`.

`Manrope-SemiBold.ttf` (600), `Manrope-Bold.ttf` (700) and `Manrope-ExtraBold.ttf` (800) are static instances generated from `Manrope-VariableFont_wght.ttf` with [fonttools](https://github.com/fonttools/fonttools) `varLib.instancer` at the same pinned commit (Satori does not map weights from the variable file). Used only for link-preview Open Graph images (`src/lib/link-preview-og-fonts.ts`).

## Checksums (SHA-256)

| File | SHA-256 |
|------|---------|
| `Manrope-VariableFont_wght.ttf` | `3ae11c49db0455a3cc33e37d380f20fdb8c7f8b41dc07625c177e3d87a9d6ae6` |
| `Manrope-SemiBold.ttf` | `a791afc2596d83a6382077f6ac388cfb9e18bcedb254c0c4b65250f27f13f563` |
| `Manrope-Bold.ttf` | `be2046623276385ad09875c08aeae0d6022172a30b93a3bfc3ff33cd5c07daed` |
| `Manrope-ExtraBold.ttf` | `3ffb86ce0608f33b752ab9d7e55108a86b4e695cdb9732b8d7f092e1f451fba9` |
| `OFL.txt` | `58172e0c0fac2cda8a37b348164bb55e44b0e69051e557e92b1d3f6910141f7b` |
| `METADATA.pb` | `fb204147a7c16d009d4fa53248b6075bc941d7adfa450a825bc5d4cef2f9ded9` |

Bundled reference copies: `FONTLOG.txt`, `upstream_info.md` from the same commit.