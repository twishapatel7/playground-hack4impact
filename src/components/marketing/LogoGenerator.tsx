import { useState } from "react";
import { Image, Loader2, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { useGenerations, Generation } from "@/hooks/useGenerations";
import GenerationHistory from "./GenerationHistory";
import RefineDialog from "./RefineDialog";
import ColorSchemeSelector, { ColorScheme } from "./ColorSchemeSelector";
import { Json } from "@/integrations/supabase/types";

interface ColorItem {
  name: string;
  hex: string;
  usage: string;
}

interface LogoGeneratorProps {
  onGenerate: (type: string, params: Record<string, string>) => Promise<{ imageUrl?: string; description?: string }>;
  isLoading: boolean;
}

const LogoGenerator = ({ onGenerate, isLoading }: LogoGeneratorProps) => {
  const { user } = useAuth();
  const { generations, isLoading: historyLoading, saveGeneration, updateGeneration, deleteGeneration } = useGenerations("logo");
  
  const [businessName, setBusinessName] = useState("");
  const [style, setStyle] = useState("");
  const [prompt, setPrompt] = useState("");
  const [result, setResult] = useState<{ imageUrl?: string; description?: string } | null>(null);
  const [currentGenerationId, setCurrentGenerationId] = useState<string | null>(null);
  const [selectedColorScheme, setSelectedColorScheme] = useState<ColorScheme | null>(null);
  
  const [refineTarget, setRefineTarget] = useState<Generation | null>(null);
  const [isRefining, setIsRefining] = useState(false);

  const handleColorSchemeSelect = (colors: ColorItem[]) => {
    const colorScheme: ColorScheme = {
      name: "Selected Scheme",
      description: "",
      colors,
    };
    setSelectedColorScheme(colorScheme);
    // Add color info to the prompt
    const colorInfo = colors.map(c => `${c.name}: ${c.hex}`).join(", ");
    setPrompt((prev) => {
      const colorPrefix = "Use these brand colors: ";
      const existingColorIndex = prev.indexOf(colorPrefix);
      if (existingColorIndex >= 0) {
        const endIndex = prev.indexOf("\n", existingColorIndex);
        if (endIndex >= 0) {
          return prev.substring(0, existingColorIndex) + colorPrefix + colorInfo + prev.substring(endIndex);
        }
        return prev.substring(0, existingColorIndex) + colorPrefix + colorInfo;
      }
      return prev ? `${prev}\n${colorPrefix}${colorInfo}` : `${colorPrefix}${colorInfo}`;
    });
  };

  const handleGenerate = async () => {
    try {
      const response = await onGenerate("logo", {
        businessName,
        style,
        prompt,
      });
      if (response.imageUrl) {
        setResult(response);
        setCurrentGenerationId(null);
        
        if (user) {
          const saved = await saveGeneration(
            businessName || "Untitled Logo",
            { businessName, style, prompt } as unknown as Json,
            { imageUrl: response.imageUrl, description: response.description } as unknown as Json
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
      
      const response = await onGenerate("logo", {
        businessName: params.businessName || "",
        style: params.style || "",
        prompt: `${params.prompt || ""}. Refinement request: ${feedback}`,
      });
      
      if (response.imageUrl) {
        setResult(response);
        await updateGeneration(
          refineTarget.id,
          { ...params, refineFeedback: feedback } as unknown as Json,
          { imageUrl: response.imageUrl, description: response.description } as unknown as Json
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
    const resultData = generation.result as { imageUrl?: string; description?: string };
    if (resultData.imageUrl) {
      setResult(resultData);
      setCurrentGenerationId(generation.id);
      
      const params = generation.params as { businessName?: string; style?: string; prompt?: string };
      setBusinessName(params.businessName || "");
      setStyle(params.style || "");
      setPrompt(params.prompt || "");
    }
  };

  const downloadImage = () => {
    if (!result?.imageUrl) return;
    const link = document.createElement("a");
    link.href = result.imageUrl;
    link.download = `${businessName || "logo"}-logo.png`;
    link.click();
  };

  const renderHistoryPreview = (resultJson: Json) => {
    const resultData = resultJson as { imageUrl?: string };
    if (!resultData.imageUrl) return null;
    
    return (
      <img
        src={resultData.imageUrl}
        alt="Logo preview"
        className="w-16 h-16 object-contain rounded-lg bg-white"
      />
    );
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-4">
        <div className="space-y-2">
          <Label htmlFor="logo-business">Business Name</Label>
          <Input
            id="logo-business"
            placeholder="e.g., Sunshine Childcare Center"
            value={businessName}
            onChange={(e) => setBusinessName(e.target.value)}
          />
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="logo-style">Logo Style</Label>
          <Input
            id="logo-style"
            placeholder="e.g., minimalist, playful mascot, abstract, hand-drawn"
            value={style}
            onChange={(e) => setStyle(e.target.value)}
          />
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="logo-details">Design Requirements</Label>
          <Textarea
            id="logo-details"
            placeholder="Describe what you'd like in your logo (symbols, themes, mood)"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            rows={3}
          />
        </div>

        <div className="space-y-2">
          <Label>Color Scheme (Optional)</Label>
          <ColorSchemeSelector 
            onSelect={handleColorSchemeSelect}
            selectedScheme={selectedColorScheme}
          />
          <p className="text-xs text-muted-foreground">
            Use colors from a previously generated color scheme
          </p>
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
            Generating Logo...
          </>
        ) : (
          <>
            <Image className="w-4 h-4" />
            Generate Logo
          </>
        )}
      </Button>

      {result?.imageUrl && (
        <div className="mt-8 space-y-4">
          <div className="bg-card rounded-2xl p-6 border border-border">
            <img
              src={result.imageUrl}
              alt="Generated logo"
              className="w-full max-w-md mx-auto rounded-lg"
            />
          </div>
          
          {result.description && (
            <p className="text-center text-muted-foreground text-sm">
              {result.description}
            </p>
          )}
          
          <Button
            onClick={downloadImage}
            variant="outline"
            size="lg"
            className="w-full"
          >
            <Download className="w-4 h-4" />
            Download Logo
          </Button>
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

export default LogoGenerator;
