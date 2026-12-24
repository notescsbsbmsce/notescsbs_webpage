import { memo, useId } from "react";

interface BrandLogoProps {
  className?: string;
  size?: number | string;
  title?: string;
}

/**
 * NOTESCSBS geometric vector monogram ("NC").
 * Tight 48x48 optical crop centered around the NC glyphs so the mark holds
 * balanced visual weight next to typography across app and web surfaces.
 */
export const BrandLogo = memo<BrandLogoProps>(({
  className = "h-8 w-8",
  size,
  title = "NOTESCSBS Logo",
}) => {
  const maskId = useId();

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="8.5 7.5 48 48"
      width={size}
      height={size}
      fill="none"
      role="img"
      aria-label={title}
      className={className}
    >
      <title>{title}</title>
      <defs>
        <mask id={maskId}>
          <rect width="64" height="64" fill="white" />
          <path
            d="M15.5 15v34M15.5 15.5l17.5 22.5"
            stroke="black"
            strokeWidth="12"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </mask>
      </defs>

      {/* Precision circular "C" ring masked cleanly behind the "N" */}
      <g mask={`url(#${maskId})`} className="fill-primary">
        <path d="M52.9 20.3A19 19 0 1 0 52.9 43.7L46.4 38.6A10.8 10.8 0 1 1 46.4 25.4L52.9 20.3Z" />
        <rect x="34.2" y="25.2" width="4.4" height="13.6" rx="2.2" />
      </g>

      {/* Precision geometric "N" adapting cleanly to light/dark foreground ink */}
      <path
        d="M12 15.2a3.6 3.6 0 0 1 6.45-2.22L32.8 31.2V18.8a3.6 3.6 0 0 1 7.2 0v26a3.6 3.6 0 0 1-6.45 2.22L19.2 28.8v16.4a3.6 3.6 0 0 1-7.2 0v-30Z"
        className="fill-foreground"
      />
    </svg>
  );
});
BrandLogo.displayName = "BrandLogo";

interface BrandLockupProps {
  variant?: "app" | "web" | "compact" | "portal";
  className?: string;
}

/**
 * Framed NC emblem + crisp balanced wordmark lockup for consistent brand presence
 * in mobile app headers, desktop navbar, footer, and portal views.
 */
export const BrandLockup = memo<BrandLockupProps>(({
  variant = "app",
  className = "",
}) => {
  if (variant === "web") {
    return (
      <span className={`inline-flex items-center gap-2.5 shrink-0 ${className}`}>
        <span className="cs-logo-badge flex h-10 w-10 items-center justify-center rounded-lg border shrink-0">
          <BrandLogo className="h-6 w-6" />
        </span>
        <span className="text-[20px] sm:text-[22px] font-bold tracking-[-0.02em] leading-none">
          Notes<span className="text-[var(--blue,#175bd5)]">CSBS</span>
        </span>
      </span>
    );
  }

  if (variant === "compact") {
    return (
      <span className={`inline-flex items-center gap-2.5 shrink-0 ${className}`}>
        <span className="flex h-8 w-8 items-center justify-center rounded-md border border-border bg-card shrink-0">
          <BrandLogo className="h-5 w-5" />
        </span>
        <span className="text-[18px] font-bold tracking-tight leading-none text-foreground">
          Notes<span className="text-primary">CSBS</span>
        </span>
      </span>
    );
  }

  if (variant === "portal") {
    return (
      <span className={`inline-flex items-center gap-2.5 shrink-0 ${className}`}>
        <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-card shrink-0">
          <BrandLogo className="h-6 w-6" />
        </span>
        <span className="flex flex-col">
          <span className="font-bold text-foreground text-lg sm:text-xl leading-none tracking-tight">
            NOTES<span className="text-primary">CSBS</span>
          </span>
          <span className="text-[10px] font-semibold text-muted-foreground leading-tight uppercase tracking-[0.16em] mt-1">
            BMSCE Resources
          </span>
        </span>
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center gap-2.5 shrink-0 ${className}`}>
      <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-card shrink-0">
        <BrandLogo className="h-[22px] w-[22px]" />
      </span>
      <span className="flex flex-col">
        <span className="text-[16px] font-bold tracking-tight leading-none text-foreground">
          Notes<span className="text-primary">CSBS</span>
        </span>
        <span className="text-[9px] font-bold uppercase tracking-[0.14em] text-muted-foreground leading-none mt-1">
          BMSCE Library
        </span>
      </span>
    </span>
  );
});
BrandLockup.displayName = "BrandLockup";

BrandLogo.displayName = "BrandLogo";
