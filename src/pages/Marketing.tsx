import { useState } from "react";
import { ArrowLeft, Megaphone, Palette, Image, LayoutTemplate, LogIn, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import Header from "@/components/Header";
import ColorSchemeGenerator from "@/components/marketing/ColorSchemeGenerator";
import LogoGenerator from "@/components/marketing/LogoGenerator";
import FlyerEditor from "@/components/marketing/flyer-editor/FlyerEditor";
import AiFlyerGenerator from "@/components/marketing/AiFlyerGenerator";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";

const Marketing = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("color-scheme");
  const [flyerDocForEditor, setFlyerDocForEditor] = useState<any>(null);
  const { user } = useAuth();

  const handleGenerate = async (type: string, params: Record<string, string>) => {
    setIsLoading(true);
    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/marketing-ai`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          },
          body: JSON.stringify({ type, ...params }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        if (response.status === 429) {
          toast.error("Rate limit exceeded. Please wait a moment and try again.");
          throw new Error("Rate limited");
        }
        if (response.status === 402) {
          toast.error("Usage limit reached. Please add credits to continue.");
          throw new Error("Credits exhausted");
        }
        throw new Error(errorData.error || "Generation failed");
      }

      const data = await response.json();
      toast.success("Generated successfully!");
      return data;
    } catch (error) {
      if (error instanceof Error && !["Rate limited", "Credits exhausted"].includes(error.message)) {
        toast.error(error.message || "Failed to generate. Please try again.");
      }
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen hero-section">
      <Header />
      
      <main className="max-w-4xl mx-auto px-3 sm:px-6 py-6 sm:py-12">
        <Link 
          to="/" 
          className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-6 sm:mb-8"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Home
        </Link>
        
        <div className="bg-card rounded-2xl p-4 sm:p-8 md:p-12 tool-card">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 mb-6 sm:mb-8">
            <div className="flex items-center gap-3 sm:gap-4">
              <div className="w-10 h-10 sm:w-14 sm:h-14 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                <Megaphone className="w-5 h-5 sm:w-7 sm:h-7 text-primary" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-foreground">Marketing Helper</h1>
                <p className="text-sm sm:text-base text-muted-foreground">AI-powered marketing materials</p>
              </div>
            </div>
            
            {!user && (
              <Link to="/auth">
                <Button variant="outline" size="sm" className="gap-2">
                  <LogIn className="w-4 h-4" />
                  <span className="hidden sm:inline">Sign in to save</span>
                  <span className="sm:hidden">Sign in</span>
                </Button>
              </Link>
            )}
          </div>
          
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-4 mb-6 sm:mb-8 h-auto">
              <TabsTrigger value="color-scheme" className="flex items-center gap-2">
                <Palette className="w-4 h-4" />
                <span className="hidden sm:inline">Color Scheme</span>
                <span className="sm:hidden">Colors</span>
              </TabsTrigger>
              <TabsTrigger value="logo" className="flex items-center gap-2">
                <Image className="w-4 h-4" />
                Logo
              </TabsTrigger>
              <TabsTrigger value="flyer" className="flex items-center gap-2">
                <LayoutTemplate className="w-4 h-4" />
                <span className="hidden sm:inline">Flyer Editor</span>
                <span className="sm:hidden">Flyer</span>
              </TabsTrigger>
              <TabsTrigger value="ai-flyer" className="flex items-center gap-2">
                <Sparkles className="w-4 h-4" />
                <span className="hidden sm:inline">AI Flyer</span>
                <span className="sm:hidden">AI</span>
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="color-scheme">
              <ColorSchemeGenerator onGenerate={handleGenerate} isLoading={isLoading} />
            </TabsContent>
            
            <TabsContent value="logo">
              <LogoGenerator onGenerate={handleGenerate} isLoading={isLoading} />
            </TabsContent>
            
            <TabsContent value="flyer">
              <FlyerEditor initialDocument={flyerDocForEditor} onSave={undefined} onGenerate={handleGenerate} isGenerating={isLoading} />
            </TabsContent>

            <TabsContent value="ai-flyer">
              <AiFlyerGenerator onGenerate={handleGenerate} isLoading={isLoading} onOpenInEditor={(doc) => { setFlyerDocForEditor(doc); setActiveTab("flyer"); }} />
            </TabsContent>
          </Tabs>
        </div>
      </main>
    </div>
  );
};

export default Marketing;
