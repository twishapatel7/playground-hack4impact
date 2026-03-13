import { Link } from "react-router-dom";
import { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ToolCardProps {
  title: string;
  description: string;
  icon: LucideIcon;
  href: string;
  accentColor: "primary" | "accent";
}

const ToolCard = ({ title, description, icon: Icon, href, accentColor }: ToolCardProps) => {
  return (
    <div className="tool-card bg-card rounded-2xl p-8 flex flex-col items-start gap-6">
      <div 
        className={`w-14 h-14 rounded-xl flex items-center justify-center ${
          accentColor === "primary" 
            ? "bg-primary/10 text-primary" 
            : "bg-accent/10 text-accent"
        }`}
      >
        <Icon className="w-7 h-7" />
      </div>
      
      <div className="space-y-2">
        <h3 className="text-xl font-bold text-foreground">{title}</h3>
        <p className="text-muted-foreground leading-relaxed">{description}</p>
      </div>
      
      <Button asChild variant="hero" size="lg" className="mt-auto">
        <Link to={href}>Get Started</Link>
      </Button>
    </div>
  );
};

export default ToolCard;
