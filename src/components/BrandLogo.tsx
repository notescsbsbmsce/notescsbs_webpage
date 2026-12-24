import { memo } from "react";

interface BrandLogoProps {
  className?: string;
  size?: number | string;
  title?: string;
}

/**
 * NOTESCSBS authentic brand mark using theme-reactive light/dark PNG artwork
 * (/logo-mark.png in light mode, /logo-mark-dark.png in OLED dark mode).
 */
export const BrandLogo = memo<BrandLogoProps>(({
  className = "h-8 w-8",
  size,
  title = "NOTESCSBS Logo",
}) => {
  const inlineSize = size ? { width: size, height: size } : undefined;

  return (
    <span
      className={`inline-flex items-center justify-center shrink-0 select-none ${className}`}
      style={inlineSize}
    >
      <img
        src="/logo-mark.png"
        alt={title}
        draggable={false}
        className="h-full w-full object-contain dark:hidden"
      />
      <img
        src="/logo-mark-dark.png"
        alt={title}
        draggable={false}
        className="hidden h-full w-full object-contain dark:block"
      />
    </span>
  );
});
BrandLogo.displayName = "BrandLogo";

interface BrandLockupProps {
  variant?: "app" | "web" | "compact" | "portal";
  className?: string;
}

/**
 * Clean real NC emblem + balanced wordmark lockup for consistent brand presence
 * in mobile app headers, desktop navbar, footer, and portal views.
 */
export const BrandLockup = memo<BrandLockupProps>(({
  variant = "app",
  className = "",
}) => {
  if (variant === "web") {
    return (
      <span className={`inline-flex items-center gap-2.5 shrink-0 ${className}`}>
        <BrandLogo className="h-9 w-9 shrink-0" />
        <span className="text-[20px] sm:text-[22px] font-bold tracking-[-0.02em] leading-none">
          Notes<span className="text-[var(--blue,#175bd5)]">CSBS</span>
        </span>
      </span>
    );
  }

  if (variant === "compact") {
    return (
      <span className={`inline-flex items-center gap-2 shrink-0 ${className}`}>
        <BrandLogo className="h-7 w-7 shrink-0" />
        <span className="text-[18px] font-bold tracking-tight leading-none text-foreground">
          Notes<span className="text-primary">CSBS</span>
        </span>
      </span>
    );
  }

  if (variant === "portal") {
    return (
      <span className={`inline-flex items-center gap-3 shrink-0 ${className}`}>
        <BrandLogo className="h-9 w-9 shrink-0" />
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
    <span className={`inline-flex items-center gap-2 shrink-0 ${className}`}>
      <BrandLogo className="h-7 w-7 shrink-0" />
      <span className="text-[17px] font-bold tracking-tight leading-none text-foreground">
        Notes<span className="text-primary">CSBS</span>
      </span>
    </span>
  );
});
BrandLockup.displayName = "BrandLockup";
