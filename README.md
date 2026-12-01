# NEUROTRACE — THE EVIDENCE ATLAS

**Beyond Image Analysis. Towards Trustworthy Drug-Screening Evidence.**

*Evidence-First, Reliability-Aware Brain Organoid Drug Screening Intelligence*

[![Problem Statement](https://img.shields.io/badge/Problem_Statement-TX--BPH--03-172923?style=flat-square)](docs/research/dataset-and-integrity.md)
[![Category](https://img.shields.io/badge/Category-Biotechnology_%26_Pharmacy-356657?style=flat-square)](#3-problem-statement--research-bottlenecks)
[![Team](https://img.shields.io/badge/Team-Ciroc-172923?style=flat-square)](#19-team--contribution-information)
[![Status](https://img.shields.io/badge/Status-Interactive_Frontend_Prototype-D5AD67?style=flat-square&labelColor=172923)](#10-current-interactive-frontend-prototype)
[![Reference Dataset](https://img.shields.io/badge/Dataset_Context-Schr%C3%B6ter_et_al._2024-356657?style=flat-square)](https://zenodo.org/records/10301912)

---

### Launch the Live Interactive Frontend Prototype

> **[Open NEUROTRACE — The Evidence Atlas (Interactive Prototype)](https://ai.studio/apps/3948136c-afda-438e-9985-7067f34c67c2?fullscreenApplet=true)**
>
> *Fully clickable 10-screen React + TypeScript browser prototype with interactive 96-well plate planning, client-side CSV manifest parsing, layered microscopy inspection, 6-layer Failure Autopsy, provenance graph traversal, and Markdown report export. Clearly watermarked synthetic demonstration mode is toggleable to an empty local-user workspace.*

![NEUROTRACE Research Command Centre showing E-CARFA six-dimension evidence overview, dual-zone organoid geometry, and synthetic demo provenance banner](docs/screenshots/01-research-command-centre.png)
*Figure 1 — Research Command Centre (`01`): Editorial workspace displaying the sculptural Dual-Zone organoid reference, six independent E-CARFA reliability dimensions, workflow shortcuts, and persistent synthetic-data provenance banner.*

---

### Contents

1. [Executive Overview](#2-executive-overview)
2. [Problem Statement & Research Bottlenecks](#3-problem-statement--research-bottlenecks)
3. [Proposed Solution](#4-proposed-solution)
4. [Innovation & Uniqueness](#5-innovation--uniqueness)
5. [E-CARFA Architecture & Six Evidence Dimensions](#6-e-carfa-architecture--six-evidence-dimensions)
6. [Failure Autopsy — Signature Capability](#7-failure-autopsy--signature-capability)
7. [All Ten Application Modules](#8-all-ten-application-modules)
8. [System Architecture & Workflow](#9-system-architecture--workflow)
9. [Current Interactive Frontend Prototype](#10-current-interactive-frontend-prototype)
10. [Screenshots & Feature Demonstrations](#11-screenshots--feature-demonstrations)
11. [Technology Stack — Implemented vs. Planned](#12-technology-stack--implemented-vs-planned)
12. [Scientific Dataset & Research Foundation](#13-scientific-dataset--research-foundation)
13. [Dataset Limitations & Scientific Integrity](#14-dataset-limitations--scientific-integrity)
14. [MVP Acceptance Criteria](#15-mvp-acceptance-criteria)
15. [Development Roadmap](#16-development-roadmap)
16. [Installation & Local Execution](#17-installation--local-execution)
17. [Project Structure](#18-project-structure)
18. [Team & Contribution Information](#19-team--contribution-information)
19. [References & Acknowledgements](#20-references--acknowledgements)
20. [Responsible-Use Statement & Current Limitations](#21-responsible-use-statement--current-limitations)

---

## 2. Executive Overview

Human iPSC-derived brain organoids offer a physiologically rich 3D model for central nervous system (CNS) drug discovery and neurotoxicity screening, yet brightfield organoid screening suffers from an acute **evidence reliability gap**. Subtle optical drift, unverified pixel-to-micron calibrations across microscopes, plate perimeter evaporation, missing longitudinal time points, and pseudoreplicated statistics frequently masquerade as promising drug responses.

**NEUROTRACE — The Evidence Atlas** addresses problem statement **TX-BPH-03 (AI-Assisted Analysis Platform for Brain Organoid Drug Screening)** by reframing screening software from a black-box image-to-chart calculator into an **evidence-first, reliability-aware research workbench**. Instead of silently generating headline potency numbers, NEUROTRACE tracks provenance from prospective 96-well plate design through microscopy inspection, longitudinal lineage tracking, and limitation-aware reporting—continuously governed by our proposed **E-CARFA** six-dimension reliability framework and **Failure Autopsy** investigation engine.

This repository currently ships a **complete, interactive 10-screen React + TypeScript frontend prototype** aligned to the published cross-laboratory brain organoid dataset schema of **Schröter et al. (*Scientific Data*, 2024)**, alongside detailed architectural and validation specifications for the planned scientific computing backend.

---

## 3. Problem Statement & Research Bottlenecks

| Field | Detail |
| --- | --- |
| **Problem ID** | `TX-BPH-03` — AI-Assisted Analysis Platform for Brain Organoid Drug Screening |
| **Category** | Biotechnology & Pharmacy |
| **Core Challenge** | Turning heterogeneous, longitudinal brightfield brain organoid imaging into reproducible, auditable pharmacological screening evidence |

### Five Structural Bottlenecks in Organoid Drug Screening

1. **Upstream Experimental Confounding:** Non-randomised 96-well plate layouts place high-dose compounds on perimeter wells vulnerable to evaporation edge effects, or confound test compounds with cell-line clone and differentiation batch.
2. **Cross-Laboratory Optical Drift:** Brightfield datasets spanning instruments or sites exhibit format, resolution, illumination shading, and scale-calibration differences (for example, JPEG `1024 × 768` vs. TIFF `1388 × 1040`), breaking naive area pooling in `µm²`.
3. **Conflation of Optical Features with Biological Ground Truth:** Standard brightfield segmentation outputs outer 2D silhouettes; treating darker internal optical regions automatically as "confirmed necrosis" or outer contours as "viable cellular rims" produces scientifically invalid toxicity claims.
4. **Longitudinal Lineage Fragmentation:** Organoids tracked across weeks routinely miss scheduled imaging days or experience duplicate captures. Silently interpolating missing days or breaking `org_id` continuity corrupts growth trajectories.
5. **Ungated Pharmacological Inference:** Generating IC50/EC50 curves or Z'-factor statistics without sufficient independent biological replicates or empirical control distributions creates false confidence and irreproducible hit lists.

---

## 4. Proposed Solution

NEUROTRACE integrates ten interconnected research modules around a single scientific mandate: **every downstream screening claim must remain traceably bound to its upstream experimental design, optical provenance, and independent reliability states.**

- **Before acquisition (`Assay Sentinel`):** Researchers design 96-well plates with reproducible seeded randomisation, interior-60 edge-effect blocking, and explicit biological vs. technical replicate accounting.
- **At ingestion (`Trust Gate`):** CSV manifests (`org_id`, `img_id`, `Day`, `Clone`, `Imaging`, `org_size_px2`, `org_size_µm2`) and local files are inspected for schema completeness, laboratory provenance, calibration status, and duplicate-day collisions.
- **During visual & longitudinal inspection (`Dual-Zone Vision`, `Organoid Passport`, `Phenotype`):** Outer boundaries and exploratory internal dark-core candidates are displayed as non-destructive layers; visual contrast previews never alter calibrated measurements; missing imaging days remain preserved as explicit gaps.
- **Before claiming a hit (`Response Attribution`, `Failure Autopsy`, `Evidence Navigator`, `Reports & Export`):** Pharmacological potency (IC50/EC50) and assay-window (Z'-factor) outputs remain gated unless empirical prerequisites exist. Any apparent screening hit can be audited backward across six independent reliability layers and exported into a limitation-aware research report.

---

## 5. Innovation & Uniqueness

| Differentiator | Conventional Screening Dashboards | NEUROTRACE — The Evidence Atlas |
| --- | --- | --- |
| **Reliability Representation** | Single heuristic quality score (e.g., "87% Confidence") that masks fatal confounders | **E-CARFA**: Six independent, non-collapsing reliability dimensions with explicit evidence states |
| **Hit Investigation** | Forward-only charts with static summary bars | **Failure Autopsy**: Reverse causal trace decomposing an apparent hit across 6 upstream failure layers |
| **Optical Integrity** | Blended brightfield filters that risk equating dark cores with necrosis | **Dual-Zone Vision**: Strict separation of outer 2D silhouettes, exploratory dark-core candidates, and display-only preview controls |
| **Statistical Guardrails** | Fits curves or outputs Z'-factor regardless of control structure | **Sufficiency Gates**: Blocks IC50/EC50 and Z'-factor when empirical dose-response or control variance is absent |
| **Auditability** | Disconnected plots and exported CSVs | **Evidence Navigator**: Interactive provenance DAG linking conclusions back to plate wells, `org_id` lineages, and `img_id` acquisitions |

---

## 6. E-CARFA Architecture & Six Evidence Dimensions

> **Important disclosure:** **E-CARFA** (*Evidence-Calibrated Assay Reliability and Failure Attribution*) is a **proposed project-specific conceptual framework** created for NEUROTRACE. It is **not** a validated regulatory standard or established industry benchmark.

E-CARFA enforces one strict architectural invariant: **the six reliability dimensions are never collapsed into a single composite percentage or numeric score.** Each dimension independently reports one of four discrete states—`Supported`, `Caution`, `Insufficient evidence`, or `Not assessed`—so an unresolved failure in optical calibration or experimental design cannot be diluted by high scores elsewhere.

| # | E-CARFA Dimension | Scientific Focus | Primary Workspace Module(s) |
| --- | --- | --- | --- |
| **01** | **Acquisition Reliability** | Optical focus, illumination uniformity, cross-lab format provenance, and verified `µm/px` calibration | `03 Trust Gate`, `04 Dual-Zone Vision` |
| **02** | **Segmentation Reliability** | Outer-boundary contour concordance, edge clarity, dark-core threshold sensitivity, and planned Dice/IoU benchmarking | `04 Dual-Zone Vision` |
| **03** | **Identity & Tracking Continuity** | Consistent `org_id` lineage linkage across Days 2–30, preservation of unacquired gaps, and cross-lab handoff checks | `05 Organoid Passport` |
| **04** | **Measurement Validity** | Consistency between source-reported and mask-derived `org_size_px2` / `org_size_µm2`, and non-destructive preview separation | `06 Phenotype`, `04 Dual-Zone Vision` |
| **05** | **Experimental-Design Integrity** | 96-well interior vs. perimeter blocking, reproducible randomisation, vehicle/positive controls, and clone balance | `02 Assay Sentinel` |
| **06** | **Statistical Sufficiency** | Separation of biological vs. technical replicates, empirical dose-response coverage, and empirical control distributions for Z'-factor | `07 Response Attribution` |

See [`docs/architecture/ecarfa-framework.md`](docs/architecture/ecarfa-framework.md) for the complete specification.

---

## 7. Failure Autopsy — Signature Capability

**Failure Autopsy (`08`)** is NEUROTRACE's signature investigation workspace: *"When a promising result deserves a second look."*

When a summary table suggests a compelling drug effect—such as the prototype's clearly labelled synthetic demonstration case **`DEMO-CASE-01`** (an apparent **38% projected-area reduction** in synthetic arm `NT-402 30 µM` vs. `DMSO Vehicle Control` on Day 19)—Failure Autopsy walks investigators backward through all six E-CARFA layers:

1. **Layer 01 — Experimental-Design Integrity:** Flags perimeter-well placement of synthetic high-dose replicates, creating evaporation edge-effect confounding.
2. **Layer 02 — Acquisition Reliability:** Traces `DEMO-IMG-004` to a Lab A (JPEG `1024×768`) → Lab B (TIFF `1388×1040`) transition with unverified pixel scale and illumination shading gradient.
3. **Layer 03 — Segmentation Reliability:** Highlights soft outer boundary divergence (`9.0%` discrepancy) and high threshold sensitivity of the internal dark-core candidate.
4. **Layer 04 — Identity & Tracking Continuity:** Exposes an unacquired Day 16 longitudinal gap coinciding with the laboratory switch on lineage `DEMO-ORG-002`.
5. **Layer 05 — Measurement Validity:** Demonstrates why uncalibrated cross-laboratory `µm²` measurements cannot be pooled into a single effect size.
6. **Layer 06 — Statistical Sufficiency:** Reveals an underpowered biological sample (`n = 2`) and absent empirical dose-response / positive-control distributions, blocking pharmacological potency attribution.

Every layer connects directly to its upstream verification screen via interactive deep links.

![NEUROTRACE Failure Autopsy screen tracing an apparent 38% area reduction through six independent E-CARFA evidence layers](docs/screenshots/08-failure-autopsy.png)
*Figure 2 — Failure Autopsy (`08`): Interactive causal evidence trail linking a synthetic headline screening claim (`DEMO-CASE-01`) backward to its upstream artefacts and verification modules.*

---

## 8. All Ten Application Modules

| # | Module | Primary Role | Implementation File |
| --- | --- | --- | --- |
| **01** | **Research Command Centre** | Unified research overview, Dual-Zone organoid reference visual, longitudinal Day 2–30 timeline filter, cohort explorer, E-CARFA summary, published dataset context, and local file inventory | [`src/screens/CommandCentreScreen.tsx`](src/screens/CommandCentreScreen.tsx) |
| **02** | **Assay Sentinel** | Prospective 96-well plate planner with click/range/row/column selection, seeded reproducible randomisation, interior-60 edge-effect blocking, condition manager, and live design diagnostics | [`src/screens/AssaySentinelScreen.tsx`](src/screens/AssaySentinelScreen.tsx) |
| **03** | **Trust Gate** | Local CSV manifest importer/validator aligned to Schröter et al. (2024) headers, local microscopy/mask staging inventory, acquisition QC triage, and cross-lab format auditing | [`src/screens/TrustGateScreen.tsx`](src/screens/TrustGateScreen.tsx) |
| **04** | **Dual-Zone Vision** | Layered microscopy workstation separating original brightfield, outer organoid boundary, exploratory dark-core candidate, measurement annotations, scale bar, and display-only contrast/threshold previews | [`src/screens/DualZoneVisionScreen.tsx`](src/screens/DualZoneVisionScreen.tsx) |
| **05** | **Organoid Passport** | Individual lineage (`org_id`) longitudinal dossier across Days 2–30 preserving unacquired gaps, laboratory provenance transitions, and duplicate-day warnings | [`src/screens/OrganoidPassportScreen.tsx`](src/screens/OrganoidPassportScreen.tsx) |
| **06** | **Phenotype** | Morphometric trajectory comparison across clones and laboratories (`org_size_px2`, `org_size_µm2`, exploratory dark-core ratio) with explicit calibration warnings | [`src/screens/PhenotypeScreen.tsx`](src/screens/PhenotypeScreen.tsx) |
| **07** | **Response Attribution** | Sufficiency-gated pharmacological workspace separating biological vs. technical replicates and explicitly gating 4PL IC50/EC50 and Z'-factor outputs when empirical control data are absent | [`src/screens/ResponseAttributionScreen.tsx`](src/screens/ResponseAttributionScreen.tsx) |
| **08** | **Failure Autopsy** | Six-layer causal attribution workbench decomposing apparent screening hits into upstream acquisition, segmentation, tracking, measurement, design, and statistical confounders | [`src/screens/FailureAutopsyScreen.tsx`](src/screens/FailureAutopsyScreen.tsx) |
| **09** | **Evidence Navigator** | Interactive provenance dependency graph (SVG DAG) with layer filters, ID search, upstream/downstream chain illumination, and direct jump links to source screens | [`src/screens/EvidenceNavigatorScreen.tsx`](src/screens/EvidenceNavigatorScreen.tsx) |
| **10** | **Reports & Export** | Configurable 14-section auditable research report builder with Report Readiness gap checks, mandatory synthetic-data watermarking, print view, and `.md` export | [`src/screens/ReportsExportScreen.tsx`](src/screens/ReportsExportScreen.tsx) |

---

## 9. System Architecture & Workflow

The diagram below illustrates how NEUROTRACE structures the brain organoid screening lifecycle with **E-CARFA operating as a cross-cutting reliability framework** across every module. Solid boxes indicate interactive workflows prototyped in the current frontend; backend scientific computation engines are documented as planned architecture in [`docs/architecture/system-architecture.md`](docs/architecture/system-architecture.md).

```mermaid
flowchart TB
    subgraph WF["End-to-End Brain Organoid Evidence Pipeline"]
        direction LR
        M02["02 Assay Sentinel<br/>96-Well Design & Blocking"]
        M03["03 Trust Gate<br/>Manifest & Optical QC"]
        M04["04 Dual-Zone Vision<br/>Outer Boundary & Dark-Core Candidate"]
        M05["05 Organoid Passport<br/>Longitudinal Lineage (org_id)"]
        M06["06 Phenotype<br/>Calibrated Morphometry"]
        M07["07 Response Attribution<br/>Gated IC50/EC50 & Z'-Factor"]
        M08["08 Failure Autopsy<br/>6-Layer Causal Audit"]
        M09["09 Evidence Navigator<br/>Provenance DAG"]
        M10["10 Reports & Export<br/>Limitation-Aware Dossier"]

        M02 --> M03 --> M04 --> M05 --> M06 --> M07 --> M08 --> M09 --> M10
    end

    EC["Cross-Cutting E-CARFA Reliability Engine<br/>01 Acquisition · 02 Segmentation · 03 Identity & Tracking<br/>04 Measurement · 05 Design Integrity · 06 Statistical Sufficiency<br/>(6 Independent States — Never Collapsed to One Score)"]

    EC -.-> M02
    EC -.-> M03
    EC -.-> M04
    EC -.-> M05
    EC -.-> M06
    EC -.-> M07
    EC -.-> M08
    EC -.-> M09
    EC -.-> M10

    style WF fill:#F3F0E7,stroke:#172923,color:#172923
    style EC fill:#172923,stroke:#D5AD67,color:#F3F0E7
```

---

## 10. Current Interactive Frontend Prototype

The current deliverable is a **standalone, client-side React + TypeScript interactive prototype** with coherent cross-screen state and deterministic browser-local engines—no external API calls, cloud database, or fabricated backend services are hidden behind the interface.

### Synthetic Demo Mode vs. Empty Local Workspace
- **Synthetic Demo Workspace (`ON` by default):** Preloads clearly labelled demonstration fixtures (`DEMO-EXP-001`, `DEMO-ORG-001`–`004`, `DEMO-IMG-001`–`020`, `DEMO-CASE-01`) with a persistent top-of-screen banner (`SYNTHETIC DEMO DATA — NOT EXPERIMENTAL RESULTS`).
- **Empty Local Workspace (`OFF`):** Switching the top-bar toggle clears all synthetic fixtures so evaluators can test honest empty states, upload a local CSV manifest in **03 Trust Gate**, and inspect real-time E-CARFA state transitions.

### Implementation Status Matrix

| Capability Area | Status | Details |
| --- | --- | --- |
| **10-Screen Interactive UI & Navigation** | **Implemented** | All 10 screens, shared `AppShell`, global glossary drawer, reliability alert drawer, and responsive desktop layout |
| **Interactive 96-Well Plate Planner (`plateEngine.ts`)** | **Implemented** | Individual/Shift-range/row/column selection, seeded interior-60 randomisation, edge-well diagnostics, and live E-CARFA feedback |
| **Client-Side CSV Manifest Parser (`manifestParser.ts`)** | **Implemented** | Parses local CSV manifests aligned to Schröter et al. (2024) headers, validates required columns, and detects missing/duplicate entries |
| **E-CARFA 6-Dimension Evaluator (`ecarfaEngine.ts`)** | **Implemented** | Computes six independent dimension states across demo and local-user modes without score collapsing |
| **Provenance Graph Traversal (`evidenceGraph.ts`)** | **Implemented** | Interactive 11-node provenance DAG with layer filters, upstream/downstream tracing, and cross-screen navigation |
| **Limitation-Aware Report Preview & `.md` Export** | **Implemented** | 14 configurable sections, Report Readiness gap detection, print layout, and client-side Markdown download |
| **Pure-Logic Unit Tests (`neurotrace.test.ts`)** | **Implemented** | 7 deterministic unit tests covering plate randomisation, CSV parsing, evidence graph traversal, and E-CARFA evaluation (`node:test`) |
| **Local Manifest-to-Lineage Full Hydration** | **Partial / In Development** | CSV manifest parsing and row validation work locally in Trust Gate; full multi-file image/mask binary rendering into Dual-Zone Vision is planned |
| **Automated Brightfield Optical QC Engine** | **Planned** | Backend Laplacian/Tenengrad blur scoring, illumination shading quantification, and artifact classification |
| **Validated Deep-Learning Segmentation (Dice/IoU)** | **Planned** | Supervised outer-boundary segmentation benchmarked against Schröter et al. (2024) manual masks across unseen clones/labs |
| **Calibrated Mask-Derived Morphometry & Tracking** | **Planned** | Automated pixel-to-micron contour extraction and multi-day `org_id` lineage verification |
| **Empirical 4PL Dose-Response & Z'-Factor Backend** | **Planned** | Statistical fitting (SciPy/Statsmodels) unlocked strictly when empirical treatment and control arms are supplied |

---

## 11. Screenshots & Feature Demonstrations

All images below are **genuine 1440 × 900 browser captures** of the live NEUROTRACE frontend prototype running locally.

### Prospective 96-Well Experimental Design — `02 Assay Sentinel`
![NEUROTRACE Assay Sentinel showing seeded interior-60 randomised 96-well plate layout and Well Inspector](docs/screenshots/02-assay-sentinel-plate.png)
*Seeded interior-60 randomisation (`NT-2026-SEED-01`) allocating 36 planned wells while avoiding perimeter edge-effect wells (Rows A/H and Columns 01/12), paired with the live Well Inspector (`C02`).*

### Layered Microscopy Inspection — `04 Dual-Zone Vision`
![NEUROTRACE Dual-Zone Vision microscopy workstation separating outer organoid boundary and exploratory dark-core candidate overlays](docs/screenshots/04-dual-zone-vision.png)
*Six independent overlay layers and display-only contrast/brightness/threshold sliders demonstrating threshold sensitivity (`53.8%` illustrative shift) while preserving raw provenance and unverified calibration warnings.*

### Interactive Provenance Graph — `09 Evidence Navigator`
![NEUROTRACE Evidence Navigator displaying interactive provenance DAG from Experimental Design to Research Conclusion](docs/screenshots/09-evidence-navigator.png)
*Interactive directed provenance graph tracing `DEMO-IMG-004` across 4 upstream and 5 downstream nodes, with layer filters and direct navigation back to source screens.*

### Limitation-Aware Scientific Reporting — `10 Reports & Export`
![NEUROTRACE Reports and Export screen showing Report Readiness checks, 14 configurable sections, and watermarked Markdown report preview](docs/screenshots/10-reports-export.png)
*Configurable 14-section audit report with automated Report Readiness gap flagging (`Incomplete evidence`), live plate-allocation reflection (`36/96 wells`), mandatory synthetic watermarking, and `.md` export.*

---

## 12. Technology Stack — Implemented vs. Planned

### Currently Implemented Frontend Stack (Verified in `package.json`)

| Category | Packages / Tools | Notes |
| --- | --- | --- |
| **UI Framework** | `react` (`^19.0.1`), `react-dom` (`^19.0.1`) | Functional components, React Context state management |
| **Language & Type Checking** | `typescript` (`^7.0.2`) | Strict `tsc --noEmit` validation (`npm run lint`) |
| **Build Tool & Dev Server** | `vite` (`^8.3.0`), `@vitejs/plugin-react` (`^6.1.1`) | Fast ES-module bundling on port `3000` |
| **Styling & Visual System** | `tailwindcss` (`^4.3.3`), `@tailwindcss/vite` (`^4.3.3`), `lucide-react` (`^0.546.0`) | Editorial palette (`#172923`, `#F3F0E7`, `#356657`, `#DCE5D9`, `#D5AD67`), custom SVG visualisations, DM Serif Display / Manrope / IBM Plex typography |
| **Unit Test Execution** | `tsx` (`^4.21.0`) + Node built-in `node:test` | Pure domain logic verified in `src/logic/neurotrace.test.ts` |

> **Transparency note on `package.json` template dependencies:** The workspace template includes `@google/genai`, `express`, `dotenv`, and `motion` in `package.json`. In keeping with the frontend-only prototype scope, **none of these packages are imported or executed by `src/`** (zero external AI calls, zero backend servers, and pure CSS transitions are used).

### Planned Scientific Computing & Backend Stack (Not Yet Implemented)

| Layer | Planned Technologies | Purpose |
| --- | --- | --- |
| **Scientific API & Pipeline Orchestration** | Python 3.11+, FastAPI, Celery / background workers | Reproducible ingestion, QC, segmentation, and audit job execution |
| **Computer Vision & Segmentation** | PyTorch, MONAI / U-Net variants, OpenCV, scikit-image, tifffile | Optical focus/shading QC, calibrated outer-boundary segmentation, reference-mask benchmarking |
| **Pharmacology & Biostatistics** | NumPy, SciPy, Pandas, Statsmodels | Sufficiency-gated 4PL IC50/EC50 fitting, bootstrap CIs, Z'-factor control analysis |
| **Persistent Provenance Storage** | PostgreSQL + S3-compatible object storage | Versioned manifests, masks, model hashes, E-CARFA snapshots, and signed audit logs |

---

## 13. Scientific Dataset & Research Foundation

NEUROTRACE's schema, longitudinal day structure, and cross-laboratory integrity checks are grounded in the peer-reviewed open dataset published in *Scientific Data*:

- **Citation:** Schröter et al. (2024), *"A large and diverse brain organoid dataset of 1,400 cross-laboratory images of 64 trackable brain organoids from four different clones."* *Scientific Data* (2024).
- **Zenodo Record:** [https://zenodo.org/records/10301912](https://zenodo.org/records/10301912)
- **DOI:** `10.5281/zenodo.10301912`

| Dataset Attribute | Published Specification |
| --- | --- |
| **Corpus Scale** | `1,400+` brightfield microscopy images |
| **Trackable Lineages** | `64` individual organoids (`org_id`) |
| **Cell-Line Clones** | `4` clones: `wt2D`, `A1A-1`, `TH2-7`, `B2A-2` |
| **Imaging Schedule** | `10` days: `2, 5, 8, 10, 12, 16, 19, 22, 25, 30` |
| **Cross-Laboratory Formats** | **Lab A:** JPEG (`1024 × 768 px`) · **Lab B:** TIFF (`1388 × 1040 px`) |
| **CSV Manifest Columns** | `org_id`, `img_id`, `Day`, `Clone`, `Imaging`, `org_size_px2`, `org_size_µm2` |
| **Manual Annotations** | Binary masks of the **outer organoid boundary only** |

Full details and integrity specifications are documented in [`docs/research/dataset-and-integrity.md`](docs/research/dataset-and-integrity.md).

---

## 14. Dataset Limitations & Scientific Integrity

NEUROTRACE enforces strict scientific boundaries to prevent overclaiming from brightfield images or incomplete experimental designs:

1. **Outer-Boundary Masks ≠ Internal Dark-Core or Necrosis Ground Truth:** Manual binary masks in Schröter et al. (2024) cover the 2D outer organoid silhouette only. Darker internal optical zones are strictly termed **dark-core candidates** and are never equated automatically with confirmed necrosis or a verified viable cellular rim without orthogonal biological assays.
2. **Developmental Dataset ≠ Controlled Pharmacological Dose-Response Screen:** Although developmental culture protocols involve specific media compounds, the public Schröter et al. (2024) dataset is a developmental and cross-laboratory image-analysis resource—**not** a controlled multi-dose pharmacological screen with matched vehicle and positive toxicity controls.
3. **Gated IC50/EC50 & Z'-Factor:** Valid IC50/EC50 estimation requires empirical multi-concentration dose-response measurements. **Z'-factor** evaluates the statistical separation window between positive and negative controls (assay quality), **not** compound potency, and requires empirical control distributions.
4. **Biological vs. Technical Replicates:** Repeated captures or sub-measurements of the same organoid (`technical replicates`) are never pooled as independent `biological replicates`.
5. **Missing Days Stay Absent:** Unacquired longitudinal time points (`Day 2–30`) are preserved explicitly as gaps rather than silently interpolated.

---

## 15. MVP Acceptance Criteria

The following five vertical-slice acceptance criteria define the target bar for the upcoming **production backend MVP**. **None of the backend model or empirical validation thresholds below are claimed as achieved in the current frontend prototype:**

1. **End-to-End Real-Data Ingestion:** Losslessly ingest the Schröter et al. (2024) CSV manifest and Lab A (JPEG) / Lab B (TIFF) image-mask pairs with automated metadata extraction and cryptographic provenance hashes.
2. **Validated Outer-Boundary Segmentation Benchmark:** Achieve reproducible, documented Dice Similarity Coefficient (DSC) and Intersection-over-Union (IoU) benchmarks against manual outer-boundary masks on held-out clones and cross-lab splits (Lab A ↔ Lab B).
3. **Calibrated Optical QC (Trust Gate):** Report empirical defect-detection sensitivity and false-rejection rate on blurred, shaded, and obstructed frames without silently dropping unreviewed images.
4. **Verified Morphometric Accuracy:** Quantify relative area error (`%`) between mask-derived calibrated measurements and manifest ground truth (`org_size_px2`, `org_size_µm2`), flagging cross-lab scale anomalies.
5. **Complete Bidirectional Traceability:** Verify `100%` provenance linkage completeness from every exported report claim back through E-CARFA states to `org_id`, `img_id`, mask version, and plate well coordinates.

---

## 16. Development Roadmap

| Phase | Milestone | Scope & Deliverables |
| --- | --- | --- |
| **Phase 1 (Current)** | **Evidence-Connected Research Frontend** | Complete 10-screen React + TypeScript workstation, strict three-tier workspace isolation, RFC-4180 CSV manifest-to-lineage hydration (`org_id`), local JPEG/PNG preview rendering (preview-only safeguard), `px²` uncalibrated fallback, E-CARFA 6-dimension engine with configurable protocol `minBiologicalReplicates`, randomisation invalidation, local non-causal Failure Autopsy & Evidence Navigator, shared preview/print/Markdown report model, and `npm test` suite (12 unit tests) |
| **Phase 2** | **Binary Microscopy & Mask Decoders** | Implement browser/WASM or backend decoders for multi-bit TIFF microscopy frames and NumPy (`.npy`/`.npz`) segmentation masks with verified pixel-scale (`µm/px`) calibration pipelines |
| **Phase 3** | **Scientific Computing Backend & Benchmarking** | Python/FastAPI service implementing automated optical QC, U-Net/MONAI outer-boundary segmentation benchmarked on Schröter et al. (2024) with Dice/IoU cross-lab validation, and calibrated morphometry |
| **Phase 4** | **Empirical Pharmacology & Persistent Audit Trail** | Sufficiency-gated 4PL IC50/EC50 and Z'-factor engine on real multi-dose organoid screening cohorts, PostgreSQL provenance persistence, and signed reproducible audit packages |

---

## 17. Installation & Local Execution

### Prerequisites
- **Node.js** `20+` (verified with Node.js v22)
- **npm** `10+`

### Verified Commands (from `package.json`)

```bash
# 1. Install project dependencies
npm install

# 2. Start the local development server (serves on http://localhost:3000)
npm run dev

# 3. Type-check the TypeScript codebase
npm run typecheck   # or: npm run lint

# 4. Run the unit test suite (12 domain-logic tests via Node test runner + tsx)
npm test

# 5. Build the production bundle into dist/
npm run build

# 6. Preview the compiled production bundle locally
npm run preview
```

### Running Unit Tests

All 12 unit tests covering `plateEngine`, `manifestParser`, `hydrationEngine`, `workspaceState`, `ecarfaEngine`, `evidenceGraph`, and `reportBuilder` run directly via:

```bash
npm test
```

---

## 18. Project Structure

```text
.
├── README.md                                  # Master project documentation
├── index.html                                 # Application HTML entry point & fonts
├── metadata.json                              # Application identity metadata
├── package.json                               # Dependencies and npm scripts
├── tsconfig.json                              # TypeScript configuration
├── vite.config.ts                             # Vite 8 build configuration
├── .env.example                               # Template environment variables (none required for prototype)
├── .gitignore                                 # Ignored build, environment, and local capture paths
├── docs/
│   ├── references.md                          # Curated scientific citations & acknowledgements
│   ├── architecture/
│   │   ├── system-architecture.md             # Implemented frontend vs. planned scientific backend
│   │   └── ecarfa-framework.md                # E-CARFA 6-dimension & Failure Autopsy specification
│   ├── research/
│   │   └── dataset-and-integrity.md           # Schröter et al. (2024) schema & scientific integrity rules
│   └── screenshots/                           # Genuine 1440×900 captures of the live prototype
│       ├── 01-research-command-centre.png
│       ├── 02-assay-sentinel-plate.png
│       ├── 04-dual-zone-vision.png
│       ├── 08-failure-autopsy.png
│       ├── 09-evidence-navigator.png
│       └── 10-reports-export.png
└── src/
    ├── main.tsx                               # React entry point
    ├── App.tsx                                # 10-screen router & workspace shell
    ├── index.css                              # Tailwind CSS v4 tokens & animations
    ├── types/
    │   └── neurotrace.ts                      # Strict TypeScript domain models
    ├── context/
    │   └── NeurotraceContext.tsx              # Coherent cross-screen React state store
    ├── data/
    │   ├── publishedDataset.ts                # Schröter et al. (2024) constants & scientific glossary
    │   └── syntheticDemoData.ts               # Clearly labelled synthetic demonstration fixtures
    ├── logic/
    │   ├── plateEngine.ts                     # Seeded 96-well plate randomisation & edge-effect analysis
    │   ├── manifestParser.ts                  # Client-side Schröter-schema CSV parser & validator
    │   ├── evidenceGraph.ts                   # Provenance DAG upstream/downstream traversal
    │   ├── ecarfaEngine.ts                    # Six-dimension independent E-CARFA evaluator
    │   └── neurotrace.test.ts                 # 7 unit tests (node:test)
    ├── components/
    │   ├── layout/AppShell.tsx                # Persistent sidebar, provenance banner, alerts & glossary
    │   └── shared/
    │       ├── ECarfaSummary.tsx              # Six-dimension interactive reliability panel
    │       ├── OrganoidSculpture.tsx          # Sculptural Dual-Zone organoid SVG visualisation
    │       └── StatusLabel.tsx                # Accessible evidence state badges
    └── screens/
        ├── CommandCentreScreen.tsx            # 01 Research Command Centre
        ├── AssaySentinelScreen.tsx            # 02 Assay Sentinel
        ├── TrustGateScreen.tsx                # 03 Trust Gate
        ├── DualZoneVisionScreen.tsx           # 04 Dual-Zone Vision
        ├── OrganoidPassportScreen.tsx         # 05 Organoid Passport
        ├── PhenotypeScreen.tsx                # 06 Phenotype
        ├── ResponseAttributionScreen.tsx      # 07 Response Attribution
        ├── FailureAutopsyScreen.tsx           # 08 Failure Autopsy
        ├── EvidenceNavigatorScreen.tsx        # 09 Evidence Navigator
        └── ReportsExportScreen.tsx            # 10 Reports & Export
```

---

## 19. Team & Contribution Information

- **Team:** **Ciroc** *(individual contributor names and roles should be verified and updated in repository metadata by maintainers)*
- **Track:** `TX-BPH-03` — Biotechnology & Pharmacy

### Contributing Guidelines
1. Preserve strict scientific honesty: never collapse E-CARFA's six dimensions into a single composite score, never equate dark-core candidates with confirmed necrosis, and keep synthetic fixtures explicitly watermarked.
2. Place pure computational and validation rules in `src/logic/` with accompanying `node:test` unit tests in `src/logic/neurotrace.test.ts`.
3. Verify `npm run typecheck`, `npm test`, and `npm run build` before opening a pull request.

### Software Licence Status
> **Notice:** No `LICENSE` file is currently present in this repository. Project maintainers should select and add an explicit open-source licence (e.g., MIT or Apache-2.0) prior to public distribution.

---

## 20. References & Acknowledgements

- **Schröter et al. (2024).** *A large and diverse brain organoid dataset of 1,400 cross-laboratory images of 64 trackable brain organoids from four different clones.* **Scientific Data**, 2024. Zenodo: [https://zenodo.org/records/10301912](https://zenodo.org/records/10301912) · DOI: `10.5281/zenodo.10301912`.
- **Zhang, J.-H., Chung, T. D. Y., & Oldenburg, K. R. (1999).** *A Simple Statistical Parameter for Use in Evaluation and Validation of High Throughput Screening Assays.* **Journal of Biomolecular Screening**, 4(2), 67–73.

See [`docs/references.md`](docs/references.md) for the complete reference list and methodological acknowledgements.

---

## 21. Responsible-Use Statement & Current Limitations

- **Research Prototype Only:** NEUROTRACE is an academic and hackathon research prototype designed to explore evidence-calibrated organoid screening workflows. It is **not** a medical device, clinical diagnostic tool, or validated regulatory drug-safety platform.
- **No Automated Biological Diagnosis:** Visual dark-core candidate regions, outer-boundary area changes, and illustrative synthetic trajectories must **never** be interpreted as confirmed neurotoxicity, cellular necrosis, or clinical efficacy without orthogonal experimental validation.
- **Frontend Prototype Scope:** All microscopy analysis views, E-CARFA evaluations, and Failure Autopsy investigations in the current repository execute client-side over synthetic demonstration records or locally parsed CSV metadata. Automated deep-learning segmentation, optical QC scoring, and empirical pharmacological curve fitting remain planned backend capabilities.
