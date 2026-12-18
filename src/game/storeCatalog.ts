export type ItemRarity = 'Common' | 'Rare' | 'Epic' | 'Legendary' | 'Mythic';
export type StoreCurrency = 'crowns' | 'gems' | 'shards';
export type StoreCategory =
  | 'featured'
  | 'characters'
  | 'weapons'
  | 'buildings'
  | 'walls'
  | 'banners'
  | 'heroes'
  | 'companions'
  | 'emotes'
  | 'profile'
  | 'effects'
  | 'boosts'
  | 'bundles'
  | 'event_shop';

export type WardrobeSlot =
  | 'outfit'
  | 'headgear'
  | 'cape'
  | 'gloves'
  | 'boots'
  | 'belt'
  | 'shoulders'
  | 'mask'
  | 'eyes'
  | 'hairstyle'
  | 'beard'
  | 'tattoo'
  | 'facepaint'
  | 'weapon'
  | 'shield'
  | 'buildingSkin'
  | 'wallSkin'
  | 'banner'
  | 'heroSkin'
  | 'companion'
  | 'mount'
  | 'victoryPose'
  | 'profileFrame'
  | 'chatBubble'
  | 'nameColor'
  | 'effect';

export interface ThemedSetDef {
  id: string;
  name: string;
  theme: string;
  color: string;
  completionTitle: string;
  eventExclusive?: string;
}

export interface CatalogItemDef {
  id: string;
  name: string;
  category: StoreCategory;
  slot?: WardrobeSlot;
  setId?: string;
  rarity: ItemRarity;
  currency: StoreCurrency;
  price: number;
  salePrice?: number;
  rotating?: 'daily' | 'weekly' | null;
  eventId?: string | null;
  retired?: boolean;
  isNew?: boolean;
  limitedEndsAtOffsetHours?: number;
  bundleItemIds?: string[];
  description: string;
  previewColor: string;
  active: boolean;
}

export const RARITY_ORDER: Record<ItemRarity, number> = {
  Common: 1,
  Rare: 2,
  Epic: 3,
  Legendary: 4,
  Mythic: 5,
};

export const RARITY_COLORS: Record<ItemRarity, { border: string; badge: string; text: string }> = {
  Common: { border: '#7b828a', badge: '#2c3036', text: '#d2d7de' },
  Rare: { border: '#3e8de6', badge: '#183252', text: '#8ec5ff' },
  Epic: { border: '#9c59e8', badge: '#351b54', text: '#d9b5ff' },
  Legendary: { border: '#f0b942', badge: '#473011', text: '#ffe18c' },
  Mythic: { border: '#ff5c38', badge: '#4d1810', text: '#ffab96' },
};

export const THEMED_SETS: ThemedSetDef[] = [
  { id: 'iron_warlord', name: 'Iron Warlord', theme: 'Siege Plate & Crimson Spurs', color: '#788496', completionTitle: 'Ironclad Conqueror' },
  { id: 'desert_sultan', name: 'Desert Sultan', theme: 'Gilded Silk & Oasis Turquoise', color: '#d99e36', completionTitle: 'Sunreach Sovereign' },
  { id: 'frost_jarl', name: 'Frost Jarl', theme: 'Glacier Fur & Horned Steel', color: '#79b8e6', completionTitle: 'Frostbound Jarl' },
  { id: 'forest_druid', name: 'Forest Druid', theme: 'Living Bark & Verdant Moss', color: '#459457', completionTitle: 'Grove Warden' },
  { id: 'shadow_assassin', name: 'Shadow Assassin', theme: 'Nightweave & Twin Blades', color: '#78428c', completionTitle: 'Veil Stalker' },
  { id: 'golden_emperor', name: 'Golden Emperor', theme: 'Auric Filigree & Imperial Crown', color: '#f0c248', completionTitle: 'Gilded Monarch' },
  { id: 'ember_regent', name: 'Ember Regent', theme: 'Eclipse Obsidian & Molten Gold', color: '#ff6a2b', completionTitle: 'Beacon Bearer', eventExclusive: 'ember_eclipse' },
  { id: 'sky_knight', name: 'Sky Knight', theme: 'Azure Wingplate & Cloud Steel', color: '#6cb9ff', completionTitle: 'Tempest Lancer' },
  { id: 'pirate_captain', name: 'Pirate Captain', theme: 'Corsair Coat & Gold Compass', color: '#a83c32', completionTitle: 'High Seas Corsair' },
  { id: 'moon_priestess', name: 'Moon Priestess', theme: 'Starlit Velvet & Silver Crescent', color: '#8f9be8', completionTitle: 'Lunar Oracle' },
];

const SET_PIECES_SPEC: Array<{
  setId: string;
  prefix: string;
  rarity: ItemRarity;
  basePrice: number;
  currency: StoreCurrency;
  color: string;
  eventId?: string;
  pieces: Array<{ key: string; name: string; slot: WardrobeSlot; desc: string }>;
}> = [
  {
    setId: 'iron_warlord',
    prefix: 'warlord',
    rarity: 'Rare',
    basePrice: 180,
    currency: 'crowns',
    color: '#697482',
    pieces: [
      { key: 'helm', name: 'Iron Warlord Greathelm', slot: 'headgear', desc: 'Forged iron helm with riveted nasal guard.' },
      { key: 'armour', name: 'Iron Warlord Cuirass', slot: 'outfit', desc: 'Heavy siege chestplate built for front-line command.' },
      { key: 'pauldrons', name: 'Iron Warlord Pauldrons', slot: 'shoulders', desc: 'Spiked siege shoulder guards.' },
      { key: 'gauntlets', name: 'Iron Warlord Gauntlets', slot: 'gloves', desc: 'Articulated steel gauntlets.' },
      { key: 'greaves', name: 'Iron Warlord Greaves', slot: 'boots', desc: 'Marching boots shod in iron plates.' },
    ],
  },
  {
    setId: 'desert_sultan',
    prefix: 'sultan',
    rarity: 'Epic',
    basePrice: 240,
    currency: 'crowns',
    color: '#d99e36',
    pieces: [
      { key: 'crown', name: 'Desert Sultan Jeweled Turban', slot: 'headgear', desc: 'Woven gold-silk wrap with emerald brooch.' },
      { key: 'armour', name: 'Desert Sultan Kaftan', slot: 'outfit', desc: 'Sunreach silk coat trimmed in burnished gold.' },
      { key: 'cape', name: 'Desert Sultan Mirage Mantle', slot: 'cape', desc: 'Flowing saffron cape that catches desert winds.' },
      { key: 'belt', name: 'Desert Sultan Sash', slot: 'belt', desc: 'Turquoise sash clasped with sunlit brass.' },
      { key: 'boots', name: 'Desert Sultan Sandstriders', slot: 'boots', desc: 'Light gilded boots made for dune marches.' },
    ],
  },
  {
    setId: 'frost_jarl',
    prefix: 'frost',
    rarity: 'Rare',
    basePrice: 200,
    currency: 'crowns',
    color: '#7abae6',
    pieces: [
      { key: 'helm', name: 'Frost Jarl Horned Helm', slot: 'headgear', desc: 'Northern steel helm crowned with frost horns.' },
      { key: 'armour', name: 'Frost Jarl Fur Hauberk', slot: 'outfit', desc: 'Wolf-fur lined mail against winter gales.' },
      { key: 'cape', name: 'Frost Jarl Pelt Cloak', slot: 'cape', desc: 'Thick silver pelt mantle.' },
      { key: 'beard', name: 'Frost Jarl Glacial Braids', slot: 'beard', desc: 'Frost-frosted ceremonial beard rings.' },
      { key: 'boots', name: 'Frost Jarl Snowboots', slot: 'boots', desc: 'Fur-trimmed tundra boots.' },
    ],
  },
  {
    setId: 'forest_druid',
    prefix: 'druid',
    rarity: 'Rare',
    basePrice: 190,
    currency: 'crowns',
    color: '#469658',
    pieces: [
      { key: 'laurel', name: 'Forest Druid Verdant Laurel', slot: 'headgear', desc: 'Woven oak leaves and glowing amber dew.' },
      { key: 'armour', name: 'Forest Druid Barkweave Tunic', slot: 'outfit', desc: 'Supple green leather laced with silver vine.' },
      { key: 'cape', name: 'Forest Druid Leaf Cloak', slot: 'cape', desc: 'Moss-emerald ranger cloak.' },
      { key: 'facepaint', name: 'Forest Druid Moss Markings', slot: 'facepaint', desc: 'Ancient emerald grove war-paint.' },
      { key: 'gloves', name: 'Forest Druid Briar Wraps', slot: 'gloves', desc: 'Root-woven archer bracers.' },
    ],
  },
  {
    setId: 'shadow_assassin',
    prefix: 'assassin',
    rarity: 'Epic',
    basePrice: 20,
    currency: 'gems',
    color: '#6b3e82',
    pieces: [
      { key: 'hood', name: 'Shadow Assassin Cowl', slot: 'headgear', desc: 'Deep twilight hood concealing the brow.' },
      { key: 'mask', name: 'Shadow Assassin Half-Mask', slot: 'mask', desc: 'Silent darkcloth face mask.' },
      { key: 'armour', name: 'Shadow Assassin Nightweave', slot: 'outfit', desc: 'Lightweight stealth leather with crimson buckles.' },
      { key: 'cape', name: 'Shadow Assassin Dusk Shroud', slot: 'cape', desc: 'Tattered midnight cloak.' },
      { key: 'gloves', name: 'Shadow Assassin Viper Grips', slot: 'gloves', desc: 'Silent leather gloves.' },
    ],
  },
  {
    setId: 'golden_emperor',
    prefix: 'emperor',
    rarity: 'Legendary',
    basePrice: 32,
    currency: 'gems',
    color: '#f2c244',
    pieces: [
      { key: 'crown', name: 'Golden Emperor Sun Crown', slot: 'headgear', desc: 'Radiant seven-spired imperial crown.' },
      { key: 'armour', name: 'Golden Emperor Plate', slot: 'outfit', desc: 'Mirror-polished royal auric battleplate.' },
      { key: 'shoulders', name: 'Golden Emperor Winged Spaulders', slot: 'shoulders', desc: 'Sculpted lion-crest pauldrons.' },
      { key: 'cape', name: 'Golden Emperor Sovereign Mantle', slot: 'cape', desc: 'Crimson-lined imperial cape.' },
      { key: 'boots', name: 'Golden Emperor Sabatons', slot: 'boots', desc: 'Gilded parade sabatons.' },
    ],
  },
  {
    setId: 'ember_regent',
    prefix: 'ember_regent',
    rarity: 'Mythic',
    basePrice: 45,
    currency: 'shards',
    color: '#ff6a2b',
    eventId: 'ember_eclipse',
    pieces: [
      { key: 'crown', name: 'Ember Regent Ashen Crown', slot: 'headgear', desc: 'Eclipse-forged diadem burning with living embers.' },
      { key: 'armour', name: 'Ember Regent Eclipse Plate', slot: 'outfit', desc: 'Obsidian battle-regalia etched with molten runes.' },
      { key: 'cape', name: 'Ashen Wings Cloak', slot: 'cape', desc: 'Exclusive Ember Eclipse event wings mantle.' },
      { key: 'eyes', name: 'Ember Regent Kindle Eyes', slot: 'eyes', desc: 'Fierce golden-orange ember gaze.' },
      { key: 'gloves', name: 'Ember Regent Cinder Gauntlets', slot: 'gloves', desc: 'Sparks dance off dark steel knuckles.' },
    ],
  },
  {
    setId: 'sky_knight',
    prefix: 'sky_knight',
    rarity: 'Epic',
    basePrice: 260,
    currency: 'crowns',
    color: '#6bb8ff',
    pieces: [
      { key: 'helm', name: 'Sky Knight Falcon Visor', slot: 'headgear', desc: 'Streamlined winged silver helm.' },
      { key: 'armour', name: 'Sky Knight Cloudplate', slot: 'outfit', desc: 'Sky-blue enamelled steel cuirass.' },
      { key: 'shoulders', name: 'Sky Knight Wingcrests', slot: 'shoulders', desc: 'Feathered steel shoulder guards.' },
      { key: 'cape', name: 'Sky Knight Zephyr Cloak', slot: 'cape', desc: 'Crisp cerulean knight cape.' },
      { key: 'belt', name: 'Sky Knight Windbelt', slot: 'belt', desc: 'Silver falcon-clasp war belt.' },
    ],
  },
  {
    setId: 'pirate_captain',
    prefix: 'pirate',
    rarity: 'Rare',
    basePrice: 175,
    currency: 'crowns',
    color: '#a83c32',
    pieces: [
      { key: 'hat', name: 'Pirate Captain Tricorne', slot: 'headgear', desc: 'Weathered corsair hat pinned with gold.' },
      { key: 'armour', name: 'Pirate Captain Greatcoat', slot: 'outfit', desc: 'Sea-worn crimson coat with brass buttons.' },
      { key: 'belt', name: 'Pirate Captain Compass Belt', slot: 'belt', desc: 'Wide leather baldric with brass buckle.' },
      { key: 'tattoo', name: 'Pirate Captain Anchor Mark', slot: 'tattoo', desc: 'Mariner ink along brow and forearm.' },
      { key: 'boots', name: 'Pirate Captain Sea Boots', slot: 'boots', desc: 'Cuffed deck boots.' },
    ],
  },
  {
    setId: 'moon_priestess',
    prefix: 'moon',
    rarity: 'Epic',
    basePrice: 22,
    currency: 'gems',
    color: '#93a2eb',
    pieces: [
      { key: 'crown', name: 'Moon Priestess Crescent Circlet', slot: 'headgear', desc: 'Silver lunar diadem set with moonstone.' },
      { key: 'armour', name: 'Moon Priestess Starlit Robes', slot: 'outfit', desc: 'Indigo velvet vestments embroidered with stars.' },
      { key: 'cape', name: 'Moon Priestess Veil Cloak', slot: 'cape', desc: 'Shimmering silver-trimmed mantle.' },
      { key: 'eyes', name: 'Moon Priestess Frost Eyes', slot: 'eyes', desc: 'Soft starlight iris glow.' },
      { key: 'hair', name: 'Moon Priestess Silver Locks', slot: 'hairstyle', desc: 'Braided moonlight cascade.' },
    ],
  },
];

export function buildExtendedStoreCatalog(): CatalogItemDef[] {
  const items: CatalogItemDef[] = [];

  // 1. 50 Set Pieces across 10 themed sets (>= 40 clothing items!)
  for (const spec of SET_PIECES_SPEC) {
    spec.pieces.forEach((p, idx) => {
      items.push({
        id: `set_${spec.prefix}_${p.key}`,
        name: p.name,
        category: spec.eventId ? 'event_shop' : 'characters',
        slot: p.slot,
        setId: spec.setId,
        rarity: spec.rarity,
        currency: spec.currency,
        price: spec.basePrice + (idx === 1 ? 40 : idx === 0 ? 20 : 0),
        eventId: spec.eventId ?? null,
        isNew: spec.setId === 'ember_regent' || spec.setId === 'sky_knight',
        description: p.desc,
        previewColor: spec.color,
        active: true,
      });
    });
  }

  // 2. Classic Cosmetics + Weapons, Shields, Buildings, Walls, Banners, Heroes, VFX, Pets, Mounts, Emotes, Profile
  items.push(
    {
      id: 'char_obsidian_cloak',
      name: 'Obsidian Royal Cloak',
      category: 'characters',
      slot: 'cape',
      rarity: 'Legendary',
      currency: 'gems',
      price: 35,
      rotating: 'weekly',
      description: 'Articulated velvet mantle with gold shoulder clasps for your ruler.',
      previewColor: '#3a2247',
      active: true,
    },
    {
      id: 'char_emerald_crown',
      name: 'Verdant Laurel Circlet',
      category: 'characters',
      slot: 'headgear',
      rarity: 'Rare',
      currency: 'crowns',
      price: 240,
      description: 'Woven silver-and-leaf crown unlocked for forest rulers.',
      previewColor: '#3f965f',
      active: true,
    },
    {
      id: 'hair_royal_wave',
      name: 'Sovereign Flowing Crest',
      category: 'characters',
      slot: 'hairstyle',
      rarity: 'Common',
      currency: 'crowns',
      price: 120,
      description: 'Regal swept hairstyle with articulated locks.',
      previewColor: '#6b4228',
      active: true,
    },
    {
      id: 'wpn_sunreach_sword',
      name: 'Sunreach Scimitar',
      category: 'weapons',
      slot: 'weapon',
      rarity: 'Epic',
      currency: 'crowns',
      price: 290,
      isNew: true,
      description: 'Curved desert steel blade engraved with sun rays.',
      previewColor: '#e8b647',
      active: true,
    },
    {
      id: 'wpn_warlord_axe',
      name: 'Ironhold Battleaxe',
      category: 'weapons',
      slot: 'weapon',
      rarity: 'Rare',
      currency: 'crowns',
      price: 220,
      description: 'Two-handed forge axe carried in base exploration.',
      previewColor: '#8d96a1',
      active: true,
    },
    {
      id: 'wpn_ember_staff',
      name: 'Beacon Scepter',
      category: 'weapons',
      slot: 'weapon',
      rarity: 'Legendary',
      currency: 'gems',
      price: 30,
      description: 'Glowing ember staff that pulses with warm firelight.',
      previewColor: '#ff7b29',
      active: true,
    },
    {
      id: 'shd_sun_disc',
      name: 'Golden Sun Escutcheon',
      category: 'weapons',
      slot: 'shield',
      rarity: 'Epic',
      currency: 'crowns',
      price: 260,
      description: 'Burnished round shield bearing the Sunreach emblem.',
      previewColor: '#f0be48',
      active: true,
    },
    // Buildings & Walls
    {
      id: 'skin_crimson_citadel',
      name: 'Crimson Keep Facade',
      category: 'buildings',
      slot: 'buildingSkin',
      rarity: 'Epic',
      currency: 'crowns',
      price: 420,
      salePrice: 320,
      rotating: 'daily',
      description: 'Deep ember-red timber trim and gilded roof tiles for your Castle & Watch Towers.',
      previewColor: '#a63329',
      active: true,
    },
    {
      id: 'skin_gilded_hall',
      name: 'Sunreach Sandstone Trim',
      category: 'buildings',
      slot: 'buildingSkin',
      rarity: 'Rare',
      currency: 'crowns',
      price: 280,
      description: 'Warm desert limestone stonework and domed finials.',
      previewColor: '#d9a441',
      active: true,
    },
    {
      id: 'skin_eclipse_bastion',
      name: 'Eclipse Bastion Facade',
      category: 'event_shop',
      slot: 'buildingSkin',
      rarity: 'Mythic',
      currency: 'shards',
      price: 90,
      eventId: 'ember_eclipse',
      isNew: true,
      description: 'Exclusive Ember Eclipse obsidian stonework & beacon braziers for your Town Hall.',
      previewColor: '#521a24',
      active: true,
    },
    {
      id: 'wall_obsidian_spires',
      name: 'Obsidian Wall Battlements',
      category: 'walls',
      slot: 'wallSkin',
      rarity: 'Epic',
      currency: 'crowns',
      price: 340,
      description: 'Dark volcanic stone ramparts with bronze trims.',
      previewColor: '#36323a',
      active: true,
    },
    // Banners & Hero Skins
    {
      id: 'banner_dragon_crest',
      name: 'Ashen Wyrm Standard',
      category: 'banners',
      slot: 'banner',
      rarity: 'Epic',
      currency: 'gems',
      price: 20,
      eventId: 'dragons_eve',
      description: 'Event banner with twin flame motifs for Town Hall and Group flags.',
      previewColor: '#e05a2b',
      active: true,
    },
    {
      id: 'banner_eclipse_flame',
      name: 'Great Beacon Animated Banner',
      category: 'event_shop',
      slot: 'banner',
      rarity: 'Legendary',
      currency: 'shards',
      price: 60,
      eventId: 'ember_eclipse',
      isNew: true,
      description: 'Exclusive animated Ember Eclipse banner unfurled above your citadel.',
      previewColor: '#ff6f2c',
      active: true,
    },
    {
      id: 'hero_warden_aegis',
      name: 'Solar Vanguard Warden',
      category: 'heroes',
      slot: 'heroSkin',
      rarity: 'Epic',
      currency: 'gems',
      price: 28,
      description: 'Gilded lion armor appearance for The Warden.',
      previewColor: '#d4a145',
      active: true,
    },
    {
      id: 'hero_emberseer_astral',
      name: 'Astral Pyre Emberseer',
      category: 'heroes',
      slot: 'heroSkin',
      rarity: 'Legendary',
      currency: 'gems',
      price: 34,
      description: 'Starlit azure-and-ember robes for The Emberseer.',
      previewColor: '#7862eb',
      active: true,
    },
    // VFX
    {
      id: 'effect_ember_aura',
      name: 'Ember Trails & Torch Halo',
      category: 'effects',
      slot: 'effect',
      rarity: 'Epic',
      currency: 'gems',
      price: 25,
      description: 'Fiery ember sparks trailing your ruler’s steps and floating around Town Hall.',
      previewColor: '#ff7028',
      active: true,
    },
    {
      id: 'effect_golden_steps',
      name: 'Golden Footsteps VFX',
      category: 'effects',
      slot: 'effect',
      rarity: 'Legendary',
      currency: 'gems',
      price: 30,
      isNew: true,
      description: 'Luminous golden sparkles erupt cleanly behind every step.',
      previewColor: '#ffd24a',
      active: true,
    },
    {
      id: 'effect_falling_petals',
      name: 'Spring Cherry Petals VFX',
      category: 'effects',
      slot: 'effect',
      rarity: 'Rare',
      currency: 'crowns',
      price: 260,
      description: 'Soft blossom petals drift around your hero.',
      previewColor: '#ff9ec4',
      active: true,
    },
    // Companions & Mounts
    {
      id: 'pet_wolf_pup',
      name: 'Timber Wolf Pup',
      category: 'companions',
      slot: 'companion',
      rarity: 'Rare',
      currency: 'crowns',
      price: 320,
      description: 'Loyal silver wolf pup that trots beside you (+3% chest radius).',
      previewColor: '#7c848f',
      active: true,
    },
    {
      id: 'pet_fox',
      name: 'Ember Valley Fox',
      category: 'companions',
      slot: 'companion',
      rarity: 'Rare',
      currency: 'crowns',
      price: 350,
      description: 'Playful russet fox that bounds along trails (+3% harvest speed).',
      previewColor: '#d96b27',
      active: true,
    },
    {
      id: 'pet_eagle',
      name: 'Skycrest Eagle',
      category: 'companions',
      slot: 'companion',
      rarity: 'Epic',
      currency: 'gems',
      price: 24,
      description: 'Soaring bald eagle perched above your shoulder (+4% scout vision).',
      previewColor: '#7a5230',
      active: true,
    },
    {
      id: 'pet_owl',
      name: 'Silvermist Owl',
      category: 'companions',
      slot: 'companion',
      rarity: 'Epic',
      currency: 'crowns',
      price: 460,
      description: 'Silent night-watch owl companion.',
      previewColor: '#b59c80',
      active: true,
    },
    {
      id: 'pet_baby_dragon',
      name: 'Cinder Hatchling Dragon',
      category: 'companions',
      slot: 'companion',
      rarity: 'Legendary',
      currency: 'gems',
      price: 40,
      isNew: true,
      description: 'Winged miniature dragon breathing warm sparks.',
      previewColor: '#b83527',
      active: true,
    },
    {
      id: 'pet_golem',
      name: 'Runestone Mini-Golem',
      category: 'companions',
      slot: 'companion',
      rarity: 'Epic',
      currency: 'crowns',
      price: 490,
      description: 'Sturdy quarry stone friend with glowing ember core.',
      previewColor: '#676b70',
      active: true,
    },
    {
      id: 'mount_warhorse',
      name: 'Royal Bay Charger (Mount)',
      category: 'companions',
      slot: 'mount',
      rarity: 'Epic',
      currency: 'crowns',
      price: 540,
      isNew: true,
      description: 'Swift armored riding horse for fast valley exploration.',
      previewColor: '#6e472b',
      active: true,
    },
    {
      id: 'mount_forest_deer',
      name: 'Eldergrove Stag (Mount)',
      category: 'companions',
      slot: 'mount',
      rarity: 'Legendary',
      currency: 'gems',
      price: 38,
      description: 'Crowned woodland stag with gleaming antlers.',
      previewColor: '#9b6b43',
      active: true,
    },
    {
      id: 'mount_armored_boar',
      name: 'Ironhold Battle Boar (Mount)',
      category: 'companions',
      slot: 'mount',
      rarity: 'Epic',
      currency: 'crowns',
      price: 580,
      description: 'Tusked armored charger built for rugged terrain.',
      previewColor: '#4b3b34',
      active: true,
    },
    // Emotes & Victory Poses
    {
      id: 'emote_royal_flourish',
      name: 'Royal Champion Flourish',
      category: 'emotes',
      slot: 'victoryPose',
      rarity: 'Epic',
      currency: 'crowns',
      price: 240,
      description: 'Signature victory salute & weapon raise after battles.',
      previewColor: '#e2a944',
      active: true,
    },
    {
      id: 'emote_beacon_cheer',
      name: 'Ember Torch Celebration',
      category: 'emotes',
      slot: 'victoryPose',
      rarity: 'Rare',
      currency: 'crowns',
      price: 180,
      description: 'Raise glowing sparks high to rally your valley.',
      previewColor: '#ff8a36',
      active: true,
    },
    // Profile Frames, Chat Bubbles, Name Colors
    {
      id: 'frame_gold_crest',
      name: 'Sovereign Gold Crest Frame',
      category: 'profile',
      slot: 'profileFrame',
      rarity: 'Epic',
      currency: 'crowns',
      price: 280,
      description: 'Ornamental gold-leaf portrait border in Ranks & Profile.',
      previewColor: '#f0c265',
      active: true,
    },
    {
      id: 'frame_eclipse_ring',
      name: 'Eclipse Halo Frame',
      category: 'event_shop',
      slot: 'profileFrame',
      rarity: 'Legendary',
      currency: 'shards',
      price: 45,
      eventId: 'ember_eclipse',
      description: 'Burning solar-eclipse frame for Beacon Heroes.',
      previewColor: '#ff5e2b',
      active: true,
    },
    {
      id: 'bubble_parchment_royal',
      name: 'Gilded Scroll Chat Style',
      category: 'profile',
      slot: 'chatBubble',
      rarity: 'Rare',
      currency: 'crowns',
      price: 160,
      description: 'Parchment-and-gold trimmed group announcement style.',
      previewColor: '#d4a145',
      active: true,
    },
    {
      id: 'name_ember_gold',
      name: 'Radiant Ember Nameplate',
      category: 'profile',
      slot: 'nameColor',
      rarity: 'Epic',
      currency: 'gems',
      price: 18,
      description: 'Warm amber-gold display color across leaderboards.',
      previewColor: '#ffb74d',
      active: true,
    },
    // Non-P2W Boosts
    {
      id: 'boost_builder_24h',
      name: 'Master Mason Permit (24h)',
      category: 'boosts',
      rarity: 'Rare',
      currency: 'crowns',
      price: 180,
      description: 'Adds +1 temporary Builder slot for 24 hours (no combat power advantage).',
      previewColor: '#4da87d',
      active: true,
    },
  );

  // 3. 14 Transparent Named Bundles (>= 10 Bundles, NO loot boxes!)
  for (const spec of SET_PIECES_SPEC) {
    const pieceIds = spec.pieces.map((p) => `set_${spec.prefix}_${p.key}`);
    const sum = items.filter((it) => pieceIds.includes(it.id)).reduce((acc, it) => acc + it.price, 0);
    const setName = THEMED_SETS.find((s) => s.id === spec.setId)?.name || spec.setId;
    items.push({
      id: `bundle_set_${spec.prefix}`,
      name: `${setName} Complete Bundle`,
      category: spec.eventId ? 'event_shop' : 'bundles',
      setId: spec.setId,
      rarity: spec.rarity === 'Common' ? 'Rare' : spec.rarity,
      currency: spec.currency,
      price: Math.max(10, Math.round(sum * 0.72)),
      bundleItemIds: pieceIds,
      eventId: spec.eventId ?? null,
      description: `Complete 5-piece ${setName} wardrobe set at 28% off. Exact contents listed before purchase.`,
      previewColor: spec.color,
      active: true,
    });
  }

  items.push(
    {
      id: 'bundle_starter',
      name: 'Starter Ruler Bundle',
      category: 'bundles',
      rarity: 'Rare',
      currency: 'crowns',
      price: 490,
      bundleItemIds: ['hair_royal_wave', 'wpn_warlord_axe', 'pet_wolf_pup', 'boost_builder_24h'],
      description: 'Everything a new Sovereign needs: Royal Wave hair, Ironhold Axe, Timber Wolf Pup & 24h Builder Permit.',
      previewColor: '#d4a145',
      active: true,
    },
    {
      id: 'bundle_builder',
      name: 'Grand Builder Bundle',
      category: 'bundles',
      rarity: 'Epic',
      currency: 'crowns',
      price: 680,
      bundleItemIds: ['skin_crimson_citadel', 'skin_gilded_hall', 'wall_obsidian_spires', 'boost_builder_24h'],
      description: 'All architectural town facades, Obsidian Walls & 24h Master Mason Permit.',
      previewColor: '#a63329',
      active: true,
    },
    {
      id: 'bundle_hero',
      name: 'Champion Heroes Bundle',
      category: 'bundles',
      rarity: 'Legendary',
      currency: 'gems',
      price: 62,
      bundleItemIds: ['hero_warden_aegis', 'hero_emberseer_astral', 'wpn_sunreach_sword', 'shd_sun_disc'],
      description: 'Solar Vanguard Warden, Astral Pyre Emberseer, Sunreach Scimitar & Sun Escutcheon.',
      previewColor: '#7862eb',
      active: true,
    },
    {
      id: 'bundle_legend_collection',
      name: 'Legend Realm Collection',
      category: 'bundles',
      rarity: 'Mythic',
      currency: 'gems',
      price: 96,
      bundleItemIds: ['char_obsidian_cloak', 'pet_baby_dragon', 'mount_forest_deer', 'effect_golden_steps', 'frame_gold_crest'],
      description: 'Signature Mythic showcase bundle: Baby Dragon, Eldergrove Stag, Obsidian Cloak, Golden Steps & Crest Frame.',
      previewColor: '#ff6b2b',
      active: true,
    },
    {
      id: 'bundle_founders_vault',
      name: "Founder's Emblem Bundle",
      category: 'bundles',
      rarity: 'Legendary',
      currency: 'gems',
      price: 48,
      bundleItemIds: ['skin_crimson_citadel', 'effect_ember_aura', 'banner_dragon_crest'],
      description: 'Bundle: Crimson Keep Facade + Ember Trails + Ashen Wyrm Standard.',
      previewColor: '#e2a944',
      active: true,
    },
  );

  return items;
}

export const STORE_CATALOG: CatalogItemDef[] = buildExtendedStoreCatalog();

export function computeBundleOffer(
  bundle: CatalogItemDef,
  allItems: CatalogItemDef[],
  ownedItems: string[],
): {
  contents: CatalogItemDef[];
  originalTotal: number;
  effectivePrice: number;
  savingsPercent: number;
  unownedCount: number;
} {
  const ids = bundle.bundleItemIds || [];
  const contents = ids
    .map((id) => allItems.find((it) => it.id === id))
    .filter((x): x is CatalogItemDef => Boolean(x));

  const originalTotal = contents.reduce((sum, it) => {
    if (it.currency !== bundle.currency) {
      return sum + (bundle.currency === 'gems' ? Math.ceil(it.price / 15) : it.price * 10);
    }
    return sum + it.price;
  }, 0);

  const unownedContents = contents.filter((it) => !ownedItems.includes(it.id));
  const baseBundlePrice = typeof bundle.salePrice === 'number' ? bundle.salePrice : bundle.price;
  const ratio = contents.length > 0 ? unownedContents.length / contents.length : 1;
  const effectivePrice = unownedContents.length === 0 ? 0 : Math.max(1, Math.round(baseBundlePrice * ratio));
  const unownedOriginal = unownedContents.reduce((sum, it) => {
    if (it.currency !== bundle.currency) {
      return sum + (bundle.currency === 'gems' ? Math.ceil(it.price / 15) : it.price * 10);
    }
    return sum + it.price;
  }, 0);
  const denom = Math.max(1, unownedOriginal);
  const savingsPercent =
    unownedContents.length === 0
      ? 0
      : Math.max(5, Math.min(75, Math.round((1 - effectivePrice / denom) * 100)));

  return {
    contents,
    originalTotal,
    effectivePrice,
    savingsPercent,
    unownedCount: unownedContents.length,
  };
}

export function getDailyFeaturedIds(serverNowMs: number, allItems: CatalogItemDef[] = STORE_CATALOG): string[] {
  const pool = allItems.filter((it) => it.active && !it.bundleItemIds && it.category !== 'event_shop' && it.currency !== 'shards');
  if (pool.length === 0) return [];
  const dayKey = Math.floor(serverNowMs / 86_400_000);
  const out: string[] = [];
  for (let i = 0; i < Math.min(4, pool.length); i++) {
    const idx = (dayKey * 7 + i * 11) % pool.length;
    if (!out.includes(pool[idx].id)) out.push(pool[idx].id);
  }
  return out;
}

export function getWeeklyFeaturedIds(serverNowMs: number, allItems: CatalogItemDef[] = STORE_CATALOG): string[] {
  const pool = allItems.filter((it) => it.active && (it.rarity === 'Legendary' || it.rarity === 'Epic' || Boolean(it.bundleItemIds)));
  if (pool.length === 0) return [];
  const weekKey = Math.floor(serverNowMs / (7 * 86_400_000));
  const out: string[] = [];
  for (let i = 0; i < Math.min(3, pool.length); i++) {
    const idx = (weekKey * 5 + i * 9) % pool.length;
    if (!out.includes(pool[idx].id)) out.push(pool[idx].id);
  }
  return out;
}

export function inferEquipSlot(item: Pick<CatalogItemDef, 'slot' | 'category'>): WardrobeSlot | null {
  if (item.slot) return item.slot;
  if (item.category === 'buildings') return 'buildingSkin';
  if (item.category === 'walls') return 'wallSkin';
  if (item.category === 'banners') return 'banner';
  if (item.category === 'effects') return 'effect';
  if (item.category === 'heroes') return 'heroSkin';
  if (item.category === 'weapons') return 'weapon';
  if (item.category === 'companions') return 'companion';
  if (item.category === 'characters') return 'outfit';
  return null;
}

export function getSetProgress(
  setId: string,
  ownedItems: string[],
  allItems: CatalogItemDef[] = STORE_CATALOG,
): { owned: number; total: number; complete: boolean; items: CatalogItemDef[] } {
  const setItems = allItems.filter((it) => it.setId === setId && !it.bundleItemIds);
  const owned = setItems.filter((it) => ownedItems.includes(it.id)).length;
  return {
    owned,
    total: setItems.length,
    complete: setItems.length > 0 && owned >= setItems.length,
    items: setItems,
  };
}
