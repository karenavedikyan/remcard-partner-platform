export function useRouter() {
  return { push: () => undefined, replace: () => undefined, back: () => undefined };
}

export function useSearchParams() {
  return new URLSearchParams();
}

export function usePathname() {
  return '/doors-calculator';
}