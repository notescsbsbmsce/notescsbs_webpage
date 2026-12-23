import { Link } from "react-router-dom";
import { Capacitor } from "@capacitor/core";

const groups = [
  ["Study", ["Browse courses", "/courses"], ["Notice board", "/notices"], ["Subject index", "/keywords"]],
  ["Community", ["Contributors", "/contributors"], ["Report a broken link", "mailto:notescsbsbmsce@gmail.com?subject=Broken%20link"]],
  ["Privacy & rights", ["Privacy policy", "/privacy"], ["Data requests", "/privacy#requests"], ["Copyright concerns", "/privacy#copyright"]],
] as const;

export function Footer() {
  // Inside the native Android app, all links/legal info live cleanly in Hub -> About.
  if (Capacitor.isNativePlatform()) {
    return null;
  }

  return (
    <footer className="mt-auto border-t border-border bg-muted/25 text-sm">
      {/* Compact single-line footer strip on mobile web (full details live in /hub?tab=about) */}
      <div className="md:hidden container mx-auto px-4 pt-4 pb-24 flex items-center justify-between gap-3 text-xs text-muted-foreground">
        <span>© {new Date().getFullYear()} Notes CSBS</span>
        <div className="flex items-center gap-4">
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
            <Link to="/" className="text-xl font-bold tracking-tight">
              Notes CSBS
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
                  {url.startsWith("mailto:") ? (
                    <a href={url}>{label}</a>
                  ) : (
                    <Link to={url}>{label}</Link>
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
