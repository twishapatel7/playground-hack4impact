import { useState, useRef, useEffect } from "react";
import type { FlyerElement } from "./types";
import CropOverlay from "./CropOverlay";

interface Props {
  element: FlyerElement;
  isSelected: boolean;
  isCropping: boolean;
  onSelect: (id: string) => void;
  onMouseDown: (e: React.MouseEvent, id: string) => void;
  onTouchStart: (e: React.TouchEvent, id: string) => void;
  onResizeStart: (e: React.MouseEvent, id: string, handle: string) => void;
  onResizeTouchStart: (e: React.TouchEvent, id: string, handle: string) => void;
  onUpdate: (id: string, updates: Partial<FlyerElement>) => void;
  onCropDone: () => void;
}

const HANDLE_SIZE = 8;
const handles = ["nw", "ne", "sw", "se"];

export default function CanvasElement({ element, isSelected, isCropping, onSelect, onMouseDown, onTouchStart, onResizeStart, onResizeTouchStart, onUpdate, onCropDone }: Props) {
  const [editing, setEditing] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (editing && textareaRef.current) {
      textareaRef.current.focus();
      textareaRef.current.select();
    }
  }, [editing]);

  const handleDoubleClick = () => {
    if (element.type === "text") setEditing(true);
  };

  const handleBlur = () => {
    setEditing(false);
  };

  const handleCropApply = (croppedDataUrl: string, cropW: number, cropH: number) => {
    onUpdate(element.id, {
      imageUrl: croppedDataUrl,
      width: Math.max(20, Math.round(cropW)),
      height: Math.max(20, Math.round(cropH)),
    });
    onCropDone();
  };

    return (
    <div
      style={{
        position: "absolute",
        left: element.x,
        top: element.y,
        width: element.width,
        height: element.height,
        cursor: editing ? "text" : "grab",
        outline: isSelected ? "2px solid hsl(213 94% 50%)" : "1px dashed transparent",
        outlineOffset: 2,
        userSelect: editing ? "text" : "none",
        zIndex: element.zIndex ?? (element.type === "shape" ? 0 : 1),
        transform: element.rotation ? `rotate(${element.rotation}deg)` : undefined,
        opacity: element.opacity ?? 1,
      }}
      onMouseDown={(e) => {
        if (editing || isCropping) return;
        e.stopPropagation();
        onSelect(element.id);
        onMouseDown(e, element.id);
      }}
      onTouchStart={(e) => {
        if (editing || isCropping) return;
        e.stopPropagation();
        onSelect(element.id);
        onTouchStart(e, element.id);
      }}
      onDoubleClick={handleDoubleClick}
    >
      {element.type === "shape" && (
        <div
          style={{
            width: "100%",
            height: "100%",
            backgroundColor: element.backgroundColor || "#3b82f6",
            borderRadius: element.borderRadius ?? 0,
            border: element.borderWidth ? `${element.borderWidth}px solid ${element.borderColor || "#000"}` : undefined,
            clipPath: element.clipPath || undefined,
          }}
        />
      )}

      {element.type === "text" && (
        editing ? (
          <textarea
            ref={textareaRef}
            value={element.content ?? ""}
            onChange={(e) => onUpdate(element.id, { content: e.target.value })}
            onBlur={handleBlur}
            onKeyDown={(e) => { if (e.key === "Escape") setEditing(false); }}
            style={{
              width: "100%",
              height: "100%",
              fontSize: element.fontSize,
              fontWeight: element.fontWeight,
              textAlign: element.textAlign,
              color: element.color,
              background: "hsla(213, 94%, 50%, 0.05)",
              border: "none",
              outline: "none",
              resize: "none",
              padding: 0,
              fontFamily: element.fontFamily || "Arial, Helvetica, sans-serif",
              lineHeight: 1.3,
            }}
          />
        ) : (
          <div
            style={{
              width: "100%",
              minHeight: "100%",
              fontSize: element.fontSize,
              fontWeight: element.fontWeight,
              textAlign: element.textAlign,
              color: element.color,
              fontFamily: element.fontFamily || "Arial, Helvetica, sans-serif",
              overflow: "visible",
              wordBreak: "break-word",
              lineHeight: 1.3,
              whiteSpace: "pre-wrap",
            }}
          >
            {element.content}
          </div>
        )
      )}

      {element.type === "image" && element.imageUrl && (
        <>
          <img
            src={element.imageUrl}
            alt=""
            draggable={false}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              pointerEvents: "none",
              borderRadius: element.borderRadius ?? 0,
              clipPath: element.clipPath || undefined,
              mixBlendMode: "multiply",
            }}
          />
          {isCropping && (
            <CropOverlay
              imageUrl={element.imageUrl}
              elementWidth={element.width}
              elementHeight={element.height}
              onApply={handleCropApply}
              onCancel={onCropDone}
            />
          )}
        </>
      )}

      {isSelected && !editing && !isCropping && handles.map((h) => {
        const isTop = h.includes("n");
        const isLeft = h.includes("w");
        return (
          <div
            key={h}
            onMouseDown={(e) => { e.stopPropagation(); onResizeStart(e, element.id, h); }}
            onTouchStart={(e) => { e.stopPropagation(); onResizeTouchStart(e, element.id, h); }}
            style={{
              position: "absolute",
              width: HANDLE_SIZE,
              height: HANDLE_SIZE,
              background: "hsl(213 94% 50%)",
              border: "1px solid white",
              borderRadius: 2,
              top: isTop ? -HANDLE_SIZE / 2 : undefined,
              bottom: isTop ? undefined : -HANDLE_SIZE / 2,
              left: isLeft ? -HANDLE_SIZE / 2 : undefined,
              right: isLeft ? undefined : -HANDLE_SIZE / 2,
              cursor: `${h}-resize`,
              zIndex: 10,
            }}
          />
        );
      })}
    </div>
  );
}
