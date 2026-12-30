"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { AuthUser } from "@/lib/types";
import { AccountSessionMenu } from "@/components/account-session/AccountSessionMenu";
import { BrandMark } from "@/components/layout/BrandMark";
import { CabinetMobileMoreSheet } from "@/components/layout/CabinetMobileMoreSheet";
import { NAV_ICONS, type NavIconKey } from "@/components/layout/NavIcons";
import { ProfPartnerSessionVisit } from "@/components/layout/ProfPartnerSessionVisit";
import { ProfNotificationBellSlot } from "@/components/layout/ProfNotificationBellSlot";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { IconChevronRight, IconMenu } from "@/components/layout/ThemeIcons";
import { isCabinetNavItemActive } from "@/lib/cabinet-nav/active";
import { isPartnerAssistantContext, withAssistantClientsNav } from "@/lib/business-clients/assistant";
import { cabinetNavConfig } from "@/lib/cabinet-nav/config";
import { cabinetVariantNavModel, useCabinetVariantOptional } from "@/lib/cabinet-variants";
import { filterBusinessDesktopNav } from "@/lib/door-calculator/access";
import { businessPageTitleWithSection } from "@/lib/business-nav/sections";
import { filterNavForRepairProjects } from "@/lib/repair-projects/access";
import { usesCabinetPrototypeShell } from "@/lib/cabinet-nav/mode";
import type { CabinetPresentationSnapshot } from "@/lib/cabinet-presentation/types";
import type { MasterNavItem } from "@/lib/master-nav/sections";
import { workspaceTypeCaption } from "@/lib/cabinet-presentation/workplace-kind";
import { userInitials } from "@/lib/user-initials";
import styles from "./AppShell.module.css";

const BASE_NAV: Array<{
  href: string;
  label: string;
  icon: NavIconKey;
  badgeKey?: "partners";
}> = [
  { href: "/", label: "Главная", icon: "home" },
  { href: "/partners", label: "Партнёры", icon: "partners", badgeKey: "partners" },
  { href: "/recommendations", label: "Рекомендации", icon: "recommendations" },
  { href: "/scanner", label: "Сканер", icon: "scanner" },
  { href: "/history", label: "История", icon: "history" },
  { href: "/settlements", label: "Кошелёк", icon: "settlements" },
  { href: "/profile", label: "Профиль", icon: "profile" },
];

const MOBILE_BOTTOM_NAV: Array<{ href: string; label: string; icon: NavIconKey }> = [
  { href: "/", label: "Главная", icon: "home" },
  { href: "/partners", label: "Партнёры", icon: "partners" },
  { href: "/scanner", label: "Сканер", icon: "scanner" },
  { href: "/profile", label: "Профиль", icon: "profile" },
];

const PAGE_TITLES: Record<string, string> = {
  "/": "Главная",
  "/partners": "Партнёры",
  "/recommendations": "Рекомендации",
  "/scanner": "Сканер",
  "/history": "История",
  "/settlements": "Кошелёк",
  "/profile": "Профиль",
  "/clients": "Клиенты",
  "/notifications": "Уведомления",
  "/login": "Вход",
  "/join": "Регистрация",
  "/onboarding": "Регистрация",
};

function legacyPageTitle(pathname: string, navItems: typeof BASE_NAV): string {
  if (PAGE_TITLES[pathname]) {
    return PAGE_TITLES[pathname];
  }
  const base = navItems.find(
    (item) => item.href !== "/" && (pathname === item.href || pathname.startsWith(`${item.href}/`)),
  );
  return base?.label ?? "Кабинет партнёра";
}

type AppShellProps = {
  user: AuthUser;
  presentation: CabinetPresentationSnapshot;
  incomingCount?: number;
  /** Stream B: ProfNotificationBell */
  notificationBell?: React.ReactNode;
  children: React.ReactNode;
};

function NavLinks({
  pathname,
  searchParams,
  incomingCount,
  navItems,
  className,
  onNavigate,
}: {
  pathname: string;
  searchParams: ReturnType<typeof useSearchParams>;
  incomingCount: number;
  navItems: MasterNavItem[];
  className?: string;
  onNavigate?: () => void;
}) {
  return (
    <>
      {navItems.map((item) => {
        const active = isCabinetNavItemActive(item.href, pathname, searchParams);
        const Icon = NAV_ICONS[item.icon];
        const badge =
          item.badgeKey === "partners" && incomingCount > 0 ? incomingCount : null;
        return (
          <Link
            key={item.href}
            href={item.href}
            data-testid={
              item.leadKey
                ? `nav-${item.leadKey}`
                : item.cabinetVariantKey
                  ? `nav-${item.cabinetVariantKey}`
                  : undefined
            }
            className={`${styles.navLink} ${active ? styles.navLinkActive : ""} ${
              item.navSectionStart ? styles.navLinkSectionStart : ""
            } ${className ?? ""}`}
            aria-current={active ? "page" : undefined}
            onClick={onNavigate}
          >
            <span className={styles.navIcon}>
              <Icon />
            </span>
            {item.label}
            {badge ? <span className={styles.navBadge}>{badge}</span> : null}
          </Link>
        );
      })}
    </>
  );
}

export function AppShell({
  user,
  presentation,
  incomingCount = 0,
  notificationBell,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const navMode = presentation.navMode;
  const prototypeShell = usesCabinetPrototypeShell(navMode);
  const prototypeConfig = useMemo(
    () => (prototypeShell ? cabinetNavConfig(navMode) : null),
    [navMode, prototypeShell],
  );
  const variantCtx = useCabinetVariantOptional();
  const cabinetVariant =
    variantCtx?.effectiveVariant ?? presentation.cabinetVariant ?? null;
  const variantNav = useMemo(
    () =>
      prototypeShell && cabinetVariant ? cabinetVariantNavModel(cabinetVariant) : null,
    [cabinetVariant, prototypeShell],
  );

  const assistantClients = !prototypeShell && isPartnerAssistantContext(presentation.proContext);
  const rawDesktop =
    variantNav?.desktop ??
    prototypeConfig?.desktop ??
    withAssistantClientsNav(BASE_NAV, assistantClients);
  const navItems = prototypeShell
    ? filterNavForRepairProjects(filterBusinessDesktopNav(rawDesktop, presentation), presentation)
    : rawDesktop;
  const rawMobileBottom: MasterNavItem[] =
    variantNav?.mobileBottom ??
    prototypeConfig?.mobileBottom ??
    withAssistantClientsNav(MOBILE_BOTTOM_NAV, assistantClients);
  const mobileBottom: MasterNavItem[] =
    prototypeShell && !variantNav
      ? filterNavForRepairProjects(
          filterBusinessDesktopNav(rawMobileBottom, presentation),
          presentation,
        )
      : rawMobileBottom;
  const section = searchParams.get("section");
  const currentPage = prototypeConfig
    ? prototypeShell
      ? businessPageTitleWithSection(pathname, section, navItems)
      : prototypeConfig.pageTitle(pathname, section)
    : legacyPageTitle(pathname, BASE_NAV);

  const actorName = presentation.actorDisplayName.trim() || "Партнёр RemCard";
  const workspaceTitle = presentation.workspaceOrganizationName?.trim() || actorName;
  const workspaceHint = workspaceTypeCaption({
    workplaceKind: presentation.workplaceKind,
    proContext: presentation.proContext,
  });
  const initials = userInitials(actorName);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const moreItems = prototypeShell
    ? filterBusinessDesktopNav(
        variantNav ? variantNav.moreItems() : (prototypeConfig?.moreItems() ?? []),
        presentation,
      )
    : prototypeConfig?.moreItems() ?? [];
  const moreActive =
    prototypeShell &&
    moreItems.some((item) => isCabinetNavItemActive(item.href, pathname, searchParams));

  const closeMobileMenu = useCallback(() => setMobileMenuOpen(false), []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileMenuOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [mobileMenuOpen]);

  return (
    <div className={styles.shell}>
      {user.role === "PRO" || (user.role === "CLIENT" && !user.staffRole) ? (
        <ProfPartnerSessionVisit />
      ) : null}
      {mobileMenuOpen ? (
        <button
          type="button"
          className={styles.sidebarBackdrop}
          aria-label="Закрыть меню"
          onClick={closeMobileMenu}
        />
      ) : null}

      <aside
        className={`${styles.sidebar} ${mobileMenuOpen ? styles.sidebarOpen : ""}`}
        aria-label="Основная навигация"
        data-cabinet-sticky-sidebar
      >
        <div className={styles.brandBlock}>
          <BrandMark />
        </div>

        <div className={styles.workspace}>
          <span className={styles.workspaceAvatar} aria-hidden>
            {initials}
          </span>
          <div className={styles.workspaceText}>
            <div className={styles.workspaceName}>{workspaceTitle}</div>
            <small className={styles.workspaceHint}>{workspaceHint}</small>
          </div>
        </div>

        <nav className={styles.nav}>
          <NavLinks
            pathname={pathname}
            searchParams={searchParams}
            incomingCount={incomingCount}
            navItems={navItems}
            onNavigate={closeMobileMenu}
          />
        </nav>

        <div className={styles.sidebarFooter}>
          {user.staffRole === "ADMIN" || user.staffRole === "OWNER" ? (
            <>
              <Link href="/admin/moderation" className={styles.adminToolsLink} onClick={closeMobileMenu}>
                Модерация
              </Link>
              <Link href="/admin/test-users" className={styles.adminToolsLink} onClick={closeMobileMenu}>
                Тестовые пользователи
              </Link>
            </>
          ) : null}
          <small className={styles.sidebarTagline}>
            RemCard PROF
            <br />
            Партнёрство начинается с доверия
          </small>
        </div>
      </aside>

      <div className={styles.main}>
        <header className={styles.topbar} data-cabinet-sticky-topbar>
          <div className={styles.topbarStart}>
            <button
              type="button"
              className={styles.mobileMenuButton}
              aria-label={mobileMenuOpen ? "Закрыть меню" : "Открыть меню"}
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((open) => !open)}
            >
              <IconMenu />
            </button>
            <div className={styles.topbarBrand}>
              <BrandMark showSubtitle={false} />
            </div>
            <div className={styles.breadcrumb}>
              <span>Кабинет партнёра</span>
              <IconChevronRight />
              <strong>{currentPage}</strong>
            </div>
          </div>

          <div className={styles.topbarActions}>
            <ThemeToggle />
            <ProfNotificationBellSlot>{notificationBell}</ProfNotificationBellSlot>
            <AccountSessionMenu displayName={actorName} roleLabel={presentation.sessionRoleLabel} />
          </div>
        </header>

        <main className={styles.content}>{children}</main>

        <footer className={styles.shellFooter}>
          <span>Вы работаете от имени {actorName}</span>
          <span className={styles.shellFooterMuted}>RemCard PROF</span>
        </footer>
      </div>

      <nav className={styles.mobileBottom} aria-label="Мобильная навигация" data-cabinet-mobile-bottom>
        {mobileBottom.map((item) => {
          const active = isCabinetNavItemActive(item.href, pathname, searchParams);
          const Icon = NAV_ICONS[item.icon];
          return (
            <Link
              key={item.href}
              href={item.href}
              data-testid={
                item.cabinetVariantKey ? `nav-mobile-${item.cabinetVariantKey}` : undefined
              }
              className={`${styles.mobileBottomLink} ${active ? styles.mobileBottomLinkActive : ""}`}
              aria-current={active ? "page" : undefined}
            >
              <Icon />
              {item.label}
            </Link>
          );
        })}
        {prototypeShell ? (
          <button
            type="button"
            className={`${styles.mobileBottomLink} ${moreActive ? styles.mobileBottomLinkActive : ""}`}
            aria-label="Ещё разделы"
            aria-current={moreActive ? "page" : undefined}
            data-testid="cabinet-mobile-nav-more"
            onClick={() => setMobileMoreOpen(true)}
          >
            <NAV_ICONS.more />
            Ещё
          </button>
        ) : null}
      </nav>
      {prototypeShell ? (
        <CabinetMobileMoreSheet
          open={mobileMoreOpen}
          onClose={() => setMobileMoreOpen(false)}
          items={moreItems}
        />
      ) : null}
    </div>
  );
}
