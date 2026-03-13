import { useState } from "react";
import { FileText, Loader2, Download, ImageIcon, Type, Edit } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { useGenerations, Generation } from "@/hooks/useGenerations";
import GenerationHistory from "./GenerationHistory";
import RefineDialog from "./RefineDialog";
import ColorSchemeSelector, { ColorScheme } from "./ColorSchemeSelector";
import PamphletEditor from "./PamphletEditor";
import { Json } from "@/integrations/supabase/types";
import jsPDF from "jspdf";

interface PamphletGeneratorProps {
  onGenerate: (type: string, params: Record<string, string>) => Promise<{ imageUrl?: string; description?: string; content?: PamphletContent }>;
  isLoading: boolean;
}

interface ColorItem {
  name: string;
  hex: string;
  usage: string;
}

interface PamphletContent {
  headline: string;
  subheadline: string;
  sections: Array<{
    title: string;
    content: string;
  }>;
  callToAction: string;
  contactInfo: string;
}

type PamphletMode = "visual" | "text";

const DIMENSION_PRESETS = [
  { id: "letter", name: "Letter (8.5 x 11 in)", width: 215.9, height: 279.4 },
  { id: "a4", name: "A4 (210 x 297 mm)", width: 210, height: 297 },
  { id: "a5", name: "A5 (148 x 210 mm)", width: 148, height: 210 },
  { id: "half-letter", name: "Half Letter (5.5 x 8.5 in)", width: 139.7, height: 215.9 },
  { id: "trifold", name: "Tri-fold (8.5 x 11 in landscape)", width: 279.4, height: 215.9 },
  { id: "custom", name: "Custom", width: 0, height: 0 },
];

const PamphletGenerator = ({ onGenerate, isLoading }: PamphletGeneratorProps) => {
  const { user } = useAuth();
  const { generations, isLoading: historyLoading, saveGeneration, updateGeneration, deleteGeneration } = useGenerations("pamphlet");
  
  const [businessName, setBusinessName] = useState("");
  const [targetAudience, setTargetAudience] = useState("");
  const [style, setStyle] = useState("");
  const [prompt, setPrompt] = useState("");
  const [dimensionPreset, setDimensionPreset] = useState("letter");
  const [customWidth, setCustomWidth] = useState("215.9");
  const [customHeight, setCustomHeight] = useState("279.4");
  const [pamphletMode, setPamphletMode] = useState<PamphletMode>("visual");
  const [selectedColorScheme, setSelectedColorScheme] = useState<ColorScheme | null>(null);
  const [showEditor, setShowEditor] = useState(false);
  
  const [result, setResult] = useState<{ content?: PamphletContent; description?: string; imageUrl?: string } | null>(null);
  const [currentGenerationId, setCurrentGenerationId] = useState<string | null>(null);
  
  const [refineTarget, setRefineTarget] = useState<Generation | null>(null);
  const [isRefining, setIsRefining] = useState(false);

  const handleColorSchemeSelect = (colors: ColorItem[]) => {
    const colorScheme: ColorScheme = {
      name: "Selected Scheme",
      description: "",
      colors,
    };
    setSelectedColorScheme(colorScheme);
    // Add color info to the style
    const colorInfo = colors.map(c => `${c.name}: ${c.hex}`).join(", ");
    setStyle((prev) => {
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

  const getDimensions = () => {
    if (dimensionPreset === "custom") {
      return { width: parseFloat(customWidth) || 215.9, height: parseFloat(customHeight) || 279.4 };
    }
    const preset = DIMENSION_PRESETS.find(p => p.id === dimensionPreset);
    return { width: preset?.width || 215.9, height: preset?.height || 279.4 };
  };

  const handleGenerate = async () => {
    try {
      const dimensions = getDimensions();
      const generationType = pamphletMode === "visual" ? "pamphlet" : "pamphlet-content";
      
      const response = await onGenerate(generationType, {
        businessName,
        targetAudience,
        style,
        prompt,
        width: dimensions.width.toString(),
        height: dimensions.height.toString(),
      });
      
      if (pamphletMode === "visual" && response.imageUrl) {
        setResult({ imageUrl: response.imageUrl, description: response.description });
        setCurrentGenerationId(null);
        
        if (user) {
          const saved = await saveGeneration(
            businessName || "Untitled Pamphlet",
            { businessName, targetAudience, style, prompt, dimensionPreset, customWidth, customHeight, mode: "visual" } as unknown as Json,
            { imageUrl: response.imageUrl, description: response.description } as unknown as Json
          );
          if (saved) {
            setCurrentGenerationId(saved.id);
          }
        }
      } else if (response.content) {
        setResult({ content: response.content, description: response.description });
        setCurrentGenerationId(null);
        
        if (user) {
          const saved = await saveGeneration(
            businessName || "Untitled Pamphlet",
            { businessName, targetAudience, style, prompt, dimensionPreset, customWidth, customHeight, mode: "text" } as unknown as Json,
            { content: response.content, description: response.description } as unknown as Json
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
      const params = refineTarget.params as { 
        businessName?: string; 
        targetAudience?: string; 
        style?: string; 
        prompt?: string;
        dimensionPreset?: string;
        customWidth?: string;
        customHeight?: string;
        mode?: PamphletMode;
      };
      const prevResult = refineTarget.result as { content?: PamphletContent; imageUrl?: string };
      const mode = params.mode || "text";
      
      const dimensions = getDimensions();
      
      if (mode === "visual" && prevResult.imageUrl) {
        const response = await onGenerate("pamphlet-refine", {
          businessName: params.businessName || "",
          targetAudience: params.targetAudience || "",
          style: params.style || "",
          prompt: feedback,
          previousImageUrl: prevResult.imageUrl,
          width: dimensions.width.toString(),
          height: dimensions.height.toString(),
        });
        
        if (response.imageUrl) {
          setResult({ imageUrl: response.imageUrl, description: response.description });
          await updateGeneration(
            refineTarget.id,
            { ...params, refineFeedback: feedback } as unknown as Json,
            { imageUrl: response.imageUrl, description: response.description } as unknown as Json
          );
          setCurrentGenerationId(refineTarget.id);
        }
      } else {
        const response = await onGenerate("pamphlet-content", {
          businessName: params.businessName || "",
          targetAudience: params.targetAudience || "",
          style: params.style || "",
          prompt: `Previous content: ${JSON.stringify(prevResult.content)}. User feedback: ${feedback}. Please refine based on this feedback.`,
          width: dimensions.width.toString(),
          height: dimensions.height.toString(),
        });
        
        if (response.content) {
          setResult({ content: response.content, description: response.description });
          await updateGeneration(
            refineTarget.id,
            { ...params, refineFeedback: feedback } as unknown as Json,
            { content: response.content, description: response.description } as unknown as Json
          );
          setCurrentGenerationId(refineTarget.id);
        }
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
    const resultData = generation.result as { content?: PamphletContent; description?: string; imageUrl?: string };
    if (resultData.content || resultData.imageUrl) {
      setResult(resultData);
      setCurrentGenerationId(generation.id);
      
      const params = generation.params as { 
        businessName?: string; 
        targetAudience?: string;
        style?: string; 
        prompt?: string;
        dimensionPreset?: string;
        customWidth?: string;
        customHeight?: string;
        mode?: PamphletMode;
      };
      setBusinessName(params.businessName || "");
      setTargetAudience(params.targetAudience || "");
      setStyle(params.style || "");
      setPrompt(params.prompt || "");
      setDimensionPreset(params.dimensionPreset || "letter");
      setCustomWidth(params.customWidth || "215.9");
      setCustomHeight(params.customHeight || "279.4");
      setPamphletMode(params.mode || "text");
    }
  };

  const downloadPDF = () => {
    if (!result?.content) return;
    
    const dimensions = getDimensions();
    const isLandscape = dimensions.width > dimensions.height;
    
    const pdf = new jsPDF({
      orientation: isLandscape ? "landscape" : "portrait",
      unit: "mm",
      format: [dimensions.width, dimensions.height],
    });

    const content = result.content;
    const margin = 15;
    const pageWidth = dimensions.width - margin * 2;
    let yPos = margin;

    // Set font
    pdf.setFont("helvetica");

    // Headline
    pdf.setFontSize(24);
    pdf.setTextColor(40, 40, 40);
    const headlineLines = pdf.splitTextToSize(content.headline, pageWidth);
    pdf.text(headlineLines, margin, yPos);
    yPos += headlineLines.length * 10 + 5;

    // Subheadline
    pdf.setFontSize(14);
    pdf.setTextColor(100, 100, 100);
    const subheadLines = pdf.splitTextToSize(content.subheadline, pageWidth);
    pdf.text(subheadLines, margin, yPos);
    yPos += subheadLines.length * 6 + 10;

    // Sections
    content.sections.forEach((section) => {
      if (yPos > dimensions.height - 50) {
        pdf.addPage();
        yPos = margin;
      }

      pdf.setFontSize(16);
      pdf.setTextColor(40, 40, 40);
      pdf.text(section.title, margin, yPos);
      yPos += 8;

      pdf.setFontSize(11);
      pdf.setTextColor(60, 60, 60);
      const sectionLines = pdf.splitTextToSize(section.content, pageWidth);
      pdf.text(sectionLines, margin, yPos);
      yPos += sectionLines.length * 5 + 8;
    });

    // Call to Action
    if (yPos > dimensions.height - 40) {
      pdf.addPage();
      yPos = margin;
    }
    
    pdf.setFontSize(14);
    pdf.setTextColor(66, 133, 244);
    const ctaLines = pdf.splitTextToSize(content.callToAction, pageWidth);
    pdf.text(ctaLines, margin, yPos);
    yPos += ctaLines.length * 6 + 10;

    // Contact Info
    pdf.setFontSize(10);
    pdf.setTextColor(100, 100, 100);
    const contactLines = pdf.splitTextToSize(content.contactInfo, pageWidth);
    pdf.text(contactLines, margin, yPos);

    pdf.save(`${businessName || "pamphlet"}-flyer.pdf`);
    toast.success("PDF downloaded!");
  };

  const downloadVisualPDF = async () => {
    if (!result?.imageUrl) return;
    
    try {
      const dimensions = getDimensions();
      const isLandscape = dimensions.width > dimensions.height;
      
      const pdf = new jsPDF({
        orientation: isLandscape ? "landscape" : "portrait",
        unit: "mm",
        format: [dimensions.width, dimensions.height],
      });

      // Create an image element to load the base64 data
      const img = new Image();
      img.src = result.imageUrl;
      
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
      });

      // Add image to PDF, filling the entire page
      pdf.addImage(img, "PNG", 0, 0, dimensions.width, dimensions.height);
      pdf.save(`${businessName || "pamphlet"}-visual.pdf`);
      toast.success("PDF downloaded!");
    } catch (error) {
      console.error("PDF download error:", error);
      toast.error("Failed to download PDF. Try downloading the image instead.");
    }
  };

  const downloadImage = () => {
    if (!result?.imageUrl) return;
    
    const link = document.createElement("a");
    link.href = result.imageUrl;
    link.download = `${businessName || "pamphlet"}-design.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Image downloaded!");
  };

  const renderHistoryPreview = (resultJson: Json) => {
    const resultData = resultJson as { content?: PamphletContent; imageUrl?: string };
    
    if (resultData.imageUrl) {
      return (
        <img 
          src={resultData.imageUrl} 
          alt="Pamphlet preview" 
          className="w-full h-16 object-cover rounded"
        />
      );
    }
    
    if (!resultData.content) return null;
    
    return (
      <div className="text-sm text-muted-foreground line-clamp-2">
        {resultData.content.headline}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <Label>Pamphlet Type</Label>
        <Tabs value={pamphletMode} onValueChange={(v) => setPamphletMode(v as PamphletMode)} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="visual" className="flex items-center gap-2">
              <ImageIcon className="w-4 h-4" />
              Visual Design
            </TabsTrigger>
            <TabsTrigger value="text" className="flex items-center gap-2">
              <Type className="w-4 h-4" />
              Text-Based
            </TabsTrigger>
          </TabsList>
        </Tabs>
        <p className="text-sm text-muted-foreground">
          {pamphletMode === "visual" 
            ? "AI will generate a fully designed pamphlet with graphics, images, and decorations."
            : "AI will generate structured text content that you can download as a clean PDF."}
        </p>
      </div>

      <div className="grid gap-4">
        <div className="space-y-2">
          <Label htmlFor="pamphlet-business">Business Name</Label>
          <Input
            id="pamphlet-business"
            placeholder="e.g., Sunshine Childcare Center"
            value={businessName}
            onChange={(e) => setBusinessName(e.target.value)}
          />
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="pamphlet-audience">Target Audience</Label>
          <Input
            id="pamphlet-audience"
            placeholder="e.g., working parents, new families in the community"
            value={targetAudience}
            onChange={(e) => setTargetAudience(e.target.value)}
          />
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="pamphlet-style">Design Style</Label>
          <Input
            id="pamphlet-style"
            placeholder="e.g., colorful and fun, professional and clean, warm and cozy"
            value={style}
            onChange={(e) => setStyle(e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="dimension-preset">Page Size</Label>
          <Select value={dimensionPreset} onValueChange={setDimensionPreset}>
            <SelectTrigger>
              <SelectValue placeholder="Select page size" />
            </SelectTrigger>
            <SelectContent>
              {DIMENSION_PRESETS.map((preset) => (
                <SelectItem key={preset.id} value={preset.id}>
                  {preset.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {dimensionPreset === "custom" && (
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="custom-width">Width (mm)</Label>
              <Input
                id="custom-width"
                type="number"
                placeholder="215.9"
                value={customWidth}
                onChange={(e) => setCustomWidth(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="custom-height">Height (mm)</Label>
              <Input
                id="custom-height"
                type="number"
                placeholder="279.4"
                value={customHeight}
                onChange={(e) => setCustomHeight(e.target.value)}
              />
            </div>
          </div>
        )}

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
        
        <div className="space-y-2">
          <Label htmlFor="pamphlet-details">
            {pamphletMode === "visual" ? "Design Details" : "Content Focus"}
          </Label>
          <Textarea
            id="pamphlet-details"
            placeholder={pamphletMode === "visual" 
              ? "Describe what you want in the design: images of children playing, colorful borders, decorative elements, etc."
              : "What should the pamphlet emphasize? (safety features, curriculum, hours, etc.)"}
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
            Generating Pamphlet...
          </>
        ) : (
          <>
            {pamphletMode === "visual" ? <ImageIcon className="w-4 h-4" /> : <FileText className="w-4 h-4" />}
            Generate {pamphletMode === "visual" ? "Visual" : "Text"} Pamphlet
          </>
        )}
      </Button>

      {/* Visual Pamphlet Result */}
      {result?.imageUrl && (
        <div className="mt-8 space-y-4">
          <div className="bg-card rounded-2xl p-4 border border-border">
            <img 
              src={result.imageUrl} 
              alt="Generated pamphlet design" 
              className="w-full rounded-lg"
            />
          </div>
          
          {result.description && (
            <p className="text-center text-muted-foreground text-sm">
              {result.description}
            </p>
          )}
          
          <Button
            onClick={() => setShowEditor(true)}
            variant="hero"
            size="lg"
            className="w-full"
          >
            <Edit className="w-4 h-4" />
            Edit in Canvas Editor
          </Button>
          
          <div className="flex gap-2">
            <Button
              onClick={downloadVisualPDF}
              variant="outline"
              size="lg"
              className="flex-1"
            >
              <Download className="w-4 h-4" />
              Download PDF
            </Button>
            <Button
              onClick={downloadImage}
              variant="outline"
              size="lg"
              className="flex-1"
            >
              <ImageIcon className="w-4 h-4" />
              Download Image
            </Button>
          </div>
        </div>
      )}

      {/* Text-Based Pamphlet Result */}
      {result?.content && !result?.imageUrl && (
        <div className="mt-8 space-y-4">
          <div className="bg-card rounded-2xl p-6 border border-border">
            <div className="space-y-4">
              <h2 className="text-2xl font-bold text-foreground">{result.content.headline}</h2>
              <p className="text-lg text-muted-foreground">{result.content.subheadline}</p>
              
              <div className="space-y-4 pt-4 border-t border-border">
                {result.content.sections.map((section, index) => (
                  <div key={index}>
                    <h3 className="font-semibold text-foreground">{section.title}</h3>
                    <p className="text-sm text-muted-foreground mt-1">{section.content}</p>
                  </div>
                ))}
              </div>
              
              <div className="pt-4 border-t border-border">
                <p className="text-primary font-medium">{result.content.callToAction}</p>
                <p className="text-sm text-muted-foreground mt-2">{result.content.contactInfo}</p>
              </div>
            </div>
          </div>
          
          {result.description && (
            <p className="text-center text-muted-foreground text-sm">
              {result.description}
            </p>
          )}
          
          <Button
            onClick={() => setShowEditor(true)}
            variant="hero"
            size="lg"
            className="w-full"
          >
            <Edit className="w-4 h-4" />
            Edit in Canvas Editor
          </Button>
          
          <Button
            onClick={downloadPDF}
            variant="outline"
            size="lg"
            className="w-full"
          >
            <Download className="w-4 h-4" />
            Download PDF
          </Button>
        </div>
      )}

      {/* Canvas Editor */}
      {showEditor && (
        <PamphletEditor
          initialImageUrl={result?.imageUrl}
          width={getDimensions().width}
          height={getDimensions().height}
          businessName={businessName}
          onClose={() => setShowEditor(false)}
        />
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

export default PamphletGenerator;
