# NEUROTRACE — System Architecture

> **Status notice:** This document separates the **currently implemented browser-based frontend prototype** from the **planned scientific computing and data-management architecture**. No unimplemented backend, model training pipeline, or cloud database is presented as currently running.

---

## 1. Architectural Philosophy

Conventional organoid image-analysis tools operate as linear pipelines: image in, segmentation mask out, summary plot generated. When an apparent pharmacological hit emerges—such as a 38% reduction in projected organoid area—conventional pipelines bury upstream acquisition drift, edge-well evaporation, calibration mismatches, or replicate pseudoreplication inside a single headline chart.

**NEUROTRACE — The Evidence Atlas** inverts this pattern by placing an **evidence-first provenance and reliability architecture** alongside every computational stage:

1. **Non-destructive provenance:** Source observations (`img_id`), lineage records (`org_id`), optical calibration parameters, and visual preview adjustments are conceptually separated so display enhancements never mutate raw measurements.
2. **Cross-cutting E-CARFA reliability assessment:** Six independent reliability dimensions evaluate every step of the assay lifecycle without collapsing distinct failure modes into a single composite score.
3. **Sufficiency-gated inference:** Pharmacological statistics (4PL IC50/EC50 curves, Z'-factor assay separation windows) are explicitly gated until empirical control and dose-response prerequisites are verified.
4. **Bidirectional auditability:** Every downstream claim or report section can be traversed backward to its upstream images, masks, plate wells, and experimental design metadata via the **Evidence Navigator** and **Failure Autopsy**.

---

## 2. End-to-End Architecture & Workflow

```mermaid
flowchart LR
    subgraph L1["1. Prospective Design & Ingestion"]
        AS["Assay Sentinel<br/>(96-well plate, blocking,<br/>seed randomisation)"]
        TG["Trust Gate<br/>(CSV manifest validation,<br/>image/mask QC, provenance)"]
    end

    subgraph L2["2. Vision & Longitudinal Phenotyping"]
        DZ["Dual-Zone Vision<br/>(Outer boundary &<br/>dark-core candidate)"]
        OP["Organoid Passport<br/>(org_id lineage continuity,<br/>gap preservation)"]
        PH["Phenotype<br/>(Calibrated morphometry &<br/>cross-lab comparison)"]
    end

    subgraph L3["3. Gated Attribution & Audit"]
        RA["Response Attribution<br/>(Sufficiency-gated<br/>IC50/EC50 & Z'-factor)"]
        FA["Failure Autopsy<br/>(6-layer upstream<br/>causal attribution)"]
        EN["Evidence Navigator<br/>(Interactive provenance<br/>dependency graph)"]
        RE["Reports & Export<br/>(Limitation-aware<br/>Markdown & print audit)"]
    end

    ECARFA["Cross-Cutting E-CARFA Reliability Engine<br/>01 Acquisition · 02 Segmentation · 03 Identity & Tracking<br/>04 Measurement · 05 Design Integrity · 06 Statistical Sufficiency<br/>(Independent states — never collapsed to one score)"]

    AS --> TG
    TG --> DZ
    DZ --> OP
    OP --> PH
    PH --> RA
    RA --> FA
    FA --> EN
    EN --> RE

    ECARFA -.-> AS
    ECARFA -.-> TG
    ECARFA -.-> DZ
    ECARFA -.-> OP
    ECARFA -.-> PH
    ECARFA -.-> RA
    ECARFA -.-> FA
    ECARFA -.-> EN
    ECARFA -.-> RE
```

---

## 3. Current Implemented Frontend Architecture

The current repository delivers a complete, client-side **React 19 + TypeScript + Vite 8** interactive research workstation designed for browser execution with zero external API calls, cloud storage, or synthetic backend emulation.

### Layer Breakdown

| Layer | Directory / Files | Responsibility |
| --- | --- | --- |
| **Application Shell & Routing** | `src/App.tsx`, `src/components/layout/AppShell.tsx` | 10-screen persistent navigation rail, top provenance banner (synthetic vs. local session indicator), workspace switcher, reliability alert drawer, and scientific terminology glossary. |
| **Coherent Cross-Screen State** | `src/context/NeurotraceContext.tsx` | React Context store holding active screen, selected lineage/observation, 96-well plate layout state, local CSV manifest rows, local file inventory, Failure Autopsy case state, and demo/empty-workspace toggle. |
| **Pure Domain Logic (Unit-Tested)** | `src/logic/plateEngine.ts`, `src/logic/manifestParser.ts`, `src/logic/evidenceGraph.ts`, `src/logic/ecarfaEngine.ts` | Deterministic seeded 96-well plate randomisation & edge-effect analysis; client-side CSV parser aligned to Schröter et al. (2024) headers; provenance graph upstream/downstream traversal; E-CARFA 6-dimension state evaluator. Verified by `src/logic/neurotrace.test.ts` (7 unit tests via `node:test`). |
| **Scientific Context & Synthetic Demo Fixtures** | `src/data/publishedDataset.ts`, `src/data/syntheticDemoData.ts` | Published dataset metadata (Schröter et al., 2024; `10.5281/zenodo.10301912`), glossary entries, and clearly labelled synthetic demonstration cohorts (`DEMO-ORG-001`–`004`, `DEMO-IMG-001`–`020`, `DEMO-CASE-01`). |
| **Visualisation & Domain Components** | `src/components/shared/*`, `src/screens/*` | All 10 screens, SVG-based sculptural dual-zone organoid visualisation, interactive 96-well plate, layer-controlled microscopy inspection panel, provenance graph, and auditable report builder/exporter. |

### Design & Visual System Tokens

The UI follows an editorial scientific aesthetic inspired by archival atlases and modern computational-biology workbenches:

| Token | Hex | Role |
| --- | --- | --- |
| Deep Forest | `#172923` | Navigation rail, dark editorial bands, primary ink |
| Archival Ivory | `#F3F0E7` | Primary canvas surface |
| Research Green | `#356657` | Primary interactive accents, verified contours |
| Soft Sage | `#DCE5D9` | Subtle scientific metadata surfaces and highlights |
| Muted Gold | `#D5AD67` | Caution indicators, synthetic provenance highlights |

---

## 4. Planned Scientific Processing Architecture (Target Production System)

To transition NEUROTRACE from a frontend prototype into an end-to-end production screening platform, the following backend and scientific computing modules are planned (none of these are implemented in the current repository):

1. **Automated Ingestion & Calibration Service (Python / FastAPI)**
   - Lossless ingestion of brightfield microscopy formats (TIFF, JPEG, OME-TIFF) with EXIF/OME metadata extraction, verified µm/pixel scale validation, and cryptographic file checksums for provenance.
   - Cross-laboratory format normalisation (e.g., harmonising Lab A JPEG 1024×768 and Lab B TIFF 1388×1040 acquisitions while preserving raw originals).
2. **Automated Optical Quality Control (Trust Gate Engine)**
   - Quantitative focus/blur estimation (Laplacian variance, Tenengrad gradient), illumination shading and vignetting detection, debris/bubble flagging, and duplicate-frame detection.
3. **Validated Dual-Zone Segmentation Service (PyTorch / MONAI / U-Net family)**
   - Supervised outer-boundary segmentation benchmarked against manual reference masks (Schröter et al., 2024) using Dice and IoU metrics across unseen clones and laboratories.
   - Separate, explicitly exploratory internal optical dark-core candidate delineation with threshold-sensitivity curves—strictly separated from confirmed viability/necrosis claims unless paired with orthogonal staining or biochemical assays.
4. **Calibrated Morphometry & Longitudinal Lineage Tracker**
   - Extraction of calibrated area (µm²), equivalent diameter, circularity, solidity, and perimeter directly from verified masks.
   - Cross-day lineage association (`org_id`) preserving absent imaging days without interpolation and flagging abrupt cross-laboratory scale shifts.
5. **Empirical Pharmacological Attribution Engine (SciPy / Statsmodels)**
   - Four-parameter logistic (4PL) dose-response modelling (IC50/EC50 with bootstrap confidence intervals) and assay-window Z'-factor computation strictly gated by biological replicate counts and empirical control distributions.
6. **Persistent Provenance Store (PostgreSQL + Object Storage)**
   - Versioned storage of manifests, masks, model weights, E-CARFA dimension records, Failure Autopsy investigations, and signed audit bundles.
