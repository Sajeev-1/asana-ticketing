import { useCallback, useEffect, useRef, useState } from "react";
import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Highlight from "@tiptap/extension-highlight";
import Image from "@tiptap/extension-image";
import Placeholder from "@tiptap/extension-placeholder";
import TaskItem from "@tiptap/extension-task-item";
import TaskList from "@tiptap/extension-task-list";
import TextAlign from "@tiptap/extension-text-align";
import { Color, TextStyle } from "@tiptap/extension-text-style";
import { TableKit } from "@tiptap/extension-table";
import Mention from "@tiptap/extension-mention";
import type { SuggestionOptions } from "@tiptap/suggestion";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  ChevronDown,
  Code,
  Code2,
  Heading1,
  Heading2,
  Heading3,
  Image as ImageIcon,
  Italic,
  Link2,
  List,
  ListOrdered,
  ListTodo,
  Minus,
  Palette,
  Pilcrow,
  Quote,
  Redo2,
  Rows3,
  Strikethrough,
  Table as TableIcon,
  Trash2,
  Underline as UnderlineIcon,
  Undo2,
  Columns3,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { User } from "@/types";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

/** Images are inlined as data URLs into localStorage, so keep them small. */
const MAX_IMAGE_BYTES = 1.5 * 1024 * 1024;

const HIGHLIGHTS = [
  { label: "Yellow", value: "#fde68a" },
  { label: "Green", value: "#bbf7d0" },
  { label: "Blue", value: "#bfdbfe" },
  { label: "Pink", value: "#fbcfe8" },
  { label: "Orange", value: "#fed7aa" },
];

const TEXT_COLORS = [
  { label: "Default", value: "" },
  { label: "Red", value: "#ef4444" },
  { label: "Amber", value: "#f59e0b" },
  { label: "Green", value: "#10b981" },
  { label: "Blue", value: "#3b82f6" },
  { label: "Violet", value: "#8b5cf6" },
  { label: "Grey", value: "#94a3b8" },
];

export interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  /**
   * How long to wait after typing stops before saving. 0 saves on every
   * keystroke (fine for local dialog state); the drawer debounces so it isn't
   * writing to the store on every character.
   */
  debounceMs?: number;
  className?: string;
  minHeight?: string;
  /** When supplied, typing "@" offers these people. */
  mentionUsers?: User[];
  /** Extra controls rendered at the end of the toolbar (e.g. attach a file). */
  toolbarExtra?: React.ReactNode;
  onEditorReady?: (editor: Editor) => void;
}

interface MentionMenu {
  items: User[];
  command: ((item: { id: string; label: string }) => void) | null;
  rect: { left: number; top: number } | null;
  selected: number;
}

export function RichTextEditor({
  value,
  onChange,
  placeholder = "Write something…",
  debounceMs = 0,
  className,
  minHeight = "120px",
  mentionUsers,
  toolbarExtra,
  onEditorReady,
}: RichTextEditorProps) {
  const usersRef = useRef(mentionUsers ?? []);
  usersRef.current = mentionUsers ?? [];

  const [menu, setMenu] = useState<MentionMenu>({
    items: [],
    command: null,
    rect: null,
    selected: 0,
  });
  const menuRef = useRef(menu);
  menuRef.current = menu;

  const mentionSuggestion: Omit<SuggestionOptions, "editor"> = {
    char: "@",
    items: ({ query }: { query: string }) =>
      usersRef.current
        .filter((user) => user.name.toLowerCase().includes(query.toLowerCase()))
        .slice(0, 6),
    render: () => ({
      onStart: (props) => {
        const rect = props.clientRect?.();
        setMenu({
          items: props.items as User[],
          command: (item) => props.command(item),
          rect: rect ? { left: rect.left, top: rect.bottom + 4 } : null,
          selected: 0,
        });
      },
      onUpdate: (props) => {
        const rect = props.clientRect?.();
        setMenu((current) => ({
          ...current,
          items: props.items as User[],
          command: (item) => props.command(item),
          rect: rect ? { left: rect.left, top: rect.bottom + 4 } : null,
          selected: 0,
        }));
      },
      onKeyDown: (props) => {
        const state = menuRef.current;
        if (props.event.key === "Escape") {
          setMenu({ items: [], command: null, rect: null, selected: 0 });
          return true;
        }
        if (!state.items.length) return false;
        if (props.event.key === "ArrowDown") {
          setMenu((c) => ({ ...c, selected: (c.selected + 1) % c.items.length }));
          return true;
        }
        if (props.event.key === "ArrowUp") {
          setMenu((c) => ({
            ...c,
            selected: (c.selected - 1 + c.items.length) % c.items.length,
          }));
          return true;
        }
        if (props.event.key === "Enter" || props.event.key === "Tab") {
          const picked = state.items[state.selected];
          if (picked && state.command) {
            state.command({ id: picked.id, label: picked.name });
            return true;
          }
        }
        return false;
      },
      onExit: () => setMenu({ items: [], command: null, rect: null, selected: 0 }),
    }),
  };
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  // Saving only on blur loses work whenever blur doesn't fire — closing the
  // drawer, navigating away, or the browser not emitting it. Debounce while
  // typing, then flush on blur and again on unmount so nothing is dropped.
  const pending = useRef<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const flush = useCallback(() => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = undefined;
    }
    if (pending.current !== null) {
      onChangeRef.current(pending.current);
      pending.current = null;
    }
  }, []);

  const queue = useCallback(
    (html: string) => {
      pending.current = html;
      if (debounceMs <= 0) {
        flush();
        return;
      }
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(flush, debounceMs);
    },
    [debounceMs, flush],
  );

  useEffect(() => flush, [flush]);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        link: { openOnClick: false, HTMLAttributes: { rel: "noopener nofollow" } },
      }),
      TextStyle,
      Color,
      Highlight.configure({ multicolor: true }),
      TaskList,
      TaskItem.configure({ nested: true }),
      TableKit.configure({ table: { resizable: true } }),
      Image.configure({ inline: false, allowBase64: true }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      Placeholder.configure({ placeholder }),
      ...(mentionUsers
        ? [
            Mention.configure({
              HTMLAttributes: { class: "mention" },
              suggestion: mentionSuggestion,
            }),
          ]
        : []),
    ],
    content: value || "",
    editorProps: {
      attributes: {
        class: "rich-text focus:outline-none",
        style: `min-height:${minHeight}`,
      },
    },
    onUpdate: ({ editor: e }) => {
      // `isFocused` is the signal that a human made this change. Programmatic
      // content changes (mount, remount, switching task) must never be saved
      // back — that is how an empty document can overwrite a real one.
      if (!e.isDestroyed && e.isFocused) queue(e.getHTML());
    },
    onBlur: () => flush(),
  });

  // Reflect external changes (switching task in the drawer) without clobbering
  // what the user is currently typing.
  useEffect(() => {
    // StrictMode mounts, destroys and remounts; an effect from the first pass
    // can still hold the destroyed instance, and reading from it throws.
    if (!editor || editor.isDestroyed) return;
    const incoming = value || "";
    if (!editor.isFocused && editor.getHTML() !== incoming) {
      editor.commands.setContent(incoming, { emitUpdate: false });
    }
  }, [editor, value]);

  useEffect(() => {
    if (editor && onEditorReady) onEditorReady(editor);
  }, [editor, onEditorReady]);

  if (!editor) {
    return (
      <div
        className={cn(
          "rounded-lg border border-[var(--border)] bg-[var(--muted)]/30",
          className,
        )}
        style={{ minHeight }}
      />
    );
  }

  return (
    <div
      className={cn(
        "overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--background)] focus-within:ring-1 focus-within:ring-[var(--ring)]",
        className,
      )}
    >
      <Toolbar editor={editor} extra={toolbarExtra} />
      <EditorContent editor={editor} className="px-3 py-2" />

      {menu.rect && menu.items.length > 0 && (
        <div
          className="fixed z-[70] w-60 overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--popover)] p-1 shadow-lg"
          style={{ left: menu.rect.left, top: menu.rect.top }}
          role="listbox"
          aria-label="Mention a teammate"
        >
          {menu.items.map((user, index) => (
            <button
              key={user.id}
              type="button"
              role="option"
              aria-selected={index === menu.selected}
              onMouseDown={(event) => {
                event.preventDefault();
                menu.command?.({ id: user.id, label: user.name });
              }}
              className={cn(
                "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[13px]",
                index === menu.selected && "bg-[var(--accent)]",
              )}
            >
              <span
                className="flex size-5 shrink-0 items-center justify-center rounded-full text-[9px] font-semibold text-white"
                style={{ backgroundColor: user.color }}
              >
                {user.initials}
              </span>
              <span className="min-w-0 flex-1 truncate">{user.name}</span>
              <span className="shrink-0 text-[11px] text-[var(--muted-foreground)]">
                {user.title.split(" ")[0]}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Read-only render of description HTML, used outside the editor. */
export function RichTextView({
  html,
  className,
}: {
  html: string;
  className?: string;
}) {
  if (!html.trim()) return null;
  return (
    <div
      className={cn("rich-text", className)}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

function Toolbar({ editor, extra }: { editor: Editor; extra?: React.ReactNode }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [, force] = useState(0);

  // Toolbar state mirrors the selection, so re-render as it moves.
  useEffect(() => {
    if (editor.isDestroyed) return;
    const rerender = () => force((n) => n + 1);
    editor.on("selectionUpdate", rerender);
    editor.on("transaction", rerender);
    return () => {
      if (editor.isDestroyed) return;
      editor.off("selectionUpdate", rerender);
      editor.off("transaction", rerender);
    };
  }, [editor]);

  const pickImage = useCallback(
    (file: File) => {
      if (!file.type.startsWith("image/")) {
        toast.error("That file isn't an image");
        return;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        toast.error("Images must be under 1.5 MB in this demo");
        return;
      }
      const reader = new FileReader();
      reader.onload = () =>
        editor.chain().focus().setImage({ src: String(reader.result) }).run();
      reader.readAsDataURL(file);
    },
    [editor],
  );

  const inTable = editor.isActive("table");

  return (
    <div
      className="flex flex-wrap items-center gap-0.5 border-b border-[var(--border)] bg-[var(--muted)]/35 px-1.5 py-1"
      // Keep focus in the document so commands apply to the selection.
      onMouseDown={(event) => event.preventDefault()}
    >
      <Tb
        icon={Undo2}
        label="Undo"
        onClick={() => editor.chain().focus().undo().run()}
        disabled={!editor.can().undo()}
      />
      <Tb
        icon={Redo2}
        label="Redo"
        onClick={() => editor.chain().focus().redo().run()}
        disabled={!editor.can().redo()}
      />
      <Bar />

      {/* Block type */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="xs" className="gap-1 px-1.5">
            {blockLabel(editor)}
            <ChevronDown className="size-3" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <DropdownMenuItem onSelect={() => editor.chain().focus().setParagraph().run()}>
            <Pilcrow /> Text
          </DropdownMenuItem>
          {([1, 2, 3] as const).map((level) => {
            const Icon = level === 1 ? Heading1 : level === 2 ? Heading2 : Heading3;
            return (
              <DropdownMenuItem
                key={level}
                onSelect={() =>
                  editor.chain().focus().toggleHeading({ level }).run()
                }
              >
                <Icon /> Heading {level}
              </DropdownMenuItem>
            );
          })}
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => editor.chain().focus().toggleBlockquote().run()}>
            <Quote /> Quote
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => editor.chain().focus().toggleCodeBlock().run()}>
            <Code2 /> Code block
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <Bar />

      {/* Inline marks */}
      <Tb icon={Bold} label="Bold" active={editor.isActive("bold")} onClick={() => editor.chain().focus().toggleBold().run()} />
      <Tb icon={Italic} label="Italic" active={editor.isActive("italic")} onClick={() => editor.chain().focus().toggleItalic().run()} />
      <Tb icon={UnderlineIcon} label="Underline" active={editor.isActive("underline")} onClick={() => editor.chain().focus().toggleUnderline().run()} />
      <Tb icon={Strikethrough} label="Strikethrough" active={editor.isActive("strike")} onClick={() => editor.chain().focus().toggleStrike().run()} />
      <Tb icon={Code} label="Inline code" active={editor.isActive("code")} onClick={() => editor.chain().focus().toggleCode().run()} />

      {/* Colour + highlight */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon-sm" aria-label="Colour and highlight">
            <Palette className="size-3.5" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-44">
          <DropdownMenuLabel>Highlight</DropdownMenuLabel>
          <div className="flex flex-wrap gap-1 px-2 pb-1.5">
            {HIGHLIGHTS.map((h) => (
              <button
                key={h.value}
                type="button"
                title={h.label}
                aria-label={`Highlight ${h.label}`}
                onClick={() => editor.chain().focus().toggleHighlight({ color: h.value }).run()}
                className="size-5 rounded border border-[var(--border)]"
                style={{ backgroundColor: h.value }}
              />
            ))}
            <button
              type="button"
              title="Remove highlight"
              aria-label="Remove highlight"
              onClick={() => editor.chain().focus().unsetHighlight().run()}
              className="flex size-5 items-center justify-center rounded border border-[var(--border)] text-[10px]"
            >
              ✕
            </button>
          </div>
          <DropdownMenuSeparator />
          <DropdownMenuLabel>Text colour</DropdownMenuLabel>
          <div className="flex flex-wrap gap-1 px-2 pb-2">
            {TEXT_COLORS.map((c) => (
              <button
                key={c.label}
                type="button"
                title={c.label}
                aria-label={`Text ${c.label}`}
                onClick={() =>
                  c.value
                    ? editor.chain().focus().setColor(c.value).run()
                    : editor.chain().focus().unsetColor().run()
                }
                className="size-5 rounded border border-[var(--border)]"
                style={{ backgroundColor: c.value || "transparent" }}
              />
            ))}
          </div>
        </DropdownMenuContent>
      </DropdownMenu>
      <Bar />

      {/* Lists */}
      <Tb icon={List} label="Bullet list" active={editor.isActive("bulletList")} onClick={() => editor.chain().focus().toggleBulletList().run()} />
      <Tb icon={ListOrdered} label="Numbered list" active={editor.isActive("orderedList")} onClick={() => editor.chain().focus().toggleOrderedList().run()} />
      <Tb icon={ListTodo} label="Checklist" active={editor.isActive("taskList")} onClick={() => editor.chain().focus().toggleTaskList().run()} />
      <Bar />

      {/* Alignment */}
      <Tb icon={AlignLeft} label="Align left" active={editor.isActive({ textAlign: "left" })} onClick={() => editor.chain().focus().setTextAlign("left").run()} />
      <Tb icon={AlignCenter} label="Align centre" active={editor.isActive({ textAlign: "center" })} onClick={() => editor.chain().focus().setTextAlign("center").run()} />
      <Tb icon={AlignRight} label="Align right" active={editor.isActive({ textAlign: "right" })} onClick={() => editor.chain().focus().setTextAlign("right").run()} />
      <Bar />

      {/* Insert */}
      <Tb
        icon={Link2}
        label="Link"
        active={editor.isActive("link")}
        onClick={() => {
          const prev = editor.getAttributes("link").href as string | undefined;
          const url = window.prompt("Link URL", prev ?? "https://");
          if (url === null) return;
          if (url === "") {
            editor.chain().focus().unsetLink().run();
            return;
          }
          editor.chain().focus().setLink({ href: url }).run();
        }}
      />
      <Tb icon={ImageIcon} label="Insert image" onClick={() => fileRef.current?.click()} />
      <Tb
        icon={TableIcon}
        label="Insert table"
        active={inTable}
        onClick={() =>
          editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()
        }
      />
      <Tb icon={Minus} label="Divider" onClick={() => editor.chain().focus().setHorizontalRule().run()} />

      {inTable && (
        <>
          <Bar />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="xs" className="gap-1 px-1.5 text-[var(--primary)]">
                <Columns3 className="size-3.5" /> Table
                <ChevronDown className="size-3" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuLabel>Columns</DropdownMenuLabel>
              <DropdownMenuItem onSelect={() => editor.chain().focus().addColumnBefore().run()}>
                <Columns3 /> Add column before
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => editor.chain().focus().addColumnAfter().run()}>
                <Columns3 /> Add column after
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => editor.chain().focus().deleteColumn().run()}>
                <Trash2 /> Delete column
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuLabel>Rows</DropdownMenuLabel>
              <DropdownMenuItem onSelect={() => editor.chain().focus().addRowBefore().run()}>
                <Rows3 /> Add row before
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => editor.chain().focus().addRowAfter().run()}>
                <Rows3 /> Add row after
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => editor.chain().focus().deleteRow().run()}>
                <Trash2 /> Delete row
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => editor.chain().focus().toggleHeaderRow().run()}>
                Toggle header row
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => editor.chain().focus().mergeOrSplit().run()}>
                Merge / split cells
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem destructive onSelect={() => editor.chain().focus().deleteTable().run()}>
                <Trash2 /> Delete table
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </>
      )}

      {extra}

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) pickImage(file);
          event.target.value = "";
        }}
      />
    </div>
  );
}

function blockLabel(editor: Editor) {
  if (editor.isActive("heading", { level: 1 })) return "Heading 1";
  if (editor.isActive("heading", { level: 2 })) return "Heading 2";
  if (editor.isActive("heading", { level: 3 })) return "Heading 3";
  if (editor.isActive("codeBlock")) return "Code";
  if (editor.isActive("blockquote")) return "Quote";
  return "Text";
}

function Bar() {
  return <Separator orientation="vertical" className="mx-0.5 h-4" />;
}

function Tb({
  icon: Icon,
  label,
  onClick,
  active,
  disabled,
}: {
  icon: typeof Bold;
  label: string;
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      aria-label={label}
      aria-pressed={active}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "size-7",
        active && "bg-[var(--primary)]/15 text-[var(--primary)]",
      )}
    >
      <Icon className="size-3.5" />
    </Button>
  );
}
