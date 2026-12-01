import type {
  ManifestParseResult,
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

export function stripFileExtension(filename: string): string {
  return filename.replace(/\.[^.]+$/, '').toLowerCase();
}

/**
 * Full RFC-4180 compliant CSV record parser supporting commas, escaped quotes (""),
 * and embedded newlines inside quoted fields.
 */
export function parseCsvRecords(csvText: string): {
  records: string[][];
  hasUnclosedQuote: boolean;
} {
  const normalized = csvText.replace(/^\uFEFF/, '');
  const records: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];

    if (inQuotes) {
      if (ch === '"') {
        if (normalized[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field.trim());
      field = '';
    } else if (ch === '\r') {
      if (normalized[i + 1] === '\n') {
        i++;
      }
      row.push(field.trim());
      if (row.some((cell) => cell.length > 0)) {
        records.push(row);
      }
      row = [];
      field = '';
    } else if (ch === '\n') {
      row.push(field.trim());
      if (row.some((cell) => cell.length > 0)) {
        records.push(row);
      }
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  // Push trailing field/row
  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    if (row.some((cell) => cell.length > 0)) {
      records.push(row);
    }
  }

  return { records, hasUnclosedQuote: inQuotes };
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
 * Missing required headers (`org_id`, `img_id`) are treated as a fatal parse error and
 * return zero rows rather than emitting malformed empty-string records.
 */
export function parseCsvManifest(csvText: string): ManifestParseResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!csvText || !csvText.trim()) {
    return {
      rows: [],
      headers: [],
      errors: ['CSV file is empty.'],
      warnings: [],
      fatalError: true,
    };
  }

  const { records, hasUnclosedQuote } = parseCsvRecords(csvText);

  if (hasUnclosedQuote) {
    errors.push('CSV syntax warning: unclosed quotation mark detected near end of file.');
  }

  if (records.length === 0) {
    return {
      rows: [],
      headers: [],
      errors: ['CSV file contains no readable records.'],
      warnings: [],
      fatalError: true,
    };
  }

  const headers = records[0].map((h) => h.replace(/^\uFEFF/, '').trim());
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
    const missingCols: string[] = [];
    if (idxOrg === -1) missingCols.push('`org_id`');
    if (idxImg === -1) missingCols.push('`img_id`');
    errors.push(
      `Fatal header error: required manifest column(s) ${missingCols.join(' and ')} not found in header row. No rows were imported.`
    );
    return {
      rows: [],
      headers,
      errors,
      warnings,
      fatalError: true,
    };
  }

  const rows: ManifestRow[] = [];
  for (let i = 1; i < records.length; i++) {
    const cols = records[i];
    if (cols.every((c) => c === '')) continue;

    const orgId = (cols[idxOrg] ?? '').trim();
    const imgId = (cols[idxImg] ?? '').trim();

    if (!orgId || !imgId) {
      warnings.push(
        `Row ${i + 1} skipped: missing required ${!orgId && !imgId ? 'org_id and img_id' : !orgId ? 'org_id' : 'img_id'} identifier (missing identifiers are never fabricated).`
      );
      continue;
    }

    rows.push({
      org_id: orgId,
      img_id: imgId,
      Day: idxDay >= 0 ? parseOptionalNumber(cols[idxDay]) : null,
      Clone: idxClone >= 0 ? (cols[idxClone] ?? '').trim() : '',
      Imaging: idxImaging >= 0 ? (cols[idxImaging] ?? '').trim() : '',
      org_size_px2: idxPx2 >= 0 ? parseOptionalNumber(cols[idxPx2]) : null,
      org_size_um2: idxUm2 >= 0 ? parseOptionalNumber(cols[idxUm2]) : null,
    });
  }

  if (rows.length === 0 && errors.length === 0) {
    warnings.push('Manifest headers matched, but no valid data rows with org_id and img_id were found.');
  }

  return { rows, headers, errors, warnings, fatalError: false };
}

export interface MeasurementEligibilityInput {
  category: StagedFileCategory;
  hasMatchedImage?: boolean;
  hasMatchedMask: boolean;
  maskDecoded: boolean;
  pixelScaleUmPerPx: number | null;
  scaleVerified: boolean;
}

/**
 * Enforces scientific measurement safeguards:
 * A browser-previewable JPEG/PNG is NOT automatically measurement eligible.
 * Calibrated physical-unit (µm²) mask-derived measurements require:
 * 1) a decoded supported image,
 * 2) an image-matched AND decoded segmentation mask (NumPy .npy decoding is not yet implemented),
 * 3) a verified pixel-to-micrometre calibration factor (µm/px).
 */
export function evaluateMeasurementEligibility(
  input: MeasurementEligibilityInput
): {
  measurementEligible: boolean;
  reasons: string[];
} {
  const reasons: string[] = [];

  if (input.category === 'tiff-image') {
    reasons.push('TIFF decoding is unsupported in this browser runtime; cannot extract pixel data.');
  } else if (input.category === 'numpy-mask') {
    reasons.push('NumPy (.npy/.npz) mask decoding is unsupported in this browser runtime.');
  } else if (input.category === 'csv-manifest' || input.category === 'metadata') {
    reasons.push('Tabular/metadata file only — no decoded image + binary mask pair.');
  } else if (input.hasMatchedImage === false) {
    reasons.push('No browser-decoded image file matched to this observation.');
  }

  if (!input.hasMatchedMask) {
    reasons.push('No matched segmentation mask file is paired with this image.');
  } else if (!input.maskDecoded) {
    reasons.push(
      'Matched mask file is staged as inventory only; browser NumPy/mask decoding is not yet implemented.'
    );
  }

  if (!input.scaleVerified || input.pixelScaleUmPerPx === null || input.pixelScaleUmPerPx <= 0) {
    reasons.push(
      'Verified pixel-to-micrometre (µm/px) calibration metadata is absent; physical-unit (µm²) measurements cannot be derived (use px² only when uncalibrated).'
    );
  }

  return {
    measurementEligible: reasons.length === 0,
    reasons,
  };
}

/**
 * Reconciles parsed CSV manifest rows against locally staged image and mask files.
 */
export function reconcileManifestWithFiles(
  manifestFilename: string | null,
  rows: ManifestRow[],
  stagedFiles: StagedFile[],
  parseErrors: string[] = [],
  fatalHeaderError = false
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

  if (!manifestFilename || rows.length === 0 || fatalHeaderError) {
    return {
      hasManifest: Boolean(manifestFilename),
      manifestFilename,
      parsedRowCount: fatalHeaderError ? 0 : rows.length,
      availableImageCount: imageFiles.length,
      matchingImageCount: 0,
      matchedMaskCount: 0,
      missingImageRefs: [],
      missingMaskRefs: [],
      duplicateImageIds: [],
      unsupportedFiles,
      parseErrors,
      fatalHeaderError,
      rows: fatalHeaderError ? [] : rows,
    };
  }

  const imageStems = new Set(imageFiles.map((f) => stripFileExtension(f.name)));
  const imageExact = new Set(imageFiles.map((f) => f.name.toLowerCase()));
  const maskStems = new Set(maskFiles.map((f) => stripFileExtension(f.name)));

  const seenImgIds = new Map<string, number>();
  const missingImageRefs: string[] = [];
  const missingMaskRefs: string[] = [];
  let matchingImageCount = 0;
  let matchedMaskCount = 0;

  for (const row of rows) {
    const id = row.img_id.trim();
    if (!id) continue;
    const key = id.toLowerCase();
    seenImgIds.set(id, (seenImgIds.get(id) ?? 0) + 1);

    const stem = stripFileExtension(id);
    if (imageExact.has(key) || imageStems.has(stem)) {
      matchingImageCount += 1;
    } else {
      missingImageRefs.push(id);
    }

    if (maskStems.has(stem) || maskStems.has(`${stem}_mask`)) {
      matchedMaskCount += 1;
    } else {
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
    matchedMaskCount,
    missingImageRefs,
    missingMaskRefs,
    duplicateImageIds,
    unsupportedFiles,
    parseErrors,
    fatalHeaderError,
    rows,
  };
}
