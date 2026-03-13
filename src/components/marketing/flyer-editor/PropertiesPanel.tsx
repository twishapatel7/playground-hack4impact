import type { FlyerElement } from "./types";
import { FONT_OPTIONS } from "./types";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlignLeft, AlignCenter, AlignRight, Bold, X, Crop, ChevronsUp, ChevronUp, ChevronDown, ChevronsDown } from "lucide-react";

interface Props {
  element: FlyerElement;
  onUpdate: (id: string, updates: Partial<FlyerElement>) => void;
  onClose: () => void;
  onCrop?: () => void;
  onMoveToFront?: (id: string) => void;
  onMoveToBack?: (id: string) => void;
  onMoveForward?: (id: string) => void;
  onMoveBackward?: (id: string) => void;
}

export default function PropertiesPanel({ element, onUpdate, onClose, onCrop, onMoveToFront, onMoveToBack, onMoveForward, onMoveBackward }: Props) {
  const id = element.id;

  return (
    <div className="w-full sm:w-64 border-t sm:border-t-0 sm:border-l border-border bg-card p-3 sm:p-4 space-y-3 sm:space-y-4 overflow-y-auto flex-shrink-0 max-h-[200px] sm:max-h-none">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-foreground">Properties</h3>
        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={onClose}>
          <X className="w-4 h-4" />
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">X</Label>
          <Input type="number" value={Math.round(element.x)} onChange={(e) => onUpdate(id, { x: +e.target.value })} className="h-8 text-xs" />
        </div>
        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">Y</Label>
          <Input type="number" value={Math.round(element.y)} onChange={(e) => onUpdate(id, { y: +e.target.value })} className="h-8 text-xs" />
        </div>
        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">W</Label>
          <Input type="number" value={Math.round(element.width)} onChange={(e) => onUpdate(id, { width: Math.max(20, +e.target.value) })} className="h-8 text-xs" />
        </div>
        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">H</Label>
          <Input type="number" value={Math.round(element.height)} onChange={(e) => onUpdate(id, { height: Math.max(20, +e.target.value) })} className="h-8 text-xs" />
        </div>
      </div>

      {/* Layer ordering */}
      <div className="space-y-1">
        <Label className="text-xs text-muted-foreground">Layer Order</Label>
        <div className="flex gap-1 flex-wrap">
          <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => onMoveToFront?.(id)} title="Move to front">
            <ChevronsUp className="w-3.5 h-3.5" />
          </Button>
          <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => onMoveForward?.(id)} title="Move forward">
            <ChevronUp className="w-3.5 h-3.5" />
          </Button>
          <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => onMoveBackward?.(id)} title="Move backward">
            <ChevronDown className="w-3.5 h-3.5" />
          </Button>
          <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => onMoveToBack?.(id)} title="Move to back">
            <ChevronsDown className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>

      {element.type === "image" && onCrop && (
        <Button variant="outline" size="sm" onClick={onCrop} className="w-full gap-1.5">
          <Crop className="w-4 h-4" /> Crop Image
        </Button>
      )}

      {(element.type === "shape" || element.type === "image") && (
        <>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Background Color</Label>
            <div className="flex gap-2 items-center">
              <input type="color" value={element.backgroundColor ?? "#3b82f6"} onChange={(e) => onUpdate(id, { backgroundColor: e.target.value })} className="w-8 h-8 rounded border border-border cursor-pointer" />
              <span className="text-xs text-muted-foreground">{element.backgroundColor}</span>
            </div>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Border Radius</Label>
            <Input type="number" value={element.borderRadius ?? 0} onChange={(e) => onUpdate(id, { borderRadius: Math.max(0, +e.target.value) })} className="h-8 text-xs" />
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Opacity</Label>
            <Input type="number" step="0.1" min="0" max="1" value={element.opacity ?? 1} onChange={(e) => onUpdate(id, { opacity: Math.min(1, Math.max(0, +e.target.value)) })} className="h-8 text-xs" />
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Rotation (deg)</Label>
            <Input type="number" value={element.rotation ?? 0} onChange={(e) => onUpdate(id, { rotation: +e.target.value })} className="h-8 text-xs" />
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Z-Index</Label>
            <Input type="number" value={element.zIndex ?? 0} onChange={(e) => onUpdate(id, { zIndex: +e.target.value })} className="h-8 text-xs" />
          </div>
        </>
      )}

      {element.type === "text" && (
        <>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Font Family</Label>
            <Select
              value={element.fontFamily || FONT_OPTIONS[0].value}
              onValueChange={(val) => onUpdate(id, { fontFamily: val })}
            >
              <SelectTrigger className="h-8 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FONT_OPTIONS.map((f) => (
                  <SelectItem key={f.value} value={f.value}>
                    <span style={{ fontFamily: f.value }}>{f.label}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Font Size</Label>
            <Input type="number" value={element.fontSize ?? 16} onChange={(e) => onUpdate(id, { fontSize: Math.max(8, +e.target.value) })} className="h-8 text-xs" />
          </div>

          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Color</Label>
            <div className="flex gap-2 items-center">
              <input type="color" value={element.color ?? "#333333"} onChange={(e) => onUpdate(id, { color: e.target.value })} className="w-8 h-8 rounded border border-border cursor-pointer" />
              <span className="text-xs text-muted-foreground">{element.color}</span>
            </div>
          </div>

          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Style</Label>
            <div className="flex gap-1 flex-wrap">
              <Button
                variant={element.fontWeight === "bold" ? "default" : "outline"}
                size="icon"
                className="h-8 w-8"
                onClick={() => onUpdate(id, { fontWeight: element.fontWeight === "bold" ? "normal" : "bold" })}
              >
                <Bold className="w-3.5 h-3.5" />
              </Button>
              <Button
                variant={element.textAlign === "left" ? "default" : "outline"}
                size="icon"
                className="h-8 w-8"
                onClick={() => onUpdate(id, { textAlign: "left" })}
              >
                <AlignLeft className="w-3.5 h-3.5" />
              </Button>
              <Button
                variant={element.textAlign === "center" ? "default" : "outline"}
                size="icon"
                className="h-8 w-8"
                onClick={() => onUpdate(id, { textAlign: "center" })}
              >
                <AlignCenter className="w-3.5 h-3.5" />
              </Button>
              <Button
                variant={element.textAlign === "right" ? "default" : "outline"}
                size="icon"
                className="h-8 w-8"
                onClick={() => onUpdate(id, { textAlign: "right" })}
              >
                <AlignRight className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
