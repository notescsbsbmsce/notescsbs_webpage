import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { SEOHead } from "@/components/SEOHead";
import { ArrowLeft } from "@/components/icons";
import { isAppCompanionMode } from "@/lib/app-mode";
import { analyticsAllowed, setAnalyticsAllowed } from "@/hooks/useAnalytics";
import { openExternalUrl } from "@/components/subject/types";

const email = "notescsbsbmsce@gmail.com";
const sections = [
  ["collection", "Data & permissions"],
  ["analytics", "Optional analytics"],
  ["providers", "Service providers"],
  ["retention", "Storage & retention"],
  ["deletion", "Data deletion"],
  ["students", "Students under 18"],
  ["requests", "Requests & grievances"],
  ["copyright", "Copyright & corrections"],
] as const;

export default function Privacy() {
  const { hash } = useLocation();
  const navigate = useNavigate();
  const appMode = isAppCompanionMode();
  const [allowed, setAllowed] = useState(analyticsAllowed);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const id = hash.slice(1);
    if (!id) return;
    const frame = requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView());
    return () => cancelAnimationFrame(frame);
  }, [hash]);

  function update(value: boolean) {
    const saved = setAnalyticsAllowed(value);
    setAllowed(analyticsAllowed());
    setMessage(saved ? "Preference saved on this device." : "Could not save this choice. Check your browser storage settings.");
  }

  function handleExternal(e: React.MouseEvent<HTMLAnchorElement>, url: string) {
    if (appMode) {
      e.preventDefault();
      void openExternalUrl(url);
    }
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SEOHead
        title="Privacy Policy | NOTESCSBS"
        description="Privacy policy for the NOTESCSBS website (notescsbs.vercel.app) and Android app (app.notescsbs): data collection, permissions, third-party processors, and data deletion."
        canonicalPath="/privacy"
      />
      {appMode ? (
        <header className="sticky top-0 z-40 border-b border-border bg-background pt-[env(safe-area-inset-top,0px)]">
          <div className="mx-auto flex h-14 max-w-2xl md:max-w-4xl lg:max-w-5xl items-center justify-between px-4 sm:px-6 lg:px-8">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="inline-flex items-center gap-2 min-h-[40px] rounded-md border border-border bg-card px-3 text-xs font-semibold text-foreground hover:border-primary/40 transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back</span>
            </button>
            <span className="text-xs font-semibold text-muted-foreground">Privacy Policy</span>
          </div>
        </header>
      ) : (
        <Header />
      )}
      <main className={appMode ? "mx-auto max-w-2xl md:max-w-4xl lg:max-w-5xl px-4 sm:px-6 lg:px-8 pt-5 pb-16" : "mx-auto max-w-5xl px-5 py-16"}>
        <p className="text-xs sm:text-sm text-muted-foreground">
          NOTESCSBS (app.notescsbs) · notescsbs.vercel.app · Effective 25 December 2026
        </p>
        <h1 className={appMode ? "mt-2 text-[28px] font-bold tracking-tight leading-tight" : "mt-3 text-4xl font-bold tracking-tight md:text-5xl"}>
          Privacy policy
        </h1>
        <p className="mt-4 max-w-2xl text-sm sm:text-base leading-7 text-muted-foreground">
          This privacy policy applies to the <strong>NOTESCSBS</strong> Android application (package ID <code>app.notescsbs</code>) and the website at{" "}
          <a className="underline underline-offset-4" href="https://notescsbs.vercel.app" target="_blank" rel="noopener noreferrer" onClick={(e) => handleExternal(e, "https://notescsbs.vercel.app")}>
            https://notescsbs.vercel.app
          </a>
          , independently maintained by <strong>Tushar Jain and Team NOTESCSBS</strong> for Computer Science &amp; Business Systems (CSBS) students. It is an independent student app and is not officially affiliated with any college or university. You can browse all public notes, papers, and syllabi without creating an account, subscribing by email, or enabling analytics.
        </p>
        <div className={appMode ? "mt-6 space-y-6 border-t border-border pt-5" : "mt-10 grid items-start gap-10 border-t pt-8 md:grid-cols-[13rem_1fr]"}>
          <nav
            aria-label="Privacy topics"
            className={appMode ? "flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hide" : "grid gap-1 text-sm md:sticky md:top-28"}
          >
            {sections.map(([id, label]) => (
              <a
                key={id}
                className={
                  appMode
                    ? "px-3 py-1.5 rounded-full border border-border bg-card text-xs font-semibold text-foreground shrink-0 hover:border-primary/40"
                    : "rounded-md px-2.5 py-2 text-muted-foreground hover:bg-muted/60 hover:text-foreground transition-colors"
                }
                href={"#" + id}
              >
                {label}
              </a>
            ))}
          </nav>
          <div className="space-y-8 text-sm sm:text-base leading-7 [&_section]:scroll-mt-24 [&_section]:space-y-3 [&_h2]:text-lg sm:[&_h2]:text-xl [&_h2]:font-bold">
            <section id="collection">
              <h2>Data &amp; permissions</h2>
              <p><strong>No ads &amp; no selling of data.</strong> NOTESCSBS contains no advertising SDKs, no tracking pixels, and never sells or rents personal data.</p>
              <p><strong>Stored locally on your device only.</strong> Your optional display name, active semester, study focus, bookmarks, completed unit progress, quick subject notes, reading positions, planner tasks, theme choice, and downloaded study files stay on your device (<code>localStorage</code>, Android <code>SharedPreferences</code>, and private app storage <code>Directory.Data</code>). They are not uploaded to our servers.</p>
              <p><strong>Optional email updates.</strong> If you voluntarily submit an email address for academic resource updates, we store that email in our Supabase database solely to send update announcements.</p>
              <p><strong>Optional notifications.</strong> If you enable alerts, the app registers your platform type, a randomly generated device identifier (or Web Push endpoint and keys), and your user-agent string to deliver notifications about new notes, PYQs, and notices. You can revoke notification permission anytime in Android or browser settings.</p>
              <p><strong>Authorized staff accounts (web only).</strong> Teachers and maintainers authenticate on the web portal (<code>notescsbs.vercel.app/auth</code>) through Supabase Auth, which processes email, hashed credentials, and session tokens. The student mobile app does not require or offer account sign-up.</p>
              <p><strong>Android permissions used.</strong> <code>INTERNET</code> and <code>ACCESS_NETWORK_STATE</code> (to load notes and detect offline state) and optional runtime <code>POST_NOTIFICATIONS</code> (only if you opt into alerts). We do <strong>not</strong> request camera, microphone, contacts, SMS, phone, location, or broad external storage permissions.</p>
            </section>
            <section id="analytics">
              <h2>Optional analytics</h2>
              <p>Optional page analytics are <strong>off by default</strong>. If you turn them on below, the app sends only the page category (for example <code>/subject</code>), screen size category (mobile/tablet/desktop), and a random session identifier stored in session memory to understand usage patterns. Turning it off stops future events immediately.</p>
              <label className="flex items-center gap-3 rounded-lg border p-4 font-medium">
                <input type="checkbox" className="h-5 w-5" checked={allowed} onChange={e => update(e.target.checked)} />
                Allow optional page analytics
              </label>
              <p role="status" className="text-sm">{message}</p>
            </section>
            <section id="providers">
              <h2>Service providers &amp; security</h2>
              <p>All network traffic uses encrypted HTTPS/TLS (cleartext HTTP is disabled in the Android app). Hosting, database, and authentication are provided by{" "}
                <a className="underline underline-offset-4" href="https://vercel.com/legal/privacy-policy" target="_blank" rel="noopener noreferrer" onClick={(e) => handleExternal(e, "https://vercel.com/legal/privacy-policy")}>Vercel</a>{" "}
                and{" "}
                <a className="underline underline-offset-4" href="https://supabase.com/privacy" target="_blank" rel="noopener noreferrer" onClick={(e) => handleExternal(e, "https://supabase.com/privacy")}>Supabase</a>
                , which may process standard server logs (IP address, timestamp, requested URL, browser/device metadata) to serve pages and prevent abuse.
              </p>
              <p>Study materials hosted on third-party services such as{" "}
                <a className="underline underline-offset-4" href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer" onClick={(e) => handleExternal(e, "https://policies.google.com/privacy")}>Google Drive / Google Docs</a>{" "}
                or Microsoft Office Online connect directly to those services when you preview or open a file. Providers may process data outside India under their respective privacy policies.</p>
            </section>
            <section id="retention">
              <h2>Storage &amp; retention</h2>
              <p>Device-local data remains until you clear it inside the app, clear Android app storage/cache, or uninstall NOTESCSBS. Optional email subscriptions and push registrations remain active until you unsubscribe or request removal. Staff account records remain while access is authorized. Standard infrastructure logs and backups rotate according to our hosting providers’ retention schedules.</p>
            </section>
            <section id="deletion">
              <h2>Data deletion</h2>
              <p>You can delete your data at any time without emailing us for device-local records, or by sending a short request for server-side records:</p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li><strong>Local study data &amp; downloads:</strong> Open <em>Account &amp; Preferences → Offline storage</em> to remove downloads or reset local data, or uninstall the app / clear browser storage.</li>
                <li><strong>Saved email on device:</strong> Clear it inside <em>Account &amp; Preferences → Email updates</em>.</li>
                <li><strong>Server-side email subscription, push registration, or staff account:</strong> Email{" "}
                  <a className="underline underline-offset-4 break-all" href={"mailto:" + email + "?subject=Data%20or%20account%20deletion"}>{email}</a>{" "}
                  with the subject <em>Data or account deletion</em> from the relevant email address (or include your device/notification details). Verified requests are completed within 7 to 30 days.</li>
              </ul>
            </section>
            <section id="students">
              <h2>Students under 18</h2>
              <p>NOTESCSBS is intended for college students (18+) and does not knowingly collect personal data from children under 13. Users under 18 should use public browsing without submitting email addresses or enabling optional tracking. Parents or guardians may contact us below to request review or deletion of a minor’s information.</p>
            </section>
            <section id="requests">
              <h2>Requests &amp; grievances</h2>
              <p>For data access, correction, deletion, withdrawal of consent, account closure, or privacy complaints, contact Tushar Jain and Team NOTESCSBS at{" "}
                <a className="underline underline-offset-4 break-all" href={"mailto:" + email}>{email}</a>.
              </p>
              <div className="flex flex-wrap gap-2.5 pt-1">
                <a className="inline-flex items-center rounded-md border border-border bg-card px-3.5 min-h-[38px] text-xs font-semibold text-primary hover:border-primary/40" href={"mailto:" + email + "?subject=Unsubscribe"}>Unsubscribe</a>
                <a className="inline-flex items-center rounded-md border border-border bg-card px-3.5 min-h-[38px] text-xs font-semibold text-primary hover:border-primary/40" href={"mailto:" + email + "?subject=Data%20or%20account%20deletion"}>Request deletion</a>
                <a className="inline-flex items-center rounded-md border border-border bg-card px-3.5 min-h-[38px] text-xs font-semibold text-primary hover:border-primary/40" href={"mailto:" + email + "?subject=Privacy%20grievance"}>Raise a grievance</a>
              </div>
              <p>Never send passwords, one-time codes, or private keys in email.</p>
            </section>
            <section id="copyright">
              <h2>Copyright &amp; corrections</h2>
              <p>Only contribute study materials you have permission to share, with student identifiers and private contact details removed. To{" "}
                <a className="underline underline-offset-4" href={"mailto:" + email + "?subject=Content%20review"}>request correction or removal</a>
                , include the page URL, file link, and your connection to the material.
              </p>
              <p className="border-t pt-5 text-sm text-muted-foreground">
                Updates to this policy are published at <code>https://notescsbs.vercel.app/privacy</code> with a revised effective date.
              </p>
            </section>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
