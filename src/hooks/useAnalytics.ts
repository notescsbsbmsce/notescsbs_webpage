import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { insertPublicAnalyticsEvent } from "@/lib/public-rest";

const preference = "notescsbs_optional_analytics";
const session = "analytics_session_id";

export function analyticsAllowed() {
  try {
    return localStorage.getItem(preference) === "yes";
  } catch {
    return false;
  }
}

export function setAnalyticsAllowed(allowed: boolean) {
  try {
    localStorage.setItem(preference, allowed ? "yes" : "no");
    if (!allowed) sessionStorage.removeItem(session);
    return true;
  } catch {
    return false;
  }
}

export function useAnalytics() {
  const { pathname } = useLocation();
  useEffect(() => {
    try {
      localStorage.removeItem(session); // Retire the old persistent identifier.
      if (!analyticsAllowed()) {
        sessionStorage.removeItem(session);
        return;
      }
      const category = pathname.split("/")[1];
      const known = ["", "semester", "subject", "courses", "saved", "notices", "contributors", "keywords", "hub", "search", "planner", "syllabus", "blog", "connect", "privacy"];
      if (!known.includes(category)) return;
      const previous = sessionStorage.getItem(session);
      const id = previous || crypto.randomUUID();
      sessionStorage.setItem(session, id);
      void insertPublicAnalyticsEvent({
        page_path: "/" + category,
        device_type: window.innerWidth < 768 ? "mobile" : window.innerWidth < 1024 ? "tablet" : "desktop",
        session_id: id,
        is_first_session: !previous,
      }).catch(() => undefined);
    } catch {
      // Private browsing and blocked storage must not interrupt reading.
    }
  }, [pathname]);
}
