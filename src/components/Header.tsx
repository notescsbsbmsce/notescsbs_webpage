import { useEffect, useMemo, useRef, useState } from "react";
import "../pages/CsbsHome.css";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ThemeToggle } from "./ThemeToggle";
import { NotificationBell } from "./NotificationBell";
import { BrandLogo } from "./BrandLogo";
import { getUserInitials, isAppCompanionMode } from "@/lib/app-mode";
import { APP_PROFILE_EVENT, getStudentProfile } from "@/lib/app-profile";
import { fetchPublicNotifications, type AppNotification } from "@/lib/public-rest";
import { getLastReadNotificationTime } from "@/lib/push-notifications";
import { Users, Mail, Home, Bell, Search } from "@/components/icons";

const navItems = [
  { label: "Home", href: "/", icon: Home, isExternal: false },
  { label: "Contributors", href: "/contributors", icon: Users, isExternal: false },
  { label: "Notice Board", href: "/notices", icon: Bell, isExternal: false },
  { label: "Feedback", href: "mailto:notescsbsbmsce@gmail.com", icon: Mail, isExternal: true },
];

export function Header({ hideNav = false }: { hideNav?: boolean }) {
  const location = useLocation();
  const navRef = useRef<HTMLElement>(null);
  const appMode = isAppCompanionMode();
  const isPortalRoute =
    hideNav ||
    location.pathname.startsWith("/admin") ||
    location.pathname.startsWith("/super-admin");

  const [profileName, setProfileName] = useState<string>(() => getStudentProfile().name);
  const [lastReadMs, setLastReadMs] = useState<number>(() => getLastReadNotificationTime());

  useEffect(() => {
    if (!appMode) return;
    const syncProfile = () => setProfileName(getStudentProfile().name);
    const syncRead = () => setLastReadMs(getLastReadNotificationTime());
    window.addEventListener(APP_PROFILE_EVENT, syncProfile);
    window.addEventListener("notescsbs:notif-read-changed", syncRead);
    return () => {
      window.removeEventListener(APP_PROFILE_EVENT, syncProfile);
      window.removeEventListener("notescsbs:notif-read-changed", syncRead);
    };
  }, [appMode]);

  const { data: notifications = [] } = useQuery<AppNotification[]>({
    queryKey: ["public-notifications"],
    queryFn: () => fetchPublicNotifications(20),
    staleTime: 60 * 1000,
    enabled: appMode && !isPortalRoute,
  });

  const unreadCount = useMemo(
    () => notifications.filter((n) => new Date(n.created_at).getTime() > lastReadMs).length,
    [notifications, lastReadMs]
  );

  // Drag-to-scroll logic for desktop web
  const isDragging = useRef(false);
  const startX = useRef(0);
  const scrollLeft = useRef(0);

  const handleMouseDown = (e: React.MouseEvent) => {
    isDragging.current = true;
    startX.current = e.pageX - (navRef.current?.offsetLeft || 0);
    scrollLeft.current = navRef.current?.scrollLeft || 0;
    if (navRef.current) navRef.current.style.cursor = "grabbing";
  };

  const handleMouseUp = () => {
    isDragging.current = false;
    if (navRef.current) navRef.current.style.cursor = "grab";
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging.current || !navRef.current) return;
    e.preventDefault();
    const x = e.pageX - (navRef.current.offsetLeft || 0);
    const walk = (x - startX.current) * 1.5;
    navRef.current.scrollLeft = scrollLeft.current - walk;
  };

  // Dedicated flat editorial Study Companion header (Android App / ?app=1)
  if (!appMode && !isPortalRoute) return <WebHeader />;
  if (appMode && !isPortalRoute) {
    return (
      <header className="sticky top-0 z-50 w-full border-b border-border bg-background pt-[env(safe-area-inset-top,0px)]">
        <div className="mx-auto flex h-14 max-w-2xl items-center justify-between px-5">
          <Link to="/" className="flex items-center gap-2.5 shrink-0 min-h-[44px]">
            <BrandLogo className="h-7 w-7" />
            <span className="text-[17px] font-bold tracking-tight lowercase text-foreground">
              notes<span className="font-normal text-muted-foreground">csbs</span>
            </span>
          </Link>

          <div className="flex items-center gap-1">
            <Link
              to="/search"
              aria-label="Search resources"
              className="flex h-10 w-10 items-center justify-center rounded-md text-foreground hover:bg-muted transition-colors"
            >
              <Search className="h-[19px] w-[19px]" />
            </Link>
            <Link
              to="/notices"
              aria-label="Notices and updates"
              className="relative flex h-10 w-10 items-center justify-center rounded-md text-foreground hover:bg-muted transition-colors"
            >
              <Bell className="h-[19px] w-[19px]" />
              {unreadCount > 0 && (
                <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-primary ring-2 ring-background" />
              )}
            </Link>
            <Link
              to="/hub"
              aria-label="Account and preferences"
              className="ml-1 flex h-9 w-9 items-center justify-center rounded-full bg-secondary text-secondary-foreground text-xs font-bold tracking-wide border border-border/60 hover:opacity-90 transition-opacity"
            >
              {getUserInitials(profileName)}
            </Link>
          </div>
        </div>
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/50 bg-background/80 backdrop-blur-xl shadow-lg shadow-black/5 pt-[env(safe-area-inset-top,0px)]">
      <div className="container mx-auto flex h-16 sm:h-20 items-center justify-between px-4 sm:px-8">
        <Link to="/" className="flex items-center gap-3 transition-all hover:scale-105 active:scale-95 group shrink-0">
          <div className="relative">
            <div className="absolute inset-0 bg-primary/15 blur-xl rounded-full group-hover:bg-primary/25 transition-all"></div>
            <BrandLogo className="relative h-9 w-9 sm:h-10 sm:w-10" />
          </div>
          <div className="flex flex-col">
            <span className="font-extrabold text-foreground text-lg sm:text-xl leading-tight tracking-tight uppercase">NOTES<span className="text-primary italic">CSBS</span></span>
            <span className="text-[10px] sm:text-[9px] font-bold text-muted-foreground leading-tight uppercase tracking-[0.2em]">BMSCE Resources</span>
          </div>
        </Link>

        <div className="flex items-center gap-3 sm:gap-5 min-w-0">
          {!isPortalRoute && (
            <nav
              ref={navRef}
              className="hidden md:flex items-center gap-1.5 lg:gap-2 p-1 bg-muted/40 rounded-2xl border border-border/50 overflow-x-auto scrollbar-hide cursor-grab select-none"
              onMouseDown={handleMouseDown}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
              onMouseMove={handleMouseMove}
              style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
            >
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.href;

                if (item.isExternal) {
                  return (
                    <a
                      key={item.label}
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 px-3 sm:px-4 py-2 text-[10px] sm:text-[11px] font-black uppercase tracking-widest rounded-xl transition-all whitespace-nowrap text-muted-foreground hover:text-foreground hover:bg-background/50 shrink-0"
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      <span>{item.label}</span>
                    </a>
                  );
                }

                return (
                  <Link
                    key={item.label}
                    to={item.href}
                    className={`flex items-center gap-2 px-3 sm:px-4 py-2 text-[10px] sm:text-[11px] font-black uppercase tracking-widest rounded-xl transition-all whitespace-nowrap shrink-0 ${
                      isActive
                        ? "bg-background shadow-sm text-primary"
                        : "text-muted-foreground hover:text-foreground hover:bg-background/50"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          )}

          <div className={`flex items-center gap-1 sm:gap-2 shrink-0 ${isPortalRoute ? "" : "md:pl-4 md:border-l md:border-border"}`}>
            {!isPortalRoute && <NotificationBell />}
            <ThemeToggle />
          </div>
        </div>
      </div>
    </header>
  );
}

export function WebHeader() {
  const { pathname, hash } = useLocation();
  return <header className="cs-home">
    <div className="cs-shell cs-nav">
      <Link to="/" className="cs-logo"><BrandLogo className="w-10 h-10"/>Notes<span>CSBS</span></Link>

        <nav aria-label="Main">
          <Link to="/" aria-current={pathname === "/" && hash !== "#semesters" ? "page" : undefined}>Home</Link>
          <Link to="/#semesters" aria-current={pathname.startsWith("/semester/") || (pathname === "/" && hash === "#semesters") ? "location" : undefined}>Semesters</Link>
          <Link to="/courses" aria-current={pathname === "/courses" || pathname.startsWith("/subject/") || pathname === "/search" ? "page" : undefined}>Subjects</Link>
          <NavLink to="/notices" onPointerEnter={() => void import("../pages/WebNotices").catch(() => {})} onFocus={() => void import("../pages/WebNotices").catch(() => {})}>Notice board</NavLink>
          <NavLink to="/contributors">Contributors</NavLink>
        </nav>
      <div className="flex items-center gap-2">

        <NotificationBell/><ThemeToggle/>
      </div>
    </div>
  </header>;
}
