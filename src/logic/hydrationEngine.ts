import { PUBLISHED_DATASET_CONTEXT } from '../data/publishedDataset';
import type {
  ManifestRow,
  OrganoidLineage,
  OrganoidObservation,
  QcSeverity,
  ScaleCalibrationStatus,
  StagedFile,
} from '../types/neurotrace';
import {
  evaluateMeasurementEligibility,
  stripFileExtension,
} from './manifestParser';

function matchImageFile(imgId: string, stagedFiles: StagedFile[]): StagedFile | undefined {
  const exact = imgId.trim().toLowerCase();
  const stem = stripFileExtension(imgId.trim());
  const imageFiles = stagedFiles.filter(
    (f) =>
      f.category === 'jpeg-image' ||
      f.category === 'png-image' ||
      f.category === 'tiff-image'
  );
  return (
    imageFiles.find((f) => f.name.toLowerCase() === exact) ??
    imageFiles.find((f) => stripFileExtension(f.name) === stem)
  );
}

function matchMaskFile(imgId: string, stagedFiles: StagedFile[]): StagedFile | undefined {
  const stem = stripFileExtension(imgId.trim());
  const maskFiles = stagedFiles.filter((f) => f.category === 'numpy-mask');
  return maskFiles.find((f) => {
    const mStem = stripFileExtension(f.name);
    return mStem === stem || mStem === `${stem}_mask`;
  });
}

function inferScaleFromManifest(
  px2: number | null,
  um2: number | null
): {
  pixelScaleUmPerPx: number | null;
  status: ScaleCalibrationStatus;
} {
  if (px2 !== null && px2 > 0 && um2 !== null && um2 > 0) {
    const inferred = Math.sqrt(um2 / px2);
    if (Number.isFinite(inferred) && inferred > 0) {
      return {
        pixelScaleUmPerPx: Number(inferred.toFixed(4)),
        status: 'Inferred from manifest (unverified)',
      };
    }
  }
  return {
    pixelScaleUmPerPx: null,
    status: 'Unverified',
  };
}

/**
 * Hydrates genuine OrganoidLineage records directly from parsed Schröter-format CSV
 * rows grouped by `org_id`.
 *
 * Scientific integrity rules:
 * - Preserves original `org_id`, `img_id`, `Day`, `Clone`, `Imaging`, `org_size_px2`, `org_size_µm2`.
 * - Never invents missing observations, missing days, or synthetic shape geometry.
 * - Matches locally staged JPEG/PNG `previewUrl` and TIFF/NumPy file references without fabricating previews.
 * - Keeps mask-derived geometry null and `measurementEligible: false` until both decoded mask
 *   and verified pixel-scale calibration exist.
 */
export function hydrateLocalLineages(
  rows: ManifestRow[],
  stagedFiles: StagedFile[],
  workspaceId = 'LOCAL-EXP-001'
): OrganoidLineage[] {
  if (rows.length === 0) return [];

  const grouped = new Map<string, ManifestRow[]>();
  const globalImgCounts = new Map<string, number>();

  for (const row of rows) {
    const orgId = row.org_id.trim();
    const imgId = row.img_id.trim();
    if (!orgId || !imgId) continue;

    globalImgCounts.set(imgId, (globalImgCounts.get(imgId) ?? 0) + 1);
    const list = grouped.get(orgId) ?? [];
    list.push(row);
    grouped.set(orgId, list);
  }

  const lineages: OrganoidLineage[] = [];

  for (const [orgId, orgRows] of grouped.entries()) {
    // Sort chronologically by Day when available; preserve original order for ties or null days
    const sortedRows = [...orgRows].sort((a, b) => {
      if (a.Day === null && b.Day === null) return 0;
      if (a.Day === null) return 1;
      if (b.Day === null) return -1;
      return a.Day - b.Day;
    });

    const duplicateWarnings: string[] = [];
    const uncertainLinks: string[] = [];
    const seenDays = new Map<number, string[]>();
    const labsObserved: string[] = [];

    const observations: OrganoidObservation[] = sortedRows.map((row) => {
      const matchedImage = matchImageFile(row.img_id, stagedFiles);
      const matchedMask = matchMaskFile(row.img_id, stagedFiles);
      const scaleInfo = inferScaleFromManifest(row.org_size_px2, row.org_size_um2);

      const hasMatchedImage = Boolean(matchedImage);
      const hasBrowserPreview = Boolean(
        matchedImage &&
          (matchedImage.category === 'jpeg-image' || matchedImage.category === 'png-image') &&
          matchedImage.previewUrl
      );
      const isTiff = matchedImage?.category === 'tiff-image';

      const eligibility = evaluateMeasurementEligibility({
        category: matchedImage?.category ?? 'metadata',
        hasMatchedImage,
        hasMatchedMask: Boolean(matchedMask),
        maskDecoded: false, // Browser NumPy mask decoding is not implemented
        pixelScaleUmPerPx: scaleInfo.pixelScaleUmPerPx,
        scaleVerified: false, // Manifest-inferred scale is never treated as verified calibration
      });

      if (row.Day !== null) {
        const dayImgs = seenDays.get(row.Day) ?? [];
        dayImgs.push(row.img_id);
        seenDays.set(row.Day, dayImgs);
      }

      const labLabel = row.Imaging.trim() || 'Unspecified acquisition source';
      if (labsObserved[labsObserved.length - 1] !== labLabel) {
        labsObserved.push(labLabel);
      }

      const qcIssues: string[] = [];
      if (!matchedImage) {
        qcIssues.push('No staged image file matched this img_id.');
      } else if (isTiff) {
        qcIssues.push(
          `Matched file "${matchedImage.name}" is TIFF (unsupported in browser — cannot decode or preview).`
        );
      }
      if (!matchedMask) {
        qcIssues.push('No matched segmentation mask staged.');
      } else {
        qcIssues.push(
          `Matched mask "${matchedMask.name}" staged as inventory only (NumPy decoder unsupported in browser).`
        );
      }
      if (row.org_size_um2 === null && row.org_size_px2 !== null) {
        qcIssues.push('Only pixel area (px²) reported in manifest; calibrated µm² unavailable.');
      } else if (row.org_size_um2 === null && row.org_size_px2 === null) {
        qcIssues.push('No source-reported area (px² or µm²) in manifest row.');
      }
      if (row.Day === null) {
        qcIssues.push('Imaging Day is missing in manifest row (not inferred).');
      }
      if ((globalImgCounts.get(row.img_id) ?? 0) > 1) {
        qcIssues.push(`Duplicate img_id "${row.img_id}" detected in manifest.`);
      }

      const qcFlag: QcSeverity =
        isTiff || (globalImgCounts.get(row.img_id) ?? 0) > 1
          ? 'Caution'
          : !matchedImage || row.org_size_um2 === null
            ? 'Caution'
            : 'Information';

      return {
        img_id: row.img_id,
        org_id: row.org_id,
        day: row.Day,
        clone: row.Clone || 'Unspecified clone',
        lab: labLabel,
        resolution: matchedImage
          ? isTiff
            ? 'TIFF (browser decode unsupported)'
            : `${matchedImage.category === 'png-image' ? 'PNG' : 'JPEG'} local file (${Math.max(1, Math.round(matchedImage.sizeBytes / 1024))} KB)`
          : 'Image file not staged',
        pixelScaleUmPerPx: scaleInfo.pixelScaleUmPerPx,
        scaleCalibrationStatus: scaleInfo.status,
        maskRef: matchedMask ? matchedMask.name : null,
        sourceReportedAreaPx2: row.org_size_px2,
        sourceReportedAreaUm2: row.org_size_um2,
        maskDerivedAreaUm2: null,
        perimeterUm: null,
        circularity: null,
        aspectRatio: null,
        darkCoreCandidateRatio: null,
        previewUrl: hasBrowserPreview ? matchedImage?.previewUrl : undefined,
        stagedFileName: matchedImage?.name,
        stagedFileCategory: matchedImage?.category,
        stagedFileStatus: matchedImage?.status,
        hasMatchedMask: Boolean(matchedMask),
        measurementEligible: eligibility.measurementEligible,
        measurementIneligibilityReasons: eligibility.reasons,
        qcFlag,
        qcNote: qcIssues.join(' '),
        acquisitionNote: matchedImage
          ? hasBrowserPreview
            ? `Browser preview loaded from staged file "${matchedImage.name}". Automated optical QC and segmentation have not been run; image is preview-only and not measurement eligible.`
            : `Staged file "${matchedImage.name}" (${matchedImage.status}) cannot be decoded natively in this browser runtime.`
          : `Manifest row references "${row.img_id}", but no matching image file is currently staged in Trust Gate.`,
        trackingNote:
          row.Day !== null
            ? `Hydrated from local CSV manifest for org_id ${row.org_id} at Day ${row.Day} (${labLabel}).`
            : `Hydrated from local CSV manifest for org_id ${row.org_id} with unspecified Day (${labLabel}).`,
        conditionLabel: 'Unassigned local manifest observation',
        isSynthetic: false,
      };
    });

    // Duplicate day & duplicate img_id warnings within this lineage
    for (const [day, imgIds] of seenDays.entries()) {
      if (imgIds.length > 1) {
        duplicateWarnings.push(
          `Day ${day} has ${imgIds.length} manifest rows for ${orgId} (${imgIds.join(', ')}) — requires duplicate-acquisition reconciliation.`
        );
      }
    }

    const observedDaysSet = new Set(
      observations.map((o) => o.day).filter((d): d is number => d !== null)
    );
    const missingDays =
      observedDaysSet.size > 0
        ? PUBLISHED_DATASET_CONTEXT.imagingDays.filter((d) => !observedDaysSet.has(d))
        : [];

    // Detect cross-lab transitions within lineage
    const distinctLabs = Array.from(
      new Set(observations.map((o) => o.lab).filter((l) => l !== 'Unspecified acquisition source'))
    );
    if (distinctLabs.length > 1) {
      uncertainLinks.push(
        `Acquisition source changed across observations (${distinctLabs.join(' → ')}); cross-laboratory identity & calibration continuity require verification.`
      );
    }

    const trackingContinuity: OrganoidLineage['trackingContinuity'] =
      duplicateWarnings.length > 0 || uncertainLinks.length > 0
        ? 'Verification required'
        : missingDays.length > 0
          ? 'Gaps present'
          : 'Continuous';

    const distinctClones = Array.from(
      new Set(observations.map((o) => o.clone).filter((c) => c !== 'Unspecified clone'))
    );

    const continuityParts: string[] = [
      `${observations.length} manifest observation${observations.length === 1 ? '' : 's'} hydrated from CSV for ${orgId}.`,
    ];
    if (missingDays.length > 0) {
      continuityParts.push(
        `Missing reference schedule days: ${missingDays.map((d) => `Day ${d}`).join(', ')} (gaps preserved without interpolation).`
      );
    }
    if (distinctLabs.length > 1) {
      continuityParts.push(`Observed across ${distinctLabs.length} acquisition sources (${distinctLabs.join(', ')}).`);
    }

    lineages.push({
      org_id: orgId,
      clone: distinctClones.join(' / ') || 'Unspecified clone',
      workspaceId,
      conditionArm: 'Local imported manifest (no treatment arm assigned)',
      trackingContinuity,
      continuitySummary: continuityParts.join(' '),
      missingDays,
      duplicateWarnings,
      uncertainLinks,
      observations,
      isSynthetic: false,
    });
  }

  return lineages;
}

/**
 * Builds inspectable local observation entries for staged image files that are not yet
 * linked to a CSV manifest row, so researchers can preview real staged JPEG/PNG images
 * (or inspect unsupported TIFF status) directly in Dual-Zone Vision without synthetic fallbacks.
 */
export function buildUnlinkedStagedImageObservations(
  stagedFiles: StagedFile[],
  hydratedLineages: OrganoidLineage[]
): OrganoidObservation[] {
  const matchedFileNames = new Set<string>();
  for (const lineage of hydratedLineages) {
    for (const obs of lineage.observations) {
      if (obs.stagedFileName) {
        matchedFileNames.add(obs.stagedFileName.toLowerCase());
      }
    }
  }

  const imageFiles = stagedFiles.filter(
    (f) =>
      (f.category === 'jpeg-image' ||
        f.category === 'png-image' ||
        f.category === 'tiff-image') &&
      !matchedFileNames.has(f.name.toLowerCase())
  );

  return imageFiles.map((file) => {
    const matchedMask = matchMaskFile(file.name, stagedFiles);
    const isTiff = file.category === 'tiff-image';
    const eligibility = evaluateMeasurementEligibility({
      category: file.category,
      hasMatchedImage: true,
      hasMatchedMask: Boolean(matchedMask),
      maskDecoded: false,
      pixelScaleUmPerPx: null,
      scaleVerified: false,
    });

    return {
      img_id: file.name,
      org_id: 'UNLINKED-LOCAL-FILE',
      day: null,
      clone: 'Unlinked (no manifest row)',
      lab: 'Local staged file',
      resolution: isTiff
        ? 'TIFF (browser decode unsupported)'
        : `${file.category === 'png-image' ? 'PNG' : 'JPEG'} local file (${Math.max(1, Math.round(file.sizeBytes / 1024))} KB)`,
      pixelScaleUmPerPx: null,
      scaleCalibrationStatus: 'Unverified',
      maskRef: matchedMask ? matchedMask.name : null,
      sourceReportedAreaPx2: null,
      sourceReportedAreaUm2: null,
      maskDerivedAreaUm2: null,
      perimeterUm: null,
      circularity: null,
      aspectRatio: null,
      darkCoreCandidateRatio: null,
      previewUrl: !isTiff ? file.previewUrl : undefined,
      stagedFileName: file.name,
      stagedFileCategory: file.category,
      stagedFileStatus: file.status,
      hasMatchedMask: Boolean(matchedMask),
      measurementEligible: eligibility.measurementEligible,
      measurementIneligibilityReasons: eligibility.reasons,
      qcFlag: isTiff ? 'Caution' : 'Information',
      qcNote: isTiff
        ? 'TIFF decoding is unsupported in this browser runtime. No preview or measurement can be extracted.'
        : 'Staged image preview only — not linked to a CSV manifest row, no decoded mask, and no verified µm/px calibration.',
      acquisitionNote: isTiff
        ? `File "${file.name}" staged as unsupported TIFF inventory.`
        : `Real local browser preview for "${file.name}". Display adjustments are non-destructive and do not produce calibrated measurements.`,
      trackingNote: 'Not linked to any org_id lineage; import a matching Schröter-format CSV manifest in Trust Gate.',
      conditionLabel: 'Unlinked staged file',
      isSynthetic: false,
    };
  });
}
