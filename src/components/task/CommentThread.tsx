import { Trash2 } from "lucide-react";
import { formatRelative } from "@/lib/date";
import { useDataStore } from "@/store/data.store";
import { useTaskComments } from "@/store/selectors";
import { useCurrentUserId } from "@/hooks/useCurrentUserId";
import { Avatar } from "@/components/common/Avatar";
import { LazyCommentComposer } from "@/components/editor/LazyCommentComposer";
import { AttachmentList } from "@/components/common/AttachmentPicker";

export function CommentThread({ taskId }: { taskId: string }) {
  const comments = useTaskComments(taskId);
  const users = useDataStore((state) => state.users);
  const addComment = useDataStore((state) => state.addComment);
  const deleteComment = useDataStore((state) => state.deleteComment);
  const currentUserId = useCurrentUserId();
  const me = users.find((user) => user.id === currentUserId);

  return (
    <section className="space-y-3">
      <h3 className="text-[11px] font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
        Comments
      </h3>

      <ul className="space-y-3">
        {comments.map((comment) => {
          const author = users.find((user) => user.id === comment.authorId);
          return (
            <li key={comment.id} className="group flex gap-2.5">
              <Avatar user={author} size="md" />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-2">
                  <span className="text-[13px] font-semibold">
                    {author?.name ?? "Unknown"}
                  </span>
                  <span className="text-[11px] text-[var(--muted-foreground)]">
                    {formatRelative(comment.createdAt)}
                  </span>
                  {comment.authorId === currentUserId && (
                    <button
                      type="button"
                      onClick={() => deleteComment(comment.id)}
                      className="ml-auto opacity-0 transition-opacity group-hover:opacity-100"
                      aria-label="Delete comment"
                    >
                      <Trash2 className="size-3.5 text-[var(--muted-foreground)]" />
                    </button>
                  )}
                </div>
                <CommentBody body={comment.body} />
                <AttachmentList
                  attachments={comment.attachments ?? []}
                  className="mt-1.5"
                />
              </div>
            </li>
          );
        })}
        {comments.length === 0 && (
          <li className="text-[13px] text-[var(--muted-foreground)]">
            No comments yet — start the conversation.
          </li>
        )}
      </ul>

      <div className="flex gap-2.5 pt-1">
        <Avatar user={me} size="md" />
        <div className="min-w-0 flex-1 space-y-2">
          <LazyCommentComposer
            users={users}
            onSubmit={(html, mentionedIds, attachments) =>
              addComment(taskId, currentUserId, html, mentionedIds, attachments)
            }
          />
        </div>
      </div>

    </section>
  );
}

/** Older comments are plain text; newer ones carry mention markup. */
function CommentBody({ body }: { body: string }) {
  if (!body.includes("<")) {
    return (
      <p className="mt-0.5 whitespace-pre-wrap text-[13px] leading-relaxed text-[var(--foreground)]/90">
        {body}
      </p>
    );
  }
  return (
    <div
      className="rich-text mt-0.5 text-[13px] leading-relaxed text-[var(--foreground)]/90"
      dangerouslySetInnerHTML={{ __html: body }}
    />
  );
}
