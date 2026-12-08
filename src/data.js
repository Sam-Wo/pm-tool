/**
 * Seed data for the ADX-101 program management tool.
 *
 * Every value here is transcribed verbatim from the production bundle
 * (ADX-101-PM-Tool.html). Numbers were minified in exponent form there
 * (9e5, 15e5, 28.5e6 ...) and are written out in full below; no value has
 * been changed.
 *
 * These are seeds only: once the user edits anything, the live state comes
 * from localStorage (see storage.js) or from a linked Excel workbook.
 */

// ---------------------------------------------------------------------------
// Program
// ---------------------------------------------------------------------------

export const PROGRAM = {
  name: "ADX-101",
  modality: "Trastuzumab-vcMMAE",
  indication: "HER2+ Breast Cancer / Gastric Cancer",
  pi: "Person A",
  pm: "Person B",
};

// ---------------------------------------------------------------------------
// Stages
// ---------------------------------------------------------------------------

/** Display metadata per stage id: long label, short label for narrow chrome, bar colour. */
export const STAGES_META = {
  discovery: {
    label: "Discovery & Target ID",
    short: "Discovery",
    color: "#5B8AF2",
  },
  lead_opt: {
    label: "Lead Optimization / Conjugation",
    short: "Lead Opt",
    color: "#9B6DFF",
  },
  ind: {
    label: "IND-Enabling Studies",
    short: "IND",
    color: "#FF6B9D",
  },
  phase1: {
    label: "Phase I/II Clinical",
    short: "Phase I/II",
    color: "#2DD4BF",
  },
};

/** Canonical stage ordering used by the timeline, Gantt and budget roll-ups. */
export const STAGE_ORDER = ["discovery", "lead_opt", "ind", "phase1"];

export const SEED_STAGES = [
  { id: "discovery", active: true, start: "2024-01-15", end: "2024-06-30" },
  { id: "lead_opt", active: true, start: "2024-04-01", end: "2025-01-15" },
  { id: "ind", active: true, start: "2024-11-01", end: "2026-02-28" },
  { id: "phase1", active: true, start: "2026-02-28", end: "2028-09-30" },
];

// ---------------------------------------------------------------------------
// Activities
//
// Activities are the single source of truth for cost: the Budget tab, the
// allocated-vs-spend chart and the Overview "Spent to Date" KPI all roll these
// up. Per-stage budget sums match BUDGET.approved exactly, and the whole set
// sums to BUDGET.total ($28,500,000).
// ---------------------------------------------------------------------------

export const SEED_ACTIVITIES = [
  {
    id: 1,
    stage: "discovery",
    label: "Target validation (IHC / FISH panel)",
    start: "2024-01-15",
    end: "2024-03-15",
    budget: 900_000,
    spent: 900_000,
  },
  {
    id: 2,
    stage: "discovery",
    label: "Antibody panel screening",
    start: "2024-02-01",
    end: "2024-05-20",
    budget: 1_500_000,
    spent: 1_500_000,
  },
  {
    id: 3,
    stage: "discovery",
    label: "Linker-payload selection",
    start: "2024-04-01",
    end: "2024-06-30",
    budget: 800_000,
    spent: 800_000,
  },
  {
    id: 4,
    stage: "lead_opt",
    label: "Conjugation process dev (DAR 3.5-4.0)",
    start: "2024-04-01",
    end: "2024-08-15",
    budget: 2_100_000,
    spent: 2_100_000,
  },
  {
    id: 5,
    stage: "lead_opt",
    label: "In vitro potency & bystander panel",
    start: "2024-06-01",
    end: "2024-10-01",
    budget: 1_050_000,
    spent: 1_050_000,
  },
  {
    id: 6,
    stage: "lead_opt",
    label: "Xenograft efficacy (NCI-N87, JIMT-1)",
    start: "2024-08-15",
    end: "2024-12-01",
    budget: 1_900_000,
    spent: 1_900_000,
  },
  {
    id: 7,
    stage: "lead_opt",
    label: "Developability & stability screen",
    start: "2024-10-01",
    end: "2025-01-15",
    budget: 750_000,
    spent: 600_000,
  },
  {
    id: 8,
    stage: "ind",
    label: "CMC process development",
    start: "2024-11-01",
    end: "2025-06-30",
    budget: 3_400_000,
    spent: 2_000_000,
  },
  {
    id: 9,
    stage: "ind",
    label: "GMP drug substance & drug product",
    start: "2025-03-01",
    end: "2025-08-30",
    budget: 4_200_000,
    spent: 900_000,
  },
  {
    id: 10,
    stage: "ind",
    label: "GLP rat tox (repeat dose)",
    start: "2025-03-01",
    end: "2025-07-15",
    budget: 1_150_000,
    spent: 850_000,
  },
  {
    id: 11,
    stage: "ind",
    label: "GLP NHP tox (repeat dose)",
    start: "2025-04-15",
    end: "2025-10-15",
    budget: 1_900_000,
    spent: 300_000,
  },
  {
    id: 12,
    stage: "ind",
    label: "Bioanalytical PK / ADA assays",
    start: "2025-01-15",
    end: "2025-12-01",
    budget: 1_100_000,
    spent: 150_000,
  },
  {
    id: 13,
    stage: "ind",
    label: "Pre-IND meeting & IND authoring",
    start: "2025-06-01",
    end: "2026-01-15",
    budget: 750_000,
    spent: 0,
  },
  {
    id: 14,
    stage: "phase1",
    label: "Site activation & study startup",
    start: "2026-03-01",
    end: "2026-06-01",
    budget: 1_300_000,
    spent: 0,
  },
  {
    id: 15,
    stage: "phase1",
    label: "Dose escalation (3+3)",
    start: "2026-06-01",
    end: "2027-06-01",
    budget: 3_400_000,
    spent: 0,
  },
  {
    id: 16,
    stage: "phase1",
    label: "PK / PD & biomarker analysis",
    start: "2026-08-01",
    end: "2027-09-01",
    budget: 900_000,
    spent: 0,
  },
  {
    id: 17,
    stage: "phase1",
    label: "Phase II expansion cohort",
    start: "2028-03-01",
    end: "2028-09-30",
    budget: 1_400_000,
    spent: 0,
  },
];

// ---------------------------------------------------------------------------
// Milestones
// ---------------------------------------------------------------------------

export const SEED_MILESTONES = [
  {
    id: 1,
    stage: "discovery",
    label: "Target validation complete",
    date: "2024-02-15",
    status: "complete",
  },
  {
    id: 2,
    stage: "discovery",
    label: "Lead antibody selection",
    date: "2024-05-20",
    status: "complete",
  },
  {
    id: 3,
    stage: "discovery",
    label: "Linker-payload locked",
    date: "2024-06-25",
    status: "complete",
  },
  {
    id: 4,
    stage: "lead_opt",
    label: "DAR optimization complete",
    date: "2024-08-15",
    status: "complete",
  },
  {
    id: 5,
    stage: "lead_opt",
    label: "In vitro ADC characterization",
    date: "2024-10-01",
    status: "complete",
  },
  {
    id: 6,
    stage: "lead_opt",
    label: "In vivo efficacy (xenograft)",
    date: "2024-12-01",
    status: "complete",
  },
  {
    id: 7,
    stage: "lead_opt",
    label: "Lead ADC candidate selected",
    date: "2025-01-10",
    status: "complete",
  },
  {
    id: 8,
    stage: "ind",
    label: "CMC process development initiated",
    date: "2024-11-15",
    status: "complete",
  },
  {
    id: 9,
    stage: "ind",
    label: "GLP rat tox study initiated",
    date: "2025-03-01",
    status: "complete",
  },
  {
    id: 10,
    stage: "ind",
    label: "GLP NHP tox study initiated",
    date: "2025-04-15",
    status: "in_progress",
  },
  {
    id: 11,
    stage: "ind",
    label: "GMP drug substance lot release",
    date: "2025-08-30",
    status: "upcoming",
  },
  {
    id: 12,
    stage: "ind",
    label: "Pre-IND meeting (FDA)",
    date: "2025-09-01",
    status: "upcoming",
  },
  {
    id: 13,
    stage: "ind",
    label: "GLP tox studies complete",
    date: "2025-10-15",
    status: "upcoming",
  },
  {
    id: 14,
    stage: "ind",
    label: "IND filing",
    date: "2026-01-15",
    status: "upcoming",
  },
  {
    id: 15,
    stage: "ind",
    label: "IND clearance",
    date: "2026-02-28",
    status: "upcoming",
  },
  {
    id: 16,
    stage: "phase1",
    label: "First Patient In (FIH)",
    date: "2026-06-01",
    status: "upcoming",
  },
  {
    id: 17,
    stage: "phase1",
    label: "Dose escalation complete",
    date: "2027-06-01",
    status: "upcoming",
  },
  {
    id: 18,
    stage: "phase1",
    label: "MTD / RP2D established",
    date: "2027-09-01",
    status: "upcoming",
  },
  {
    id: 19,
    stage: "phase1",
    label: "Phase II expansion cohort open",
    date: "2028-03-01",
    status: "upcoming",
  },
];

// ---------------------------------------------------------------------------
// Budget
//
// The approved envelope and the burn series are fixed inputs, NOT derived from
// the activities. The cumulative `actual` series is reported finance actuals
// and deliberately lags the sum of activity `spent`.
// ---------------------------------------------------------------------------

export const BUDGET = {
  total: 28_500_000,
  approved: {
    discovery: 3_200_000,
    lead_opt: 5_800_000,
    ind: 12_500_000,
    phase1: 7_000_000,
  },
  burn: [
    { m: "Jan '24", actual: 200_000, plan: 250_000 },
    { m: "Mar '24", actual: 950_000, plan: 1_000_000 },
    { m: "May '24", actual: 2_100_000, plan: 2_200_000 },
    { m: "Jul '24", actual: 3_700_000, plan: 3_900_000 },
    { m: "Sep '24", actual: 5_500_000, plan: 5_700_000 },
    { m: "Nov '24", actual: 7_400_000, plan: 7_700_000 },
    { m: "Jan '25", actual: 9_500_000, plan: 9_800_000 },
    { m: "Mar '25", actual: 12_050_000, plan: 12_400_000 },
  ],
};

// ---------------------------------------------------------------------------
// CROs and vendors
// ---------------------------------------------------------------------------

export const CROS = [
  {
    id: 1,
    name: "Lonza Biologics",
    type: "CMC / Manufacturing",
    value: 4_200_000,
    status: "active",
    deliverable: "GMP drug substance (ADC)",
    due: "2025-08-30",
    owner: "Person C",
  },
  {
    id: 2,
    name: "Charles River Labs",
    type: "GLP Toxicology",
    value: 2_800_000,
    status: "active",
    deliverable: "Rat & NHP GLP tox studies",
    due: "2025-10-15",
    owner: "Person D",
  },
  {
    id: 3,
    name: "WuXi AppTec",
    type: "Bioanalytical / PK",
    value: 850_000,
    status: "active",
    deliverable: "PK/PD & ADA assay development",
    due: "2025-12-01",
    owner: "Person D",
  },
  {
    id: 4,
    name: "Abzena",
    type: "ADC Conjugation",
    value: 1_200_000,
    status: "complete",
    deliverable: "ADC conjugation & analytics",
    due: "2025-01-15",
    owner: "Person E",
  },
  {
    id: 5,
    name: "SGS Novascreen",
    type: "Analytical / QC",
    value: 620_000,
    status: "active",
    deliverable: "Release & stability testing",
    due: "2025-09-01",
    owner: "Person C",
  },
  {
    id: 6,
    name: "ICON plc",
    type: "Clinical CRO",
    value: 6_500_000,
    status: "pending",
    deliverable: "Phase I trial management",
    due: "2026-06-01",
    owner: "TBD",
  },
  {
    id: 7,
    name: "Covance / Labcorp",
    type: "Central Lab (Clinical)",
    value: 900_000,
    status: "pending",
    deliverable: "Clinical sample processing",
    due: "2026-06-01",
    owner: "TBD",
  },
];

// ---------------------------------------------------------------------------
// Team
// ---------------------------------------------------------------------------

export const TEAM = [
  { id: 1, name: "Person A", role: "Program Director / PI", alloc: 100, stage: "All stages" },
  { id: 2, name: "Person B", role: "Senior Project Manager", alloc: 100, stage: "All stages" },
  { id: 3, name: "Person C", role: "CMC Lead", alloc: 80, stage: "IND-Enabling" },
  { id: 4, name: "Person D", role: "Non-Clinical Lead", alloc: 75, stage: "IND-Enabling" },
  { id: 5, name: "Person E", role: "Discovery / ADC Chemistry", alloc: 25, stage: "Maintenance" },
  { id: 6, name: "Person F", role: "Regulatory Affairs", alloc: 60, stage: "IND-Enabling" },
  { id: 7, name: "Person G", role: "Translational Medicine", alloc: 50, stage: "IND to Phase I" },
];

// ---------------------------------------------------------------------------
// Tasks
//
// Task `stage` is a free-text label from TASK_STAGE_OPTIONS, not a stage id -
// it does not join to STAGES_META. Task `budget` is a small per-task cost in
// dollars and is separate from the activity budget roll-up.
// ---------------------------------------------------------------------------

export const SEED_TASKS = [
  {
    id: 1,
    title: "Finalize GLP NHP tox protocol with CRL",
    due: "2025-06-20",
    priority: "high",
    assignee: "Person D",
    status: "in_progress",
    stage: "IND",
    budget: 12_000,
    notes: "Align on sampling timepoints. Confirm NHP BW <4 kg.",
  },
  {
    id: 2,
    title: "Review Lonza CMC batch manufacturing record",
    due: "2025-06-30",
    priority: "high",
    assignee: "Person C",
    status: "in_progress",
    stage: "IND",
    budget: 0,
    notes: "Batch # LB-2025-0442. Check yield, endotoxin, DAR.",
  },
  {
    id: 3,
    title: "Submit Pre-IND briefing document (FDA)",
    due: "2025-07-15",
    priority: "high",
    assignee: "Person F",
    status: "pending",
    stage: "IND",
    budget: 8_000,
    notes: "Include updated NHP safety data + CMC overview.",
  },
  {
    id: 4,
    title: "ICON RFP evaluation and shortlist",
    due: "2025-07-01",
    priority: "medium",
    assignee: "Person B",
    status: "in_progress",
    stage: "Phase I",
    budget: 5_000,
    notes: "3 proposals received: ICON, PRA, Syneos.",
  },
  {
    id: 5,
    title: "Initiate 3-month stability study interim",
    due: "2025-07-10",
    priority: "medium",
    assignee: "Person C",
    status: "pending",
    stage: "IND",
    budget: 48_000,
    notes: "Conditions: 4°C, 25°C/60% RH, -70°C.",
  },
  {
    id: 6,
    title: "Q2 board program review presentation",
    due: "2025-06-25",
    priority: "high",
    assignee: "Person A",
    status: "pending",
    stage: "All",
    budget: 0,
    notes: "30-min slot. Include IND timeline and budget bridge.",
  },
  {
    id: 7,
    title: "Bioanalytical method validation report (WuXi)",
    due: "2025-08-01",
    priority: "medium",
    assignee: "Person D",
    status: "pending",
    stage: "IND",
    budget: 22_000,
    notes: "Full validation per FDA 2018 BA/BE guidance.",
  },
  {
    id: 8,
    title: "Update integrated development plan (IDP)",
    due: "2025-07-30",
    priority: "low",
    assignee: "Person B",
    status: "pending",
    stage: "All",
    budget: 0,
    notes: "Incorporate revised IND timeline and Phase I design.",
  },
];

/**
 * Choices offered by the task editor's "Stage" select, in bundle order.
 * (Extra export, not in the module contract - the bundle keeps this array
 * next to the seed data and the task form maps over it.)
 */
export const TASK_STAGE_OPTIONS = ["Discovery", "Lead Opt", "IND", "Phase I", "All"];
