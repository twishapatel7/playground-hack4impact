import { ArrowLeft, BookOpen, PenLine, LayoutGrid } from "lucide-react";
import { Link } from "react-router-dom";
import Header from "@/components/Header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import LessonPlanGenerator from "@/components/lesson-plans/LessonPlanGenerator";
import SavedLessonPlans from "@/components/lesson-plans/SavedLessonPlans";

const LessonPlans = () => {
  return (
    <div className="min-h-screen hero-section">
      <Header />
      
      <main className="max-w-4xl mx-auto px-6 py-12">
        <Link 
          to="/" 
          className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-8"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Home
        </Link>
        
        <div className="flex items-center gap-4 mb-8">
          <div className="w-14 h-14 rounded-xl bg-accent/10 flex items-center justify-center">
            <BookOpen className="w-7 h-7 text-accent" />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-foreground">Lesson Plan Generator</h1>
            <p className="text-muted-foreground">Create age-appropriate lesson plans in seconds</p>
          </div>
        </div>

        <Tabs defaultValue="create" className="space-y-6">
          <TabsList>
            <TabsTrigger value="create" className="gap-2">
              <PenLine className="w-4 h-4" /> Create New
            </TabsTrigger>
            <TabsTrigger value="saved" className="gap-2">
              <LayoutGrid className="w-4 h-4" /> Saved Plans
            </TabsTrigger>
          </TabsList>

          <TabsContent value="create">
            <LessonPlanGenerator />
          </TabsContent>

          <TabsContent value="saved">
            <SavedLessonPlans />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default LessonPlans;
