import { Capacitor } from "@capacitor/core";
import { Mail, Heart } from "@/components/icons";
import { Link as RouterLink } from "react-router-dom";

export function Footer() {
  const isNativeApp = Capacitor.isNativePlatform();

  if (isNativeApp) {
    return (
      <footer className="border-t border-border/40 bg-background/50 mt-auto pb-20">
        <div className="container mx-auto px-5 py-6 flex flex-col items-center gap-3 text-center">
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-semibold text-muted-foreground">
            <RouterLink to="/notices" className="hover:text-primary transition-colors">
              Notice Board
            </RouterLink>
            <RouterLink to="/contributors" className="hover:text-primary transition-colors">
              Contributors
            </RouterLink>
            <RouterLink to="/privacy" className="hover:text-primary transition-colors">
              Privacy Policy
            </RouterLink>
            <a href="mailto:notescsbsbmsce@gmail.com" className="hover:text-primary transition-colors">
              Contact
            </a>
          </div>
          <p className="text-[11px] text-muted-foreground/60 font-medium tracking-wider uppercase">
            © {new Date().getFullYear()} NOTESCSBS · BMSCE
          </p>
        </div>
      </footer>
    );
  }

  return (
    <footer className="border-t border-white/5 bg-background/50 backdrop-blur-xl mt-auto relative overflow-hidden">
      {/* Decorative top border gradient */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-[1px] bg-gradient-to-r from-transparent via-primary/30 to-transparent" />
      
      <div className="container mx-auto px-6 py-12 md:py-16 flex flex-col md:flex-row items-center md:items-start justify-between gap-12">
        
        {/* Brand & Description */}
        <div className="flex flex-col items-center md:items-start gap-4">
          <RouterLink to="/" className="flex items-center gap-2 group cursor-pointer">
            <span className="font-extrabold text-foreground text-xl sm:text-2xl uppercase tracking-tight group-hover:opacity-80 transition-opacity">
              NOTES<span className="text-primary italic">CSBS</span>
            </span>
          </RouterLink>
          <p className="text-sm text-muted-foreground text-center md:text-left max-w-sm leading-relaxed">
            Your centralized hub for academic resources, study materials, and past papers. Built to make learning easier.
          </p>
          <p className="text-sm text-muted-foreground flex items-center gap-1.5 mt-1">
            Made with <Heart className="h-4 w-4 text-red-500 fill-red-500/20" /> for BMSCE CSBS students
          </p>
          <p className="text-xs text-muted-foreground/50 mt-4 font-medium tracking-wider uppercase">
            © {new Date().getFullYear()} Notes CSBS. All rights reserved.
          </p>
        </div>
        
        {/* Quick Links */}
        <div className="flex flex-col items-center md:items-end gap-6">
          <h3 className="text-sm font-bold uppercase tracking-widest text-foreground">Quick Links</h3>
          <div className="flex flex-wrap justify-center md:justify-end gap-x-8 gap-y-4 text-sm font-medium text-muted-foreground">
            <RouterLink to="/contributors" className="hover:text-primary hover:-translate-y-0.5 transition-all duration-300">
              Our Team
            </RouterLink>
            <RouterLink to="/keywords" className="hover:text-primary hover:-translate-y-0.5 transition-all duration-300">
              Browse Topics
            </RouterLink>
            <RouterLink to="/privacy" className="hover:text-primary hover:-translate-y-0.5 transition-all duration-300">
              Privacy Policy
            </RouterLink>
          </div>
          
          {/* Contact & Google Preferred Source Buttons */}
          <div className="mt-2 flex flex-wrap items-center justify-center md:justify-end gap-3">
            <a href="mailto:notescsbsbmsce@gmail.com" className="inline-flex items-center gap-2 bg-primary/10 px-5 py-2.5 rounded-full border border-primary/20 hover:bg-primary/20 hover:shadow-[0_0_15px_rgba(var(--primary),0.2)] transition-all duration-300 text-sm font-bold text-primary group">
              <Mail className="h-4 w-4 group-hover:scale-110 transition-transform" />
              Contact Us
            </a>
            <a 
              href="https://google.com/preferences" 
              target="_blank" 
              rel="noopener noreferrer"
              title="Add Notes CSBS to Google Preferred Sources"
              className="inline-flex items-center gap-2 bg-amber-500/10 px-5 py-2.5 rounded-full border border-amber-500/20 hover:bg-amber-500/20 hover:shadow-[0_0_15px_rgba(245,158,11,0.2)] transition-all duration-300 text-sm font-bold text-amber-400 group"
            >
              <svg className="h-4 w-4 text-amber-400 fill-amber-400/30 group-hover:scale-110 transition-transform" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
              </svg>
              <span>Google Preferred Source</span>
            </a>
          </div>
          {/* Embedded Google Preferred Source Widget Container */}
          <div className="g-preferred-source mt-2" data-site="https://notescsbs.vercel.app"></div>
        </div>
        
      </div>
    </footer>
  );
}
