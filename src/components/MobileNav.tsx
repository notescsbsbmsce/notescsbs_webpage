import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Capacitor } from "@capacitor/core";
import { Home, Users, Mail, Bell, BookMarked, GraduationCap, Sparkles } from "@/components/icons";
import { fetchPublicNotifications, type AppNotification } from "@/lib/public-rest";
import { getLastReadNotificationTime } from "@/lib/push-notifications";
import { APP_LIBRARY_EVENT, getTotalSavedCount } from "@/lib/app-bookmarks";

const INTERACTIVE_SELECTOR = "a, button, input, textarea, select, [role='button']";

interface NavItemConfig {
  label: string;
  href: string;
  icon: React.ReactNode;
  isExternal?: boolean;
  badgeCount?: number;
}

export function MobileNav() {
  const location = useLocation();
  const isNativeApp = Capacitor.isNativePlatform();
  const [visible, setVisible] = useState(true);
  const [lastReadMs, setLastReadMs] = useState<number>(() => getLastReadNotificationTime());
  const [savedCount, setSavedCount] = useState<number>(() => getTotalSavedCount());
  const lastScrollY = useRef(0);
  const lastTapRef = useRef<{ time: number; x: number; y: number }>({ time: 0, x: 0, y: 0 });

  const isPortal =
    location.pathname.startsWith("/admin") || location.pathname.startsWith("/super-admin");

  const { data: notifications = [] } = useQuery<AppNotification[]>({
    queryKey: ["public-notifications"],
    queryFn: () => fetchPublicNotifications(20),
    staleTime: 60 * 1000,
    enabled: !isPortal,
  });

  const unreadCount = useMemo(
    () => notifications.filter((n) => new Date(n.created_at).getTime() > lastReadMs).length,
    [notifications, lastReadMs]
  );

  useEffect(() => {
    const syncRead = () => setLastReadMs(getLastReadNotificationTime());
    const syncSaved = () => setSavedCount(getTotalSavedCount());
    window.addEventListener("notescsbs:notif-read-changed", syncRead);
    window.addEventListener(APP_LIBRARY_EVENT, syncSaved);
    window.addEventListener("storage", syncRead);
    window.addEventListener("storage", syncSaved);
    return () => {
      window.removeEventListener("notescsbs:notif-read-changed", syncRead);
      window.removeEventListener(APP_LIBRARY_EVENT, syncSaved);
      window.removeEventListener("storage", syncRead);
      window.removeEventListener("storage", syncSaved);
    };
  }, []);

  useEffect(() => {
    setVisible(true);
    lastScrollY.current = typeof window !== "undefined" ? window.scrollY : 0;
  }, [location.pathname]);

  useEffect(() => {
    if (isPortal) return;

    lastScrollY.current = window.scrollY;
    let ticking = false;

    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        const currentY = Math.max(0, window.scrollY);
        const delta = currentY - lastScrollY.current;

        if (currentY <= 36) {
          setVisible(true);
        } else if (delta > 8 && currentY > 56) {
          setVisible(false);
        } else if (delta < -6) {
          setVisible(true);
        }

        lastScrollY.current = currentY;
        ticking = false;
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
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("dblclick", onDoubleClick);
      document.removeEventListener("touchend", onTouchEnd);
    };
  }, [isPortal]);

  if (isPortal) {
    return null;
  }

  const navItems: NavItemConfig[] = isNativeApp
    ? [
        { label: "Home", href: "/", icon: <Home className="h-5 w-5" /> },
        { label: "Courses", href: "/courses", icon: <GraduationCap className="h-5 w-5" /> },
        {
          label: "Notices",
          href: "/notices",
          icon: <Bell className="h-5 w-5" />,
          badgeCount: unreadCount,
        },
        {
          label: "Saved",
          href: "/saved",
          icon: <BookMarked className="h-5 w-5" />,
          badgeCount: savedCount,
        },
        { label: "Hub", href: "/hub", icon: <Sparkles className="h-5 w-5" /> },
      ]
    : [
        { label: "Home", href: "/", icon: <Home className="h-5 w-5" /> },
        {
          label: "Notices",
          href: "/notices",
          icon: <Bell className="h-5 w-5" />,
          badgeCount: unreadCount,
        },
        { label: "Contributors", href: "/contributors", icon: <Users className="h-5 w-5" /> },
        {
          label: "Feedback",
          href: "mailto:notescsbsbmsce@gmail.com",
          icon: <Mail className="h-5 w-5" />,
          isExternal: true,
        },
      ];

  return (
    <nav
      aria-label="Mobile navigation"
      className={`md:hidden fixed bottom-3 left-3 right-3 z-50 flex justify-around items-center h-16 rounded-2xl px-2 sm:px-6 safe-area-inset-bottom transition-all duration-300 ease-out bg-background/65 dark:bg-zinc-950/60 backdrop-blur-2xl saturate-150 border border-white/25 dark:border-white/10 ring-1 ring-black/5 dark:ring-white/5 shadow-[0_12px_40px_rgba(0,0,0,0.22)] ${
        visible
          ? "translate-y-0 opacity-100"
          : "translate-y-24 opacity-0 pointer-events-none"
      }`}
    >
      {navItems.map((item) => {
        const isActive = location.pathname === item.href;

        if (item.isExternal) {
          return (
            <a
              key={item.label}
              href={item.href}
              target="_blank"
              rel="noopener noreferrer"
              className="flex flex-col items-center gap-1 text-muted-foreground hover:text-primary transition-all px-2.5 sm:px-3 py-1.5 rounded-xl active:scale-90"
            >
              {item.icon}
              <span className="text-[10px] font-bold uppercase tracking-wider">{item.label}</span>
            </a>
          );
        }

        return (
          <Link
            key={item.label}
            to={item.href}
            className={`flex flex-col items-center gap-1 transition-all px-1.5 sm:px-3 py-1.5 rounded-xl active:scale-90 relative min-w-0 ${
              isActive
                ? "text-primary font-bold bg-primary/10 dark:bg-primary/15"
                : "text-muted-foreground hover:text-primary"
            }`}
          >
            {isActive && (
              <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 bg-primary rounded-full" />
            )}
            <div className="relative">
              {item.icon}
              {item.badgeCount && item.badgeCount > 0 ? (
                <span className="absolute -top-1.5 -right-2 min-w-[15px] h-[15px] px-1 rounded-full bg-primary text-primary-foreground text-[9px] font-black flex items-center justify-center leading-none">
                  {item.badgeCount > 9 ? "9+" : item.badgeCount}
                </span>
              ) : null}
            </div>
            <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider truncate">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
