import React, { memo } from "react";

export interface IconProps extends React.SVGProps<SVGSVGElement> {
  size?: number | string;
  strokeWidth?: number | string;
}

export type SvgIcon = React.FC<IconProps>;

/**
 * Factory for custom-authored NOTESCSBS geometric SVG icons.
 * Uses memoized inline JSX primitives so Rollup cleanly tree-shakes unused icons per route.
 */
function makeCustomSvg(
  displayName: string,
  render: (props: { strokeWidth: number | string }) => React.ReactNode
): SvgIcon {
  const CustomIcon = memo<IconProps>(
    ({ size = 24, strokeWidth = 2, className = "", children, ...rest }) => (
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
        {render({ strokeWidth })}
        {children}
      </svg>
    )
  );
  CustomIcon.displayName = displayName;
  return CustomIcon;
}

export const Activity = makeCustomSvg("Activity", () => (
  <path d="M2 12h4l2.5-7 4 14 3.5-9 2 2h4" />
));

export const AlertTriangle = makeCustomSvg("AlertTriangle", () => (
  <>
    <path d="M12 3.2 21.2 19.5a1.2 1.2 0 0 1-1.04 1.8H3.84a1.2 1.2 0 0 1-1.04-1.8L12 3.2Z" />
    <line x1="12" y1="9.5" x2="12" y2="14" />
    <circle cx="12" cy="17.2" r="0.6" fill="currentColor" />
  </>
));

export const ArrowLeft = makeCustomSvg("ArrowLeft", () => (
  <>
    <line x1="19" y1="12" x2="5" y2="12" />
    <polyline points="11.5 5.5 5 12 11.5 18.5" />
  </>
));

export const ArrowRight = makeCustomSvg("ArrowRight", () => (
  <>
    <line x1="5" y1="12" x2="19" y2="12" />
    <polyline points="12.5 5.5 19 12 12.5 18.5" />
  </>
));

export const Beaker = makeCustomSvg("Beaker", () => (
  <>
    <line x1="6" y1="3" x2="18" y2="3" />
    <path d="M7.5 3v15.5A2.5 2.5 0 0 0 10 21h4a2.5 2.5 0 0 0 2.5-2.5V3" />
    <line x1="7.5" y1="13.5" x2="16.5" y2="13.5" />
  </>
));

export const Bell = makeCustomSvg("Bell", () => (
  <>
    <path d="M6.5 9.5a5.5 5.5 0 0 1 11 0c0 4.8 2 6.8 2.5 7.5H4c.5-.7 2.5-2.7 2.5-7.5Z" />
    <path d="M9.8 19.5a2.3 2.3 0 0 0 4.4 0" />
  </>
));

export const Book = makeCustomSvg("Book", () => (
  <>
    <path d="M5 4.5A2.5 2.5 0 0 1 7.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H7.5a2.5 2.5 0 0 1 0-5H20" />
    <line x1="5" y1="4.5" x2="5" y2="19.5" />
  </>
));

export const BookMarked = makeCustomSvg("BookMarked", () => (
  <>
    <path d="M5 4.5A2.5 2.5 0 0 1 7.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H7.5a2.5 2.5 0 0 1 0-5H20" />
    <line x1="5" y1="4.5" x2="5" y2="19.5" />
    <polyline points="11 2 11 10 13.5 8 16 10 16 2" />
  </>
));

export const BookOpen = makeCustomSvg("BookOpen", () => (
  <>
    <path d="M12 6.5c-1.8-1.6-4.5-2.5-8.5-2.5a1 1 0 0 0-1 1v12.5a1 1 0 0 0 1 1c3.8 0 6.5.9 8.5 2.5" />
    <path d="M12 6.5c1.8-1.6 4.5-2.5 8.5-2.5a1 1 0 0 1 1 1v12.5a1 1 0 0 1-1 1c-3.8 0-6.5.9-8.5 2.5" />
    <line x1="12" y1="6.5" x2="12" y2="21" />
  </>
));

export const Calendar = makeCustomSvg("Calendar", () => (
  <>
    <rect x="3" y="4.5" width="18" height="16.5" rx="2.5" />
    <line x1="3" y1="10" x2="21" y2="10" />
    <line x1="8" y1="2.5" x2="8" y2="6" />
    <line x1="16" y1="2.5" x2="16" y2="6" />
  </>
));

export const Check = makeCustomSvg("Check", () => (
  <polyline points="4.5 12.5 9.5 17.5 19.5 6.5" />
));

export const CheckCircle2 = makeCustomSvg("CheckCircle2", () => (
  <>
    <circle cx="12" cy="12" r="9.5" />
    <polyline points="8.5 12.2 11 14.7 16 9.3" />
  </>
));

export const ChevronDown = makeCustomSvg("ChevronDown", () => (
  <polyline points="6 9 12 15 18 9" />
));

export const ChevronLeft = makeCustomSvg("ChevronLeft", () => (
  <polyline points="15 6 9 12 15 18" />
));

export const ChevronRight = makeCustomSvg("ChevronRight", () => (
  <polyline points="9 6 15 12 9 18" />
));

export const ChevronUp = makeCustomSvg("ChevronUp", () => (
  <polyline points="6 15 12 9 18 15" />
));

export const Circle = makeCustomSvg("Circle", () => (
  <circle cx="12" cy="12" r="9.5" />
));

export const Clock = makeCustomSvg("Clock", () => (
  <>
    <circle cx="12" cy="12" r="9.5" />
    <polyline points="12 6.8 12 12 15.8 14" />
  </>
));

export const Code = makeCustomSvg("Code", () => (
  <>
    <polyline points="8.5 7 3.5 12 8.5 17" />
    <polyline points="15.5 7 20.5 12 15.5 17" />
  </>
));

export const Compass = makeCustomSvg("Compass", () => (
  <>
    <circle cx="12" cy="12" r="9.5" />
    <polygon points="15.8 8.2 13.8 13.8 8.2 15.8 10.2 10.2 15.8 8.2" />
  </>
));

export const Copy = makeCustomSvg("Copy", () => (
  <>
    <rect x="8.5" y="8.5" width="12.5" height="12.5" rx="2" />
    <path d="M5 15.5H4.5a2 2 0 0 1-2-2V4.5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2V5" />
  </>
));

export const Cpu = makeCustomSvg("Cpu", () => (
  <>
    <rect x="5" y="5" width="14" height="14" rx="2" />
    <rect x="9" y="9" width="6" height="6" rx="1" />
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

export const Crown = makeCustomSvg("Crown", () => (
  <>
    <path d="M3 7.5 6.8 16h10.4L21 7.5l-4.6 3.5L12 4.8 7.6 11 3 7.5Z" />
    <line x1="5.5" y1="20" x2="18.5" y2="20" />
  </>
));

export const Database = makeCustomSvg("Database", () => (
  <>
    <ellipse cx="12" cy="5.5" rx="8" ry="2.8" />
    <path d="M4 5.5v13c0 1.55 3.58 2.8 8 2.8s8-1.25 8-2.8v-13" />
    <path d="M4 12c0 1.55 3.58 2.8 8 2.8s8-1.25 8-2.8" />
  </>
));

export const Dot = makeCustomSvg("Dot", () => (
  <circle cx="12" cy="12" r="1.8" fill="currentColor" />
));

export const Download = makeCustomSvg("Download", () => (
  <>
    <path d="M4 15.5v3A2.5 2.5 0 0 0 6.5 21h11a2.5 2.5 0 0 0 2.5-2.5v-3" />
    <line x1="12" y1="3.5" x2="12" y2="15" />
    <polyline points="7.5 11 12 15.5 16.5 11" />
  </>
));

export const ExternalLink = makeCustomSvg("ExternalLink", () => (
  <>
    <path d="M18 13.5V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5.5" />
    <polyline points="15 3 21 3 21 9" />
    <line x1="10.5" y1="13.5" x2="21" y2="3" />
  </>
));

export const Eye = makeCustomSvg("Eye", () => (
  <>
    <path d="M2.2 12C4.2 7.8 7.8 5.5 12 5.5S19.8 7.8 21.8 12c-2 4.2-5.6 6.5-9.8 6.5S4.2 16.2 2.2 12Z" />
    <circle cx="12" cy="12" r="3" />
  </>
));

export const EyeOff = makeCustomSvg("EyeOff", () => (
  <>
    <path d="M10 6a9.6 9.6 0 0 1 11.8 6 11.4 11.4 0 0 1-2.2 3.2" />
    <path d="M16.8 17.2A10.2 10.2 0 0 1 2.2 12a11.3 11.3 0 0 1 4.6-4.9" />
    <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
    <line x1="3" y1="3" x2="21" y2="21" />
  </>
));

export const File = makeCustomSvg("File", () => (
  <>
    <path d="M5.5 3h8.5L19 8v12a1.5 1.5 0 0 1-1.5 1.5h-12A1.5 1.5 0 0 1 4 20V4.5A1.5 1.5 0 0 1 5.5 3Z" />
    <polyline points="14 3 14 8 19 8" />
  </>
));

export const FileBox = makeCustomSvg("FileBox", () => (
  <>
    <path d="M14.5 21.5H18a1.5 1.5 0 0 0 1.5-1.5V7.5L14.5 2.5h-8A1.5 1.5 0 0 0 5 4v4.5" />
    <polyline points="14.5 2.5 14.5 7.5 19.5 7.5" />
    <polygon points="7.5 11.5 12 14 12 19 7.5 21.5 3 19 3 14 7.5 11.5" />
    <polyline points="3 14 7.5 16.5 12 14" />
    <line x1="7.5" y1="16.5" x2="7.5" y2="21.5" />
  </>
));

export const FileCheck = makeCustomSvg("FileCheck", () => (
  <>
    <path d="M5.5 3h8.5L19 8v12a1.5 1.5 0 0 1-1.5 1.5h-12A1.5 1.5 0 0 1 4 20V4.5A1.5 1.5 0 0 1 5.5 3Z" />
    <polyline points="14 3 14 8 19 8" />
    <polyline points="8.5 14.8 10.8 17 15 12.6" />
  </>
));

export const FileJson = makeCustomSvg("FileJson", () => (
  <>
    <path d="M5.5 3h8.5L19 8v12a1.5 1.5 0 0 1-1.5 1.5h-12A1.5 1.5 0 0 1 4 20V4.5A1.5 1.5 0 0 1 5.5 3Z" />
    <polyline points="14 3 14 8 19 8" />
    <path d="M9.8 11.8c-.6 0-.9.4-.9 1v.8c0 .5-.4.8-.9.9.5.1.9.4.9.9v.8c0 .6.3 1 .9 1" />
    <path d="M13.5 17.2c.6 0 .9-.4.9-1v-.8c0-.5.4-.8.9-.9-.5-.1-.9-.4-.9-.9v-.8c0-.6-.3-1-.9-1" />
  </>
));

export const FilePlus = makeCustomSvg("FilePlus", () => (
  <>
    <path d="M5.5 3h8.5L19 8v12a1.5 1.5 0 0 1-1.5 1.5h-12A1.5 1.5 0 0 1 4 20V4.5A1.5 1.5 0 0 1 5.5 3Z" />
    <polyline points="14 3 14 8 19 8" />
    <line x1="11.5" y1="12" x2="11.5" y2="17.5" />
    <line x1="8.8" y1="14.75" x2="14.2" y2="14.75" />
  </>
));

export const FileSpreadsheet = makeCustomSvg("FileSpreadsheet", () => (
  <>
    <path d="M5.5 3h8.5L19 8v12a1.5 1.5 0 0 1-1.5 1.5h-12A1.5 1.5 0 0 1 4 20V4.5A1.5 1.5 0 0 1 5.5 3Z" />
    <polyline points="14 3 14 8 19 8" />
    <rect x="7.5" y="12" width="8" height="6" rx="0.8" />
    <line x1="7.5" y1="15" x2="15.5" y2="15" />
    <line x1="11.5" y1="12" x2="11.5" y2="18" />
  </>
));

export const FileText = makeCustomSvg("FileText", () => (
  <>
    <path d="M5.5 3h8.5L19 8v12a1.5 1.5 0 0 1-1.5 1.5h-12A1.5 1.5 0 0 1 4 20V4.5A1.5 1.5 0 0 1 5.5 3Z" />
    <polyline points="14 3 14 8 19 8" />
    <line x1="7.5" y1="12.5" x2="15.5" y2="12.5" />
    <line x1="7.5" y1="16.5" x2="13.5" y2="16.5" />
  </>
));

export const FlaskConical = makeCustomSvg("FlaskConical", () => (
  <>
    <line x1="8.5" y1="2.5" x2="15.5" y2="2.5" />
    <path d="M10 2.5v6.2L5 18.8A1.5 1.5 0 0 0 6.35 21h11.3A1.5 1.5 0 0 0 19 18.8L14 8.7V2.5" />
    <line x1="6.8" y1="15.5" x2="17.2" y2="15.5" />
  </>
));

export const Github = makeCustomSvg("Github", () => (
  <>
    <path d="M9.5 19c-4 1.3-4-2-5.5-2.4" />
    <path d="M14.5 21.5v-3.4a3.2 3.2 0 0 0-.9-2.5c2.9-.3 5.9-1.4 5.9-6.2a4.8 4.8 0 0 0-1.3-3.4 4.4 4.4 0 0 0-.1-3.3s-1-.3-3.4 1.3a11.6 11.6 0 0 0-6.2 0C6.1 2.4 5.1 2.7 5.1 2.7a4.4 4.4 0 0 0-.1 3.3 4.8 4.8 0 0 0-1.3 3.4c0 4.8 3 5.9 5.9 6.2a3.2 3.2 0 0 0-.9 2.5v3.4" />
  </>
));

export const Globe = makeCustomSvg("Globe", () => (
  <>
    <circle cx="12" cy="12" r="9.5" />
    <ellipse cx="12" cy="12" rx="4.2" ry="9.5" />
    <line x1="2.8" y1="12" x2="21.2" y2="12" />
  </>
));

export const GraduationCap = makeCustomSvg("GraduationCap", () => (
  <>
    <polygon points="12 4.5 2.5 9.2 12 14 21.5 9.2 12 4.5" />
    <path d="M6.5 11.5v4.8c0 1.6 2.5 3 5.5 3s5.5-1.4 5.5-3v-4.8" />
    <line x1="20.5" y1="9.7" x2="20.5" y2="16.2" />
  </>
));

export const GripVertical = makeCustomSvg("GripVertical", () => (
  <>
    <circle cx="9.2" cy="5.5" r="1" fill="currentColor" />
    <circle cx="9.2" cy="12" r="1" fill="currentColor" />
    <circle cx="9.2" cy="18.5" r="1" fill="currentColor" />
    <circle cx="14.8" cy="5.5" r="1" fill="currentColor" />
    <circle cx="14.8" cy="12" r="1" fill="currentColor" />
    <circle cx="14.8" cy="18.5" r="1" fill="currentColor" />
  </>
));

export const Heart = makeCustomSvg("Heart", () => (
  <path d="M12 20.2S3.2 14.7 3.2 8.8A4.7 4.7 0 0 1 7.9 4c1.8 0 3.2.9 4.1 2.3C12.9 4.9 14.3 4 16.1 4a4.7 4.7 0 0 1 4.7 4.8c0 5.9-8.8 11.4-8.8 11.4Z" />
));

export const HelpCircle = makeCustomSvg("HelpCircle", () => (
  <>
    <circle cx="12" cy="12" r="9.5" />
    <path d="M9.5 9.2a2.6 2.6 0 0 1 5 .8c0 1.7-2.5 2.3-2.5 3.8" />
    <circle cx="12" cy="17.2" r="0.6" fill="currentColor" />
  </>
));

export const Home = makeCustomSvg("Home", () => (
  <>
    <path d="M3.5 10.5 12 3.5l8.5 7v8.8a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5v-8.8Z" />
    <path d="M9.5 20.8v-6.3h5v6.3" />
  </>
));

export const Info = makeCustomSvg("Info", () => (
  <>
    <circle cx="12" cy="12" r="9.5" />
    <line x1="12" y1="11.2" x2="12" y2="16.5" />
    <circle cx="12" cy="8" r="0.6" fill="currentColor" />
  </>
));

export const KeyRound = makeCustomSvg("KeyRound", () => (
  <>
    <circle cx="15.2" cy="8.8" r="4.8" />
    <path d="M11.6 12.4 3.5 20.5h3.2v-2.8h2.8v-2.8h2.1" />
    <circle cx="16.4" cy="7.6" r="0.8" fill="currentColor" />
  </>
));

export const Layers = makeCustomSvg("Layers", () => (
  <>
    <polygon points="12 3 2.5 7.5 12 12 21.5 7.5 12 3" />
    <polyline points="2.5 12 12 16.5 21.5 12" />
    <polyline points="2.5 16.5 12 21 21.5 16.5" />
  </>
));

export const Leaf = makeCustomSvg("Leaf", () => (
  <>
    <path d="M19.5 4.5C11 4.5 5 9.8 5 17a5 5 0 0 0 5 5c7.2 0 12.5-6 9.5-17.5Z" />
    <path d="M4.5 20.5C7 17 10.5 14 14.5 11.5" />
  </>
));

export const Library = makeCustomSvg("Library", () => (
  <>
    <line x1="4.5" y1="4.5" x2="4.5" y2="20" />
    <line x1="9" y1="6.5" x2="9" y2="20" />
    <line x1="13.5" y1="4.5" x2="13.5" y2="20" />
    <line x1="17" y1="6" x2="20" y2="20" />
  </>
));

export const Link = makeCustomSvg("Link", () => (
  <>
    <path d="M10.2 13.8a4.5 4.5 0 0 0 6.4 0l2.8-2.8a4.5 4.5 0 0 0-6.4-6.4l-1.4 1.4" />
    <path d="M13.8 10.2a4.5 4.5 0 0 0-6.4 0L4.6 13a4.5 4.5 0 0 0 6.4 6.4l1.4-1.4" />
  </>
));

export const Linkedin = makeCustomSvg("Linkedin", () => (
  <>
    <rect x="2.5" y="9.2" width="3.8" height="11.3" rx="0.6" />
    <circle cx="4.4" cy="5.2" r="1.8" />
    <path d="M10 20.5V9.2h3.6v1.6a4.4 4.4 0 0 1 3.7-1.9c2.7 0 4.2 1.8 4.2 5v6.6h-3.8v-5.9c0-1.5-.6-2.4-1.9-2.4s-2 .9-2 2.4v5.9H10Z" />
  </>
));

export const Loader2 = makeCustomSvg("Loader2", () => (
  <path d="M12 3a9 9 0 1 1-7.8 4.5" />
));

export const Lock = makeCustomSvg("Lock", () => (
  <>
    <rect x="4" y="10.5" width="16" height="10" rx="2" />
    <path d="M8 10.5V7a4 4 0 0 1 8 0v3.5" />
  </>
));

export const LogOut = makeCustomSvg("LogOut", () => (
  <>
    <path d="M9.5 20.5H5a1.8 1.8 0 0 1-1.8-1.8V5.3A1.8 1.8 0 0 1 5 3.5h4.5" />
    <line x1="9.5" y1="12" x2="20.5" y2="12" />
    <polyline points="16.2 7.8 20.5 12 16.2 16.2" />
  </>
));

export const Mail = makeCustomSvg("Mail", () => (
  <>
    <rect x="2.5" y="4.5" width="19" height="15" rx="2.2" />
    <polyline points="3.5 6 12 13 20.5 6" />
  </>
));

export const MapPin = makeCustomSvg("MapPin", () => (
  <>
    <path d="M12 21.2s6.8-5.4 6.8-11a6.8 6.8 0 1 0-13.6 0c0 5.6 6.8 11 6.8 11Z" />
    <circle cx="12" cy="10" r="2.4" />
  </>
));

export const Monitor = makeCustomSvg("Monitor", () => (
  <>
    <rect x="2.5" y="3.5" width="19" height="13.5" rx="2" />
    <line x1="8" y1="20.5" x2="16" y2="20.5" />
    <line x1="12" y1="17" x2="12" y2="20.5" />
  </>
));

export const Moon = makeCustomSvg("Moon", () => (
  <path d="M13 3.2A8.8 8.8 0 1 0 20.8 15 6.8 6.8 0 0 1 13 3.2Z" />
));

export const MoreHorizontal = makeCustomSvg("MoreHorizontal", () => (
  <>
    <circle cx="5.5" cy="12" r="1.2" fill="currentColor" />
    <circle cx="12" cy="12" r="1.2" fill="currentColor" />
    <circle cx="18.5" cy="12" r="1.2" fill="currentColor" />
  </>
));

export const PanelLeft = makeCustomSvg("PanelLeft", () => (
  <>
    <rect x="3" y="3.5" width="18" height="17" rx="2.2" />
    <line x1="9" y1="3.5" x2="9" y2="20.5" />
  </>
));

export const PanelLeftClose = makeCustomSvg("PanelLeftClose", () => (
  <>
    <rect x="3" y="3.5" width="18" height="17" rx="2.2" />
    <line x1="9" y1="3.5" x2="9" y2="20.5" />
    <polyline points="16 9.5 13 12 16 14.5" />
  </>
));

export const PanelLeftOpen = makeCustomSvg("PanelLeftOpen", () => (
  <>
    <rect x="3" y="3.5" width="18" height="17" rx="2.2" />
    <line x1="9" y1="3.5" x2="9" y2="20.5" />
    <polyline points="13.5 9.5 16.5 12 13.5 14.5" />
  </>
));

export const Pencil = makeCustomSvg("Pencil", () => (
  <>
    <path d="M16.8 3.6a1.8 1.8 0 0 1 2.6 0l1 1a1.8 1.8 0 0 1 0 2.6L7.8 19.8 3.2 20.8l1-4.6L16.8 3.6Z" />
    <line x1="14.5" y1="6" x2="18" y2="9.5" />
  </>
));

export const Pin = makeCustomSvg("Pin", () => (
  <>
    <path d="M7.5 4h9l-1.3 5.2 2.8 3.3H6l2.8-3.3L7.5 4Z" />
    <line x1="12" y1="12.5" x2="12" y2="21" />
  </>
));

export const Plus = makeCustomSvg("Plus", () => (
  <>
    <line x1="12" y1="5" x2="12" y2="19" />
    <line x1="5" y1="12" x2="19" y2="12" />
  </>
));

export const PlusCircle = makeCustomSvg("PlusCircle", () => (
  <>
    <circle cx="12" cy="12" r="9.5" />
    <line x1="12" y1="8" x2="12" y2="16" />
    <line x1="8" y1="12" x2="16" y2="12" />
  </>
));

export const Presentation = makeCustomSvg("Presentation", () => (
  <>
    <line x1="2.5" y1="4" x2="21.5" y2="4" />
    <path d="M4 4v10a1.8 1.8 0 0 0 1.8 1.8h12.4A1.8 1.8 0 0 0 20 14V4" />
    <line x1="12" y1="15.8" x2="12" y2="20.5" />
    <polyline points="7.5 20.5 12 15.8 16.5 20.5" />
  </>
));

export const RefreshCw = makeCustomSvg("RefreshCw", () => (
  <>
    <path d="M20.2 10A8.5 8.5 0 0 0 5 6.8" />
    <polyline points="20.5 4.2 20.5 9.8 15 9.8" />
    <path d="M3.8 14A8.5 8.5 0 0 0 19 17.2" />
    <polyline points="3.5 19.8 3.5 14.2 9 14.2" />
  </>
));

export const Save = makeCustomSvg("Save", () => (
  <>
    <path d="M4 4.5A1.5 1.5 0 0 1 5.5 3h10.8L20 6.7V19.5A1.5 1.5 0 0 1 18.5 21h-13A1.5 1.5 0 0 1 4 19.5v-15Z" />
    <rect x="7.5" y="13.5" width="9" height="7.5" />
    <polyline points="8 3 8 8 15 8 15 3" />
  </>
));

export const Scale = makeCustomSvg("Scale", () => (
  <>
    <line x1="12" y1="3.5" x2="12" y2="20.5" />
    <line x1="7" y1="20.5" x2="17" y2="20.5" />
    <path d="M4 7.5h16" />
    <path d="M5 7.5 2.8 13.5a2.4 2.4 0 0 0 4.4 0L5 7.5Z" />
    <path d="M19 7.5 16.8 13.5a2.4 2.4 0 0 0 4.4 0L19 7.5Z" />
  </>
));

export const School = makeCustomSvg("School", () => (
  <>
    <polygon points="12 3.5 4.5 7.5 4.5 20.5 19.5 20.5 19.5 7.5 12 3.5" />
    <path d="M2 12.5 4.5 11" />
    <path d="M22 12.5 19.5 11" />
    <path d="M9.8 20.5v-4.2a2.2 2.2 0 0 1 4.4 0v4.2" />
    <circle cx="12" cy="9.5" r="1.6" />
  </>
));

export const Search = makeCustomSvg("Search", () => (
  <>
    <circle cx="10.8" cy="10.8" r="7.2" />
    <line x1="16.2" y1="16.2" x2="20.8" y2="20.8" />
  </>
));

export const Section = makeCustomSvg("Section", () => (
  <>
    <path d="M15.5 6.2c0-1.9-1.6-3.2-3.5-3.2S8.5 4.3 8.5 6.2c0 2.7 7 2.4 7 5.6 0 1.9-1.6 3.2-3.5 3.2s-3.5-1.3-3.5-3.2" />
    <path d="M8.5 17.8c0 1.9 1.6 3.2 3.5 3.2s3.5-1.3 3.5-3.2c0-2.7-7-2.4-7-5.6 0-1.9 1.6-3.2 3.5-3.2s3.5 1.3 3.5 3.2" />
  </>
));

export const Shield = makeCustomSvg("Shield", () => (
  <path d="M12 2.8 4.2 6v6.2c0 4.6 3.2 8 7.8 9.2 4.6-1.2 7.8-4.6 7.8-9.2V6L12 2.8Z" />
));

export const ShieldAlert = makeCustomSvg("ShieldAlert", () => (
  <>
    <path d="M12 2.8 4.2 6v6.2c0 4.6 3.2 8 7.8 9.2 4.6-1.2 7.8-4.6 7.8-9.2V6L12 2.8Z" />
    <line x1="12" y1="8.5" x2="12" y2="12.5" />
    <circle cx="12" cy="15.8" r="0.6" fill="currentColor" />
  </>
));

export const ShieldCheck = makeCustomSvg("ShieldCheck", () => (
  <>
    <path d="M12 2.8 4.2 6v6.2c0 4.6 3.2 8 7.8 9.2 4.6-1.2 7.8-4.6 7.8-9.2V6L12 2.8Z" />
    <polyline points="8.8 12.2 11 14.4 15.6 9.8" />
  </>
));

export const Smartphone = makeCustomSvg("Smartphone", () => (
  <>
    <rect x="6" y="2.5" width="12" height="19" rx="2.2" />
    <line x1="11.5" y1="18" x2="12.5" y2="18" />
  </>
));

export const Sparkles = makeCustomSvg("Sparkles", () => (
  <>
    <path d="M12 3.2 13.7 8.3 18.8 10 13.7 11.7 12 16.8 10.3 11.7 5.2 10 10.3 8.3 12 3.2Z" />
    <line x1="19" y1="16" x2="19" y2="20" />
    <line x1="17" y1="18" x2="21" y2="18" />
    <line x1="5" y1="16.5" x2="5" y2="19.5" />
    <line x1="3.5" y1="18" x2="6.5" y2="18" />
  </>
));

export const Sun = makeCustomSvg("Sun", () => (
  <>
    <circle cx="12" cy="12" r="4.2" />
    <line x1="12" y1="2.2" x2="12" y2="4.4" />
    <line x1="12" y1="19.6" x2="12" y2="21.8" />
    <line x1="2.2" y1="12" x2="4.4" y2="12" />
    <line x1="19.6" y1="12" x2="21.8" y2="12" />
    <line x1="5.1" y1="5.1" x2="6.7" y2="6.7" />
    <line x1="17.3" y1="17.3" x2="18.9" y2="18.9" />
    <line x1="5.1" y1="18.9" x2="6.7" y2="17.3" />
    <line x1="17.3" y1="6.7" x2="18.9" y2="5.1" />
  </>
));

export const Tablet = makeCustomSvg("Tablet", () => (
  <>
    <rect x="4.5" y="2.5" width="15" height="19" rx="2.2" />
    <line x1="11.5" y1="18" x2="12.5" y2="18" />
  </>
));

export const Terminal = makeCustomSvg("Terminal", () => (
  <>
    <polyline points="4.5 6.5 10.5 12 4.5 17.5" />
    <line x1="12" y1="18" x2="19.5" y2="18" />
  </>
));

export const Trash = makeCustomSvg("Trash", () => (
  <>
    <line x1="3.5" y1="6" x2="20.5" y2="6" />
    <path d="M5.8 6l1 13.5A1.5 1.5 0 0 0 8.3 21h7.4a1.5 1.5 0 0 0 1.5-1.5L18.2 6" />
    <path d="M9 6V3.8A1 1 0 0 1 10 2.8h4a1 1 0 0 1 1 1V6" />
  </>
));

export const Trash2 = makeCustomSvg("Trash2", () => (
  <>
    <line x1="3.5" y1="6" x2="20.5" y2="6" />
    <path d="M5.8 6l1 13.5A1.5 1.5 0 0 0 8.3 21h7.4a1.5 1.5 0 0 0 1.5-1.5L18.2 6" />
    <path d="M9 6V3.8A1 1 0 0 1 10 2.8h4a1 1 0 0 1 1 1V6" />
    <line x1="10" y1="10.5" x2="10" y2="17" />
    <line x1="14" y1="10.5" x2="14" y2="17" />
  </>
));

export const TrendingDown = makeCustomSvg("TrendingDown", () => (
  <>
    <polyline points="2.5 7 9.2 13.5 13.8 9 21 16.5" />
    <polyline points="15.8 16.5 21 16.5 21 11.3" />
  </>
));

export const TrendingUp = makeCustomSvg("TrendingUp", () => (
  <>
    <polyline points="2.5 17 9.2 10.5 13.8 15 21 7.5" />
    <polyline points="15.8 7.5 21 7.5 21 12.7" />
  </>
));

export const Upload = makeCustomSvg("Upload", () => (
  <>
    <path d="M4 15.5v3A2.5 2.5 0 0 0 6.5 21h11a2.5 2.5 0 0 0 2.5-2.5v-3" />
    <line x1="12" y1="15.5" x2="12" y2="4" />
    <polyline points="7.5 8.5 12 4 16.5 8.5" />
  </>
));

export const User = makeCustomSvg("User", () => (
  <>
    <circle cx="12" cy="7.5" r="3.8" />
    <path d="M4.5 20.5a7.5 7.5 0 0 1 15 0" />
  </>
));

export const UserCog = makeCustomSvg("UserCog", () => (
  <>
    <circle cx="9.2" cy="7.5" r="3.6" />
    <path d="M3 20a6.2 6.2 0 0 1 7.5-6" />
    <circle cx="17.2" cy="15.5" r="2.6" />
    <line x1="17.2" y1="11.2" x2="17.2" y2="12.9" />
    <line x1="17.2" y1="18.1" x2="17.2" y2="19.8" />
    <line x1="12.9" y1="15.5" x2="14.6" y2="15.5" />
    <line x1="19.8" y1="15.5" x2="21.5" y2="15.5" />
  </>
));

export const UserPlus = makeCustomSvg("UserPlus", () => (
  <>
    <circle cx="9.2" cy="7.5" r="3.8" />
    <path d="M3 20.5a6.5 6.5 0 0 1 12.4 0" />
    <line x1="19" y1="8.5" x2="19" y2="14.5" />
    <line x1="16" y1="11.5" x2="22" y2="11.5" />
  </>
));

export const Users = makeCustomSvg("Users", () => (
  <>
    <circle cx="9" cy="7.5" r="3.6" />
    <path d="M2.5 20.5a6.5 6.5 0 0 1 13 0" />
    <path d="M15.8 4.2a3.5 3.5 0 0 1 0 6.6" />
    <path d="M21.5 20.5a5.8 5.8 0 0 0-3.5-5.3" />
  </>
));

export const X = makeCustomSvg("X", () => (
  <>
    <line x1="5.5" y1="5.5" x2="18.5" y2="18.5" />
    <line x1="18.5" y1="5.5" x2="5.5" y2="18.5" />
  </>
));

export const Zap = makeCustomSvg("Zap", () => (
  <polygon points="13 2.5 4.2 13.5 11.2 13.5 9.8 21.5 19.8 10 12.5 10 13 2.5" />
));
