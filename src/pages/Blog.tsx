import { unitPractice } from "@/config/unit-practice";
import { buildFAQSchema } from "@/config/seo-schemas";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { SEOHead } from "@/components/SEOHead";
import { AEOContent } from "@/components/AEOContent";
import { ArrowLeft, ChevronRight } from "@/components/icons";
import { isAppCompanionMode } from "@/lib/app-mode";
import { SEMESTER_SEO, getSubjectsBySemester, BASE_URL, type FAQ } from "@/config/seo-data";
import { fetchPublicSemesters } from "@/lib/public-rest";
import NotFound from "./NotFound";

const guides = [
  ["Engineering foundations", "Start with the maths behind an experiment. Write down its assumptions, predict the result and compare it with your lab reading."],
  ["From formulas to programs", "Turn a numerical problem into a short C program. Test it with a hand calculation and keep a record of the inputs that break it."],
  ["Data structures and programming", "Use a checkout queue to compare an array and a linked list. Trace each enqueue and dequeue before you write the implementation."],
  ["Databases and business records", "Model a shop with orders, customers and payments. Write a join to calculate monthly revenue and reconcile it with the ledger."],
  ["Networks and business analytics", "Follow one web order from browser to server. Identify the requests, then decide which events you need to measure abandoned carts."],
  ["Machine learning and cloud systems", "For a demand forecast, split the sales records by date. Compare your model with last week's sales before deciding how to deploy it."],
  ["Connected devices and big data", "Sketch how a sensor reading becomes a dashboard metric. Explain what happens if a device sends the same reading twice."],
  ["Project and internship review", "Prepare a short demonstration of a real user problem. Show one technical decision, the alternative you considered and a measurable outcome."],
] as const;

function Questions({items}:{items:FAQ[]}) {
  return <>{items.map(q => <details className="blog-question" key={q.question}><summary>{q.question}</summary><p>{q.answer}</p></details>)}</>;
}

export default function Blog() {
  const { semester } = useParams();
  const navigate = useNavigate();
  const appMode = isAppCompanionMode();
  const number = Number(semester);
  const { data } = useQuery({queryKey:["semesters"], queryFn:fetchPublicSemesters, staleTime:600000});
  if (semester && !/^[1-8]$/.test(semester)) return <NotFound/>;
  const guide = SEMESTER_SEO[number];
  const subjects = getSubjectsBySemester(number);
  const examples = subjects.flatMap(s => (unitPractice[s.code] || []).map(([question, answer]) => ({question, answer})));
  const live = data?.find(s=>s.order===number);
  const title = guide ? guides[number-1][0] : "CSBS study guides";
  const description = guide ? guide.description : "Explore the BMSCE Computer Science and Business Systems syllabus, practice questions and study advice for all eight semesters.";
  const path = guide ? "/blog/"+number : "/blog";

  if (appMode) {
    return (
      <div className="min-h-screen flex flex-col bg-background text-foreground font-sans">
        <SEOHead title={title+" | Notes CSBS"} description={description} canonicalPath={path} />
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
            <span className="text-xs font-semibold text-muted-foreground">
              {guide ? `Semester ${number}` : "Study Guides"}
            </span>
          </div>
        </header>

        <main className="mx-auto w-full max-w-2xl flex-1 px-5 pt-5 pb-16 space-y-5">
          <div className="space-y-1.5">
            <h1 className="text-[26px] font-bold tracking-tight leading-tight">{title}</h1>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">{description}</p>
          </div>

          {!guide ? (
            <div className="rounded-md border border-border bg-card divide-y divide-border overflow-hidden">
              {guides.map(([heading], i) => (
                <Link
                  key={heading}
                  to={"/blog/" + (i + 1)}
                  className="flex items-center justify-between gap-3 px-3.5 py-3 min-h-[60px] hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border bg-secondary text-xs font-bold tabular-nums">
                      0{i + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground truncate">{heading}</p>
                      <p className="text-[11px] text-muted-foreground">Semester {i + 1}</p>
                    </div>
                  </div>
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-secondary/75 text-foreground/75">
                    <ChevronRight className="h-4 w-4" />
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-md border border-border bg-secondary/60 p-4 space-y-1">
                <p className="text-xs font-bold uppercase tracking-wider text-primary">Study exercise</p>
                <p className="text-xs sm:text-sm text-foreground leading-relaxed">{guides[number - 1][1]}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link
                  to={live ? "/semester/" + live.id : "/courses"}
                  className="inline-flex items-center gap-1.5 rounded-md border border-primary/30 bg-primary/12 px-3.5 min-h-[38px] text-xs font-semibold text-primary"
                >
                  {live ? `Open Semester ${number} resources` : "Browse courses"}
                </Link>
                <Link
                  to="/blog"
                  className="inline-flex items-center rounded-md border border-border bg-card px-3.5 min-h-[38px] text-xs font-semibold text-foreground"
                >
                  All guides
                </Link>
              </div>
              <div className="space-y-2.5">
                {subjects.map((s) => (
                  <details key={s.code} className="rounded-md border border-border bg-card p-3.5 space-y-2">
                    <summary className="cursor-pointer text-sm font-semibold text-foreground">
                      {s.name} ({s.code})
                    </summary>
                    <p className="text-xs text-muted-foreground pt-1 leading-relaxed">{s.description}</p>
                    {s.units.map((u, idx) => {
                      const ex = unitPractice[s.code]?.[idx];
                      return (
                        <div key={u.number} className="border-t border-border pt-2 space-y-1">
                          <p className="text-xs font-semibold text-foreground">Unit {u.number}: {u.title}</p>
                          <p className="text-[11px] text-muted-foreground">{u.topics.join(", ")}</p>
                          {ex && (
                            <details className="rounded border border-border bg-background p-2.5 mt-1">
                              <summary className="text-xs font-medium text-primary cursor-pointer">{ex[0]}</summary>
                              <p className="text-xs text-muted-foreground pt-1.5">{ex[1]}</p>
                            </details>
                          )}
                        </div>
                      );
                    })}
                  </details>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>
    );
  }

  return <div className="min-h-screen flex flex-col bg-background text-foreground">
    <SEOHead title={title+" | Notes CSBS Blog"} description={description} canonicalPath={path}
      jsonLd={[{"@context":"https://schema.org","@type":guide?"Article":"CollectionPage",headline:title,description,url:BASE_URL+path}, ...(guide && examples.length ? [buildFAQSchema([...guide.faqs,...examples])] : [])]}/>
    <Header/>
    <main className="cs-shell cs-blog flex-1">
      <p className="cs-label"><Link to="/blog">BLOG</Link> / {guide ? "SEMESTER "+number : "BMSCE"}</p>
      <h1>{title}</h1>
      <p className="cs-desc">{description}</p>
      {!guide ? <>
        <p className="mt-4 text-muted-foreground">175 worked questions across 51 subjects. Choose a semester, open a subject and try a question before revealing the answer.</p>
        <div className="cs-grid">
          {guides.map(([heading],i)=><Link key={heading} to={"/blog/"+(i+1)}>
            <span className="cs-book" aria-hidden="true">0{i+1}</span>
            <span><small>Semester {i+1}</small>{heading}</span>
          </Link>)}
        </div>
        <AEOContent/>
      </> : <article>
        <aside><strong>Try this study exercise</strong><p>{guides[number-1][1]}</p></aside>
        <div className="cs-actions">
          <Link to={live?"/semester/"+live.id:"/courses"}>{live?"Semester "+number+" resources":"Browse available courses"}</Link>
          <Link to="/blog">All guides</Link>
        </div>
        <h2>Subject guides</h2>
        <p>Check your course outline for the current syllabus. Practice questions are for revision. File availability varies by semester.</p>
        {subjects.map(s=><details className="blog-subject" key={s.code}>
          <summary>{s.name} ({s.code})</summary>
          <p>{s.description}</p>
          {s.topics.length>0 && <p><strong>Key topics</strong> {s.topics.join(", ")}</p>}
          {s.units.map((u,index)=>{
            const exercise = unitPractice[s.code]?.[index];
            return <section key={u.number}>
              <h3>Unit {u.number}. {u.title}</h3>
              <p>{u.topics.join(", ")}</p>
              {exercise && <div className="rounded-xl border bg-card px-5 pt-4 pb-1 my-5">
                <h4 className="font-semibold">{exercise[0]}</h4>
                <details>
                  <summary className="text-primary text-sm">Show worked answer</summary>
                  <p>{exercise[1]}</p>
                </details>
              </div>}
            </section>;
          })}
          {s.importantQuestions.length>0 && <><h3>Practice questions</h3><ol>{s.importantQuestions.map(q=><li key={q}>{q}</li>)}</ol></>}
          {s.pyqTopics.length>0 && <><h3>Past paper topics</h3><p>{s.pyqTopics.join(", ")}</p></>}
          <Questions items={s.faqs}/>
        </details>)}
        {guide.faqs.length>0 && <><h2>Semester FAQs</h2><Questions items={guide.faqs}/></>}
        <nav aria-label="Semester guides" className="cs-note mt-10">
          <Link to={number===1?"/blog":"/blog/"+(number-1)}>{number===1?"All guides":"Previous semester"}</Link>
          <Link to={number===8?"/blog":"/blog/"+(number+1)}>{number===8?"All guides":"Next semester"}</Link>
        </nav>
      </article>}
    </main>
    <Footer/>
  </div>;
}
