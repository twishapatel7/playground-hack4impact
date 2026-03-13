export const FONT_OPTIONS = [
  { label: "Sans Serif", value: "Arial, Helvetica, sans-serif" },
  { label: "Serif", value: "Georgia, 'Times New Roman', serif" },
  { label: "Montserrat", value: "'Montserrat', sans-serif" },
  { label: "Playfair Display", value: "'Playfair Display', serif" },
  { label: "Roboto", value: "'Roboto', sans-serif" },
  { label: "Open Sans", value: "'Open Sans', sans-serif" },
  { label: "Lato", value: "'Lato', sans-serif" },
  { label: "Oswald", value: "'Oswald', sans-serif" },
  { label: "Raleway", value: "'Raleway', sans-serif" },
  { label: "Merriweather", value: "'Merriweather', serif" },
  { label: "Fredoka One", value: "'Fredoka One', cursive" },
  { label: "Comic Neue", value: "'Comic Neue', cursive" },
] as const;

// US Letter at 96 DPI
export const CANVAS_WIDTH = 816;
export const CANVAS_HEIGHT = 1056;

export interface FlyerElement {
  id: string;
  type: "text" | "image" | "shape";
  x: number;
  y: number;
  width: number;
  height: number;
  content?: string;
  fontSize?: number;
  fontWeight?: "normal" | "bold";
  fontFamily?: string;
  textAlign?: "left" | "center" | "right";
  color?: string;
  imageUrl?: string;
  // Shape properties
  backgroundColor?: string;
  borderRadius?: number;
  borderColor?: string;
  borderWidth?: number;
  opacity?: number;
  rotation?: number;
  clipPath?: string;
  zIndex?: number;
}

export interface FlyerDocument {
  width: number;
  height: number;
  elements: FlyerElement[];
}

export type DragState =
  | { type: "idle" }
  | { type: "moving"; elementId: string; offsetX: number; offsetY: number }
  | { type: "resizing"; elementId: string; handle: string; startX: number; startY: number; startEl: FlyerElement };
