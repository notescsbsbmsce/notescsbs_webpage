import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { ShieldCheck, Scale, Mail, Info, Section, ChevronLeft, Smartphone, Bell } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { SEOHead, buildBreadcrumbJsonLd } from "@/components/SEOHead";

export default function Privacy() {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col font-sans selection:bg-primary/20 selection:text-primary transition-colors duration-300">
      <SEOHead
        title="Privacy Policy - NOTESCSBS | Web & Android Mobile App"
        description="Read the official NOTESCSBS privacy policy for our website and Android Play Store app. Learn how we protect student privacy, handle notifications, and comply with Google Play & Indian IT regulations."
        canonicalPath="/privacy"
        jsonLd={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Privacy Policy", path: "/privacy" }
        ])}
      />
      <Header />

      <main className="flex-1 container mx-auto px-4 sm:px-6 py-8 sm:py-12 md:py-20 max-w-4xl animate-fade-in">
        {/* Navigation & Header */}
        <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-6 mb-8 sm:mb-16">
          <Button
            variant="outline"
            size="sm"
            className="rounded-xl h-10 px-4 group bg-muted/20 border-border hover:bg-primary/10 transition-all font-bold gap-2"
            onClick={() => navigate(-1)}
          >
            <ChevronLeft className="h-4 w-4 group-hover:-translate-x-1 transition-transform" />
            Back
          </Button>

          <div className="inline-flex items-center px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-[11px] font-black uppercase tracking-[0.2em] text-primary shadow-sm">
            Google Play &amp; Web Compliance
          </div>
        </div>

        <header className="mb-12 sm:mb-16 text-center sm:text-left">
          <h1 className="text-3xl sm:text-5xl md:text-7xl font-black mb-4 sm:mb-6 tracking-tighter leading-none italic font-serif text-foreground">
            Privacy <span className="text-primary not-italic font-sans">Policy</span>
          </h1>
          <p className="text-lg text-muted-foreground leading-relaxed max-w-2xl">
            At <span className="font-bold text-foreground">NOTESCSBS</span> (covering both <span className="font-semibold text-foreground">notescsbs.vercel.app</span> and the official <span className="font-semibold text-foreground">NOTESCSBS Android Mobile App</span>), we operate with a commitment to student privacy, academic integrity, and minimal data collection in compliance with Google Play Data Safety guidelines and the Information Technology Act, 2000 (India).
          </p>
        </header>

        <div className="space-y-8 sm:space-y-12">
          {/* Section 1: Data Collection */}
          <section className="relative p-6 sm:p-10 rounded-3xl md:rounded-[40px] bg-card border border-border overflow-hidden">
            <div className="flex flex-col sm:flex-row gap-6 sm:gap-8 items-start relative z-10">
              <div className="p-4 rounded-3xl bg-primary/10 text-primary shrink-0">
                <ShieldCheck className="h-8 w-8" />
              </div>
              <div>
                <h2 className="text-2xl font-black mb-4 flex items-center gap-3">
                  <span className="text-primary opacity-20 font-serif italic text-3xl">01</span>
                  Information We Collect &amp; How It Is Used
                </h2>
                <div className="space-y-4 text-muted-foreground leading-relaxed text-sm md:text-base">
                  <p>
                    Students can browse all notes, PYQs, lab manuals, and notices without creating an account. Our platform follows the <span className="text-foreground italic">Minimal Data Footprint</span> principle and never sells or shares personal data with third-party advertisers.
                  </p>
                  <ul className="list-disc pl-5 space-y-2">
                    <li><span className="text-foreground font-bold">Voluntary Email Subscriptions:</span> Only collected if you explicitly submit your email to receive curriculum update alerts.</li>
                    <li><span className="text-foreground font-bold">Anonymous Usage Telemetry:</span> Non-identifying page view counts and device category (mobile/tablet/desktop) used solely to improve academic delivery and app performance.</li>
                    <li><span className="text-foreground font-bold">Local Offline Cache:</span> Academic catalogs and theme preferences are cached locally on your device for faster loading and offline viewing.</li>
                    <li><span className="text-foreground font-bold">Faculty / Admin Accounts:</span> Authentication credentials are stored securely via encrypted Supabase Auth exclusively for authorized faculty and student curators.</li>
                  </ul>
                </div>
              </div>
            </div>
            <div className="absolute top-0 right-0 p-8 text-primary/5 pointer-events-none">
              <Scale className="h-48 w-48 rotate-12" />
            </div>
          </section>

          {/* Section 2: Android Mobile App Permissions & Notifications */}
          <section className="relative p-6 sm:p-10 rounded-3xl md:rounded-[40px] bg-card border border-border overflow-hidden">
            <div className="flex flex-col sm:flex-row gap-6 sm:gap-8 items-start relative z-10">
              <div className="p-4 rounded-3xl bg-primary/10 text-primary shrink-0">
                <Smartphone className="h-8 w-8" />
              </div>
              <div>
                <h2 className="text-2xl font-black mb-4 flex items-center gap-3">
                  <span className="text-primary opacity-20 font-serif italic text-3xl">02</span>
                  Android Mobile App Permissions &amp; Notifications
                </h2>
                <div className="space-y-4 text-muted-foreground leading-relaxed text-sm md:text-base">
                  <p>
                    The <span className="text-foreground font-semibold">NOTESCSBS Android App</span> requests only strictly necessary runtime permissions:
                  </p>
                  <ul className="list-disc pl-5 space-y-2">
                    <li><span className="text-foreground font-bold">Internet &amp; Network Access:</span> Required to fetch latest semester notes, circulars, and study files.</li>
                    <li>
                      <span className="text-foreground font-bold inline-flex items-center gap-1.5">
                        <Bell className="h-3.5 w-3.5 text-primary" /> Notifications (<code className="text-xs">POST_NOTIFICATIONS</code>):
                      </span>{" "}
                      Optional permission requested so you can receive alerts when new notes, PYQs, or exam notices are published. We store an anonymous device/browser push token or opt-in identifier solely to deliver these study alerts. You can disable notifications anytime in Android App Settings or browser settings.
                    </li>
                    <li><span className="text-foreground font-bold">No Sensitive Sensors:</span> The app does not access your camera, microphone, contacts, SMS, or precise GPS location.</li>
                  </ul>
                </div>
              </div>
            </div>
          </section>

          {/* Section 3: Institutional Disclaimer */}
          <section className="p-6 sm:p-10 rounded-3xl md:rounded-[40px] border border-dashed border-border/50 bg-muted/20">
            <h2 className="text-2xl font-black mb-6 flex items-center gap-3">
              <Info className="h-6 w-6 text-primary" />
              Institutional Disclaimer &amp; Children&rsquo;s Privacy
            </h2>
            <div className="space-y-3 text-sm md:text-base text-muted-foreground leading-relaxed">
              <p className="italic">
                &ldquo;NOTESCSBS is an independent digital academic repository developed by Tushar Jain for the Computer Science &amp; Business Systems student community at BMS College of Engineering (BMSCE). We are not an official administrative wing of the institution. All materials are shared strictly for educational use.&rdquo;
              </p>
              <p>
                This platform is designed for college/university engineering students (ages 17+) and does not knowingly collect personal data from children under 13.
              </p>
            </div>
          </section>

          {/* Section 4: Data Deletion & Legal Recourse */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-8">
            <div className="p-6 sm:p-10 rounded-3xl md:rounded-[40px] bg-card border border-border">
              <h3 className="text-xl font-black mb-4 flex items-center gap-2">
                <Scale className="h-5 w-5 text-primary" />
                Data Deletion &amp; Legal Recourse
              </h3>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                You may request deletion of your subscribed email, notification token, or curated account at any time by contacting our administrative desk. All matters fall under the jurisdiction of Bengaluru, Karnataka, in accordance with the Information Technology Rules, 2011 and Google Play User Data Policy.
              </p>
            </div>
            <div className="p-6 sm:p-10 rounded-3xl md:rounded-[40px] bg-primary text-primary-foreground shadow-2xl shadow-primary/20">
              <h3 className="text-xl font-black mb-4 flex items-center gap-2">
                <Mail className="h-5 w-5" />
                Developer &amp; Privacy Contact
              </h3>
              <p className="text-xs sm:text-sm opacity-90 leading-relaxed mb-6">
                For copyright concerns, Google Play Data Deletion requests, or privacy inquiries, contact Developer Tushar Jain &amp; Team NOTESCSBS:
              </p>
              <a
                href="mailto:notescsbsbmsce@gmail.com"
                className="inline-flex items-center gap-2 font-black uppercase tracking-widest text-[11px] bg-background text-foreground px-6 py-3 rounded-2xl hover:scale-105 transition-transform"
              >
                notescsbsbmsce@gmail.com
              </a>
            </div>
          </section>
        </div>

        <footer className="mt-20 pt-8 border-t border-border flex flex-col md:flex-row items-center justify-between gap-6 opacity-60">
          <p className="text-[10px] font-bold uppercase tracking-widest">
            Last Updated: December 18, 2026 &bull; App ID: in.tusharjain.notescsbs
          </p>
          <div className="flex gap-4">
            <Section className="h-4 w-4" />
            <Section className="h-4 w-4" />
            <Section className="h-4 w-4" />
          </div>
        </footer>
      </main>

      <Footer />
    </div>
  );
}
