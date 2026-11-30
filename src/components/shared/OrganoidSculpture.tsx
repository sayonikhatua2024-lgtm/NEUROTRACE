import React, { useMemo } from 'react';

/**
 * Generates a deterministic organic closed SVG path resembling a cerebral organoid silhouette.
 */
function buildOrganicContourPath(
  cx: number,
  cy: number,
  baseRadius: number,
  seed: number,
  irregularity = 0.14,
  points = 36
): string {
  const coords: { x: number; y: number }[] = [];
  for (let i = 0; i < points; i++) {
    const theta = (i / points) * Math.PI * 2;
    const wave1 = Math.sin(theta * 3 + seed * 0.7) * irregularity * 0.55;
    const wave2 = Math.cos(theta * 5 - seed * 1.1) * irregularity * 0.35;
    const wave3 = Math.sin(theta * 7 + seed * 0.35) * irregularity * 0.22;
    const r = baseRadius * (1 + wave1 + wave2 + wave3);
    coords.push({
      x: cx + Math.cos(theta) * r,
      y: cy + Math.sin(theta) * r,
    });
  }

  let d = '';
  for (let i = 0; i < coords.length; i++) {
    const p0 = coords[(i - 1 + coords.length) % coords.length];
    const p1 = coords[i];
    const p2 = coords[(i + 1) % coords.length];
    const p3 = coords[(i + 2) % coords.length];

    if (i === 0) {
      d += `M ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} `;
    }

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    d += `C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)} `;
  }
  return `${d}Z`;
}

/**
 * Hero sculptural organoid visualisation for Research Command Centre (Xymera-inspired layered depth).
 */
export const HeroOrganoidSculpture: React.FC<{
  demoMode: boolean;
  activeLabel?: string;
}> = ({ demoMode, activeLabel }) => {
  const outerPath = useMemo(() => buildOrganicContourPath(240, 175, 114, 19, 0.14), []);
  const midPath = useMemo(() => buildOrganicContourPath(242, 173, 86, 33, 0.17), []);
  const corePath = useMemo(() => buildOrganicContourPath(236, 178, 52, 47, 0.21), []);
  const contourHalo = useMemo(() => buildOrganicContourPath(240, 175, 132, 19, 0.11), []);

  return (
    <div
      className="relative w-full h-[350px] rounded-[10px] overflow-hidden border border-[#243D35] bg-[#172923]"
      data-testid="hero-organoid-sculpture"
    >
      {/* Subtle coordinate grid */}
      <svg
        viewBox="0 0 480 350"
        className="w-full h-full block"
        role="img"
        aria-label="Sculptural layered cortical organoid visual showing outer organoid boundary and internal dark-core candidate contours"
      >
        <defs>
          <radialGradient id="heroBgGlow" cx="50%" cy="50%" r="58%">
            <stop offset="0%" stopColor="#26453B" stopOpacity="0.9" />
            <stop offset="65%" stopColor="#1A3029" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#12211C" stopOpacity="1" />
          </radialGradient>
          <radialGradient id="organoidOuterGrad" cx="42%" cy="38%" r="60%">
            <stop offset="0%" stopColor="#DCE5D9" stopOpacity="0.28" />
            <stop offset="55%" stopColor="#5C8A79" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#294D41" stopOpacity="0.45" />
          </radialGradient>
          <radialGradient id="organoidCoreGrad" cx="46%" cy="46%" r="55%">
            <stop offset="0%" stopColor="#0E1B16" stopOpacity="0.92" />
            <stop offset="68%" stopColor="#263D34" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#D5AD67" stopOpacity="0.24" />
          </radialGradient>
          <linearGradient id="scanBeam" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#DCE5D9" stopOpacity="0" />
            <stop offset="50%" stopColor="#DCE5D9" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#DCE5D9" stopOpacity="0" />
          </linearGradient>
        </defs>

        <rect width="480" height="350" fill="url(#heroBgGlow)" />

        {/* Subtle microscopy reticle lines */}
        <g stroke="#DCE5D9" strokeOpacity="0.08" strokeWidth="1">
          {[60, 120, 180, 240, 300, 360, 420].map((x) => (
            <line key={`vx-${x}`} x1={x} y1={0} x2={x} y2={350} />
          ))}
          {[55, 115, 175, 235, 295].map((y) => (
            <line key={`hy-${y}`} x1={0} y1={y} x2={480} y2={y} />
          ))}
          <circle cx="240" cy="175" r="146" fill="none" strokeDasharray="3 5" />
        </g>

        {/* Breathing sculptural organoid layers */}
        <g className="animate-organoid-breathe">
          {/* Outer halo contour */}
          <path
            d={contourHalo}
            fill="none"
            stroke="#DCE5D9"
            strokeOpacity="0.16"
            strokeWidth="1"
            strokeDasharray="4 4"
          />

          {/* Outer organoid silhouette */}
          <path
            d={outerPath}
            fill="url(#organoidOuterGrad)"
            stroke="#8CB6A4"
            strokeWidth="1.4"
            strokeOpacity="0.85"
          />

          {/* Neuroepithelial laminar contour */}
          <path
            d={midPath}
            fill="none"
            stroke="#DCE5D9"
            strokeOpacity="0.34"
            strokeWidth="1"
          />

          {/* Delicate cellular rosette hints */}
          <g fill="none" stroke="#DCE5D9" strokeOpacity="0.2" strokeWidth="0.9">
            <circle cx="182" cy="148" r="16" />
            <circle cx="294" cy="142" r="19" />
            <circle cx="288" cy="218" r="15" />
            <circle cx="192" cy="222" r="14" />
            <circle cx="240" cy="112" r="13" />
          </g>
        </g>

        {/* Internal dark-core candidate (counter-drifting subtly) */}
        <g className="animate-organoid-drift">
          <path
            d={corePath}
            fill="url(#organoidCoreGrad)"
            stroke="#D5AD67"
            strokeWidth="1.25"
            strokeDasharray="5 3"
            strokeOpacity="0.85"
          />
        </g>

        {/* Restrained drifting focal particles */}
        <g className="animate-particle-float" fill="#DCE5D9" fillOpacity="0.4">
          <circle cx="116" cy="96" r="1.6" />
          <circle cx="372" cy="118" r="1.8" />
          <circle cx="356" cy="264" r="1.5" />
          <circle cx="134" cy="252" r="1.4" />
        </g>

        {/* Subtle optical scan line */}
        <rect
          x="0"
          y="0"
          width="480"
          height="58"
          fill="url(#scanBeam)"
          className="animate-scan-sweep"
        />

        {/* Callout leader lines */}
        <g className="font-mono" fontSize="10" fill="#DCE5D9">
          <line x1="342" y1="138" x2="388" y2="96" stroke="#8CB6A4" strokeWidth="0.9" />
          <circle cx="342" cy="138" r="2.5" fill="#8CB6A4" />
          <text x="394" y="92" fill="#E9EFEA">
            Outer boundary
          </text>
          <text x="394" y="106" fill="#9EB3AA" fontSize="9">
            2D silhouette
          </text>

          <line x1="268" y1="205" x2="364" y2="258" stroke="#D5AD67" strokeWidth="0.9" />
          <circle cx="268" cy="205" r="2.5" fill="#D5AD67" />
          <text x="370" y="255" fill="#E7C682">
            Dark-core candidate
          </text>
          <text x="370" y="269" fill="#9EB3AA" fontSize="9">
            Not confirmed necrosis
          </text>
        </g>

        {/* Scale calibration bar */}
        <g transform="translate(24, 314)">
          <line x1="0" y1="8" x2="72" y2="8" stroke="#DCE5D9" strokeWidth="1.5" />
          <line x1="0" y1="4" x2="0" y2="12" stroke="#DCE5D9" strokeWidth="1.5" />
          <line x1="72" y1="4" x2="72" y2="12" stroke="#DCE5D9" strokeWidth="1.5" />
          <text x="0" y="23" fill="#B6C6BF" fontSize="10" className="font-mono">
            200 µm illustrative scale
          </text>
        </g>
      </svg>

      {/* Top left scientific caption */}
      <div className="absolute top-3.5 left-4 right-4 flex items-center justify-between gap-2 pointer-events-none">
        <span className="font-mono text-[11px] text-[#B6C6BF]">
          {demoMode
            ? activeLabel || 'ILLUSTRATIVE MORPHOLOGY · SYNTHETIC DEMO'
            : 'NO LOCAL MICROSCOPY IMPORTED · CONCEPTUAL SPECIMEN'}
        </span>
        <span className="font-mono text-[11px] text-[#8CB6A4]">Dual-Zone Geometry</span>
      </div>
    </div>
  );
};

interface BrightfieldSpecimenProps {
  seed: number;
  coreOffsetX: number;
  coreOffsetY: number;
  coreRadiusFactor: number;
  day: number;
  imgId: string;
  showOriginal?: boolean;
  showOuterBoundary?: boolean;
  showDarkCore?: boolean;
  showAnnotations?: boolean;
  showScaleBar?: boolean;
  showInspectionNotes?: boolean;
  threshold?: number; // 20..85
  contrast?: number; // 60..160
  brightness?: number; // 60..150
  zoom?: number;
  splitPercent?: number | null; // optional before/after comparison divider 0..100
  isDefocused?: boolean;
  areaUm2?: number | null;
  pixelScaleUmPerPx?: number | null;
  compact?: boolean;
}

/**
 * Parametric brightfield microscopy specimen canvas for Dual-Zone Vision and Organoid Passport.
 */
export const BrightfieldOrganoidCanvas: React.FC<BrightfieldSpecimenProps> = ({
  seed,
  coreOffsetX,
  coreOffsetY,
  coreRadiusFactor,
  day,
  imgId,
  showOriginal = true,
  showOuterBoundary = true,
  showDarkCore = true,
  showAnnotations = true,
  showScaleBar = true,
  showInspectionNotes = false,
  threshold = 52,
  contrast = 100,
  brightness = 100,
  zoom = 1,
  splitPercent = null,
  isDefocused = false,
  areaUm2 = null,
  pixelScaleUmPerPx = 1.62,
  compact = false,
}) => {
  // Radius grows modestly with imaging day
  const outerRadius = Math.min(138, 66 + day * 2.4);
  // Threshold shifts the dark-core candidate contour dynamically
  const thresholdMultiplier = 0.72 + ((threshold - 20) / 65) * 0.56;
  const darkCoreRadius = Math.min(outerRadius * 0.82, outerRadius * coreRadiusFactor * thresholdMultiplier);

  const outerPath = useMemo(
    () => buildOrganicContourPath(240, 190, outerRadius, seed, 0.13 + day * 0.002),
    [outerRadius, seed, day]
  );
  const innerRimPath = useMemo(
    () => buildOrganicContourPath(240, 190, outerRadius * 0.84, seed + 5, 0.14),
    [outerRadius, seed]
  );
  const darkCorePath = useMemo(
    () =>
      buildOrganicContourPath(
        240 + coreOffsetX,
        190 + coreOffsetY,
        darkCoreRadius,
        seed + 19,
        0.19
      ),
    [coreOffsetX, coreOffsetY, darkCoreRadius, seed]
  );

  // Subtle boundary clipping hint if observation is defocused (e.g., DEMO-IMG-004)
  const clippedBoundaryPath = useMemo(
    () =>
      buildOrganicContourPath(
        237,
        187,
        isDefocused ? outerRadius * 0.94 : outerRadius,
        seed + (isDefocused ? 2 : 0),
        0.13 + day * 0.002
      ),
    [isDefocused, outerRadius, seed, day]
  );

  const filterStyle = `contrast(${contrast}%) brightness(${brightness}%)`;
  const clipRightX = splitPercent !== null ? (splitPercent / 100) * 480 : 480;

  return (
    <div
      className={`relative w-full overflow-hidden rounded-[8px] border border-[#D9D5CA] bg-[#DDD9CE] ${
        compact ? 'h-[230px]' : 'h-[430px]'
      }`}
      data-testid={`brightfield-canvas-${imgId}`}
    >
      <svg
        viewBox="0 0 480 380"
        className="w-full h-full block transition-transform duration-200 ease-out"
        style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
        role="img"
        aria-label={`Illustrative brightfield organoid microscopy specimen ${imgId}, Day ${day}`}
      >
        <defs>
          <radialGradient id={`bfField-${seed}`} cx="48%" cy="46%" r="64%">
            <stop offset="0%" stopColor="#EAE6DC" />
            <stop offset="72%" stopColor="#DBD6C9" />
            <stop offset="100%" stopColor={isDefocused ? '#B9B3A4' : '#CFCAB9'} />
          </radialGradient>
          <radialGradient id={`bfBody-${seed}`} cx="44%" cy="42%" r="58%">
            <stop offset="0%" stopColor="#6D6A62" stopOpacity="0.92" />
            <stop offset="48%" stopColor="#8F8A7F" stopOpacity="0.86" />
            <stop offset="84%" stopColor="#B8B3A6" stopOpacity="0.78" />
            <stop offset="100%" stopColor="#CFCAC0" stopOpacity="0.55" />
          </radialGradient>
          <radialGradient id={`bfCore-${seed}`} cx="48%" cy="50%" r="54%">
            <stop offset="0%" stopColor="#262825" stopOpacity="0.88" />
            <stop offset="65%" stopColor="#494B46" stopOpacity="0.68" />
            <stop offset="100%" stopColor="#6C6C64" stopOpacity="0.18" />
          </radialGradient>
          <linearGradient id={`illuminationDrift-${seed}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.22" />
            <stop offset="55%" stopColor="#000000" stopOpacity="0" />
            <stop offset="100%" stopColor="#252420" stopOpacity="0.34" />
          </linearGradient>
          <filter id={`softBlur-${seed}`}>
            <feGaussianBlur stdDeviation={isDefocused ? 2.4 : 0.7} />
          </filter>
          <clipPath id={`overlayClip-${seed}`}>
            <rect x="0" y="0" width={clipRightX} height="380" />
          </clipPath>
        </defs>

        {/* Layer 1: Original brightfield optical field (display contrast/brightness affects preview only) */}
        <g style={{ filter: filterStyle }} opacity={showOriginal ? 1 : 0.12}>
          <rect width="480" height="380" fill={`url(#bfField-${seed})`} />

          {/* Faint optical well edge vignette */}
          <circle
            cx="240"
            cy="190"
            r="176"
            fill="none"
            stroke="#A8A394"
            strokeOpacity="0.35"
            strokeWidth="1.5"
          />

          {/* Brightfield tissue body */}
          <g filter={`url(#softBlur-${seed})`}>
            <path d={outerPath} fill={`url(#bfBody-${seed})`} />
            <path
              d={innerRimPath}
              fill="none"
              stroke="#57554E"
              strokeOpacity="0.32"
              strokeWidth="2.5"
            />
            {/* Cellular texture granules */}
            <g fill="#4A4943" fillOpacity="0.24">
              <circle cx={210 + (seed % 9)} cy={162} r={8} />
              <circle cx={268 - (seed % 7)} cy={156} r={10} />
              <circle cx={256} cy={222 - (seed % 6)} r={9} />
              <circle cx={206} cy={214} r={7} />
              <circle cx={236} cy={140} r={8} />
            </g>
            {/* Optical darker central density */}
            <path d={darkCorePath} fill={`url(#bfCore-${seed})`} />
          </g>

          {/* Simulated directional shading when flagged for illumination drift */}
          {isDefocused && (
            <rect width="480" height="380" fill={`url(#illuminationDrift-${seed})`} />
          )}
        </g>

        {/* Analytical overlays (clipped by before/after comparison divider if active) */}
        <g clipPath={`url(#overlayClip-${seed})`}>
          {/* Layer 2: Outer organoid boundary */}
          {showOuterBoundary && (
            <g>
              <path
                d={clippedBoundaryPath}
                fill="#356657"
                fillOpacity="0.08"
                stroke="#2C6B57"
                strokeWidth="2.1"
              />
              {isDefocused && (
                <path
                  d={outerPath}
                  fill="none"
                  stroke="#D55C43"
                  strokeWidth="1.2"
                  strokeDasharray="4 3"
                  strokeOpacity="0.85"
                />
              )}
            </g>
          )}

          {/* Layer 3: Dark-core candidate */}
          {showDarkCore && (
            <path
              d={darkCorePath}
              fill="#D55C43"
              fillOpacity="0.16"
              stroke="#D55C43"
              strokeWidth="1.8"
              strokeDasharray="6 3"
            />
          )}

          {/* Layer 4: Measurement annotations */}
          {showAnnotations && !compact && (
            <g className="font-mono" fontSize="10">
              {/* Major axis caliper */}
              <line
                x1={240 - outerRadius}
                y1={190}
                x2={240 + outerRadius}
                y2={190}
                stroke="#172923"
                strokeOpacity="0.45"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
              <circle cx={240 - outerRadius} cy={190} r="2.5" fill="#172923" />
              <circle cx={240 + outerRadius} cy={190} r="2.5" fill="#172923" />

              <rect
                x="14"
                y="14"
                width="202"
                height="42"
                rx="4"
                fill="#172923"
                fillOpacity="0.86"
              />
              <text x="24" y="31" fill="#F3F0E7" fontSize="10">
                Outer area: {areaUm2 ? `${areaUm2.toLocaleString()} µm²` : 'Unmeasured'}
              </text>
              <text x="24" y="46" fill="#DCE5D9" fontSize="9.5">
                Core ratio: {Math.round(coreRadiusFactor * thresholdMultiplier * 100)}% (threshold {threshold})
              </text>
            </g>
          )}

          {/* Layer 6: Optional inspection notes */}
          {showInspectionNotes && !compact && (
            <g className="font-mono" fontSize="10">
              <line
                x1={240 + outerRadius * 0.65}
                y1={190 + outerRadius * 0.55}
                x2={365}
                y2={305}
                stroke="#B4442E"
                strokeWidth="1.2"
              />
              <rect
                x="284"
                y="306"
                width="184"
                height="44"
                rx="4"
                fill="#FAF8F4"
                stroke="#D55C43"
                strokeWidth="1"
              />
              <text x="293" y="323" fill="#B4442E" fontWeight="600" fontSize="9.5">
                {isDefocused ? 'Boundary softness zone' : 'Optical density note'}
              </text>
              <text x="293" y="339" fill="#172923" fontSize="9">
                {isDefocused
                  ? 'Low contrast risks area loss'
                  : 'Verify orthogonal viability'}
              </text>
            </g>
          )}
        </g>

        {/* Split comparison vertical line */}
        {splitPercent !== null && (
          <g>
            <line
              x1={clipRightX}
              y1="0"
              x2={clipRightX}
              y2="380"
              stroke="#172923"
              strokeWidth="1.6"
            />
            <rect
              x={Math.max(8, Math.min(390, clipRightX - 40))}
              y="346"
              width="80"
              height="20"
              rx="3"
              fill="#172923"
            />
            <text
              x={Math.max(48, Math.min(430, clipRightX))}
              y="360"
              textAnchor="middle"
              fill="#FAF8F4"
              fontSize="9.5"
              className="font-mono"
            >
              Split {splitPercent}%
            </text>
          </g>
        )}

        {/* Layer 5: Scale bar */}
        {showScaleBar && (
          <g transform={compact ? 'translate(16, 344)' : 'translate(18, 342)'}>
            <rect
              x="-6"
              y="-8"
              width={pixelScaleUmPerPx ? 132 : 182}
              height="30"
              rx="4"
              fill="#FAF8F4"
              fillOpacity="0.92"
            />
            <line x1="2" y1="4" x2="62" y2="4" stroke="#172923" strokeWidth="2" />
            <line x1="2" y1="0" x2="2" y2="8" stroke="#172923" strokeWidth="1.5" />
            <line x1="62" y1="0" x2="62" y2="8" stroke="#172923" strokeWidth="1.5" />
            <text x="70" y="8" fill="#172923" fontSize="10" className="font-mono">
              {pixelScaleUmPerPx ? '200 µm' : 'Scale unverified'}
            </text>
          </g>
        )}
      </svg>

      {/* Mandatory synthetic label */}
      <div className="absolute bottom-2.5 right-3 bg-[#172923]/88 text-[#F3F0E7] px-2.5 py-1 rounded-[4px] font-mono text-[10px] tracking-wide pointer-events-none">
        ILLUSTRATIVE MICROSCOPY — SYNTHETIC DEMO
      </div>
    </div>
  );
};
