import type {
  ManifestReconciliation,
  ManifestRow,
  StagedFile,
  StagedFileCategory,
} from '../types/neurotrace';

export function classifyFileCategory(filename: string): StagedFileCategory {
  const lower = filename.toLowerCase();
  if (lower.endsWith('.csv')) return 'csv-manifest';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'jpeg-image';
  if (lower.endsWith('.png')) return 'png-image';
  if (lower.endsWith('.tif') || lower.endsWith('.tiff')) return 'tiff-image';
  if (lower.endsWith('.npy') || lower.endsWith('.npz')) return 'numpy-mask';
  return 'metadata';
}

function splitCsvLine(line: string): string[] {
  const fields: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      fields.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  fields.push(current.trim());
  return fields;
}

function parseOptionalNumber(raw: string | undefined): number | null {
  if (!raw) return null;
  const cleaned = raw.trim();
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

/**
 * Genuine browser-side CSV manifest parser supporting Schröter et al. manifest headers.
 */
export function parseCsvManifest(csvText: string): {
  rows: ManifestRow[];
  headers: string[];
  errors: string[];
} {
  const errors: string[] = [];
  const lines = csvText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length === 0) {
    return { rows: [], headers: [], errors: ['CSV file is empty.'] };
  }

  const headers = splitCsvLine(lines[0]).map((h) => h.replace(/^\uFEFF/, '').trim());
  const findCol = (candidates: string[]) =>
    headers.findIndex((h) => candidates.includes(h.toLowerCase()));

  const idxOrg = findCol(['org_id', 'organoid_id', 'lineage_id']);
  const idxImg = findCol(['img_id', 'image_id', 'filename']);
  const idxDay = findCol(['day', 'imaging_day']);
  const idxClone = findCol(['clone', 'cell_line']);
  const idxImaging = findCol(['imaging', 'lab', 'laboratory']);
  const idxPx2 = findCol(['org_size_px2', 'area_px2']);
  const idxUm2 = findCol(['org_size_µm2', 'org_size_um2', 'area_um2']);

  if (idxOrg === -1 || idxImg === -1) {
    errors.push(
      'Required manifest columns `org_id` and `img_id` were not both found in the header row.'
    );
  }

  const rows: ManifestRow[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = splitCsvLine(lines[i]);
    if (cols.every((c) => c === '')) continue;

    rows.push({
      org_id: idxOrg >= 0 ? cols[idxOrg] ?? '' : '',
      img_id: idxImg >= 0 ? cols[idxImg] ?? '' : '',
      Day: idxDay >= 0 ? parseOptionalNumber(cols[idxDay]) : null,
      Clone: idxClone >= 0 ? cols[idxClone] ?? '' : '',
      Imaging: idxImaging >= 0 ? cols[idxImaging] ?? '' : '',
      org_size_px2: idxPx2 >= 0 ? parseOptionalNumber(cols[idxPx2]) : null,
      org_size_um2: idxUm2 >= 0 ? parseOptionalNumber(cols[idxUm2]) : null,
    });
  }

  return { rows, headers, errors };
}

function stripExtension(filename: string): string {
  return filename.replace(/\.[^.]+$/, '').toLowerCase();
}

/**
 * Reconciles parsed CSV manifest rows against locally staged image and mask files.
 */
export function reconcileManifestWithFiles(
  manifestFilename: string | null,
  rows: ManifestRow[],
  stagedFiles: StagedFile[]
): ManifestReconciliation {
  const imageFiles = stagedFiles.filter(
    (f) =>
      f.category === 'jpeg-image' ||
      f.category === 'png-image' ||
      f.category === 'tiff-image'
  );
  const maskFiles = stagedFiles.filter((f) => f.category === 'numpy-mask');
  const unsupportedFiles = stagedFiles
    .filter((f) => f.category === 'tiff-image' || f.category === 'numpy-mask')
    .map((f) => f.name);

  if (!manifestFilename || rows.length === 0) {
    return {
      hasManifest: Boolean(manifestFilename),
      manifestFilename,
      parsedRowCount: rows.length,
      availableImageCount: imageFiles.length,
      matchingImageCount: 0,
      missingImageRefs: [],
      missingMaskRefs: [],
      duplicateImageIds: [],
      unsupportedFiles,
      rows,
    };
  }

  const imageStems = new Set(imageFiles.map((f) => stripExtension(f.name)));
  const imageExact = new Set(imageFiles.map((f) => f.name.toLowerCase()));
  const maskStems = new Set(maskFiles.map((f) => stripExtension(f.name)));

  const seenImgIds = new Map<string, number>();
  const missingImageRefs: string[] = [];
  const missingMaskRefs: string[] = [];
  let matchingImageCount = 0;

  for (const row of rows) {
    const id = row.img_id.trim();
    if (!id) continue;
    const key = id.toLowerCase();
    seenImgIds.set(id, (seenImgIds.get(id) ?? 0) + 1);

    const stem = stripExtension(id);
    if (imageExact.has(key) || imageStems.has(stem)) {
      matchingImageCount += 1;
    } else {
      missingImageRefs.push(id);
    }

    if (!maskStems.has(stem) && !maskStems.has(`${stem}_mask`)) {
      missingMaskRefs.push(id);
    }
  }

  const duplicateImageIds = Array.from(seenImgIds.entries())
    .filter(([, count]) => count > 1)
    .map(([id]) => id);

  return {
    hasManifest: true,
    manifestFilename,
    parsedRowCount: rows.length,
    availableImageCount: imageFiles.length,
    matchingImageCount,
    missingImageRefs,
    missingMaskRefs,
    duplicateImageIds,
    unsupportedFiles,
    rows,
  };
}
