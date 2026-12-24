import React, { memo } from "react";

export interface IconProps extends React.SVGProps<SVGSVGElement> {
  size?: number | string;
  strokeWidth?: number | string;
}

export type SvgIcon = React.FC<IconProps>;

/**
 * Original NOTESCSBS Sculpted Duotone SVG Icon System.
 * Independently authored on a 24x24 grid with bold rounded geometry (2.1 stroke)
 * and layered surface fills (zero Lucide or third-party icon dependency).
 */
function makeDuotoneSvg(
  displayName: string,
  render: () => React.ReactNode
): SvgIcon {
  const CustomIcon = memo<IconProps>(
    ({ size = 24, strokeWidth = 1.9, className = "", children, ...rest }) => (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden="true"
        {...rest}
      >
        {render()}
        {children}
      </svg>
    )
  );
  CustomIcon.displayName = displayName;
  return CustomIcon;
}

export const Activity = makeDuotoneSvg("Activity", () => (
  <>
    <rect x="2.5" y="4" width="19" height="16" rx="3" fill="currentColor" fillOpacity="0.1" stroke="none" />
    <path d="M2.5 12.5h3.5l2.5-6.5 3.8 12 3.2-8.5 2 3h4" />
  </>
));

export const AlertTriangle = makeDuotoneSvg("AlertTriangle", () => (
  <>
    <path d="M12 3.5 21 19.5a1.2 1.2 0 0 1-1.04 1.8H4.04A1.2 1.2 0 0 1 3 19.5L12 3.5Z" fill="currentColor" fillOpacity="0.1" />
    <line x1="12" y1="9.5" x2="12" y2="14" />
    <circle cx="12" cy="17.2" r="0.8" fill="currentColor" stroke="none" />
  </>
));

export const ArrowLeft = makeDuotoneSvg("ArrowLeft", () => (
  <>
    <line x1="19" y1="12" x2="5" y2="12" />
    <polyline points="11 6 5 12 11 18" />
  </>
));

export const ArrowRight = makeDuotoneSvg("ArrowRight", () => (
  <>
    <path d="M5 12h14" />
    <path d="M13 6.5 18.5 12 13 17.5" />
  </>
));

export const Beaker = makeDuotoneSvg("Beaker", () => (
  <>
    <path d="M7.5 13h9v5.5a2.5 2.5 0 0 1-2.5 2.5h-4a2.5 2.5 0 0 1-2.5-2.5V13Z" fill="currentColor" fillOpacity="0.1" stroke="none" />
    <line x1="6" y1="3" x2="18" y2="3" />
    <path d="M7.5 3v15.5A2.5 2.5 0 0 0 10 21h4a2.5 2.5 0 0 0 2.5-2.5V3" />
    <line x1="7.5" y1="13" x2="16.5" y2="13" />
  </>
));

export const Bell = makeDuotoneSvg("Bell", () => (
  <>
    <path d="M12 3.2a6 6 0 0 0-6 6v3.6l-1.7 2.8a1 1 0 0 0 .85 1.5h13.7a1 1 0 0 0 .85-1.5L18 12.8V9.2a6 6 0 0 0-6-6Z" fill="currentColor" fillOpacity="0.12" />
    <path d="M9.6 19.6a2.6 2.6 0 0 0 4.8 0" />
  </>
));

export const Book = makeDuotoneSvg("Book", () => (
  <>
    <path d="M5 4.5A2.5 2.5 0 0 1 7.5 2H19a1 1 0 0 1 1 1v14H7.5a2.5 2.5 0 0 0-2.5 2.5V4.5Z" fill="currentColor" fillOpacity="0.1" stroke="none" />
    <path d="M5 4.5A2.5 2.5 0 0 1 7.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H7.5a2.5 2.5 0 0 1 0-5H20" />
    <line x1="5" y1="4.5" x2="5" y2="19.5" />
  </>
));

export const BookMarked = makeDuotoneSvg("BookMarked", () => (
  <path d="M6 3.2h12a2 2 0 0 1 2 2v15.6l-8-4.3-8 4.3V5.2a2 2 0 0 1 2-2Z" fill="currentColor" fillOpacity="0.12" />
));

export const BookOpen = makeDuotoneSvg("BookOpen", () => (
  <>
    <path d="M3 5.8a2 2 0 0 1 2-2h4.2A2.8 2.8 0 0 1 12 6.6v13a2.2 2.2 0 0 0-2.2-1.8H5a2 2 0 0 1-2-2V5.8Z" fill="currentColor" fillOpacity="0.12" />
    <path d="M21 5.8a2 2 0 0 0-2-2h-4.2A2.8 2.8 0 0 0 12 6.6v13a2.2 2.2 0 0 1 2.2-1.8H19a2 2 0 0 0 2-2V5.8Z" fill="currentColor" fillOpacity="0.08" />
  </>
));

export const Calendar = makeDuotoneSvg("Calendar", () => (
  <>
    <rect x="3" y="4.8" width="18" height="16.2" rx="3.4" fill="currentColor" fillOpacity="0.1" />
    <path d="M3 8.2A3.4 3.4 0 0 1 6.4 4.8h11.2A3.4 3.4 0 0 1 21 8.2v2H3v-2Z" fill="currentColor" fillOpacity="0.1" stroke="none" />
    <line x1="3" y1="10.2" x2="21" y2="10.2" />
    <rect x="7.4" y="13.5" width="3.2" height="3.2" rx="0.9" fill="currentColor" stroke="none" />
    <line x1="8" y1="2.8" x2="8" y2="6.2" />
    <line x1="16" y1="2.8" x2="16" y2="6.2" />
  </>
));

export const Check = makeDuotoneSvg("Check", () => (
  <polyline points="4.5 12.5 9.5 17.5 19.5 6.5" />
));

export const CheckCircle2 = makeDuotoneSvg("CheckCircle2", () => (
  <>
    <rect x="2.8" y="2.8" width="18.4" height="18.4" rx="6" fill="currentColor" fillOpacity="0.1" />
    <path d="M8.1 12.4 10.9 15.2 16.2 9.2" />
  </>
));

export const ChevronDown = makeDuotoneSvg("ChevronDown", () => (
  <polyline points="6 9 12 15 18 9" />
));

export const ChevronLeft = makeDuotoneSvg("ChevronLeft", () => (
  <polyline points="15 6 9 12 15 18" />
));

export const ChevronRight = makeDuotoneSvg("ChevronRight", () => (
  <polyline points="9 6 15 12 9 18" />
));

export const ChevronUp = makeDuotoneSvg("ChevronUp", () => (
  <polyline points="6 15 12 9 18 15" />
));

export const Circle = makeDuotoneSvg("Circle", () => (
  <circle cx="12" cy="12" r="9.5" fill="currentColor" fillOpacity="0.1" />
));

export const Clock = makeDuotoneSvg("Clock", () => (
  <>
    <rect x="3" y="3" width="18" height="18" rx="6.2" fill="currentColor" fillOpacity="0.1" />
    <path d="M12 7.4v4.8l3.2 2" />
  </>
));

export const Code = makeDuotoneSvg("Code", () => (
  <>
    <polyline points="8.5 7 3.5 12 8.5 17" />
    <polyline points="15.5 7 20.5 12 15.5 17" />
    <line x1="13.5" y1="6" x2="10.5" y2="18" />
  </>
));

export const Compass = makeDuotoneSvg("Compass", () => (
  <>
    <circle cx="12" cy="12" r="9.5" fill="currentColor" fillOpacity="0.1" />
    <polygon points="15.8 8.2 13.8 13.8 8.2 15.8 10.2 10.2 15.8 8.2" fill="currentColor" fillOpacity="0.1" />
  </>
));

export const Copy = makeDuotoneSvg("Copy", () => (
  <>
    <rect x="8.5" y="8.5" width="12.5" height="12.5" rx="2.2" fill="currentColor" fillOpacity="0.1" />
    <path d="M5 15.5H4.5a2 2 0 0 1-2-2V4.5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2V5" />
  </>
));

export const Cpu = makeDuotoneSvg("Cpu", () => (
  <>
    <rect x="5" y="5" width="14" height="14" rx="2.2" fill="currentColor" fillOpacity="0.1" />
    <rect x="9" y="9" width="6" height="6" rx="1" fill="currentColor" fillOpacity="0.1" />
    <line x1="9" y1="2" x2="9" y2="5" />
    <line x1="15" y1="2" x2="15" y2="5" />
    <line x1="9" y1="19" x2="9" y2="22" />
    <line x1="15" y1="19" x2="15" y2="22" />
    <line x1="2" y1="9" x2="5" y2="9" />
    <line x1="2" y1="15" x2="5" y2="15" />
    <line x1="19" y1="9" x2="22" y2="9" />
    <line x1="19" y1="15" x2="22" y2="15" />
  </>
));

export const Crown = makeDuotoneSvg("Crown", () => (
  <>
    <path d="M3.5 8.5 7.5 16h9l4-7.5-4.5 2.8L12 5 8 11.3 3.5 8.5Z" fill="currentColor" fillOpacity="0.1" />
    <rect x="5.5" y="18.2" width="13" height="2" rx="1" fill="currentColor" fillOpacity="0.1" />
    <circle cx="12" cy="4.2" r="1" fill="currentColor" stroke="none" />
  </>
));

export const Database = makeDuotoneSvg("Database", () => (
  <>
    <ellipse cx="12" cy="5.5" rx="8" ry="2.8" fill="currentColor" fillOpacity="0.1" />
    <path d="M4 5.5v13c0 1.55 3.58 2.8 8 2.8s8-1.25 8-2.8v-13" fill="currentColor" fillOpacity="0.1" />
    <path d="M4 12c0 1.55 3.58 2.8 8 2.8s8-1.25 8-2.8" />
  </>
));

export const Dot = makeDuotoneSvg("Dot", () => (
  <circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none" />
));

export const Download = makeDuotoneSvg("Download", () => (
  <>
    <rect x="3.5" y="13.5" width="17" height="7" rx="2.6" fill="currentColor" fillOpacity="0.1" />
    <path d="M12 3.8v10.2" />
    <path d="M8.2 10.4 12 14.2 15.8 10.4" />
  </>
));

export const ExternalLink = makeDuotoneSvg("ExternalLink", () => (
  <>
    <rect x="3.2" y="5.8" width="15" height="15" rx="3.4" fill="currentColor" fillOpacity="0.1" />
    <path d="M14.5 3.2h6.3v6.3" />
    <line x1="10.8" y1="13.2" x2="20.4" y2="3.6" />
  </>
));

export const Eye = makeDuotoneSvg("Eye", () => (
  <>
    <path d="M2.2 12C4.2 7.8 7.8 5.5 12 5.5S19.8 7.8 21.8 12c-2 4.2-5.6 6.5-9.8 6.5S4.2 16.2 2.2 12Z" fill="currentColor" fillOpacity="0.1" />
    <circle cx="12" cy="12" r="3" fill="currentColor" fillOpacity="0.1" />
  </>
));

export const EyeOff = makeDuotoneSvg("EyeOff", () => (
  <>
    <path d="M10 6a9.6 9.6 0 0 1 11.8 6 11.4 11.4 0 0 1-2.2 3.2" />
    <path d="M16.8 17.2A10.2 10.2 0 0 1 2.2 12a11.3 11.3 0 0 1 4.6-4.9" />
    <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
    <line x1="3" y1="3" x2="21" y2="21" />
  </>
));

export const File = makeDuotoneSvg("File", () => (
  <>
    <path d="M5.5 3h8.5L19 8v12a1.5 1.5 0 0 1-1.5 1.5h-12A1.5 1.5 0 0 1 4 20V4.5A1.5 1.5 0 0 1 5.5 3Z" fill="currentColor" fillOpacity="0.1" />
    <polyline points="14 3 14 8 19 8" />
  </>
));

export const FileBox = makeDuotoneSvg("FileBox", () => (
  <>
    <path d="M14.5 21.5H18a1.5 1.5 0 0 0 1.5-1.5V7.5L14.5 2.5h-8A1.5 1.5 0 0 0 5 4v4.5" />
    <polyline points="14.5 2.5 14.5 7.5 19.5 7.5" />
    <polygon points="7.5 11.5 12 14 12 19 7.5 21.5 3 19 3 14 7.5 11.5" fill="currentColor" fillOpacity="0.1" />
    <polyline points="3 14 7.5 16.5 12 14" />
    <line x1="7.5" y1="16.5" x2="7.5" y2="21.5" />
  </>
));

export const FileCheck = makeDuotoneSvg("FileCheck", () => (
  <>
    <path d="M5.5 3h8.5L19 8v12a1.5 1.5 0 0 1-1.5 1.5h-12A1.5 1.5 0 0 1 4 20V4.5A1.5 1.5 0 0 1 5.5 3Z" fill="currentColor" fillOpacity="0.1" />
    <polyline points="14 3 14 8 19 8" />
    <polyline points="8.5 14.8 10.8 17 15 12.6" />
  </>
));

export const FileJson = makeDuotoneSvg("FileJson", () => (
  <>
    <path d="M5.5 3h8.5L19 8v12a1.5 1.5 0 0 1-1.5 1.5h-12A1.5 1.5 0 0 1 4 20V4.5A1.5 1.5 0 0 1 5.5 3Z" fill="currentColor" fillOpacity="0.1" />
    <polyline points="14 3 14 8 19 8" />
    <path d="M9.8 11.8c-.6 0-.9.4-.9 1v.8c0 .5-.4.8-.9.9.5.1.9.4.9.9v.8c0 .6.3 1 .9 1" />
    <path d="M13.5 17.2c.6 0 .9-.4.9-1v-.8c0-.5.4-.8.9-.9-.5-.1-.9-.4-.9-.9v-.8c0-.6-.3-1-.9-1" />
  </>
));

export const FilePlus = makeDuotoneSvg("FilePlus", () => (
  <>
    <path d="M5.5 3h8.5L19 8v12a1.5 1.5 0 0 1-1.5 1.5h-12A1.5 1.5 0 0 1 4 20V4.5A1.5 1.5 0 0 1 5.5 3Z" fill="currentColor" fillOpacity="0.1" />
    <polyline points="14 3 14 8 19 8" />
    <line x1="11.5" y1="12" x2="11.5" y2="17.5" />
    <line x1="8.8" y1="14.75" x2="14.2" y2="14.75" />
  </>
));

export const FileSpreadsheet = makeDuotoneSvg("FileSpreadsheet", () => (
  <>
    <path d="M5.5 3h8.5L19 8v12a1.5 1.5 0 0 1-1.5 1.5h-12A1.5 1.5 0 0 1 4 20V4.5A1.5 1.5 0 0 1 5.5 3Z" fill="currentColor" fillOpacity="0.1" />
    <polyline points="14 3 14 8 19 8" />
    <rect x="7.5" y="12" width="8" height="6" rx="0.8" />
    <line x1="7.5" y1="15" x2="15.5" y2="15" />
    <line x1="11.5" y1="12" x2="11.5" y2="18" />
  </>
));

export const FileText = makeDuotoneSvg("FileText", () => (
  <>
    <rect x="4" y="2.8" width="16" height="18.4" rx="3.2" fill="currentColor" fillOpacity="0.1" />
    <rect x="7.8" y="6.8" width="8.4" height="3.2" rx="1" fill="currentColor" fillOpacity="0.1" stroke="none" />
    <line x1="8" y1="13.5" x2="16" y2="13.5" />
    <line x1="8" y1="17" x2="13" y2="17" />
  </>
));

export const FlaskConical = makeDuotoneSvg("FlaskConical", () => (
  <>
    <path d="M7.2 14.5h9.6l2.6 4.1A2 2 0 0 1 17.7 21.5H6.3a2 2 0 0 1-1.7-2.9l2.6-4.1Z" fill="currentColor" fillOpacity="0.1" stroke="none" />
    <path d="M9.6 3h4.8v5.5l4.9 9.5a2.2 2.2 0 0 1-1.95 3.2H6.65a2.2 2.2 0 0 1-1.95-3.2L9.6 8.5V3Z" />
    <line x1="8" y1="3" x2="16" y2="3" />
    <circle cx="11" cy="17.5" r="1.1" fill="currentColor" stroke="none" />
  </>
));

export const Github = makeDuotoneSvg("Github", () => (
  <>
    <path d="M9.5 19c-4 1.3-4-2-5.5-2.4" />
    <path d="M14.5 21.5v-3.4a3.2 3.2 0 0 0-.9-2.5c2.9-.3 5.9-1.4 5.9-6.2a4.8 4.8 0 0 0-1.3-3.4 4.4 4.4 0 0 0-.1-3.3s-1-.3-3.4 1.3a11.6 11.6 0 0 0-6.2 0C6.1 2.4 5.1 2.7 5.1 2.7a4.4 4.4 0 0 0-.1 3.3 4.8 4.8 0 0 0-1.3 3.4c0 4.8 3 5.9 5.9 6.2a3.2 3.2 0 0 0-.9 2.5v3.4" fill="currentColor" fillOpacity="0.1" />
  </>
));

export const Globe = makeDuotoneSvg("Globe", () => (
  <>
    <circle cx="12" cy="12" r="9.5" fill="currentColor" fillOpacity="0.1" />
    <ellipse cx="12" cy="12" rx="4.2" ry="9.5" />
    <line x1="2.8" y1="12" x2="21.2" y2="12" />
  </>
));

export const GraduationCap = makeDuotoneSvg("GraduationCap", () => (
  <>
    <path d="M12 4.2 2.8 8.8 12 13.4l9.2-4.6L12 4.2Z" fill="currentColor" fillOpacity="0.1" />
    <path d="M6.4 11.4v4.4c0 1.9 2.5 3.4 5.6 3.4s5.6-1.5 5.6-3.4v-4.4" fill="currentColor" fillOpacity="0.1" />
    <line x1="20.4" y1="9.2" x2="20.4" y2="15.8" />
    <circle cx="20.4" cy="16.4" r="1.2" fill="currentColor" stroke="none" />
  </>
));

export const GripVertical = makeDuotoneSvg("GripVertical", () => (
  <>
    <circle cx="9.2" cy="5.5" r="1.2" fill="currentColor" stroke="none" />
    <circle cx="9.2" cy="12" r="1.2" fill="currentColor" stroke="none" />
    <circle cx="9.2" cy="18.5" r="1.2" fill="currentColor" stroke="none" />
    <circle cx="14.8" cy="5.5" r="1.2" fill="currentColor" stroke="none" />
    <circle cx="14.8" cy="12" r="1.2" fill="currentColor" stroke="none" />
    <circle cx="14.8" cy="18.5" r="1.2" fill="currentColor" stroke="none" />
  </>
));

export const Heart = makeDuotoneSvg("Heart", () => (
  <path d="M12 20.2S3.2 14.7 3.2 8.8A4.7 4.7 0 0 1 7.9 4c1.8 0 3.2.9 4.1 2.3C12.9 4.9 14.3 4 16.1 4a4.7 4.7 0 0 1 4.7 4.8c0 5.9-8.8 11.4-8.8 11.4Z" fill="currentColor" fillOpacity="0.1" />
));

export const HelpCircle = makeDuotoneSvg("HelpCircle", () => (
  <>
    <circle cx="12" cy="12" r="9.5" fill="currentColor" fillOpacity="0.1" />
    <path d="M9.5 9.2a2.6 2.6 0 0 1 5 .8c0 1.7-2.5 2.3-2.5 3.8" />
    <circle cx="12" cy="17.2" r="0.8" fill="currentColor" stroke="none" />
  </>
));

export const Home = makeDuotoneSvg("Home", () => (
  <>
    <path d="M4.2 10.6a2.4 2.4 0 0 1 .9-1.9l5.5-4.4a2.2 2.2 0 0 1 2.8 0l5.5 4.4a2.4 2.4 0 0 1 .9 1.9v7.2a2.4 2.4 0 0 1-2.4 2.4H6.6a2.4 2.4 0 0 1-2.4-2.4v-7.2Z" fill="currentColor" fillOpacity="0.12" />
    <path d="M9.5 20.2v-6h5v6" />
  </>
));

/**
 * Dedicated NOTESCSBS Student Hub emblem - sculpted 2x2 bento grid with an
 * angled active top-right tile representing the personalized dashboard & tools.
 */
export const HubIcon = makeDuotoneSvg("HubIcon", () => (
  <>
    <rect x="3.5" y="3.5" width="7" height="7" rx="1.8" fill="currentColor" fillOpacity="0.12" />
    <rect x="3.5" y="13.5" width="7" height="7" rx="1.8" fill="currentColor" fillOpacity="0.12" />
    <rect x="13.5" y="13.5" width="7" height="7" rx="1.8" fill="currentColor" fillOpacity="0.12" />
    <g transform="rotate(12 17 7)">
      <rect x="13.6" y="3.6" width="6.8" height="6.8" rx="1.8" fill="currentColor" fillOpacity="0.22" />
    </g>
  </>
));

export const Info = makeDuotoneSvg("Info", () => (
  <>
    <rect x="3" y="3" width="18" height="18" rx="6" fill="currentColor" fillOpacity="0.1" />
    <line x1="12" y1="11.2" x2="12" y2="16.4" />
    <circle cx="12" cy="7.8" r="1.1" fill="currentColor" stroke="none" />
  </>
));

export const KeyRound = makeDuotoneSvg("KeyRound", () => (
  <>
    <circle cx="15.2" cy="8.8" r="4.8" fill="currentColor" fillOpacity="0.1" />
    <path d="M11.6 12.4 3.5 20.5h3.2v-2.8h2.8v-2.8h2.1" />
    <circle cx="16.4" cy="7.6" r="0.9" fill="currentColor" stroke="none" />
  </>
));

export const Layers = makeDuotoneSvg("Layers", () => (
  <>
    <rect x="3.5" y="4" width="17" height="6.2" rx="2.4" fill="currentColor" fillOpacity="0.1" />
    <rect x="3.5" y="13.8" width="17" height="6.2" rx="2.4" fill="currentColor" fillOpacity="0.1" />
    <line x1="8" y1="7.1" x2="12" y2="7.1" />
    <line x1="8" y1="16.9" x2="16" y2="16.9" />
  </>
));

export const Leaf = makeDuotoneSvg("Leaf", () => (
  <>
    <path d="M19.5 4.5C11 4.5 5 9.8 5 17a5 5 0 0 0 5 5c7.2 0 12.5-6 9.5-17.5Z" fill="currentColor" fillOpacity="0.1" />
    <path d="M4.5 20.5C7 17 10.5 14 14.5 11.5" />
  </>
));

export const Library = makeDuotoneSvg("Library", () => (
  <>
    <rect x="3.5" y="4" width="3.5" height="16.5" rx="1" fill="currentColor" fillOpacity="0.1" />
    <rect x="9.2" y="6" width="3.5" height="14.5" rx="1" fill="currentColor" fillOpacity="0.1" />
    <line x1="15.5" y1="4.5" x2="20" y2="20.5" />
  </>
));

export const Link = makeDuotoneSvg("Link", () => (
  <>
    <path d="M10.2 13.8a4.5 4.5 0 0 0 6.4 0l2.8-2.8a4.5 4.5 0 0 0-6.4-6.4l-1.4 1.4" />
    <path d="M13.8 10.2a4.5 4.5 0 0 0-6.4 0L4.6 13a4.5 4.5 0 0 0 6.4 6.4l1.4-1.4" />
  </>
));

export const Linkedin = makeDuotoneSvg("Linkedin", () => (
  <>
    <rect x="2.5" y="9.2" width="3.8" height="11.3" rx="0.6" fill="currentColor" fillOpacity="0.1" />
    <circle cx="4.4" cy="5.2" r="1.8" fill="currentColor" fillOpacity="0.1" />
    <path d="M10 20.5V9.2h3.6v1.6a4.4 4.4 0 0 1 3.7-1.9c2.7 0 4.2 1.8 4.2 5v6.6h-3.8v-5.9c0-1.5-.6-2.4-1.9-2.4s-2 .9-2 2.4v5.9H10Z" fill="currentColor" fillOpacity="0.1" />
  </>
));

export const Loader2 = makeDuotoneSvg("Loader2", () => (
  <>
    <circle cx="12" cy="12" r="9" strokeOpacity="0.2" />
    <path d="M12 3a9 9 0 0 1 9 9" />
  </>
));

export const Lock = makeDuotoneSvg("Lock", () => (
  <>
    <rect x="4" y="10.5" width="16" height="10" rx="2.2" fill="currentColor" fillOpacity="0.1" />
    <path d="M8 10.5V7a4 4 0 0 1 8 0v3.5" />
    <circle cx="12" cy="15.5" r="1" fill="currentColor" stroke="none" />
  </>
));

export const LogOut = makeDuotoneSvg("LogOut", () => (
  <>
    <path d="M9.5 20.5H5a1.8 1.8 0 0 1-1.8-1.8V5.3A1.8 1.8 0 0 1 5 3.5h4.5" />
    <line x1="9.5" y1="12" x2="20.5" y2="12" />
    <polyline points="16.2 7.8 20.5 12 16.2 16.2" />
  </>
));

export const Mail = makeDuotoneSvg("Mail", () => (
  <>
    <rect x="2.6" y="4.5" width="18.8" height="15" rx="3.4" fill="currentColor" fillOpacity="0.1" />
    <path d="M3.8 6.8 11 12.1a1.7 1.7 0 0 0 2 0l7.2-5.3" />
  </>
));

export const MapPin = makeDuotoneSvg("MapPin", () => (
  <>
    <path d="M12 21.2s6.8-5.4 6.8-11a6.8 6.8 0 1 0-13.6 0c0 5.6 6.8 11 6.8 11Z" fill="currentColor" fillOpacity="0.1" />
    <circle cx="12" cy="10" r="2.4" fill="currentColor" fillOpacity="0.1" />
  </>
));

export const Monitor = makeDuotoneSvg("Monitor", () => (
  <>
    <rect x="2.8" y="3.8" width="18.4" height="13" rx="3" fill="currentColor" fillOpacity="0.1" />
    <line x1="8.5" y1="20.4" x2="15.5" y2="20.4" />
    <line x1="12" y1="16.8" x2="12" y2="20.4" />
  </>
));

export const Moon = makeDuotoneSvg("Moon", () => (
  <>
    <path d="M13.2 3.2A8.8 8.8 0 1 0 20.8 15 6.8 6.8 0 0 1 13.2 3.2Z" fill="currentColor" fillOpacity="0.1" />
    <circle cx="18.4" cy="6.2" r="1.1" fill="currentColor" stroke="none" />
  </>
));

export const MoreHorizontal = makeDuotoneSvg("MoreHorizontal", () => (
  <>
    <circle cx="5.5" cy="12" r="1.4" fill="currentColor" stroke="none" />
    <circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" />
    <circle cx="18.5" cy="12" r="1.4" fill="currentColor" stroke="none" />
  </>
));

export const PanelLeft = makeDuotoneSvg("PanelLeft", () => (
  <>
    <rect x="3" y="3.5" width="6" height="17" rx="1.5" fill="currentColor" fillOpacity="0.1" stroke="none" />
    <rect x="3" y="3.5" width="18" height="17" rx="2.2" />
    <line x1="9" y1="3.5" x2="9" y2="20.5" />
  </>
));

export const PanelLeftClose = makeDuotoneSvg("PanelLeftClose", () => (
  <>
    <rect x="3" y="3.5" width="6" height="17" rx="1.5" fill="currentColor" fillOpacity="0.1" stroke="none" />
    <rect x="3" y="3.5" width="18" height="17" rx="2.2" />
    <line x1="9" y1="3.5" x2="9" y2="20.5" />
    <polyline points="16 9.5 13 12 16 14.5" />
  </>
));

export const PanelLeftOpen = makeDuotoneSvg("PanelLeftOpen", () => (
  <>
    <rect x="3" y="3.5" width="6" height="17" rx="1.5" fill="currentColor" fillOpacity="0.1" stroke="none" />
    <rect x="3" y="3.5" width="18" height="17" rx="2.2" />
    <line x1="9" y1="3.5" x2="9" y2="20.5" />
    <polyline points="13.5 9.5 16.5 12 13.5 14.5" />
  </>
));

export const Pencil = makeDuotoneSvg("Pencil", () => (
  <>
    <path d="M16.8 3.6a1.8 1.8 0 0 1 2.6 0l1 1a1.8 1.8 0 0 1 0 2.6L7.8 19.8 3.2 20.8l1-4.6L16.8 3.6Z" fill="currentColor" fillOpacity="0.1" />
    <line x1="14.5" y1="6" x2="18" y2="9.5" />
  </>
));

export const Pin = makeDuotoneSvg("Pin", () => (
  <>
    <rect x="7" y="3.2" width="10" height="3.2" rx="1.4" fill="currentColor" fillOpacity="0.1" />
    <path d="M8.5 6.4h7l-1 5.2 2.4 2.4H7.1l2.4-2.4-1-5.2Z" fill="currentColor" fillOpacity="0.1" />
    <line x1="12" y1="14" x2="12" y2="21" />
  </>
));

export const Plus = makeDuotoneSvg("Plus", () => (
  <>
    <line x1="12" y1="5" x2="12" y2="19" />
    <line x1="5" y1="12" x2="19" y2="12" />
  </>
));

export const PlusCircle = makeDuotoneSvg("PlusCircle", () => (
  <>
    <circle cx="12" cy="12" r="9.5" fill="currentColor" fillOpacity="0.1" />
    <line x1="12" y1="8" x2="12" y2="16" />
    <line x1="8" y1="12" x2="16" y2="12" />
  </>
));

export const Presentation = makeDuotoneSvg("Presentation", () => (
  <>
    <path d="M4 4h16v10a1.8 1.8 0 0 1-1.8 1.8H5.8A1.8 1.8 0 0 1 4 14V4Z" fill="currentColor" fillOpacity="0.1" />
    <line x1="2.5" y1="4" x2="21.5" y2="4" />
    <line x1="12" y1="15.8" x2="12" y2="20.5" />
    <polyline points="7.5 20.5 12 15.8 16.5 20.5" />
  </>
));

export const RefreshCw = makeDuotoneSvg("RefreshCw", () => (
  <>
    <path d="M20.2 10A8.5 8.5 0 0 0 5 6.8" />
    <polyline points="20.5 4.2 20.5 9.8 15 9.8" />
    <path d="M3.8 14A8.5 8.5 0 0 0 19 17.2" />
    <polyline points="3.5 19.8 3.5 14.2 9 14.2" />
  </>
));

export const Save = makeDuotoneSvg("Save", () => (
  <>
    <path d="M4 4.5A1.5 1.5 0 0 1 5.5 3h10.8L20 6.7V19.5A1.5 1.5 0 0 1 18.5 21h-13A1.5 1.5 0 0 1 4 19.5v-15Z" fill="currentColor" fillOpacity="0.1" />
    <rect x="7.5" y="13.5" width="9" height="7.5" />
    <polyline points="8 3 8 8 15 8 15 3" />
  </>
));

export const Scale = makeDuotoneSvg("Scale", () => (
  <>
    <line x1="12" y1="3.5" x2="12" y2="20.5" />
    <line x1="7" y1="20.5" x2="17" y2="20.5" />
    <path d="M4 7.5h16" />
    <path d="M5 7.5 2.8 13.5a2.4 2.4 0 0 0 4.4 0L5 7.5Z" fill="currentColor" fillOpacity="0.1" />
    <path d="M19 7.5 16.8 13.5a2.4 2.4 0 0 0 4.4 0L19 7.5Z" fill="currentColor" fillOpacity="0.1" />
  </>
));

export const School = makeDuotoneSvg("School", () => (
  <>
    <polygon points="12 3.5 4.5 7.5 4.5 20.5 19.5 20.5 19.5 7.5 12 3.5" fill="currentColor" fillOpacity="0.1" />
    <path d="M2 12.5 4.5 11" />
    <path d="M22 12.5 19.5 11" />
    <path d="M9.8 20.5v-4.2a2.2 2.2 0 0 1 4.4 0v4.2" />
    <circle cx="12" cy="9.5" r="1.6" />
  </>
));

export const Search = makeDuotoneSvg("Search", () => (
  <>
    <circle cx="10.8" cy="10.8" r="6.9" fill="currentColor" fillOpacity="0.1" />
    <line x1="16" y1="16" x2="20.6" y2="20.6" />
  </>
));

export const Section = makeDuotoneSvg("Section", () => (
  <>
    <path d="M15.5 6.2c0-1.9-1.6-3.2-3.5-3.2S8.5 4.3 8.5 6.2c0 2.7 7 2.4 7 5.6 0 1.9-1.6 3.2-3.5 3.2s-3.5-1.3-3.5-3.2" />
    <path d="M8.5 17.8c0 1.9 1.6 3.2 3.5 3.2s3.5-1.3 3.5-3.2c0-2.7-7-2.4-7-5.6 0-1.9 1.6-3.2 3.5-3.2s3.5 1.3 3.5 3.2" />
  </>
));

/**
 * Bespoke NOTESCSBS Settings icon - three sculpted horizontal tuner sliders
 * with solid pill knobs (clean, unmistakable, zero generic cog clone).
 */
export const Settings = makeDuotoneSvg("Settings", () => (
  <>
    <rect x="2.5" y="3" width="19" height="18" rx="4" fill="currentColor" fillOpacity="0.08" stroke="none" />
    <line x1="3.5" y1="6.5" x2="20.5" y2="6.5" />
    <line x1="3.5" y1="12" x2="20.5" y2="12" />
    <line x1="3.5" y1="17.5" x2="20.5" y2="17.5" />
    <rect x="6.5" y="4.5" width="4.5" height="4" rx="2" fill="currentColor" />
    <rect x="13" y="10" width="4.5" height="4" rx="2" fill="currentColor" />
    <rect x="8.2" y="15.5" width="4.5" height="4" rx="2" fill="currentColor" />
  </>
));

export const Share2 = makeDuotoneSvg("Share2", () => (
  <>
    <circle cx="18" cy="5.5" r="2.6" fill="currentColor" fillOpacity="0.1" />
    <circle cx="6" cy="12" r="2.6" fill="currentColor" fillOpacity="0.1" />
    <circle cx="18" cy="18.5" r="2.6" fill="currentColor" fillOpacity="0.1" />
    <line x1="8.3" y1="10.8" x2="15.7" y2="6.8" />
    <line x1="8.3" y1="13.2" x2="15.7" y2="17.2" />
  </>
));

export const Shield = makeDuotoneSvg("Shield", () => (
  <>
    <path d="M12 2.8 4.4 5.8v5.9c0 4.6 3.1 8 7.6 9.5 4.5-1.5 7.6-4.9 7.6-9.5V5.8L12 2.8Z" fill="currentColor" fillOpacity="0.1" />
    <path d="M12 7.2v9.4" strokeOpacity="0.4" />
  </>
));

export const ShieldAlert = makeDuotoneSvg("ShieldAlert", () => (
  <>
    <path d="M12 2.8 4.2 6v6.2c0 4.6 3.2 8 7.8 9.2 4.6-1.2 7.8-4.6 7.8-9.2V6L12 2.8Z" fill="currentColor" fillOpacity="0.1" />
    <line x1="12" y1="8.5" x2="12" y2="12.5" />
    <circle cx="12" cy="15.8" r="0.8" fill="currentColor" stroke="none" />
  </>
));

export const ShieldCheck = makeDuotoneSvg("ShieldCheck", () => (
  <>
    <path d="M12 2.8 4.2 6v6.2c0 4.6 3.2 8 7.8 9.2 4.6-1.2 7.8-4.6 7.8-9.2V6L12 2.8Z" fill="currentColor" fillOpacity="0.1" />
    <polyline points="8.8 12.2 11 14.4 15.6 9.8" />
  </>
));

export const Smartphone = makeDuotoneSvg("Smartphone", () => (
  <>
    <rect x="6" y="2.5" width="12" height="19" rx="2.2" fill="currentColor" fillOpacity="0.1" />
    <line x1="11.5" y1="18" x2="12.5" y2="18" />
  </>
));

export const Sparkles = makeDuotoneSvg("Sparkles", () => (
  <>
    <path
      d="M10.5 2.8c.7 4.1 3 6.4 7.1 7.1-4.1.7-6.4 3-7.1 7.1-.7-4.1-3-6.4-7.1-7.1 4.1-.7 6.4-3 7.1-7.1Z"
      fill="currentColor"
      fillOpacity="0.1"
    />
    <path
      d="M18.6 14.2c.3 1.7 1.2 2.6 2.9 2.9-1.7.3-2.6 1.2-2.9 2.9-.3-1.7-1.2-2.6-2.9-2.9 1.7-.3 2.6-1.2 2.9-2.9Z"
      fill="currentColor"
      fillOpacity="0.1"
    />
    <circle cx="18.2" cy="5.2" r="1.1" fill="currentColor" stroke="none" />
  </>
));

export const Sun = makeDuotoneSvg("Sun", () => (
  <>
    <circle cx="12" cy="12" r="4.6" fill="currentColor" fillOpacity="0.1" />
    <line x1="12" y1="2.4" x2="12" y2="4.4" />
    <line x1="12" y1="19.6" x2="12" y2="21.6" />
    <line x1="2.4" y1="12" x2="4.4" y2="12" />
    <line x1="19.6" y1="12" x2="21.6" y2="12" />
    <line x1="5.2" y1="5.2" x2="6.6" y2="6.6" />
    <line x1="17.4" y1="17.4" x2="18.8" y2="18.8" />
    <line x1="5.2" y1="18.8" x2="6.6" y2="17.4" />
    <line x1="17.4" y1="6.6" x2="18.8" y2="5.2" />
  </>
));

export const Tablet = makeDuotoneSvg("Tablet", () => (
  <>
    <rect x="4.5" y="2.5" width="15" height="19" rx="2.2" fill="currentColor" fillOpacity="0.1" />
    <line x1="11.5" y1="18" x2="12.5" y2="18" />
  </>
));

export const Terminal = makeDuotoneSvg("Terminal", () => (
  <>
    <rect x="2.5" y="3.5" width="19" height="17" rx="2.5" fill="currentColor" fillOpacity="0.1" stroke="none" />
    <polyline points="4.5 7 9.5 12 4.5 17" />
    <line x1="12" y1="17.5" x2="19.5" y2="17.5" />
  </>
));

export const Trash = makeDuotoneSvg("Trash", () => (
  <>
    <line x1="3.5" y1="6" x2="20.5" y2="6" />
    <path d="M5.8 6l1 13.5A1.5 1.5 0 0 0 8.3 21h7.4a1.5 1.5 0 0 0 1.5-1.5L18.2 6" fill="currentColor" fillOpacity="0.1" />
    <path d="M9 6V3.8A1 1 0 0 1 10 2.8h4a1 1 0 0 1 1 1V6" />
  </>
));

export const Trash2 = makeDuotoneSvg("Trash2", () => (
  <>
    <line x1="3.5" y1="6" x2="20.5" y2="6" />
    <path d="M5.8 6l1 13.5A1.5 1.5 0 0 0 8.3 21h7.4a1.5 1.5 0 0 0 1.5-1.5L18.2 6" fill="currentColor" fillOpacity="0.1" />
    <path d="M9 6V3.8A1 1 0 0 1 10 2.8h4a1 1 0 0 1 1 1V6" />
    <line x1="10" y1="10.5" x2="10" y2="17" />
    <line x1="14" y1="10.5" x2="14" y2="17" />
  </>
));

export const TrendingDown = makeDuotoneSvg("TrendingDown", () => (
  <>
    <polyline points="2.5 7 9.2 13.5 13.8 9 21 16.5" />
    <polyline points="15.8 16.5 21 16.5 21 11.3" />
  </>
));

export const TrendingUp = makeDuotoneSvg("TrendingUp", () => (
  <>
    <polyline points="2.5 17 9.2 10.5 13.8 15 21 7.5" />
    <polyline points="15.8 7.5 21 7.5 21 12.7" />
  </>
));

export const Upload = makeDuotoneSvg("Upload", () => (
  <>
    <path d="M4 15.5v3A2.5 2.5 0 0 0 6.5 21h11a2.5 2.5 0 0 0 2.5-2.5v-3" />
    <line x1="12" y1="15.5" x2="12" y2="4" />
    <polyline points="7.5 8.5 12 4 16.5 8.5" />
  </>
));

export const User = makeDuotoneSvg("User", () => (
  <>
    <circle cx="12" cy="7.5" r="3.8" fill="currentColor" fillOpacity="0.1" />
    <path d="M4.5 20.5a7.5 7.5 0 0 1 15 0" fill="currentColor" fillOpacity="0.1" />
  </>
));

export const UserCog = makeDuotoneSvg("UserCog", () => (
  <>
    <circle cx="9.2" cy="7.5" r="3.6" fill="currentColor" fillOpacity="0.1" />
    <path d="M3 20a6.2 6.2 0 0 1 7.5-6" />
    <circle cx="17.2" cy="15.5" r="2.6" fill="currentColor" fillOpacity="0.1" />
    <line x1="17.2" y1="11.2" x2="17.2" y2="12.9" />
    <line x1="17.2" y1="18.1" x2="17.2" y2="19.8" />
    <line x1="12.9" y1="15.5" x2="14.6" y2="15.5" />
    <line x1="19.8" y1="15.5" x2="21.5" y2="15.5" />
  </>
));

export const UserPlus = makeDuotoneSvg("UserPlus", () => (
  <>
    <circle cx="9.2" cy="7.5" r="3.8" fill="currentColor" fillOpacity="0.1" />
    <path d="M3 20.5a6.5 6.5 0 0 1 12.4 0" />
    <line x1="19" y1="8.5" x2="19" y2="14.5" />
    <line x1="16" y1="11.5" x2="22" y2="11.5" />
  </>
));

export const Users = makeDuotoneSvg("Users", () => (
  <>
    <circle cx="9" cy="7.8" r="3.6" fill="currentColor" fillOpacity="0.1" />
    <path d="M2.8 20.4a6.2 6.2 0 0 1 12.4 0" fill="currentColor" fillOpacity="0.1" />
    <circle cx="17.1" cy="8.6" r="2.6" fill="currentColor" fillOpacity="0.1" />
    <path d="M16.5 14.5a4.6 4.6 0 0 1 4.7 5.2" />
  </>
));

export const X = makeDuotoneSvg("X", () => (
  <>
    <line x1="5.5" y1="5.5" x2="18.5" y2="18.5" />
    <line x1="18.5" y1="5.5" x2="5.5" y2="18.5" />
  </>
));

export const Zap = makeDuotoneSvg("Zap", () => (
  <path d="M13.3 2.8 4.8 13.2h6.4L9.7 21.2l9.5-10.4h-6.4l.5-8Z" fill="currentColor" fillOpacity="0.1" />
));

/**
 * Bespoke stacked exam booklet & stamped rubric SVG for Home Quick Access (PYQs).
 */
export const QuickPyqIcon = makeDuotoneSvg("QuickPyqIcon", () => (
  <>
    <path d="M8.5 3.2h8.2A2.3 2.3 0 0 1 19 5.5v11.3" strokeOpacity="0.45" />
    <rect x="4.5" y="5.8" width="11.8" height="15" rx="2.4" fill="currentColor" fillOpacity="0.14" />
    <path d="M7.6 10.2h5.6" />
    <path d="M7.6 13.6h4.2" />
    <circle cx="16.4" cy="17.2" r="4.2" fill="currentColor" fillOpacity="0.22" />
    <polyline points="14.7 17.2 15.9 18.4 18.2 16" />
  </>
));

/**
 * Bespoke offline device-storage & archive arrow SVG for Home Quick Access (Downloads).
 */
export const QuickDownloadsIcon = makeDuotoneSvg("QuickDownloadsIcon", () => (
  <>
    <rect x="3.5" y="13.5" width="17" height="7" rx="2.4" fill="currentColor" fillOpacity="0.16" />
    <path d="M12 3.4v8.8" />
    <polyline points="8.2 8.8 12 12.6 15.8 8.8" />
    <circle cx="16.8" cy="17" r="1.1" fill="currentColor" stroke="none" />
    <line x1="7" y1="17" x2="11.5" y2="17" />
  </>
));

/**
 * Bespoke pinned circular bulletin SVG for Home Quick Access (Notices).
 */
export const QuickNoticeBoardIcon = makeDuotoneSvg("QuickNoticeBoardIcon", () => (
  <>
    <rect x="3.5" y="5.2" width="17" height="15" rx="2.8" fill="currentColor" fillOpacity="0.14" />
    <circle cx="12" cy="4.2" r="1.6" fill="currentColor" />
    <path d="M7.6 11h8.8" />
    <path d="M7.6 14.8h6" />
    <circle cx="16.6" cy="14.8" r="1.3" fill="currentColor" stroke="none" />
  </>
));

/**
 * Bespoke rolled curriculum & unit outline SVG for Home Quick Access (Syllabus).
 */
export const QuickSyllabusIcon = makeDuotoneSvg("QuickSyllabusIcon", () => (
  <>
    <rect x="4.5" y="3.5" width="15" height="17" rx="2.6" fill="currentColor" fillOpacity="0.14" />
    <path d="M8.2 8h7.6" />
    <path d="M8.2 12h7.6" />
    <path d="M8.2 16h4.8" />
    <circle cx="15.8" cy="16" r="1.2" fill="currentColor" stroke="none" />
  </>
));
