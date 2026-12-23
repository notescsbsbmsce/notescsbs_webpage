import { Link } from "react-router-dom";
import { BrandLogo } from "@/components/BrandLogo";
import {
  Bell,
  BookMarked,
  ExternalLink,
  Layers,
  Mail,
  Search,
  Shield,
  Users,
} from "@/components/icons";

interface AboutLinkItem {
  label: string;
  desc: string;
  to: string;
  icon: React.ElementType;
  external?: boolean;
}

const STUDY_LINKS: AboutLinkItem[] = [
  {
    label: "Browse Courses",
    desc: "Explore all semesters & subjects (Sem 1–8)",
    to: "/courses",
    icon: Layers,
  },
  {
    label: "Digital Notice Board",
    desc: "Timetables, syllabi & exam circulars",
    to: "/notices",
    icon: Bell,
  },
  {
    label: "Saved Library",
    desc: "Bookmarked subjects & study progress",
    to: "/saved",
    icon: BookMarked,
  },
  {
    label: "Subject Index",
    desc: "Complete course & keyword directory",
    to: "/keywords",
    icon: Search,
  },
];

const COMMUNITY_LINKS: AboutLinkItem[] = [
  {
    label: "Contributors",
    desc: "Meet the students maintaining NOTESCSBS",
    to: "/contributors",
    icon: Users,
  },
  {
    label: "Report a Broken Link",
    desc: "Let us know if a PDF or slide link failed",
    to: "mailto:notescsbsbmsce@gmail.com?subject=Broken%20link",
    icon: ExternalLink,
    external: true,
  },
  {
    label: "Contact & Feedback",
    desc: "notescsbsbmsce@gmail.com",
    to: "mailto:notescsbsbmsce@gmail.com",
    icon: Mail,
    external: true,
  },
];

const LEGAL_LINKS: AboutLinkItem[] = [
  {
    label: "Privacy Policy",
    desc: "Local storage, notifications & analytics choices",
    to: "/privacy",
    icon: Shield,
  },
  {
    label: "Data Requests",
    desc: "Unsubscribe, deletion & grievance options",
    to: "/privacy#requests",
    icon: Mail,
  },
  {
    label: "Copyright Concerns",
    desc: "Correction or removal requests for materials",
    to: "/privacy#copyright",
    icon: ExternalLink,
  },
];

function AboutLinkGroup({
  title,
  items,
}: {
  title: string;
  items: AboutLinkItem[];
}) {
  return (
    <section className="space-y-2">
      <h2 className="px-1 text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
        {title}
      </h2>
      <div className="rounded-2xl bg-card border border-border/80 divide-y divide-border/60 overflow-hidden">
        {items.map((item) => {
          const Icon = item.icon;
          const inner = (
            <div className="flex items-center justify-between gap-3 px-4 py-3.5 hover:bg-muted/40 transition-colors">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground leading-tight">
                    {item.label}
                  </p>
                  <p className="text-xs text-muted-foreground truncate mt-0.5">
                    {item.desc}
                  </p>
                </div>
              </div>
              <ExternalLink className="h-3.5 w-3.5 text-muted-foreground/70 shrink-0" />
            </div>
          );

          return item.external ? (
            <a key={item.to} href={item.to}>
              {inner}
            </a>
          ) : (
            <Link key={item.to} to={item.to}>
              {inner}
            </Link>
          );
        })}
      </div>
    </section>
  );
}

export function AboutNotesSection() {
  const year = new Date().getFullYear();

  return (
    <div className="space-y-5">
      {/* Brand Identity Card */}
      <section className="p-5 rounded-2xl bg-card border border-border/80 space-y-3.5">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-muted/60 border border-border/70 flex items-center justify-center shrink-0">
            <BrandLogo className="h-8 w-8" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold tracking-tight leading-tight">
              NOTES<span className="text-primary italic">CSBS</span>
            </h2>
            <p className="text-xs font-medium text-muted-foreground">
              Version 1.0.4 · BMSCE CSBS Student Library
            </p>
          </div>
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed">
          An independent, student-built resource library for Computer Science &amp; Business Systems at BMS College of Engineering, Bengaluru — organizing lecture notes, lab manuals, PYQs, textbooks, and department notices with no login required.
        </p>
        <p className="text-xs text-muted-foreground">
          Built by <span className="font-semibold text-foreground">Tushar Jain</span> and student contributors.
        </p>
      </section>

      <AboutLinkGroup title="Study" items={STUDY_LINKS} />
      <AboutLinkGroup title="Community" items={COMMUNITY_LINKS} />
      <AboutLinkGroup title="Privacy & Rights" items={LEGAL_LINKS} />

      <div className="px-2 pt-1 pb-2 text-center space-y-1 text-[11px] leading-relaxed text-muted-foreground">
        <p>© {year} Notes CSBS · Materials belong to their respective owners.</p>
        <p>Confirm exam dates and syllabus changes with official college notices.</p>
      </div>
    </div>
  );
}
