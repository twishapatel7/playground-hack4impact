import { Megaphone, BookOpen, Star } from "lucide-react";
import Header from "@/components/Header";
import ToolCard from "@/components/ToolCard";
import DecorativeElements from "@/components/DecorativeElements";

const Index = () => {
  return (
    <div className="min-h-screen hero-section relative overflow-hidden">
      {/* Decorative Elements */}
      <DecorativeElements />
      
      <Header />
      
      {/* Hero Section */}
      <main className="max-w-5xl mx-auto px-6 py-12 md:py-20">
        <div className="text-center space-y-6 animate-fade-in-up">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 bg-secondary rounded-full px-4 py-2 text-sm">
            <span className="text-muted-foreground">
              AI-powered tools for childcare professionals
            </span>
            <span className="text-primary">✨</span>
          </div>
          
          {/* Headline */}
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-foreground leading-tight max-w-4xl mx-auto">
            Child care AI tools that{" "}
            <span className="text-primary">educators love</span>
          </h1>
          
          {/* Subheadline */}
          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Save hours every week with intelligent tools designed specifically for 
            childcare workers. Create engaging content and lesson plans in seconds.
          </p>
          
          {/* Social Proof */}
          <div className="flex items-center justify-center gap-2 pt-4">
            <div className="flex items-center gap-0.5">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className="w-5 h-5 fill-accent text-accent" />
              ))}
            </div>
            <span className="font-semibold text-foreground">5 stars</span>
            <span className="text-muted-foreground">from childcare workers</span>
          </div>
        </div>
        
        {/* Tool Cards */}
        <div 
          className="grid md:grid-cols-2 gap-6 mt-16"
          style={{ animationDelay: "0.2s" }}
        >
          <ToolCard
            title="Marketing Helper"
            description="Create compelling social media posts, newsletters, and promotional content tailored for your childcare center. Engage parents and grow your community effortlessly."
            icon={Megaphone}
            href="/marketing"
            accentColor="primary"
          />
          
          <ToolCard
            title="Lesson Plan Generator"
            description="Generate age-appropriate lesson plans aligned with early learning standards. Customize activities, materials, and learning objectives in minutes."
            icon={BookOpen}
            href="/lesson-plans"
            accentColor="accent"
          />
        </div>
        
        {/* Bottom CTA */}
        <div className="text-center mt-16 text-muted-foreground text-sm">
          More AI tools coming soon • Built for busy educators
        </div>
      </main>
    </div>
  );
};

export default Index;
