export function useRouter() {
  return {
    push: () => undefined,
    replace: () => undefined,
    back: () => undefined,
    prefetch: async () => undefined,
  };
}

export function useSearchParams() {
  return new URLSearchParams(typeof window !== "undefined" ? window.location.search : "");
}

export function usePathname() {
  return typeof window !== "undefined" ? window.location.pathname : "/";
}
