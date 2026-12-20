"use client";

import { useState, type DragEvent, type ChangeEvent } from "react";
import { FileVideo, Upload, X } from "lucide-react";
import { cn } from "@/lib/utils";

const ACCEPTED_TYPES = ".mp4,.mov,.webm,.jpg,.jpeg,.png,.mp3,.wav";

export function UploadDropzone({
  onFilesSelected,
  className,
}: {
  onFilesSelected?: (files: File[]) => void;
  className?: string;
}) {
  const [dragging, setDragging] = useState(false);
  const [files, setFiles] = useState<File[]>([]);

  function addFiles(fileList: FileList | null) {
    if (!fileList) return;
    const next = [...files, ...Array.from(fileList)].slice(0, 5);
    setFiles(next);
    onFilesSelected?.(next);
  }

  function removeFile(index: number) {
    const next = files.filter((_, i) => i !== index);
    setFiles(next);
    onFilesSelected?.(next);
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragging(false);
    addFiles(event.dataTransfer.files);
  }

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    addFiles(event.target.files);
  }

  return (
    <div className={cn("space-y-3", className)}>
      <label
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={cn(
          "flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-6 py-8 text-center transition-colors",
          dragging
            ? "border-primary bg-primary/10"
            : "border-border bg-background/50 hover:border-primary/50 hover:bg-surface",
        )}
      >
        <input
          type="file"
          multiple
          accept={ACCEPTED_TYPES}
          onChange={handleChange}
          className="sr-only"
        />
        <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-surface text-secondary">
          <Upload className="h-5 w-5" />
        </span>
        <p className="text-sm font-medium text-foreground">
          Drop reference files here or click to browse
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          MP4, MOV, WebM, JPG, PNG, MP3, WAV · Direct R2 upload connects in Phase 4
        </p>
      </label>

      {files.length > 0 ? (
        <ul className="space-y-2">
          {files.map((file, idx) => (
            <li
              key={`${file.name}-${idx}`}
              className="flex items-center justify-between rounded-lg border border-border bg-background/60 px-3 py-2 text-xs"
            >
              <div className="flex min-w-0 items-center gap-2">
                <FileVideo className="h-4 w-4 shrink-0 text-secondary" />
                <span className="truncate font-medium text-foreground">{file.name}</span>
                <span className="shrink-0 text-muted-foreground">
                  ({Math.max(1, Math.round(file.size / 1024))} KB)
                </span>
              </div>
              <button
                type="button"
                onClick={() => removeFile(idx)}
                className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                aria-label={`Remove ${file.name}`}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
