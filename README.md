# TC Ticketing Tool — Asana-style ticketing platform (UI only)

A complete, clickable frontend for an Asana-like task-management / ticketing
product. **There is no backend.** Every screen is driven by hand-authored mock
data held in a Zustand store and persisted to `localStorage`, so tasks you
create, move, comment on and complete survive a page refresh.

```bash
pnpm install
pnpm dev        # http://localhost:5173
pnpm build      # typecheck + production build
```

Sign in with any password. The email picks which seed user you become — or use
the **Continue as** buttons on the login screen. `Settings → Reset demo data`
restores the original seed at any time.

---

## Stack

React 18 · TypeScript · Vite 6 · Tailwind CSS v4 · shadcn/ui (Radix) ·
React Router 6 · Zustand (persist) · dnd-kit · Recharts · date-fns · lucide-react

---

## Application flow

```
/login                              mock sign-in + "continue as" user picker
/home                               greeting, my-work stats, up-next, activity, favorites
/my-tasks                           overdue / today / this week / later / completed; list or board
/inbox                              notifications grouped by day, mark read, dismiss
/projects                           project grid, search, team filter, new project
/projects/:id/list                  grouped-by-section table, inline add, inline edit
/projects/:id/board                 kanban across sections, drag & drop
/projects/:id/calendar              month grid, tasks on their due date
/projects/:id/timeline              gantt bars from start → due, today marker
/projects/:id/dashboard             burn-up, workload, section + priority donuts, team table
/search?q=                          tasks, projects, people
/team, /team/:memberId              team + member profiles with their open work
/settings                           profile, user switcher, theme, reset demo data
```

**Task detail** is a right-hand drawer driven by a `?task=<id>` search param, so
it opens over *any* view without unmounting the page behind it, and the URL
stays shareable. It holds the assignee, due date, priority, section, tags,
collaborators, description, subtask checklist, attachments, comment thread and a
live activity feed.

---

## Rich text descriptions

Task descriptions are a full editor (TipTap / ProseMirror), used in both the
create-task dialog and the task drawer:

- **Headings** (H1–H3), paragraphs, blockquotes
- **Bold, italic, underline, strikethrough, inline code**
- **Text colour** and **highlight** swatches
- **Bullet, numbered and checkbox lists** — checklists are tickable in place
- **Tables** with header rows, and add/remove **column** and row controls
- **Code blocks**, dividers, links, text alignment
- **Images**, pasted or uploaded (inlined as data URLs, capped at 1.5 MB since
  everything lives in localStorage)

Markdown input rules work while typing: `# `, `## `, `- `, `1. `, `> `, ` ``` `.

Descriptions are stored as HTML on `Task.description`. Plain-text descriptions
from before still render, and search strips the markup via `htmlToPlainText()`
so queries match what a reader sees rather than tag names.

The editor is `React.lazy`-loaded — ProseMirror is ~150 KB gzipped and only
fetched when a description is actually opened.

### Comments, @mentions and attachments

The comment box is the **same editor** — headings, bullet and checkbox lists,
tables, code, images — plus two extras:

- **@mentions**: type `@` to tag a teammate, arrow keys / Enter to pick. A tagged
  person gets a **mentioned** notification rather than the generic "new comment"
  one, so a direct tag reads differently in the Inbox.
- **Attachments**: files can be attached to a comment or to the task itself.
  Files under 1.5 MB are inlined as data URLs so images preview and files
  download; larger ones keep their name, size and type only (localStorage has to
  hold all of this).

---

## Reports and exports

`/reports` builds a ticket report for a period and slices it by **person**,
project or business:

- Periods: this week, last week, this month, last month, all time
- A ticket counts toward a period if it was **created, completed, or falls due**
  inside it — so work carried over from a previous week still appears
- Headline numbers (tickets, completed, overdue, completion rate) plus
  by-person, by-project and by-business summary tables

Three export formats, all generated client-side:

| Format | Contents |
|---|---|
| **CSV** | One row per ticket, 14 columns, UTF-8 BOM so Excel opens it cleanly |
| **Excel** (`.xlsx`) | Four sheets — Tickets, By person, By project, By business — with auto-fitted columns |
| **PDF** | Landscape A4, summary tables then the ticket list, paginated with a page footer |

`xlsx` and `jspdf` are dynamically imported, so neither is in the main bundle
until an export is actually requested.

## Businesses (clients)

Work is attributed to a client. `Business` is a first-class entity with a dummy
list (Northwind Retail, Vertex Financial, Lumen Health, Orbit Logistics, Harbour
Media, TC Ticketing Tool internal). Each project has a default business, and creating a
task pre-selects it from the chosen project while staying editable per ticket.
It is also editable in the task drawer and available as a board/list filter.

---

## Subtasks and the project checklist template

Every subtask carries its own **assignee, due date and priority**, all editable
inline in the task drawer.

Each project also owns a **default subtask checklist**. Every new ticket created
in that project automatically starts with a copy of it — including each step's
default assignee and priority — so recurring process steps never get retyped.

```
PROJECT: Mobile App Revamp
  Checklist:  1. Design review  (Medium → Ren)
              2. Build          (High   → Luca)
              3. QA pass        (High   → Sofia)
              4. Ship to beta   (Medium → Noah)

  ↓ someone creates a ticket in this project

NEW TICKET "Fix login crash on Android 14"        Subtasks 0/4
  ☐ Design review   Medium  RT     ← copied from the
  ☐ Build           High    LB        project checklist
  ☐ QA pass         High    SM        automatically
  ☐ Ship to beta    Medium  NF
```

- **Edit the checklist** from the **Checklist** button in the project header, or
  define it up front in the Create-project dialog. Steps can be renamed,
  reordered, reassigned and re-prioritised.
- Editing a checklist **never touches tickets that already exist** — it only
  affects tickets created afterwards.
- The Create-task dialog loads the checklist as an **editable list**: pick a
  project and its steps appear pre-filled, then rename them, change each step's
  assignee or priority, remove the ones you don't need, and add your own — all
  before the ticket exists. Switching project reloads that project's checklist,
  and a **Reset to checklist** link restores it once you've edited it. Projects
  with no checklist simply start empty, and you can still add subtasks by hand.
  The ticket is created with exactly the list you see.
- Existing tickets get an **Apply project checklist (n)** button in the drawer.
  It appends only the steps that are missing, so applying twice is harmless, and
  the button disappears once every step is present.
- Applying a checklist is recorded in the task's activity feed
  (*"added 5 subtasks from the project checklist"*).

Four of the six seed projects ship with a checklist; the other two are empty so
both states are visible in the demo.

Model: `Project.subtaskTemplate: SubtaskTemplateItem[]` →
materialised into `Task.subtasks: Subtask[]` by `materializeTemplate()` in
`src/store/data.store.ts`. Each materialisation mints fresh subtask ids, so two
tickets never share a subtask.

`⌘K` / `Ctrl+K` opens a command palette over tasks, projects, people and actions.

---

## Architecture

```
src/
  types/          one file, the whole domain model
  mock/           seed data — users, teams, tags, projects, sections, tasks,
                  comments, activities, notifications  →  seed.ts
  store/
    auth.store.ts   currentUserId, login/logout/switchUser
    data.store.ts   every entity + the complete write API
    ui.store.ts     theme, sidebar, filters, sort, command palette
    selectors.ts    ALL derived reads (filtering, sorting, buckets, chart series)
  hooks/          useTaskDrawer, useThemeEffect, useCurrentUserId
  components/
    ui/           vendored shadcn/ui primitives
    common/       Avatar, chips, pickers, empty states
    task/         TaskCard, TaskRow, TaskDetailDrawer, filters, comments, activity
    board/        dnd-kit board, columns, sortable cards
    project/      header, cards, new-project dialog
    charts/       recharts wrappers + stat tiles
    layout/       AppShell, Sidebar, Topbar, CommandSearch
  pages/          one file per screen; pages/project/* are the five project views
```

### Two rules the codebase follows

1. **Sections are the board columns.** A project owns an ordered `Section[]` and
   a task's `sectionId` is which column it sits in. "Done" is the separate
   `completed` boolean — exactly like Asana. Never conflate the two.
2. **Components never filter raw store arrays inline.** Reads go through
   `store/selectors.ts`, writes go through `data.store.ts` actions. That
   boundary is the seam a real API slots into.

Mutating actions also append an `Activity` row and, where a real product would,
a `Notification` — which is why the inbox and the per-task activity feed fill up
as you use the app rather than sitting static.

### Board drag & drop: never write to the store mid-drag

`BoardView` keeps the in-flight drag in **local state** (`DragPreview`) and calls
`moveTask` exactly once, on drop. Writing to the store from `onDragOver` looks
like it works, but every write re-renders the board → dnd-kit re-measures →
another `onDragOver` fires → another write, which React eventually kills with
*"Maximum update depth exceeded"*. The `setPreview` updater also bails out when
the target column and index are unchanged, which is the second half of the
guard. If you touch the board's drag handlers, keep both properties.

Two related rules keep the board from flickering mid-drag:

- **The column highlight comes from the drag preview, not `useDroppable`'s
  `isOver`.** With `closestCorners`, `over` alternates between a column's id and
  the ids of the cards inside it many times a second, so styling on `isOver`
  makes the column blink. `BoardColumn` takes an `isDropTarget` prop instead and
  stays lit for the whole time the card is over it.
- **`onDragOver` only moves the card *between* columns — never within one.**
  `SortableContext` already slides neighbouring cards aside with CSS transforms.
  Splicing the array as well makes them move twice, and the resulting reflow
  changes which card sits under the pointer, flipping `over` back — so the
  insertion index oscillates between two values and the column's existing cards
  judder. The final index is resolved once, in `onDragEnd`, using a
  `belowMidpoint()` check so the card lands on the correct side of the card you
  dropped it on.
- **Collision detection is pointer-based, not `closestCorners`.** `closestCorners`
  returns droppables the pointer isn't inside, which makes the insertion point
  jump. The board uses `pointerWithin` (falling back to `rectIntersection`), and
  when the hit is a whole column it narrows to the nearest card inside it.
- **The preview reuses object and array identities.** It returns the committed
  map untouched while the card is still in its original slot, gives new arrays
  only to the two affected columns, and re-inserts the *original* task object
  rather than a copy. Combined with a memoised `SortableTaskCard`, this stops
  `MeasuringStrategy.Always` from driving a render/re-measure loop.

---

## Swapping in a real backend

Nothing in `components/` or `pages/` touches storage. To go live:

1. Replace the action bodies in `src/store/data.store.ts` with API calls
   (keep the signatures).
2. Replace the hooks in `src/store/selectors.ts` with query hooks
   (keep the return shapes).
3. Point `src/store/auth.store.ts` at a real session endpoint.
4. Delete `src/mock/` and drop the `persist` middleware.

---

## Mock data

10 people across 3 teams, 6 projects, ~73 tasks, ~80 comments, four project
checklist templates, plus activity and notifications. **All dates are generated relative to `new Date()` at load**, so
"overdue", "due today" and "this week" are always meaningful whenever the demo
is opened.

## Responsive behaviour

Audited at **390px** (iPhone 14) and **320px** (iPhone SE), and re-checked at
desktop width for regressions. No screen has horizontal page overflow; the only
elements wider than the viewport are the Timeline gantt and the dashboard's team
table, both inside deliberate `overflow-x: auto` containers.

What changes on small screens:

| Area | Mobile behaviour |
|---|---|
| Sidebar | Collapses to a hamburger that opens a slide-in sheet |
| Topbar | Search label shortens to "Search…" so the row can't wrap |
| Project header | Name, status, members and actions wrap onto their own lines; the view tabs scroll horizontally |
| Filter bar | Six dropdowns collapse behind a **Filters** toggle with an active-count badge |
| Calendar | Day cells show priority-coloured dots; tapping a day reveals a full agenda list underneath |
| Timeline | Task-name gutter narrows from 240px to 140px |
| Board | Columns scroll horizontally at their normal width |
| Stat tiles | Two per row instead of one |
| Dialogs | 12px side margins, capped at 92dvh, scroll internally |
| Checklist editor | Reorder arrows hide (rows stay fully editable) |

Two layout rules worth keeping if you extend this:

- **`DialogContent` sets `[&>*]:min-w-0`.** Grid children default to
  `min-width: auto` and refuse to shrink below their content, which silently
  pushed dialog contents off-screen on phones.
- **Columns that must line up have fixed widths.** In `TaskRow` the project chip
  (`w-[150px]`), due date (`w-[92px]`) and priority (`w-[58px]`) are fixed, and
  the subtask priority in `SubtaskList` likewise. Letting them size to their
  content makes every element to their left and right land at a different x on
  each row, which reads as a ragged list.
- **`TaskRow` uses container queries, not viewport breakpoints.** It renders both
  in a narrow Home column and a full-width list, so its columns respond to the
  row's own width.

## Not included in this phase

No backend, no real auth, no file uploads (attachments are metadata only), no
realtime/multi-user sync, no automated tests.
