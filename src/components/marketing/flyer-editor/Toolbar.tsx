import { Type, ImageIcon, Undo2, Redo2, Trash2, Download, Upload, FileDown, Save, Sparkles, Square } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
  onAddText: () => void;
  onAddImage: () => void;
  onAddShape: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onDelete: () => void;
  onExportJson: () => void;
  onImportJson: () => void;
  onExportPdf: () => void;
  onSave: () => void;
  onAiEdit: () => void;
  canUndo: boolean;
  canRedo: boolean;
  hasSelection: boolean;
  showAiEdit: boolean;
  hasOnGenerate: boolean;
}

export default function Toolbar({
  onAddText, onAddImage, onAddShape, onUndo, onRedo, onDelete,
  onExportJson, onImportJson, onExportPdf, onSave, onAiEdit,
  canUndo, canRedo, hasSelection, showAiEdit, hasOnGenerate,
}: Props) {
  return (
    <div className="flex items-center gap-1 p-2 border-b border-border bg-card rounded-t-xl overflow-x-auto scrollbar-none">
      <Button variant="ghost" size="sm" onClick={onAddText} className="gap-1 flex-shrink-0 px-2 sm:px-3">
        <Type className="w-4 h-4" /> <span className="hidden sm:inline">Text</span>
      </Button>
      <Button variant="ghost" size="sm" onClick={onAddImage} className="gap-1 flex-shrink-0 px-2 sm:px-3">
        <ImageIcon className="w-4 h-4" /> <span className="hidden sm:inline">Image</span>
      </Button>
      <Button variant="ghost" size="sm" onClick={onAddShape} className="gap-1 flex-shrink-0 px-2 sm:px-3">
        <Square className="w-4 h-4" /> <span className="hidden sm:inline">Shape</span>
      </Button>

      <div className="w-px h-6 bg-border mx-1 flex-shrink-0" />

      <Button variant="ghost" size="icon" onClick={onUndo} disabled={!canUndo} title="Undo" className="flex-shrink-0 h-8 w-8">
        <Undo2 className="w-4 h-4" />
      </Button>
      <Button variant="ghost" size="icon" onClick={onRedo} disabled={!canRedo} title="Redo" className="flex-shrink-0 h-8 w-8">
        <Redo2 className="w-4 h-4" />
      </Button>

      <div className="w-px h-6 bg-border mx-1 flex-shrink-0" />

      <Button variant="ghost" size="icon" onClick={onDelete} disabled={!hasSelection} title="Delete selected" className="flex-shrink-0 h-8 w-8">
        <Trash2 className="w-4 h-4" />
      </Button>

      {hasOnGenerate && (
        <>
          <div className="w-px h-6 bg-border mx-1 flex-shrink-0" />
          <Button
            variant={showAiEdit ? "default" : "ghost"}
            size="sm"
            onClick={onAiEdit}
            className="gap-1 flex-shrink-0 px-2 sm:px-3"
            title="AI Edit"
          >
            <Sparkles className="w-4 h-4" /> <span className="hidden sm:inline">AI Edit</span>
          </Button>
        </>
      )}

      <div className="ml-auto flex items-center gap-1 flex-shrink-0">
        <Button variant="outline" size="sm" onClick={onSave} className="gap-1 flex-shrink-0 px-2 sm:px-3" title="Save">
          <Save className="w-4 h-4" /> <span className="hidden md:inline">Save</span>
        </Button>
        <Button variant="outline" size="sm" onClick={onImportJson} className="gap-1 flex-shrink-0 px-2 sm:px-3" title="Import">
          <Upload className="w-4 h-4" /> <span className="hidden lg:inline">Import</span>
        </Button>
        <Button variant="outline" size="sm" onClick={onExportJson} className="gap-1 flex-shrink-0 px-2 sm:px-3" title="Export JSON">
          <Download className="w-4 h-4" /> <span className="hidden lg:inline">JSON</span>
        </Button>
        <Button variant="outline" size="sm" onClick={onExportPdf} className="gap-1 flex-shrink-0 px-2 sm:px-3" title="Export PDF">
          <FileDown className="w-4 h-4" /> <span className="hidden lg:inline">PDF</span>
        </Button>
      </div>
    </div>
  );
}
