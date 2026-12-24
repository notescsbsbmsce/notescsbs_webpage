import { useEffect } from "react";
import { useLocation } from "react-router-dom";

export default function ScrollToTop() {
  const { pathname, hash, key } = useLocation();

  useEffect(() => {
    if (hash === "#semesters" && pathname === "/") {
      const reveal = () => {
        const section = document.getElementById("semesters");
        if (!section) return false;
        section.scrollIntoView({block:"start"});
        return true;
      };
      if (reveal()) return;
      const observer = new MutationObserver(() => { if (reveal()) observer.disconnect(); });
      observer.observe(document.body, { childList: true, subtree: true });
      return () => observer.disconnect();
    }
    if (!hash) window.scrollTo(0, 0);
  }, [pathname, hash, key]);

  return null;
}
