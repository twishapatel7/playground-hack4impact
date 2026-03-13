import { Clock, ChevronDown, ChevronUp, Trash2, Edit3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Generation } from "@/hooks/useGenerations";
import { formatDistanceToNow } from "date-fns";
import { useState } from "react";
import { Json } from "@/integrations/supabase/types";

interface GenerationHistoryProps {
  generations: Generation[];
  isLoading: boolean;
  onSelect: (generation: Generation) => void;
  onDelete: (id: string) => void;
  onRefine: (generation: Generation) => void;
  renderPreview: (result: Json) => React.ReactNode;
}

const GenerationHistory = ({
  generations,
  isLoading,
  onSelect,
  onDelete,
  onRefine,
  renderPreview,
}: GenerationHistoryProps) => {
  const [isExpanded, setIsExpanded] = useState(false);

  if (isLoading) {
    return (
      <div className="border-t border-border pt-6 mt-6">
        <div className="flex items-center gap-2 text-muted-foreground">
          <Clock className="w-4 h-4" />
          <span className="text-sm">Loading history...</span>
        </div>
      </div>
    );
  }

  if (generations.length === 0) {
    return null;
  }

  const displayedGenerations = isExpanded ? generations : generations.slice(0, 3);

  return (
    <div className="border-t border-border pt-6 mt-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2 text-foreground">
          <Clock className="w-4 h-4" />
          <span className="font-medium">Past Generations ({generations.length})</span>
        </div>
        {generations.length > 3 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsExpanded(!isExpanded)}
            className="text-muted-foreground"
          >
            {isExpanded ? (
              <>
                Show less <ChevronUp className="w-4 h-4 ml-1" />
              </>
            ) : (
              <>
                Show all <ChevronDown className="w-4 h-4 ml-1" />
              </>
            )}
          </Button>
        )}
      </div>

      <div className="space-y-3">
        {displayedGenerations.map((generation) => (
          <div
            key={generation.id}
            className="bg-background rounded-xl p-4 border border-border hover:border-primary/30 transition-colors"
          >
            <div className="flex items-start justify-between gap-4">
              <button
                onClick={() => onSelect(generation)}
                className="flex-1 text-left"
              >
                <h4 className="font-medium text-foreground line-clamp-1">
                  {generation.title}
                </h4>
                <p className="text-sm text-muted-foreground mt-1">
                  {formatDistanceToNow(new Date(generation.created_at), { addSuffix: true })}
                </p>
              </button>
              <div className="flex gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onRefine(generation)}
                  title="Refine with AI"
                >
                  <Edit3 className="w-4 h-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onDelete(generation.id)}
                  className="text-destructive hover:text-destructive"
                  title="Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
            <div className="mt-3">{renderPreview(generation.result)}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default GenerationHistory;
