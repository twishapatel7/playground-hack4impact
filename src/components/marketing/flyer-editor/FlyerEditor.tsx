import { useState, useRef, useCallback, useEffect } from "react";
import { useFlyer } from "./useFlyer";
import type { DragState, FlyerElement, FlyerDocument } from "./types";
import { CANVAS_WIDTH, CANVAS_HEIGHT } from "./types";
import CanvasElement from "./CanvasElement";
import Toolbar from "./Toolbar";
import PropertiesPanel from "./PropertiesPanel";
import AiEditPanel from "./AiEditPanel";
import { toast } from "sonner";
import jsPDF from "jspdf";

interface FlyerEditorProps {
  initialDocument?: FlyerDocument | null;
  onSave?: (doc: FlyerDocument) => void;
  onGenerate?: (type: string, params: Record<string, string>) => Promise<any>;
  isGenerating?: boolean;
}

export default function FlyerEditor({ initialDocument, onSave, onGenerate, isGenerating }: FlyerEditorProps) {
  const flyer = useFlyer({ width: CANVAS_WIDTH, height: CANVAS_HEIGHT });
  const [hasLoadedInitial, setHasLoadedInitial] = useState(false);
  const canvasRef = useRef<HTMLDivElement>(null);
  const canvasContainerRef = useRef<HTMLDivElement>(null);
  const [canvasScale, setCanvasScale] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drag, setDrag] = useState<DragState>({ type: "idle" });
  const [showAiEdit, setShowAiEdit] = useState(false);
  const [croppingId, setCroppingId] = useState<string | null>(null);

  const selectedElement = flyer.elements.find((e) => e.id === selectedId);

  // Load initial document if provided
  useEffect(() => {
    if (initialDocument && !hasLoadedInitial) {
      flyer.loadDocument(initialDocument);
      setHasLoadedInitial(true);
    }
  }, [initialDocument, hasLoadedInitial, flyer]);

  // --- Drag / Resize ---
  const handleElementPointerDown = useCallback(
    (clientX: number, clientY: number, id: string) => {
      const el = flyer.elements.find((x) => x.id === id);
      if (!el || !canvasRef.current) return;
      flyer.pushUndo();
      const rect = canvasRef.current.getBoundingClientRect();
      const scale = canvasScale;
      setDrag({
        type: "moving",
        elementId: id,
        offsetX: (clientX - rect.left) / scale - el.x,
        offsetY: (clientY - rect.top) / scale - el.y,
      });
    },
    [flyer, canvasScale]
  );

  const handleElementMouseDown = useCallback(
    (e: React.MouseEvent, id: string) => {
      handleElementPointerDown(e.clientX, e.clientY, id);
    },
    [handleElementPointerDown]
  );

  const handleElementTouchStart = useCallback(
    (e: React.TouchEvent, id: string) => {
      const touch = e.touches[0];
      if (!touch) return;
      handleElementPointerDown(touch.clientX, touch.clientY, id);
    },
    [handleElementPointerDown]
  );

  const handleResizePointerStart = useCallback(
    (clientX: number, clientY: number, id: string, handle: string) => {
      const el = flyer.elements.find((x) => x.id === id);
      if (!el) return;
      flyer.pushUndo();
      setDrag({ type: "resizing", elementId: id, handle, startX: clientX, startY: clientY, startEl: { ...el } });
    },
    [flyer]
  );

  const handleResizeStart = useCallback(
    (e: React.MouseEvent, id: string, handle: string) => {
      handleResizePointerStart(e.clientX, e.clientY, id, handle);
    },
    [handleResizePointerStart]
  );

  const handleResizeTouchStart = useCallback(
    (e: React.TouchEvent, id: string, handle: string) => {
      const touch = e.touches[0];
      if (!touch) return;
      handleResizePointerStart(touch.clientX, touch.clientY, id, handle);
    },
    [handleResizePointerStart]
  );

  useEffect(() => {
    const onPointerMove = (clientX: number, clientY: number) => {
      if (drag.type === "idle" || !canvasRef.current) return;
      const rect = canvasRef.current.getBoundingClientRect();

      if (drag.type === "moving") {
        const x = Math.max(0, (clientX - rect.left) / canvasScale - drag.offsetX);
        const y = Math.max(0, (clientY - rect.top) / canvasScale - drag.offsetY);
        flyer.updateElement(drag.elementId, { x, y });
      }

      if (drag.type === "resizing") {
        const dx = (clientX - drag.startX) / canvasScale;
        const dy = (clientY - drag.startY) / canvasScale;
        const s = drag.startEl;
        const h = drag.handle;
        const updates: Partial<FlyerElement> = {};

        if (h.includes("e")) updates.width = Math.max(20, s.width + dx);
        if (h.includes("w")) { updates.width = Math.max(20, s.width - dx); updates.x = s.x + s.width - Math.max(20, s.width - dx); }
        if (h.includes("s")) updates.height = Math.max(20, s.height + dy);
        if (h.includes("n")) { updates.height = Math.max(20, s.height - dy); updates.y = s.y + s.height - Math.max(20, s.height - dy); }

        flyer.updateElement(drag.elementId, updates);
      }
    };

    const onMove = (e: MouseEvent) => onPointerMove(e.clientX, e.clientY);
    const onTouchMove = (e: TouchEvent) => {
      if (drag.type === "idle") return;
      e.preventDefault(); // prevent scrolling while dragging
      const touch = e.touches[0];
      if (touch) onPointerMove(touch.clientX, touch.clientY);
    };

    const onUp = () => {
      if (drag.type !== "idle") setDrag({ type: "idle" });
    };

    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("touchend", onUp);
    window.addEventListener("touchcancel", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onUp);
      window.removeEventListener("touchcancel", onUp);
    };
  }, [drag, flyer, canvasScale]);

  // --- Keyboard ---
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Delete" || e.key === "Backspace") {
        const active = document.activeElement;
        if (active && (active.tagName === "INPUT" || active.tagName === "TEXTAREA" || active.tagName === "SELECT")) return;
        if (selectedId) { flyer.deleteElement(selectedId); setSelectedId(null); }
      }
      if ((e.metaKey || e.ctrlKey) && e.key === "z") { e.preventDefault(); flyer.undo(); }
      if ((e.metaKey || e.ctrlKey) && e.key === "y") { e.preventDefault(); flyer.redo(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedId, flyer]);

  // --- Image upload ---
  const handleAddImage = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        const url = ev.target?.result as string;
        const img = new Image();
        img.onload = () => {
          const id = flyer.addImage(url, img.naturalWidth, img.naturalHeight);
          setSelectedId(id);
        };
        img.src = url;
      };
      reader.readAsDataURL(file);
    };
    input.click();
  };

  // --- Import ---
  const handleImportJson = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".json,application/json";
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const parsed = JSON.parse(ev.target?.result as string) as FlyerDocument;
          flyer.loadDocument(parsed);
          setSelectedId(null);
          toast.success("Flyer loaded!");
        } catch {
          toast.error("Invalid JSON file.");
        }
      };
      reader.readAsText(file);
    };
    input.click();
  };

  // --- Export ---
  const handleExportJson = () => {
    const json = JSON.stringify(flyer.doc, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "flyer.json";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Flyer JSON exported!");
  };

  // --- Helper: parse CSS clip-path polygon into PDF coordinates ---
  const parseClipPathPolygon = (clipPath: string, elX: number, elY: number, elW: number, elH: number) => {
    const match = clipPath.match(/polygon\(([^)]+)\)/);
    if (!match) return [];
    return match[1].split(",").map((pair) => {
      const [xStr, yStr] = pair.trim().split(/\s+/);
      const xPct = parseFloat(xStr) / 100;
      const yPct = parseFloat(yStr) / 100;
      return { x: elX + xPct * elW, y: elY + yPct * elH };
    });
  };

  // --- Helpers: convert mm to PDF points for raw path commands ---
  const fX = (val: number) => {
    const ptPerMm = 72 / 25.4;
    return (val * ptPerMm).toFixed(4);
  };
  const fY = (val: number) => {
    const ptPerMm = 72 / 25.4;
    const pageHeightPt = 279.4 * ptPerMm;
    return (pageHeightPt - val * ptPerMm).toFixed(4);
  };

  // --- PDF Export (US Letter 8.5x11 inches, uniform scale) ---
  const handleExportPdf = async () => {
    const doc = flyer.doc;
    const wMm = 215.9;
    const hMm = 279.4;
    const scale = Math.min(wMm / doc.width, hMm / doc.height);
    const offsetX = (wMm - doc.width * scale) / 2;
    const offsetY = (hMm - doc.height * scale) / 2;

    const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "letter" });

    // Sort by zIndex for correct layering
    const sorted = [...doc.elements].sort((a, b) => (a.zIndex ?? 1) - (b.zIndex ?? 1));

    // Helper: parse hex color to RGB
    const hexToRgb = (hex: string) => {
      const h = hex.replace("#", "");
      if (h.length < 6) return { r: 0, g: 0, b: 0 };
      return {
        r: parseInt(h.substring(0, 2), 16),
        g: parseInt(h.substring(2, 4), 16),
        b: parseInt(h.substring(4, 6), 16),
      };
    };

    // Helper: blend color with white at given opacity
    const blendWithWhite = (hex: string, opacity: number) => {
      const { r, g, b } = hexToRgb(hex);
      return {
        r: Math.round(r * opacity + 255 * (1 - opacity)),
        g: Math.round(g * opacity + 255 * (1 - opacity)),
        b: Math.round(b * opacity + 255 * (1 - opacity)),
      };
    };

    // Helper: sanitize text for jsPDF — replace ALL non-ASCII with safe ASCII equivalents
    // jsPDF's built-in Helvetica only reliably renders basic ASCII + Latin-1 (0x00-0xFF)
    const sanitizeText = (text: string): string => {
      return text
        .replace(/[\u2022\u2023\u25CF\u25CB\u25E6\u25AA\u25AB\u25B8\u25B6\u25BA\u27A4\u2043\u204C\u204D\u2219\u00B7]/g, " - ") // all bullet variants → " - "
        .replace(/[\u2713\u2714\u2705\u2611\u2612]/g, "[x]")     // checkmarks
        .replace(/[\u2013\u2014]/g, "-")                           // en/em dash → simple dash
        .replace(/[\u2018\u2019\u201A\u2039\u203A]/g, "'")       // smart single quotes
        .replace(/[\u201C\u201D\u201E\u00AB\u00BB]/g, '"')       // smart double quotes
        .replace(/[\u2026]/g, "...")                               // ellipsis
        .replace(/[\u2191]/g, "^")                                 // up arrow
        .replace(/[\u2193]/g, "v")                                 // down arrow
        .replace(/[\u2190]/g, "<-")                                // left arrow
        .replace(/[\u2192\u21D2\u21D0\u2794]/g, "->")            // right arrows
        .replace(/[\u2605\u2606\u2B50\u2728\u2734\u2735]/g, "*") // stars/sparkles
        .replace(/[\u00A0]/g, " ")                                 // non-breaking space
        .replace(/[\u200B\u200C\u200D\uFEFF]/g, "")              // zero-width chars
        .replace(/[^\x00-\xFF]/g, "");                             // strip anything else outside Latin-1
    };

    for (const el of sorted) {
      const x = offsetX + el.x * scale;
      const y = offsetY + el.y * scale;
      const w = el.width * scale;
      const h = el.height * scale;

      // --- SHAPE rendering ---
      if (el.type === "shape") {
        const bgColor = el.backgroundColor || "#3b82f6";
        const opacity = el.opacity ?? 1;
        const blended = blendWithWhite(bgColor, opacity);
        pdf.setFillColor(blended.r, blended.g, blended.b);

        // Check for clip-path polygon
        if (el.clipPath && el.clipPath.startsWith("polygon(")) {
          const points = parseClipPathPolygon(el.clipPath, x, y, w, h);
          if (points.length >= 3) {
            // jsPDF polygon via raw PDF path commands
            pdf.setFillColor(blended.r, blended.g, blended.b);
            const first = points[0];
            (pdf as any).internal.write(
              `${fX(first.x)} ${fY(first.y)} m`
            );
            for (let i = 1; i < points.length; i++) {
              (pdf as any).internal.write(
                `${fX(points[i].x)} ${fY(points[i].y)} l`
              );
            }
            (pdf as any).internal.write("h f"); // close and fill

            // Border on clip-path shape
            if (el.borderWidth && el.borderColor) {
              const bc = hexToRgb(el.borderColor);
              pdf.setDrawColor(bc.r, bc.g, bc.b);
              pdf.setLineWidth(el.borderWidth * scale);
              (pdf as any).internal.write(
                `${fX(first.x)} ${fY(first.y)} m`
              );
              for (let i = 1; i < points.length; i++) {
                (pdf as any).internal.write(
                  `${fX(points[i].x)} ${fY(points[i].y)} l`
                );
              }
              (pdf as any).internal.write("h S"); // close and stroke
            }
          }
        } else {
          const radius = (el.borderRadius ?? 0) * scale;
          const hasRoundedCorners = radius > 0;
          const isCircle = el.borderRadius && el.borderRadius >= Math.min(el.width, el.height) / 2;

          if (isCircle) {
            pdf.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, "F");
          } else if (hasRoundedCorners) {
            const r = Math.min(radius, w / 2, h / 2);
            pdf.roundedRect(x, y, w, h, r, r, "F");
          } else {
            pdf.rect(x, y, w, h, "F");
          }

          // Border
          if (el.borderWidth && el.borderColor) {
            const bc = hexToRgb(el.borderColor);
            pdf.setDrawColor(bc.r, bc.g, bc.b);
            pdf.setLineWidth(el.borderWidth * scale);
            if (isCircle) {
              pdf.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, "S");
            } else if (hasRoundedCorners) {
              const r = Math.min(radius, w / 2, h / 2);
              pdf.roundedRect(x, y, w, h, r, r, "S");
            } else {
              pdf.rect(x, y, w, h, "S");
            }
          }
        }
      }

      // --- TEXT rendering ---
      if (el.type === "text" && el.content) {
        const rawSize = (el.fontSize ?? 16) * scale;
        // Convert px to pt: 1mm ≈ 2.8346pt, fontSize in px → mm * scale, then to jsPDF size
        const size = rawSize * 2.8346;
        pdf.setFontSize(size);
        pdf.setTextColor(el.color ?? "#333333");
        pdf.setFont("helvetica", el.fontWeight === "bold" ? "bold" : "normal");
        const align = el.textAlign === "center" ? "center" : el.textAlign === "right" ? "right" : "left";
        const textX = align === "center" ? x + w / 2 : align === "right" ? x + w : x;
        const sanitized = sanitizeText(el.content);
        // Split by newlines and use jsPDF text with maxWidth for wrapping
        const lines = sanitized.split("\n");
        let curY = y + rawSize * 0.9; // baseline offset
        for (const line of lines) {
          if (line.trim() === "") {
            curY += rawSize * 0.4;
            continue;
          }
          // Use splitTextToSize for word wrapping within maxWidth
          const wrapped = pdf.splitTextToSize(line, w);
          for (const wLine of wrapped) {
            if (curY > y + h + rawSize) break; // don't exceed element bounds too much
            pdf.text(wLine, textX, curY, { align });
            curY += rawSize * 1.3; // line height
          }
        }
      }

      // --- IMAGE rendering ---
      if (el.type === "image" && el.imageUrl) {
        try {
          // Draw white background behind image to handle PNG transparency
          pdf.setFillColor(255, 255, 255);
          if (el.borderRadius && el.borderRadius >= Math.min(el.width, el.height) / 2) {
            pdf.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, "F");
          } else if (el.borderRadius) {
            const r = Math.min((el.borderRadius ?? 0) * scale, w / 2, h / 2);
            pdf.roundedRect(x, y, w, h, r, r, "F");
          } else {
            pdf.rect(x, y, w, h, "F");
          }

          const response = await fetch(el.imageUrl);
          const blob = await response.blob();
          const base64 = await new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result as string);
            reader.readAsDataURL(blob);
          });

          const imgDims = await new Promise<{ nw: number; nh: number }>((resolve) => {
            const img = new Image();
            img.onload = () => resolve({ nw: img.naturalWidth, nh: img.naturalHeight });
            img.onerror = () => resolve({ nw: w, nh: h });
            img.src = base64;
          });

          const imgAspect = imgDims.nw / imgDims.nh;
          const boxAspect = w / h;
          let drawW = w, drawH = h, drawX = x, drawY = y;

          if (imgAspect > boxAspect) {
            drawW = w;
            drawH = w / imgAspect;
            drawY = y + (h - drawH) / 2;
          } else {
            drawH = h;
            drawW = h * imgAspect;
            drawX = x + (w - drawW) / 2;
          }

          pdf.addImage(base64, "PNG", drawX, drawY, drawW, drawH);
        } catch (err) {
          console.error("Failed to add image to PDF:", err);
        }
      }
    }

    pdf.save("flyer.pdf");
    toast.success("Flyer exported as PDF (US Letter)!");
  };

  // --- Save ---
  const handleSave = () => {
    if (onSave) {
      onSave(flyer.doc);
    } else {
      toast.info("Sign in to save flyer designs.");
    }
  };

  // --- AI Edit ---
  const handleAiEdit = async (editPrompt: string) => {
    if (!onGenerate) return;
    try {
      const result = await onGenerate("flyer-edit", {
        prompt: editPrompt,
        currentDocument: JSON.stringify(flyer.doc),
      });
      if (result?.flyerDocument) {
        flyer.pushUndo();
        flyer.loadDocument(result.flyerDocument);
        setSelectedId(null);
        toast.success("AI edits applied!");
      }
    } catch {
      // handled by parent
    }
  };

  const showSidebar = selectedElement || showAiEdit;

  // Auto-zoom canvas to fit available space
  useEffect(() => {
    const container = canvasContainerRef.current;
    if (!container) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width: cw, height: ch } = entry.contentRect;
        const pad = 48;
        const scale = Math.min((cw - pad) / flyer.doc.width, (ch - pad) / flyer.doc.height, 1);
        setCanvasScale(Math.max(0.2, scale));
      }
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [flyer.doc.width, flyer.doc.height]);

  return (
    <div className="flex flex-col h-[500px] sm:h-[700px] border border-border rounded-xl overflow-hidden bg-muted/30">
      <Toolbar
        onAddText={() => { const id = flyer.addText(); setSelectedId(id); }}
        onAddImage={handleAddImage}
        onAddShape={() => { const id = flyer.addShape(); setSelectedId(id); }}
        onUndo={flyer.undo}
        onRedo={flyer.redo}
        onDelete={() => { if (selectedId) { flyer.deleteElement(selectedId); setSelectedId(null); } }}
        onExportJson={handleExportJson}
        onImportJson={handleImportJson}
        onExportPdf={handleExportPdf}
        onSave={handleSave}
        onAiEdit={() => setShowAiEdit((v) => !v)}
        canUndo={flyer.canUndo}
        canRedo={flyer.canRedo}
        hasSelection={!!selectedId}
        showAiEdit={showAiEdit}
        hasOnGenerate={!!onGenerate}
      />

      <div className="flex flex-col sm:flex-row flex-1 overflow-hidden">
        {/* Canvas area - auto-scales to fit */}
        <div
          ref={canvasContainerRef}
          className="flex-1 min-w-0 min-h-0 overflow-hidden flex items-center justify-center bg-muted/50"
        >
          <div
            style={{
              transform: `scale(${canvasScale})`,
              transformOrigin: "center center",
            }}
          >
            <div
              ref={canvasRef}
              className="relative bg-white shadow-lg"
              style={{ width: flyer.doc.width, height: flyer.doc.height }}
              onMouseDown={() => setSelectedId(null)}
              onTouchStart={() => setSelectedId(null)}
            >
              {[...flyer.elements].sort((a, b) => (a.zIndex ?? 1) - (b.zIndex ?? 1)).map((el) => (
                <CanvasElement
                  key={el.id}
                  element={el}
                  isSelected={selectedId === el.id}
                  isCropping={croppingId === el.id}
                  onSelect={setSelectedId}
                  onMouseDown={handleElementMouseDown}
                  onTouchStart={handleElementTouchStart}
                  onResizeStart={handleResizeStart}
                  onResizeTouchStart={handleResizeTouchStart}
                  onUpdate={flyer.updateElement}
                  onCropDone={() => setCroppingId(null)}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Side panels */}
        {selectedElement && (
          <PropertiesPanel
            element={selectedElement}
            onUpdate={flyer.updateElement}
            onClose={() => setSelectedId(null)}
            onCrop={selectedElement.type === "image" ? () => {
              flyer.pushUndo();
              setCroppingId(selectedElement.id);
            } : undefined}
            onMoveToFront={flyer.moveToFront}
            onMoveToBack={flyer.moveToBack}
            onMoveForward={flyer.moveForward}
            onMoveBackward={flyer.moveBackward}
          />
        )}
        {showAiEdit && !selectedElement && (
          <AiEditPanel
            onSubmit={handleAiEdit}
            isLoading={isGenerating || false}
            onClose={() => setShowAiEdit(false)}
          />
        )}
      </div>
    </div>
  );
}
