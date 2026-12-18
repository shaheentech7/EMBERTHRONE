import React, { useRef, useState } from 'react';
import { Camera, Check, Flame, Plus, Shield, Smile, Sun, Sword, Trash2, User, X, ZoomIn } from 'lucide-react';
import {
  CHARACTER_PALETTES,
  CharacterConfig,
  DEFAULT_CHARACTER,
} from '../game/platformConfig';
import type { CharacterExpression } from '../game/characterRig';
import { filterProfanity } from '../utils/profanity';
import { Preview3DCanvas, PreviewLightingPreset } from './Preview3DCanvas';

interface CharacterCreatorModalProps {
  characters: CharacterConfig[];
  activeCharacterId: string;
  onSaveCharacters: (chars: CharacterConfig[], activeId: string) => void;
  onClose: () => void;
}

const EXPRESSIONS: Array<{ id: CharacterExpression; label: string }> = [
  { id: 'neutral', label: 'Calm' },
  { id: 'happy', label: 'Happy' },
  { id: 'angry', label: 'Fierce' },
  { id: 'sad', label: 'Somber' },
  { id: 'surprised', label: 'Shocked' },
  { id: 'smug', label: 'Smug' },
];

const LIGHTING_LIST: Array<{ id: PreviewLightingPreset; label: string }> = [
  { id: 'studio', label: 'Studio' },
  { id: 'sunset', label: 'Sunset' },
  { id: 'night', label: 'Night' },
  { id: 'dungeon', label: 'Dungeon' },
];

export const CharacterCreatorModal: React.FC<CharacterCreatorModalProps> = ({
  characters,
  activeCharacterId,
  onSaveCharacters,
  onClose,
}) => {
  const [list, setList] = useState<CharacterConfig[]>(characters.length ? characters : [DEFAULT_CHARACTER]);
  const [selectedId, setSelectedId] = useState<string>(activeCharacterId || list[0].id);
  const [tab, setTab] = useState<'appearance' | 'gear' | 'emblem'>('appearance');
  const [lightingPreset, setLightingPreset] = useState<PreviewLightingPreset>('studio');
  const [expression, setExpression] = useState<CharacterExpression>('neutral');
  const [zoomClose, setZoomClose] = useState(false);
  const captureFnRef = useRef<(() => string) | null>(null);

  const current = list.find((c) => c.id === selectedId) ?? list[0];

  const updateCurrent = (patch: Partial<CharacterConfig>) => {
    setList((prev) => prev.map((c) => (c.id === current.id ? { ...c, ...patch } : c)));
  };

  const handleNewCharacter = () => {
    const id = `char_${Date.now()}`;
    const created: CharacterConfig = {
      ...DEFAULT_CHARACTER,
      id,
      name: `Champion ${list.length + 1}`,
      primaryColor: CHARACTER_PALETTES.outfitColors[list.length % CHARACTER_PALETTES.outfitColors.length],
    };
    setList((prev) => [...prev, created]);
    setSelectedId(id);
  };

  const handleDelete = (id: string) => {
    if (list.length <= 1) return;
    const next = list.filter((c) => c.id !== id);
    setList(next);
    if (selectedId === id) setSelectedId(next[0].id);
  };

  const handleSaveAndEquip = () => {
    const sanitized = list.map((c) => ({
      ...c,
      name: filterProfanity(c.name.trim()).slice(0, 32) || 'High Regent',
    }));
    onSaveCharacters(sanitized, current.id);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-label="3D Character Creator"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 pointer-events-auto"
    >
      <div className="w-full max-w-5xl max-h-[92vh] flex flex-col rounded-2xl border border-[#d4a145]/50 bg-[#211711] p-5 shadow-[0_24px_65px_rgba(0,0,0,0.85)]">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#f7ebd4] flex items-center gap-2">
              <User className="w-5 h-5 text-[#f0c265]" /> Ruler &amp; Character Forge
            </h2>
            <p className="text-xs text-[#cbb99b]">
              Your equipped character walks your valley plaza &amp; leads your Shared Realm
            </p>
          </div>
          <button
            type="button"
            aria-label="Close Character Creator"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-[#33241b] text-[#e6d5b8] hover:bg-[#4a3527] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 grid md:grid-cols-12 gap-4 min-h-0 overflow-y-auto pr-1">
          {/* Left: Interactive 3D Turntable + Lighting + Expression + Portrait Snap + Saved Slots */}
          <div className="md:col-span-5 flex flex-col gap-2.5">
            <div className="relative">
              <Preview3DCanvas
                mode="character"
                characterConfig={current}
                lightingPreset={lightingPreset}
                expression={expression}
                zoomClose={zoomClose}
                onCaptureReady={(fn) => {
                  captureFnRef.current = fn;
                }}
                className="w-full h-64"
              />
              <div className="absolute top-2 right-2 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setZoomClose((z) => !z)}
                  className={`px-2 py-1 rounded-lg text-[10px] font-bold border flex items-center gap-1 cursor-pointer ${
                    zoomClose
                      ? 'bg-[#e2a944] text-[#1c130d] border-[#ffe073]'
                      : 'bg-[#1a120d]/85 text-[#f4ebd9] border-[#d4a145]/40'
                  }`}
                >
                  <ZoomIn className="w-3 h-3" /> {zoomClose ? 'Full Body' : 'Face Zoom'}
                </button>
              </div>
              {current.portraitDataUrl && (
                <img
                  src={current.portraitDataUrl}
                  alt="Captured 3D Portrait"
                  className="absolute bottom-2 left-2 w-12 h-12 rounded-full object-cover border-2 border-[#f0c265] shadow-lg bg-[#1c130d]"
                />
              )}
            </div>

            {/* Lighting & Expression Controls */}
            <div className="p-2.5 rounded-xl bg-[#18110c] border border-[#d4a145]/25 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-[#cbb99b]">Lighting</span>
                <div className="flex flex-wrap gap-1">
                  {LIGHTING_LIST.map((lp) => (
                    <button
                      key={lp.id}
                      type="button"
                      onClick={() => setLightingPreset(lp.id)}
                      className={`px-2 py-0.5 rounded text-[10px] font-semibold cursor-pointer ${
                        lightingPreset === lp.id
                          ? 'bg-[#e2a944] text-[#1c130d]'
                          : 'bg-[#2a1f16] text-[#e6d5b8]'
                      }`}
                    >
                      {lp.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-[#cbb99b] flex items-center gap-1">
                  <Smile className="w-3 h-3 text-[#f0c265]" /> Face
                </span>
                <div className="flex flex-wrap justify-end gap-1">
                  {EXPRESSIONS.map((ex) => (
                    <button
                      key={ex.id}
                      type="button"
                      onClick={() => setExpression(ex.id)}
                      className={`px-2 py-0.5 rounded text-[10px] font-semibold cursor-pointer ${
                        expression === ex.id
                          ? 'bg-[#52a6eb] text-[#0c1824]'
                          : 'bg-[#2a1f16] text-[#e6d5b8]'
                      }`}
                    >
                      {ex.label}
                    </button>
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  const dataUrl = captureFnRef.current?.();
                  if (dataUrl) updateCurrent({ portraitDataUrl: dataUrl });
                }}
                className="w-full py-1.5 rounded-lg bg-[#2e2218] hover:bg-[#3d2d20] border border-[#d4a145]/45 text-xs font-bold text-[#ffe29e] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" /> Snap 3D Profile Portrait
              </button>
            </div>

            <div className="p-3 rounded-xl bg-[#18110c] border border-[#d4a145]/25 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#f0c265]">Saved Characters ({list.length})</span>
                <button
                  type="button"
                  onClick={handleNewCharacter}
                  className="px-2.5 py-1 rounded-lg bg-[#33241b] hover:bg-[#463125] text-xs font-semibold text-[#f4ebd9] flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> New
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {list.map((ch) => (
                  <div key={ch.id} className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setSelectedId(ch.id)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        ch.id === current.id
                          ? 'bg-[#e2a944] text-[#1c130d]'
                          : 'bg-[#2a1f16] text-[#e6d5b8]'
                      }`}
                    >
                      {ch.name}
                    </button>
                    {list.length > 1 && (
                      <button
                        type="button"
                        aria-label={`Delete ${ch.name}`}
                        onClick={() => handleDelete(ch.id)}
                        className="p-1 rounded bg-[#4d1e18] text-[#ffd8d1] cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Customization Tabs */}
          <div className="md:col-span-7 space-y-3">
            <div className="flex gap-1 p-1 rounded-xl bg-[#160f0b] border border-[#d4a145]/25">
              {(['appearance', 'gear', 'emblem'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTab(t)}
                  className={`flex-1 py-2 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                    tab === t ? 'bg-[#e2a944] text-[#1c130d]' : 'text-[#e6d5b8]'
                  }`}
                >
                  {t === 'emblem' ? 'Emblem Designer' : t}
                </button>
              ))}
            </div>

            {tab === 'appearance' && (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs text-[#cbb99b] mb-1">Character Name</label>
                  <input
                    type="text"
                    maxLength={32}
                    value={current.name}
                    onChange={(e) => updateCurrent({ name: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#140d09] border border-[#d4a145]/30 text-sm text-[#f4ebd9]"
                  />
                </div>

                <div>
                  <label className="block text-xs text-[#cbb99b] mb-1">Body Build</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['balanced', 'stalwart', 'lithe'] as const).map((b) => (
                      <button
                        key={b}
                        type="button"
                        onClick={() => updateCurrent({ bodyType: b })}
                        className={`py-2 rounded-lg text-xs font-semibold capitalize border cursor-pointer ${
                          current.bodyType === b
                            ? 'bg-[#e2a944] text-[#1c130d] border-[#e2a944]'
                            : 'bg-[#140d09] text-[#e6d5b8] border-[#d4a145]/25'
                        }`}
                      >
                        {b}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-[#cbb99b] mb-1">Skin Tone</label>
                    <div className="flex gap-2">
                      {CHARACTER_PALETTES.skinTones.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => updateCurrent({ skinTone: c })}
                          className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                            current.skinTone === c ? 'border-[#ffe073] scale-110' : 'border-white/20'
                          }`}
                          style={{ background: c }}
                        />
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-[#cbb99b] mb-1">Hair Color</label>
                    <div className="flex gap-2">
                      {CHARACTER_PALETTES.hairColors.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => updateCurrent({ hairColor: c })}
                          className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                            current.hairColor === c ? 'border-[#ffe073] scale-110' : 'border-white/20'
                          }`}
                          style={{ background: c }}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-[#cbb99b] mb-1">Hair Style</label>
                    <select
                      value={current.hairStyle}
                      onChange={(e) => updateCurrent({ hairStyle: e.target.value as CharacterConfig['hairStyle'] })}
                      className="w-full px-3 py-2 rounded-lg bg-[#140d09] border border-[#d4a145]/30 text-xs text-[#f4ebd9]"
                    >
                      <option value="short">Short Crown</option>
                      <option value="braided">Braided</option>
                      <option value="flowing">Flowing</option>
                      <option value="cropped">Cropped</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-[#cbb99b] mb-1">Beard Style</label>
                    <select
                      value={current.beardStyle}
                      onChange={(e) => updateCurrent({ beardStyle: e.target.value as CharacterConfig['beardStyle'] })}
                      className="w-full px-3 py-2 rounded-lg bg-[#140d09] border border-[#d4a145]/30 text-xs text-[#f4ebd9]"
                    >
                      <option value="none">Clean Shaven</option>
                      <option value="trim">Trimmed</option>
                      <option value="royal">Royal Pointed</option>
                      <option value="braided">Braided Beard</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {tab === 'gear' && (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs text-[#cbb99b] mb-1">Attire &amp; Outfit</label>
                  <div className="grid grid-cols-4 gap-2">
                    {(['crown', 'armour', 'robe', 'cloak'] as const).map((o) => (
                      <button
                        key={o}
                        type="button"
                        onClick={() => updateCurrent({ outfitType: o })}
                        className={`py-2 rounded-lg text-xs font-semibold capitalize border cursor-pointer ${
                          current.outfitType === o
                            ? 'bg-[#e2a944] text-[#1c130d] border-[#e2a944]'
                            : 'bg-[#140d09] text-[#e6d5b8] border-[#d4a145]/25'
                        }`}
                      >
                        {o}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-[#cbb99b] mb-1">Accessory</label>
                  <div className="grid grid-cols-5 gap-1.5">
                    {(['none', 'scepter', 'shield', 'torch', 'cape'] as const).map((acc) => (
                      <button
                        key={acc}
                        type="button"
                        onClick={() => updateCurrent({ accessory: acc })}
                        className={`py-2 rounded-lg text-xs font-semibold capitalize border cursor-pointer ${
                          current.accessory === acc
                            ? 'bg-[#e2a944] text-[#1c130d] border-[#e2a944]'
                            : 'bg-[#140d09] text-[#e6d5b8] border-[#d4a145]/25'
                        }`}
                      >
                        {acc}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-[#cbb99b] mb-1">Primary Color</label>
                    <div className="flex flex-wrap gap-2">
                      {CHARACTER_PALETTES.outfitColors.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => updateCurrent({ primaryColor: c })}
                          className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                            current.primaryColor === c ? 'border-[#ffe073] scale-110' : 'border-white/20'
                          }`}
                          style={{ background: c }}
                        />
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-[#cbb99b] mb-1">Trim &amp; Accent</label>
                    <div className="flex flex-wrap gap-2">
                      {CHARACTER_PALETTES.accentColors.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => updateCurrent({ accentColor: c })}
                          className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                            current.accentColor === c ? 'border-[#ffe073] scale-110' : 'border-white/20'
                          }`}
                          style={{ background: c }}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-[#cbb99b] mb-1">Voice Style</label>
                  <div className="grid grid-cols-4 gap-2">
                    {(['Commanding', 'Arcane', 'Warm', 'Stoic'] as const).map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => updateCurrent({ voiceStyle: v })}
                        className={`py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
                          current.voiceStyle === v
                            ? 'bg-[#e2a944] text-[#1c130d] border-[#e2a944]'
                            : 'bg-[#140d09] text-[#e6d5b8] border-[#d4a145]/25'
                        }`}
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {tab === 'emblem' && (
              <div className="space-y-3">
                <div className="flex items-center gap-4 p-3 rounded-xl bg-[#18110c] border border-[#d4a145]/30">
                  <div
                    className="w-16 h-16 rounded-2xl border-2 flex items-center justify-center"
                    style={{
                      background: current.emblem.bgColor,
                      borderColor: current.emblem.fgColor,
                      color: current.emblem.fgColor,
                    }}
                  >
                    {current.emblem.icon === 'flame' && <Flame className="w-8 h-8" />}
                    {current.emblem.icon === 'sword' && <Sword className="w-8 h-8" />}
                    {current.emblem.icon === 'sun' && <Sun className="w-8 h-8" />}
                    {(current.emblem.icon === 'crown' || current.emblem.icon === 'wolf') && (
                      <Shield className="w-8 h-8" />
                    )}
                  </div>
                  <div className="text-xs text-[#cbb99b]">
                    <div className="font-bold text-[#f4ebd9]">Royal House Crest</div>
                    <div>Displayed on your profile, banners, and Shared Realm flags.</div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-[#cbb99b] mb-1">Emblem Symbol</label>
                  <div className="grid grid-cols-5 gap-1.5">
                    {(['flame', 'crown', 'sword', 'sun', 'wolf'] as const).map((ic) => (
                      <button
                        key={ic}
                        type="button"
                        onClick={() => updateCurrent({ emblem: { ...current.emblem, icon: ic } })}
                        className={`py-2 rounded-lg text-xs font-semibold capitalize border cursor-pointer ${
                          current.emblem.icon === ic
                            ? 'bg-[#e2a944] text-[#1c130d] border-[#e2a944]'
                            : 'bg-[#140d09] text-[#e6d5b8] border-[#d4a145]/25'
                        }`}
                      >
                        {ic}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-4 mt-3 border-t border-[#d4a145]/25">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-[#33241b] text-xs font-semibold text-[#e6d5b8] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSaveAndEquip}
            className="px-5 py-2.5 rounded-xl bg-[#e2a944] hover:bg-[#f0be5e] text-xs font-bold text-[#1c130d] flex items-center gap-1.5 cursor-pointer"
          >
            <Check className="w-4 h-4" /> Equip &amp; Save Ruler
          </button>
        </div>
      </div>
    </div>
  );
};
