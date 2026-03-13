import { useState, useRef, useCallback, useEffect } from "react";
import { 
  Move, Type, Image as ImageIcon, Square, Circle, 
  Trash2, Copy, Undo, Redo, Download, Plus, Minus,
  AlignLeft, AlignCenter, AlignRight, Bold, Italic
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { toast } from "sonner";
import jsPDF from "jspdf";

interface CanvasElement {
  id: string;
  type: "text" | "image" | "shape";
  x: number;
  y: number;
  width: number;
  height: number;
  content?: string;
  fontSize?: number;
  fontFamily?: string;
  fontWeight?: string;
  fontStyle?: string;
  textAlign?: "left" | "center" | "right";
  color?: string;
  backgroundColor?: string;
  borderColor?: string;
  borderWidth?: number;
  borderRadius?: number;
  imageUrl?: string;
  shapeType?: "rectangle" | "circle";
  rotation?: number;
}

interface PamphletEditorProps {
  initialImageUrl?: string;
  width: number;
  height: number;
  businessName?: string;
  onClose: () => void;
}

const DEFAULT_ELEMENTS: CanvasElement[] = [
  {
    id: "heading-1",
    type: "text",
    x: 50,
    y: 40,
    width: 400,
    height: 50,
    content: "Your Business Name",
    fontSize: 32,
    fontFamily: "Arial",
    fontWeight: "bold",
    textAlign: "center",
    color: "#1a1a1a",
  },
  {
    id: "subheading-1",
    type: "text",
    x: 50,
    y: 100,
    width: 400,
    height: 30,
    content: "Your tagline goes here",
    fontSize: 18,
    fontFamily: "Arial",
    fontWeight: "normal",
    textAlign: "center",
    color: "#666666",
  },
  {
    id: "body-1",
    type: "text",
    x: 50,
    y: 160,
    width: 400,
    height: 120,
    content: "Add your main content here. Describe your services, programs, and what makes your childcare center special. Click to edit this text.",
    fontSize: 14,
    fontFamily: "Arial",
    fontWeight: "normal",
    textAlign: "left",
    color: "#333333",
  },
  {
    id: "cta-1",
    type: "text",
    x: 50,
    y: 300,
    width: 400,
    height: 40,
    content: "Call us today! (555) 123-4567",
    fontSize: 20,
    fontFamily: "Arial",
    fontWeight: "bold",
    textAlign: "center",
    color: "#2563eb",
  },
];

const PamphletEditor = ({ 
  initialImageUrl, 
  width: docWidth, 
  height: docHeight, 
  businessName,
  onClose 
}: PamphletEditorProps) => {
  const canvasRef = useRef<HTMLDivElement>(null);
  const [elements, setElements] = useState<CanvasElement[]>(() => {
    const initial = [...DEFAULT_ELEMENTS];
    if (businessName) {
      initial[0].content = businessName;
    }
    return initial;
  });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [resizeHandle, setResizeHandle] = useState<string | null>(null);
  const [history, setHistory] = useState<CanvasElement[][]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [zoom, setZoom] = useState(100);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [backgroundImage, setBackgroundImage] = useState<string | null>(initialImageUrl || null);

  // Scale factor for display (mm to pixels at 96 DPI)
  const scaleFactor = (96 / 25.4) * (zoom / 100);
  const displayWidth = docWidth * scaleFactor;
  const displayHeight = docHeight * scaleFactor;

  const selectedElement = elements.find(e => e.id === selectedId);

  const saveToHistory = useCallback((newElements: CanvasElement[]) => {
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(JSON.parse(JSON.stringify(newElements)));
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
  }, [history, historyIndex]);

  const undo = () => {
    if (historyIndex > 0) {
      setHistoryIndex(historyIndex - 1);
      setElements(JSON.parse(JSON.stringify(history[historyIndex - 1])));
    }
  };

  const redo = () => {
    if (historyIndex < history.length - 1) {
      setHistoryIndex(historyIndex + 1);
      setElements(JSON.parse(JSON.stringify(history[historyIndex + 1])));
    }
  };

  const addElement = (type: "text" | "shape", shapeType?: "rectangle" | "circle") => {
    const newElement: CanvasElement = {
      id: `${type}-${Date.now()}`,
      type,
      x: 100,
      y: 200,
      width: type === "text" ? 200 : 100,
      height: type === "text" ? 40 : 100,
      content: type === "text" ? "New text" : undefined,
      fontSize: 16,
      fontFamily: "Arial",
      fontWeight: "normal",
      textAlign: "left",
      color: type === "text" ? "#333333" : undefined,
      backgroundColor: type === "shape" ? "#4F46E5" : undefined,
      shapeType: shapeType,
      borderRadius: shapeType === "circle" ? 50 : 0,
    };
    const newElements = [...elements, newElement];
    setElements(newElements);
    saveToHistory(newElements);
    setSelectedId(newElement.id);
  };

  const addImage = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
          const newElement: CanvasElement = {
            id: `image-${Date.now()}`,
            type: "image",
            x: 100,
            y: 200,
            width: 150,
            height: 150,
            imageUrl: event.target?.result as string,
          };
          const newElements = [...elements, newElement];
          setElements(newElements);
          saveToHistory(newElements);
          setSelectedId(newElement.id);
        };
        reader.readAsDataURL(file);
      }
    };
    input.click();
  };

  const duplicateSelected = () => {
    if (!selectedElement) return;
    const newElement = {
      ...selectedElement,
      id: `${selectedElement.type}-${Date.now()}`,
      x: selectedElement.x + 20,
      y: selectedElement.y + 20,
    };
    const newElements = [...elements, newElement];
    setElements(newElements);
    saveToHistory(newElements);
    setSelectedId(newElement.id);
  };

  const deleteSelected = () => {
    if (!selectedId) return;
    const newElements = elements.filter(e => e.id !== selectedId);
    setElements(newElements);
    saveToHistory(newElements);
    setSelectedId(null);
  };

  const updateElement = (id: string, updates: Partial<CanvasElement>) => {
    const newElements = elements.map(e => 
      e.id === id ? { ...e, ...updates } : e
    );
    setElements(newElements);
  };

  const handleMouseDown = (e: React.MouseEvent, elementId: string) => {
    e.stopPropagation();
    if (editingTextId) return;
    
    const element = elements.find(el => el.id === elementId);
    if (!element) return;

    setSelectedId(elementId);
    setIsDragging(true);
    
    const rect = (e.target as HTMLElement).getBoundingClientRect();
    setDragOffset({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  };

  const handleResizeStart = (e: React.MouseEvent, handle: string) => {
    e.stopPropagation();
    setIsResizing(true);
    setResizeHandle(handle);
  };

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!canvasRef.current) return;
    const canvasRect = canvasRef.current.getBoundingClientRect();

    if (isDragging && selectedId) {
      const element = elements.find(el => el.id === selectedId);
      if (!element) return;

      const newX = Math.max(0, Math.min(
        (e.clientX - canvasRect.left - dragOffset.x) / scaleFactor * (100 / zoom) * zoom,
        docWidth - element.width
      ));
      const newY = Math.max(0, Math.min(
        (e.clientY - canvasRect.top - dragOffset.y) / scaleFactor * (100 / zoom) * zoom,
        docHeight - element.height
      ));

      updateElement(selectedId, { x: newX / scaleFactor * (96 / 25.4), y: newY / scaleFactor * (96 / 25.4) });
    }

    if (isResizing && selectedId && resizeHandle) {
      const element = elements.find(el => el.id === selectedId);
      if (!element) return;

      const mouseX = (e.clientX - canvasRect.left) / scaleFactor;
      const mouseY = (e.clientY - canvasRect.top) / scaleFactor;

      let updates: Partial<CanvasElement> = {};

      if (resizeHandle.includes("e")) {
        updates.width = Math.max(20, mouseX - element.x);
      }
      if (resizeHandle.includes("w")) {
        const newWidth = element.x + element.width - mouseX;
        if (newWidth > 20) {
          updates.x = mouseX;
          updates.width = newWidth;
        }
      }
      if (resizeHandle.includes("s")) {
        updates.height = Math.max(20, mouseY - element.y);
      }
      if (resizeHandle.includes("n")) {
        const newHeight = element.y + element.height - mouseY;
        if (newHeight > 20) {
          updates.y = mouseY;
          updates.height = newHeight;
        }
      }

      updateElement(selectedId, updates);
    }
  }, [isDragging, isResizing, selectedId, dragOffset, elements, scaleFactor, resizeHandle, docWidth, docHeight, zoom]);

  const handleMouseUp = useCallback(() => {
    if (isDragging || isResizing) {
      saveToHistory(elements);
    }
    setIsDragging(false);
    setIsResizing(false);
    setResizeHandle(null);
  }, [isDragging, isResizing, elements, saveToHistory]);

  useEffect(() => {
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [handleMouseMove, handleMouseUp]);

  const handleDoubleClick = (elementId: string) => {
    const element = elements.find(e => e.id === elementId);
    if (element?.type === "text") {
      setEditingTextId(elementId);
    }
  };

  const handleTextBlur = () => {
    if (editingTextId) {
      saveToHistory(elements);
      setEditingTextId(null);
    }
  };

  const downloadPDF = async () => {
    try {
      const isLandscape = docWidth > docHeight;
      const pdf = new jsPDF({
        orientation: isLandscape ? "landscape" : "portrait",
        unit: "mm",
        format: [docWidth, docHeight],
      });

      // Add background image if exists
      if (backgroundImage) {
        const img = new Image();
        img.src = backgroundImage;
        await new Promise((resolve, reject) => {
          img.onload = resolve;
          img.onerror = reject;
        });
        pdf.addImage(img, "PNG", 0, 0, docWidth, docHeight);
      }

      // Convert pixel positions to mm
      const pxToMm = (px: number) => px * (25.4 / 96);

      // Add each element
      for (const element of elements) {
        const x = pxToMm(element.x);
        const y = pxToMm(element.y);
        const w = pxToMm(element.width);
        const h = pxToMm(element.height);

        if (element.type === "text" && element.content) {
          pdf.setFontSize(element.fontSize || 16);
          pdf.setTextColor(element.color || "#000000");
          
          if (element.fontWeight === "bold") {
            pdf.setFont("helvetica", "bold");
          } else if (element.fontStyle === "italic") {
            pdf.setFont("helvetica", "italic");
          } else {
            pdf.setFont("helvetica", "normal");
          }

          const lines = pdf.splitTextToSize(element.content, w);
          let textX = x;
          if (element.textAlign === "center") {
            textX = x + w / 2;
          } else if (element.textAlign === "right") {
            textX = x + w;
          }
          
          pdf.text(lines, textX, y + (element.fontSize || 16) * 0.35, {
            align: element.textAlign || "left",
            maxWidth: w,
          });
        } else if (element.type === "shape") {
          if (element.backgroundColor) {
            const color = element.backgroundColor;
            const r = parseInt(color.slice(1, 3), 16);
            const g = parseInt(color.slice(3, 5), 16);
            const b = parseInt(color.slice(5, 7), 16);
            pdf.setFillColor(r, g, b);
          }
          
          if (element.shapeType === "circle" || element.borderRadius === 50) {
            pdf.circle(x + w / 2, y + h / 2, Math.min(w, h) / 2, "F");
          } else {
            pdf.rect(x, y, w, h, "F");
          }
        } else if (element.type === "image" && element.imageUrl) {
          try {
            const img = new Image();
            img.src = element.imageUrl;
            await new Promise((resolve, reject) => {
              img.onload = resolve;
              img.onerror = reject;
            });
            pdf.addImage(img, "PNG", x, y, w, h);
          } catch (imgError) {
            console.error("Failed to add image to PDF:", imgError);
          }
        }
      }

      pdf.save(`${businessName || "pamphlet"}-edited.pdf`);
      toast.success("PDF downloaded!");
    } catch (error) {
      console.error("PDF export error:", error);
      toast.error("Failed to export PDF. Please try again.");
    }
  };

  const renderElement = (element: CanvasElement) => {
    const isSelected = selectedId === element.id;
    const isEditing = editingTextId === element.id;

    const style: React.CSSProperties = {
      position: "absolute",
      left: element.x * scaleFactor,
      top: element.y * scaleFactor,
      width: element.width * scaleFactor,
      height: element.height * scaleFactor,
      cursor: isDragging ? "grabbing" : "grab",
      outline: isSelected ? "2px solid hsl(var(--primary))" : "none",
      outlineOffset: "2px",
    };

    if (element.type === "text") {
      return (
        <div
          key={element.id}
          style={{
            ...style,
            fontSize: (element.fontSize || 16) * scaleFactor / (96 / 25.4),
            fontFamily: element.fontFamily,
            fontWeight: element.fontWeight as any,
            fontStyle: element.fontStyle,
            textAlign: element.textAlign,
            color: element.color,
            backgroundColor: element.backgroundColor,
            display: "flex",
            alignItems: "flex-start",
            justifyContent: element.textAlign === "center" ? "center" : element.textAlign === "right" ? "flex-end" : "flex-start",
            overflow: "hidden",
            wordBreak: "break-word",
          }}
          onMouseDown={(e) => handleMouseDown(e, element.id)}
          onDoubleClick={() => handleDoubleClick(element.id)}
        >
          {isEditing ? (
            <textarea
              value={element.content || ""}
              onChange={(e) => updateElement(element.id, { content: e.target.value })}
              onBlur={handleTextBlur}
              autoFocus
              style={{
                width: "100%",
                height: "100%",
                fontSize: "inherit",
                fontFamily: "inherit",
                fontWeight: "inherit",
                fontStyle: "inherit",
                textAlign: element.textAlign,
                color: "inherit",
                background: "transparent",
                border: "none",
                outline: "none",
                resize: "none",
                padding: 0,
              }}
            />
          ) : (
            <span>{element.content}</span>
          )}
          {isSelected && !isEditing && <ResizeHandles onResizeStart={handleResizeStart} />}
        </div>
      );
    }

    if (element.type === "shape") {
      return (
        <div
          key={element.id}
          style={{
            ...style,
            backgroundColor: element.backgroundColor,
            borderRadius: element.shapeType === "circle" ? "50%" : element.borderRadius || 0,
            border: element.borderWidth ? `${element.borderWidth}px solid ${element.borderColor}` : undefined,
          }}
          onMouseDown={(e) => handleMouseDown(e, element.id)}
        >
          {isSelected && <ResizeHandles onResizeStart={handleResizeStart} />}
        </div>
      );
    }

    if (element.type === "image") {
      return (
        <div
          key={element.id}
          style={style}
          onMouseDown={(e) => handleMouseDown(e, element.id)}
        >
          <img
            src={element.imageUrl}
            alt=""
            style={{ width: "100%", height: "100%", objectFit: "cover", pointerEvents: "none" }}
          />
          {isSelected && <ResizeHandles onResizeStart={handleResizeStart} />}
        </div>
      );
    }

    return null;
  };

  return (
    <div className="fixed inset-0 bg-background z-50 flex flex-col">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-border bg-card">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={onClose}>
            ← Back
          </Button>
          <div className="h-6 w-px bg-border" />
          <Button variant="ghost" size="icon" onClick={() => addElement("text")} title="Add Text">
            <Type className="w-4 h-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => addElement("shape", "rectangle")} title="Add Rectangle">
            <Square className="w-4 h-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => addElement("shape", "circle")} title="Add Circle">
            <Circle className="w-4 h-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={addImage} title="Add Image">
            <ImageIcon className="w-4 h-4" />
          </Button>
          <div className="h-6 w-px bg-border" />
          <Button variant="ghost" size="icon" onClick={undo} disabled={historyIndex <= 0} title="Undo">
            <Undo className="w-4 h-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={redo} disabled={historyIndex >= history.length - 1} title="Redo">
            <Redo className="w-4 h-4" />
          </Button>
          <div className="h-6 w-px bg-border" />
          <Button variant="ghost" size="icon" onClick={duplicateSelected} disabled={!selectedId} title="Duplicate">
            <Copy className="w-4 h-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={deleteSelected} disabled={!selectedId} title="Delete">
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={() => setZoom(Math.max(25, zoom - 25))}>
              <Minus className="w-4 h-4" />
            </Button>
            <span className="text-sm w-12 text-center">{zoom}%</span>
            <Button variant="ghost" size="icon" onClick={() => setZoom(Math.min(200, zoom + 25))}>
              <Plus className="w-4 h-4" />
            </Button>
          </div>
          <Button onClick={downloadPDF} variant="hero" size="sm">
            <Download className="w-4 h-4 mr-2" />
            Export PDF
          </Button>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Canvas Area */}
        <div className="flex-1 overflow-auto bg-muted/50 p-8 flex items-start justify-center">
          <div
            ref={canvasRef}
            className="relative bg-white shadow-xl"
            style={{
              width: displayWidth,
              height: displayHeight,
              minWidth: displayWidth,
              minHeight: displayHeight,
            }}
            onClick={() => {
              if (!isDragging && !isResizing) {
                setSelectedId(null);
                setEditingTextId(null);
              }
            }}
          >
            {backgroundImage && (
              <img
                src={backgroundImage}
                alt="Background"
                className="absolute inset-0 w-full h-full object-cover pointer-events-none"
              />
            )}
            {elements.map(renderElement)}
          </div>
        </div>

        {/* Properties Panel */}
        {selectedElement && (
          <div className="w-64 border-l border-border bg-card p-4 overflow-y-auto">
            <h3 className="font-semibold mb-4">Properties</h3>
            
            {selectedElement.type === "text" && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Font Size</Label>
                  <Slider
                    value={[selectedElement.fontSize || 16]}
                    onValueChange={([v]) => updateElement(selectedElement.id, { fontSize: v })}
                    min={8}
                    max={72}
                    step={1}
                  />
                  <span className="text-xs text-muted-foreground">{selectedElement.fontSize || 16}px</span>
                </div>
                
                <div className="space-y-2">
                  <Label>Text Color</Label>
                  <Input
                    type="color"
                    value={selectedElement.color || "#000000"}
                    onChange={(e) => updateElement(selectedElement.id, { color: e.target.value })}
                    className="h-8 w-full"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Text Align</Label>
                  <div className="flex gap-1">
                    <Button
                      variant={selectedElement.textAlign === "left" ? "default" : "outline"}
                      size="icon"
                      onClick={() => updateElement(selectedElement.id, { textAlign: "left" })}
                    >
                      <AlignLeft className="w-4 h-4" />
                    </Button>
                    <Button
                      variant={selectedElement.textAlign === "center" ? "default" : "outline"}
                      size="icon"
                      onClick={() => updateElement(selectedElement.id, { textAlign: "center" })}
                    >
                      <AlignCenter className="w-4 h-4" />
                    </Button>
                    <Button
                      variant={selectedElement.textAlign === "right" ? "default" : "outline"}
                      size="icon"
                      onClick={() => updateElement(selectedElement.id, { textAlign: "right" })}
                    >
                      <AlignRight className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Style</Label>
                  <div className="flex gap-1">
                    <Button
                      variant={selectedElement.fontWeight === "bold" ? "default" : "outline"}
                      size="icon"
                      onClick={() => updateElement(selectedElement.id, { 
                        fontWeight: selectedElement.fontWeight === "bold" ? "normal" : "bold" 
                      })}
                    >
                      <Bold className="w-4 h-4" />
                    </Button>
                    <Button
                      variant={selectedElement.fontStyle === "italic" ? "default" : "outline"}
                      size="icon"
                      onClick={() => updateElement(selectedElement.id, { 
                        fontStyle: selectedElement.fontStyle === "italic" ? "normal" : "italic" 
                      })}
                    >
                      <Italic className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Background Color</Label>
                  <div className="flex gap-2">
                    <Input
                      type="color"
                      value={selectedElement.backgroundColor || "#ffffff"}
                      onChange={(e) => updateElement(selectedElement.id, { backgroundColor: e.target.value })}
                      className="h-8 flex-1"
                    />
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => updateElement(selectedElement.id, { backgroundColor: undefined })}
                    >
                      Clear
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {selectedElement.type === "shape" && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Fill Color</Label>
                  <Input
                    type="color"
                    value={selectedElement.backgroundColor || "#4F46E5"}
                    onChange={(e) => updateElement(selectedElement.id, { backgroundColor: e.target.value })}
                    className="h-8 w-full"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Border Radius</Label>
                  <Slider
                    value={[selectedElement.borderRadius || 0]}
                    onValueChange={([v]) => updateElement(selectedElement.id, { borderRadius: v })}
                    min={0}
                    max={50}
                    step={1}
                  />
                </div>
              </div>
            )}

            <div className="space-y-4 mt-6 pt-4 border-t border-border">
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label className="text-xs">X</Label>
                  <Input
                    type="number"
                    value={Math.round(selectedElement.x)}
                    onChange={(e) => updateElement(selectedElement.id, { x: Number(e.target.value) })}
                    className="h-8"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Y</Label>
                  <Input
                    type="number"
                    value={Math.round(selectedElement.y)}
                    onChange={(e) => updateElement(selectedElement.id, { y: Number(e.target.value) })}
                    className="h-8"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Width</Label>
                  <Input
                    type="number"
                    value={Math.round(selectedElement.width)}
                    onChange={(e) => updateElement(selectedElement.id, { width: Number(e.target.value) })}
                    className="h-8"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Height</Label>
                  <Input
                    type="number"
                    value={Math.round(selectedElement.height)}
                    onChange={(e) => updateElement(selectedElement.id, { height: Number(e.target.value) })}
                    className="h-8"
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const ResizeHandles = ({ onResizeStart }: { onResizeStart: (e: React.MouseEvent, handle: string) => void }) => {
  const handles = ["n", "ne", "e", "se", "s", "sw", "w", "nw"];
  const cursorMap: Record<string, string> = {
    n: "ns-resize", s: "ns-resize",
    e: "ew-resize", w: "ew-resize",
    ne: "nesw-resize", sw: "nesw-resize",
    nw: "nwse-resize", se: "nwse-resize",
  };
  const positionMap: Record<string, React.CSSProperties> = {
    n: { top: -4, left: "50%", transform: "translateX(-50%)" },
    ne: { top: -4, right: -4 },
    e: { top: "50%", right: -4, transform: "translateY(-50%)" },
    se: { bottom: -4, right: -4 },
    s: { bottom: -4, left: "50%", transform: "translateX(-50%)" },
    sw: { bottom: -4, left: -4 },
    w: { top: "50%", left: -4, transform: "translateY(-50%)" },
    nw: { top: -4, left: -4 },
  };

  return (
    <>
      {handles.map((handle) => (
        <div
          key={handle}
          onMouseDown={(e) => onResizeStart(e, handle)}
          style={{
            position: "absolute",
            width: 8,
            height: 8,
            backgroundColor: "hsl(var(--primary))",
            border: "1px solid white",
            borderRadius: 2,
            cursor: cursorMap[handle],
            ...positionMap[handle],
          }}
        />
      ))}
    </>
  );
};

export default PamphletEditor;
