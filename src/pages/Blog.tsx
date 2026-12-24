import { unitPractice } from "@/config/unit-practice";
import { buildFAQSchema } from "@/config/seo-schemas";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { SEOHead } from "@/components/SEOHead";
import { AEOContent } from "@/components/AEOContent";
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
