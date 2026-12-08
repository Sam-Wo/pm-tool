# ADC Project Management Tool — Build Spec

## What this is

A single-page React app for managing a single ADC (Antibody-Drug Conjugate) biotech drug development program. Pre-populated with realistic example data for a fictional program called **ADX-101** (Trastuzumab-vcMMAE, HER2+ Breast Cancer / Gastric Cancer).

## Tech stack

- **React 18** (hooks only, no class components)
- **Recharts** for budget charts
- **SheetJS (xlsx)** for Excel import/export
- **Vite** or Create React App — your choice
- No other dependencies required

---

## Views (tab navigation)

The app has a fixed header and a tab bar with six views:

1. Overview
2. Timeline
3. Budget
4. CROs
5. Team
6. Tasks

---

## Data model

All data lives in React state. Start with these defaults.

### Program (static)
```js
const PROGRAM = {
  name: "ADX-101",
  modality: "Trastuzumab-vcMMAE",
  indication: "HER2+ Breast Cancer / Gastric Cancer",
  pi: "Dr. Sarah Chen",
  pm: "James O'Brien",
};
```

### Stage metadata (static)
```js
const STAGE_META = {
  discovery: { label: "Discovery & Target ID",           short: "Discovery",  color: "#5B8AF2" },
  lead_opt:  { label: "Lead Optimization / Conjugation", short: "Lead Opt",   color: "#9B6DFF" },
  ind:       { label: "IND-Enabling Studies",            short: "IND",        color: "#FF6B9D" },
  phase1:    { label: "Phase I/II Clinical",             short: "Phase I/II", color: "#2DD4BF" },
};
```

### Stages (stateful — dates are editable)
```js
[
  { id: "discovery", active: true, start: "2024-01-15", end: "2024-06-30" },
  { id: "lead_opt",  active: true, start: "2024-04-01", end: "2025-01-15" },
  { id: "ind",       active: true, start: "2024-11-01", end: "2026-02-28" },
  { id: "phase1",    active: true, start: "2026-02-28", end: "2028-09-30" },
]
```

### Milestones (stateful)
```js
[
  { id:1,  stage:"discovery", label:"Target validation complete",        date:"2024-02-15", status:"complete"    },
  { id:2,  stage:"discovery", label:"Lead antibody selection",           date:"2024-05-20", status:"complete"    },
  { id:3,  stage:"discovery", label:"Linker-payload locked",             date:"2024-06-25", status:"complete"    },
  { id:4,  stage:"lead_opt",  label:"DAR optimization complete",         date:"2024-08-15", status:"complete"    },
  { id:5,  stage:"lead_opt",  label:"In vitro ADC characterization",     date:"2024-10-01", status:"complete"    },
  { id:6,  stage:"lead_opt",  label:"In vivo efficacy (xenograft)",       date:"2024-12-01", status:"complete"    },
  { id:7,  stage:"lead_opt",  label:"Lead ADC candidate selected",       date:"2025-01-10", status:"complete"    },
  { id:8,  stage:"ind",       label:"CMC process development initiated", date:"2024-11-15", status:"complete"    },
  { id:9,  stage:"ind",       label:"GLP rat tox study initiated",       date:"2025-03-01", status:"complete"    },
  { id:10, stage:"ind",       label:"GLP NHP tox study initiated",       date:"2025-04-15", status:"in_progress" },
  { id:11, stage:"ind",       label:"GMP drug substance lot release",    date:"2025-08-30", status:"upcoming"    },
  { id:12, stage:"ind",       label:"Pre-IND meeting (FDA)",             date:"2025-09-01", status:"upcoming"    },
  { id:13, stage:"ind",       label:"GLP tox studies complete",          date:"2025-10-15", status:"upcoming"    },
  { id:14, stage:"ind",       label:"IND filing",                        date:"2026-01-15", status:"upcoming"    },
  { id:15, stage:"ind",       label:"IND clearance",                     date:"2026-02-28", status:"upcoming"    },
  { id:16, stage:"phase1",    label:"First Patient In (FIH)",            date:"2026-06-01", status:"upcoming"    },
  { id:17, stage:"phase1",    label:"Dose escalation complete",          date:"2027-06-01", status:"upcoming"    },
  { id:18, stage:"phase1",    label:"MTD / RP2D established",            date:"2027-09-01", status:"upcoming"    },
  { id:19, stage:"phase1",    label:"Phase II expansion cohort open",    date:"2028-03-01", status:"upcoming"    },
]
```

Status values: `"complete"` | `"in_progress"` | `"upcoming"`

### Budget (static — not editable in this version)
```js
{
  total: 28500000,
  stages: [
    { id: "discovery", name: "Discovery",  budget: 3200000,  spent: 3200000  },
    { id: "lead_opt",  name: "Lead Opt",   budget: 5800000,  spent: 5650000  },
    { id: "ind",       name: "IND",        budget: 12500000, spent: 4200000  },
    { id: "phase1",    name: "Phase I/II", budget: 7000000,  spent: 0        },
  ],
  burn: [
    { m: "Jan '24", actual: 200000,   plan: 250000   },
    { m: "Mar '24", actual: 950000,   plan: 1000000  },
    { m: "May '24", actual: 2100000,  plan: 2200000  },
    { m: "Jul '24", actual: 3700000,  plan: 3900000  },
    { m: "Sep '24", actual: 5500000,  plan: 5700000  },
    { m: "Nov '24", actual: 7400000,  plan: 7700000  },
    { m: "Jan '25", actual: 9500000,  plan: 9800000  },
    { m: "Mar '25", actual: 12050000, plan: 12400000 },
  ],
}
```

### CROs (static — read-only table)
```js
[
  { id:1, name:"Lonza Biologics",    type:"CMC / Manufacturing",    value:4200000, status:"active",   deliverable:"GMP drug substance (ADC)",        due:"2025-08-30", owner:"Dr. Marcus Webb"  },
  { id:2, name:"Charles River Labs", type:"GLP Toxicology",         value:2800000, status:"active",   deliverable:"Rat & NHP GLP tox studies",       due:"2025-10-15", owner:"Dr. Priya Sharma" },
  { id:3, name:"WuXi AppTec",        type:"Bioanalytical / PK",     value:850000,  status:"active",   deliverable:"PK/PD & ADA assay development",   due:"2025-12-01", owner:"Dr. Priya Sharma" },
  { id:4, name:"Abzena",             type:"ADC Conjugation",        value:1200000, status:"complete", deliverable:"ADC conjugation & analytics",     due:"2025-01-15", owner:"Dr. Lin Zhang"    },
  { id:5, name:"SGS Novascreen",     type:"Analytical / QC",        value:620000,  status:"active",   deliverable:"Release & stability testing",     due:"2025-09-01", owner:"Dr. Marcus Webb"  },
  { id:6, name:"ICON plc",           type:"Clinical CRO",           value:6500000, status:"pending",  deliverable:"Phase I trial management",        due:"2026-06-01", owner:"TBD"              },
  { id:7, name:"Covance / Labcorp",  type:"Central Lab (Clinical)", value:900000,  status:"pending",  deliverable:"Clinical sample processing",      due:"2026-06-01", owner:"TBD"              },
]
```

### Team (static — read-only cards)
```js
[
  { id:1, name:"Dr. Sarah Chen",    role:"Program Director / PI",     alloc:100, stage:"All stages"    },
  { id:2, name:"James O'Brien",     role:"Senior Project Manager",    alloc:100, stage:"All stages"    },
  { id:3, name:"Dr. Marcus Webb",   role:"CMC Lead",                  alloc:80,  stage:"IND-Enabling"  },
  { id:4, name:"Dr. Priya Sharma",  role:"Non-Clinical Lead",         alloc:75,  stage:"IND-Enabling"  },
  { id:5, name:"Dr. Lin Zhang",     role:"Discovery / ADC Chemistry", alloc:25,  stage:"Maintenance"   },
  { id:6, name:"Kate Morrison",     role:"Regulatory Affairs",        alloc:60,  stage:"IND-Enabling"  },
  { id:7, name:"Dr. Tom Harada",    role:"Translational Medicine",    alloc:50,  stage:"IND → Phase I" },
]
```

### Tasks (stateful — fully editable)
```js
[
  { id:1, title:"Finalize GLP NHP tox protocol with CRL",       due:"2025-06-20", priority:"high",   assignee:"Dr. Priya Sharma", status:"in_progress", stage:"IND",     budget:12000, notes:"Align on sampling timepoints. Confirm NHP BW <4 kg." },
  { id:2, title:"Review Lonza CMC batch manufacturing record",   due:"2025-06-30", priority:"high",   assignee:"Dr. Marcus Webb",  status:"in_progress", stage:"IND",     budget:0,     notes:"Batch # LB-2025-0442. Check yield, endotoxin, DAR." },
  { id:3, title:"Submit Pre-IND briefing document (FDA)",        due:"2025-07-15", priority:"high",   assignee:"Kate Morrison",    status:"pending",     stage:"IND",     budget:8000,  notes:"Include updated NHP safety data + CMC overview." },
  { id:4, title:"ICON RFP evaluation and shortlist",             due:"2025-07-01", priority:"medium", assignee:"James O'Brien",    status:"in_progress", stage:"Phase I", budget:5000,  notes:"3 proposals received: ICON, PRA, Syneos." },
  { id:5, title:"Initiate 3-month stability study interim",      due:"2025-07-10", priority:"medium", assignee:"Dr. Marcus Webb",  status:"pending",     stage:"IND",     budget:48000, notes:"Conditions: 4°C, 25°C/60% RH, -70°C." },
  { id:6, title:"Q2 board program review presentation",          due:"2025-06-25", priority:"high",   assignee:"Dr. Sarah Chen",   status:"pending",     stage:"All",     budget:0,     notes:"30-min slot. Include IND timeline and budget bridge." },
  { id:7, title:"Bioanalytical method validation report (WuXi)", due:"2025-08-01", priority:"medium", assignee:"Dr. Priya Sharma", status:"pending",     stage:"IND",     budget:22000, notes:"Full validation per FDA 2018 BA/BE guidance." },
  { id:8, title:"Update integrated development plan (IDP)",      due:"2025-07-30", priority:"low",    assignee:"James O'Brien",    status:"pending",     stage:"All",     budget:0,     notes:"Incorporate revised IND timeline and Phase I design." },
]
```

Task status: `"pending"` | `"in_progress"` | `"done"`
Task priority: `"high"` | `"medium"` | `"low"`

---

## Feature requirements by view

### Header (always visible)
- Program name, modality, indication, PI, PM
- Active stage pills (colored by stage)
- Light/dark mode toggle button (🌙 / ☀️) — **light mode is the default**

### Tab: Overview
- Four KPI cards: Total Budget, Spent to Date, Active CROs (count), Days to IND Filing
- Stage toggle pills — clicking toggles a stage's `active` flag, which filters milestones and timeline
- Upcoming milestones list (next 5, filtered to active stages, sorted by date)
- Open tasks list (top 6, sorted by priority: high → medium → low)

### Tab: Timeline (most complex — two-panel layout)

**Left panel (~380px wide): editable data tables**

*Stages table* — one row per stage:
- Color dot, stage short name, start date input, end date input
- Editing a date instantly updates the Gantt bar on the right

*Milestones table* — scrollable, one row per milestone:
- Color dot (stage color), label text input, date input, status dropdown
- `+ Add` button to append a new milestone row
- Delete button (×) per row

**Right panel (flex 1): Gantt chart**
- Timeline spans 2024–2029
- Year axis labels at the top
- One horizontal track per active stage
- Each track shows:
  - A colored, draggable bar from `stage.start` to `stage.end`
  - Left and right resize handles on the bar edges
  - Milestone dots positioned by date, colored by status (green=complete, amber=in_progress, gray=upcoming)
  - A red "TODAY" vertical line
- **Drag interactions:**
  - Drag bar body → shifts start + end together
  - Drag left edge → adjusts start date only
  - Drag right edge → adjusts end date only
  - Dates snap to nearest month boundary on release
  - Live date label shown while dragging
- Clicking a milestone dot shows a detail card below the chart
- Legend: Complete / In progress / Upcoming / Today

**Excel toolbar** (above the split layout):
- `🔗 Link Excel File` button — uses **File System Access API** (`window.showOpenFilePicker`). Opens a `.xlsx` file, reads it, and stores the file handle. Polls the file every 2 seconds; if `lastModified` changes, re-reads and updates the Gantt. When the user edits dates in the tables, writes back to the same file automatically. Only show this button if `window.showOpenFilePicker` exists (Chrome/Edge).
- `📥 Import .xlsx` — traditional file input fallback (all browsers). Reads a file via FileReader.
- `📤 Export .xlsx` — downloads current stages + milestones as an Excel file.
- Sync status badge showing linked filename or last sync time.

**Excel format** — two sheets:
- `Stages`: columns `id`, `label`, `start`, `end`
- `Milestones`: columns `id`, `stage`, `label`, `date`, `status`

### Tab: Budget
- Four KPI cards: Total Budget, Spent to Date, Remaining, % Utilized
- Grouped bar chart (Recharts `BarChart`): Budget vs Spent per stage. Use the stage color for the Spent bar.
- Cumulative burn rate line chart (Recharts `LineChart`): Plan (dashed) vs Actual.
- Budget breakdown table with progress bars.

### Tab: CROs
- Summary row: total contract value, count of active / pending / complete
- Table: Organization, Category, Value, Status badge, Deliverable, Due date, Owner
- Read-only.

### Tab: Team
- Grid of cards, one per team member
- Each card: initials avatar, name, role, stage assignment, FTE allocation bar
- Allocation bar color: red ≥ 80%, amber ≥ 50%, blue < 50%
- Read-only.

### Tab: Tasks
- `+ Add task` button opens an inline form at the top
- Add form fields: title, assignee (dropdown from team list), priority, stage, due date, budget estimate, notes
- Open tasks list sorted by priority (high first)
- Each task row:
  - Checkbox to toggle done/pending
  - Title, assignee, stage, due date, budget (if > 0)
  - Status badge, priority dot
  - Expand toggle (▼ / ▲)
- Expanded task panel shows editable fields:
  - Assignee dropdown (team list)
  - Priority dropdown
  - Budget number input
  - Notes textarea
- Completed tasks shown in a separate "Completed" section below

---

## Light / dark mode

Default: **light mode**.

Toggle with a 🌙/☀️ button in the header. Toggling updates `document.body.style.background` via `useEffect`.

**Light theme:**
```js
bg: "#F7F8FC",  card: "#FFFFFF",  surface: "#F1F3F9",
border: "#DDE3EE",  borderMid: "#C4CEDF",  navBg: "#FFFFFF",
textPrimary: "#0F172A",  textSecondary: "#64748B",  textMuted: "#94A3B8"
```

**Dark theme:**
```js
bg: "#0D1117",  card: "#131925",  surface: "#0F1419",
border: "#1E2840",  borderMid: "#2A3652",  navBg: "#10151F",
textPrimary: "#E0E6F0",  textSecondary: "#7B8BA8",  textMuted: "#4B5673"
```

Status badge colors adapt:
- Light: complete=`#DCFCE7`/`#16A34A`, in_progress=`#FEF9C3`/`#CA8A04`, upcoming=`#F1F5F9`/`#64748B`
- Dark: complete=`#173322`/`#34D399`, in_progress=`#2E2108`/`#FBBF24`, upcoming=`#141E34`/`#4B6388`

Stage colors (discovery blue, lead_opt violet, ind pink, phase1 teal) stay the same in both modes.

---

## Notes for implementation

- Keep all state in the top-level `App` component. No external state library needed.
- The Gantt drag uses `window.addEventListener("mousemove")` / `"mouseup"` via `useEffect` — clean up listeners on return.
- For the timeline, a percentage-based positioning system works well: define `T0 = new Date("2024-01-01")` and `T1 = new Date("2029-01-01")` as the full timeline span, then `pct(date) = (date - T0) / (T1 - T0) * 100` gives each date as a % of the chart width.
- The File System Access API (`showOpenFilePicker`, `createWritable`) only exists in Chrome/Edge. Wrap in a feature check before rendering that button.
- SheetJS reads/writes Excel: `XLSX.read(arrayBuffer, {type:"array"})` to parse, `XLSX.write(workbook, {type:"array", bookType:"xlsx"})` to serialize, `XLSX.writeFile(wb, filename)` to download.
