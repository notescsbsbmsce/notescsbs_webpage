import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Home, Users, Layers, Bell, BookMarked, BookOpen, Calendar } from "@/components/icons";
import { isAppCompanionMode } from "@/lib/app-mode";
import { fetchPublicNotifications, type AppNotification } from "@/lib/public-rest";
import { getLastReadNotificationTime } from "@/lib/push-notifications";
import { APP_PROFILE_EVENT, getStudentProfile } from "@/lib/app-profile";

const INTERACTIVE_SELECTOR = "a, button, input, textarea, select, [role='button'], summary, label, [contenteditable], [role=dialog]";
const HIDDEN_ROUTE_PREFIXES = [
  "/admin",
  "/super-admin",
  "/auth",
  "/privacy",
  "/keywords",
  "/404",
];

const COMPANION_HIDDEN_PREFIXES = [
  ...HIDDEN_ROUTE_PREFIXES,
  "/search",
  "/notices",
  "/hub",
  "/account",
  "/settings",
  "/about",
  "/contributors",
  "/blog",
  "/syllabus",
];

interface NavItemConfig {
  label: string;
  href: string;
  matchPrefixes?: string[];
  icon: React.ReactNode;
  isExternal?: boolean;
  badgeCount?: number;
}

export function MobileNav() {
  const location = useLocation();
  const appMode = isAppCompanionMode();
  const [visible, setVisible] = useState(true);
  const [onboardingDone, setOnboardingDone] = useState<boolean>(
    () => !appMode || getStudentProfile().onboardingDone
  );
  const [hasOpenDialog, setHasOpenDialog] = useState(false);
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const [lastReadMs, setLastReadMs] = useState<number>(() => getLastReadNotificationTime());
  const lastScrollY = useRef(0);
  const lastTapRef = useRef<{ time: number; x: number; y: number }>({ time: 0, x: 0, y: 0 });

  const hiddenPrefixes = appMode ? COMPANION_HIDDEN_PREFIXES : ["/admin", "/super-admin"];
  const isHiddenRoute = hiddenPrefixes.some(
    (prefix) => location.pathname === prefix || location.pathname.startsWith(`${prefix}/`)
  );
  const isOnboardingScreen = appMode && location.pathname === "/" && !onboardingDone;
  const shouldHideNav = isHiddenRoute || isOnboardingScreen || hasOpenDialog || keyboardOpen;

  const { data: notifications = [] } = useQuery<AppNotification[]>({
    queryKey: ["public-notifications"],
    queryFn: () => fetchPublicNotifications(20),
    staleTime: 15 * 1000,
    refetchInterval: 45 * 1000,
    refetchOnWindowFocus: true,
    enabled: !appMode && !isHiddenRoute,
  });

  const unreadCount = useMemo(
    () => notifications.filter((n) => new Date(n.created_at).getTime() > lastReadMs).length,
    [notifications, lastReadMs]
  );

  useEffect(() => {
    const syncRead = () => setLastReadMs(getLastReadNotificationTime());
    const syncProfile = () =>
      setOnboardingDone(!appMode || getStudentProfile().onboardingDone);

    window.addEventListener("notescsbs:notif-read-changed", syncRead);
    window.addEventListener(APP_PROFILE_EVENT, syncProfile);
    window.addEventListener("storage", syncRead);
    window.addEventListener("storage", syncProfile);

    return () => {
      window.removeEventListener("notescsbs:notif-read-changed", syncRead);
      window.removeEventListener(APP_PROFILE_EVENT, syncProfile);
      window.removeEventListener("storage", syncRead);
      window.removeEventListener("storage", syncProfile);
    };
  }, [appMode]);

  // Hide bottom bar while any full-screen modal / reader / dialog is open
  useEffect(() => {
    if (typeof document === "undefined") return;
    const checkDialog = () => {
      setHasOpenDialog(Boolean(document.querySelector('[role="dialog"][data-state="open"]')));
    };
    checkDialog();
    const observer = new MutationObserver(checkDialog);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["data-state", "role"],
    });
    return () => observer.disconnect();
  }, []);

  // Hide bottom bar while typing / mobile soft keyboard is open
  useEffect(() => {
    if (typeof window === "undefined") return;
    const isTextInput = (el: EventTarget | null) => {
      if (!(el instanceof HTMLElement)) return false;
      const tag = el.tagName.toLowerCase();
      return tag === "input" || tag === "textarea" || el.isContentEditable;
    };

    const onFocusIn = (e: FocusEvent) => {
      if (isTextInput(e.target)) setKeyboardOpen(true);
    };
    const onFocusOut = () => {
      window.setTimeout(() => {
        if (!isTextInput(document.activeElement)) {
          setKeyboardOpen(false);
        }
      }, 120);
    };

    const vv = window.visualViewport;
    const onViewportResize = () => {
      if (!vv) return;
      const shrunk = window.innerHeight - vv.height > 150;
      if (shrunk) {
        setKeyboardOpen(true);
      } else if (!isTextInput(document.activeElement)) {
        setKeyboardOpen(false);
      }
    };

    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("focusout", onFocusOut);
    vv?.addEventListener("resize", onViewportResize);

    return () => {
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("focusout", onFocusOut);
      vv?.removeEventListener("resize", onViewportResize);
    };
  }, []);

  useEffect(() => {
    setVisible(true);
    lastScrollY.current = typeof window !== "undefined" ? window.scrollY : 0;
  }, [location.pathname]);

  // Auto-hide on scroll only for mobile web (Study Companion keeps flat steady bar like native apps)
  useEffect(() => {
    if (appMode || shouldHideNav) return;
    setVisible(true); // Restore navigation after dialogs and typing.

    lastScrollY.current = window.scrollY;
    let frame = 0;

    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const currentY = Math.max(0, window.scrollY);
        const delta = currentY - lastScrollY.current;

        if (currentY <= 24) setVisible(true);
        else if (delta >= 10 && currentY > 40) setVisible(false);
        else if (delta <= -8) setVisible(true);
        else return;
        lastScrollY.current = currentY;
      });
    };

    const onDoubleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest(INTERACTIVE_SELECTOR)) return;
      setVisible(true);
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (e.changedTouches.length !== 1) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest(INTERACTIVE_SELECTOR)) return;

      const touch = e.changedTouches[0];
      const now = Date.now();
      const prev = lastTapRef.current;
      const dt = now - prev.time;
      const dx = Math.abs(touch.clientX - prev.x);
      const dy = Math.abs(touch.clientY - prev.y);

      if (dt > 40 && dt < 320 && dx < 36 && dy < 36) {
        setVisible(true);
        lastTapRef.current = { time: 0, x: 0, y: 0 };
      } else {
        lastTapRef.current = { time: now, x: touch.clientX, y: touch.clientY };
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("dblclick", onDoubleClick);
    document.addEventListener("touchend", onTouchEnd, { passive: true });

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("dblclick", onDoubleClick);
      document.removeEventListener("touchend", onTouchEnd);
    };
  }, [appMode, shouldHideNav, location.pathname]);

  if (shouldHideNav) {
    return null;
  }

  // Exact 4-tab Study Companion bottom navigation (flat, zero glass, top active bar)
  if (appMode) {
    const companionItems: NavItemConfig[] = [
      { label: "Home", href: "/", icon: <Home className="h-[19px] w-[19px]" /> },
      {
        label: "Subjects",
        href: "/courses",
        matchPrefixes: ["/courses", "/semester", "/subject"],
        icon: <BookOpen className="h-[19px] w-[19px]" />,
      },
      {
        label: "Planner",
        href: "/planner",
        matchPrefixes: ["/planner"],
        icon: <Calendar className="h-[19px] w-[19px]" />,
      },
      {
        label: "Saved",
        href: "/saved",
        matchPrefixes: ["/saved"],
        icon: <BookMarked className="h-[19px] w-[19px]" />,
      },
    ];

    return (
      <nav
        aria-label="App navigation"
        className="fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-card safe-area-inset-bottom"
      >
        <div className="mx-auto flex h-16 max-w-2xl md:max-w-4xl lg:max-w-5xl items-stretch justify-around px-2 sm:px-6">
          {companionItems.map((item) => {
            const isActive = item.href === "/"
              ? location.pathname === "/"
              : (item.matchPrefixes || [item.href]).some(
                  (p) => location.pathname === p || location.pathname.startsWith(`${p}/`)
                );

            return (
              <Link
                key={item.label}
                to={item.href}
                aria-current={isActive ? "page" : undefined}
                className={`relative flex flex-1 flex-col items-center justify-center gap-1 min-h-[48px] text-[11px] transition-colors ${
                  isActive
                    ? "text-primary font-bold"
                    : "text-muted-foreground font-medium hover:text-foreground"
                }`}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 left-1/2 -translate-x-1/2 h-[2.5px] w-8 rounded-b-sm bg-primary"
                  />
                )}
                {item.icon}
                <span className="leading-none">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    );
  }

  const webItems: NavItemConfig[] = [
    {label:"Home",href:"/",icon:<Home size={20}/>},
    {label:"Semesters",href:"/#semesters",icon:<Layers size={20}/>},
    {label:"Subjects",href:"/courses",icon:<BookOpen size={20}/>},
    {label:"Notices",href:"/notices",icon:<Bell size={20}/>,badgeCount:location.pathname==="/notices"?0:unreadCount},
    {label:"Team",href:"/contributors",icon:<Users size={20}/>},
  ];
  const path = location.pathname;
  const current = path.startsWith("/semester/") || (path === "/" && location.hash === "#semesters")
    ? "/#semesters" : path.startsWith("/subject/") || path === "/search" ? "/courses" : path;
  return (
    <nav aria-label="Mobile navigation" className="cs-dock" data-hidden={!visible} onFocus={()=>setVisible(true)}>
      {webItems.map(item=><Link key={item.href} to={item.href}
        aria-label={item.href === "/contributors" ? "Team contributors" : item.label}
        aria-current={current === item.href ? "page" : undefined}>
        <span className="relative">{item.icon}
          {!!item.badgeCount && <b>{item.badgeCount>9?"9+":item.badgeCount}</b>}
        </span>
        {item.label}
      </Link>)}
    </nav>
  );
}
