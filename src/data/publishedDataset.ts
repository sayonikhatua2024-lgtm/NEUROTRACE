export const PUBLISHED_DATASET_CONTEXT = {
  citation:
    'Schröter et al., "A large and diverse brain organoid dataset of 1,400 cross-laboratory images of 64 trackable brain organoids from four different clones."',
  journal: 'Scientific Data, 2024',
  doi: '10.5281/zenodo.10301912',
  url: 'https://zenodo.org/records/10301912',
  imageCountLabel: '1,400+ brightfield images',
  lineageCount: 64,
  clones: ['wt2D', 'A1A-1', 'TH2-7', 'B2A-2'] as const,
  imagingDays: [2, 5, 8, 10, 12, 16, 19, 22, 25, 30] as const,
  laboratories: [
    {
      name: 'Lab A',
      format: 'JPEG',
      resolution: '1024 × 768 px',
    },
    {
      name: 'Lab B',
      format: 'TIFF',
      resolution: '1388 × 1040 px',
    },
  ],
  manifestFields: [
    'org_id',
    'img_id',
    'Day',
    'Clone',
    'Imaging',
    'org_size_px2',
    'org_size_µm2',
  ] as const,
  maskScopeNote:
    'Manually created binary masks annotate the outer organoid area only. They are not ground-truth annotations for internal dark-core regions or cellular necrosis.',
  screeningLimitationNote:
    'While developmental culture protocols include specific media compounds, this public corpus is an organoid development and image-analysis dataset—not a controlled pharmacological dose-response screen with matched compound treatment arms and vehicle controls.',
} as const;

export interface GlossaryEntry {
  term: string;
  category: 'Framework' | 'Morphology' | 'Experimental Design' | 'Provenance';
  definition: string;
  caution: string;
}

export const SCIENTIFIC_GLOSSARY: GlossaryEntry[] = [
  {
    term: 'E-CARFA',
    category: 'Framework',
    definition:
      'Evidence-Calibrated Assay Reliability and Failure Attribution — NEUROTRACE’s proposed six-dimension framework evaluating Acquisition, Segmentation, Identity & Tracking, Measurement Validity, Experimental-Design Integrity, and Statistical Sufficiency independently.',
    caution:
      'Proposed project framework, not an established industry standard. Never collapsed into a single percentage reliability score.',
  },
  {
    term: 'Dark-core candidate',
    category: 'Morphology',
    definition:
      'An internal visually darker optical region within a brightfield organoid projection that warrants downstream investigation.',
    caution:
      'Must never be equated automatically with confirmed necrosis without orthogonal viability or histological validation.',
  },
  {
    term: 'Outer organoid boundary',
    category: 'Morphology',
    definition:
      'A boundary-based image-analysis contour enclosing the projected two-dimensional silhouette of an organoid.',
    caution:
      'Does not by itself establish a viable cellular rim, volumetric integrity, or drug-induced neurotoxicity.',
  },
  {
    term: 'Biological vs. Technical Replicate',
    category: 'Experimental Design',
    definition:
      'A biological replicate represents an independent experimental unit (e.g., separate organoid lineage or independent differentiation batch), whereas a technical replicate represents repeated acquisitions or sub-measurements of the same unit.',
    caution:
      'Treating technical replicates as independent biological replicates inflates effective sample size and invalidates statistical inference.',
  },
  {
    term: 'Organoid Lineage (org_id) vs. Observation (img_id)',
    category: 'Provenance',
    definition:
      'org_id identifies a single trackable organoid across time; img_id identifies one specific brightfield acquisition event recorded in the CSV manifest.',
    caution:
      'Not every lineage has an observation at every imaging day or laboratory; missing time points must remain preserved as gaps.',
  },
  {
    term: 'Z\'-factor (Z-prime)',
    category: 'Experimental Design',
    definition:
      'An assay-quality statistic measuring separation between positive and negative control distributions.',
    caution:
      'Evaluates assay separation window only—it does not estimate compound potency or biological efficacy, and requires empirical control distributions.',
  },
];
