# References & Acknowledgements

---

## 1. Primary Dataset Reference

1. **Schröter, M., et al. (2024).** *A large and diverse brain organoid dataset of 1,400 cross-laboratory images of 64 trackable brain organoids from four different clones.* **Scientific Data** (2024).
   - Zenodo dataset record: [https://zenodo.org/records/10301912](https://zenodo.org/records/10301912)
   - Persistent DOI: `10.5281/zenodo.10301912`
   - Role in NEUROTRACE: Provides the published biological context, longitudinal imaging day schedule (Days 2–30), four-clone structure (`wt2D`, `A1A-1`, `TH2-7`, `B2A-2`), cross-laboratory acquisition format metadata (Lab A JPEG 1024×768; Lab B TIFF 1388×1040), and CSV manifest schema (`org_id`, `img_id`, `Day`, `Clone`, `Imaging`, `org_size_px2`, `org_size_µm2`) that NEUROTRACE's local CSV parser and screens align to.

---

## 2. Assay Quality, High-Content Screening & Experimental Design Methodology

2. **Zhang, J.-H., Chung, T. D. Y., & Oldenburg, K. R. (1999).** *A Simple Statistical Parameter for Use in Evaluation and Validation of High Throughput Screening Assays.* **Journal of Biomolecular Screening**, 4(2), 67–73.
   - Basis for NEUROTRACE's distinction between assay separation quality (Z'-factor) and compound potency (IC50/EC50), and for gating Z'-factor computation on empirical positive and negative control distributions.

3. **Bray, M.-A., & Carpenter, A. (2017).** *Quality Control for High-Throughput Imaging Experiments Using Machine Learning in CellProfiler.* **Methods in Molecular Biology**, 1683, 89–112.
   - Methodological context for separating upstream image acquisition quality control (focus, illumination shading, debris) from downstream phenotypic quantification.

4. **Lazic, S. E., Clarke-Williams, C. J., & Munafò, M. R. (2018).** *What exactly is 'N' in cell culture and animal experiments?* **PLOS Biology**, 16(4), e2005282.
   - Methodological foundation for NEUROTRACE's explicit separation of independent biological replicates from technical replicates across Assay Sentinel and Response Attribution.

---

## 3. Brain Organoid Phenotyping & Brightfield Analysis Context

5. **Lancaster, M. A., & Knoblich, J. A. (2014).** *Generation of cerebral organoids from human pluripotent stem cells.* **Nature Protocols**, 9(10), 2329–2340.
   - Foundational developmental biology reference for human cerebral organoid culture and morphological heterogeneity.

6. **Caicedo, J. C., et al. (2017).** *Data-analysis strategies for image-based cell profiling.* **Nature Methods**, 14(9), 849–863.
   - Reference for batch-effect awareness, plate-layout randomisation (interior vs. edge wells), and provenance-aware profiling workflows.

---

## 4. Problem Statement & Acknowledgements

- **Problem Statement:** `TX-BPH-03 — AI-Assisted Analysis Platform for Brain Organoid Drug Screening`
- **Category:** Biotechnology & Pharmacy
- **Team:** Ciroc *(subject to verified repository/team metadata)*
- **Acknowledgements:** We gratefully acknowledge Schröter et al. (2024) for openly publishing cross-laboratory longitudinal brain organoid imaging data and manual outer-boundary masks on Zenodo (`10.5281/zenodo.10301912`), enabling transparent schema design and grounded scientific integrity testing.
