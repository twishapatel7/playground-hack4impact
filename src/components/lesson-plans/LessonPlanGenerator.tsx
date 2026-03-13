import { useState } from "react";
import { Sparkles, ChevronDown, BookOpen, Clock, Users, Target, Package, ClipboardList, Heart, Lightbulb } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useGenerations } from "@/hooks/useGenerations";
import { toast } from "sonner";
import type { Json } from "@/integrations/supabase/types";

interface LessonPlanResult {
  title: string;
  ageGroup: string;
  duration: string;
  overview: string;
  learningObjectives: string[];
  materialsNeeded: string[];
  activities: {
    name: string;
    duration: string;
    description: string;
    type: string;
  }[];
  assessmentTips: string[];
  adaptations: {
    simplify: string;
    extend: string;
  };
  familyConnection: string;
}

const AGE_GROUPS = [
  { label: "Infant (0–1)", value: "Infant (0-1)" },
  { label: "Toddler (1–3)", value: "Toddler (1-3)" },
  { label: "Preschool (3–4)", value: "Preschool (3-4)" },
  { label: "Pre-K (4–5)", value: "Pre-K (4-5)" },
  { label: "Kindergarten (5–6)", value: "Kindergarten (5-6)" },
];

const DURATIONS = [
  { label: "Single Day", value: "Single Day" },
  { label: "Multi-Day", value: "Multi-Day" },
  { label: "1 Week", value: "1 Week" },
  { label: "2 Weeks", value: "2 Weeks" },
];

const ACTIVITY_TYPE_ICONS: Record<string, string> = {
  circle_time: "🔵",
  free_play: "🎮",
  art: "🎨",
  music: "🎵",
  outdoor: "🌳",
  snack: "🍎",
  transition: "➡️",
  story_time: "📖",
  sensory: "✋",
  math: "🔢",
  science: "🔬",
  literacy: "📝",
};

export default function LessonPlanGenerator() {
  const { user } = useAuth();
  const { saveGeneration } = useGenerations("lesson_plan");
  const [topic, setTopic] = useState("");
  const [ageGroup, setAgeGroup] = useState("");
  const [duration, setDuration] = useState("");
  const [description, setDescription] = useState("");
  const [learningStandards, setLearningStandards] = useState("");
  const [specialNeeds, setSpecialNeeds] = useState("");
  const [moreOpen, setMoreOpen] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [result, setResult] = useState<LessonPlanResult | null>(null);

  const handleGenerate = async () => {
    if (!topic.trim()) {
      toast.error("Please enter a lesson topic");
      return;
    }
    if (!ageGroup) {
      toast.error("Please select an age group");
      return;
    }
    if (!duration) {
      toast.error("Please select a lesson duration");
      return;
    }

    setIsGenerating(true);
    setResult(null);

    try {
      const { data, error } = await supabase.functions.invoke("marketing-ai", {
        body: {
          type: "lesson-plan",
          prompt: topic,
          ageGroup,
          duration,
          description,
          learningStandards,
          specialNeeds,
        },
      });

      if (error) throw error;

      // Parse the response
      const content = data?.content;
      if (!content) throw new Error("No content returned");

      let parsed: LessonPlanResult;
      if (typeof content === "string") {
        const jsonMatch = content.match(/\{[\s\S]*\}/);
        if (!jsonMatch) throw new Error("Invalid response format");
        parsed = JSON.parse(jsonMatch[0]);
      } else {
        parsed = content;
      }

      setResult(parsed);

      // Save to history
      if (user) {
        await saveGeneration(
          parsed.title || topic,
          { topic, ageGroup, duration, description, learningStandards, specialNeeds } as unknown as Json,
          parsed as unknown as Json
        );
      }
    } catch (err) {
      console.error("Generation error:", err);
      toast.error("Failed to generate lesson plan. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Form */}
      <div className="bg-card rounded-2xl p-8 tool-card">
        <div className="flex items-center gap-3 mb-2">
          <Sparkles className="w-6 h-6 text-accent" />
          <h2 className="text-xl font-bold text-foreground">Create a Lesson Plan</h2>
        </div>
        <p className="text-muted-foreground mb-6">
          Fill in the details below and let AI generate a complete, ready-to-use lesson plan.
        </p>

        <div className="space-y-5">
          {/* Topic */}
          <div className="space-y-2">
            <Label htmlFor="topic">Lesson Topic *</Label>
            <Input
              id="topic"
              placeholder="e.g., Colors & Shapes, Farm Animals, Weather..."
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
            />
          </div>

          {/* Age Group + Duration row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Age Group *</Label>
              <Select value={ageGroup} onValueChange={setAgeGroup}>
                <SelectTrigger>
                  <SelectValue placeholder="Select age group" />
                </SelectTrigger>
                <SelectContent>
                  {AGE_GROUPS.map((ag) => (
                    <SelectItem key={ag.value} value={ag.value}>
                      {ag.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Lesson Duration *</Label>
              <Select value={duration} onValueChange={setDuration}>
                <SelectTrigger>
                  <SelectValue placeholder="Select duration" />
                </SelectTrigger>
                <SelectContent>
                  {DURATIONS.map((d) => (
                    <SelectItem key={d.value} value={d.value}>
                      {d.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* More Options */}
          <Collapsible open={moreOpen} onOpenChange={setMoreOpen}>
            <CollapsibleTrigger className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
              <ChevronDown className={`w-4 h-4 transition-transform ${moreOpen ? "rotate-180" : ""}`} />
              More Options
            </CollapsibleTrigger>
            <CollapsibleContent className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label htmlFor="standards">Learning Standards Focus</Label>
                <Input
                  id="standards"
                  placeholder="e.g., NAEYC, Head Start ELOF, state standards..."
                  value={learningStandards}
                  onChange={(e) => setLearningStandards(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="special">Special Considerations</Label>
                <Input
                  id="special"
                  placeholder="e.g., ESL learners, sensory sensitivities..."
                  value={specialNeeds}
                  onChange={(e) => setSpecialNeeds(e.target.value)}
                />
              </div>
            </CollapsibleContent>
          </Collapsible>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description">Describe what you want students to learn</Label>
            <Textarea
              id="description"
              placeholder="Tell us more about your lesson goals, activities you'd like included, or any specific themes..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
            />
          </div>

          {/* Generate Button */}
          <Button
            variant="hero"
            size="lg"
            className="w-full"
            onClick={handleGenerate}
            disabled={isGenerating}
          >
            <Sparkles className="w-5 h-5" />
            {isGenerating ? "Generating..." : "Generate Lesson Plan"}
          </Button>
        </div>
      </div>

      {/* Result */}
      {result && (
        <div className="bg-card rounded-2xl p-8 tool-card space-y-6 animate-fade-in-up">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center shrink-0">
              <BookOpen className="w-6 h-6 text-accent" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-foreground">{result.title}</h2>
              <div className="flex flex-wrap gap-3 mt-2">
                <span className="inline-flex items-center gap-1 text-sm text-muted-foreground bg-secondary rounded-full px-3 py-1">
                  <Users className="w-3.5 h-3.5" /> {result.ageGroup}
                </span>
                <span className="inline-flex items-center gap-1 text-sm text-muted-foreground bg-secondary rounded-full px-3 py-1">
                  <Clock className="w-3.5 h-3.5" /> {result.duration}
                </span>
              </div>
            </div>
          </div>

          {/* Overview */}
          <div className="bg-secondary/50 rounded-xl p-5">
            <p className="text-foreground leading-relaxed">{result.overview}</p>
          </div>

          {/* Learning Objectives */}
          <div>
            <h3 className="flex items-center gap-2 text-lg font-semibold text-foreground mb-3">
              <Target className="w-5 h-5 text-primary" /> Learning Objectives
            </h3>
            <ul className="space-y-2">
              {result.learningObjectives?.map((obj, i) => (
                <li key={i} className="flex items-start gap-2 text-foreground">
                  <span className="text-primary mt-1">•</span> {obj}
                </li>
              ))}
            </ul>
          </div>

          {/* Materials */}
          <div>
            <h3 className="flex items-center gap-2 text-lg font-semibold text-foreground mb-3">
              <Package className="w-5 h-5 text-primary" /> Materials Needed
            </h3>
            <div className="flex flex-wrap gap-2">
              {result.materialsNeeded?.map((mat, i) => (
                <span key={i} className="bg-secondary text-foreground text-sm rounded-lg px-3 py-1.5">
                  {mat}
                </span>
              ))}
            </div>
          </div>

          {/* Activities */}
          <div>
            <h3 className="flex items-center gap-2 text-lg font-semibold text-foreground mb-3">
              <ClipboardList className="w-5 h-5 text-primary" /> Activities
            </h3>
            <div className="space-y-4">
              {result.activities?.map((activity, i) => (
                <div key={i} className="border border-border rounded-xl p-5">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-lg">{ACTIVITY_TYPE_ICONS[activity.type] || "📋"}</span>
                    <h4 className="font-semibold text-foreground">{activity.name}</h4>
                    <span className="ml-auto text-xs text-muted-foreground bg-secondary rounded-full px-2 py-0.5">
                      {activity.duration}
                    </span>
                  </div>
                  <p className="text-muted-foreground text-sm leading-relaxed">{activity.description}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Assessment */}
          <div>
            <h3 className="flex items-center gap-2 text-lg font-semibold text-foreground mb-3">
              <Lightbulb className="w-5 h-5 text-primary" /> Assessment Tips
            </h3>
            <ul className="space-y-2">
              {result.assessmentTips?.map((tip, i) => (
                <li key={i} className="flex items-start gap-2 text-muted-foreground text-sm">
                  <span className="text-accent mt-1">•</span> {tip}
                </li>
              ))}
            </ul>
          </div>

          {/* Adaptations */}
          {result.adaptations && (
            <div className="grid md:grid-cols-2 gap-4">
              <div className="bg-secondary/50 rounded-xl p-5">
                <h4 className="font-semibold text-foreground mb-2">Simplify</h4>
                <p className="text-sm text-muted-foreground">{result.adaptations.simplify}</p>
              </div>
              <div className="bg-secondary/50 rounded-xl p-5">
                <h4 className="font-semibold text-foreground mb-2">Extend</h4>
                <p className="text-sm text-muted-foreground">{result.adaptations.extend}</p>
              </div>
            </div>
          )}

          {/* Family Connection */}
          {result.familyConnection && (
            <div className="border border-accent/20 bg-accent/5 rounded-xl p-5">
              <h3 className="flex items-center gap-2 text-lg font-semibold text-foreground mb-2">
                <Heart className="w-5 h-5 text-accent" /> Family Connection
              </h3>
              <p className="text-muted-foreground text-sm">{result.familyConnection}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
