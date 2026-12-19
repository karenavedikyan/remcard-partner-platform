/** DOM marker: partner public wizard step with logo is mounted (see PartnerLogoBlock). */
export const PROFILE_FOCUS_READY_EVENT = "remcard-profile-focus-ready";

export type ProfileFocusReadyDetail = { target: string };

export function dispatchProfileFocusTargetReady(target: string): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<ProfileFocusReadyDetail>(PROFILE_FOCUS_READY_EVENT, {
      detail: { target },
    }),
  );
}