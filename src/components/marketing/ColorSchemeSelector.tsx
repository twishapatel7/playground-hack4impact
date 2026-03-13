import { useState, useEffect } from "react";
import { Palette, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useAuth } from "@/hooks/useAuth";
import { useGenerations, Generation } from "@/hooks/useGenerations";

interface ColorItem {
  name: string;
  hex: string;
  usage: string;
}

export interface ColorScheme {
  name: string;
  description: string;
  colors: ColorItem[];
}

interface ColorSchemeSelectorProps {
  onSelect: (colors: ColorItem[]) => void;
  selectedScheme: ColorScheme | null;
}

const ColorSchemeSelector = ({ onSelect, selectedScheme }: ColorSchemeSelectorProps) => {
  const { user } = useAuth();
  const { generations, isLoading } = useGenerations("color_scheme");
  const [isOpen, setIsOpen] = useState(false);

  const handleSelect = (generation: Generation) => {
    const result = generation.result as { colorScheme?: ColorScheme };
    if (result.colorScheme?.colors) {
      onSelect(result.colorScheme.colors);
    }
    setIsOpen(false);
  };

  if (!user || generations.length === 0) {
    return null;
  }

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" className="w-full justify-between">
          <div className="flex items-center gap-2">
            <Palette className="w-4 h-4" />
            {selectedScheme ? (
              <div className="flex items-center gap-2">
                <span className="truncate">{selectedScheme.name}</span>
                <div className="flex gap-0.5">
                  {selectedScheme.colors.slice(0, 4).map((color, i) => (
                    <div
                      key={i}
                      className="w-3 h-3 rounded-full border border-border"
                      style={{ backgroundColor: color.hex }}
                    />
                  ))}
                </div>
              </div>
            ) : (
              "Use a saved color scheme"
            )}
          </div>
          <ChevronDown className="w-4 h-4 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-2" align="start">
        <div className="space-y-1">
          <p className="text-sm font-medium px-2 py-1.5 text-muted-foreground">
            Your Color Schemes
          </p>
          {isLoading ? (
            <p className="text-sm text-muted-foreground px-2 py-3">Loading...</p>
          ) : (
            generations.map((generation) => {
              const result = generation.result as { colorScheme?: ColorScheme };
              if (!result.colorScheme) return null;
              
              return (
                <button
                  key={generation.id}
                  onClick={() => handleSelect(generation)}
                  className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-accent transition-colors text-left"
                >
                  <div className="flex gap-0.5">
                    {result.colorScheme.colors.slice(0, 5).map((color, i) => (
                      <div
                        key={i}
                        className="w-5 h-5 rounded-full border border-border"
                        style={{ backgroundColor: color.hex }}
                      />
                    ))}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{result.colorScheme.name}</p>
                    <p className="text-xs text-muted-foreground truncate">
                      {result.colorScheme.description}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
};

export default ColorSchemeSelector;
