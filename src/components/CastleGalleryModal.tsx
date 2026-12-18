import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  Award,
  Castle,
  Copy,
  Flag,
  Footprints,
  Heart,
  Sparkles,
  Trophy,
  Upload,
  Vote,
  X,
} from 'lucide-react';
import {
  CASTLE_TEMPLATES,
  computeCastleStats,
  getCastlePieceDef,
  serializeCastleBlueprint,
} from '../game/castleCatalog';
import { SAFE_BLUEPRINT_TITLES } from '../game/desktopClarityConfig';
import { createMaterialPalette } from '../game/materials';
import { buildModularBuildingLOD, ModelStyle } from '../game/modularModels';
import { detectSoftwareWebGL } from '../game/renderer';
import type { CompactCastlePiece, GameState } from '../game/rules';
import {
  apiFetch,
  CastleContestState,
  CastleGalleryItem,
  ServerPlayerState,
} from '../services/api';

interface CastleGalleryModalProps {
  isSignedIn: boolean;
  myUid: string;
  ageGroup?: 'under13' | '13_17' | '18_plus';
  currentDesign?: GameState['castleDesign'];
  onCopyToBuilder: (design: NonNullable<GameState['castleDesign']>) => void;
  onPlayerUpdated?: (player: ServerPlayerState) => void;
  onOpenAuth: () => void;
  onClose: () => void;
}

const CELL_STEP = 2.0;

function buildOfflineShowcase(): CastleGalleryItem[] {
  const now = Date.now();
  return CASTLE_TEMPLATES.slice(0, 4).map((tmpl, idx) => {
    const pieces = serializeCastleBlueprint(tmpl.pieces, 500);
    const st = computeCastleStats(pieces);
    return {
      id: `offline_${tmpl.id}`,
      title: tmpl.name,
      themeTag: tmpl.theme,
      authorUid: 'system_architect',
      authorName: ['Grand Mason', 'Solstice Architect', 'Obsidian Guild', 'Elven Warden'][idx % 4],
      defenseScore: st.defenseScore,
      beautyScore: st.beautyScore,
      pieceCount: pieces.length,
      pieces,
      likes: [],
      contestWeekKey: 'offline',
      contestVotes: [],
      createdAt: now - (idx + 1) * 3600_000,
    };
  });
}

export const CastleGalleryModal: React.FC<CastleGalleryModalProps> = ({
  isSignedIn,
  myUid,
  ageGroup,
  currentDesign,
  onCopyToBuilder,
  onPlayerUpdated,
  onOpenAuth,
  onClose,
}) => {
  const [tab, setTab] = useState<'gallery' | 'contest'>('gallery');
  const [gallery, setGallery] = useState<CastleGalleryItem[]>(() => buildOfflineShowcase());
  const [contest, setContest] = useState<CastleContestState | null>(null);
  const [selectedId, setSelectedId] = useState<string>('');
  const [walkThrough, setWalkThrough] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const isUnder13 = ageGroup === 'under13';
  const [publishTitle, setPublishTitle] = useState<string>(
    isUnder13 ? SAFE_BLUEPRINT_TITLES[0] : currentDesign?.name || 'Citadel of Embervale',
  );
  const [publishThemeTag, setPublishThemeTag] = useState('Stone');
  const [enterContestCheck, setEnterContestCheck] = useState(true);
  const [publishing, setPublishing] = useState(false);

  const loadGallery = useCallback(async () => {
    try {
      const res = await fetch('/api/castle-gallery');
      if (!res.ok) return;
      const json = (await res.json()) as {
        ok?: boolean;
        gallery?: CastleGalleryItem[];
        contest?: CastleContestState;
      };
      if (json.ok && Array.isArray(json.gallery) && json.gallery.length > 0) {
        setGallery(json.gallery);
        setSelectedId((prev) => prev || json.gallery![0].id);
      }
      if (json.contest) {
        setContest(json.contest);
      }
    } catch {
      // keep offline showcase
    }
  }, []);

  useEffect(() => {
    void loadGallery();
  }, [loadGallery]);

  const displayedList = useMemo(() => {
    if (tab === 'contest' && contest) {
      const entries = gallery.filter((g) => g.contestWeekKey === contest.weekKey);
      return [...entries].sort(
        (a, b) => (b.contestVotes?.length ?? 0) - (a.contestVotes?.length ?? 0) || b.beautyScore - a.beautyScore,
      );
    }
    return gallery;
  }, [contest, gallery, tab]);

  const selectedCastle = useMemo(() => {
    return (
      displayedList.find((c) => c.id === selectedId) ??
      gallery.find((c) => c.id === selectedId) ??
      displayedList[0] ??
      gallery[0] ??
      null
    );
  }, [displayedList, gallery, selectedId]);

  // Three.js Read-Only 3D Preview & Walk-Through Viewport
  const mountRef = useRef<HTMLDivElement | null>(null);
  const rootRef = useRef<THREE.Group | null>(null);
  const matsRef = useRef<ReturnType<typeof createMaterialPalette> | null>(null);
  const walkRef = useRef(walkThrough);
  walkRef.current = walkThrough;

  const camOrbitRef = useRef({ yaw: 0.72, pitch: 0.56, dist: 24 });
  const walkCamRef = useRef({ x: 0, y: 1.85, z: 9, yaw: 0, pitch: 0 });
  const dragRef = useRef<{ x: number; y: number } | null>(null);
  const keysRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      keysRef.current.add(e.key.toLowerCase());
    };
    const up = (e: KeyboardEvent) => keysRef.current.delete(e.key.toLowerCase());
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const isSoftware = detectSoftwareWebGL();
    const w = Math.max(280, el.clientWidth || 500);
    const h = Math.max(220, el.clientHeight || 320);

    const renderer = new THREE.WebGLRenderer({ antialias: !isSoftware, powerPreference: 'default' });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.setPixelRatio(isSoftware ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x8bc1e8);
    scene.fog = new THREE.FogExp2(0x8bc1e8, 0.01);

    const camera = new THREE.PerspectiveCamera(46, w / h, 0.25, 160);
    const hemi = new THREE.HemisphereLight(0xfff1d6, 0x3b4d2b, 1.2);
    const dir = new THREE.DirectionalLight(0xfff3db, 2.0);
    dir.position.set(18, 28, 16);
    scene.add(hemi, dir);

    const plateau = new THREE.Mesh(
      new THREE.BoxGeometry(34, 1.2, 34),
      new THREE.MeshStandardMaterial({ color: 0x5c8c42, roughness: 0.92, flatShading: true }),
    );
    plateau.position.y = -0.62;
    scene.add(plateau);

    const root = new THREE.Group();
    scene.add(root);
    rootRef.current = root;
    matsRef.current = createMaterialPalette();

    const onResize = () => {
      if (!el) return;
      const rw = Math.max(280, el.clientWidth || 500);
      const rh = Math.max(220, el.clientHeight || 320);
      camera.aspect = rw / rh;
      camera.updateProjectionMatrix();
      renderer.setSize(rw, rh);
    };
    window.addEventListener('resize', onResize);

    let rafId = 0;
    let timerId = 0;
    let disposed = false;
    let lastMs = performance.now();

    const loop = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.1, (now - lastMs) / 1000);
      lastMs = now;

      if (walkRef.current) {
        const wc = walkCamRef.current;
        const spd = 8.0 * dt;
        const fwdX = -Math.sin(wc.yaw);
        const fwdZ = -Math.cos(wc.yaw);
        const rightX = Math.cos(wc.yaw);
        const rightZ = -Math.sin(wc.yaw);
        const ks = keysRef.current;
        if (ks.has('w') || ks.has('arrowup')) {
          wc.x += fwdX * spd;
          wc.z += fwdZ * spd;
        }
        if (ks.has('s') || ks.has('arrowdown')) {
          wc.x -= fwdX * spd;
          wc.z -= fwdZ * spd;
        }
        if (ks.has('a') || ks.has('arrowleft')) {
          wc.x -= rightX * spd;
          wc.z -= rightZ * spd;
        }
        if (ks.has('d') || ks.has('arrowright')) {
          wc.x += rightX * spd;
          wc.z += rightZ * spd;
        }
        wc.x = THREE.MathUtils.clamp(wc.x, -15, 15);
        wc.z = THREE.MathUtils.clamp(wc.z, -15, 15);
        camera.position.set(wc.x, wc.y, wc.z);
        camera.lookAt(
          wc.x - Math.sin(wc.yaw) * Math.cos(wc.pitch) * 6,
          wc.y + Math.sin(wc.pitch) * 6,
          wc.z - Math.cos(wc.yaw) * Math.cos(wc.pitch) * 6,
        );
      } else {
        const orb = camOrbitRef.current;
        camera.position.set(
          Math.sin(orb.yaw) * Math.cos(orb.pitch) * orb.dist,
          Math.max(2.5, Math.sin(orb.pitch) * orb.dist),
          Math.cos(orb.yaw) * Math.cos(orb.pitch) * orb.dist,
        );
        camera.lookAt(0, 1.5, 0);
      }

      renderer.render(scene, camera);
      if (isSoftware) timerId = window.setTimeout(loop, 80);
      else rafId = requestAnimationFrame(loop);
    };
    loop();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
      if (renderer.domElement.parentNode === el) el.removeChild(renderer.domElement);
      rootRef.current = null;
      matsRef.current = null;
    };
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    const mats = matsRef.current;
    if (!root || !mats || !selectedCastle) return;
    while (root.children.length > 0) root.remove(root.children.pop()!);
    for (const item of selectedCastle.pieces) {
      const def = getCastlePieceDef(item.p);
      if (!def) continue;
      const colorHex = item.c || def.colorHex;
      const parsedColor = Number.parseInt(colorHex.replace('#', ''), 16);
      const res = buildModularBuildingLOD(
        {
          style: (item.m as ModelStyle) || def.defaultStyle,
          silhouette: 'hall',
          ...(Number.isFinite(parsedColor) ? { accentColor: parsedColor } : {}),
          parts: def.parts,
        },
        CELL_STEP * 0.5,
        2,
        mats,
        'medium',
      );
      res.modelGroup.position.set(item.x * CELL_STEP, item.y * 1.45, item.z * CELL_STEP);
      res.modelGroup.rotation.y = item.r * (Math.PI / 2);
      root.add(res.modelGroup);
    }
  }, [selectedCastle]);

  const handlePublishCurrent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSignedIn) {
      onOpenAuth();
      return;
    }
    const piecesToShare: CompactCastlePiece[] = currentDesign?.pieces?.length
      ? serializeCastleBlueprint(currentDesign.pieces, 500)
      : serializeCastleBlueprint(CASTLE_TEMPLATES[0].pieces, 500);
    setPublishing(true);
    const res = await apiFetch<{ ok: boolean; castle?: CastleGalleryItem; player?: ServerPlayerState; error?: string }>(
      '/api/castle-gallery/publish',
      {
        method: 'POST',
        body: JSON.stringify({
          title: publishTitle,
          themeTag: publishThemeTag,
          pieces: piecesToShare,
          enterContest: enterContestCheck,
        }),
      },
    );
    setPublishing(false);
    if (!res.ok) {
      setNotice(res.error || 'Could not publish castle.');
      return;
    }
    if (res.player && onPlayerUpdated) onPlayerUpdated(res.player);
    setNotice(enterContestCheck ? 'Castle published & entered into Weekly Contest!' : 'Castle published to Gallery!');
    await loadGallery();
    if (res.castle) setSelectedId(res.castle.id);
  };

  const handleLike = async (castleId: string) => {
    if (!isSignedIn) {
      setNotice('Sign in to like shared castles.');
      return;
    }
    const res = await apiFetch<{ ok: boolean; likes?: string[]; error?: string }>('/api/castle-gallery/like', {
      method: 'POST',
      body: JSON.stringify({ castleId }),
    });
    if (res.ok && res.likes) {
      setGallery((prev) => prev.map((c) => (c.id === castleId ? { ...c, likes: res.likes! } : c)));
    } else if (res.error) {
      setNotice(res.error);
    }
  };

  const handleVote = async (castleId: string) => {
    if (!isSignedIn) {
      setNotice('Sign in to vote in the Weekly Castle Contest.');
      return;
    }
    const res = await apiFetch<{ ok: boolean; contestVotes?: string[]; player?: ServerPlayerState; error?: string }>(
      '/api/contest/vote',
      { method: 'POST', body: JSON.stringify({ castleId }) },
    );
    if (!res.ok) {
      setNotice(res.error || 'Vote failed.');
      return;
    }
    if (res.player && onPlayerUpdated) onPlayerUpdated(res.player);
    setGallery((prev) => prev.map((c) => (c.id === castleId ? { ...c, contestVotes: res.contestVotes || [] } : c)));
    setNotice('Contest vote recorded (+20 Season Pass XP)!');
  };

  const handleReport = async (castleId: string) => {
    if (!isSignedIn) {
      setNotice('Sign in to submit a moderation report.');
      return;
    }
    const res = await apiFetch('/api/castle-gallery/report', {
      method: 'POST',
      body: JSON.stringify({ castleId, reason: 'Inappropriate castle design or title' }),
    });
    if (res.ok) setNotice('Report sent to moderators for review.');
  };

  return (
    <div
      role="dialog"
      aria-label="Castle Gallery and Weekly Contest"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-5 pointer-events-auto"
    >
      <div className="w-full max-w-6xl max-h-[92vh] flex flex-col rounded-2xl border border-[#d4a145]/55 bg-[#211711] p-4 sm:p-5 shadow-[0_24px_72px_rgba(0,0,0,0.88)] overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#d4a145]/25">
          <div>
            <h2 className="font-display text-xl font-bold text-[#f7ebd4] flex items-center gap-2">
              <Castle className="w-5 h-5 text-[#f0c265]" /> Royal Castle Gallery &amp; Weekly Contest
            </h2>
            <p className="text-xs text-[#cbb99b]">
              Walk inside player fortresses in 3D, copy blueprints to your Builder, or vote on this week&apos;s theme.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex p-1 rounded-xl bg-[#160f0b] border border-[#d4a145]/25">
              <button
                type="button"
                onClick={() => setTab('gallery')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                  tab === 'gallery' ? 'bg-[#e2a944] text-[#1c130d]' : 'text-[#e6d5b8]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" /> Castle Gallery ({gallery.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('contest')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                  tab === 'contest' ? 'bg-[#e2a944] text-[#1c130d]' : 'text-[#e6d5b8]'
                }`}
              >
                <Trophy className="w-3.5 h-3.5" /> Weekly Contest
              </button>
            </div>
            <button
              type="button"
              aria-label="Close Castle Gallery"
              onClick={onClose}
              className="p-2 rounded-lg bg-[#33241b] text-[#e6d5b8] hover:bg-[#493427] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Contest Banner */}
        {contest && (
          <div className="mt-3 px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-[#3a2614] via-[#2b1d12] to-[#231811] border border-[#e2a944]/40 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div>
              <div className="font-bold text-[#ffe294] flex items-center gap-1.5">
                <Award className="w-4 h-4 text-[#f0c265]" />
                Weekly Theme ({contest.weekKey}): {contest.theme}
              </div>
              <div className="text-[#d6c5a9]">{contest.themeDescription}</div>
            </div>
            {contest.pastWinners.length > 0 && (
              <div className="text-[11px] text-[#9cf29b]">
                Last Winner: <b>{contest.pastWinners[0].castleTitle}</b> by {contest.pastWinners[0].authorName}
              </div>
            )}
          </div>
        )}

        {notice && (
          <div className="mt-2 px-3 py-1.5 rounded-lg bg-[#18291b] border border-[#61b346]/45 text-xs text-[#baf7c3]">
            {notice}
          </div>
        )}

        {/* Main 2-column content */}
        <div className="flex-1 grid lg:grid-cols-12 gap-3 mt-3 min-h-0 overflow-hidden">
          {/* Left list + Publish card */}
          <div className="lg:col-span-5 flex flex-col gap-2.5 min-h-0 overflow-hidden">
            {/* Publish My Castle */}
            <form
              onSubmit={handlePublishCurrent}
              className="p-3 rounded-xl bg-[#18110c] border border-[#d4a145]/30 space-y-2 shrink-0"
            >
              <div className="flex items-center justify-between text-xs font-bold text-[#f0c265]">
                <span className="flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5" /> Share Your Current Castle
                </span>
                <span className="text-[10px] text-[#cbb99b]">
                  {currentDesign?.pieces?.length ?? CASTLE_TEMPLATES[0].pieces.length} pieces
                </span>
              </div>
              {!isSignedIn ? (
                <div className="flex items-center justify-between gap-2 text-[11px] text-[#cbb99b]">
                  <span>Sign in to publish, like, or vote (preview &amp; copy work offline).</span>
                  <button
                    type="button"
                    onClick={onOpenAuth}
                    className="px-3 py-1 rounded-lg bg-[#e2a944] text-[#1c130d] font-bold cursor-pointer shrink-0"
                  >
                    Sign In
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex gap-2">
                    {isUnder13 ? (
                      <select
                        value={publishTitle}
                        onChange={(e) => setPublishTitle(e.target.value)}
                        className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#241a13] border border-[#d4a145]/30 text-xs text-[#f7ebd4]"
                      >
                        {SAFE_BLUEPRINT_TITLES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        maxLength={48}
                        value={publishTitle}
                        onChange={(e) => setPublishTitle(e.target.value)}
                        placeholder="Castle title..."
                        className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#241a13] border border-[#d4a145]/30 text-xs text-[#f7ebd4]"
                      />
                    )}
                    <input
                      type="text"
                      maxLength={20}
                      value={publishThemeTag}
                      onChange={(e) => setPublishThemeTag(e.target.value)}
                      placeholder="Style tag"
                      className="w-24 px-2 py-1.5 rounded-lg bg-[#241a13] border border-[#d4a145]/30 text-xs text-[#f7ebd4]"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <label className="flex items-center gap-1.5 text-[11px] text-[#e6d5b8] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={enterContestCheck}
                        onChange={(e) => setEnterContestCheck(e.target.checked)}
                        className="accent-[#e2a944]"
                      />
                      Enter Weekly Contest
                    </label>
                    <button
                      type="submit"
                      disabled={publishing}
                      className="px-3.5 py-1.5 rounded-lg bg-[#e2a944] hover:bg-[#f0be5e] text-xs font-bold text-[#1c130d] cursor-pointer"
                    >
                      {publishing ? 'Publishing...' : 'Publish Castle'}
                    </button>
                  </div>
                </>
              )}
            </form>

            {/* Gallery Cards List */}
            <div className="flex-1 overflow-y-auto wood-scroll space-y-2 pr-1">
              {displayedList.length === 0 ? (
                <div className="p-4 rounded-xl bg-[#18110c] text-xs text-[#cbb99b] text-center">
                  No entries in this week&apos;s contest yet — publish yours to take the lead!
                </div>
              ) : (
                displayedList.map((item) => {
                  const active = selectedCastle?.id === item.id;
                  return (
                    <div
                      key={item.id}
                      onClick={() => setSelectedId(item.id)}
                      className={`p-3 rounded-xl border transition-all cursor-pointer ${
                        active
                          ? 'bg-[#352418] border-[#f0c265]'
                          : 'bg-[#18110c] border-[#d4a145]/25 hover:bg-[#241911]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="font-bold text-sm text-[#f7ebd4] truncate">{item.title}</div>
                        <span className="px-2 py-0.5 rounded bg-[#2a1f16] text-[10px] font-semibold text-[#f0c265]">
                          {item.themeTag}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#cbb99b] mt-0.5 flex flex-wrap items-center gap-2.5">
                        <span>by {item.authorName}</span>
                        <span>Def {item.defenseScore}</span>
                        <span>Beauty +{item.beautyScore}</span>
                        <span>{item.pieceCount} pcs</span>
                      </div>
                      <div className="flex items-center gap-2 mt-2">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleLike(item.id);
                          }}
                          className={`px-2 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 cursor-pointer ${
                            item.likes.includes(myUid)
                              ? 'bg-[#5c2626] text-[#ffd4d4]'
                              : 'bg-[#2a1f16] text-[#e6d5b8]'
                          }`}
                        >
                          <Heart className="w-3 h-3" /> {item.likes.length}
                        </button>
                        {contest && item.contestWeekKey === contest.weekKey && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleVote(item.id);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-[#25442b] hover:bg-[#2e5735] text-[11px] font-bold text-[#c6facd] flex items-center gap-1 cursor-pointer"
                          >
                            <Vote className="w-3 h-3" /> Vote ({item.contestVotes?.length ?? 0})
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onCopyToBuilder({
                              name: `${item.title} Copy`,
                              pieces: serializeCastleBlueprint(item.pieces, 500),
                              updatedAtMs: Date.now(),
                            });
                          }}
                          className="ml-auto px-2.5 py-1 rounded-lg bg-[#e2a944] hover:bg-[#f0be5e] text-[11px] font-bold text-[#1c130d] flex items-center gap-1 cursor-pointer"
                        >
                          <Copy className="w-3 h-3" /> Copy Pieces
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right 3D Walk-Through Inspector */}
          <div className="lg:col-span-7 flex flex-col gap-2 min-h-[280px]">
            <div className="relative flex-1 rounded-xl overflow-hidden border border-[#d4a145]/40 bg-[#120d0a]">
              <div
                ref={mountRef}
                className="w-full h-full cursor-grab active:cursor-grabbing"
                onPointerDown={(e) => {
                  dragRef.current = { x: e.clientX, y: e.clientY };
                }}
                onPointerMove={(e) => {
                  if (!dragRef.current) return;
                  const dx = e.clientX - dragRef.current.x;
                  const dy = e.clientY - dragRef.current.y;
                  dragRef.current = { x: e.clientX, y: e.clientY };
                  if (walkThrough) {
                    walkCamRef.current.yaw -= dx * 0.005;
                    walkCamRef.current.pitch = THREE.MathUtils.clamp(walkCamRef.current.pitch - dy * 0.004, -0.55, 0.55);
                  } else {
                    camOrbitRef.current.yaw -= dx * 0.008;
                    camOrbitRef.current.pitch = THREE.MathUtils.clamp(camOrbitRef.current.pitch + dy * 0.006, 0.22, 1.35);
                  }
                }}
                onPointerUp={() => {
                  dragRef.current = null;
                }}
                onPointerLeave={() => {
                  dragRef.current = null;
                }}
                onWheel={(e) => {
                  camOrbitRef.current.dist = THREE.MathUtils.clamp(camOrbitRef.current.dist + e.deltaY * 0.02, 10, 44);
                }}
              />

              <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setWalkThrough((w) => !w)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-lg cursor-pointer ${
                    walkThrough ? 'bg-[#52a6eb] text-[#0c1824]' : 'bg-[#211711]/90 text-[#f7ebd4] border border-[#d4a145]/40'
                  }`}
                >
                  <Footprints className="w-3.5 h-3.5" /> {walkThrough ? 'Exit Walk (WASD)' : 'Walk Inside 3D'}
                </button>
              </div>

              {selectedCastle && (
                <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void handleReport(selectedCastle.id)}
                    className="px-2.5 py-1.5 rounded-xl bg-[#3d1c17]/90 hover:bg-[#59261e] border border-[#e05a47]/40 text-[11px] font-semibold text-[#ffd8d1] flex items-center gap-1 cursor-pointer"
                  >
                    <Flag className="w-3 h-3" /> Report
                  </button>
                </div>
              )}

              {selectedCastle && (
                <div className="absolute bottom-2.5 left-2.5 right-2.5 px-3 py-2 rounded-xl bg-[#1a120d]/90 border border-[#d4a145]/35 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="font-bold text-[#ffe5a3]">{selectedCastle.title}</div>
                    <div className="text-[11px] text-[#cbb99b]">
                      Built by {selectedCastle.authorName} · {selectedCastle.pieceCount} pieces · Drag to orbit
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onCopyToBuilder({
                        name: `${selectedCastle.title} Copy`,
                        pieces: serializeCastleBlueprint(selectedCastle.pieces, 500),
                        updatedAtMs: Date.now(),
                      })
                    }
                    className="px-3.5 py-1.5 rounded-xl bg-[#e2a944] hover:bg-[#f0be5e] text-xs font-bold text-[#1c130d] flex items-center gap-1.5 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" /> Load into My Builder
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
