import { Link } from "react-router-dom";
import { Sparkles } from "lucide-react";

const Header = () => {
  return (
    <header className="w-full py-4 px-6 md:px-12">
      <nav className="max-w-6xl mx-auto flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
            <Sparkles className="w-5 h-5 text-primary-foreground" />
          </div>
          <span className="text-xl font-bold text-foreground">CareAI</span>
        </Link>
        
        <div className="flex items-center gap-4">
          <Link 
            to="/marketing" 
            className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            Marketing
          </Link>
          <Link 
            to="/lesson-plans" 
            className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            Lesson Plans
          </Link>
        </div>
      </nav>
    </header>
  );
};

export default Header;
