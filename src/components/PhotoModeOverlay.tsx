import React, { useState } from 'react';
import { Camera, Download, Share2, ShieldAlert, Smile, Sparkles, Sun, X } from 'lucide-react';
import type { CharacterAnimState } from '../game/characterRig';
import {
  canSharePhotoToFeed,
  PHOTO_FILTERS,
  PHOTO_FRAMES,
  PHOTO_STICKERS,
} from '../game/progressionConfig';
import { apiFetch, ServerPlayerState } from '../services/api';

interface PhotoModeOverlayProps {
  timeOfDay: number;
  isSignedIn: boolean;
  ageGroup?: 'under13' | '13_17' | '18_plus';
  onChangeTimeOfDay: (t: number) => void;
  onTriggerPose: (pose: CharacterAnimState) => void;
  onCaptureSnapshot: (cssFilter: string, frame: string, sticker: string) => string;
  onPlayerUpdated: (player: ServerPlayerState) => void;
  onRefreshBootstrap: () => Promise<void> | void;
  onClose: () => void;
}

const POSES: Array<{ id: CharacterAnimState; label: string }> = [
  { id: 'idle', label: 'Heroic Stand' },
  { id: 'wave', label: 'Royal Wave' },
  { id: 'bow', label: 'Court Bow' },
  { id: 'cheer', label: 'Battle Cheer' },
  { id: 'victory', label: 'Victory' },
  { id: 'salute', label: 'Knight Salute' },
];

export const PhotoModeOverlay: React.FC<PhotoModeOverlayProps> = ({
  timeOfDay,
  isSignedIn,
  ageGroup,
  onChangeTimeOfDay,
  onTriggerPose,
  onCaptureSnapshot,
  onPlayerUpdated,
  onRefreshBootstrap,
  onClose,
}) => {
  const [filterId, setFilterId] = useState<(typeof PHOTO_FILTERS)[number]['id']>('none');
  const [frameId, setFrameId] = useState<(typeof PHOTO_FRAMES)[number]['id']>('gold');
  const [sticker, setSticker] = useState<string>('Emberthrone');
  const [pose, setPose] = useState<CharacterAnimState>('victory');
  const [caption, setCaption] = useState('Greetings from my valley!');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const activeFilter = PHOTO_FILTERS.find((f) => f.id === filterId) ?? PHOTO_FILTERS[0];
  const shareAllowed = canSharePhotoToFeed(ageGroup);

  const takeShot = () => {
    const dataUrl = onCaptureSnapshot(activeFilter.cssFilter, frameId, sticker);
    if (dataUrl) {
      setPreviewUrl(dataUrl);
      setMsg('Snapshot captured! Download PNG or share to the Community Feed.');
    }
    return dataUrl;
  };

  const handleDownload = () => {
    const url = previewUrl || takeShot();
    if (!url) return;
    const a = document.createElement('a');
    a.href = url;
    a.download = `emberthrone_photo_${Date.now()}.png`;
    a.click();
  };

  const handleShareToFeed = async () => {
    if (!isSignedIn) {
      setMsg('Sign in to post snapshots to the Community Photo Feed.');
      return;
    }
    if (!shareAllowed) {
      setMsg('Community Photo Feed uploads are disabled for Under-13 accounts.');
      return;
    }
    const url = previewUrl || takeShot();
    if (!url) return;
    const res = await apiFetch<{ ok: boolean; player?: ServerPlayerState; error?: string }>(
      '/api/photos/post',
      {
        method: 'POST',
        body: JSON.stringify({
          caption,
          filter: filterId,
          frame: frameId,
          pose,
          imageDataUrl: url,
        }),
      },
    );
    if (res.ok) {
      if (res.player) onPlayerUpdated(res.player);
      await onRefreshBootstrap();
      setMsg('Shared to Community Photo Feed! (+35 Pass XP)');
    } else {
      setMsg(res.error || 'Could not upload photo.');
    }
  };

  return (
    <div className="fixed inset-0 z-40 pointer-events-none flex flex-col justify-between p-4">
      {/* Live CSS Filter Preview Tint Frame */}
      <div
        className={`fixed inset-0 pointer-events-none ${
          frameId === 'gold'
            ? 'border-[10px] border-[#e2a944]/85'
            : frameId === 'parchment'
              ? 'border-[14px] border-[#d8c39b]/85'
              : ''
        }`}
      />

      {/* Top Strip */}
      <div className="pointer-events-auto flex items-center justify-between gap-3 px-4 py-2.5 rounded-2xl border border-[#d4a145]/50 bg-[#1c130e]/92 shadow-xl">
        <div className="flex items-center gap-2 text-sm font-display font-bold text-[#f7ebd4]">
          <Camera className="w-4 h-4 text-[#f0c265]" />
          <span>Royal Photo Mode</span>
          <span className="text-[11px] font-normal text-[#cbb99b] hidden sm:inline">
            · Drag to orbit &amp; zoom the 3D scene behind this bar
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="px-3 py-1.5 rounded-lg bg-[#33241b] hover:bg-[#493426] text-xs font-bold text-[#f4ebd9] flex items-center gap-1 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" /> Exit Photo Mode
        </button>
      </div>

      {/* Bottom Controls Dock */}
      <div className="pointer-events-auto mx-auto w-full max-w-4xl rounded-2xl border border-[#d4a145]/55 bg-[#1c130e]/95 p-4 shadow-2xl space-y-3">
        {msg && <div className="text-xs font-semibold text-[#ffe1a3]">{msg}</div>}

        <div className="grid sm:grid-cols-5 gap-3 text-xs">
          {/* Time of Day */}
          <label className="space-y-1 text-[#cbb99b]">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1 font-semibold text-[#f4ebd9]">
                <Sun className="w-3.5 h-3.5 text-[#f0c265]" /> Lighting Time
              </span>
              <span>{Math.round(timeOfDay * 24)}:00</span>
            </div>
            <input
              type="range"
              min={0}
              max={0.99}
              step={0.02}
              value={timeOfDay}
              onChange={(e) => onChangeTimeOfDay(Number(e.target.value))}
              className="w-full accent-[#e2a944]"
            />
          </label>

          {/* Pose */}
          <label className="space-y-1 text-[#cbb99b]">
            <span className="flex items-center gap-1 font-semibold text-[#f4ebd9]">
              <Smile className="w-3.5 h-3.5 text-[#f0c265]" /> Character Pose
            </span>
            <select
              value={pose}
              onChange={(e) => {
                const next = e.target.value as CharacterAnimState;
                setPose(next);
                onTriggerPose(next);
              }}
              className="w-full px-2.5 py-1.5 rounded-lg bg-[#120c08] border border-[#d4a145]/35 text-[#f4ebd9]"
            >
              {POSES.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </label>

          {/* Filter */}
          <label className="space-y-1 text-[#cbb99b]">
            <span className="flex items-center gap-1 font-semibold text-[#f4ebd9]">
              <Sparkles className="w-3.5 h-3.5 text-[#f0c265]" /> Filter
            </span>
            <select
              value={filterId}
              onChange={(e) => setFilterId(e.target.value as (typeof PHOTO_FILTERS)[number]['id'])}
              className="w-full px-2.5 py-1.5 rounded-lg bg-[#120c08] border border-[#d4a145]/35 text-[#f4ebd9]"
            >
              {PHOTO_FILTERS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </select>
          </label>

          {/* Frame */}
          <label className="space-y-1 text-[#cbb99b]">
            <span className="font-semibold text-[#f4ebd9]">Frame</span>
            <select
              value={frameId}
              onChange={(e) => setFrameId(e.target.value as (typeof PHOTO_FRAMES)[number]['id'])}
              className="w-full px-2.5 py-1.5 rounded-lg bg-[#120c08] border border-[#d4a145]/35 text-[#f4ebd9]"
            >
              {PHOTO_FRAMES.map((fr) => (
                <option key={fr.id} value={fr.id}>
                  {fr.label}
                </option>
              ))}
            </select>
          </label>

          {/* Sticker */}
          <label className="space-y-1 text-[#cbb99b]">
            <span className="font-semibold text-[#f4ebd9]">Stamp</span>
            <select
              value={sticker}
              onChange={(e) => setSticker(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg bg-[#120c08] border border-[#d4a145]/35 text-[#f4ebd9]"
            >
              {PHOTO_STICKERS.map((s) => (
                <option key={s || 'none'} value={s}>
                  {s || 'None'}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            maxLength={120}
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Photo caption..."
            className="flex-1 min-w-[180px] px-3 py-2 rounded-xl bg-[#120c08] border border-[#d4a145]/35 text-xs text-[#f4ebd9]"
          />
          <button
            type="button"
            onClick={takeShot}
            className="px-4 py-2 rounded-xl bg-[#e2a944] hover:bg-[#f0be5e] text-xs font-bold text-[#1c130d] flex items-center gap-1.5 cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5" /> Snap Preview
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="px-4 py-2 rounded-xl bg-[#33241b] hover:bg-[#493426] text-xs font-bold text-[#f4ebd9] flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Download PNG
          </button>

          {shareAllowed ? (
            <button
              type="button"
              onClick={handleShareToFeed}
              className="px-4 py-2 rounded-xl bg-[#2c5938] hover:bg-[#387047] text-xs font-bold text-[#d6fad0] flex items-center gap-1.5 cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" /> Share to Feed
            </button>
          ) : (
            <span className="px-3 py-2 rounded-xl bg-[#2b1e16] text-[11px] text-[#cbb99b] flex items-center gap-1">
              <ShieldAlert className="w-3.5 h-3.5 text-[#f0c265]" /> Feed upload off (Under-13)
            </span>
          )}
        </div>

        {previewUrl && (
          <div className="flex items-center gap-3 pt-1">
            <img src={previewUrl} alt="Captured snapshot" className="h-16 rounded-lg border border-[#d4a145]/50" />
            <span className="text-[11px] text-[#cbb99b]">Snapshot ready — click Download PNG or Share to Feed!</span>
          </div>
        )}
      </div>
    </div>
  );
};
