const DecorativeElements = () => {
  return (
    <>
      {/* Top left decorative flowers */}
      <div className="absolute top-20 left-10 opacity-60 animate-float" style={{ animationDelay: "0s" }}>
        <svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="16" cy="16" r="6" fill="hsl(var(--accent))" />
          <circle cx="16" cy="6" r="4" fill="hsl(var(--primary))" />
          <circle cx="16" cy="26" r="4" fill="hsl(var(--primary))" />
          <circle cx="6" cy="16" r="4" fill="hsl(var(--primary))" />
          <circle cx="26" cy="16" r="4" fill="hsl(var(--primary))" />
        </svg>
      </div>
      
      <div className="absolute top-32 left-24 opacity-40 animate-float" style={{ animationDelay: "0.5s" }}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="12" cy="12" r="4" fill="hsl(var(--accent))" />
          <circle cx="12" cy="4" r="3" fill="hsl(var(--primary))" />
          <circle cx="12" cy="20" r="3" fill="hsl(var(--primary))" />
          <circle cx="4" cy="12" r="3" fill="hsl(var(--primary))" />
          <circle cx="20" cy="12" r="3" fill="hsl(var(--primary))" />
        </svg>
      </div>

      {/* Top right decorative flowers */}
      <div className="absolute top-16 right-16 opacity-60 animate-float" style={{ animationDelay: "0.3s" }}>
        <svg width="28" height="28" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="14" cy="14" r="5" fill="hsl(var(--primary))" />
          <circle cx="14" cy="5" r="3.5" fill="hsl(var(--accent))" />
          <circle cx="14" cy="23" r="3.5" fill="hsl(var(--accent))" />
          <circle cx="5" cy="14" r="3.5" fill="hsl(var(--accent))" />
          <circle cx="23" cy="14" r="3.5" fill="hsl(var(--accent))" />
        </svg>
      </div>
      
      <div className="absolute top-40 right-8 opacity-50 animate-float" style={{ animationDelay: "0.8s" }}>
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="10" cy="10" r="3" fill="hsl(var(--accent))" />
          <circle cx="10" cy="3" r="2.5" fill="hsl(var(--primary))" />
          <circle cx="10" cy="17" r="2.5" fill="hsl(var(--primary))" />
          <circle cx="3" cy="10" r="2.5" fill="hsl(var(--primary))" />
          <circle cx="17" cy="10" r="2.5" fill="hsl(var(--primary))" />
        </svg>
      </div>

      {/* Small accent dots scattered */}
      <div className="absolute top-48 left-16 w-3 h-3 rounded-full bg-accent/40 animate-float" style={{ animationDelay: "1s" }} />
      <div className="absolute top-24 right-32 w-2 h-2 rounded-full bg-primary/40 animate-float" style={{ animationDelay: "1.2s" }} />
      <div className="absolute top-36 left-40 w-2 h-2 rounded-full bg-primary/30 animate-float" style={{ animationDelay: "0.7s" }} />
    </>
  );
};

export default DecorativeElements;
