import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Loader2, Sparkles, X } from "lucide-react";

interface Props {
  onSubmit: (prompt: string) => Promise<void>;
  isLoading: boolean;
  onClose: () => void;
}

export default function AiEditPanel({ onSubmit, isLoading, onClose }: Props) {
  const [prompt, setPrompt] = useState("");

  const handleSubmit = async () => {
    if (!prompt.trim()) return;
    await onSubmit(prompt);
    setPrompt("");
  };

  return (
    <div className="w-full sm:w-72 border-t sm:border-t-0 sm:border-l border-border bg-card p-3 sm:p-4 space-y-3 sm:space-y-4 overflow-y-auto flex-shrink-0 max-h-[250px] sm:max-h-none">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-primary" />
          AI Edit
        </h3>
        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={onClose}>
          <X className="w-4 h-4" />
        </Button>
      </div>

      <p className="text-xs text-muted-foreground">
        Describe changes to apply to the current flyer layout.
      </p>

      <div className="space-y-2">
        <Label className="text-xs text-muted-foreground">Edit prompt</Label>
        <Textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="e.g. Make the headline bigger, add a footer with contact info, change colors to blue theme..."
          rows={4}
          className="text-sm"
        />
      </div>

      <Button
        onClick={handleSubmit}
        disabled={isLoading || !prompt.trim()}
        className="w-full gap-2"
        size="sm"
      >
        {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
        Apply AI Edits
      </Button>

      <div className="space-y-1 pt-2 border-t border-border">
        <p className="text-xs font-medium text-muted-foreground">Examples:</p>
        {[
          "Make the headline larger and bold",
          "Add a call-to-action at the bottom",
          "Change all text colors to dark blue",
          "Rearrange into a 2-column layout",
        ].map((ex) => (
          <button
            key={ex}
            onClick={() => setPrompt(ex)}
            className="block text-xs text-primary/80 hover:text-primary transition-colors text-left"
          >
            "{ex}"
          </button>
        ))}
      </div>
    </div>
  );
}
