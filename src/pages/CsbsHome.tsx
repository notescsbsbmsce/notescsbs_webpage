import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { WebHeader } from "@/components/Header";
import { ArrowRight, Search, BookOpen } from "@/components/icons";
import { fetchPublicNotices, type Semester } from "@/lib/public-rest";
import "./CsbsHome.css";

function BusinessReport() {
  return (
    <g transform="matrix(1 -.48 0 1 368 231)" strokeLinejoin="round">
      <rect x="4" y="-4" width="122" height="98" rx="12" fill="#1452a4" stroke="#7abaff" />
      <rect width="122" height="98" rx="12" fill="#0b2148" stroke="#a5d6ff" strokeWidth="1.7"/>
      <text x="12" y="20" fontFamily="system-ui,sans-serif" fontSize="11" fontWeight="650" letterSpacing="1" fill="#dcf2ff">REVENUE</text>
      <path d="M12 34H110M12 53H110M12 72H110" stroke="#2a4d78" strokeDasharray="3 3"/>
      <path d="M13 67L43 49L74 56L108 33V73H13Z" fill="#4cdcc8" opacity=".14"/>
      <path d="M13 67L43 49L74 56L108 33" fill="none" stroke="#65efd7" strokeWidth="3"/>
      {[67,49,56,33].map((y,i)=><g key={i}>
        <circle cx={[13,43,74,108][i]} cy={y} r="3" fill="#baffee"/>
        <text x={[13,43,74,108][i]} y="88" fill="#b9d9ff" fontFamily="monospace" fontSize="10" textAnchor="middle">Q{i+1}</text>
      </g>)}
    </g>
  );
}

const preloadSemester = () => void import("./Semester").catch(() => {});
const preloadSubjects = () => void import("./CoursesExplorer").catch(() => {});

function Processor({ business }: { business: boolean }) {
  return <svg className="cs-chip" viewBox="0 0 560 470" aria-hidden="true">
    <defs>
      <linearGradient id="cs-metal"><stop stopColor="#1c3669"/><stop offset=".46" stopColor="#427dde"/><stop offset=".5" stopColor="#8abaff"/><stop offset=".54" stopColor="#153c96"/><stop offset="1" stopColor="#0d204d"/></linearGradient>
      <linearGradient id="cs-top" x2=".7" y2="1"><stop stopColor="#639fff"/><stop offset=".4" stopColor="#183f92"/><stop offset="1" stopColor="#071937"/></linearGradient>
      <linearGradient id="cs-bar" x2=".25" y2="1"><stop stopColor="#97edff"/><stop offset=".34" stopColor="#398aff"/><stop offset="1" stopColor="#1041d4"/></linearGradient>
      <linearGradient id="cs-side" x2="0" y2="1"><stop stopColor="#368aff"/><stop offset="1" stopColor="#081d80"/></linearGradient>
      <radialGradient id="cs-light"><stop stopColor="#166aff" stopOpacity=".32"/><stop offset="1" stopColor="#1769ff" stopOpacity="0"/></radialGradient>
      <pattern id="cs-dot" width="18" height="18" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r=".95" fill="#6598ef" opacity=".28"/></pattern>
      <path id="cs-plate" d="M98 237L265 150Q280 142 295 150L462 237Q477 245 462 253L295 340Q280 348 265 340L98 253Q83 245 98 237Z"/>
    </defs>
    <ellipse cx="279" cy="246" rx="275" ry="213" fill="url(#cs-light)"/>
    <rect x="26" y="46" width="504" height="378" fill="url(#cs-dot)"/>
    {[1,-1].map(d => <g key={d} transform={d===1 ? "" : "translate(560 0) scale(-1 1)"} stroke="#4586ee" strokeWidth="1.3" fill="none">
      {[0,1,2,3,4].map(i => <g key={i} transform={"translate("+i*25+" "+i*13+")"}>
        <path opacity=".65" d="M145 283l-76 40v27l-30 16"/><circle cx="39" cy="366" r="3" fill="#78baff"/>
        <path opacity=".48" d="M145 221L49 171v-34"/><circle cx="49" cy="137" r="3"/>
      </g>)}
    </g>)}
    {[60,30,0].map(y => <g key={y} transform={"translate(0 "+y+")"}>
      <path fill="url(#cs-metal)" stroke="#5593ff" d="M91 245v16q0 6 8 10l166 87q15 8 30 0l166-87q8-4 8-10v-16Z"/>
      <use href="#cs-plate" fill="url(#cs-top)" stroke="#87bbff" strokeWidth="2"/>
      <use href="#cs-plate" transform="translate(28 24.5) scale(.9)" fill="none" stroke="#68bfff" opacity=".65"/>
      {Array.from({length:10},(_,i)=><path key={i} d={"M"+(112+i*15)+" "+(264+i*7.8)+"v8"} stroke="#b1eaff" strokeWidth="3"/>)}
    </g>)}
    {[55,103,160].map((h,i)=><g key={i} transform={"translate("+(233+i*57)+" "+(279-i*29)+")"} stroke="#9ddaff" strokeLinejoin="round">
      <path d={"M0 0l-32-17v-"+h+"l32 17Z"} fill="url(#cs-bar)"/>
      <path d={"M0 0l37-19v-"+h+"l-37 19Z"} fill="url(#cs-side)"/>
      <path transform={"translate(0 -"+h+")"} d="M0 0l-32-17 37-19 32 17Z" fill="#bcefff"/>
    </g>)}
    <g transform="matrix(1 .5 0 1 119 102)">
      <rect x="4" y="-5" width="119" height="91" rx="12" fill="#2769d2" stroke="#75cfff"/>
      <rect width="119" height="91" rx="12" fill="#091b40" stroke="#9fcdff" strokeWidth="1.8"/>
      {[13,22,31].map(x=><circle key={x} cx={x} cy="12" r="2.5" fill="#79bbff"/>)}
      <path d="M0 23H119" stroke="#467ddd"/>
      <path d="M42 42L26 55l16 13m35-26 16 13-16 13M66 35L53 75" fill="none" stroke="#ecf8ff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/>
    </g>
    {business && <BusinessReport />}
  </svg>;
}

export default function CsbsHome({semesters=[], loading, failed, children}: {children: React.ReactNode; semesters?: Semester[]; loading: boolean; failed: boolean}) {
  const notices = useQuery({queryKey:["notices"], queryFn:fetchPublicNotices, staleTime:60000});
  return <div className="cs-home">
    <WebHeader />
    <main className="cs-shell">
      <section className="cs-hero">
        <div>
          <p className="cs-label">BMSCE &nbsp; / &nbsp; CSBS STUDENT LIBRARY</p>
          <h1>Computer Science<br/><span>&amp; Business Systems</span></h1>
          <p className="cs-desc">From algorithms to accounting, find your lecture notes, lab manuals and past exam papers by semester.</p>
          <div className="cs-actions">
            <a href="#semesters">Browse semesters <ArrowRight size={19}/></a>
            <Link onPointerEnter={preloadSubjects} onFocus={preloadSubjects} to="/courses"><Search size={18}/> Find a subject</Link>
            <Link to="/connect"><BookOpen size={18}/> Study with AI</Link>
          </div>
        </div>
        <Processor business={new URLSearchParams(window.location.search).get("business") !== "off"}/>
      </section>
      <section className="cs-block" aria-label="Watch Notes CSBS AI demo">
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-[1.15fr_1fr] gap-6 items-center shadow-sm">
          <div className="space-y-3">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-primary">
              New · Study with AI (MCP)
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight leading-tight text-foreground">
              Connect Notes CSBS to ChatGPT, Claude &amp; Gemini
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
              Watch how students pull all question papers, find repeated topics with frequency counts, and get personalized study plans strictly from Notes CSBS.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link to="/connect#demo-video" className="study-open">
                Connect your AI <ArrowRight size={17} />
              </Link>
              <a
                href="/notes-csbs-mcp.mp4"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-border bg-background px-4 min-h-11 text-sm font-semibold hover:border-primary"
              >
                Open video
              </a>
            </div>
          </div>
          <div className="overflow-hidden rounded-xl border border-border bg-black aspect-video shadow-md">
            <video
              src="/notes-csbs-mcp.mp4"
              controls
              playsInline
              preload="metadata"
              className="h-full w-full object-contain"
            >
              Your browser does not support video playback.{" "}
              <a href="/notes-csbs-mcp.mp4">Download the demo video.</a>
            </video>
          </div>
        </div>
      </section>
      <section id="semesters" className="cs-block">
        <div className="cs-title"><h2>Choose your semester</h2><Link to="/courses">All subjects <ArrowRight size={17}/></Link></div>
        {loading ? <p role="status">Loading semesters...</p> : failed ? <button onClick={()=>window.location.reload()}>Could not load semesters. Try again</button> : !semesters.length ? <p>No semesters available yet.</p> :
        <div className="cs-grid">
          {semesters.map(sem=><Link onPointerEnter={preloadSemester} onFocus={preloadSemester} key={sem.id} to={"/semester/"+sem.id}>
            <span className="cs-book" aria-hidden="true">{String(sem.order).padStart(2,"0")}</span>
            <span>{sem.name}<small>Year {Math.ceil(sem.order/2)}</small></span>
            <ArrowRight size={20}/>
          </Link>)}
        </div>}
      </section>
      <section className="cs-block cs-updates">
        <div>
          <div className="cs-title"><h2>Notice board</h2><Link to="/notices">All notices <ArrowRight size={17}/></Link></div>
          {notices.isLoading ? <p role="status">Loading notices...</p> : notices.isError ? <button onClick={()=>notices.refetch()}>Retry notices</button> : notices.data?.length ? notices.data.slice(0,3).map(n=>
            <Link className="cs-bulletin" to={"/notices?notice=" + n.id} key={n.id}>
              <span className="cs-preview" data-kind={n.type.toLowerCase()}><span>
                <small>{n.type} &middot; Posted <time dateTime={n.created_at}>{new Date(n.created_at).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})}</time></small>
                <strong>{n.title}</strong>
                {n.description && <span className="line-clamp-2">{n.description}</span>}
              </span></span><ArrowRight size={20}/>
            </Link>) : <p>No notices yet.</p>}
          <p className="cs-help">Missing a file or found an outdated notice? <a href="mailto:notescsbsbmsce@gmail.com?subject=Resource%20feedback">Send feedback</a></p>
        </div>
        {children}
      </section>
    </main>
  </div>;
}
