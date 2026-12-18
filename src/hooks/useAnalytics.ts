import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { insertPublicAnalyticsEvent } from "@/lib/public-rest";

// Simple unique ID generator to avoid extra dependencies
const generateSessionId = () => {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 10)}`;
};

export const useAnalytics = () => {
  const location = useLocation();

  useEffect(() => {
    const trackPageview = async () => {
      try {
        // Get or create session ID
        let sessionId = localStorage.getItem("analytics_session_id");
        let isFirstSession = false;
        if (!sessionId) {
          sessionId = generateSessionId();
          localStorage.setItem("analytics_session_id", sessionId);
          isFirstSession = true;
        }

        // Determine device type
        const width = window.innerWidth;
        let deviceType = "desktop";
        if (width < 768) deviceType = "mobile";
        else if (width < 1024) deviceType = "tablet";

        const payload = {
          page_path: location.pathname,
          device_type: deviceType,
          session_id: sessionId,
          is_first_session: isFirstSession,
          user_agent: navigator.userAgent,
          referrer: document.referrer || null,
        };

        await insertPublicAnalyticsEvent(payload);
      } catch (err) {
        if (import.meta.env.DEV) {
          console.error("Analytics Error:", err);
        }
      }
    };

    const scheduleIdle =
      typeof window !== "undefined" && "requestIdleCallback" in window
        ? window.requestIdleCallback
        : (cb: () => void) => window.setTimeout(cb, 1500);
    const cancelIdle =
      typeof window !== "undefined" && "cancelIdleCallback" in window
        ? window.cancelIdleCallback
        : (id: number) => window.clearTimeout(id);

    const handle = scheduleIdle(() => {
      void trackPageview();
    });

    return () => cancelIdle(handle);
  }, [location.pathname]);
};
