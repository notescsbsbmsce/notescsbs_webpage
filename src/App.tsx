import { lazy, Suspense, useEffect, useState, type ComponentType } from "react";
import { Toaster } from "@/components/ui/toaster";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useLocation, Navigate } from "react-router-dom";
import { MobileNav } from "@/components/MobileNav";
import { CapacitorAppBridge } from "@/components/CapacitorAppBridge";
import { OfflineBanner } from "@/components/OfflineBanner";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { Capacitor } from "@capacitor/core";
import { hydratePublicQueryCache, subscribePublicQueryCache } from "./lib/query-cache";
import { isAppCompanionMode, isStandaloneInstalledApp, syncAppCompanionRootClass } from "./lib/app-mode";
import { flushPendingEmailSync, recordLastSyncedAt } from "./lib/public-rest";

import { useAnalytics } from "./hooks/useAnalytics";
import Index from "./pages/Index";
import ScrollToTop from "./components/ScrollToTop";

/**
 * Wraps React.lazy with one-time reload recovery when a deployment invalidates cached chunk hashes.
 */
function lazyWithRetry<P extends object = Record<string, never>>(
  importer: () => Promise<{ default: ComponentType<P> }>,
  chunkKey: string
) {
  return lazy(async () => {
    const storageKey = `notescsbs_chunk_retry_${chunkKey}`;
    try {
      const mod = await importer();
      try {
        sessionStorage.removeItem(storageKey);
      } catch {
        // ignore storage errors
      }
      return mod;
    } catch (err) {
      try {
        if (!sessionStorage.getItem(storageKey)) {
          sessionStorage.setItem(storageKey, "1");
          window.location.reload();
        }
      } catch {
        // ignore storage errors
      }
      throw err;
    }
  });
}

const ProtectedAdminRoute = lazyWithRetry(
  () => import("@/components/ProtectedAdminRoute").then((m) => ({ default: m.ProtectedAdminRoute })),
  "protected-admin-route"
);

const LiveNotificationListener = lazy(() =>
  import("./components/LiveNotificationListener").then((m) => ({
    default: m.LiveNotificationListener,
  }))
);

const NotificationPermissionPrompt = lazy(() =>
  import("./components/NotificationPermissionPrompt").then((m) => ({
    default: m.NotificationPermissionPrompt,
  }))
);

const IosInstallPrompt = lazy(() =>
  import("./components/IosInstallPrompt").then((m) => ({
    default: m.IosInstallPrompt,
  }))
);

function DeferredLiveNotifications() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setReady(true), 2500);
    return () => window.clearTimeout(timer);
  }, []);

  if (!ready) return null;
  return (
    <Suspense fallback={null}>
      <LiveNotificationListener />
      <NotificationPermissionPrompt />
      <IosInstallPrompt />
    </Suspense>
  );
}

// Remaining pages lazy loaded with chunk retry
const Admin = lazyWithRetry(() => import("./pages/Admin"), "admin");
const SuperAdmin = lazyWithRetry(() => import("./pages/SuperAdmin"), "super-admin");
const Auth = lazyWithRetry(() => import("./pages/Auth"), "auth");
const Semester = lazyWithRetry(() => import("./pages/Semester"), "semester");
const Subject = lazyWithRetry(() => import("./pages/Subject"), "subject");
const Contributors = lazyWithRetry(() => import("./pages/Contributors"), "contributors");
const Privacy = lazyWithRetry(() => import("./pages/Privacy"), "privacy");
const StudyChat = lazyWithRetry(() => import("./pages/StudyChat"), "study-chat");
const Blog = lazyWithRetry(() => import("./pages/Blog"), "blog");
const NoticeBoard = lazyWithRetry(() => isAppCompanionMode() ? import("./pages/NoticeBoard") : import("./pages/WebNotices"), "notices");
const CoursesExplorer = lazyWithRetry(() => import("./pages/CoursesExplorer"), "courses");
const SavedLibrary = lazyWithRetry(() => import("./pages/SavedLibrary"), "saved");
const StudentHub = lazyWithRetry(() => import("./pages/StudentHub"), "hub");
const SearchPage = lazyWithRetry(() => import("./pages/SearchPage"), "search");
const Planner = lazyWithRetry(() => import("./pages/Planner"), "planner");
const Syllabus = lazyWithRetry(() => import("./pages/Syllabus"), "syllabus");
const NotFound = lazyWithRetry(() => import("./pages/NotFound"), "not-found");

// Helper to determine if a pathname matches an SEO keyword route
const isSeoPath = (pathname: string): boolean => {
  const p = pathname.toLowerCase();
  const standardRoutes = ["/auth", "/admin", "/super-admin", "/semester", "/subject", "/contributors", "/privacy", "/keywords", "/notices", "/courses", "/saved", "/hub", "/syllabus"];
  if (standardRoutes.some(route => p === route || p.startsWith(route + "/"))) {
    return false;
  }
  
  return (
    p.endsWith("-notes") ||
    p.endsWith("-pdf") ||
    p.endsWith("-pyq") ||
    p.endsWith("-important-questions") ||
    p.endsWith("-study-material") ||
    p.endsWith("-documentation") ||
    p.includes("-unit-") ||
    p.includes("semester-") ||
    /^\/[1-8](st|nd|rd|th)-sem-notes$/.test(p) ||
    [
      "c-programming", "pointers-notes", "arrays-notes", "structures-notes",
      "technical-english", "communication-skills", "professional-communication",
      "linear-algebra", "vector-calculus", "probability-notes", "water-chemistry",
      "corrosion", "polymer-chemistry", "stack-notes", "queue-notes", "linked-list",
      "trees-notes", "graph-notes", "python-notes", "python-programming", "functions-notes",
      "oop-in-python", "logic-gates", "flip-flops", "counters", "inheritance-notes",
      "polymorphism-notes", "templates-notes", "virtual-functions-notes", "sql-notes",
      "normalization-notes", "er-model", "transaction-management", "acid-properties",
      "graph-theory", "relations-and-functions", "boolean-algebra", "coa-notes",
      "cpu-architecture", "memory-organization", "statistical-methods", "correlation-notes",
      "regression-notes", "curve-fitting", "least-square-method", "cpu-scheduling",
      "deadlock-notes", "memory-management", "paging-notes", "daa-notes", "algorithm-notes",
      "sorting-algorithms", "greedy-algorithm", "dynamic-programming", "java-notes",
      "java-oop", "exception-handling", "multithreading-notes", "java-collections",
      "sdlc-notes", "agile-model", "waterfall-model", "software-testing", "microprocessor-notes",
      "8086-notes", "addressing-modes", "assembly-language", "osi-model", "tcp-ip",
      "routing-algorithms", "congestion-control", "supervised-learning", "decision-tree",
      "neural-network", "html-notes", "css-notes", "javascript-notes", "bootstrap-notes",
      "web-development", "search-algorithms", "knowledge-representation", "expert-systems",
      "lexical-analysis", "syntax-analysis", "parsing-notes", "saas-notes", "paas-notes",
      "iaas-notes", "virtualization-notes", "association-rules", "clustering-notes",
      "sensors-notes", "iot-architecture", "embedded-systems", "network-security",
      "cryptography-notes", "malware-notes", "firewalls-notes", "big-data-notes",
      "hadoop-notes", "mapreduce-notes", "spark-notes", "cnn-notes", "rnn-notes",
      "blockchain-notes", "bitcoin-notes", "ethereum-notes", "smart-contracts",
      "devops-notes", "ci-cd", "docker-notes", "kubernetes-notes", "nlp-notes",
      "tokenization-notes", "text-mining", "transformer-models", "android-development",
      "kotlin-notes", "mobile-computing", "project-management", "agile-project-management",
      "risk-management", "startup-management", "innovation-management", "internship-report",
      "internship-viva", "internship-documentation", "major-project-ideas", "final-year-project",
      "capital-budgeting", "working-capital", "ratio-analysis", "management-notes",
      "planning-notes", "organizing-notes", "leadership-notes", "stp-notes",
      "consumer-behaviour", "marketing-mix", "demand-analysis", "elasticity-notes",
      "cost-analysis", "inventory-management", "logistics-notes", "recruitment-notes",
      "training-notes", "performance-appraisal", "bmsce-csbs", "vtu-csbs", "question-bank"
    ].some(kw => p.includes(kw))
  );
};

// Wildcard router: ALL unknown paths redirect to homepage
// Only /subject/* pages are preserved as actual routes above
const WildcardRoute = () => {
  return <Navigate to="/" replace />;
};

// Analytics Wrapper to handle route tracking
const AnalyticsWrapper = ({ children }: { children: React.ReactNode }) => {
  useAnalytics();
  return <>{children}</>;
};

// Loading fallback component - sleek and centered
const PageLoader = () => !isAppCompanionMode() ? (
  <div role="status" aria-label="Loading page" className="h-1 bg-primary" />
) : (
  <div className="min-h-[60vh] flex flex-col items-center justify-center">
    <div className="h-8 w-8 border-2 border-primary border-t-transparent rounded-full animate-spin mb-3"></div>
    <p className="text-sm text-muted-foreground font-medium">Loading...</p>
  </div>
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000,
      gcTime: 60 * 60 * 1000,
      retry: 1,
      refetchOnWindowFocus: true,
      refetchOnReconnect: true,
    },
  },
});

hydratePublicQueryCache(queryClient);
subscribePublicQueryCache(queryClient);

function StartupSync() {
  useEffect(() => {
    // Activate Forest/Paper Study Companion design system inside native app or ?app=1
    syncAppCompanionRootClass();
    // Clear any legacy inline accent override left by older app versions.
    document.documentElement.style.removeProperty("--primary");

    // Request persistent storage on installed standalone apps so iOS/Android
    // are less likely to evict cached offline study materials.
    if (isStandaloneInstalledApp()) {
      void navigator.storage?.persist?.().catch(() => undefined);
    }

    const onOnline = () => {
      void flushPendingEmailSync();
      recordLastSyncedAt();
    };
    if (typeof navigator === "undefined" || navigator.onLine) {
      void flushPendingEmailSync();
      recordLastSyncedAt();
    }
    window.addEventListener("online", onOnline);

    return () => {
      window.removeEventListener("online", onOnline);
    };
  }, []);
  return null;
}

const NativeStaffWebOnly = () => (
  <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center px-6 text-center gap-4">
    <h1 className="text-xl font-bold tracking-tight">Staff Portal Is Web-Only</h1>
    <p className="max-w-sm text-sm text-muted-foreground leading-relaxed">
      The NOTESCSBS Android app is a login-free study app for students. Authorized teachers and admins can manage resources at{" "}
      <span className="font-semibold text-foreground">notescsbs.vercel.app/auth</span>.
    </p>
    <a
      href="/"
      className="inline-flex min-h-[44px] items-center rounded-md bg-primary px-5 text-sm font-semibold text-primary-foreground"
    >
      Back to Study Desk
    </a>
  </div>
);

const isNativeApp = Capacitor.isNativePlatform();

const App = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <StartupSync />
      <Toaster />
      <BrowserRouter
        future={{
          v7_startTransition: true,
          v7_relativeSplatPath: true,
        }}
      >
        <AnalyticsWrapper>
          <ScrollToTop />
          <CapacitorAppBridge />
          <OfflineBanner />
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/auth" element={isNativeApp ? <NativeStaffWebOnly /> : <Suspense fallback={<PageLoader />}><Auth /></Suspense>} />
            <Route
              path="/admin"
              element={
                isNativeApp ? (
                  <NativeStaffWebOnly />
                ) : (
                  <Suspense fallback={<PageLoader />}>
                    <ProtectedAdminRoute requiredRole="admin">
                      <Admin />
                    </ProtectedAdminRoute>
                  </Suspense>
                )
              }
            />
            <Route
              path="/super-admin"
              element={
                isNativeApp ? (
                  <NativeStaffWebOnly />
                ) : (
                  <Suspense fallback={<PageLoader />}>
                    <ProtectedAdminRoute requiredRole="super_admin">
                      <SuperAdmin />
                    </ProtectedAdminRoute>
                  </Suspense>
                )
              }
            />

            {/* Lazy loaded routes wrapped in Suspense */}
            <Route path="/semester/:id" element={<Suspense fallback={<PageLoader />}><Semester /></Suspense>} />
            <Route path="/subject/:id" element={<Suspense fallback={<PageLoader />}><Subject /></Suspense>} />
            <Route path="/contributors" element={<Suspense fallback={<PageLoader />}><Contributors /></Suspense>} />
            <Route path="/privacy" element={<Suspense fallback={<PageLoader />}><Privacy /></Suspense>} />
            <Route path="/keywords" element={<Navigate replace to="/blog" />} />
            <Route path="/connect" element={<Suspense fallback={<PageLoader />}><StudyChat /></Suspense>} />
            <Route path="/blog/:semester?" element={<Suspense fallback={<PageLoader />}><Blog /></Suspense>} />
            <Route path="/notices" element={<Suspense fallback={<PageLoader />}><NoticeBoard /></Suspense>} />
            <Route path="/courses" element={<Suspense fallback={<PageLoader />}><CoursesExplorer /></Suspense>} />
            <Route path="/saved" element={<Suspense fallback={<PageLoader />}><SavedLibrary /></Suspense>} />
            <Route path="/search" element={<Suspense fallback={<PageLoader />}><SearchPage /></Suspense>} />
            <Route path="/planner" element={<Suspense fallback={<PageLoader />}><Planner /></Suspense>} />
            <Route path="/syllabus" element={<Suspense fallback={<PageLoader />}><Syllabus /></Suspense>} />
            <Route path="/hub" element={<Suspense fallback={<PageLoader />}><StudentHub /></Suspense>} />
            <Route path="/account" element={<Navigate to="/hub" replace />} />
            <Route path="/settings" element={<Navigate to="/hub" replace />} />
            <Route path="/about" element={<Navigate to="/hub?tab=about" replace />} />
            <Route path="/404" element={<Suspense fallback={<PageLoader />}><NotFound /></Suspense>} />
            <Route path="*" element={<Suspense fallback={<PageLoader />}><NotFound /></Suspense>} />
          </Routes>
          <MobileNav />
          <DeferredLiveNotifications />
        </AnalyticsWrapper>
      </BrowserRouter>
    </QueryClientProvider>
  </ErrorBoundary>
);

export default App;
