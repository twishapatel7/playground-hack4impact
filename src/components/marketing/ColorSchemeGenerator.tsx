import { useState } from "react";
import { Palette, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { useGenerations, Generation } from "@/hooks/useGenerations";
import GenerationHistory from "./GenerationHistory";
import RefineDialog from "./RefineDialog";
import { Json } from "@/integrations/supabase/types";

interface ColorItem {
  name: string;
  hex: string;
  usage: string;
}

interface ColorScheme {
  name: string;
  description: string;
  colors: ColorItem[];
}

interface ColorSchemeGeneratorProps {
  onGenerate: (type: string, params: Record<string, string>) => Promise<{ colorScheme?: ColorScheme }>;
  isLoading: boolean;
}

const ColorSchemeGenerator = ({ onGenerate, isLoading }: ColorSchemeGeneratorProps) => {
  const { user } = useAuth();
  const { generations, isLoading: historyLoading, saveGeneration, updateGeneration, deleteGeneration } = useGenerations("color_scheme");
  
  const [businessName, setBusinessName] = useState("");
  const [style, setStyle] = useState("");
  const [prompt, setPrompt] = useState("");
  const [result, setResult] = useState<ColorScheme | null>(null);
  const [currentGenerationId, setCurrentGenerationId] = useState<string | null>(null);
  
  const [refineTarget, setRefineTarget] = useState<Generation | null>(null);
  const [isRefining, setIsRefining] = useState(false);

  const handleGenerate = async () => {
    try {
      const response = await onGenerate("color-scheme", {
        businessName,
        style,
        prompt,
      });
      if (response.colorScheme) {
        setResult(response.colorScheme);
        setCurrentGenerationId(null);
        
        if (user) {
          const saved = await saveGeneration(
            businessName || "Untitled Color Scheme",
            { businessName, style, prompt } as unknown as Json,
            { colorScheme: response.colorScheme } as unknown as Json
          );
          if (saved) {
            setCurrentGenerationId(saved.id);
          }
        }
      }
    } catch (error) {
      console.error("Generation error:", error);
    }
  };

  const handleRefine = async (feedback: string) => {
    if (!refineTarget) return;
    
    setIsRefining(true);
    try {
      const params = refineTarget.params as { businessName?: string; style?: string; prompt?: string };
      const prevResult = refineTarget.result as { colorScheme?: ColorScheme };
      
      const response = await onGenerate("color-scheme", {
        businessName: params.businessName || "",
        style: params.style || "",
        prompt: `Previous result: ${JSON.stringify(prevResult.colorScheme)}. User feedback: ${feedback}. Please refine based on this feedback.`,
      });
      
      if (response.colorScheme) {
        setResult(response.colorScheme);
        await updateGeneration(
          refineTarget.id,
          { ...params, refineFeedback: feedback } as unknown as Json,
          { colorScheme: response.colorScheme } as unknown as Json
        );
        setCurrentGenerationId(refineTarget.id);
      }
    } catch (error) {
      console.error("Refine error:", error);
      toast.error("Failed to refine. Please try again.");
    } finally {
      setIsRefining(false);
      setRefineTarget(null);
    }
  };

  const handleSelectGeneration = (generation: Generation) => {
    const resultData = generation.result as { colorScheme?: ColorScheme };
    if (resultData.colorScheme) {
      setResult(resultData.colorScheme);
      setCurrentGenerationId(generation.id);
      
      const params = generation.params as { businessName?: string; style?: string; prompt?: string };
      setBusinessName(params.businessName || "");
      setStyle(params.style || "");
      setPrompt(params.prompt || "");
    }
  };

  const copyToClipboard = (hex: string) => {
    navigator.clipboard.writeText(hex);
    toast.success(`Copied ${hex} to clipboard!`);
  };

  const renderHistoryPreview = (resultJson: Json) => {
    const resultData = resultJson as { colorScheme?: ColorScheme };
    if (!resultData.colorScheme?.colors) return null;
    
    return (
      <div className="flex gap-1">
        {resultData.colorScheme.colors.slice(0, 5).map((color, i) => (
          <div
            key={i}
            className="w-6 h-6 rounded-full border border-border"
            style={{ backgroundColor: color.hex }}
            title={`${color.name}: ${color.hex}`}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-4">
        <div className="space-y-2">
          <Label htmlFor="business-name">Business Name</Label>
          <Input
            id="business-name"
            placeholder="e.g., Sunshine Childcare Center"
            value={businessName}
            onChange={(e) => setBusinessName(e.target.value)}
          />
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="style">Style Preference</Label>
          <Input
            id="style"
            placeholder="e.g., warm and playful, modern and clean, nature-inspired"
            value={style}
            onChange={(e) => setStyle(e.target.value)}
          />
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="details">Additional Details</Label>
          <Textarea
            id="details"
            placeholder="Any specific colors to include/avoid, brand values, etc."
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            rows={3}
          />
        </div>
      </div>

      <Button
        onClick={handleGenerate}
        disabled={isLoading}
        variant="hero"
        size="lg"
        className="w-full"
      >
        {isLoading ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            Generating Color Scheme...
          </>
        ) : (
          <>
            <Palette className="w-4 h-4" />
            Generate Color Scheme
          </>
        )}
      </Button>

      {result && (
        <div className="mt-8 space-y-4">
          <div className="text-center">
            <h3 className="text-xl font-bold text-foreground">{result.name}</h3>
            <p className="text-muted-foreground">{result.description}</p>
          </div>
          
          <div className="grid gap-3">
            {result.colors.map((color, index) => (
              <button
                key={index}
                onClick={() => copyToClipboard(color.hex)}
                className="flex items-center gap-4 p-4 bg-card rounded-xl border border-border hover:border-primary/30 transition-colors text-left"
              >
                <div
                  className="w-14 h-14 rounded-lg shadow-md flex-shrink-0"
                  style={{ backgroundColor: color.hex }}
                />
                <div className="flex-1">
                  <div className="font-semibold text-foreground">{color.name}</div>
                  <div className="text-sm text-muted-foreground">{color.usage}</div>
                </div>
                <div className="font-mono text-sm text-muted-foreground">{color.hex}</div>
              </button>
            ))}
          </div>
          
          <p className="text-center text-sm text-muted-foreground">
            Click any color to copy the hex code
          </p>
        </div>
      )}

      {user && (
        <GenerationHistory
          generations={generations}
          isLoading={historyLoading}
          onSelect={handleSelectGeneration}
          onDelete={deleteGeneration}
          onRefine={setRefineTarget}
          renderPreview={renderHistoryPreview}
        />
      )}

      <RefineDialog
        isOpen={!!refineTarget}
        onClose={() => setRefineTarget(null)}
        onRefine={handleRefine}
        isLoading={isRefining}
        itemTitle={refineTarget?.title || ""}
      />
    </div>
  );
};

export default ColorSchemeGenerator;
