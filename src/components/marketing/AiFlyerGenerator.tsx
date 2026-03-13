import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Sparkles, ArrowRight, ImagePlus } from "lucide-react";
import { toast } from "sonner";
import type { FlyerDocument } from "./flyer-editor/types";
import ColorSchemeSelector, { ColorScheme } from "./ColorSchemeSelector";
import { useAuth } from "@/hooks/useAuth";
import { useGenerations } from "@/hooks/useGenerations";
import GenerationHistory from "./GenerationHistory";
import { Json } from "@/integrations/supabase/types";

interface Props {
  onGenerate: (type: string, params: Record<string, string>) => Promise<any>;
  isLoading: boolean;
  onOpenInEditor?: (doc: FlyerDocument) => void;
}

export default function AiFlyerGenerator({ onGenerate, isLoading, onOpenInEditor }: Props) {
  const { user } = useAuth();
  const { generations, isLoading: historyLoading, saveGeneration, deleteGeneration } = useGenerations("flyer" as any);

  const [prompt, setPrompt] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [generatedDoc, setGeneratedDoc] = useState<FlyerDocument | null>(null);
  const [showEditor, setShowEditor] = useState(false);
  const [selectedColorScheme, setSelectedColorScheme] = useState<ColorScheme | null>(null);
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);
  // Logo from history
  const logoGenerations = useGenerations("logo");

  const handleColorSchemeSelect = (colors: { name: string; hex: string; usage: string }[]) => {
    setSelectedColorScheme({ name: "Selected", description: "", colors });
  };

  const handleImageUpload = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.multiple = true;
    input.onchange = (e) => {
      const files = Array.from((e.target as HTMLInputElement).files || []);
      files.forEach((file) => {
        const reader = new FileReader();
        reader.onload = (ev) => {
          setUploadedImages((prev) => [...prev, ev.target?.result as string]);
        };
        reader.readAsDataURL(file);
      });
    };
    input.click();
  };

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      toast.error("Please enter a description for your flyer.");
      return;
    }

    try {
      const colorInfo = selectedColorScheme
        ? `Use these brand colors: ${selectedColorScheme.colors.map((c) => `${c.name}: ${c.hex}`).join(", ")}. `
        : "";

      const result = await onGenerate("flyer-json", {
        prompt: colorInfo + prompt,
        businessName: businessName || "My Business",
        userImages: JSON.stringify(uploadedImages),
      });

      if (result?.flyerDocument) {
        setGeneratedDoc(result.flyerDocument);
        toast.success("Flyer layout generated! You can now edit it.");
      } else {
        toast.error("Failed to generate a valid flyer layout.");
      }
    } catch {
      // error already handled by parent
    }
  };

  const handleSave = async (doc: FlyerDocument) => {
    if (!user) {
      toast.info("Sign in to save flyer designs.");
      return;
    }
    await saveGeneration(
      businessName || "Untitled Flyer",
      { businessName, prompt } as unknown as Json,
      { flyerDocument: doc } as unknown as Json
    );
  };

  const handleSelectGeneration = (generation: any) => {
    const resultData = generation.result as { flyerDocument?: FlyerDocument };
    if (resultData.flyerDocument) {
      setGeneratedDoc(resultData.flyerDocument);
      const params = generation.params as { businessName?: string; prompt?: string };
      setBusinessName(params.businessName || "");
      setPrompt(params.prompt || "");
    }
  };

  // Inline editor removed — "Open in Editor" now navigates to the Flyer Editor tab

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <div>
          <Label htmlFor="ai-business">Business Name</Label>
          <Input
            id="ai-business"
            value={businessName}
            onChange={(e) => setBusinessName(e.target.value)}
            placeholder="Happy Kids Childcare"
            className="mt-1"
          />
        </div>

        <div>
          <Label htmlFor="ai-prompt">Describe your flyer</Label>
          <Textarea
            id="ai-prompt"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="A colorful enrollment flyer with a big headline, three feature sections, and a call-to-action at the bottom..."
            rows={4}
            className="mt-1"
          />
        </div>

        {/* Color scheme integration */}
        <div className="space-y-2">
          <Label>Color Scheme (Optional)</Label>
          <ColorSchemeSelector
            onSelect={handleColorSchemeSelect}
            selectedScheme={selectedColorScheme}
          />
        </div>

        {/* Logo selection */}
        {user && logoGenerations.generations.length > 0 && (
          <div className="space-y-2">
            <Label>Include a Logo (Optional)</Label>
            <div className="flex gap-2 flex-wrap">
              {logoGenerations.generations.slice(0, 4).map((gen) => {
                const res = gen.result as { imageUrl?: string };
                if (!res.imageUrl) return null;
                const isSelected = uploadedImages.includes(res.imageUrl);
                return (
                  <button
                    key={gen.id}
                    onClick={() => {
                      if (isSelected) {
                        setUploadedImages((prev) => prev.filter((u) => u !== res.imageUrl));
                      } else {
                        setUploadedImages((prev) => [...prev, res.imageUrl!]);
                      }
                    }}
                    className={`w-16 h-16 rounded-lg border-2 overflow-hidden transition-colors ${
                      isSelected ? "border-primary" : "border-border hover:border-primary/40"
                    }`}
                  >
                    <img src={res.imageUrl} alt="Logo" className="w-full h-full object-contain bg-white" />
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Image uploads */}
        <div className="space-y-2">
          <Label>Upload Images (Optional)</Label>
          <Button variant="outline" size="sm" onClick={handleImageUpload} className="gap-1.5">
            <ImagePlus className="w-4 h-4" /> Add Images
          </Button>
          {uploadedImages.length > 0 && (
            <div className="flex gap-2 flex-wrap mt-2">
              {uploadedImages.map((img, i) => (
                <div key={i} className="relative w-16 h-16">
                  <img src={img} alt="" className="w-full h-full object-cover rounded-lg border border-border" />
                  <button
                    onClick={() => setUploadedImages((prev) => prev.filter((_, idx) => idx !== i))}
                    className="absolute -top-1 -right-1 w-5 h-5 bg-destructive text-destructive-foreground rounded-full text-xs flex items-center justify-center"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <Button onClick={handleGenerate} disabled={isLoading} className="gap-2">
          {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          Generate Flyer Layout
        </Button>
      </div>

      {generatedDoc && (
        <div className="border border-border rounded-lg p-4 space-y-3 bg-muted/30">
          <h3 className="font-semibold text-foreground">Generated Layout</h3>
          <p className="text-sm text-muted-foreground">
            {generatedDoc.elements.length} elements on a {generatedDoc.width}×{generatedDoc.height} canvas
          </p>
          <div className="flex gap-2">
            <Button onClick={() => onOpenInEditor?.(generatedDoc)} className="gap-2">
              <ArrowRight className="w-4 h-4" /> Open in Editor
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                const json = JSON.stringify(generatedDoc, null, 2);
                navigator.clipboard.writeText(json);
                toast.success("JSON copied to clipboard!");
              }}
            >
              Copy JSON
            </Button>
          </div>
        </div>
      )}

      {user && (
        <GenerationHistory
          generations={generations}
          isLoading={historyLoading}
          onSelect={handleSelectGeneration}
          onDelete={deleteGeneration}
          onRefine={() => {}}
          renderPreview={(result) => {
            const r = result as { flyerDocument?: FlyerDocument };
            if (!r.flyerDocument) return null;
            return (
              <span className="text-xs text-muted-foreground">
                {r.flyerDocument.elements.length} elements
              </span>
            );
          }}
        />
      )}
    </div>
  );
}
