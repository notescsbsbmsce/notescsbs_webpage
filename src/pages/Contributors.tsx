import { isAppCompanionMode } from "@/lib/app-mode";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Linkedin, Users, ChevronLeft, ArrowLeft, Github, Globe, Mail } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { SEOHead, buildBreadcrumbJsonLd } from "@/components/SEOHead";

interface Contributor {
  name: string;
  role: string;
  linkedIn: string;
  github?: string;
  portfolio?: string;
  batch: string;
  bio: string;
}

const makers: Contributor[] = [
  {
    name: "Tushar Jain",
    role: "Maker & Lead Architect",
    linkedIn: "https://www.linkedin.com/in/tushar-jain-781149322/",
    github: "https://github.com/Tusharjain-19",
    portfolio: "https://tusharjain.in",
    batch: "2028",
    bio: ""
  }
];

const contributorsList: Contributor[] = [
  {
    name: "Ayush Kumar",
    role: "Contributor",
    linkedIn: "https://www.linkedin.com/in/ayush-kumar-b903b7285/",
    batch: "2028",
    bio: "Special thanks for contributing to NOTESCSBS and supporting the academic repository."
  },
  {
    name: "Niranjan K",
    role: "Notes Contributor",
    linkedIn: "https://www.linkedin.com/in/niranjan-k-140ba9322/",
    batch: "2028",
    bio: "Special thanks for providing comprehensive lecture notes and academic resources."
  },
  {
    name: "Adithya D",
    role: "Notes Contributor",
    linkedIn: "https://www.linkedin.com/in/adithya-d-123230360/",
    batch: "2028",
    bio: "Special thanks for providing comprehensive lecture notes and academic resources."
  }
];

const ContributorCard = ({ contributor, index }: { contributor: Contributor; index: number }) => (
  <div 
    className={`group relative p-6 sm:p-12 md:p-16 rounded-[32px] md:rounded-[60px] bg-card border border-border hover:border-primary/30 transition-all duration-700 hover:shadow-2xl overflow-hidden animate-in fade-in slide-in-from-bottom-10 delay-${index * 200}`}
  >
    <div className="absolute top-0 right-0 w-96 h-96 bg-primary/5 rounded-full blur-[100px] -mr-48 -mt-48 group-hover:bg-primary/10 transition-colors duration-700"></div>
    
    <div className="flex-1 relative z-10 text-center md:text-left">
      <div className="flex flex-col md:flex-row md:items-center gap-4 mb-4">
        <h3 className="text-2xl sm:text-3xl md:text-4xl font-black text-foreground tracking-tighter uppercase font-serif italic leading-none group-hover:text-primary transition-colors duration-500">
          {contributor.name}
        </h3>
        <span className="hidden md:block w-2 h-2 rounded-full bg-primary/30"></span>
        <span className="px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-[10px] font-black uppercase tracking-widest text-primary shadow-sm inline-block w-fit mx-auto md:mx-0">
          Batch of {contributor.batch}
        </span>
      </div>
      
      {contributor.bio && (
        <p className="text-[15px] text-muted-foreground font-medium leading-relaxed mb-8 max-w-xl opacity-70 group-hover:opacity-100 transition-opacity duration-500">
          {contributor.bio}
        </p>
      )}
      {!contributor.bio && <div className="mb-4"></div>}

      <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 sm:gap-4">
        <a
          href={contributor.linkedIn}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2 px-6 py-2.5 rounded-2xl bg-primary/10 text-primary text-[11px] font-black uppercase tracking-widest hover:bg-primary hover:text-white transition-all shadow-sm active:scale-95 group/link"
        >
          <Linkedin className="h-4 w-4 group-hover/link:rotate-12 transition-transform" />
          LinkedIn
        </a>
        {contributor.portfolio && (
          <a
            href={contributor.portfolio}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 px-6 py-2.5 rounded-2xl bg-card border border-border text-foreground text-[11px] font-black uppercase tracking-widest hover:border-primary/40 hover:text-primary transition-all shadow-sm active:scale-95"
          >
            <Globe className="h-4 w-4" />
            Portfolio
          </a>
        )}
        {contributor.github && (
          <a 
            href={contributor.github}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Button variant="ghost" size="icon" className="rounded-full w-11 h-11 border border-border hover:bg-muted/50 transition-all opacity-60 hover:opacity-100" title="GitHub">
                <Github className="h-4 w-4" />
            </Button>
          </a>
        )}
      </div>
    </div>
  </div>
);

export default function Contributors() {
  const navigate = useNavigate();
  const appMode = isAppCompanionMode();

  if (appMode) {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col font-sans">
        <SEOHead
          title="Contributors · NOTESCSBS"
          description="Meet Tushar Jain and student contributors behind NOTESCSBS at BMSCE."
          canonicalPath="/contributors"
        />
        <header className="sticky top-0 z-40 border-b border-border bg-background pt-[env(safe-area-inset-top,0px)]">
          <div className="mx-auto flex h-14 max-w-2xl items-center justify-between px-4">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="inline-flex items-center gap-2 min-h-[40px] rounded-md border border-border bg-card px-3 text-xs font-semibold text-foreground hover:border-primary/40 transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back</span>
            </button>
            <span className="text-xs font-semibold text-muted-foreground">Contributors</span>
          </div>
        </header>

        <main className="flex-1 mx-auto w-full max-w-2xl px-5 pt-5 pb-16 space-y-6">
          <div className="space-y-1">
            <h1 className="text-[28px] font-bold tracking-tight leading-tight">
              Student Contributors
            </h1>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Engineered by Tushar Jain with lecture notes and papers contributed by BMSCE CSBS students.
            </p>
          </div>

          <section className="space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-[0.12em] text-muted-foreground">
              Maker
            </h2>
            {makers.map((m) => (
              <div key={m.name} className="rounded-md border border-border bg-card p-4 space-y-3">
                <div>
                  <p className="text-base font-bold text-foreground">{m.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {m.role} · Batch of {m.batch}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <a
                    href={m.linkedIn}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-2 text-xs font-medium text-foreground hover:border-primary/40 min-h-[40px]"
                  >
                    <Linkedin className="h-3.5 w-3.5" />
                    <span>LinkedIn</span>
                  </a>
                  {m.portfolio && (
                    <a
                      href={m.portfolio}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-2 text-xs font-medium text-foreground hover:border-primary/40 min-h-[40px]"
                    >
                      <Globe className="h-3.5 w-3.5" />
                      <span>Portfolio</span>
                    </a>
                  )}
                  {m.github && (
                    <a
                      href={m.github}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-2 text-xs font-medium text-foreground hover:border-primary/40 min-h-[40px]"
                    >
                      <Github className="h-3.5 w-3.5" />
                      <span>GitHub</span>
                    </a>
                  )}
                </div>
              </div>
            ))}
          </section>

          <section className="space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-[0.12em] text-muted-foreground">
              Contributors
            </h2>
            <div className="rounded-md border border-border bg-card divide-y divide-border overflow-hidden">
              {contributorsList.map((c) => (
                <div key={c.name} className="p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-foreground">{c.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {c.role} · Batch of {c.batch}
                    </p>
                  </div>
                  <a
                    href={c.linkedIn}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-md border border-border bg-secondary/70 px-3 min-h-[36px] text-xs font-semibold text-foreground hover:border-primary/40 shrink-0 transition-colors"
                  >
                    <Linkedin className="h-3.5 w-3.5 text-primary" />
                    <span>LinkedIn</span>
                  </a>
                </div>
              ))}
            </div>
          </section>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col font-sans selection:bg-primary/20 selection:text-primary transition-colors duration-300">
      <SEOHead
        title="Contributors - Maker & Contributors of NOTESCSBS | BMSCE CSBS"
        description="Meet Tushar Jain, the maker of NOTESCSBS, and the contributors supporting the CSBS academic repository at BMS College of Engineering, Bengaluru."
        canonicalPath="/contributors"
        jsonLd={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Contributors", path: "/contributors" }
        ])}
      />
      <Header />
      
      <main className="flex-1 container mx-auto px-4 sm:px-6 py-8 sm:py-12 max-w-6xl animate-fade-in">
        {/* Navigation Breadcrumb & Back Button */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 sm:gap-6 mb-8 sm:mb-12">
          <Button 
            variant="outline" 
            size="sm" 
            className="rounded-xl h-10 px-4 group bg-muted/20 border-border hover:bg-primary/10 transition-all font-bold gap-2"
            onClick={() => navigate(-1)}
          >
            <ChevronLeft className="h-4 w-4 group-hover:-translate-x-1 transition-transform" />
            Return
          </Button>

          <nav className="flex items-center gap-2 text-[10px] font-bold tracking-[0.2em] uppercase text-muted-foreground">
            <span>Institutional</span>
            <span className="opacity-30">|</span>
            <span>Governance</span>
            <span className="opacity-30">|</span>
            <span className="text-foreground font-black">Maker &amp; Contributors</span>
          </nav>
        </div>

        {/* Hero Section */}
        <header className="relative p-6 sm:p-10 md:p-12 rounded-lg bg-card border border-border overflow-hidden mb-10 sm:mb-12">
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-11 h-11 rounded-lg bg-primary/12 flex items-center justify-center text-primary border border-primary/25">
                <Users className="h-5 w-5" />
              </div>
              <span className="text-xs font-bold uppercase tracking-[0.16em] text-primary">BMSCE CSBS Community</span>
            </div>
            
            <h1 className="text-3xl sm:text-5xl font-bold mb-4 tracking-tight text-foreground leading-[1.08]">
              Maker &amp; Contributors of NOTESCSBS
            </h1>
            
            <p className="text-base sm:text-lg text-muted-foreground max-w-3xl leading-relaxed">
              This digital repository was engineered by Tushar Jain with support from dedicated student contributors, for students across the BMSCE CSBS community.
            </p>
          </div>
        </header>

        <div className="space-y-8 mb-16">
          <div className="grid grid-cols-1 gap-8">
            {makers.map((maker, index) => (
              <ContributorCard key={maker.name} contributor={maker} index={index} />
            ))}
          </div>
        </div>

        {/* Contributors Section */}
        <section className="mb-20">
          <div className="flex items-center gap-4 mb-8">
            <div className="h-px flex-1 bg-border"></div>
            <div className="px-4 py-1.5 rounded-full border border-border bg-card text-xs font-semibold uppercase tracking-wider text-primary">
              Student Contributors
            </div>
            <div className="h-px flex-1 bg-border"></div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {contributorsList.map((contributor) => (
              <div 
                key={contributor.name}
                className="p-6 rounded-lg bg-card border border-border hover:border-primary/30 transition-colors"
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <h3 className="text-lg font-bold text-foreground tracking-tight">{contributor.name}</h3>
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded bg-muted text-muted-foreground border border-border shrink-0">2028 Batch</span>
                </div>
                <div className="mb-3">
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-primary/12 text-primary border border-primary/25">
                    {contributor.role}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed mb-5">
                  {contributor.bio}
                </p>
                <a
                  href={contributor.linkedIn}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-md border border-border bg-secondary/70 px-3 min-h-[38px] text-xs font-semibold text-foreground hover:border-primary/40 transition-colors"
                >
                  <Linkedin className="h-3.5 w-3.5 text-primary" />
                  <span>LinkedIn Profile</span>
                </a>
              </div>
            ))}
          </div>
        </section>

        {/* Contribute & Maintain via Email */}
        <div className="p-8 sm:p-10 rounded-lg border border-dashed border-border flex flex-col items-center justify-center text-center space-y-4 bg-card/50">
             <Globe className="h-8 w-8 text-primary/70" />
             <h2 className="text-xl font-bold tracking-tight text-foreground">Contribute or Help Manage NOTESCSBS</h2>
             <p className="text-muted-foreground text-sm max-w-xl leading-relaxed">
                Have verified lecture notes, PYQs, lab manuals, or syllabus updates, or want to help manage a subject repository? Email us what material or role you would like to handle and how you plan to maintain it. All submissions are reviewed by maintainers and are not directly deployed automatically.
             </p>
             <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                <a
                  href={`mailto:notescsbsbmsce@gmail.com?subject=${encodeURIComponent(
                    "Contribute / Manage Subject Resources - NOTESCSBS"
                  )}&body=${encodeURIComponent(
                    "Hi NOTESCSBS Team,\n\n1. Your Name & Semester:\n2. What you want to share or manage (Subject / Unit / PYQ / Lab / Syllabus):\n3. How you plan to maintain or organize it:\n4. Shareable Google Drive / PDF link (if sharing files):\n\nThanks!"
                  )}`}
                  className="inline-flex items-center gap-2 rounded-md bg-primary px-5 h-11 text-xs font-semibold text-primary-foreground hover:opacity-95 transition-opacity"
                >
                  <Mail className="h-4 w-4" />
                  <span>Mail notescsbsbmsce@gmail.com</span>
                </a>
             </div>
             <p className="text-[11px] text-muted-foreground">
               Email directly: <a href="mailto:notescsbsbmsce@gmail.com" className="underline hover:text-foreground">notescsbsbmsce@gmail.com</a>
             </p>
        </div>
      </main>

      <Footer />
    </div>
  );
}
