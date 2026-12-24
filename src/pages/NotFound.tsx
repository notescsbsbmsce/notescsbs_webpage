import { Link, useLocation } from "react-router-dom";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { SEOHead } from "@/components/SEOHead";

const messages = {
  "401": ["Sign in required", "Use an authorized account to access this area."],
  "403": ["Access restricted", "This area is limited to authorized users. Contact the team if you need access."],
  "404": ["Page not found", "This link may be outdated. Browse the course list to find the latest notes and papers."],
  "429": ["Too many requests", "Please wait a minute before trying again."],
  "500": ["A server error occurred", "We couldn’t complete your request. Try again in a moment."],
  "503": ["Library temporarily unavailable", "We couldn’t load the latest materials. Check your connection and try again shortly."],
  offline: ["You’re offline", "Reconnect to load this page. Files already downloaded are still on your device."],
};

export default function NotFound({ status }: { status?: keyof typeof messages }) {
  const path = useLocation().pathname.replace(/^\/|\/$/g, "");
  const code = status ?? (Object.prototype.hasOwnProperty.call(messages, path) ? path as keyof typeof messages : "404");
  const [title, description] = messages[code];
  const retry = status && !["401", "403", "404"].includes(status);
  const action = "inline-flex min-h-12 items-center rounded-lg px-5 bg-primary text-primary-foreground font-semibold";
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <SEOHead title={title + " | Notes CSBS"} description={description} canonicalPath={"/" + code} noindex />
      <Header />
      <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-20 sm:py-28">
        <p className="border-b pb-4 text-sm font-semibold">Notes CSBS / {code === "offline" ? "Connection" : "Error " + code}</p>
        <h1 className="mt-8 text-4xl font-bold tracking-tight sm:text-5xl">{title}</h1>
        <p className="my-6 max-w-lg text-lg leading-8 text-muted-foreground">{description}</p>
        <div className="flex flex-wrap items-center gap-3">
          {retry ? <button className={action} onClick={() => window.location.reload()}>Try again</button> :
            code === "401" ? <Link className={action} to="/auth">Sign in</Link> :
            <Link className={action} to="/courses">Browse courses</Link>}
          <Link className="inline-flex min-h-12 items-center rounded-lg border border-border bg-card px-4 text-sm font-semibold hover:border-primary/40" to="/">Home</Link>
          <a className="inline-flex min-h-12 items-center rounded-lg border border-border bg-card px-4 text-sm font-semibold hover:border-primary/40" href={"mailto:notescsbsbmsce@gmail.com?subject=Library%20issue%20" + code}>Report a problem</a>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export function CatalogError({ error }: { error?: unknown }) {
  if (!error) return <NotFound status="404" />;
  if (!navigator.onLine) return <NotFound status="offline" />;
  const status = error instanceof Error ? error.message.match(/REST request failed \((401|403|429|500)\)/)?.[1] : undefined;
  return <NotFound status={status as "401" | "403" | "429" | "500" || "503"} />;
}
