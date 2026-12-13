import { vi } from "vitest";

/** Shared stub for tests that partially mock `next/navigation`. */
export function nextNavigationStub() {
  return {
    useSearchParams: () => new URLSearchParams(),
    usePathname: () => "/",
    useRouter: () => ({
      push: vi.fn(),
      replace: vi.fn(),
      refresh: vi.fn(),
      back: vi.fn(),
      forward: vi.fn(),
      prefetch: vi.fn(),
    }),
  };
}