import { useRef, useState } from "react";
import { ImagePlus, Link2, Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn, compressToWebpIfHelpful } from "@/lib/utils";

interface DropzoneFieldProps {
  label: string;
  value: string;
  onChange: (nextUrl: string) => void;
  secret: string;
  onError: (message: string) => void;
}

export function DropzoneField({ label, value, onChange, secret, onError }: DropzoneFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [statusNote, setStatusNote] = useState("");
  const [showUrlInput, setShowUrlInput] = useState(false);

  async function handleFile(file: File) {
    if (!secret.trim()) {
      onError("Masukkan ADMIN_SECRET terlebih dahulu sebelum mengunggah gambar.");
      return;
    }
    if (!file.type.startsWith("image/")) {
      onError("File harus berupa gambar (PNG, JPG, WebP, atau GIF).");
      return;
    }

    setUploading(true);
    setStatusNote("Mengompresi & mengunggah...");
    try {
      const processed = await compressToWebpIfHelpful(file);
      if (processed.size > 750 * 1024) {
        throw new Error("Ukuran gambar melebihi batas 750 KB.");
      }

      const form = new FormData();
      form.append("file", processed);

      const res = await fetch("/api/media", {
        method: "POST",
        headers: {
          "x-admin-secret": secret.trim(),
        },
        body: form,
      });

      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        throw new Error(data.error || `Gagal upload (${res.status})`);
      }

      onChange(data.url);
      setStatusNote(`Siap (${Math.round(processed.size / 1024)} KB)`);
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Gagal mengunggah gambar.";
      setStatusNote("");
      onError(msg);
    } finally {
      setUploading(false);
    }
  }

  function handlePaste(event: React.ClipboardEvent<HTMLDivElement>) {
    const items = event.clipboardData?.items;
    if (!items) return;
    for (const item of items) {
      if (item.type.startsWith("image/")) {
        const file = item.getAsFile();
        if (file) {
          event.preventDefault();
          void handleFile(file);
          return;
        }
      }
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-muted-foreground">{label}</span>
        <button
          type="button"
          onClick={() => setShowUrlInput((prev) => !prev)}
          className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
        >
          <Link2 className="size-3.5" />
          {showUrlInput ? "Sembunyikan URL" : "Atau tempel URL"}
        </button>
      </div>

      <div
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onClick={() => inputRef.current?.click()}
        onPaste={handlePaste}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const file = e.dataTransfer.files?.[0];
          if (file) void handleFile(file);
        }}
        className={cn(
          "flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed px-4 py-4 text-center transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring",
          dragging
            ? "border-primary bg-primary/5"
            : "border-border bg-muted/30 hover:bg-muted/50",
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleFile(file);
            e.target.value = "";
          }}
        />

        {value ? (
          <div className="w-full space-y-2" onClick={(e) => e.stopPropagation()}>
            <img
              src={value}
              alt={label}
              className="mx-auto max-h-44 w-auto rounded-lg border border-border object-contain bg-background"
            />
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
              <span className="truncate font-mono max-w-[240px]">{statusNote || value}</span>
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => inputRef.current?.click()}
                >
                  Ganti Gambar
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    onChange("");
                    setStatusNote("");
                  }}
                >
                  <Trash2 className="size-3.5 text-destructive" />
                  Hapus
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-1 py-1">
            {uploading ? (
              <Loader2 className="size-5 animate-spin text-primary" />
            ) : (
              <ImagePlus className="size-5 text-muted-foreground" />
            )}
            <p className="text-xs font-medium text-foreground">
              {uploading ? statusNote : "Klik, seret gambar, atau fokus lalu Ctrl+V"}
            </p>
            <p className="text-[11px] text-muted-foreground">
              PNG/JPG/WebP/GIF, otomatis dikompresi (maks 750 KB)
            </p>
          </div>
        )}
      </div>

      {showUrlInput && (
        <Input
          type="url"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="https://... atau /media/..."
          aria-label={`URL ${label}`}
        />
      )}
    </div>
  );
}
