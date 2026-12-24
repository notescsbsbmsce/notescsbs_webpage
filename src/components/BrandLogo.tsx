import { memo, useId } from "react";

interface BrandLogoProps {
  className?: string;
  size?: number | string;
  title?: string;
}

/**
 * NOTESCSBS geometric vector monogram ("NC").
 * Engineered on a 64x64 grid with uniform circular geometry, a clean true-alpha
 * mask gap between N and C, and theme-reactive ink/brand tokens (fill-foreground / fill-primary).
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
