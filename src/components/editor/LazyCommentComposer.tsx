import { Suspense, lazy } from "react";
import type { Attachment, User } from "@/types";

// Shares the ProseMirror chunk with the description editor.
const CommentComposer = lazy(() =>
  import("./CommentComposer").then((m) => ({ default: m.CommentComposer })),
);

export function LazyCommentComposer(props: {
  users: User[];
  placeholder?: string;
  onSubmit: (
    html: string,
    mentionedIds: string[],
    attachments: Attachment[],
  ) => void;
}) {
  return (
    <Suspense
      fallback={
        <div className="h-[92px] rounded-md border border-[var(--border)] bg-[var(--muted)]/30" />
      }
    >
      <CommentComposer {...props} />
    </Suspense>
  );
}
