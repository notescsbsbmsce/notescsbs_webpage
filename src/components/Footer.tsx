import { Link } from "react-router-dom";
import { BrandLockup } from "@/components/BrandLogo";
import { isAppCompanionMode } from "@/lib/app-mode";

const favorites = "https://www.google.com/preferences/favorites?q=notescsbs.vercel.app";
const groups = [
  ["Study", ["Browse courses", "/courses"], ["Syllabus", "/syllabus"], ["Notice board", "/notices"], ["Blog", "/blog"], ["Study with AI", "/connect"]],
  ["Community", ["Add to Google Favorites", favorites], ["Send feedback", "mailto:notescsbsbmsce@gmail.com"], ["Contributors", "/contributors"], ["Report a broken link", "mailto:notescsbsbmsce@gmail.com?subject=Broken%20link"]],
  ["Privacy & rights", ["Privacy policy", "/privacy"], ["Data requests", "/privacy#requests"], ["Copyright concerns", "/privacy#copyright"]],
] as const;

export function Footer() {
  // Inside the Study Companion app, all links/legal info live cleanly in Account -> About.
  if (isAppCompanionMode()) {
    return null;
  }

  return (
    <footer className="mt-auto border-t border-border bg-muted/25 text-sm">
      {/* Compact single-line footer strip on mobile web (full details live in /hub?tab=about) */}
      <div className="md:hidden container mx-auto px-4 py-6 flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
        <span>© {new Date().getFullYear()} Notes CSBS</span>
        <a href={favorites} className="hover:underline">Add to Google Favorites</a>
        <div className="flex items-center gap-4">
          <a href="mailto:notescsbsbmsce@gmail.com">Feedback</a>
          <Link to="/connect" className="text-primary">Study with AI</Link>
          <Link to="/blog" className="rounded-md border px-2 py-1 text-xs hover:text-foreground">Blog</Link>
          <Link to="/hub" className="hover:text-foreground font-medium">
            Settings
          </Link>
          <Link to="/hub?tab=about" className="hover:text-foreground font-medium">
            About
          </Link>
        </div>
      </div>

      {/* Full multi-column footer on desktop web */}
      <div className="hidden md:block container mx-auto px-5 pt-10 pb-10">
        <div className="grid grid-cols-3 lg:grid-cols-[2fr_1fr_1fr_1fr] gap-x-6 gap-y-8">
          <div className="col-span-full lg:col-span-1">
            <Link to="/" className="inline-flex items-center">
              <BrandLockup variant="compact" />
            </Link>
            <p className="mt-2 max-w-xs leading-6 text-muted-foreground">
              A student resource library for Computer Science and Business Systems at BMSCE.
            </p>
            <a
              className="mt-3 inline-block break-all underline underline-offset-4"
              href="mailto:notescsbsbmsce@gmail.com"
            >
              notescsbsbmsce@gmail.com
            </a>
          </div>
          {groups.map(([heading, ...links]) => (
            <nav key={heading} aria-label={heading}>
              <h2 className="mb-2 font-semibold">{heading}</h2>
              {links.map(([label, url]) => (
                <div
                  key={url}
                  className="py-1.5 text-muted-foreground hover:text-foreground hover:underline"
                >
                  {url === favorites || url.startsWith("mailto:") ? (
                    <a href={url}>{label}</a>
                  ) : (
                    <Link className={url === "/blog" ? "rounded-md border px-2 py-1 text-xs" : undefined} to={url}>{label}</Link>
                  )}
                </div>
              ))}
            </nav>
          ))}
        </div>
        <div className="mt-8 flex flex-wrap justify-between gap-3 border-t pt-5 text-xs leading-5 text-muted-foreground">
          <span>
            © {new Date().getFullYear()} Notes CSBS · Materials belong to their respective owners.
          </span>
          <span>
            Confirm exam dates and syllabus changes with official college notices.
          </span>
        </div>
      </div>
    </footer>
  );
}
