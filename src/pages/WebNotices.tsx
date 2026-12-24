import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { SEOHead } from "@/components/SEOHead";
import { Calendar, FileText, Bell, ExternalLink, ArrowRight } from "@/components/icons";
import { openNoticeExternal } from "@/components/notices/NoticeCard";
import { NoticeDetailDialog } from "@/components/notices/NoticeDetailDialog";
import { usePullToRefresh } from "@/hooks/usePullToRefresh";
import { isSafeHttpUrl, fetchPublicNotices } from "@/lib/public-rest";

const categories = [
  ["all", "All"], ["time table", "Time Tables"], ["syllabus", "Syllabus"], ["notice", "Circulars"],
] as const;

function category(type: string) {
  const key = type.trim().toLowerCase().replace(/[-_ ]+/g, " ");
  if (key === "timetable") return "time table";
  if (key === "circular") return "notice";
  return key;
}

export default function WebNotices() {
  const [filter, setFilter] = useState("all");
  const [params, setParams] = useSearchParams();
  const { data, isLoading, isFetching, error, refetch } = useQuery({
    queryKey: ["notices"], queryFn: fetchPublicNotices,
    staleTime: 30000, refetchInterval: 120000, refetchOnReconnect: true,
  });
  const { pullDistance, isPullRefreshing } = usePullToRefresh({ onRefresh: () => refetch() });
  const id = params.get("notice");
  const selected = data?.find(n => String(n.id) === id) ?? null;
  function showNotice(noticeId: number | null) {
    const next = new URLSearchParams(params);
    if (noticeId === null) next.delete("notice");
    else next.set("notice", String(noticeId));
    setParams(next, {replace: true, preventScrollReset: true});
  }

  const items = (data || []).filter(n => filter === "all" || category(n.type) === filter);
  return <div className="min-h-screen flex flex-col bg-background text-foreground">
    <SEOHead title="Notice board | Notes CSBS" description="Browse BMSCE CSBS time tables, syllabus updates and college circulars." canonicalPath="/notices"/>
    <Header/>
    <main className="cs-shell flex-1 py-10 sm:py-14">
      <p className="cs-label">BMSCE / CSBS</p>
      <h1 className="mt-4 mb-3">Notice board</h1>
      <p className="text-muted-foreground">Time tables, syllabus updates and circulars from the college.</p>
      <div role="group" aria-label="Notice category" className="cs-filters flex flex-wrap gap-2 py-6">
        {categories.map(([key,label]) => <button data-kind={key} key={key} onClick={()=>setFilter(key)} aria-pressed={filter===key}
          className="py-2.5 px-4 rounded-xl text-sm font-medium border bg-card hover:border-primary aria-pressed:bg-blue-600 aria-pressed:text-white aria-pressed:border-blue-600">{label}</button>)}
      </div>
      <div role="status">
        {(pullDistance > 0 || isPullRefreshing) && <p>{isPullRefreshing ? "Refreshing..." : "Pull to refresh"}</p>}
        {error && <p className="mb-4">Could not update notices. <button className="underline" onClick={()=>refetch()}>Retry</button></p>}
        {id && data && !isFetching && !data.some(n=>String(n.id)===id) && <p className="mb-4">This notice is no longer available.</p>}
      </div>
      <div className="cs-board" key={filter} aria-busy={isLoading} aria-label="College notices" role="region">
        {isLoading && <span role="status">Loading notices...</span>}
        {!isLoading && !items.length && <p className="py-8 text-center" role="status">{error ? "Notices unavailable" : "No notices in this category yet."}</p>}
        {items.map(n=>{
          const kind=category(n.type);
          const url=n.file_url;
          const label=kind==="notice" ? "Circular" : kind==="time table" ? "Time table" : kind==="syllabus" ? "Syllabus" : n.type;
          return <article className="cs-paper" key={n.id} data-kind={kind}>
            <div><span className="inline-flex gap-2 items-center">{kind==="time table"?<Calendar size={17}/>:kind==="syllabus"?<FileText size={17}/>:<Bell size={17}/>}{label}</span>
              <time dateTime={n.created_at}>{new Date(n.created_at).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})}</time>
            </div>
            <h2>{n.title}</h2>
            <p className="line-clamp-3">{n.description}</p>
            <div className="paper-actions">
              <button aria-label={"Read notice: "+n.title} onClick={()=>showNotice(n.id)}>Read notice <ArrowRight size={16}/></button>
              {url && isSafeHttpUrl(url) && <button aria-label={"Open attachment: "+n.title} onClick={()=>void openNoticeExternal(url)}>Attachment <ExternalLink size={15}/></button>}
            </div>
          </article>;
        })}
      </div>
      {selected && <NoticeDetailDialog notice={selected} onClose={()=>showNotice(null)}/>}
    </main>
    <Footer/>
  </div>;
}
