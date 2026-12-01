# Scientific Dataset, Research Foundation & Integrity Boundaries

This document records the published research dataset anchoring NEUROTRACE's schema and domain design, together with explicit scientific limitations and terminology rules enforced across the application.

---

## 1. Primary Reference Dataset: Schröter et al. (2024)

NEUROTRACE's longitudinal manifest schema, multi-clone lineage structure, and cross-laboratory provenance controls are grounded in the peer-reviewed open brain organoid dataset published in *Scientific Data*:

- **Title:** *A large and diverse brain organoid dataset of 1,400 cross-laboratory images of 64 trackable brain organoids from four different clones*
- **Authors:** Schröter et al. (2024)
- **Journal:** *Scientific Data* (Nature Portfolio), 2024
- **Repository:** Zenodo — [https://zenodo.org/records/10301912](https://zenodo.org/records/10301912)
- **DOI:** `10.5281/zenodo.10301912`

### Published Corpus Characteristics

| Attribute | Published Specification |
| --- | --- |
| **Total images** | 1,400+ brightfield microscopy images |
| **Trackable organoid lineages** | 64 individual brain organoids (`org_id`) |
| **Cell-line clones** | 4 clones: `wt2D`, `A1A-1`, `TH2-7`, `B2A-2` |
| **Longitudinal imaging days** | 10 scheduled days: Days `2, 5, 8, 10, 12, 16, 19, 22, 25, 30` |
| **Cross-laboratory acquisition** | **Lab A:** JPEG (`1024 × 768 px`) · **Lab B:** TIFF (`1388 × 1040 px`) |
| **CSV manifest schema** | `org_id`, `img_id`, `Day`, `Clone`, `Imaging`, `org_size_px2`, `org_size_µm2` |
| **Reference masks** | Manually created binary masks delineating the **outer organoid area only** |

> **Repository note:** Raw microscopy images and full archive files from Zenodo are **not bundled** inside this Git repository. Users can import local CSV manifests and sample files directly in the browser via **03 Trust Gate** (`src/logic/manifestParser.ts`) without uploading data to any external server.

---

## 2. Dataset Limitations & Strict Scientific Integrity Rules

To prevent scientifically misleading claims—a common pitfall in hackathon prototypes—NEUROTRACE enforces the following non-negotiable interpretation boundaries throughout both its UI and documentation:

### 2.1 Outer Organoid Masks Are Not Internal Dark-Core or Necrosis Ground Truth
- The manual binary masks published by Schröter et al. (2024) annotate the **two-dimensional projected outer silhouette** of each organoid.
- They do **not** provide ground-truth segmentation of internal dark cores, nor do they establish cellular necrosis or a "viable cellular rim."
- Within NEUROTRACE (**04 Dual-Zone Vision**), internal darker optical zones are strictly termed **dark-core candidates**—optical features that warrant orthogonal biological confirmation (e.g., live/dead fluorescence staining, cleaved caspase-3 immunostaining, or ATP viability assays) rather than automated necrosis diagnoses.

### 2.2 Not a Controlled Pharmacological Dose-Response Screen
- Although developmental differentiation protocols in the published dataset include specific culture-media compounds, the Schröter et al. (2024) corpus is a **developmental and cross-laboratory image-analysis dataset**, **not** a controlled pharmacological dose-response screen with matched vehicle controls, positive toxicity controls, and graded test-compound concentrations.
- Consequently, NEUROTRACE **never** fabricates IC50/EC50 curves or Z'-factor values from the published developmental corpus. In **07 Response Attribution**, pharmacological potency estimation and assay-window checks remain explicitly **gated** unless empirical dose-response and control distributions are supplied.

### 2.3 Distinction Between Potency (IC50/EC50) and Assay Window (Z'-Factor)
- **IC50 / EC50** estimates compound concentration at half-maximal response from a multi-point empirical dose-response curve (e.g., 4-parameter logistic regression).
- **Z'-factor** (Zhang et al., 1999) evaluates the statistical separation window between positive and negative assay control distributions:
  $$Z' = 1 - \frac{3(\sigma_p + \sigma_n)}{|\mu_p - \mu_n|}$$
  It assesses **assay quality**, **not** compound potency or biological efficacy, and requires empirical control means ($\mu_p, \mu_n$) and standard deviations ($\sigma_p, \sigma_n$).

### 2.4 Biological vs. Technical Replicates
- Independent organoid lineages or independent differentiation batches constitute **biological replicates**.
- Repeated images, focal planes, or sub-measurements of the same organoid constitute **technical replicates**.
- Pooling technical replicates as biological replicates inflates effective sample size ($n$) and invalidates statistical significance. NEUROTRACE tracks both counts separately in **02 Assay Sentinel** and **07 Response Attribution**.

### 2.5 Missing Longitudinal Time Points Must Remain Gaps
- In real cross-laboratory longitudinal tracking, not every organoid (`org_id`) is imaged on every scheduled day.
- NEUROTRACE distinguishes organoid lineage (`org_id`) from individual observation (`img_id`) and preserves missing imaging days explicitly as unacquired gaps rather than silently interpolating synthetic trajectories.

### 2.6 Strict Separation of Synthetic Demonstration Data vs. User Data
- The live interactive prototype includes a clearly watermarked **Synthetic Demo Workspace** (`DEMO-EXP-001`, `DEMO-ORG-001`–`004`, `DEMO-IMG-001`–`020`, `DEMO-CASE-01`) so evaluators can inspect every workflow immediately.
- Every screen displays a persistent banner (`SYNTHETIC DEMO DATA — NOT EXPERIMENTAL RESULTS`), and a top-bar toggle switches cleanly to an empty local-user workspace where zero synthetic records are shown.

---

## 3. Planned Quantitative Evaluation Framework (Future MVP Validation)

None of the following empirical benchmarks have been executed on a trained model yet; they define the planned scientific validation protocol for the backend MVP:

| Evaluation Target | Planned Metric(s) | Reference Basis |
| --- | --- | --- |
| **Outer-boundary segmentation** | Dice Similarity Coefficient (DSC), Intersection-over-Union (IoU), Boundary F1 across held-out clones and cross-lab splits (Lab A → Lab B) | Manual outer binary masks from Schröter et al. (2024) |
| **Optical Quality Control (Trust Gate)** | Defect detection sensitivity, specificity, and false-rejection rate on blurred, shaded, and obstructed frames | Expert-curated QC subset + controlled optical degradation benchmarks |
| **Calibrated Morphometry** | Relative area error (%) between mask-derived area and manifest reference (`org_size_px2`, `org_size_µm2`) | Published CSV manifest measurements |
| **Provenance & Traceability Completeness** | % of exported report claims linked end-to-end to `img_id`, `org_id`, plate well, and E-CARFA state | Automated provenance graph integrity audit |
