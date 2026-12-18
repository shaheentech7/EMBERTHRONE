import React, { useRef, useState } from 'react';
import { Camera, Compass, Footprints, Hand, Smile, Sparkles, ArrowUp } from 'lucide-react';
import type { CharacterAnimState } from '../game/characterRig';
import type { WorldInteractionCandidate } from '../game/livingWorld';

interface EmoteDef {
  id: CharacterAnimState;
  label: string;
}

const DEFAULT_EMOTES: EmoteDef[] = [
  { id: 'wave', label: 'Wave' },
  { id: 'bow', label: 'Bow' },
  { id: 'sit', label: 'Sit' },
  { id: 'cheer', label: 'Cheer' },
  { id: 'victory', label: 'Victory' },
  { id: 'salute', label: 'Salute' },
];

export const EmoteAndMobileControls: React.FC<{
  cameraFollow: boolean;
  hasEquippedMount: boolean;
  rulerMounted: boolean;
  nearestInteraction: WorldInteractionCandidate | null;
  unlockedEmotes?: string[];
  onToggleCameraFollow: () => void;
  onTriggerInteraction: () => void;
  onTriggerEmote: (emote: CharacterAnimState) => void;
  onTriggerJump: () => void;
  onToggleMount: () => void;
  onOpenPhotoMode: () => void;
  onMobileMove: (vx: number, vz: number, sprint: boolean) => void;
}> = ({
  cameraFollow,
  hasEquippedMount,
  rulerMounted,
  nearestInteraction,
  onToggleCameraFollow,
  onTriggerInteraction,
  onTriggerEmote,
  onTriggerJump,
  onToggleMount,
  onOpenPhotoMode,
  onMobileMove,
}) => {
  const [emoteOpen, setEmoteOpen] = useState(false);
  const [showTouchPad, setShowTouchPad] = useState(() =>
    typeof window !== 'undefined' &&
    (('ontouchstart' in window) || window.innerWidth < 860),
  );
  const [sprintLocked, setSprintLocked] = useState(false);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const padRef = useRef<HTMLDivElement | null>(null);

  const handlePadPointer = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.38;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setKnob({ x: dx, y: dy });
    onMobileMove(dx / maxR, -dy / maxR, sprintLocked || dist > maxR * 0.85);
  };

  const resetPad = () => {
    setKnob({ x: 0, y: 0 });
    onMobileMove(0, 0, false);
  };

  return (
    <>
      {/* Exploration Action Strip (bottom-left above build bar) */}
      <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={onToggleCameraFollow}
          title="Toggle Follow Ruler vs Free Camera (C)"
          className={`flex items-center gap-1.5 rounded border px-2.5 py-1 text-xs font-semibold shadow transition ${
            cameraFollow
              ? 'border-[#e2a944] bg-[#2a1d13]/95 text-[#f7ebd4]'
              : 'border-[#7a5c3a] bg-[#18110c]/90 text-[#cfbda1]'
          }`}
        >
          <Compass className="h-3.5 w-3.5 text-[#e2a944]" />
          <span>{cameraFollow ? 'Follow Cam' : 'Free Cam'}</span>
        </button>

        <div className="relative">
          <button
            type="button"
            onClick={() => setEmoteOpen((v) => !v)}
            className="flex items-center gap-1.5 rounded border border-[#7a5c3a] bg-[#1c140e]/95 px-2.5 py-1 text-xs font-semibold text-[#f3e3c3] shadow hover:border-[#e2a944]"
          >
            <Smile className="h-3.5 w-3.5 text-[#e2a944]" />
            <span>Emotes</span>
          </button>

          {emoteOpen && (
            <div className="absolute bottom-full left-0 z-30 mb-2 grid w-48 grid-cols-2 gap-1.5 rounded-lg border border-[#b4833e] bg-[#1e140e]/98 p-2 shadow-2xl">
              {DEFAULT_EMOTES.map((em) => (
                <button
                  key={em.id}
                  type="button"
                  onClick={() => {
                    onTriggerEmote(em.id);
                    setEmoteOpen(false);
                  }}
                  className="rounded border border-[#5f4328] bg-[#2c1e15] px-2 py-1.5 text-left text-xs font-semibold text-[#f7ebd4] hover:border-[#e2a944] hover:bg-[#3a281c]"
                >
                  {em.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onOpenPhotoMode}
          title="Open Photo Mode"
          className="flex items-center gap-1.5 rounded border border-[#7a5c3a] bg-[#1c140e]/95 px-2.5 py-1 text-xs font-semibold text-[#f3e3c3] shadow hover:border-[#e2a944]"
        >
          <Camera className="h-3.5 w-3.5 text-[#e2a944]" />
          <span>Photo</span>
        </button>

        {hasEquippedMount && (
          <button
            type="button"
            onClick={onToggleMount}
            className={`flex items-center gap-1.5 rounded border px-2.5 py-1 text-xs font-semibold shadow ${
              rulerMounted
                ? 'border-[#e2a944] bg-[#452e18] text-[#ffe8ad]'
                : 'border-[#7a5c3a] bg-[#1c140e]/95 text-[#f3e3c3]'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5 text-[#e2a944]" />
            <span>{rulerMounted ? 'Dismount' : 'Mount'}</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => setShowTouchPad((v) => !v)}
          className="flex items-center gap-1 rounded border border-[#5f4328] bg-[#18110c]/85 px-2 py-1 text-[11px] font-medium text-[#b9a68b] hover:text-[#f7ebd4]"
          title="Toggle Virtual Touch Joystick"
        >
          <Footprints className="h-3 w-3" />
          <span>{showTouchPad ? 'Hide Pad' : 'Touch Pad'}</span>
        </button>

        {nearestInteraction && (
          <button
            type="button"
            onClick={onTriggerInteraction}
            className="flex items-center gap-1.5 rounded border border-[#f0c265] bg-gradient-to-r from-[#5a3b18] to-[#3d2612] px-3 py-1 text-xs font-bold text-[#fff1cc] shadow-lg transition hover:brightness-110"
          >
            <Hand className="h-3.5 w-3.5 text-[#ffd266]" />
            <span>{nearestInteraction.label} (E)</span>
          </button>
        )}
      </div>

      {/* Virtual Mobile Joystick + Jump/Run/Interact buttons */}
      {showTouchPad && (
        <div className="pointer-events-none fixed inset-x-4 bottom-24 z-20 flex items-end justify-between md:bottom-28">
          <div
            ref={padRef}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture?.(e.pointerId);
              handlePadPointer(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (e.buttons > 0 || e.pointerType === 'touch') {
                handlePadPointer(e.clientX, e.clientY);
              }
            }}
            onPointerUp={resetPad}
            onPointerCancel={resetPad}
            className="pointer-events-auto relative flex h-24 w-24 touch-none items-center justify-center rounded-full border-2 border-[#b4833e]/70 bg-[#18110c]/70 shadow-xl"
          >
            <div
              className="h-9 w-9 rounded-full border border-[#f5d27a] bg-[#4c341d]/90 shadow"
              style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
            />
          </div>

          <div className="pointer-events-auto flex flex-col items-end gap-2">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setSprintLocked((v) => !v)}
                className={`rounded-lg border px-2.5 py-2 text-xs font-bold shadow ${
                  sprintLocked
                    ? 'border-[#e2a944] bg-[#5c3c16] text-[#ffe9ae]'
                    : 'border-[#7a5c3a] bg-[#18110c]/85 text-[#d9c7ab]'
                }`}
              >
                Sprint
              </button>
              <button
                type="button"
                onClick={onTriggerJump}
                className="flex items-center gap-1 rounded-lg border border-[#b4833e] bg-[#2a1d13]/90 px-3 py-2 text-xs font-bold text-[#f7ebd4] shadow"
              >
                <ArrowUp className="h-3.5 w-3.5" />
                Jump
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
