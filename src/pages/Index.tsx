import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "react-router-dom";
import {
  EMAIL_SUBSCRIBED_EVENT,
  fetchPublicSemesters,
  hasPendingEmailSync,
  isEmailAlreadySubscribed,
  submitInstitutionalEmail,
} from "@/lib/public-rest";
import { isAppCompanionMode } from "@/lib/app-mode";
import { APP_PROFILE_EVENT, getStudentProfile } from "@/lib/app-profile";
import { Header } from "@/components/Header";
import { Skeleton } from "@/components/ui/skeleton";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { SEOHead, buildBreadcrumbJsonLd } from "@/components/SEOHead";
import { buildOrganizationSchema, buildEducationalOrgSchema, buildWebSiteSchema, buildHowToSchema, buildCourseSchema, buildArticleSchema, buildCollectionPageSchema, buildSiteNavigationSchema, buildDatasetSchema, buildDefinedTermSchema, buildSpeakableSchema, buildSoftwareApplicationSchema } from "@/config/seo-schemas";

import CsbsHome from "./CsbsHome";
const MobileAppHome = lazy(() => import("@/components/mobile/MobileAppHome").then((m) => ({ default: m.MobileAppHome })));

const Index = () => {
  const { toast } = useToast();
  const isNativeApp = isAppCompanionMode();
  const [onboardingDone, setOnboardingDone] = useState<boolean>(() => !isAppCompanionMode() || getStudentProfile().onboardingDone);
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [queued, setQueued] = useState(hasPendingEmailSync);
  const [hasSubscribed, setHasSubscribed] = useState<boolean>(() => isEmailAlreadySubscribed());

  useEffect(() => {
    const onSubscribed = () => { setHasSubscribed(isEmailAlreadySubscribed()); setQueued(hasPendingEmailSync()); };
    window.addEventListener(EMAIL_SUBSCRIBED_EVENT, onSubscribed);
    const onProfile = () => setOnboardingDone(!isAppCompanionMode() || getStudentProfile().onboardingDone);
    window.addEventListener(APP_PROFILE_EVENT, onProfile);
    window.addEventListener("storage", onSubscribed);
    window.addEventListener("storage", onProfile);
    return () => {
      window.removeEventListener(EMAIL_SUBSCRIBED_EVENT, onSubscribed);
      window.removeEventListener(APP_PROFILE_EVENT, onProfile);
      window.removeEventListener("storage", onSubscribed);
      window.removeEventListener("storage", onProfile);
    };
  }, []);

  const { data: semesters, isLoading, error } = useQuery({
    queryKey: ["semesters"],
    queryFn: fetchPublicSemesters,
  });

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    setIsSubmitting(true);
    
    try {
      const status = await submitInstitutionalEmail(email);
      if (status === "invalid") {
        toast({
          title: "Invalid Email",
          description: "Please enter a valid email address.",
          variant: "destructive",
        });
        return;
      }
      if (status === "duplicate") {
        toast({
          title: "Already Registered",
          description: "This address is already subscribed.",
        });
      } else if (status === "queued_offline") {
        toast({
          title: "Saved Offline",
          description: "Your request is waiting to sync.",
        });
      } else {
        toast({
          title: "Subscription saved",
          description: "You signed up for resource updates.",
        });
      }
      setEmail("");
      setHasSubscribed(true);
    } catch {
      toast({title:"Could not subscribe",description:"Check your connection and try again.",variant:"destructive"});
    } finally {
      setIsSubmitting(false);
    }
  };

  const aeoKeywords = "notes csbs, notes, note bms, note csbs vtu, bms vtu, bmsce csbs notes, csbs notes, note csbs, pyq csbs bmsce, bmsce pyq, bms pyq, csbs bmsce pyq, bsmce pyq csbs, csbs, csbs bms, csbs bmsce, BMSCE, CSBS, Computer Science and Business Systems, Lecture Notes, PYQ, Question Papers, VTU, BMSCE Notes, Study Material, Engineering Notes, BMS College of Engineering, Bengaluru, CIE, SEE, Semester Notes, DSA Notes, DBMS Notes, Machine Learning Notes, BMSCE CSBS Notes, VTU Notes 2024, VTU Notes 2025, Engineering Study Materials, BMSCE Academics, CSBS VTU Syllabus, Previous Year Papers VTU, Tushar Jain, Ayush Kumar, FABS, FLAT, Statistics, Stats for CSBS, Financial Accounting, Business Statistics, Formal Languages, Automata Theory, Discrete Mathematics, DE, Digital Electronics, UNIX, COA, DBMS, OS, Operating Systems, Computer Networks, CN, SE, Software Engineering, AI, Artificial Intelligence, ML, Machine Learning, BA, Business Analytics, WEB, Web Tech, CC, Cloud Computing, IS, Information Security, OB, Org Behavior, BD, Big Data, IOT, Internet of Things, Cyber Security, Cryptography, CSBS BMSCE, BMSCE CSBS Branch, BMSCE Placements, BMSCE Subjects, VTU Syllabus 2022 Scheme, VTU Syllabus 2021 Scheme, how to make csbs notes, csbs notes pdf, csbs pyq download, bmsce question bank, csbs book bank, csbs library, academic repository bmsce";

  const location = useLocation();
  const rawPath = location.pathname.toLowerCase().replace(/^\/|\/$/g, "");

  const [matchedSeo, setMatchedSeo] = useState<{
    subjectCode: string | null;
    semesterId: number | null;
    title?: string;
    description?: string;
    keywords?: string;
    jsonLd?: Record<string, unknown>[];
  }>({ subjectCode: null, semesterId: null });

  useEffect(() => {
    let cancelled = false;
    if (!rawPath) {
      setMatchedSeo({ subjectCode: null, semesterId: null });
      return;
    }

    const semMatch = rawPath.match(/^(\d)(?:st|nd|rd|th)?-sem-notes$/);
    const directSemesterId = semMatch ? parseInt(semMatch[1], 10) : null;

    import("@/config/seo-data").then(({ SUBJECT_SEO, SEMESTER_SEO }) => {
      if (cancelled) return;

      let matchedSubjectCode: string | null = null;
      let matchedSemesterId: number | null = directSemesterId;

      if (!directSemesterId) {
        for (const [code, seo] of Object.entries(SUBJECT_SEO)) {
          const slugBase = seo.slug.replace("-notes", "");
          if (
            rawPath === seo.slug ||
            rawPath === `${slugBase}-pyq` ||
            rawPath === `${slugBase}-important-questions` ||
            rawPath.startsWith(`${slugBase}-unit-`) ||
            rawPath.includes(code.toLowerCase()) ||
            seo.keywords.some((k) => rawPath.includes(k.toLowerCase().replace(/\s+/g, "-")))
          ) {
            matchedSubjectCode = code;
            matchedSemesterId = seo.semester;
            break;
          }
        }
      }

      if (matchedSubjectCode && SUBJECT_SEO[matchedSubjectCode]) {
        const seoData = SUBJECT_SEO[matchedSubjectCode];
        setMatchedSeo({
          subjectCode: matchedSubjectCode,
          semesterId: matchedSemesterId,
          title: `${seoData.name} (${seoData.code}) | Notes, PYQs & Books | BMSCE CSBS`,
          description: seoData.description,
          keywords: `${seoData.keywords.join(", ")}, ${aeoKeywords}`,
          jsonLd: [
            buildBreadcrumbJsonLd([
              { name: "Home", path: "/" },
              { name: `Semester ${seoData.semester}`, path: `/semester/${seoData.semester}` },
              { name: seoData.name, path: `/${seoData.slug}` },
            ]),
            buildCourseSchema({
              name: seoData.name,
              code: seoData.code,
              description: seoData.description,
              semester: seoData.semester,
              topics: seoData.topics,
            }),
            buildArticleSchema({
              title: `${seoData.name} (${seoData.code}) notes, PYQs & books`,
              description: seoData.description,
              path: `/${rawPath}`,
              section: `Semester ${seoData.semester}`,
              keywords: seoData.keywords,
            }),
          ],
        });
      } else if (matchedSemesterId && SEMESTER_SEO[matchedSemesterId]) {
        const seoData = SEMESTER_SEO[matchedSemesterId];
        setMatchedSeo({
          subjectCode: null,
          semesterId: matchedSemesterId,
          title: `Semester ${matchedSemesterId} | CSBS Notes, PYQs & Study Material | BMSCE NOTESCSBS`,
          description: seoData.description,
          keywords: `${seoData.keywords.join(", ")}, ${aeoKeywords}`,
          jsonLd: [
            buildBreadcrumbJsonLd([
              { name: "Home", path: "/" },
              { name: `Semester ${matchedSemesterId}`, path: `/${rawPath}` },
            ]),
            buildCollectionPageSchema({
              name: `Semester ${matchedSemesterId} | CSBS Notes BMSCE`,
              description: seoData.description,
              path: `/${rawPath}`,
              items: Object.values(SUBJECT_SEO)
                .filter((s) => s.semester === matchedSemesterId && !s.isLab)
                .map((s) => ({
                  name: `${s.name} (${s.code})`,
                  url: `https://notescsbs.vercel.app/subject/${s.code}`,
                })),
            }),
          ],
        });
      } else {
        setMatchedSeo({ subjectCode: null, semesterId: matchedSemesterId });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [rawPath, aeoKeywords]);

  const defaultJsonLd = useMemo(() => [
    buildOrganizationSchema(),
    buildWebSiteSchema(),
    buildEducationalOrgSchema(),
    buildSiteNavigationSchema(),
    buildDatasetSchema(),
    buildDefinedTermSchema(),
    buildSoftwareApplicationSchema(),
    buildSpeakableSchema(["//h1", "//p", "//h2"]),
    buildBreadcrumbJsonLd([{ name: "Home", path: "/" }]),
    buildHowToSchema({
      name: "How to Use Notes CSBS for Exam Preparation",
      description: "Step-by-step guide to prepare for CSBS exams using Notes CSBS resources.",
      steps: [
        { name: "Select Your Semester", text: "Visit notescsbs.vercel.app and select your semester from the homepage." },
        { name: "Choose a Subject", text: "Click on a subject to access unit-wise notes, PYQs, and study materials." },
        { name: "Download Notes", text: "Download PDF notes for offline study and revision." },
        { name: "Solve PYQs", text: "Practice with previous year question papers for CIE and SEE." },
        { name: "Review Important Questions", text: "Focus on frequently asked questions for last-minute preparation." }
      ]
    })
  ], []);

  const matchedSubjectCode = matchedSeo.subjectCode;
  const matchedSemesterId = matchedSeo.semesterId;
  const seoTitle = matchedSeo.title || "Notes CSBS | BMSCE CSBS Academic Repository | Lecture Notes, PYQs & Study Materials";
  const seoDescription = matchedSeo.description || "NOTESCSBS is the definitive, meticulously organized repository for CSBS academic assets at BMS College of Engineering. Access lecture notes, previous year question papers (PYQs), and premium study materials for all 8 semesters.";
  const seoKeywords = matchedSeo.keywords || aeoKeywords;
  const seoJsonLd = matchedSeo.jsonLd || defaultJsonLd;

  let subType: "notes" | "pyq" | "questions" | "unit1" | "unit2" | "unit3" | "unit4" | "unit5" = "notes";
  if (rawPath.endsWith("-pyq")) {
    subType = "pyq";
  } else if (rawPath.endsWith("-important-questions")) {
    subType = "questions";
  } else {
    const unitMatch = rawPath.match(/-unit-(\d)-notes$/);
    const unitNum = unitMatch?.[1];
    if (unitNum === "1" || unitNum === "2" || unitNum === "3" || unitNum === "4" || unitNum === "5") {
      subType = `unit${unitNum}`;
    }
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col font-sans selection:bg-primary/30 selection:text-primary">
      <SEOHead
        title={seoTitle}
        description={seoDescription}
        canonicalPath={rawPath ? `/${rawPath}` : "/"}
        keywords={seoKeywords}
        jsonLd={seoJsonLd}
      />
      {!isNativeApp ? <>
          <CsbsHome semesters={semesters} loading={isLoading} failed={!!error}>
            <aside className="cs-signup">
              <h2>Resource updates</h2>
              {hasSubscribed ? <p role="status">{queued ? "Your signup is saved on this device and waiting to sync." : "You are subscribed to resource updates."}</p> : <>
                <p>Sign up for email updates about new notes, lab materials and past papers. Your email goes to Notes CSBS via Supabase and Google Forms.</p>
                <form onSubmit={handleSubscribe}>
                  <label className="sr-only" htmlFor="news-email">Email address</label>
                  <Input id="news-email" type="email" autoComplete="email" required placeholder="Email address" value={email} onChange={e=>setEmail(e.target.value)} />
                  <Button disabled={isSubmitting}>{isSubmitting ? "Submitting..." : "Subscribe"}</Button>
                </form>
              </>}
              <a href="/privacy#requests">Privacy and unsubscribe options</a>
            </aside>
          </CsbsHome>
        </> : <>
        {onboardingDone && <Header />}
        <main className="flex-1">
          <Suspense fallback={<div className="container mx-auto px-4 pt-6 space-y-4"><Skeleton className="h-12 rounded-2xl" /><Skeleton className="h-28 rounded-2xl" /><Skeleton className="h-44 rounded-3xl" /></div>}>
            <MobileAppHome semesters={semesters} isLoadingSemesters={isLoading} />
          </Suspense>
        </main>
      </>}
      <Footer />
    </div>
  );
};

export default Index;
