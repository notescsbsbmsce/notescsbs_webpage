import { ChevronRight } from "@/components/icons";
import { useViewTransition } from "@/hooks/useViewTransition";
import { useQueryClient } from "@tanstack/react-query";
import { fetchPublicSemesterById, fetchPublicSubjectsBySemester } from "@/lib/public-rest";

interface SemesterCardProps {
  id: number;
  name: string;
  order: number;
  index?: number;
}

export function SemesterCard({ id, name, order }: SemesterCardProps) {
  const navigate = useViewTransition();
  const queryClient = useQueryClient();

  const handlePrefetch = () => {
    void import("@/pages/Semester");

    queryClient.prefetchQuery({
      queryKey: ["semester", id],
      queryFn: () => fetchPublicSemesterById(id),
      staleTime: 10 * 60 * 1000,
    });

    queryClient.prefetchQuery({
      queryKey: ["subjects", id],
      queryFn: () => fetchPublicSubjectsBySemester(id, order),
      staleTime: 10 * 60 * 1000,
    });
  };

  return (
    <button
      onClick={() => navigate(`/semester/${id}`)}
      onMouseEnter={handlePrefetch}
      onFocus={handlePrefetch}
      onTouchStart={handlePrefetch}
      className="group relative flex items-center justify-between p-4 sm:p-6 rounded-xl border border-border bg-card hover:bg-gradient-to-r hover:from-primary/5 hover:to-purple-500/5 hover:border-primary/40 hover:shadow-soft-lg hover:scale-[1.02] transition-all duration-300 w-full text-left"
    >
      <div className="flex-1">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 text-primary font-bold text-lg group-hover:bg-primary group-hover:text-primary-foreground transition-all">
            {order}
          </div>
          <div>
            <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors">
              {name}
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              View subjects & resources
            </p>
          </div>
        </div>
      </div>
      <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all" />
    </button>
  );
}
