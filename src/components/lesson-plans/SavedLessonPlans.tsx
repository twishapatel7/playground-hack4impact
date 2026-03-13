import { BookOpen, Trash2, Clock, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useGenerations } from "@/hooks/useGenerations";
import { format } from "date-fns";

interface SavedPlanResult {
  title: string;
  ageGroup: string;
  duration: string;
  overview: string;
}

export default function SavedLessonPlans({ onLoad }: { onLoad?: (result: any) => void }) {
  const { generations, isLoading, deleteGeneration } = useGenerations("lesson_plan");

  if (isLoading) {
    return (
      <div className="bg-card rounded-2xl p-8 tool-card text-center">
        <p className="text-muted-foreground">Loading saved plans...</p>
      </div>
    );
  }

  if (generations.length === 0) {
    return (
      <div className="bg-card rounded-2xl p-8 tool-card text-center space-y-3">
        <div className="w-14 h-14 rounded-full bg-secondary flex items-center justify-center mx-auto">
          <BookOpen className="w-7 h-7 text-muted-foreground" />
        </div>
        <h3 className="text-lg font-semibold text-foreground">No saved plans yet</h3>
        <p className="text-muted-foreground text-sm">Generate your first lesson plan to see it here.</p>
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      {generations.map((gen) => {
        const result = gen.result as unknown as SavedPlanResult;
        return (
          <div key={gen.id} className="bg-card rounded-xl p-5 tool-card flex items-start gap-4">
            <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5 text-accent" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-foreground truncate">{result?.title || gen.title}</h3>
              <p className="text-sm text-muted-foreground line-clamp-2 mt-1">{result?.overview}</p>
              <div className="flex flex-wrap items-center gap-3 mt-2">
                {result?.ageGroup && (
                  <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                    <Users className="w-3 h-3" /> {result.ageGroup}
                  </span>
                )}
                {result?.duration && (
                  <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock className="w-3 h-3" /> {result.duration}
                  </span>
                )}
                <span className="text-xs text-muted-foreground">
                  {format(new Date(gen.created_at), "MMM d, yyyy")}
                </span>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="shrink-0 text-muted-foreground hover:text-destructive"
              onClick={() => deleteGeneration(gen.id)}
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        );
      })}
    </div>
  );
}
