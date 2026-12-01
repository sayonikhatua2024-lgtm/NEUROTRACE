# E-CARFA — Evidence-Calibrated Assay Reliability and Failure Attribution

> **Scientific disclosure:** **E-CARFA** is a **proposed project-specific conceptual framework** developed for NEUROTRACE (problem statement `TX-BPH-03`). It is **not** a validated regulatory standard, clinical diagnostic framework, or established industry benchmark.

---

## 1. Core Principle: No Single Collapsed Reliability Score

High-content organoid screening can fail for fundamentally different reasons: a defocused brightfield image, a soft boundary mask, a misassigned lineage ID across days, an unverified pixel-to-micron conversion factor, perimeter-well evaporation on a 96-well plate, or pseudoreplication caused by counting technical replicates as independent biological replicates.

Collapsing these heterogeneous failure modes into a single composite metric (such as `"84% Reliable"`) hides actionable scientific defects behind false precision. A measurement with 100% crisp microscopy focus but an unverified pixel calibration or confounded plate layout is **not** "80% trustworthy"—its cross-group comparison is structurally compromised until the specific failing dimension is resolved.

Therefore, E-CARFA evaluates **six independent reliability dimensions** and reports each dimension's discrete evidence state separately:

| Evidence State | Meaning |
| --- | --- |
| **Supported** | Required metadata, calibration, or structural checks for this dimension are present and pass current verification rules. |
| **Caution** | Observable quality drift, partial coverage, cross-laboratory variance, or unverified assumptions warrant human inspection before relying on downstream claims. |
| **Insufficient evidence** | Mandatory scientific prerequisites (e.g., empirical dose-response controls, plate assignment, or biological replicate count) are missing; dependent inferences remain gated. |
| **Not assessed** | No local files or synthetic records have been evaluated for this dimension in the current session. |

---

## 2. The Six Independent E-CARFA Dimensions

| # | Dimension | Primary Question | Key Upstream Inputs | Primary NEUROTRACE Module(s) |
| --- | --- | --- | --- | --- |
| **01** | **Acquisition Reliability** | Was the microscopy image acquired under consistent, calibrated optical conditions? | Image format/resolution (e.g., Lab A JPEG vs. Lab B TIFF), focus/blur metrics, illumination shading, verified µm/px scale calibration. | Trust Gate (`03`), Dual-Zone Vision (`04`) |
| **02** | **Segmentation Reliability** | Does the boundary mask faithfully delineate the outer organoid silhouette, and are internal dark-core candidates separated from verified viability? | Binary mask concordance, boundary edge clarity, dark-core threshold sensitivity, manual-reference Dice/IoU (planned). | Dual-Zone Vision (`04`) |
| **03** | **Identity & Tracking Continuity** | Does longitudinal linkage preserve true organoid identity (`org_id`) across imaging days without inventing missing time points? | Manifest `org_id` / `img_id` mapping, longitudinal day gaps (Days 2–30), duplicate-day warnings, cross-lab handoffs. | Organoid Passport (`05`) |
| **04** | **Measurement Validity** | Are derived morphological measurements mathematically consistent, properly scaled, and uncontaminated by display preview adjustments? | Source-reported vs. mask-derived area (`org_size_px2`, `org_size_µm2`), scale verification status, separation of visual contrast preview from raw pixels. | Phenotype (`06`), Dual-Zone Vision (`04`) |
| **05** | **Experimental-Design Integrity** | Does the plate layout control for spatial edge effects, treatment randomisation, vehicle/positive controls, and clone/batch balance? | 96-well plate interior vs. perimeter placement, seeded randomisation, control arm presence, clone confounding checks. | Assay Sentinel (`02`) |
| **06** | **Statistical Sufficiency** | Are independent biological replicates and empirical control distributions sufficient to support pharmacological potency or assay-window inference? | Biological vs. technical replicate separation, control variance for Z'-factor, multi-concentration empirical arms for 4PL IC50/EC50. | Response Attribution (`07`) |

---

## 3. Failure Autopsy — Causal Attribution Workflow

**Failure Autopsy** (`08 Failure Autopsy`) is NEUROTRACE's signature investigation capability. Rather than accepting an apparent drug-screening hit at face value, Failure Autopsy starts from a headline claim and traces it backward across all six E-CARFA layers to surface alternative non-biological explanations.

### Prototype Demonstration Case (`DEMO-CASE-01`, Synthetic)

In the interactive frontend prototype, `DEMO-CASE-01` illustrates an apparent **38% projected-area reduction** in synthetic arm `NT-402 (30 µM)` relative to `DMSO Vehicle Control` on Day 19. Walking backward through the six E-CARFA layers surfaces competing upstream confounders:

1. **Experimental-Design Integrity:** Synthetic high-dose wells are placed along the plate perimeter, introducing edge-evaporation risk.
2. **Acquisition Reliability:** `DEMO-IMG-004` switches from Lab A (JPEG 1024×768) to Lab B (TIFF 1388×1040) with unverified µm/px optical calibration and uneven illumination shading.
3. **Segmentation Reliability:** Soft boundary contrast produces a 9.0% divergence between source-reported and illustrative mask-derived area, while dark-core proportion shifts strongly with threshold adjustments.
4. **Identity & Tracking Continuity:** Lineage `DEMO-ORG-002` crosses an unacquired Day 16 gap alongside a laboratory handoff.
5. **Measurement Validity:** Unverified cross-lab scaling prevents pooling raw µm² values across Lab A and Lab B without re-calibration.
6. **Statistical Sufficiency:** Only two biological replicates (`n = 2`) exist in the synthetic arm, and no empirical dose-response curve or positive-control distribution is present—blocking IC50/EC50 and Z'-factor claims.

Each Failure Autopsy layer links directly to the corresponding source screen (`Assay Sentinel`, `Trust Gate`, `Dual-Zone Vision`, `Organoid Passport`, `Phenotype`, or `Response Attribution`) and is cross-linked in the **Evidence Navigator** provenance graph (`09`).

---

## 4. Implementation Status of E-CARFA

- **Implemented in prototype (`src/logic/ecarfaEngine.ts`):** Deterministic six-dimension state evaluation over the active workspace (both synthetic demonstration mode and empty/local-import mode), non-collapsing status badges, expandable dimension rationales, live plate-design responsiveness, and Failure Autopsy causal-chain linking.
- **Planned for production:** Automated ingestion of quantitative image-QC telemetry, empirical mask Dice/IoU benchmark scores, statistical power calculations, and cryptographically signed E-CARFA audit snapshots stored alongside screening runs.
