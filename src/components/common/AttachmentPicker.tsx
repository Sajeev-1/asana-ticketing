import { useRef } from "react";
import {
  FileText,
  Image as ImageIcon,
  Link2,
  Paperclip,
  Sheet as SheetIcon,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { cn, uid } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import type { Attachment, AttachmentKind } from "@/types";

/** Everything lives in localStorage, so inline only modest files. */
const MAX_INLINE_BYTES = 1.5 * 1024 * 1024;

const ICONS: Record<AttachmentKind, typeof FileText> = {
  image: ImageIcon,
  pdf: FileText,
  doc: FileText,
  sheet: SheetIcon,
  link: Link2,
};

function kindOf(file: File): AttachmentKind {
  if (file.type.startsWith("image/")) return "image";
  if (file.type === "application/pdf") return "pdf";
  if (/sheet|excel|csv/.test(file.type) || /\.(csv|xlsx?)$/i.test(file.name))
    return "sheet";
  return "doc";
}

export function readFileAsAttachment(file: File): Promise<Attachment> {
  const base: Attachment = {
    id: uid("att"),
    name: file.name,
    sizeKb: Math.max(1, Math.round(file.size / 1024)),
    kind: kindOf(file),
  };
  if (file.size > MAX_INLINE_BYTES) {
    toast.message(`“${file.name}” attached as a reference`, {
      description: "Files over 1.5 MB keep their details but not their contents.",
    });
    return Promise.resolve(base);
  }
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve({ ...base, dataUrl: String(reader.result) });
    reader.onerror = () => resolve(base);
    reader.readAsDataURL(file);
  });
}

export function AttachButton({
  onAdd,
  label = "Attach",
  className,
  size = "sm",
}: {
  onAdd: (attachments: Attachment[]) => void;
  label?: string;
  className?: string;
  size?: "sm" | "xs" | "icon-sm";
}) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size={size}
        className={cn("gap-1.5", className)}
        onClick={() => ref.current?.click()}
        aria-label="Attach a file"
        title="Attach a file"
      >
        <Paperclip />
        {size !== "icon-sm" && label}
      </Button>
      <input
        ref={ref}
        type="file"
        multiple
        hidden
        onChange={async (event) => {
          const files = Array.from(event.target.files ?? []);
          event.target.value = "";
          if (!files.length) return;
          onAdd(await Promise.all(files.map(readFileAsAttachment)));
        }}
      />
    </>
  );
}

export function AttachmentList({
  attachments,
  onRemove,
  className,
}: {
  attachments: Attachment[];
  onRemove?: (id: string) => void;
  className?: string;
}) {
  if (attachments.length === 0) return null;
  const images = attachments.filter((a) => a.kind === "image" && a.dataUrl);
  const files = attachments.filter((a) => !(a.kind === "image" && a.dataUrl));

  return (
    <div className={cn("space-y-2", className)}>
      {images.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {images.map((attachment) => (
            <figure
              key={attachment.id}
              className="group relative overflow-hidden rounded-lg border border-[var(--border)]"
            >
              <img
                src={attachment.dataUrl}
                alt={attachment.name}
                className="h-24 w-auto max-w-[190px] object-cover"
              />
              {onRemove && (
                <button
                  type="button"
                  onClick={() => onRemove(attachment.id)}
                  aria-label={`Remove ${attachment.name}`}
                  className="absolute right-1 top-1 rounded-full bg-black/60 p-0.5 text-white opacity-0 transition-opacity group-hover:opacity-100"
                >
                  <X className="size-3" />
                </button>
              )}
            </figure>
          ))}
        </div>
      )}

      {files.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {files.map((attachment) => {
            const Icon = ICONS[attachment.kind];
            const chip = (
              <>
                <Icon className="size-4 shrink-0 text-[var(--muted-foreground)]" />
                <span className="max-w-[170px] truncate text-[12px] font-medium">
                  {attachment.name}
                </span>
                <span className="shrink-0 text-[11px] text-[var(--muted-foreground)]">
                  {attachment.sizeKb} KB
                </span>
              </>
            );
            return (
              <li
                key={attachment.id}
                className="group flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1.5"
              >
                {attachment.dataUrl ? (
                  <a
                    href={attachment.dataUrl}
                    download={attachment.name}
                    className="flex items-center gap-2"
                  >
                    {chip}
                  </a>
                ) : (
                  <span className="flex items-center gap-2" title="Metadata only">
                    {chip}
                  </span>
                )}
                {onRemove && (
                  <button
                    type="button"
                    onClick={() => onRemove(attachment.id)}
                    aria-label={`Remove ${attachment.name}`}
                    className="opacity-0 transition-opacity group-hover:opacity-100"
                  >
                    <X className="size-3.5 text-[var(--muted-foreground)]" />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
