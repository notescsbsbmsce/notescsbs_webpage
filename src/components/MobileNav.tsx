import { Link, useLocation } from "react-router-dom";
import { Home, Users, Mail, Bell } from "@/components/icons";

export function MobileNav() {
  const location = useLocation();

  if (
    location.pathname.startsWith("/admin") ||
    location.pathname.startsWith("/super-admin")
  ) {
    return null;
  }

  const navItems = [
    { label: "Home", href: "/", icon: <Home className="h-5 w-5" /> },
    { label: "Notices", href: "/notices", icon: <Bell className="h-5 w-5" /> },
    { label: "Contributors", href: "/contributors", icon: <Users className="h-5 w-5" /> },
    { label: "Feedback", href: "mailto:notescsbsbmsce@gmail.com", icon: <Mail className="h-5 w-5" />, isExternal: true },
  ];

  return (
    <nav className="md:hidden fixed bottom-3 left-3 right-3 z-50 bg-background/85 backdrop-blur-xl border border-border/50 flex justify-around items-center h-16 rounded-2xl shadow-2xl shadow-primary/10 px-2 sm:px-6 safe-area-inset-bottom animate-in slide-in-from-bottom-10 duration-500">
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
            className={`flex flex-col items-center gap-1 transition-all px-2.5 sm:px-3 py-1.5 rounded-xl active:scale-90 relative ${
              isActive ? "text-primary font-bold" : "text-muted-foreground hover:text-primary"
            }`}
          >
            {isActive && (
              <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-1 h-1 bg-primary rounded-full animate-pulse" />
            )}
            {item.icon}
            <span className="text-[10px] font-bold uppercase tracking-wider">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
