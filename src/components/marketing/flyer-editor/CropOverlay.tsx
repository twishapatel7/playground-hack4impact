import { useState, useRef, useCallback, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Check, X } from "lucide-react";

interface CropOverlayProps {
  imageUrl: string;
  elementWidth: number;
  elementHeight: number;
  onApply: (croppedDataUrl: string, cropWidth: number, cropHeight: number) => void;
  onCancel: () => void;
}

interface CropRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

type DragMode = "idle" | "move" | "nw" | "ne" | "sw" | "se" | "n" | "s" | "e" | "w";

const HANDLE = 10;
const MIN_SIZE = 20;

export default function CropOverlay({ imageUrl, elementWidth, elementHeight, onApply, onCancel }: CropOverlayProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const [naturalSize, setNaturalSize] = useState({ w: 0, h: 0 });
  const [displaySize, setDisplaySize] = useState({ w: 0, h: 0, offsetX: 0, offsetY: 0 });
  const [crop, setCrop] = useState<CropRect>({ x: 0, y: 0, w: 0, h: 0 });
  const [dragMode, setDragMode] = useState<DragMode>("idle");
  const dragStart = useRef({ mx: 0, my: 0, crop: { x: 0, y: 0, w: 0, h: 0 } });

  // Calculate display size (object-fit: contain logic)
  useEffect(() => {
    if (!naturalSize.w || !naturalSize.h) return;
    const aspect = naturalSize.w / naturalSize.h;
    const boxAspect = elementWidth / elementHeight;
    let dw: number, dh: number, ox: number, oy: number;
    if (aspect > boxAspect) {
      dw = elementWidth;
      dh = elementWidth / aspect;
      ox = 0;
      oy = (elementHeight - dh) / 2;
    } else {
      dh = elementHeight;
      dw = elementHeight * aspect;
      ox = (elementWidth - dw) / 2;
      oy = 0;
    }
    setDisplaySize({ w: dw, h: dh, offsetX: ox, offsetY: oy });
    // Default crop = full image area
    setCrop({ x: 0, y: 0, w: dw, h: dh });
  }, [naturalSize, elementWidth, elementHeight]);

  const handleImageLoad = () => {
    if (imgRef.current) {
      setNaturalSize({ w: imgRef.current.naturalWidth, h: imgRef.current.naturalHeight });
    }
  };

  const clampCrop = useCallback((c: CropRect): CropRect => {
    const { w: dw, h: dh } = displaySize;
    let { x, y, w, h } = c;
    w = Math.max(MIN_SIZE, Math.min(w, dw));
    h = Math.max(MIN_SIZE, Math.min(h, dh));
    x = Math.max(0, Math.min(x, dw - w));
    y = Math.max(0, Math.min(y, dh - h));
    return { x, y, w, h };
  }, [displaySize]);

  const onMouseDown = useCallback((e: React.MouseEvent, mode: DragMode) => {
    e.preventDefault();
    e.stopPropagation();
    setDragMode(mode);
    dragStart.current = { mx: e.clientX, my: e.clientY, crop: { ...crop } };
  }, [crop]);

  useEffect(() => {
    if (dragMode === "idle") return;

    const onMove = (e: MouseEvent) => {
      const dx = e.clientX - dragStart.current.mx;
      const dy = e.clientY - dragStart.current.my;
      const s = dragStart.current.crop;

      let newCrop: CropRect;
      if (dragMode === "move") {
        newCrop = { x: s.x + dx, y: s.y + dy, w: s.w, h: s.h };
      } else {
        let nx = s.x, ny = s.y, nw = s.w, nh = s.h;
        if (dragMode.includes("e")) nw = s.w + dx;
        if (dragMode.includes("w")) { nw = s.w - dx; nx = s.x + dx; }
        if (dragMode.includes("s")) nh = s.h + dy;
        if (dragMode.includes("n")) { nh = s.h - dy; ny = s.y + dy; }
        newCrop = { x: nx, y: ny, w: nw, h: nh };
      }
      setCrop(clampCrop(newCrop));
    };

    const onUp = () => setDragMode("idle");
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => { window.removeEventListener("mousemove", onMove); window.removeEventListener("mouseup", onUp); };
  }, [dragMode, clampCrop]);

  const handleApply = () => {
    if (!naturalSize.w || !displaySize.w) return;
    // Convert crop rect from display coords to natural image coords
    const scaleToNatural = naturalSize.w / displaySize.w;
    const sx = crop.x * scaleToNatural;
    const sy = crop.y * scaleToNatural;
    const sw = crop.w * scaleToNatural;
    const sh = crop.h * scaleToNatural;

    const canvas = document.createElement("canvas");
    canvas.width = Math.round(sw);
    canvas.height = Math.round(sh);
    const ctx = canvas.getContext("2d");
    if (!ctx || !imgRef.current) return;

    ctx.drawImage(imgRef.current, Math.round(sx), Math.round(sy), Math.round(sw), Math.round(sh), 0, 0, Math.round(sw), Math.round(sh));
    const dataUrl = canvas.toDataURL("image/png");
    onApply(dataUrl, crop.w, crop.h);
  };

  const edgeHandles: DragMode[] = ["n", "s", "e", "w", "nw", "ne", "sw", "se"];

  return (
    <div
      ref={containerRef}
      style={{
        position: "absolute",
        inset: 0,
        zIndex: 50,
        background: "rgba(0,0,0,0.5)",
        cursor: dragMode === "move" ? "grabbing" : "default",
      }}
      onMouseDown={(e) => e.stopPropagation()}
    >
      {/* Hidden image for natural size detection */}
      <img
        ref={imgRef}
        src={imageUrl}
        onLoad={handleImageLoad}
        alt=""
        style={{ display: "none" }}
        crossOrigin="anonymous"
      />

      {/* Display image */}
      <img
        src={imageUrl}
        alt=""
        draggable={false}
        crossOrigin="anonymous"
        style={{
          position: "absolute",
          left: displaySize.offsetX,
          top: displaySize.offsetY,
          width: displaySize.w,
          height: displaySize.h,
          opacity: 0.4,
          pointerEvents: "none",
        }}
      />

      {/* Crop preview (bright) */}
      <div
        style={{
          position: "absolute",
          left: displaySize.offsetX + crop.x,
          top: displaySize.offsetY + crop.y,
          width: crop.w,
          height: crop.h,
          overflow: "hidden",
          border: "2px solid hsl(213 94% 50%)",
          boxSizing: "border-box",
        }}
      >
        <img
          src={imageUrl}
          alt=""
          draggable={false}
          crossOrigin="anonymous"
          style={{
            position: "absolute",
            left: -crop.x,
            top: -crop.y,
            width: displaySize.w,
            height: displaySize.h,
            pointerEvents: "none",
          }}
        />
        {/* Move handle (entire area) */}
        <div
          style={{ position: "absolute", inset: 0, cursor: "grab" }}
          onMouseDown={(e) => onMouseDown(e, "move")}
        />
      </div>

      {/* Resize handles */}
      {edgeHandles.map((h) => {
        const isTop = h.includes("n");
        const isBottom = h.includes("s");
        const isLeft = h.includes("w");
        const isRight = h.includes("e");
        const cx = displaySize.offsetX + crop.x;
        const cy = displaySize.offsetY + crop.y;

        let left: number, top: number;
        if (h === "n") { left = cx + crop.w / 2 - HANDLE / 2; top = cy - HANDLE / 2; }
        else if (h === "s") { left = cx + crop.w / 2 - HANDLE / 2; top = cy + crop.h - HANDLE / 2; }
        else if (h === "w") { left = cx - HANDLE / 2; top = cy + crop.h / 2 - HANDLE / 2; }
        else if (h === "e") { left = cx + crop.w - HANDLE / 2; top = cy + crop.h / 2 - HANDLE / 2; }
        else {
          left = isLeft ? cx - HANDLE / 2 : cx + crop.w - HANDLE / 2;
          top = isTop ? cy - HANDLE / 2 : cy + crop.h - HANDLE / 2;
        }

        const cursorMap: Record<string, string> = {
          n: "ns-resize", s: "ns-resize", e: "ew-resize", w: "ew-resize",
          nw: "nw-resize", ne: "ne-resize", sw: "sw-resize", se: "se-resize",
        };

        return (
          <div
            key={h}
            onMouseDown={(e) => onMouseDown(e, h)}
            style={{
              position: "absolute",
              left,
              top,
              width: HANDLE,
              height: HANDLE,
              background: "white",
              border: "2px solid hsl(213 94% 50%)",
              borderRadius: 2,
              cursor: cursorMap[h],
              zIndex: 51,
            }}
          />
        );
      })}

      {/* Action buttons */}
      <div
        style={{
          position: "absolute",
          bottom: 8,
          left: "50%",
          transform: "translateX(-50%)",
          display: "flex",
          gap: 8,
          zIndex: 52,
        }}
      >
        <Button size="sm" onClick={handleApply} className="gap-1.5 shadow-lg">
          <Check className="w-4 h-4" /> Apply Crop
        </Button>
        <Button size="sm" variant="outline" onClick={onCancel} className="gap-1.5 shadow-lg bg-card">
          <X className="w-4 h-4" /> Cancel
        </Button>
      </div>
    </div>
  );
}
