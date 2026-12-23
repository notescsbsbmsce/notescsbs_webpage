import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { SEOHead } from "@/components/SEOHead";
import { analyticsAllowed, setAnalyticsAllowed } from "@/hooks/useAnalytics";

const email = "notescsbsbmsce@gmail.com";
const sections = [
  ["collection", "Using the library"],
  ["analytics", "Optional analytics"],
  ["providers", "Service providers"],
  ["retention", "Storage and deletion"],
  ["students", "Students under 18"],
  ["requests", "Requests and grievances"],
  ["copyright", "Copyright and corrections"],
] as const;

export default function Privacy() {
  const { hash } = useLocation();
  const [allowed, setAllowed] = useState(analyticsAllowed);
  const [message, setMessage] = useState("");
  useEffect(() => {
    const frame = requestAnimationFrame(() => document.getElementById(hash.slice(1))?.scrollIntoView());
    return () => cancelAnimationFrame(frame);
  }, [hash]);

  function update(value: boolean) {
    const saved = setAnalyticsAllowed(value);
    setAllowed(analyticsAllowed());
    setMessage(saved ? "Preference saved on this device." : "Could not save this choice. Check your browser storage settings.");
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SEOHead title="Privacy policy | Notes CSBS" description="How Notes CSBS handles study preferences, subscriptions and usage data, and how to request deletion." canonicalPath="/privacy" />
      <Header />
      <main className="mx-auto max-w-5xl px-5 py-16">
        <p className="text-sm text-muted-foreground">Notes CSBS · Updated 24 December 2026</p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight md:text-5xl">Privacy policy</h1>
        <p className="mt-5 max-w-2xl leading-7">This notice covers the Notes CSBS website and Android app maintained by Tushar Jain and Team NOTESCSBS. You can browse public notes without an account, email subscription or optional page analytics.</p>
        <div className="mt-10 grid items-start gap-10 border-t pt-8 md:grid-cols-[13rem_1fr]">
          <nav aria-label="Privacy topics" className="grid text-sm md:sticky md:top-28">
            {sections.map(([id, label]) => <a key={id} className="py-2 hover:underline" href={"#" + id}>{label}</a>)}
          </nav>
          <div className="space-y-10 leading-7 [&_section]:scroll-mt-28 [&_section]:space-y-4 [&_h2]:text-2xl [&_h2]:font-semibold [&_a]:underline [&_a]:underline-offset-4">
            <section id="collection">
              <h2>Using the library</h2>
              <p><strong>Study tools.</strong> Your device can store your profile name, semester, study preferences, bookmarks, progress, last opened file, theme and cached material. Anyone sharing the same browser or device profile may see these items.</p>
              <p><strong>Email and alerts.</strong> Subscribing sends your email address for resource updates. Enabling notifications can register your platform, a device identifier or a push subscription endpoint and keys for delivery. Disable notifications in browser or Android settings. This stops display on that device but may leave a registration on the server.</p>
              <p><strong>Accounts and messages.</strong> Authorized staff sign in through Supabase Auth, which handles login details and session credentials. If you contact us, we receive your address, message and attachments to answer your request. Contributor names and submitted materials displayed on public pages can be indexed or copied by others.</p>
            </section>
            <section id="analytics">
              <h2>Optional analytics</h2>
              <p>Off by default. If enabled, the library sends the page category, screen size category and a random session identifier to count visits and improve layouts. This choice applies to this browser or app installation. Turning it off stops future optional events. It does not erase past events or essential service logs.</p>
              <label className="flex items-center gap-3 rounded-lg border p-4 font-medium">
                <input type="checkbox" className="h-5 w-5" checked={allowed} onChange={e => update(e.target.checked)} />
                Allow optional page analytics
              </label>
              <p role="status" className="text-sm">{message}</p>
              <p>Earlier versions could send page paths, browser details, referring URLs and a longer-lived browser identifier. Contact us about these records below.</p>
            </section>
            <section id="providers">
              <h2>Service providers</h2>
              <p>Hosting, database and authentication services such as <a href="https://vercel.com/legal/privacy-policy">Vercel</a> and <a href="https://supabase.com/privacy">Supabase</a> process requests to serve pages, store records and protect the service. They may receive IP addresses, timestamps, browser information and requested URLs, including when analytics is off.</p>
              <p>Browser push services, email providers and external file hosts such as Google Drive may process requests or content when you use those features. Embedded previews may connect directly to the file host. Providers may process data outside India. Their own notices govern their independent uses.</p>
              <p>Information may also be disclosed when legally required or necessary to investigate misuse. No online service can guarantee complete security. Report suspected exposure using the contact below.</p>
            </section>
            <section id="retention">
              <h2>Storage and deletion</h2>
              <p>Local data can remain until you remove items, clear site or app storage, or uninstall the app. Clearing storage can erase bookmarks and sign you out. Remove downloaded files separately. A session analytics ID lasts for the browser session.</p>
              <p>Subscription records support delivery until cancellation or removal. Staff records support account administration. Logs, analytics and correspondence may remain for operations, troubleshooting, disputes or legal obligations. Backup copies may persist until rotation. Exact periods depend on the system and provider. Ask us about a particular record or request deletion below.</p>
            </section>
            <section id="students">
              <h2>Students under 18</h2>
              <p>If you are under 18, use public browsing and avoid submitting personal information or enabling optional tracking. Parents or guardians can contact us to flag a minor’s information and request review or removal. Please do not send identity documents in the initial message.</p>
            </section>
            <section id="requests">
              <h2>Requests and grievances</h2>
              <p>Contact Tushar Jain and Team NOTESCSBS at <a className="break-all" href={"mailto:" + email}>{email}</a> for access, correction, deletion, withdrawal of consent, account closure or a complaint. Include the feature, approximate date and what you want changed. For email cancellation, write from the subscribed address.</p>
              <div className="flex flex-wrap gap-5">
                <a href={"mailto:" + email + "?subject=Unsubscribe"}>Unsubscribe</a>
                <a href={"mailto:" + email + "?subject=Data%20or%20account%20deletion"}>Request deletion</a>
                <a href={"mailto:" + email + "?subject=Privacy%20grievance"}>Raise a grievance</a>
              </div>
              <p>We may need to verify your connection to a record. Never send passwords, one-time codes or private push keys. Some records may be impossible to link to you or subject to required retention. If a concern remains unresolved, request further review or use remedies available under applicable law.</p>
            </section>
            <section id="copyright">
              <h2>Copyright and corrections</h2>
              <p>Only contribute materials you have permission to share. Remove student identifiers, marks and private contact details first. Public access does not grant permission to redistribute a work.</p>
              <p>To <a href={"mailto:" + email + "?subject=Content%20review"}>request correction or removal</a>, include the page and file links, the issue, your connection to the material and a reply address. For copyright claims identify the original work and your authority to act. Avoid reattaching sensitive material.</p>
              <p className="border-t pt-5 text-sm text-muted-foreground">Updates to this notice appear here with a revised date. Contact the team for clarification about earlier versions.</p>
            </section>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
