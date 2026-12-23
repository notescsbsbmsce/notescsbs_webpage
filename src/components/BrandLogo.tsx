import { memo, useId } from "react";

interface BrandLogoProps {
  className?: string;
  size?: number | string;
  title?: string;
}

/**
 * Official NOTESCSBS vector monogram ("NC").
 * Uses a true SVG mask for the interlocking gap so it renders transparently
 * over any surface (glass header, cards, tinted badges, light or dark mode).
 * The "N" adapts automatically between deep slate (light) and crisp white (dark)
 * while the interlocking "C" stays in brand Cobalt primary blue.
 */
export const BrandLogo = memo<BrandLogoProps>(({
  className = "h-9 w-9",
  size,
  title = "NOTESCSBS Logo",
}) => {
  const maskId = useId();

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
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
            d="M15.8 14.8v34.4M15.8 15.8l16.8 20.6"
            stroke="black"
            strokeWidth="12.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </mask>
      </defs>

      {/* Interlocking Cobalt "C" group masked cleanly behind the "N" */}
      <g mask={`url(#${maskId})`} className="fill-primary">
        <path d="M52.8 19.6a20.2 20.2 0 1 0 0 24.8l-7.2-5.4a11.2 11.2 0 1 1 0-14l7.2-5.4Z" />
        <path d="M33.8 24.8c3.2 0 5.1 2.2 5.1 7.2s-1.9 7.2-5.1 7.2V24.8Z" />
        <path d="M21.2 50.4c6.8-.4 10.5-3.2 12.2-8.2 1.4 2.8 3.6 4.9 6.2 6.2-5.2 2.4-12.4 2.8-18.4 2Z" />
      </g>

      {/* Adaptive geometric "N" */}
      <path
        d="M12 15.2a3.8 3.8 0 0 1 6.7-2.5l14.6 17.8a5.8 5.8 0 0 1 1.3 3.7v8.4c0 1.5-1.8 2.2-2.8 1.1L19.6 28.8v19.4a3.8 3.8 0 0 1-7.6 0V15.2Z"
        className="fill-slate-950 dark:fill-white"
      />
    </svg>
  );
});

BrandLogo.displayName = "BrandLogo";
