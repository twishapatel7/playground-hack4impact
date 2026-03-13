import { useState, useCallback } from "react";
import type { FlyerElement, FlyerDocument } from "./types";
import { CANVAS_WIDTH, CANVAS_HEIGHT } from "./types";

const createId = () => `el-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

export function useFlyer(initial?: Partial<FlyerDocument>) {
  const [doc, setDoc] = useState<FlyerDocument>({
    width: initial?.width ?? CANVAS_WIDTH,
    height: initial?.height ?? CANVAS_HEIGHT,
    elements: initial?.elements ?? [],
  });

  const [undoStack, setUndoStack] = useState<FlyerElement[][]>([]);
  const [redoStack, setRedoStack] = useState<FlyerElement[][]>([]);

  const pushUndo = useCallback(() => {
    setUndoStack((prev) => [...prev.slice(-30), doc.elements.map((e) => ({ ...e }))]);
    setRedoStack([]);
  }, [doc.elements]);

  const setElements = useCallback((els: FlyerElement[]) => {
    setDoc((d) => ({ ...d, elements: els }));
  }, []);

  const undo = useCallback(() => {
    setUndoStack((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      setRedoStack((r) => [...r, doc.elements.map((e) => ({ ...e }))]);
      setElements(last);
      return prev.slice(0, -1);
    });
  }, [doc.elements, setElements]);

  const redo = useCallback(() => {
    setRedoStack((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      setUndoStack((u) => [...u, doc.elements.map((e) => ({ ...e }))]);
      setElements(last);
      return prev.slice(0, -1);
    });
  }, [doc.elements, setElements]);

  const addText = useCallback(() => {
    pushUndo();
    const el: FlyerElement = {
      id: createId(),
      type: "text",
      x: 50,
      y: 50,
      width: 200,
      height: 40,
      content: "Double-click to edit",
      fontSize: 18,
      fontWeight: "normal",
      textAlign: "left",
      color: "#333333",
    };
    setElements([...doc.elements, el]);
    return el.id;
  }, [doc.elements, pushUndo, setElements]);

  const addImage = useCallback((imageUrl: string, naturalWidth: number, naturalHeight: number) => {
    pushUndo();
    const maxW = doc.width * 0.5;
    const ratio = naturalHeight / naturalWidth;
    const w = Math.min(naturalWidth, maxW);
    const h = w * ratio;
    const el: FlyerElement = {
      id: createId(),
      type: "image",
      x: 50,
      y: 50,
      width: w,
      height: h,
      imageUrl,
    };
    setElements([...doc.elements, el]);
    return el.id;
  }, [doc.elements, doc.width, pushUndo, setElements]);

  const addShape = useCallback(() => {
    pushUndo();
    const el: FlyerElement = {
      id: createId(),
      type: "shape",
      x: 50,
      y: 50,
      width: 200,
      height: 120,
      backgroundColor: "#3b82f6",
      borderRadius: 8,
      opacity: 1,
      zIndex: 0,
    };
    setElements([...doc.elements, el]);
    return el.id;
  }, [doc.elements, pushUndo, setElements]);

  const updateElement = useCallback((id: string, updates: Partial<FlyerElement>) => {
    setElements(doc.elements.map((e) => (e.id === id ? { ...e, ...updates } : e)));
  }, [doc.elements, setElements]);

  const deleteElement = useCallback((id: string) => {
    pushUndo();
    setElements(doc.elements.filter((e) => e.id !== id));
  }, [doc.elements, pushUndo, setElements]);

  const moveToFront = useCallback((id: string) => {
    pushUndo();
    const idx = doc.elements.findIndex((e) => e.id === id);
    if (idx === -1 || idx === doc.elements.length - 1) return;
    const els = [...doc.elements];
    const [el] = els.splice(idx, 1);
    els.push(el);
    setElements(els);
  }, [doc.elements, pushUndo, setElements]);

  const moveToBack = useCallback((id: string) => {
    pushUndo();
    const idx = doc.elements.findIndex((e) => e.id === id);
    if (idx === -1 || idx === 0) return;
    const els = [...doc.elements];
    const [el] = els.splice(idx, 1);
    els.unshift(el);
    setElements(els);
  }, [doc.elements, pushUndo, setElements]);

  const moveForward = useCallback((id: string) => {
    pushUndo();
    const idx = doc.elements.findIndex((e) => e.id === id);
    if (idx === -1 || idx === doc.elements.length - 1) return;
    const els = [...doc.elements];
    [els[idx], els[idx + 1]] = [els[idx + 1], els[idx]];
    setElements(els);
  }, [doc.elements, pushUndo, setElements]);

  const moveBackward = useCallback((id: string) => {
    pushUndo();
    const idx = doc.elements.findIndex((e) => e.id === id);
    if (idx === -1 || idx === 0) return;
    const els = [...doc.elements];
    [els[idx - 1], els[idx]] = [els[idx], els[idx - 1]];
    setElements(els);
  }, [doc.elements, pushUndo, setElements]);

  const commitMove = useCallback(() => {
    // Called after a drag/resize ends — snapshot is already pushed before the interaction started
  }, []);

  const loadDocument = useCallback((newDoc: FlyerDocument) => {
    setUndoStack([]);
    setRedoStack([]);
    setDoc({
      width: newDoc.width || 800,
      height: newDoc.height || 1000,
      elements: (newDoc.elements || []).map((e) => ({ ...e, id: e.id || createId(), type: e.type?.toLowerCase() as FlyerElement["type"] })),
    });
  }, []);

  return {
    doc,
    setDoc,
    elements: doc.elements,
    addText,
    addImage,
    addShape,
    updateElement,
    deleteElement,
    moveToFront,
    moveToBack,
    moveForward,
    moveBackward,
    pushUndo,
    commitMove,
    undo,
    redo,
    loadDocument,
    canUndo: undoStack.length > 0,
    canRedo: redoStack.length > 0,
  };
}
