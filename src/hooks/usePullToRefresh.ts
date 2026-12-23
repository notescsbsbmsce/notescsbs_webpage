import { useEffect, useRef, useState } from "react";

interface UsePullToRefreshOptions {
  onRefresh: () => Promise<unknown> | void;
  threshold?: number;
  maxPull?: number;
  disabled?: boolean;
}

/**
 * Lightweight native-style touch pull-to-refresh hook.
 * Only activates when the viewport is scrolled to the very top and the user
 * drags downward with a single touch outside open dialogs.
 */
export function usePullToRefresh({
  onRefresh,
  threshold = 60,
  maxPull = 96,
  disabled = false,
}: UsePullToRefreshOptions) {
  const [pullDistance, setPullDistance] = useState(0);
  const [isPullRefreshing, setIsPullRefreshing] = useState(false);
  const startYRef = useRef<number | null>(null);
  const pullingRef = useRef(false);
  const onRefreshRef = useRef(onRefresh);

  useEffect(() => {
    onRefreshRef.current = onRefresh;
  }, [onRefresh]);

  useEffect(() => {
    if (disabled || typeof window === "undefined") return;

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1 || window.scrollY > 2) {
        startYRef.current = null;
        pullingRef.current = false;
        return;
      }
      const target = e.target as HTMLElement | null;
      if (target?.closest('[role="dialog"][data-state="open"]')) {
        startYRef.current = null;
        return;
      }
      startYRef.current = e.touches[0].clientY;
      pullingRef.current = false;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (startYRef.current === null || isPullRefreshing) return;
      if (window.scrollY > 2) {
        startYRef.current = null;
        pullingRef.current = false;
        setPullDistance(0);
        return;
      }
      const delta = e.touches[0].clientY - startYRef.current;
      if (delta > 8) {
        pullingRef.current = true;
        // Soft resistance curve for a natural pull feel
        setPullDistance(Math.min(maxPull, Math.round(delta * 0.52)));
      }
    };

    const onTouchEnd = () => {
      if (!pullingRef.current) {
        startYRef.current = null;
        return;
      }
      const shouldRefresh = pullDistance >= threshold;
      startYRef.current = null;
      pullingRef.current = false;
      setPullDistance(0);

      if (shouldRefresh && !isPullRefreshing) {
        setIsPullRefreshing(true);
        Promise.resolve(onRefreshRef.current()).finally(() => {
          setIsPullRefreshing(false);
        });
      }
    };

    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("touchcancel", onTouchEnd, { passive: true });

    return () => {
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchEnd);
    };
  }, [disabled, isPullRefreshing, maxPull, pullDistance, threshold]);

  return { pullDistance, isPullRefreshing };
}
