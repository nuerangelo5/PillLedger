import React, { useMemo } from 'react';

interface Props {
  isDashboard: boolean;
}

interface BubbleConfig {
  id: string;
  size: number;
  style: React.CSSProperties;
  animationClass: string;
}

const BUBBLES: BubbleConfig[] = [
  {
    id: 'pass-bubble-1',
    size: 96,
    style: { top: '18%', left: '-130px' },
    animationClass: 'aero-pass-1'
  },
  {
    id: 'pass-bubble-2',
    size: 72,
    style: { top: '56%', left: '-110px' },
    animationClass: 'aero-pass-2'
  },
  {
    id: 'pass-bubble-3',
    size: 56,
    style: { top: '34%', right: '-95px' },
    animationClass: 'aero-pass-3'
  }
];

function createBubbleDisplacementMap(): string {
  if (typeof document === 'undefined') return '';
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const img = ctx.createImageData(size, size);
  const data = img.data;
  const half = (size - 1) / 2;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const nx = (x - half) / half;
      const ny = (y - half) / half;
      const r = Math.sqrt(nx * nx + ny * ny);

      if (r >= 1 || r === 0) {
        data[idx] = 128;
        data[idx + 1] = 128;
        data[idx + 2] = 128;
        data[idx + 3] = 255;
        continue;
      }

      // Smooth thin-shell lens curvature: nearly flat across center for crisp text legibility, gentle bend near rim
      const edgeFade = r > 0.88 ? 1 - (r - 0.88) / 0.12 : 1;
      const lensCurve = Math.pow(Math.sin(r * Math.PI * 0.5), 1.65) * edgeFade;
      const dirX = nx / r;
      const dirY = ny / r;

      const dispX = -dirX * lensCurve * 0.36;
      const dispY = -dirY * lensCurve * 0.36;

      data[idx] = Math.max(0, Math.min(255, Math.round(128 + dispX * 127)));
      data[idx + 1] = Math.max(0, Math.min(255, Math.round(128 + dispY * 127)));
      data[idx + 2] = 128;
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL('image/png');
}

export const AeroBubbles: React.FC<Props> = ({ isDashboard }) => {
  const displacementMapUrl = useMemo(() => createBubbleDisplacementMap(), []);

  return (
    <>
      {/* Hidden Screen-Only SVG Filter Definition for Soft Bubble Refraction */}
      {displacementMapUrl && (
        <svg
          className="no-print fixed w-0 h-0 opacity-0 pointer-events-none overflow-hidden"
          aria-hidden="true"
        >
          <defs>
            <filter
              id="aero-bubble-refraction"
              x="0%"
              y="0%"
              width="100%"
              height="100%"
              colorInterpolationFilters="sRGB"
            >
              <feImage
                href={displacementMapUrl}
                x="0%"
                y="0%"
                width="100%"
                height="100%"
                preserveAspectRatio="none"
                result="bubbleMap"
              />
              <feDisplacementMap
                in="SourceGraphic"
                in2="bubbleMap"
                scale={7}
                xChannelSelector="R"
                yChannelSelector="G"
              />
            </filter>
          </defs>
        </svg>
      )}

      {/* Scrollable Page-Bound Pass-Through Frutiger Aero Bubbles (Screen Only) */}
      <div
        className={`no-print aero-bubbles-layer absolute inset-0 pointer-events-none overflow-hidden ${
          isDashboard ? 'z-20' : 'z-0'
        }`}
        aria-hidden="true"
      >
        {BUBBLES.map((bubble) => (
          <div
            key={bubble.id}
            className={`aero-bubble ${bubble.animationClass}`}
            style={{
              width: `${bubble.size}px`,
              height: `${bubble.size}px`,
              ...bubble.style
            }}
          />
        ))}
      </div>
    </>
  );
};
