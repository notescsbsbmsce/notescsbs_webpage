import { memo } from "react";
import type { SubjectMode } from "@/lib/public-rest";

export type SubjectDomain =
  | "finance"
  | "security"
  | "analytics"
  | "algorithms"
  | "networks"
  | "database"
  | "ai"
  | "systems"
  | "software"
  | "business"
  | "math"
  | "lab"
  | "humanities";

interface DomainVisual {
  toneClass: string;
  label: string;
}

const DOMAIN_VISUALS: Record<SubjectDomain, DomainVisual> = {
  finance: { label: "Finance", toneClass: "bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 border-emerald-500/30" },
  security: { label: "Security", toneClass: "bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/30" },
  analytics: { label: "Data analysis", toneClass: "bg-cyan-500/10 text-cyan-800 dark:text-cyan-300 border-cyan-500/30" },
  algorithms: {
    toneClass:
      "bg-blue-500/10 text-blue-600 border-blue-500/25 dark:bg-blue-400/10 dark:text-blue-400 dark:border-blue-400/25",
    label: "Algorithms",
  },
  networks: {
    toneClass:
      "bg-indigo-500/10 text-indigo-600 border-indigo-500/25 dark:bg-indigo-400/10 dark:text-indigo-400 dark:border-indigo-400/25",
    label: "Networks",
  },
  database: {
    toneClass:
      "bg-teal-500/10 text-teal-700 border-teal-500/25 dark:bg-teal-400/10 dark:text-teal-300 dark:border-teal-400/25",
    label: "Data & DB",
  },
  ai: {
    toneClass:
      "bg-violet-500/10 text-violet-600 border-violet-500/25 dark:bg-violet-400/10 dark:text-violet-300 dark:border-violet-400/25",
    label: "AI & ML",
  },
  systems: {
    toneClass:
      "bg-slate-500/10 text-slate-700 border-slate-500/25 dark:bg-slate-400/10 dark:text-slate-300 dark:border-slate-400/25",
    label: "Systems",
  },
  software: {
    toneClass:
      "bg-sky-500/10 text-sky-700 border-sky-500/25 dark:bg-sky-400/10 dark:text-sky-300 dark:border-sky-400/25",
    label: "Software",
  },
  business: {
    toneClass:
      "bg-amber-500/10 text-amber-700 border-amber-500/25 dark:bg-amber-400/10 dark:text-amber-300 dark:border-amber-400/25",
    label: "Business",
  },
  math: {
    toneClass:
      "bg-emerald-500/10 text-emerald-700 border-emerald-500/25 dark:bg-emerald-400/10 dark:text-emerald-300 dark:border-emerald-400/25",
    label: "Mathematics",
  },
  lab: {
    toneClass:
      "bg-orange-500/10 text-orange-700 border-orange-500/25 dark:bg-orange-400/10 dark:text-orange-300 dark:border-orange-400/25",
    label: "Laboratory",
  },
  humanities: {
    toneClass:
      "bg-primary/10 text-primary border-primary/25 dark:bg-primary/10 dark:text-primary dark:border-primary/25",
    label: "Core",
  },
};

export function classifySubjectDomain(
  name: string,
  code?: string,
  mode?: SubjectMode
): SubjectDomain {
  const hay = `${name || ""} ${code || ""}`.toLowerCase();

  if (mode === "lab" || /\blab(?:oratory)?\b/.test(hay)) {
    return "lab";
  }
  if (/security|cyber|cryptograph/.test(hay)) return "security";
  if (/accounting|financ|banking|economics|costing/.test(hay)) return "finance";
  if (/analytics|visuali[sz]ation|data science|business intelligence/.test(hay)) return "analytics";
  if (/machine learning|artificial intelligence|\bai\b|\bml\b|neural|deep learning|nlp|cognitive/.test(hay)) {
    return "ai";
  }
  if (/network|cyber|security|crypt|iot|cloud|protocol|wireless|sensor/.test(hay)) {
    return "networks";
  }
  if (/database|dbms|sql|big data|data mining|analytics|warehouse|visualization/.test(hay)) {
    return "database";
  }
  if (/algorithm|data struct|\bada\b|\bdsa\b|automata|formal language|theory of computation|compiler/.test(hay)) {
    return "algorithms";
  }
  if (/operating system|\bos\b|architecture|microprocessor|embedded|hardware|digital|logic design|coa/.test(hay)) {
    return "systems";
  }
  if (/business|management|erp|enterprise|finance|economics|accounting|marketing|operations|strategy|entrepreneur|commerce/.test(hay)) {
    return "business";
  }
  if (/math|discrete|probability|statistics|linear|calculus|computational|numerical|graph theory/.test(hay)) {
    return "math";
  }
  if (/software|java|python|web|object oriented|oops|programming|\bc\+\+|full stack|devops|\bse\b|testing/.test(hay)) {
    return "software";
  }
  return "humanities";
}

function DomainVector({ domain, className }: { domain: SubjectDomain; className: string }) {
  const common = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.9,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className,
    "aria-hidden": true,
  };

  switch (domain) {
    case "finance":
      return <svg {...common}>
        <path d="M2 9l10-6 10 6H2Z" fill="currentColor" fillOpacity=".18"/>
        <path d="M5 12v5m5-5v5m4-5v5m5-5v5M3 20h18"/>
      </svg>;
    case "security":
      return <svg {...common}>
        <path d="M12 2 3 6v5q0 7 9 11 9-4 9-11V6Z" fill="currentColor" fillOpacity=".16"/>
        <circle cx="12" cy="10" r="2"/><path d="M12 12v4"/>
      </svg>;
    case "analytics":
      return <svg {...common}>
        <path d="M3 4v16h18M6 14l5-6 4 4 6-8"/>
        <path d="M7 18v-2m5 2v-5m5 5v-4" opacity=".55"/>
      </svg>;
    case "algorithms":
      return (
        <svg {...common}>
          <circle cx="12" cy="5.2" r="2.2" fill="currentColor" fillOpacity="0.18" />
          <circle cx="6.2" cy="17.8" r="2.2" fill="currentColor" fillOpacity="0.18" />
          <circle cx="17.8" cy="17.8" r="2.2" fill="currentColor" fillOpacity="0.18" />
          <path d="M10.8 7.2 7.2 15.6" />
          <path d="M13.2 7.2 16.8 15.6" />
          <path d="M8.5 17.8h7" strokeOpacity="0.55" />
        </svg>
      );
    case "networks":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8.4" fill="currentColor" fillOpacity="0.12" />
          <ellipse cx="12" cy="12" rx="3.8" ry="8.4" />
          <path d="M4.2 9.5h15.6" />
          <path d="M4.2 14.5h15.6" />
        </svg>
      );
    case "database":
      return (
        <svg {...common}>
          <ellipse cx="12" cy="6.2" rx="7.2" ry="2.8" fill="currentColor" fillOpacity="0.18" />
          <path d="M4.8 6.2v5.8c0 1.55 3.22 2.8 7.2 2.8s7.2-1.25 7.2-2.8V6.2" />
          <path d="M4.8 12v5.8c0 1.55 3.22 2.8 7.2 2.8s7.2-1.25 7.2-2.8V12" fill="currentColor" fillOpacity="0.1" />
        </svg>
      );
    case "ai":
      return (
        <svg {...common}>
          <path
            d="M12 3.4 19 7.4v9.2l-7 4-7-4V7.4l7-4Z"
            fill="currentColor"
            fillOpacity="0.12"
          />
          <circle cx="12" cy="12" r="2.2" fill="currentColor" fillOpacity="0.25" />
          <path d="M12 3.6v6.2" />
          <path d="M19 7.5 14 10.7" />
          <path d="M5 7.5 10 10.7" />
          <path d="M12 14.2v6.2" />
        </svg>
      );
    case "systems":
      return (
        <svg {...common}>
          <rect x="6.5" y="6.5" width="11" height="11" rx="2.2" fill="currentColor" fillOpacity="0.14" />
          <rect x="9.8" y="9.8" width="4.4" height="4.4" rx="0.9" fill="currentColor" stroke="none" />
          <path d="M9.5 3.2v3.3M14.5 3.2v3.3M9.5 17.5v3.3M14.5 17.5v3.3M3.2 9.5h3.3M3.2 14.5h3.3M17.5 9.5h3.3M17.5 14.5h3.3" />
        </svg>
      );
    case "software":
      return (
        <svg {...common}>
          <rect x="3" y="4.2" width="18" height="15.6" rx="3" fill="currentColor" fillOpacity="0.12" />
          <polyline points="8.8 9.2 6 12 8.8 14.8" />
          <polyline points="15.2 9.2 18 12 15.2 14.8" />
          <line x1="13" y1="8.2" x2="11" y2="15.8" />
        </svg>
      );
    case "business":
      return (
        <svg {...common}>
          <rect x="3.5" y="4" width="17" height="16" rx="3" fill="currentColor" fillOpacity="0.12" />
          <path d="M7.5 16v-3.5" />
          <path d="M12 16v-6" />
          <path d="M16.5 16V8" />
        </svg>
      );
    case "math":
      return (
        <svg {...common}>
          <rect x="3.5" y="3.5" width="17" height="17" rx="3.2" fill="currentColor" fillOpacity="0.12" />
          <path d="M16 7.5H8.2l4.4 4.5-4.4 4.5H16" />
        </svg>
      );
    case "lab":
      return (
        <svg {...common}>
          <path d="M9.5 3.5h5" />
          <path d="M10.5 3.5v4.8L5.6 17a2.4 2.4 0 0 0 2.1 3.5h8.6a2.4 2.4 0 0 0 2.1-3.5l-4.9-8.7V3.5" />
          <path d="M7.4 14.5h9.2l1.8 3.2a1.6 1.6 0 0 1-1.4 2.3H7a1.6 1.6 0 0 1-1.4-2.3l1.8-3.2Z" fill="currentColor" fillOpacity="0.22" stroke="none" />
        </svg>
      );
    case "humanities":
    default:
      return (
        <svg {...common}>
          <path d="M4 5.5a2 2 0 0 1 2-2h4.2A2.6 2.6 0 0 1 12.8 6v13.2a2.2 2.2 0 0 0-2-1.4H6a2 2 0 0 1-2-2V5.5Z" fill="currentColor" fillOpacity="0.14" />
          <path d="M20 5.5a2 2 0 0 0-2-2h-4.2A2.6 2.6 0 0 0 11.2 6v13.2a2.2 2.2 0 0 1 2-1.4H18a2 2 0 0 0 2-2V5.5Z" fill="currentColor" fillOpacity="0.08" />
        </svg>
      );
  }
}

interface SubjectEmblemProps {
  name: string;
  code?: string;
  mode?: SubjectMode;
  size?: "sm" | "md" | "lg";
  className?: string;
}

/**
 * Custom CSBS subject vector emblem mapped deterministically from course title,
 * code, and mode (theory / integrated / lab). Zero external assets required.
 */
export const SubjectEmblem = memo<SubjectEmblemProps>(
  ({ name, code, mode = "theory", size = "sm", className = "" }) => {
    const domain = classifySubjectDomain(name, code, mode);
    const visual = DOMAIN_VISUALS[domain];

    const sizeClasses =
      size === "lg"
        ? "h-12 w-12 rounded-2xl"
        : size === "md"
          ? "h-10 w-10 rounded-lg"
          : "h-10 w-10 rounded-xl";

    const iconSize =
      size === "lg" ? "h-7 w-7" : "h-[22px] w-[22px]";

    return (
      <span
        className={`relative inline-flex shrink-0 items-center justify-center border ${sizeClasses} ${visual.toneClass} ${className}`}
        title={visual.label}
      >
        <DomainVector domain={domain} className={iconSize} />
        {mode === "integrated" && (
          <span
            aria-hidden="true"
            className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-amber-500 ring-2 ring-card"
            title="Integrated theory + lab"
          />
        )}
      </span>
    );
  }
);
SubjectEmblem.displayName = "SubjectEmblem";

interface FileFormatTileProps {
  tag: string;
}

/**
 * Clear file-type SVG + compact tag tile used on UnitResourceSheet & resource lists.
 */
export const FileFormatTile = memo<FileFormatTileProps>(({ tag }) => {
  const upper = (tag || "FILE").toUpperCase();

  let badgeClass =
    "bg-secondary/80 text-foreground border-border";
  if (upper === "PDF") {
    badgeClass =
      "bg-rose-500/10 text-rose-600 border-rose-500/25 dark:bg-rose-400/10 dark:text-rose-300 dark:border-rose-400/25";
  } else if (upper === "SLIDES" || upper === "PPTX" || upper === "PPT") {
    badgeClass =
      "bg-amber-500/10 text-amber-700 border-amber-500/25 dark:bg-amber-400/10 dark:text-amber-300 dark:border-amber-400/25";
  } else if (upper === "SHEET" || upper === "XLSX") {
    badgeClass =
      "bg-emerald-500/10 text-emerald-700 border-emerald-500/25 dark:bg-emerald-400/10 dark:text-emerald-300 dark:border-emerald-400/25";
  } else if (upper === "DRIVE" || upper === "LINK") {
    badgeClass =
      "bg-blue-500/10 text-blue-600 border-blue-500/25 dark:bg-blue-400/10 dark:text-blue-300 dark:border-blue-400/25";
  }

  return (
    <div
      className={`flex h-11 w-11 shrink-0 flex-col items-center justify-center gap-0.5 rounded-md border ${badgeClass}`}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-4 w-4"
        aria-hidden="true"
      >
        <path
          d="M14.5 3.5H7.2A2.2 2.2 0 0 0 5 5.7v12.6a2.2 2.2 0 0 0 2.2 2.2h9.6a2.2 2.2 0 0 0 2.2-2.2V8l-4.5-4.5Z"
          fill="currentColor"
          fillOpacity="0.14"
        />
        <polyline points="14 3.5 14 8.5 19 8.5" />
      </svg>
      <span className="text-[8.5px] font-bold uppercase tracking-wider leading-none">
        {upper.slice(0, 6)}
      </span>
    </div>
  );
});
FileFormatTile.displayName = "FileFormatTile";
