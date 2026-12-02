export function usePathname() {
  return "/admin/moderation/partners/u-pending";
}

export function useRouter() {
  return {
    push: () => {},
    replace: () => {},
    refresh: () => {},
  };
}

export function useSearchParams() {
  return new URLSearchParams("");
}
