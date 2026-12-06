import { useCallback, useRef, useState } from "react";
import type { Editor } from "@tiptap/react";
import { SendHorizonal } from "lucide-react";
import { RichTextEditor } from "./RichTextEditor";
import {
  AttachButton,
  AttachmentList,
} from "@/components/common/AttachmentPicker";
import { Button } from "@/components/ui/button";
import type { Attachment, User } from "@/types";

/**
 * The comment box is the same editor as descriptions — headings, lists,
 * tables, code and images — plus @mentions and file attachments.
 */
export function CommentComposer({
  users,
  placeholder = "Ask a question or post an update…",
  onSubmit,
}: {
  users: User[];
  placeholder?: string;
  onSubmit: (
    html: string,
    mentionedIds: string[],
    attachments: Attachment[],
  ) => void;
}) {
  const [html, setHtml] = useState("");
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const editorRef = useRef<Editor | null>(null);

  const isEmpty =
    attachments.length === 0 && (editorRef.current?.isEmpty ?? html.trim() === "");

  const submit = useCallback(() => {
    const editor = editorRef.current;
    const body = editor && !editor.isDestroyed ? editor.getHTML() : html;
    if ((!editor || editor.isEmpty) && attachments.length === 0) return;
    // Mentions carry the user id, so recipients come straight from the markup.
    const ids = Array.from(body.matchAll(/data-id="([^"]+)"/g)).map((m) => m[1]!);
    onSubmit(body, Array.from(new Set(ids)), attachments);
    editor?.commands.clearContent(true);
    setHtml("");
    setAttachments([]);
  }, [attachments, html, onSubmit]);

  return (
    <div className="space-y-2">
      <RichTextEditor
        value={html}
        onChange={setHtml}
        placeholder={placeholder}
        mentionUsers={users}
        minHeight="64px"
        onEditorReady={(editor) => {
          editorRef.current = editor;
        }}
        toolbarExtra={
          <AttachButton
            size="icon-sm"
            onAdd={(added) => setAttachments((current) => [...current, ...added])}
          />
        }
      />

      <AttachmentList
        attachments={attachments}
        onRemove={(id) =>
          setAttachments((current) => current.filter((a) => a.id !== id))
        }
      />

      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] text-[var(--muted-foreground)]">
          Type <span className="font-medium text-[var(--foreground)]">@</span> to
          tag a teammate
        </p>
        <Button size="sm" onClick={submit} disabled={isEmpty}>
          <SendHorizonal /> Comment
        </Button>
      </div>
    </div>
  );
}
