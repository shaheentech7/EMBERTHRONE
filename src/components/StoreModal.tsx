import React, { useMemo, useState } from 'react';
import {
  Check,
  Clock,
  Coins,
  Eye,
  Flame,
  Gem,
  Gift,
  Heart,
  Layers,
  Package,
  Search,
  ShoppingBag,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import type { CharacterAnimState, CharacterVisualLoadout } from '../game/characterRig';
import { CharacterConfig, DEFAULT_CHARACTER } from '../game/platformConfig';
import {
  computeBundleOffer,
  getDailyFeaturedIds,
  getSetProgress,
  getWeeklyFeaturedIds,
  inferEquipSlot,
  ItemRarity,
  RARITY_COLORS,
  RARITY_ORDER,
  STORE_CATALOG,
  THEMED_SETS,
} from '../game/storeCatalog';
import { apiFetch, ServerBootstrapData, ServerPlayerState, ServerStoreItem } from '../services/api';
import { CurrencyIcon } from './Icons';
import { Preview3DCanvas } from './Preview3DCanvas';
import { Thumbnail3D } from './Thumbnail3D';

interface StoreModalProps {
  isSignedIn: boolean;
  serverPlayer: ServerPlayerState | null;
  bootstrap: ServerBootstrapData | null;
  activeCharacter?: CharacterConfig;
  friends?: Array<{ friendUid: string; friendName: string }>;
  onPlayerUpdated: (player: ServerPlayerState) => void;
  onEquippedUpdated: (equipped: ServerPlayerState['equipped'], extraBuilderUntil: number) => void;
  onClose: () => void;
}

const CATEGORIES: Array<{ id: string; label: string }> = [
  { id: 'featured', label: 'Featured' },
  { id: 'all', label: 'All' },
  { id: 'characters', label: 'Clothing & Gear' },
  { id: 'weapons', label: 'Weapons' },
  { id: 'buildings', label: 'Buildings' },
  { id: 'walls', label: 'Walls' },
  { id: 'banners', label: 'Banners' },
  { id: 'heroes', label: 'Heroes' },
  { id: 'companions', label: 'Pets & Mounts' },
  { id: 'emotes', label: 'Emotes' },
  { id: 'profile', label: 'Profile' },
  { id: 'effects', label: 'VFX' },
  { id: 'bundles', label: 'Bundles' },
  { id: 'collections', label: 'Collections (10 Sets)' },
  { id: 'event_shop', label: 'Event Shop' },
  { id: 'boosts', label: 'Boosts' },
  { id: 'inventory', label: 'Inventory' },
  { id: 'wishlist', label: 'Wishlist' },
];

function formatShortHoursCountdown(hours: number): string {
  const d = Math.floor(hours / 24);
  const h = hours % 24;
  return d > 0 ? `${d}d ${h}h` : `${h}h`;
}

function currencyBadge(currency: 'crowns' | 'gems' | 'shards') {
  if (currency === 'gems') return <CurrencyIcon currency="ember_gems" className="w-4 h-4" />;
  if (currency === 'shards') return <CurrencyIcon currency="eclipse_shards" className="w-4 h-4" />;
  return <CurrencyIcon currency="gold_crowns" className="w-4 h-4" />;
}

export const StoreModal: React.FC<StoreModalProps> = ({
  isSignedIn,
  serverPlayer,
  bootstrap,
  activeCharacter = DEFAULT_CHARACTER,
  friends = [],
  onPlayerUpdated,
  onEquippedUpdated,
  onClose,
}) => {
  const [category, setCategory] = useState('featured');
  const [search, setSearch] = useState('');
  const [rarityFilter, setRarityFilter] = useState<ItemRarity | 'ALL'>('ALL');
  const [setFilter, setSetFilter] = useState<string>('ALL');
  const [ownershipFilter, setOwnershipFilter] = useState<'all' | 'unowned' | 'owned'>('all');
  const [sortBy, setSortBy] = useState<'default' | 'price_asc' | 'price_desc' | 'rarity_desc'>('default');

  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [previewOverride, setPreviewOverride] = useState<Partial<CharacterVisualLoadout>>({});
  const [previewEmote, setPreviewEmote] = useState<CharacterAnimState>('idle');

  const [giftItem, setGiftItem] = useState<ServerStoreItem | null>(null);
  const [giftRecipient, setGiftRecipient] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const serverNowMs = bootstrap?.serverNowMs ?? Date.now();
  const baseCatalog = useMemo<ServerStoreItem[]>(() => {
    const srv = bootstrap?.storeItems;
    if (srv && srv.length > 0) return srv.filter((i) => i.active);
    return STORE_CATALOG.filter((i) => i.active) as ServerStoreItem[];
  }, [bootstrap?.storeItems]);

  const dailyIds = useMemo(
    () => bootstrap?.dailyFeaturedIds ?? getDailyFeaturedIds(serverNowMs, baseCatalog),
    [bootstrap?.dailyFeaturedIds, serverNowMs, baseCatalog],
  );
  const weeklyIds = useMemo(
    () => bootstrap?.weeklyFeaturedIds ?? getWeeklyFeaturedIds(serverNowMs, baseCatalog),
    [bootstrap?.weeklyFeaturedIds, serverNowMs, baseCatalog],
  );

  const owned = serverPlayer?.ownedItems ?? [];
  const wishlist = serverPlayer?.wishlist ?? [];
  const equipped = serverPlayer?.equipped ?? { buildingSkin: null, banner: null, effect: null };

  const slotToLoadoutKey = (slot: string | null): keyof CharacterVisualLoadout | null => {
    if (!slot) return null;
    if (slot === 'outfit') return 'outfitId';
    if (slot === 'headgear') return 'headgearId';
    if (slot === 'cape') return 'capeId';
    if (slot === 'gloves') return 'glovesId';
    if (slot === 'boots') return 'bootsId';
    if (slot === 'belt') return 'beltId';
    if (slot === 'shoulders') return 'shouldersId';
    if (slot === 'mask') return 'maskId';
    if (slot === 'eyes') return 'eyesId';
    if (slot === 'tattoo' || slot === 'facepaint') return 'tattooId';
    if (slot === 'weapon') return 'weaponId';
    if (slot === 'shield') return 'shieldId';
    if (slot === 'mount') return 'mountId';
    if (slot === 'effect') return 'vfxId';
    return null;
  };

  const liveLoadout: CharacterVisualLoadout = useMemo(
    () => ({
      outfitId: equipped.outfit ?? null,
      headgearId: equipped.headgear ?? null,
      capeId: equipped.cape ?? null,
      glovesId: equipped.gloves ?? null,
      bootsId: equipped.boots ?? null,
      beltId: equipped.belt ?? null,
      shouldersId: equipped.shoulders ?? null,
      maskId: equipped.mask ?? null,
      eyesId: equipped.eyes ?? null,
      tattooId: equipped.tattoo ?? equipped.facepaint ?? null,
      weaponId: equipped.weapon ?? null,
      shieldId: equipped.shield ?? null,
      mountId: equipped.mount ?? null,
      vfxId: equipped.effect ?? null,
      ...previewOverride,
    }),
    [equipped, previewOverride],
  );

  const selectedItem = useMemo(
    () => baseCatalog.find((it) => it.id === selectedItemId) ?? baseCatalog[0] ?? null,
    [baseCatalog, selectedItemId],
  );

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = baseCatalog.filter((item) => {
      if (category === 'featured') {
        if (!dailyIds.includes(item.id) && !weeklyIds.includes(item.id) && !item.isNew) return false;
      } else if (category === 'inventory') {
        if (!owned.includes(item.id)) return false;
      } else if (category === 'wishlist') {
        if (!wishlist.includes(item.id)) return false;
      } else if (category !== 'all' && category !== 'collections') {
        if (item.category !== category) return false;
      }

      if (rarityFilter !== 'ALL' && item.rarity !== rarityFilter) return false;
      if (setFilter !== 'ALL' && item.setId !== setFilter) return false;
      if (ownershipFilter === 'owned' && !owned.includes(item.id)) return false;
      if (ownershipFilter === 'unowned' && owned.includes(item.id)) return false;

      if (q) {
        const text = `${item.name} ${item.description} ${item.setId || ''} ${item.rarity}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'price_asc') {
      return [...list].sort((a, b) => (a.salePrice ?? a.price) - (b.salePrice ?? b.price));
    }
    if (sortBy === 'price_desc') {
      return [...list].sort((a, b) => (b.salePrice ?? b.price) - (a.salePrice ?? a.price));
    }
    if (sortBy === 'rarity_desc') {
      return [...list].sort((a, b) => (RARITY_ORDER[b.rarity] || 0) - (RARITY_ORDER[a.rarity] || 0));
    }
    return list;
  }, [baseCatalog, category, dailyIds, weeklyIds, owned, wishlist, rarityFilter, setFilter, ownershipFilter, search, sortBy]);

  const handleTryOn = (item: ServerStoreItem) => {
    setSelectedItemId(item.id);
    if (item.bundleItemIds && item.bundleItemIds.length > 0) {
      const nextPatch: Partial<CharacterVisualLoadout> = {};
      for (const bid of item.bundleItemIds) {
        const sub = baseCatalog.find((x) => x.id === bid);
        if (!sub) continue;
        const lKey = slotToLoadoutKey(inferEquipSlot(sub));
        if (lKey) {
          (nextPatch as Record<string, string | null>)[lKey] = sub.id;
        }
      }
      setPreviewOverride(nextPatch);
      setPreviewEmote('cheer');
      return;
    }

    if (item.category === 'emotes') {
      setPreviewEmote(item.id === 'emote_royal_flourish' ? 'victory' : 'cheer');
      return;
    }

    const slot = inferEquipSlot(item);
    const lKey = slotToLoadoutKey(slot);
    if (lKey) {
      setPreviewOverride((prev) => ({
        ...prev,
        [lKey]: item.id,
      }));
      setPreviewEmote(slot === 'mount' ? 'ride' : 'idle');
    }
  };

  const handleTrySet = (setId: string) => {
    const pieces = baseCatalog.filter((it) => it.setId === setId && !it.bundleItemIds);
    const patch: Partial<CharacterVisualLoadout> = {};
    for (const piece of pieces) {
      const lKey = slotToLoadoutKey(inferEquipSlot(piece));
      if (lKey) {
        (patch as Record<string, string | null>)[lKey] = piece.id;
      }
    }
    setPreviewOverride(patch);
    setPreviewEmote('salute');
    if (pieces[0]) setSelectedItemId(pieces[0].id);
  };

  const handleBuy = async (item: ServerStoreItem) => {
    if (!isSignedIn) {
      setMsg('Offline Guest preview active — Sign in on the Hub to buy with Gold Crowns, Ember Gems, or Eclipse Shards.');
      return;
    }
    setBusyId(item.id);
    setMsg(null);
    const res = await apiFetch<{ ok: boolean; player?: ServerPlayerState; unlockedTitle?: string | null; error?: string }>(
      '/api/store/buy',
      { method: 'POST', body: JSON.stringify({ itemId: item.id }) },
    );
    setBusyId(null);
    if (res.ok && res.player) {
      onPlayerUpdated(res.player);
      onEquippedUpdated(res.player.equipped, res.player.activeBoosts.extraBuilderUntil);
      setMsg(
        res.unlockedTitle
          ? `Unlocked "${item.name}" and completed set! New Title awarded: "${res.unlockedTitle}"!`
          : `Unlocked "${item.name}"!`,
      );
    } else {
      setMsg(res.error || 'Purchase failed.');
    }
  };

  const handleEquip = async (item: ServerStoreItem) => {
    if (!isSignedIn) {
      const slot = inferEquipSlot(item);
      if (slot) {
        handleTryOn(item);
        setMsg(`Previewing "${item.name}" in 3D Try-On. Sign in to save wardrobe loadouts online.`);
      }
      return;
    }
    const slot = inferEquipSlot(item);
    if (!slot) {
      setMsg('Use this item from Emotes or Profile.');
      return;
    }
    const res = await apiFetch<{ ok: boolean; player?: ServerPlayerState; error?: string }>(
      '/api/store/equip',
      { method: 'POST', body: JSON.stringify({ itemId: item.id, slot }) },
    );
    if (res.ok && res.player) {
      onPlayerUpdated(res.player);
      onEquippedUpdated(res.player.equipped, res.player.activeBoosts.extraBuilderUntil);
      setPreviewOverride({});
      setMsg(`Updated equipped ${slot}: "${item.name}".`);
    } else {
      setMsg(res.error || 'Could not update equipment.');
    }
  };

  const handleWishlist = async (itemId: string) => {
    if (!isSignedIn) {
      setMsg('Sign in to save items to your Wishlist.');
      return;
    }
    const res = await apiFetch<{ ok: boolean; player?: ServerPlayerState }>(
      '/api/store/wishlist',
      { method: 'POST', body: JSON.stringify({ itemId }) },
    );
    if (res.ok && res.player) onPlayerUpdated(res.player);
  };

  const handleSendGift = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!giftItem || !giftRecipient.trim() || !isSignedIn) return;
    setBusyId(giftItem.id);
    const res = await apiFetch<{ ok: boolean; player?: ServerPlayerState; recipientName?: string; error?: string }>(
      '/api/store/gift',
      {
        method: 'POST',
        body: JSON.stringify({ itemId: giftItem.id, recipient: giftRecipient.trim() }),
      },
    );
    setBusyId(null);
    if (res.ok && res.player) {
      onPlayerUpdated(res.player);
      setMsg(`Gifted "${giftItem.name}" to ${res.recipientName || giftRecipient}!`);
      setGiftItem(null);
      setGiftRecipient('');
    } else {
      setMsg(res.error || 'Gift could not be sent.');
    }
  };

  const selectedBundleOffer =
    selectedItem?.bundleItemIds && selectedItem.bundleItemIds.length > 0
      ? computeBundleOffer(selectedItem, baseCatalog, owned)
      : null;

  return (
    <div
      role="dialog"
      aria-label="Emberthrone Store"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-4 pointer-events-auto"
    >
      <div className="w-full max-w-6xl h-[92vh] flex flex-col rounded-2xl border border-[#d4a145]/50 bg-[#211711] p-4 sm:p-5 shadow-[0_24px_65px_rgba(0,0,0,0.88)]">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div>
            <h2 className="font-display text-xl font-bold text-[#f7ebd4] flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-[#f0c265]" /> Royal Armory, Wardrobe &amp; Collections
            </h2>
            <p className="text-xs text-[#cbb99b]">
              Virtual currencies only · Exact bundle contents listed · Zero loot boxes · Live 3D Try-On
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            {isSignedIn && serverPlayer ? (
              <div className="flex items-center gap-3 px-3 py-1.5 rounded-xl bg-[#160f0b] border border-[#d4a145]/35 text-xs font-bold">
                <span className="flex items-center gap-1 text-[#f4d06f]">
                  <Coins className="w-4 h-4" /> {serverPlayer.goldCrowns} Crowns
                </span>
                <span className="flex items-center gap-1 text-[#ff875c]">
                  <Gem className="w-4 h-4" /> {serverPlayer.emberGems} Gems
                </span>
                <span className="flex items-center gap-1 text-[#ff6a2b]">
                  <Flame className="w-4 h-4" /> {serverPlayer.eclipseShards ?? 0} Shards
                </span>
              </div>
            ) : (
              <span className="px-3 py-1 rounded-xl bg-[#2a1d15] border border-[#d4a145]/30 text-[11px] font-semibold text-[#f0c265]">
                Guest Try-On Mode
              </span>
            )}
            <button
              type="button"
              aria-label="Close Store"
              onClick={onClose}
              className="p-1.5 rounded-lg bg-[#33241b] text-[#e6d5b8] hover:bg-[#4a3527] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Category Strip */}
        <div className="flex flex-wrap gap-1.5 pb-2 mb-2 shrink-0">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(c.id)}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer ${
                category === c.id
                  ? 'bg-[#e2a944] text-[#1c130d] font-bold'
                  : 'bg-[#18110c] text-[#e6d5b8] border border-[#d4a145]/25 hover:bg-[#2b1e16]'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        {/* Search & Filters */}
        {category !== 'collections' && (
          <div className="flex flex-wrap items-center gap-2 mb-3 shrink-0">
            <div className="relative flex-1 min-w-[180px]">
              <Search className="w-3.5 h-3.5 text-[#cbb99b] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search outfits, sets, pets, mounts, bundles..."
                className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[#140d09] border border-[#d4a145]/30 text-xs text-[#f4ebd9]"
              />
            </div>

            <select
              value={rarityFilter}
              onChange={(e) => setRarityFilter(e.target.value as ItemRarity | 'ALL')}
              aria-label="Filter by rarity"
              className="px-2.5 py-1.5 rounded-lg bg-[#140d09] border border-[#d4a145]/30 text-xs text-[#f4ebd9]"
            >
              <option value="ALL">All Rarities</option>
              {(['Common', 'Rare', 'Epic', 'Legendary', 'Mythic'] as ItemRarity[]).map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>

            <select
              value={setFilter}
              onChange={(e) => setSetFilter(e.target.value)}
              aria-label="Filter by themed set"
              className="px-2.5 py-1.5 rounded-lg bg-[#140d09] border border-[#d4a145]/30 text-xs text-[#f4ebd9]"
            >
              <option value="ALL">All 10 Sets</option>
              {THEMED_SETS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>

            <select
              value={ownershipFilter}
              onChange={(e) => setOwnershipFilter(e.target.value as 'all' | 'unowned' | 'owned')}
              aria-label="Ownership filter"
              className="px-2.5 py-1.5 rounded-lg bg-[#140d09] border border-[#d4a145]/30 text-xs text-[#f4ebd9]"
            >
              <option value="all">Owned &amp; Shop</option>
              <option value="unowned">Unowned Only</option>
              <option value="owned">Owned Only</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              aria-label="Sort items"
              className="px-2.5 py-1.5 rounded-lg bg-[#140d09] border border-[#d4a145]/30 text-xs text-[#f4ebd9]"
            >
              <option value="default">Featured Order</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="rarity_desc">Rarity: Mythic First</option>
            </select>
          </div>
        )}

        {msg && (
          <div className="mb-2.5 px-3 py-2 rounded-xl bg-[#1a120d] border border-[#d4a145]/45 text-xs text-[#f0c265] shrink-0">
            {msg}
          </div>
        )}

        {/* Main Split: Catalog/Collections on Left + 3D Try-On Inspector on Right */}
        <div className="flex-1 min-h-0 grid lg:grid-cols-12 gap-4">
          <div className="lg:col-span-8 overflow-y-auto pr-1 min-h-0">
            {category === 'collections' ? (
              <div className="grid sm:grid-cols-2 gap-3">
                {THEMED_SETS.map((setDef) => {
                  const prog = getSetProgress(setDef.id, owned, baseCatalog);
                  const bundle = baseCatalog.find((b) => b.setId === setDef.id && b.bundleItemIds);
                  return (
                    <div
                      key={setDef.id}
                      className="p-4 rounded-xl border bg-[#18110c] flex flex-col justify-between gap-3"
                      style={{ borderColor: `${setDef.color}88` }}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="font-display font-bold text-base text-[#f7ebd4] flex items-center gap-1.5">
                              <Layers className="w-4 h-4" style={{ color: setDef.color }} />
                              {setDef.name}
                            </h3>
                            <p className="text-[11px] text-[#cbb99b]">{setDef.theme}</p>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                              prog.complete ? 'bg-[#22472d] text-[#9ff0ba]' : 'bg-[#2c1f16] text-[#f0c265]'
                            }`}
                          >
                            {prog.owned}/{prog.total}
                          </span>
                        </div>

                        <div className="h-2 rounded-full bg-[#2b1e16] overflow-hidden mt-2 mb-2.5">
                          <div
                            className="h-full transition-all"
                            style={{
                              width: `${prog.total > 0 ? Math.round((prog.owned / prog.total) * 100) : 0}%`,
                              background: setDef.color,
                            }}
                          />
                        </div>

                        <div className="text-[11px] text-[#e6d5b8] mb-2">
                          Completion Reward Title: <strong className="text-[#ffe073]">{setDef.completionTitle}</strong>
                        </div>

                        <div className="space-y-1">
                          {prog.items.map((piece) => {
                            const has = owned.includes(piece.id);
                            return (
                              <div key={piece.id} className="flex items-center justify-between text-[11px] px-2 py-1 rounded bg-[#120c09]">
                                <span className={has ? 'text-[#9ff0ba]' : 'text-[#d9cbb3]'}>
                                  {has ? '✓ ' : '· '}
                                  {piece.name}
                                </span>
                                {!has && (
                                  <button
                                    type="button"
                                    onClick={() => handleBuy(piece)}
                                    className="px-2 py-0.5 rounded bg-[#362519] hover:bg-[#e2a944] hover:text-[#1c130d] text-[#f4d06f] font-bold cursor-pointer"
                                  >
                                    {piece.price} {piece.currency === 'gems' ? 'G' : piece.currency === 'shards' ? 'S' : 'C'}
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="flex gap-2 pt-2 border-t border-[#d4a145]/20">
                        <button
                          type="button"
                          onClick={() => handleTrySet(setDef.id)}
                          className="px-3 py-1.5 rounded-lg bg-[#2e2017] hover:bg-[#3f2c1f] text-xs font-semibold text-[#f4ebd9] flex items-center gap-1 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" /> Try Full Set
                        </button>
                        {bundle && !prog.complete && (
                          <button
                            type="button"
                            onClick={() => handleBuy(bundle)}
                            className="flex-1 py-1.5 px-3 rounded-lg bg-[#e2a944] hover:bg-[#f0be5e] text-xs font-bold text-[#1c130d] cursor-pointer"
                          >
                            Buy Bundle ({computeBundleOffer(bundle, baseCatalog, owned).effectivePrice}{' '}
                            {bundle.currency === 'gems' ? 'Gems' : bundle.currency === 'shards' ? 'Shards' : 'Crowns'})
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="p-8 rounded-xl bg-[#18110c] border border-[#d4a145]/25 text-center text-xs text-[#cbb99b]">
                No items matched those filters. Try switching categories or clearing your search.
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
                {filteredItems.map((item) => {
                  const rarityStyle = RARITY_COLORS[item.rarity] || RARITY_COLORS.Common;
                  const isOwned = owned.includes(item.id);
                  const isWished = wishlist.includes(item.id);
                  const slot = inferEquipSlot(item);
                  const isEquipped = Boolean(slot && (equipped as unknown as Record<string, string | null | undefined>)[slot] === item.id);
                  const bundleOffer =
                    item.bundleItemIds && item.bundleItemIds.length > 0
                      ? computeBundleOffer(item, baseCatalog, owned)
                      : null;
                  const displayPrice = bundleOffer ? bundleOffer.effectivePrice : item.salePrice ?? item.price;
                  const isDaily = dailyIds.includes(item.id);
                  const isWeekly = weeklyIds.includes(item.id);

                  return (
                    <div
                      key={item.id}
                      onClick={() => handleTryOn(item)}
                      className={`p-3 rounded-xl border-2 bg-[#18110c] flex flex-col justify-between gap-2.5 cursor-pointer transition-transform hover:scale-[1.01] ${
                        selectedItem?.id === item.id ? 'ring-2 ring-[#ffe073]' : ''
                      }`}
                      style={{ borderColor: rarityStyle.border }}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <div
                            className="w-12 h-12 rounded-xl border border-[#d4a145]/40 flex items-center justify-center shrink-0 overflow-hidden bg-[#120c09]"
                            style={{ boxShadow: `inset 0 0 14px ${item.previewColor}55` }}
                          >
                            <Thumbnail3D
                              target={{ kind: 'cosmetic', id: item.id }}
                              fallbackCategory="store_cat"
                              fallbackId={item.category}
                              alt={item.name}
                              className="w-11 h-11"
                            />
                          </div>
                          <div className="flex flex-wrap justify-end gap-1">
                            {item.isNew && (
                              <span className="px-1.5 py-0.5 rounded bg-[#235433] text-[#9df2bf] text-[9px] font-bold uppercase">
                                New
                              </span>
                            )}
                            {(isDaily || isWeekly || item.limitedEndsAtOffsetHours) && (
                              <span className="px-1.5 py-0.5 rounded bg-[#4c2b1a] text-[#ffb673] text-[9px] font-bold uppercase flex items-center gap-0.5">
                                <Clock className="w-2.5 h-2.5" />{' '}
                                {item.limitedEndsAtOffsetHours
                                  ? `Limited ${formatShortHoursCountdown(item.limitedEndsAtOffsetHours)}`
                                  : isDaily
                                    ? 'Daily 24h'
                                    : 'Weekly 7d'}
                              </span>
                            )}
                            <span
                              className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase"
                              style={{ background: rarityStyle.badge, color: rarityStyle.text }}
                            >
                              {item.rarity}
                            </span>
                          </div>
                        </div>

                        <h3 className="font-display font-bold text-sm text-[#f7ebd4] leading-snug">{item.name}</h3>
                        <p className="text-[11px] text-[#cbb99b] mt-1 leading-snug line-clamp-2">{item.description}</p>

                        {bundleOffer && (
                          <div className="mt-2 p-2 rounded-lg bg-[#120c09] border border-[#d4a145]/25 text-[10px] space-y-0.5">
                            <div className="font-bold text-[#9ff0ba] flex justify-between">
                              <span>Exact Contents ({bundleOffer.contents.length})</span>
                              <span>You save {bundleOffer.savingsPercent}%!</span>
                            </div>
                            <div className="text-[#cbb99b] truncate">
                              {bundleOffer.contents.map((c) => c.name).join(' · ')}
                            </div>
                          </div>
                        )}
                      </div>

                      <div
                        className="flex items-center justify-between gap-1.5 pt-2 border-t border-[#d4a145]/20"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          aria-label="Toggle Wishlist"
                          onClick={() => handleWishlist(item.id)}
                          className={`p-1.5 rounded-lg border cursor-pointer ${
                            isWished
                              ? 'border-[#ff7373]/60 bg-[#3a1919] text-[#ff8f8f]'
                              : 'border-[#d4a145]/25 bg-[#241912] text-[#cbb99b]'
                          }`}
                        >
                          <Heart className={`w-3.5 h-3.5 ${isWished ? 'fill-current' : ''}`} />
                        </button>

                        {!bundleOffer && item.category !== 'boosts' && item.currency !== 'shards' && (
                          <button
                            type="button"
                            aria-label="Gift Item"
                            title="Gift to Friend"
                            onClick={() => setGiftItem(item)}
                            className="p-1.5 rounded-lg border border-[#d4a145]/25 bg-[#241912] hover:bg-[#3a281d] text-[#f0c265] cursor-pointer"
                          >
                            <Gift className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {isOwned && item.category !== 'boosts' ? (
                          <button
                            type="button"
                            onClick={() => handleEquip(item)}
                            className={`flex-1 py-1.5 px-2.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1 cursor-pointer ${
                              isEquipped
                                ? 'bg-[#2a4a36] text-[#9ef2be]'
                                : 'bg-[#33241b] hover:bg-[#463125] text-[#f4ebd9]'
                            }`}
                          >
                            {isEquipped ? (
                              <>
                                <Check className="w-3.5 h-3.5" /> Equipped
                              </>
                            ) : (
                              'Equip'
                            )}
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={busyId === item.id || (Boolean(bundleOffer) && bundleOffer!.unownedCount === 0)}
                            onClick={() => handleBuy(item)}
                            className="flex-1 py-1.5 px-2.5 rounded-lg bg-[#e2a944] hover:bg-[#f0be5e] disabled:bg-[#3a2a1e] disabled:text-[#9c8c72] text-xs font-bold text-[#1c130d] flex items-center justify-center gap-1 cursor-pointer"
                          >
                            {currencyBadge(item.currency)}
                            <span>
                              {bundleOffer && bundleOffer.unownedCount === 0 ? 'All Owned' : displayPrice}
                            </span>
                            {item.salePrice && !bundleOffer && (
                              <span className="line-through opacity-60 text-[10px]">{item.price}</span>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Panel: Live 3D Try-On & Item/Bundle Inspector */}
          <aside className="lg:col-span-4 flex flex-col gap-3 rounded-2xl border border-[#d4a145]/35 bg-[#160f0b] p-3.5 min-h-0 overflow-y-auto">
            <div className="flex items-center justify-between">
              <span className="font-display font-bold text-sm text-[#f7ebd4] flex items-center gap-1.5">
                <UserCheck className="w-4 h-4 text-[#f0c265]" /> Live 3D Wardrobe Try-On
              </span>
              {Object.keys(previewOverride).length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setPreviewOverride({});
                    setPreviewEmote('idle');
                  }}
                  className="px-2 py-1 rounded bg-[#2d2017] text-[10px] font-semibold text-[#f0c265] cursor-pointer"
                >
                  Reset Try-On
                </button>
              )}
            </div>

            <Preview3DCanvas
              mode="character"
              characterConfig={activeCharacter}
              loadout={liveLoadout}
              emote={previewEmote}
              className="w-full h-56 shrink-0"
            />

            <div className="flex gap-1.5 flex-wrap">
              {(['idle', 'wave', 'cheer', 'victory', 'salute'] as CharacterAnimState[]).map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => setPreviewEmote(em)}
                  className={`px-2 py-1 rounded-lg text-[10px] font-semibold capitalize cursor-pointer ${
                    previewEmote === em
                      ? 'bg-[#e2a944] text-[#1c130d]'
                      : 'bg-[#261a12] text-[#cbb99b]'
                  }`}
                >
                  {em}
                </button>
              ))}
            </div>

            {selectedItem && (
              <div className="p-3 rounded-xl bg-[#1e1510] border border-[#d4a145]/30 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display font-bold text-[#f7ebd4]">{selectedItem.name}</span>
                  <span
                    className="px-1.5 py-0.5 rounded text-[10px] font-bold"
                    style={{
                      background: RARITY_COLORS[selectedItem.rarity].badge,
                      color: RARITY_COLORS[selectedItem.rarity].text,
                    }}
                  >
                    {selectedItem.rarity}
                  </span>
                </div>
                <p className="text-[11px] text-[#cbb99b]">{selectedItem.description}</p>

                {selectedBundleOffer && (
                  <div className="space-y-1 pt-1 border-t border-[#d4a145]/20">
                    <div className="text-[11px] font-bold text-[#9ff0ba]">
                      Bundle Contents ({selectedBundleOffer.contents.length} items · Save {selectedBundleOffer.savingsPercent}%):
                    </div>
                    {selectedBundleOffer.contents.map((sub) => (
                      <div key={sub.id} className="text-[11px] text-[#e6d5b8] flex justify-between">
                        <span>
                          {owned.includes(sub.id) ? '✓ ' : '• '}
                          {sub.name}
                        </span>
                        <span className="text-[#a8967a]">{sub.price}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </aside>
        </div>

        {/* Gift to Friend Sub-Modal */}
        {giftItem && (
          <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/75 p-4">
            <form
              onSubmit={handleSendGift}
              className="w-full max-w-md rounded-2xl border border-[#d4a145]/55 bg-[#211711] p-5 space-y-3 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-base text-[#f7ebd4] flex items-center gap-2">
                  <Gift className="w-4 h-4 text-[#f0c265]" /> Gift &ldquo;{giftItem.name}&rdquo;
                </h3>
                <button
                  type="button"
                  onClick={() => setGiftItem(null)}
                  className="p-1 rounded bg-[#33241b] text-[#e6d5b8] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-[#cbb99b]">
                Cost: <strong className="text-[#f0c265]">{giftItem.salePrice ?? giftItem.price} {giftItem.currency}</strong>. Deducts from your balance and delivers straight to your friend&apos;s Wardrobe.
              </p>

              {friends.length > 0 && (
                <div>
                  <label className="block text-[11px] text-[#cbb99b] mb-1">Quick Pick Friend</label>
                  <div className="flex flex-wrap gap-1.5">
                    {friends.map((f) => (
                      <button
                        key={f.friendUid}
                        type="button"
                        onClick={() => setGiftRecipient(f.friendName)}
                        className="px-2.5 py-1 rounded-lg bg-[#2e2017] hover:bg-[#3f2c1f] text-xs text-[#f4ebd9] cursor-pointer"
                      >
                        {f.friendName}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <input
                type="text"
                value={giftRecipient}
                onChange={(e) => setGiftRecipient(e.target.value)}
                placeholder="Friend's exact username or UID"
                className="w-full px-3 py-2 rounded-lg bg-[#140d09] border border-[#d4a145]/35 text-xs text-[#f7ebd4]"
              />

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setGiftItem(null)}
                  className="px-3 py-1.5 rounded-lg bg-[#33241b] text-xs text-[#e6d5b8] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!giftRecipient.trim() || !isSignedIn}
                  className="px-4 py-1.5 rounded-lg bg-[#e2a944] text-[#1c130d] text-xs font-bold cursor-pointer"
                >
                  Send Gift
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
