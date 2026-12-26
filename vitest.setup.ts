import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

process.env.NEXT_PUBLIC_YANDEX_MAPS_API_KEY ??= "vitest-yandex-key";
process.env.NEXT_PUBLIC_PARTNER_SUPPLIERS_FIXTURE ??= "1";
process.env.NEXT_PUBLIC_PARTNER_TRIM_FIXTURE ??= "1";

if (typeof HTMLDialogElement !== "undefined" && !HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function showModalPolyfill(this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function closePolyfill(this: HTMLDialogElement) {
    this.removeAttribute("open");
  };
}

if (typeof window !== "undefined" && !window.matchMedia) {
  window.matchMedia = (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  });
}

if (typeof document !== "undefined" && typeof document.execCommand !== "function") {
  Object.defineProperty(document, "execCommand", {
    configurable: true,
    writable: true,
    value: () => false,
  });
}

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: unknown }) => {
    const React = require("react") as typeof import("react");
    return React.createElement(
      "a",
      { href, ...rest },
      children as React.ReactNode,
    );
  },
}));

afterEach(() => {
  cleanup();
  if (typeof sessionStorage !== "undefined") sessionStorage.clear();
});
