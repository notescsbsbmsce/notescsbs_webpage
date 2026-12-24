import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { BrandLogo } from "@/components/BrandLogo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { LogOut, PanelLeftClose, PanelLeftOpen, ExternalLink } from "@/components/icons";
import "./AdminPanel.css";

const sections = {
  subjects: ["Subjects", "Organize subjects by semester and choose theory, lab or integrated teaching.", "M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"],
  syllabus: ["Syllabus", "Manage master semester scheme booklets and course-wise syllabus files separately.", "M5 3h11a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm3 5h7M8 12h7M8 16h5"],
  upload: ["Upload resource", "Choose a subject and share notes, textbooks or exam papers with students.", "M12 16V3m-5 5 5-5 5 5M4 14v6h16v-6"],
  library: ["Resource library", "Find a resource by semester and subject to review, edit or remove it.", "M4 4h4v16H4zM12 4v16m3-15 4-1 3 15-4 1z"],
  notices: ["Notice board", "Publish timetables, syllabi and announcements on the student notice board.", "M4 9h5l11-5v16L9 15H4zM9 9v6m-3 0 2 6h3l-2-6"],
  notifications: ["Send alerts", "Send a short update to students on the website and app.", "M5 11a7 7 0 1 1 14 0v3l2 3H3l2-3zM10 20q2 3 4 0M12 2v2"],
  community: ["Subscribers", "Manage email subscriptions, export the list and review student feedback.", "M3 5h18v14H3zM3 6l9 7 9-7"],
  teachers: ["Teachers & admins", "Create accounts, assign subjects and manage access for teaching staff.", "M13 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 20a7 6 0 0 1 14 0M17 5q5 3 0 6m1 4q4 1 4 5"],
  security: ["Account security", "Update passwords, set up two-factor authentication and recover account access.", "M12 2 3 6v5q0 7 9 11 9-4 9-11V6zM8 12l3 3 5-6"],
} as const;
export type PanelView = keyof typeof sections;
export type TeacherView = "subjects" | "syllabus" | "upload" | "library" | "notifications";

const groups: [string, PanelView[]][] = [
  ["Academics", ["subjects", "syllabus", "upload", "library"]],
  ["Communication", ["notices", "notifications", "community"]],
  ["Administration", ["teachers", "security"]],
];
const teacherGroups: typeof groups = [
  ["Academics", ["upload", "syllabus", "library", "subjects"]],
  ["Communication", ["notifications"]],
];

function PanelArt({ view }: { view: PanelView }) {
  return <svg className="ap-art" viewBox="0 0 250 140" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="ap-blue" x1="0" y1="0" x2=".8" y2="1">
        <stop stopColor="#75caff"/><stop offset=".55" stopColor="#3279f4"/><stop offset="1" stopColor="#1744b8"/>
      </linearGradient>
      <pattern id="ap-grid" width="12" height="12" patternUnits="userSpaceOnUse">
        <circle cx="3" cy="3" r="1" fill="currentColor" opacity=".32"/>
      </pattern>
    </defs>
    <rect width="250" height="140" fill="url(#ap-grid)"/>
    <g stroke="currentColor" strokeWidth="1.3">
      <path d="M18 92h31l23-23h36m62 0h25l18-18h21M28 42h27l16 16m87 38h38l13 13h16"/>
      <circle cx="15" cy="92" r="3"/><circle cx="25" cy="42" r="3"/><circle cx="237" cy="51" r="3"/><circle cx="228" cy="109" r="3"/>
    </g>
    {[20,10,0].map((y,i)=><g key={y} transform={`translate(0 ${y})`} stroke="#8bc4ff">
      <path d="M54 72v6q0 4 5 6l59 29q7 4 14 0l59-29q5-2 5-6v-6" fill="#13388e"/>
      <path d="M59 67l59-29q7-4 14 0l59 29q10 5 0 10l-59 29q-7 4-14 0L59 77q-10-5 0-10Z" fill={i===2?"url(#ap-blue)":"#245adb"}/>
    </g>)}
    <g transform="translate(92 6) skewY(12)">
      <rect width="66" height="68" rx="10" fill="#17387f" stroke="#96d6ff"/>
      <rect x="-4" y="3" width="66" height="68" rx="10" fill="#eaf5ff" stroke="#fff"/>
      <path d={sections[view][2]} transform="translate(9 16) scale(1.65)" stroke="#1557ca" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
    </g>
  </svg>;
}

type Props = {
  email?: string;
  signOut: () => void;
  children: ReactNode;
} & (
  | { superPanel: true; canSwitch: boolean; view: PanelView; change: (view: PanelView) => void }
  | { superPanel: false; canSwitch: boolean; view: TeacherView; change: (view: TeacherView) => void }
);

export function AdminPanel(props: Props) {
  const { view, email, superPanel, canSwitch, signOut } = props;
  const [compact, setCompact] = useState(() => {
    try { return localStorage.getItem("notescsbs_sidebar_compact") === "true"; }
    catch { return false; }
  });
  const toggle = () => {
    setCompact(!compact);
    try { localStorage.setItem("notescsbs_sidebar_compact", String(!compact)); }
    catch { /* Storage is optional. */ }
  };
  const menu = superPanel ? groups : teacherGroups;
  const select = (key: PanelView) => {
    if (props.superPanel) props.change(key);
    else if (key === "subjects" || key === "syllabus" || key === "library" || key === "upload" || key === "notifications") props.change(key);
    window.scrollTo(0, 0);
  };
  const personal = !canSwitch && view === "subjects";
  const name = (key: PanelView) => !canSwitch && key === "subjects" ? "My subjects" : sections[key][0];
  const role = superPanel ? "Super admin" : canSwitch ? "Teacher preview" : "Teacher";
  return <div className="ap" data-compact={compact}>
    <header className="ap-top">
      <Link to="/" className="ap-brand"><BrandLogo className="h-8 w-8"/>Notes<span>CSBS</span></Link>
      <Link to="/" className="ap-site">View website <ExternalLink size={15}/></Link>
      <ThemeToggle/>
      <button className="ap-exit" onClick={signOut} aria-label="Sign out" title="Sign out"><LogOut size={18}/><span>Sign out</span></button>
    </header>
    <div className="ap-frame">
      <aside className="ap-side">
        <div className="ap-account" title={email}>
          <div><strong>{role}</strong><small>{email}</small></div>
          <button onClick={toggle} aria-expanded={!compact} aria-label={compact ? "Expand menu" : "Collapse menu"}>
            {compact ? <PanelLeftOpen size={18}/> : <PanelLeftClose size={18}/>}
          </button>
        </div>
        <nav aria-label="Workspace">
          {menu.map(([group,keys])=><div className="ap-group" key={group}>
            <small>{group}</small>
            {keys.map(key=><button key={key} aria-label={name(key)} title={name(key)} aria-current={key===view?"page":undefined} onClick={()=>select(key)}>
              <svg viewBox="0 0 24 24" fill="none" width="20" height="20" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={sections[key][2]}/></svg>
              <span>{name(key)}</span>
            </button>)}
          </div>)}
        </nav>
        <select aria-label="Workspace section" value={view} onChange={e=>select(e.target.value as PanelView)}>
          {menu.map(([group,keys])=><optgroup key={group} label={group}>{keys.map(key=><option key={key} value={key}>{name(key)}</option>)}</optgroup>)}
        </select>
        {canSwitch && <Link className="ap-switch" to={superPanel?"/admin":"/super-admin"} title={superPanel?"Teacher view":"Super admin"} aria-label={superPanel?"Teacher view":"Super admin"}>
          <PanelLeftOpen size={18}/><span>{superPanel?"Teacher view":"Super admin"}</span>
        </Link>}
      </aside>
      <main className="ap-main">
        <div className="ap-intro" key={view}>
          <div><small>{role} / CSBS</small><h1>{name(view)}</h1>
            <p>{personal ? "Review your assigned subjects and choose theory, lab or integrated teaching." : sections[view][1]}</p>
          </div>
          <PanelArt view={view}/>
        </div>
        {props.children}
      </main>
    </div>
  </div>;
}
