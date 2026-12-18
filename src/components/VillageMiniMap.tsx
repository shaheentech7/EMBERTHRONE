import React, { useRef, useState } from 'react';
import { Compass, Minimize2, Maximize2 } from 'lucide-react';
import { BUILDINGS, TILE_SIZE } from '../game/config';
import type { HudSnapshot } from '../game/main';
import { gridToWorldCenter } from '../game/rules';

interface VillageMiniMapProps {
  hud: HudSnapshot;
  onPanTo: (wx: number, wz: number) => void;
}

const SIZE_PX = 148;

export const VillageMiniMap: React.FC<VillageMiniMapProps> = ({ hud, onPanTo }) => {
  const [collapsed, setCollapsed] = useState(false);
  const svgRef = useRef<SVGSVGElement | null>(null);

  if (hud.viewMode !== 'base' || hud.photoModeActive) return null;

  const worldExtent = Math.max(36, (hud.gridSize * TILE_SIZE) / 2 + 6);

  const toMapCoord = (wx: number, wz: number) => {
    const nx = (wx + worldExtent) / (worldExtent * 2);
    const nz = (wz + worldExtent) / (worldExtent * 2);
    return {
      x: Math.max(4, Math.min(SIZE_PX - 4, nx * SIZE_PX)),
      y: Math.max(4, Math.min(SIZE_PX - 4, nz * SIZE_PX)),
    };
  };

  const handlePointer = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const rx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const ry = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    const wx = rx * worldExtent * 2 - worldExtent;
    const wz = ry * worldExtent * 2 - worldExtent;
    onPanTo(wx, wz);
  };

  const camPt = toMapCoord(hud.camTarget.x, hud.camTarget.z);
  const rulerPt = toMapCoord(hud.rulerPos.x, hud.rulerPos.z);

  return (
    <div className="fixed bottom-24 sm:bottom-20 right-3 z-20 pointer-events-auto select-none">
      <div className="rounded-2xl border border-[#d4a145]/55 bg-[#1b130e]/94 shadow-[0_12px_32px_rgba(0,0,0,0.55)] overflow-hidden">
        <div className="flex items-center justify-between gap-2 px-2.5 py-1 bg-[#291c14] border-b border-[#d4a145]/30">
          <span className="text-[10px] font-display font-bold text-[#f0c265] flex items-center gap-1 tracking-wide">
            <Compass className="w-3 h-3" />
            Village Map
          </span>
          <button
            type="button"
            aria-label={collapsed ? 'Expand Mini-Map' : 'Minimize Mini-Map'}
            onClick={() => setCollapsed((v) => !v)}
            className="p-0.5 rounded text-[#cbb99b] hover:text-[#f7ebd4] cursor-pointer"
          >
            {collapsed ? <Maximize2 className="w-3 h-3" /> : <Minimize2 className="w-3 h-3" />}
          </button>
        </div>

        {!collapsed && (
          <div className="p-1.5">
            <svg
              ref={svgRef}
              width={SIZE_PX}
              height={SIZE_PX}
              viewBox={`0 0 ${SIZE_PX} ${SIZE_PX}`}
              onPointerDown={(e) => {
                e.stopPropagation();
                handlePointer(e);
              }}
              className="rounded-xl border border-[#d4a145]/30 cursor-crosshair block"
              aria-label="Village Mini-Map (click to pan camera)"
            >
              {/* Bright Meadow Backdrop */}
              <rect width={SIZE_PX} height={SIZE_PX} fill="#4d7b3c" />
              {/* Eastern River Strip */}
              <rect x={SIZE_PX - 18} y={0} width={18} height={SIZE_PX} fill="#3697b8" opacity={0.85} />
              {/* Plaza Cross Roads */}
              <rect x={0} y={SIZE_PX / 2 - 2} width={SIZE_PX - 16} height={4} fill="#b7a484" opacity={0.75} />
              <rect x={SIZE_PX / 2 - 2} y={0} width={4} height={SIZE_PX} fill="#b7a484" opacity={0.75} />
              {/* Buildable Grid Border */}
              {(() => {
                const half = (hud.gridSize * TILE_SIZE) / 2;
                const tl = toMapCoord(-half, -half);
                const br = toMapCoord(half, half);
                return (
                  <rect
                    x={tl.x}
                    y={tl.y}
                    width={br.x - tl.x}
                    height={br.y - tl.y}
                    fill="none"
                    stroke="#f0c265"
                    strokeWidth={0.8}
                    strokeDasharray="3 2"
                    opacity={0.55}
                  />
                );
              })()}

              {/* Buildings */}
              {hud.buildings.map((b) => {
                const cfg = BUILDINGS[b.type];
                const c = gridToWorldCenter(b.gx, b.gz, cfg.size, hud.gridSize);
                const pt = toMapCoord(c.x, c.z);
                const pxSize = Math.max(3, (cfg.size * TILE_SIZE * SIZE_PX) / (worldExtent * 2));
                const color =
                  b.type === 'town_hall'
                    ? '#ffd24d'
                    : b.type === 'wall'
                      ? '#9da3ab'
                      : b.type === 'watch_tower' || b.type === 'fire_tower'
                        ? '#ff7954'
                        : b.type === 'farm' || b.type === 'lumber_camp' || b.type === 'quarry' || b.type === 'gold_mine'
                          ? '#7de066'
                          : '#e6c38d';
                return (
                  <rect
                    key={b.id}
                    x={pt.x - pxSize / 2}
                    y={pt.y - pxSize / 2}
                    width={pxSize}
                    height={pxSize}
                    rx={b.type === 'town_hall' ? 2 : 0.8}
                    fill={color}
                    stroke="#1c130d"
                    strokeWidth={0.6}
                  />
                );
              })}

              {/* Ruler Dot */}
              <circle cx={rulerPt.x} cy={rulerPt.y} r={3.2} fill="#4ce6ff" stroke="#0c1e26" strokeWidth={1} />

              {/* Camera Viewport Frame */}
              <rect
                x={camPt.x - 16}
                y={camPt.y - 12}
                width={32}
                height={24}
                fill="none"
                stroke="#ffffff"
                strokeWidth={1.1}
                opacity={0.85}
              />
            </svg>
            <div className="flex items-center justify-between text-[9px] text-[#cbb99b] px-1 pt-1">
              <span className="flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[#ffd24d]" /> Keep
              </span>
              <span className="flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[#7de066]" /> Gather
              </span>
              <span className="flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[#4ce6ff]" /> You
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
