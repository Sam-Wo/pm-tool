# ADC Program Management Tool

**One antibody-drug conjugate program on one page, from discovery to the clinic.** A single-page React app for the timeline, budget, vendors, team and tasks of a drug program, with a draggable Gantt chart and Excel sync. It runs entirely in the browser: no server, no account, nothing uploaded.

**[Try it in your browser → sam-wo.github.io/pm-tool](https://sam-wo.github.io/pm-tool/)** · loads with an invented example program; your edits stay in your own browser

![Demo: timeline, overview, budget, vendors, team and tasks, then dark mode](docs/img/demo.gif)

![Overview: stages, activities and milestones on one timeline; six views; Excel sync; no server](docs/img/overview.svg)

> **Every number in this repository is invented.** ADX-101 is a fictional program
> (Trastuzumab-vcMMAE, HER2+ breast / gastric cancer), the team are placeholders
> ("Person A" through "Person G"), the vendors are placeholders ("Vendor A" through
> "Vendor I"), and the dates, budgets and contract values are illustrative. Replace the
> contents of `src/data.js` with your own before using this for anything.

Built to [adc-pm-tool-spec.md](adc-pm-tool-spec.md).

<table>
<tr>
<td><img src="docs/img/timeline.png" alt="Timeline tab with Gantt chart"><br><sub><b>Timeline.</b> Editable stages, activities and milestones with a draggable Gantt chart.</sub></td>
<td><img src="docs/img/overview.png" alt="Overview tab"><br><sub><b>Overview.</b> KPI cards, upcoming milestones and open tasks.</sub></td>
</tr>
<tr>
<td><img src="docs/img/budget.png" alt="Budget tab"><br><sub><b>Budget.</b> Allocated vs. spend by stage, cumulative burn, per-activity costs.</sub></td>
<td><img src="docs/img/tasks.png" alt="Tasks tab"><br><sub><b>Tasks.</b> Add, edit, expand and complete tasks.</sub></td>
</tr>
</table>

## Run

```bash
npm install
npm run dev         # http://localhost:5173
npm run build       # production bundle in dist/
npm run standalone  # standalone/ADX-101-PM-Tool.html — one self-contained file
```

## Views

| Tab | What it does |
|-----|--------------|
| Timeline | Editable stage / activity / milestone tables plus a draggable Gantt chart and Excel sync (default tab) |
| Overview | KPI cards, stage toggle pills, next 5 milestones, top 6 open tasks |
| Budget | Allocated vs spend by stage, cumulative burn (plan vs actual), per-activity cost table |
| CROs | Contract summary and vendor table (read-only) |
| Team | Member cards with FTE allocation bars (read-only) |
| Tasks | Add, edit, expand, and complete tasks |

Light mode is the default; the header 🌙 / ☀️ button switches themes.

## Three levels of timeline detail

| Level | What it is | Gantt rendering |
|-------|-----------|-----------------|
| Stage | The four program phases | Full-height colored bar per track |
| Activity (sub-item) | Work packages inside a stage, e.g. "GLP NHP tox (repeat dose)". Carries dates **and cost** | Indented thin bar under the stage bar |
| Milestone | A single dated point | Dot below the activities, colored by status |

Each stage row in the left panel has a **+ Add activity** button and a `▸ n activities` toggle. Expanding it exposes a label, start date, end date, a stage dropdown for moving the activity elsewhere, and a `×` to remove it. Activities are numerous, so stage rows start collapsed; adding one auto-expands its stage.

An activity that starts before or ends after its parent stage window gets a dashed red outline on the chart and a ⚠ in the editor. Nothing is auto-corrected, since either the stage or the activity may be the one that needs moving.

## Timeline interactions

- Edit a date in the left-hand panel and the matching bar moves immediately.
- Drag any bar body (stage or activity) to shift start and end together; drag either edge to move one date. Stages snap to the nearest month boundary on release, activities to the day. A live date label with the resulting duration shows while dragging.
- Click an activity bar or a milestone dot for a detail card below the chart.
- Toggling a stage on the Overview tab removes its whole track, activities and milestones included.

## One cost model, three views

Activities are the single source of truth for money. Each carries `budget` (allocated) and `spent`, and everything else is derived:

- **Budget tab** lists every activity, grouped under its stage, with editable allocated and spent inputs. Stage rows show the subtotal; the program row shows the total.
- The **allocated vs spend chart** and the Overview **Spent to Date** KPI are both roll-ups, so adding an activity or editing a cost moves them immediately.
- The **linked Excel file** gains `budget` and `spent` columns on the `Activities` sheet, so the same numbers round-trip.

Two numbers are deliberately *not* derived. `BUDGET.total` and the per-stage `BUDGET.approved` amounts are the approved envelope from finance and stay fixed in [src/data.js](src/data.js); the table shows allocated against them and flags a stage as over-allocated or with money unallocated. The cumulative burn chart is also static reported actuals through Mar 2025 and does not track activity edits, which is why its final point sits below the sum of activity spend.

The seed activity costs sum exactly to each stage's approved amount and to the $28.5M program total. A test asserts this, so a mis-keyed seed value fails rather than quietly skewing the charts.

Every activity appears on the Budget tab regardless of the Overview stage toggles. Hiding a stage hides its Gantt track, never its cost line.

## Excel sync

`🔗 Link Excel File` uses the File System Access API, so it appears only in Chrome and Edge. Once linked, the app polls the file every 2 seconds and re-reads it when `lastModified` changes; edits made in the app are written back to the same file (debounced ~0.7s). `📥 Import .xlsx` and `📤 Export .xlsx` work in every browser.

Workbook format, three sheets:

- `Stages`: `id`, `label`, `start`, `end`
- `Activities`: `id`, `stage`, `label`, `start`, `end`, `budget`, `spent`
- `Milestones`: `id`, `stage`, `label`, `date`, `status`

**What matters is what is inside the workbook, not where it lives or what it is called.** The file can sit in any folder, including a OneDrive- or SharePoint-synced one, under any filename. Specifics:

- Sheet names must match those three (case-insensitive; `Subitems` is also accepted for `Activities`). Column headers must match exactly, in row 1.
- `Stages.id` must be one of `discovery`, `lead_opt`, `ind`, `phase1`. Rows with an unknown id are skipped.
- Sheets may be missing. A file with only `Milestones` imports its milestones and leaves stages and activities alone.
- Dates are read as ISO strings, Excel serial numbers, or locale strings such as `1/15/2026`. Unparseable rows are skipped rather than failing the whole import.
- `budget` and `spent` accept plain numbers or hand-typed currency text like `$1,150,000`. Missing or unreadable values become 0, so a workbook predating these columns still imports.
- Writing back rewrites only those three sheets. Any other sheets in the workbook are preserved, but formulas and formatting **inside** the three managed sheets are replaced with plain values.
- Excel for Windows takes an exclusive lock on an open file. If the workbook is open in Excel, write-back fails and the toolbar says so. Close it, or work in one place at a time.
- The file handle is not persisted, so a page reload means clicking `🔗 Link Excel File` again.
- Imported stage rows update dates only. Which stages are toggled on stays a local UI choice.

## Structure

```
src/
  App.jsx              header, tabs, all top-level state
  data.js              program, stages, activities, milestones, budget, CROs, team, tasks
  theme.js             light/dark palettes, badge and status colors
  utils.js             date parsing, timeline percentage math, month/day snapping, formatters
  excel.js             SheetJS read/write, sheet merging, date and currency coercion
  storage.js           localStorage persistence with shape validation
  useExcelLink.js      File System Access linking, polling, write-back
  components/
    ui.jsx             Card, KPI, Badge, Progress, table cells, buttons
    Gantt.jsx          year axis, stage bars, activity sub-bars, drag/resize, milestone dots, TODAY line
    Timeline.jsx       Excel toolbar + editable stage/activity/milestone panel + Gantt
    Budget.jsx         KPIs, roll-up charts, editable per-activity cost table
    Overview.jsx  CROs.jsx  Team.jsx  Tasks.jsx
```

All state lives in `App`; no external state library. CRO and team data are static per the spec, as are the approved budget envelope and the burn series.

Stage, activity, milestone, and task edits persist to localStorage in the current browser, and to the linked workbook when one is linked. A persisted slice that no longer matches the expected shape is discarded in favour of the example data, so a schema change cannot leave someone stuck on a broken saved state. There is no server and no shared state.

## Provenance: this source is a reconstruction

The original `src/` was lost. Everything under `src/` was recovered from the shipped
production bundle, which has no sourcemap, so recovery meant reading minified code; the
spec and the sections above were authoritative only where the bundle was unreadable.

What that means in practice:

- **Data is exact.** `src/data.js` was verified by evaluating every literal in the bundle
  and deep-comparing it against the exports. (Vendor names were replaced with
  placeholders afterwards; nothing else in the data was changed.) All 17 activities, 19 milestones, 7 CROs,
  7 team members and 8 tasks match, and the activity budgets still sum to each stage's
  approved amount and to the $28.5M program total.
- **Strings and numbers were checked against the bundle.** A fidelity checker compared a
  fresh `dist/` against it and listed every user-visible string, date and amount the
  original had and the rebuild did not. It reports none missing: 244/244 strings and
  286/286 values. That checker and the reference bundle stay in the private repository
  this is mirrored from, the bundle being a megabyte of compiled output with no use here.
- **Behaviour is not automatically checked.** Drag and snapping, the Excel round-trip and
  localStorage rehydration were recovered by reading the bundle and reasoning about it.
  There are no tests, so treat the behaviour notes above as the specification.
- Identifier names are new. The bundle's were minified, so every module, function and
  prop name here was chosen during the rebuild. Behaviour is the bundle's; names are not.

### One deliberate divergence

The "Excel sync" section above promises that sheet names match **case-insensitively**.
The original did not do that: it looked up an exact list of `Stages`/`stages`,
`Activities`/`activities`/`Subitems`/`subitems`, `Milestones`/`milestones`, so a sheet
called `STAGES` was silently ignored. The rebuild implements the documented behaviour
rather than the shipped behaviour, because it is a strict superset and the documentation
was the promise made to users. Write-back matches case-insensitively too, so a sheet named
`STAGES` is replaced rather than left behind as a stale duplicate.

## Known defects carried over

Found while reading the bundle and **reproduced, not fixed**, so that the move to hosting
is a port rather than a silent redesign. Worth triaging separately.

Timeline and Gantt
- **A move-drag can squash a bar.** In move mode the start is clamped to the timeline
  start and the end to the timeline end independently, so dragging far enough left pins
  the start at Jan 2024 while the end keeps moving. The bar shrinks instead of stopping,
  and the squashed dates are then snapped and committed. The 7-day minimum only guards
  edge drags.
- **Dragging an activity also opens or closes its detail card.** Activity bars carry both
  `onMouseDown` and `onClick`, and the browser fires the click after mouseup. Stage bars
  have no `onClick` and are unaffected. Very visible.
- A milestone with an unparseable date renders at the far left (Jan 2024) rather than
  being skipped: the position helper returns 0 and the out-of-range guard never fires.
- Toggling a stage off leaves an open detail card showing an item whose track is gone.
- `msPerPx` is captured once at mousedown, so resizing the window mid-drag skews the
  pixel-to-date conversion.
- The drag effect depends on callbacks that are recreated every render, so the window
  listeners are torn down and re-added on every mousemove. Works, but pointless churn.
- No seed activity falls outside its parent stage window, so the dashed-red-outline path
  has no example to exercise. Drag a bar to see it.

Excel sync
- **An unknown `stage` on the Activities or Milestones sheet silently becomes `ind`.**
  Only `Stages.id` is validated and skipped; a typo elsewhere quietly moves work into
  IND-Enabling.
- Rows fall back to a positional id (`Number(row.id) || index + 1`), which can collide
  with another row's real id.
- Export writes the stage label, but import ignores the stage `label` column entirely, so
  editing a stage name in the workbook does nothing.

Budget and Overview
- **The program Remaining row stops being the sum of the stage rows after an allocation
  edit.** Stage rows show `allocated - spent`; the program row shows `BUDGET.total - spent`.
  They agree only because the seed allocations happen to sum to the total. The
  "% Utilized" KPI and the program utilization bar are likewise `spent / BUDGET.total`,
  not `spent / allocated`.
- Overview's milestone dots have no colour for `pending`, so such a milestone renders an
  invisible dot. The badge handles it correctly; only the dot is affected.
- "Days to IND Filing" scans all milestones regardless of the stage toggles, while the
  milestone list directly below it is filtered by them. Possibly intentional, but it is
  an inconsistency a reader will notice.
- The Budget table's stage rows render an empty, styled "Dates" cell.
- `Math.round(spent / BUDGET.total * 100)` is unguarded and would print `NaN%` if the
  approved total were ever 0.

Elsewhere
- The compact currency formatter chooses its unit from the absolute value but prints the
  signed one, so a negative renders as `$-1.2M`. Call sites work around it by negating
  first, which is why it has never shown.
- `Team.jsx` hard-codes the program name in its "FTE allocated to ADX-101" line instead of
  reading `PROGRAM.name`. Identical output today; stale if the program is ever renamed.
- A task's `stage` is free text (`"IND"`, `"Phase I"`, `"All"`) and does not join to the
  stage ids (`ind`, `phase1`). A task's `budget` is a small per-task amount and is **not**
  part of the $28.5M roll-up; never sum the two together.

### Tidy-ups the rebuild left behind

Parallel reconstruction produced some duplication that is safe but worth collapsing:
`SectionTitle`, `inputStyle`, `Field`, `Dot` and `Empty` each exist in more than one
component, because `ui.jsx`'s export list was fixed up front. A `ui-extras.jsx` would
collapse roughly six copies into one. `excel.js` also carries its own ISO date helpers
that duplicate `utils.js`.

## Sharing it for feedback

`npm run standalone` produces **`standalone/ADX-101-PM-Tool.html`**, a single ~1 MB file with React, Recharts, and SheetJS inlined. No server, no install: the recipient double-clicks it and the whole tool opens, offline. The build fails rather than shipping if anything is still referenced externally.

How to get it to people:

- **Put it in a Teams channel or SharePoint folder and share the link.** Colleagues download and open it. This is the reliable route. Do not email it as an attachment: Exchange commonly strips `.html` attachments, and a recipient who does get one sees a security warning.
- Each person's edits are saved in **their own browser** (localStorage) and survive a refresh. The header shows `saved locally HH:MM` with a **reset to example data** link. Nothing is shared or uploaded; two reviewers never see each other's changes. That is fine for collecting reactions, and is the reason this is a feedback build rather than a planning system.
- The header **✉️ Feedback** button opens a pre-filled email with the current tab and item counts appended. The address is a build setting, `VITE_FEEDBACK_TO`, not a constant in the source — see [.env.example](.env.example). Set it in a local `.env` before running `npm run standalone`, or the button will not appear at all. It is kept out of the source because this tool is mirrored to a public repository, where a hardcoded mailbox would be a published one.
- Ask reviewers to hit **📤 Export .xlsx** if they want to send back concrete date or cost changes rather than describe them.

Two limits to set expectations on. Opening from `file://` may hide the **🔗 Link Excel File** button, because that API is restricted to secure contexts; the button feature-detects, so it simply will not render and Import / Export still work. And nothing merges: if two people both edit, you are reconciling by hand or by exported workbook.

When IT infrastructure settles, hosting the same code at a URL with a SharePoint list behind it is the path to real multi-user editing. Nothing here blocks that; only the persistence layer would change.

## Hosting

There is no backend, so any static host will serve it: `npm run build`, publish `dist/`.
A container recipe is included.

```bash
docker build -t adc-pm-tool --build-arg PM_BASE=/ .
docker run --rm -p 8080:80 adc-pm-tool
```

A GitHub Actions workflow ([.github/workflows/pages.yml](.github/workflows/pages.yml)) builds
the app with `PM_BASE` set to the repository path and publishes it to GitHub Pages on every
push to `main`.

`PM_BASE` is the path the app is mounted at, default `/pm/`, which is what a reverse
proxy serving it at a sub-path wants. Use `/` for the root of a host.

Persistence is per-browser localStorage either way: two people opening the same URL get
two private copies, and nothing is sent anywhere. See "What is and is not saved" below,
and "Multi-user: what it would take" for the shape of the alternative.

## Making it your programme

The tool shipped describing exactly one programme, ADX-101, with four fixed stages and a
fixed five-year chart. All three are now editable and all three persist with everything
else.

**Programme details.** The pencil beside the title opens inline fields for name, modality,
indication, PI and PM.

**Chart window.** The Timeline toolbar has a *Window* start and end, plus **Fit to data**,
which snaps the window to the dates actually in the plan with a month of padding. The axis
years follow the window, so narrowing it drops years rather than leaving empty columns.
Narrowing the window only changes what is drawn - bars outside it are hidden, never moved
or edited, and they keep their costs on the Budget tab.

**Stages.** Each stage row on the Timeline tab carries a colour swatch, its name, and an x
to remove it, with its dates on the line below. **+ Add stage** appends one.

There is exactly **one** stage name and it is what the chart draws. An earlier version had a
separate short name for the chart, which meant renaming a stage on the left changed nothing
on the right until you also edited the second field. Long names are cut with an ellipsis in
the chart label column, on the pills and on the Budget bar axis, with the full text in the
tooltip; the stored `short` field is kept only so older saves round-trip and now simply
follows the name.

Two things worth knowing about stages:

- **Removing a stage also removes its activities and milestones**, and the confirmation
  says how many. The alternative - leaving them orphaned - is worse: their costs would
  stay in the Budget roll-up while having no track to appear on.
- **A stage id never changes, even when you rename it.** Activities and milestones point at
  the id, so renaming "IND-Enabling Studies" to something else keeps every row attached.
  Stages you add get a generated id (`stage_5` and so on) rather than one derived from
  the name.

### The approved budget envelope does not follow

`BUDGET.total` and the per-stage `BUDGET.approved` amounts in `src/data.js` are still
the fixed figures from the ADX-101 example, and are deliberately **not** derived from the
activities (see "One cost model, three views"). Consequences once you restructure:

- A stage you add has no approved amount, so its Approved column shows a dash and no
  over/under flag - not a false "over budget".
- The programme total is still $28.5M, so adding a stage with real costs will make the
  programme read as over-allocated even when every stage looks sane.

If the tool is being pointed at a different programme, those two numbers want editing in
`src/data.js`, or making editable in the UI - that is a product decision rather than a
bug, so it has been left alone.

## What is and is not saved

Edits are saved, but only into **the browser you made them in**. There is no server-side
state. The whole editable state - the program record, stages, activities, milestones,
tasks and the dark-mode flag - is written to one localStorage key, `adx101-pm-tool`,
debounced 400 ms after the last change. The header's `saved locally HH:MM` is the real
write time: it only updates when the write actually succeeded.

What that does and does not survive:

| | |
|---|---|
| Reload, navigating away, closing the tab | **Kept** |
| A redeploy of the tool | **Kept** - localStorage is keyed to the origin, not the build |
| A different browser, profile, device, or a private window | **Lost** - each has its own store |
| Clearing site data | **Lost** |
| Another person opening the same URL | They see the example data, never your edits |

Two consequences worth stating plainly:

- **The hosted copy and the standalone file do not share anything.** A file opened from
  disk is a `file://` origin; the hosted tool is an `https://` origin. Anyone who has been
  editing their own copy of `ADX-101-PM-Tool.html` will not see that work at `/pm/`. The
  migration path is Export .xlsx from the old copy, Import .xlsx into the hosted one.
- **Nothing is backed up.** The only durable copy of a plan is an exported workbook. For
  anything that matters, use Export .xlsx, or link a workbook and let it write through.

Adding a field to the program record does not invalidate anyone's save: a missing key
falls back to the seed value (`hydrateRecord`). Changing the *shape* of a saved slice does
- that is what `STORAGE_VERSION` is for, and bumping it discards every existing save.

## Multi-user: what it would take

Not supported today, and the gap is persistence only. The component tree already keeps all
state in `App` and writes through a single module (`storage.js`), so the swap is contained:
replace `loadState`/`saveState` with calls to a small API backed by a database. No
component needs to change.

What genuinely has to be decided, in rough order of difficulty:

1. **Identity.** Shared state needs to know who is editing. That means SSO, which is
   should be the gate before real program data goes in at all. This is the real
   blocker, and it is not a code problem.
2. **Concurrency semantics.** A single shared document with last-write-wins plus a
   "someone else changed this, reload" banner is modest work and probably enough for a
   team of this size. Per-field merging is meaningfully harder. Live collaborative editing
   - two people dragging bars at once - is a different class of problem again, and nothing
   about how this tool is used suggests it is worth the cost.
3. **History.** Once edits are shared, "who moved the IND date?" becomes a fair question.
   An append-only change log is cheap if designed in at the start and awkward to retrofit.

Until then the honest description is: a shared *viewer* with private scratch state. Two
people can both open `/pm/`, but they are editing separate copies and nothing merges.
