import {
  bRow,
  uRow,
  DataBuildingDef,
  DataHeroDef,
  DataUnitDef,
  registerExpandedCatalogItems,
} from './kingdomCatalog';

// =====================================================
// STEP 4: FULL KINGDOM BUILDER EXPANDED CATALOG
// +96 Buildings & Decorations (total 131 >= 125)
// +71 Units across all 8 families (total 104 >= 100)
// +8 Heroes (total 10 Heroes with 2 abilities + story)
// =====================================================

export const EXPANDED_BUILDINGS: DataBuildingDef[] = [
  // ---- ECONOMY (+16 -> 21 Economy buildings) ----
  bRow('orchard', 'Apple Orchard', 'economy', 1, 2, 2, { food: 25, wood: 65, gold: 20 }, 11, 'Elven', 'farm', 'Blossoming fruit trees yielding sweet provisions (+Food/sec).', { produces: 'food', rate: 1.25, happiness: 2, isWooden: true }),
  bRow('vineyard', 'Sunlit Vineyard', 'economy', 2, 3, 2, { wood: 85, stone: 45, gold: 55 }, 13, 'Desert', 'farm', 'Terraced arbors producing fine grapes & feast rations.', { produces: 'food', rate: 1.55, happiness: 3, isWooden: true }),
  bRow('apiary', 'Royal Apiary', 'economy', 1, 2, 1, { wood: 50, gold: 30 }, 9, 'Wood', 'cottage', 'Golden hives supplying honey and beeswax (+Food/sec & Joy).', { produces: 'food', rate: 0.9, happiness: 3, isWooden: true }),
  bRow('herb_garden', 'Herb Garden', 'economy', 1, 2, 2, { food: 20, wood: 45, gold: 25 }, 10, 'Elven', 'garden', 'Medicinal greens boosting food stores & town health.', { produces: 'food', rate: 0.85, happiness: 3 }),
  bRow('dairy_barn', 'Dairy Barn', 'economy', 2, 3, 2, { wood: 95, stone: 55, gold: 45 }, 14, 'Brick', 'farm', 'Pastoral barn churning butter & cheese (+Food/sec).', { produces: 'food', rate: 1.6, isWooden: true }),
  bRow('sheep_pasture', 'Sheep Pasture', 'economy', 1, 1, 2, { wood: 55, gold: 20 }, 10, 'Wood', 'farm', 'Green meadow grazing wool flocks (+Food/sec).', { produces: 'food', rate: 1.15, isWooden: true }),
  bRow('fish_pond', 'Carp Fishpond', 'economy', 2, 3, 2, { wood: 65, stone: 80, gold: 40 }, 12, 'Stone', 'garden', 'Clear stone basin stocked with trout (+Food/sec & water relief).', { produces: 'food', rate: 1.4, safety: 2 }),
  bRow('logging_mill', 'Sawmill', 'economy', 2, 3, 2, { wood: 110, stone: 75, gold: 60 }, 14, 'Wood', 'mill', 'Water-driven timber saws accelerating wood harvests (+Wood/sec).', { produces: 'wood', rate: 1.85, isWooden: true }),
  bRow('charcoal_kiln', 'Charcoal Kiln', 'economy', 2, 4, 2, { wood: 90, stone: 100, gold: 70 }, 15, 'Brick', 'workshop', 'Slow-fires dense timber fuel (+Wood/sec).', { produces: 'wood', rate: 2.1 }),
  bRow('deep_quarry', 'Deep Vein Quarry', 'economy', 2, 4, 2, { wood: 105, stone: 95, gold: 80 }, 16, 'Dwarven', 'mine', 'Winch-hoisted bedrock shaft (+Stone/sec).', { produces: 'stone', rate: 1.75 }),
  bRow('mason_yard', 'Stone Mason Yard', 'economy', 2, 3, 2, { wood: 85, stone: 80, gold: 65 }, 14, 'Stone', 'workshop', 'Shapes ashlar blocks for fortifications (+Stone/sec).', { produces: 'stone', rate: 1.45 }),
  bRow('iron_smelter', 'Iron Smelter', 'economy', 2, 4, 2, { wood: 115, stone: 130, gold: 95 }, 16, 'Dwarven', 'mine', 'Roaring bellows furnace refining ore (+Stone/sec).', { produces: 'stone', rate: 2.0 }),
  bRow('royal_mint', 'Royal Mint', 'economy', 3, 5, 2, { stone: 160, gold: 180 }, 20, 'Gold', 'hall', 'Stamps crowned sovereign coins (+Gold/sec).', { produces: 'gold', rate: 1.65 }),
  bRow('gem_mine', 'Crystal Gem Mine', 'economy', 3, 6, 2, { wood: 140, stone: 180, gold: 210 }, 22, 'Obsidian', 'mine', 'Glittering deep cavern yielding rare gems (+Gold/sec).', { produces: 'gold', rate: 2.15 }),
  bRow('spice_pavilion', 'Spice Merchant Hall', 'economy', 2, 5, 2, { wood: 130, stone: 95, gold: 140 }, 17, 'Desert', 'tent', 'Imports saffron & silk (+Gold/sec & town cheer).', { produces: 'gold', rate: 1.35, happiness: 3 }),
  bRow('silk_loom', 'Silk Weaver Workshop', 'economy', 3, 6, 2, { wood: 150, stone: 110, gold: 160 }, 18, 'Elven', 'workshop', 'Spins shimmering tapestries for wealthy trade (+Gold/sec).', { produces: 'gold', rate: 1.7, entertainment: 2 }),

  // ---- CIVIC (+10 -> 17 Civic buildings) ----
  bRow('manor_house', 'Timber Manor', 'civic', 2, 3, 2, { wood: 110, stone: 85, gold: 65 }, 14, 'Brick', 'cottage', 'Spacious two-story home increasing population capacity.', { popCap: 10, happiness: 4 }),
  bRow('noble_villa', 'Marble Villa', 'civic', 3, 5, 3, { wood: 150, stone: 180, gold: 160 }, 20, 'Marble', 'hall', 'Columned estate housing elite officers & families.', { popCap: 18, happiness: 6, entertainment: 3 }),
  bRow('royal_palace_wing', 'Royal Apartments', 'civic', 3, 7, 3, { stone: 240, gold: 260 }, 24, 'Gold', 'hall', 'Grand gilded quarters expanding Kingdom population dramatically.', { popCap: 26, happiness: 8 }),
  bRow('town_square', 'Cobble Town Square', 'civic', 1, 2, 2, { wood: 45, stone: 75, gold: 40 }, 10, 'Stone', 'garden', 'Open market bell plaza boosting civic happiness.', { happiness: 6, entertainment: 5 }),
  bRow('grand_theatre', 'Grand Amphitheatre', 'civic', 3, 5, 3, { wood: 160, stone: 210, gold: 190 }, 22, 'Marble', 'temple', 'Hosts royal pageants and bard plays for maximum entertainment.', { happiness: 10, entertainment: 12 }),
  bRow('bathhouse', 'Warm Bathhouse', 'civic', 2, 4, 2, { stone: 165, gold: 115 }, 15, 'Marble', 'temple', 'Steaming mineral pools restoring health and morale.', { happiness: 7, safety: 4, entertainment: 4 }),
  bRow('apothecary', 'Apothecary', 'civic', 2, 3, 2, { wood: 85, stone: 75, gold: 70 }, 13, 'Elven', 'cottage', 'Brews healing tonics keeping villagers safe & joyful.', { happiness: 5, safety: 5 }),
  bRow('guild_hall', 'Artisans Guildhall', 'civic', 2, 4, 2, { wood: 125, stone: 125, gold: 110 }, 16, 'Brick', 'hall', 'Coordinates master craftsmen and civil festivals.', { happiness: 6, entertainment: 4, popCap: 6 }),
  bRow('observatory', 'Star Observatory', 'civic', 3, 6, 2, { stone: 200, gold: 210 }, 20, 'Gold', 'tower', 'Brass-domed dome charting eclipses & early storm warnings.', { happiness: 5, safety: 6, entertainment: 5 }),
  bRow('university', 'Royal University', 'civic', 3, 7, 3, { wood: 220, stone: 280, gold: 260 }, 26, 'Marble', 'temple', 'Seat of higher learning lifting realm prosperity & joy.', { happiness: 9, entertainment: 7, popCap: 10 }),

  // ---- MILITARY (+14 -> 21 Military buildings) ----
  bRow('war_academy', 'War Academy', 'military', 2, 4, 2, { stone: 160, wood: 120, gold: 130 }, 18, 'Stone', 'fort', 'Drills elite Halberdiers, Paladins & Royal Guards.', { trains: ['halberdier', 'paladin', 'royal_guard'], safety: 4 }),
  bRow('gladiator_arena', 'Gladiator Arena', 'military', 2, 4, 3, { stone: 185, wood: 110, gold: 150 }, 20, 'Desert', 'fort', 'Pits fearless champions — trains Gladiators, Viking Raiders & Juggernauts.', { trains: ['gladiator', 'viking_raider', 'greatsword_knight', 'juggernaut'], entertainment: 6 }),
  bRow('ranger_lodge', 'Ranger Lodge', 'military', 2, 3, 2, { wood: 125, stone: 75, gold: 95 }, 16, 'Elven', 'cottage', 'Woodland outpost training Rangers, Slingers & Elven Sharpshooters.', { trains: ['slinger', 'ranger', 'elven_sharpshooter', 'poison_dart_hunter', 'blowpipe_skirmisher'], isWooden: true }),
  bRow('gunsmith_range', 'Musket & Arbalest Range', 'military', 3, 6, 2, { wood: 160, stone: 150, gold: 180 }, 20, 'Dwarven', 'workshop', 'Trains Heavy Arbalests, Hand Cannoneers & Musketeers.', { trains: ['heavy_arbalest', 'hand_cannoneer', 'musketeer', 'sun_javelin_thrower'] }),
  bRow('joust_yard', 'Knights Joust Yard', 'military', 2, 5, 3, { wood: 170, stone: 130, gold: 165 }, 19, 'Marble', 'fort', 'Trains Heavy Knights, Cataphracts & Desert Mamluks.', { trains: ['heavy_knight', 'cataphract', 'desert_mamluk', 'reaver_rider'], entertainment: 4 }),
  bRow('beast_paddock', 'Beast Rider Paddock', 'military', 2, 5, 2, { wood: 145, stone: 110, gold: 150 }, 18, 'Wood', 'farm', 'Tames mounts for Camel, Wolf, Boar & Unicorn Riders.', { trains: ['camel_rider', 'wolf_rider', 'boar_rider', 'unicorn_lancer'], isWooden: true }),
  bRow('elephant_stables', 'War Elephant Stables', 'military', 3, 7, 3, { wood: 240, stone: 210, gold: 250 }, 24, 'Desert', 'fort', 'Colossal timber stalls housing armored War Elephants.', { trains: ['war_elephant'] }),
  bRow('griffin_roost', 'Griffin Aerie', 'military', 3, 6, 2, { stone: 190, gold: 220 }, 21, 'Marble', 'tower', 'High cliff perch training Griffins, Griffin Knights & Thunder Rocs.', { trains: ['griffin', 'griffin_knight', 'thunder_roc'] }),
  bRow('dragon_hatchery', 'Dragon Hatchery', 'military', 3, 8, 3, { stone: 280, gold: 320 }, 26, 'Obsidian', 'fort', 'Volcanic nest rearing Phoenixes, Lava Hounds & winged drakes.', { trains: ['phoenix', 'lava_hound'] }),
  bRow('cannon_foundry', 'Cannon & Siege Foundry', 'military', 3, 6, 3, { stone: 210, wood: 160, gold: 220 }, 22, 'Dwarven', 'workshop', 'Casts Cannons, Bombards, Mortars & Steam Rams.', { trains: ['cannon', 'bombard', 'mortar', 'steam_ram', 'flame_cart', 'hwacha_cart'] }),
  bRow('siege_yard_east', 'Master Siege Yard', 'military', 2, 4, 2, { wood: 165, stone: 120, gold: 130 }, 18, 'Wood', 'workshop', 'Assembles Siege Towers, Mantlets & Sky Ballistas.', { trains: ['siege_tower', 'mantlet_cart', 'sky_ballista'], isWooden: true }),
  bRow('assassins_den', 'Shadow Guildhouse', 'military', 3, 5, 2, { stone: 145, gold: 190 }, 19, 'Obsidian', 'cottage', 'Secretive den training Spies, Ninja Blades & Alchemist Sappers.', { trains: ['spy', 'ninja_blade', 'alchemist_sapper', 'trapper'] }),
  bRow('war_drum_pavilion', 'War Command Pavilion', 'military', 2, 4, 2, { wood: 120, stone: 90, gold: 120 }, 15, 'Gold', 'tent', 'Trains War Drummers, Flare Signalers, Field Medics & Treasure Hunters.', { trains: ['war_drummer', 'flare_signaler', 'field_medic', 'treasure_hunter'] }),
  bRow('royal_guardhouse', 'Citadel Guardhouse', 'military', 3, 6, 2, { stone: 210, gold: 170 }, 18, 'Marble', 'fort', 'Garrisons the fortress and improves city security.', { safety: 9, armyCap: 6 }),

  // ---- MAGIC (+11 -> 15 Magic buildings) ----
  bRow('alchemy_lab', 'Alchemy Lab', 'magic', 2, 4, 2, { stone: 130, gold: 150 }, 16, 'Brick', 'workshop', 'Distills volatile elixirs and boosts gold & unit craft.', { produces: 'gold', rate: 0.75 }),
  bRow('rune_circle', 'Standing Rune Circle', 'magic', 2, 4, 2, { stone: 160, gold: 140 }, 16, 'Elven', 'temple', 'Ancient carved stones channeling Druids & Runemasters.', { trains: ['druid', 'runemaster'], happiness: 3 }),
  bRow('crystal_spire', 'Arcane Crystal Spire', 'magic', 3, 6, 2, { stone: 200, gold: 240 }, 20, 'Ice', 'tower', 'Summons Crystal Elementals, Chrono Mages & Illusionists.', { trains: ['crystal_elemental', 'chrono_mage', 'illusionist'], safety: 5 }),
  bRow('sun_shrine', 'Sunfire Shrine', 'magic', 2, 5, 2, { stone: 160, gold: 180 }, 17, 'Gold', 'temple', 'Golden altar training Sun Priests & uplifting realm joy.', { trains: ['sun_priest'], happiness: 6 }),
  bRow('moon_shrine', 'Moonwell Shrine', 'magic', 2, 5, 2, { stone: 155, gold: 175 }, 17, 'Elven', 'garden', 'Silver basin training Ancient Treants & Shadow Panthers.', { trains: ['ancient_treant', 'shadow_panther'], happiness: 5 }),
  bRow('golem_forge', 'Runic Golem Forge', 'magic', 3, 6, 2, { stone: 230, gold: 220 }, 21, 'Dwarven', 'workshop', 'Fuses living granite into Iron Golems & Frost Giants.', { trains: ['iron_golem', 'frost_giant'] }),
  bRow('elemental_sanctum', 'Storm & Void Sanctum', 'magic', 3, 6, 2, { stone: 195, gold: 230 }, 20, 'Obsidian', 'temple', 'Channels Storm Mages, Necromancers & Star Weavers.', { trains: ['storm_mage', 'necromancer', 'star_weaver'] }),
  bRow('arcane_library', 'Grand Arcane Archive', 'magic', 3, 7, 2, { stone: 210, gold: 240 }, 20, 'Marble', 'hall', 'Educates Arcane Scholars & deepens mystical knowledge.', { trains: ['arcane_scholar'], happiness: 4 }),
  bRow('starlight_spire', 'Starlight Beacon', 'magic', 3, 7, 1, { stone: 170, gold: 220 }, 18, 'Elven', 'tower', 'Radiant crystal pinnacle protecting surrounding streets.', { towerRange: 18, towerDamage: 30, safety: 6 }),
  bRow('portal_arch', 'Astral Gate', 'magic', 3, 8, 2, { stone: 260, gold: 300 }, 24, 'Obsidian', 'temple', 'Shimmering arcane archway inspiring heroic glory.', { happiness: 6, safety: 6 }),
  bRow('phoenix_nest', 'Solar Sanctuary', 'magic', 3, 9, 2, { stone: 280, gold: 340 }, 25, 'Gold', 'temple', 'Eternal brazier sanctum blessing all Kingdom troops.', { happiness: 8, safety: 8 }),

  // ---- STORAGE (+8 -> 12 Storage buildings) ----
  bRow('granary_vault', 'Granary Silo', 'storage', 1, 2, 2, { wood: 85, stone: 60 }, 12, 'Wood', 'mill', 'Dry elevated grain silo expanding realm storage cap.', { storage: 650, isWooden: true }),
  bRow('timber_yard', 'Timber Yard', 'storage', 1, 2, 2, { wood: 80, stone: 50 }, 11, 'Wood', 'workshop', 'Stacked lumber depot expanding storage capacity.', { storage: 650, isWooden: true }),
  bRow('stone_depot', 'Masonry Depot', 'storage', 2, 3, 2, { wood: 90, stone: 110 }, 13, 'Stone', 'hall', 'Reinforced stone yard expanding realm capacity.', { storage: 850 }),
  bRow('royal_bank', 'Royal Reserve Bank', 'storage', 3, 6, 2, { stone: 220, gold: 200 }, 19, 'Gold', 'hall', 'Heavily guarded marble bank protecting immense wealth.', { storage: 1600, happiness: 3 }),
  bRow('deep_vault', 'Subterranean Vault', 'storage', 3, 7, 2, { stone: 260, gold: 230 }, 21, 'Dwarven', 'mine', 'Armored underground treasury vault (+2200 Storage).', { storage: 2200, safety: 4 }),
  bRow('supply_warehouse', 'Grand Quartermaster', 'storage', 2, 4, 3, { wood: 145, stone: 125, gold: 90 }, 16, 'Brick', 'hall', 'Huge barracks depot expanding both storage and army space.', { storage: 900, armyCap: 8 }),
  bRow('drydock', 'Royal Drydock', 'storage', 2, 4, 3, { wood: 210, stone: 160, gold: 150 }, 22, 'Wood', 'dock', 'Builds heavy War Galleys, Frigates, Cannon Ships & Ironclads.', { trains: ['war_galley', 'frigate', 'cannon_ship', 'fire_ship', 'dwarven_ironclad'] }),
  bRow('trade_wharf', 'Grand Armada Wharf', 'storage', 3, 6, 3, { wood: 250, stone: 210, gold: 240 }, 25, 'Marble', 'dock', 'Constructs Turtle Rams, Elven Swan Ships, Icebreakers & Flagships.', { trains: ['turtle_ram_ship', 'elven_swan_ship', 'corsair_brig', 'icebreaker_galleon', 'royal_flagship'], storage: 1100 }),

  // ---- DEFENSE (+9 -> 14 Defense buildings) ----
  bRow('stone_gatehouse', 'Portcullis Gatehouse', 'defense', 2, 3, 2, { stone: 140, wood: 70, gold: 60 }, 15, 'Stone', 'fort', 'Fortified gate tower hurling heavy bolts at raiders.', { towerRange: 14, towerDamage: 24, safety: 7 }),
  bRow('bastion_tower', 'Heavy Bastion Tower', 'defense', 2, 4, 2, { stone: 185, gold: 110 }, 18, 'Dwarven', 'tower', 'Broad stone keep tower with long-range defenders.', { towerRange: 20, towerDamage: 34, safety: 9 }),
  bRow('cannon_tower', 'Cannon Bombard Tower', 'defense', 3, 6, 1, { stone: 160, gold: 190 }, 19, 'Dwarven', 'tower', 'Thundering bronze cannon blasting clustered raiders.', { towerRange: 20, towerDamage: 46, safety: 10 }),
  bRow('lightning_spire', 'Storm Lightning Spire', 'defense', 3, 7, 1, { stone: 180, gold: 230 }, 20, 'Ice', 'tower', 'Crackling arcane coil zapping fast cavalry & flying foes.', { towerRange: 19, towerDamage: 42, safety: 10 }),
  bRow('arcane_obelisk', 'Arcane Pulse Obelisk', 'defense', 3, 6, 1, { stone: 170, gold: 210 }, 18, 'Obsidian', 'tower', 'Floating rune crystal firing armor-piercing beams.', { towerRange: 18, towerDamage: 38, safety: 9 }),
  bRow('spike_barricade', 'Iron Spike Barricade', 'defense', 1, 2, 1, { wood: 35, stone: 25 }, 5, 'Wood', 'wall', 'Sharpened timber stakes slowing enemy cavalry charges.', { safety: 4, isWooden: true }),
  bRow('oil_cauldron_wall', 'Boiling Oil Bulwark', 'defense', 2, 4, 1, { stone: 85, gold: 55 }, 10, 'Brick', 'wall', 'Reinforced wall segment pouring scalding pitch onto attackers.', { towerRange: 7, towerDamage: 22, safety: 6 }),
  bRow('sun_mirror_tower', 'Solar Lens Tower', 'defense', 3, 8, 1, { stone: 210, gold: 260 }, 22, 'Gold', 'tower', 'Focuses blazing sunlight across long battlefield distances.', { towerRange: 23, towerDamage: 50, safety: 11 }),
  bRow('obsidian_keep_tower', 'Obsidian Dread Tower', 'defense', 3, 9, 2, { stone: 270, gold: 320 }, 25, 'Obsidian', 'tower', 'Colossal fortress spire raining dark bolts on invaders.', { towerRange: 24, towerDamage: 58, safety: 12 }),

  // ---- DECORATIONS (+28 -> 31 Decorations) ----
  bRow('royal_fountain', 'Royal Marble Fountain', 'decoration', 2, 2, 2, { stone: 95, gold: 70 }, 8, 'Marble', 'garden', 'Tiered water fountain sparkling in the plaza.', { happiness: 6, entertainment: 6 }),
  bRow('marble_obelisk', 'Victory Obelisk', 'decoration', 2, 3, 1, { stone: 90, gold: 65 }, 7, 'Marble', 'statue', 'Tall engraved spire celebrating kingdom conquests.', { happiness: 4, entertainment: 3 }),
  bRow('hedge_maze', 'Emerald Hedge Maze', 'decoration', 2, 3, 2, { food: 40, wood: 55, gold: 45 }, 8, 'Elven', 'garden', 'Trimmed topiary labyrinth loved by citizens.', { happiness: 6, entertainment: 7 }),
  bRow('victory_arch', 'Triumphal Arch', 'decoration', 3, 4, 2, { stone: 140, gold: 120 }, 11, 'Marble', 'statue', 'Monumental carved archway honoring returning armies.', { happiness: 7, entertainment: 5 }),
  bRow('banner_plaza', 'Heraldic Banner Plaza', 'decoration', 1, 1, 1, { wood: 30, gold: 25 }, 4, 'Gold', 'statue', 'Fluttering realm standards brightening cobbled streets.', { happiness: 3, entertainment: 2 }),
  bRow('lantern_post', 'Golden Street Lantern', 'decoration', 1, 1, 1, { wood: 20, gold: 20 }, 3, 'Gold', 'statue', 'Warm amber lantern illuminating night patrols.', { happiness: 2, safety: 2 }),
  bRow('stone_bridge_arch', 'Garden Moon Bridge', 'decoration', 2, 3, 2, { wood: 55, stone: 85, gold: 35 }, 8, 'Elven', 'garden', 'Arched footpath over an ornamental stream.', { happiness: 5, entertainment: 4 }),
  bRow('sundial', 'Royal Bronze Sundial', 'decoration', 1, 2, 1, { stone: 45, gold: 45 }, 5, 'Gold', 'statue', 'Gilded garden timepiece tracking the golden hours.', { happiness: 3, entertainment: 3 }),
  bRow('dragon_statue', 'Carved Dragon Statue', 'decoration', 3, 5, 2, { stone: 160, gold: 160 }, 12, 'Obsidian', 'statue', 'Winged stone wyrm breathing ember glow across the square.', { happiness: 7, entertainment: 6 }),
  bRow('griffin_statue', 'Golden Griffin Statue', 'decoration', 2, 4, 1, { stone: 95, gold: 110 }, 9, 'Gold', 'statue', 'Regal guardian sculpture symbolizing noble vigilance.', { happiness: 5, entertainment: 4 }),
  bRow('cypress_grove', 'Cypress Grove', 'decoration', 1, 1, 1, { food: 15, wood: 30 }, 4, 'Elven', 'garden', 'Tall slender evergreens lining noble avenues.', { happiness: 3, entertainment: 2 }),
  bRow('cherry_blossom_tree', 'Sakura Blossom Tree', 'decoration', 2, 2, 1, { food: 25, wood: 35, gold: 30 }, 5, 'Elven', 'garden', 'Pink-petaled canopy drifting over peaceful courtyards.', { happiness: 5, entertainment: 4 }),
  bRow('crystal_pond', 'Glowing Crystal Pond', 'decoration', 3, 5, 2, { stone: 120, gold: 130 }, 10, 'Ice', 'garden', 'Luminous spring shimmering softly through dusk.', { happiness: 7, entertainment: 6 }),
  bRow('dwarven_monument', 'Dwarven Hammer Monument', 'decoration', 2, 4, 2, { stone: 135, gold: 95 }, 9, 'Dwarven', 'statue', 'Carved anvil & hammer honoring stonecutters.', { happiness: 5, safety: 2 }),
  bRow('elven_archway', 'Vine Elven Arch', 'decoration', 2, 3, 1, { wood: 55, gold: 45 }, 6, 'Elven', 'garden', 'Woven silverwood arch draped with blossoms.', { happiness: 4, entertainment: 4 }),
  bRow('desert_palm_oasis', 'Desert Palm Oasis', 'decoration', 2, 3, 2, { food: 35, stone: 55, gold: 50 }, 7, 'Desert', 'garden', 'Shaded palm pool inspired by Sunreach gardens.', { happiness: 5, entertainment: 5 }),
  bRow('ice_sculpture', 'Crowned Ice Sculpture', 'decoration', 2, 4, 1, { stone: 70, gold: 80 }, 6, 'Ice', 'statue', 'Frost-carved stag gleaming with winter light.', { happiness: 5, entertainment: 4 }),
  bRow('gold_lion_statue', 'Golden Lion Plinth', 'decoration', 3, 5, 1, { stone: 90, gold: 150 }, 9, 'Gold', 'statue', 'Roaring gilded lion flanking royal avenues.', { happiness: 6, entertainment: 5 }),
  bRow('bell_tower_chime', 'Chime Bell Pavilion', 'decoration', 2, 3, 1, { wood: 65, stone: 65, gold: 65 }, 8, 'Brick', 'tower', 'Rings clear bronze notes on every victory.', { happiness: 5, entertainment: 5 }),
  bRow('rose_pergola', 'Crimson Rose Pergola', 'decoration', 1, 2, 2, { wood: 50, food: 30 }, 5, 'Wood', 'garden', 'Trellis walk covered in sweet climbing roses.', { happiness: 4, entertainment: 4 }),
  bRow('topiary_garden', 'Royal Topiary Court', 'decoration', 2, 3, 2, { wood: 60, food: 40, gold: 50 }, 7, 'Elven', 'garden', 'Sculpted geometric hedges beside stone benches.', { happiness: 5, entertainment: 5 }),
  bRow('heraldic_banners', 'Parade Banner Row', 'decoration', 1, 2, 1, { wood: 35, gold: 40 }, 4, 'Brick', 'statue', 'Twin crimson standards fluttering in formation.', { happiness: 3, entertainment: 3 }),
  bRow('braziers_row', 'Eternal Ember Braziers', 'decoration', 2, 3, 1, { stone: 55, gold: 60 }, 5, 'Obsidian', 'statue', 'Warm golden fire bowls welcoming travelers.', { happiness: 4, safety: 2 }),
  bRow('paved_plaza', 'Mosaic Courtyard', 'decoration', 1, 1, 2, { stone: 65, gold: 30 }, 5, 'Marble', 'garden', 'Star-patterned marble tiles unifying city districts.', { happiness: 4, entertainment: 3 }),
  bRow('clockwork_orrery', 'Brass Orrery Globe', 'decoration', 3, 6, 2, { stone: 130, gold: 185 }, 12, 'Dwarven', 'statue', 'Spinning celestial rings charting every planet.', { happiness: 7, entertainment: 7 }),
  bRow('runestone_circle', 'Elder Waystone', 'decoration', 2, 4, 1, { stone: 85, gold: 75 }, 7, 'Stone', 'statue', 'Mossy monolith etched with ancient protective runes.', { happiness: 4, safety: 3 }),
  bRow('knight_cenotaph', 'Knight Memorial', 'decoration', 2, 3, 1, { stone: 95, gold: 60 }, 7, 'Stone', 'statue', 'Honors fallen defenders of the Valley.', { happiness: 4, safety: 2 }),
  bRow('phoenix_fountain', 'Phoenix Flame Fountain', 'decoration', 3, 7, 2, { stone: 180, gold: 240 }, 14, 'Gold', 'garden', 'Sculpted golden phoenix pouring steaming waters.', { happiness: 9, entertainment: 9 }),
];

export const EXPANDED_UNITS: DataUnitDef[] = [
  // ---- INFANTRY (+7 -> 13 units) ----
  uRow('halberdier', 'Halberdier', 'infantry', 2, 4, 'war_academy', { food: 50, wood: 25, gold: 45 }, 5, 1, 175, 29, 3.6, 2.2, 7, ['cavalry', 'creature'], ['ranged'], {
    archetype: 'spear', style: 'Marble', primaryColor: 0x3b6699, accentColor: 0xf0c259, weaponKind: 'halberd', headgear: 'plume',
  }, 'Elite poleaxe infantry cleaving charging knights & armor.'),
  uRow('paladin', 'Sun Paladin', 'infantry', 3, 6, 'war_academy', { food: 75, stone: 25, gold: 85 }, 8, 2, 310, 36, 4.1, 1.6, 12, ['undead', 'stealth', 'infantry'], ['magic'], {
    archetype: 'shield', style: 'Gold', primaryColor: 0xc89328, accentColor: 0xfff0aa, weaponKind: 'sword', shieldKind: 'kite', headgear: 'crown', cape: true,
  }, 'Radiant heavy crusader with immense durability.'),
  uRow('royal_guard', 'Royal Guard', 'infantry', 3, 6, 'war_academy', { food: 70, stone: 30, gold: 80 }, 7, 2, 295, 32, 3.9, 1.7, 13, ['ranged', 'cavalry'], ['magic', 'siege'], {
    archetype: 'shield', style: 'Marble', primaryColor: 0xa62c2b, accentColor: 0xf4cf63, weaponKind: 'halberd', shieldKind: 'tower', headgear: 'plume', cape: true,
  }, 'Crown citadel sentinel sworn to hold every gate.'),
  uRow('viking_raider', 'Nordic Raider', 'infantry', 2, 4, 'gladiator_arena', { food: 50, wood: 20, gold: 45 }, 5, 1, 160, 31, 4.9, 1.5, 4, ['wood', 'ranged'], ['shield'], {
    archetype: 'infantry', style: 'Wood', primaryColor: 0x356e8c, accentColor: 0xdce4ee, weaponKind: 'axe', shieldKind: 'round', headgear: 'horns',
  }, 'Swift bearded axe-warrior smashing coastal wooden gates.'),
  uRow('gladiator', 'Arena Gladiator', 'infantry', 2, 4, 'gladiator_arena', { food: 55, gold: 55 }, 5, 1, 185, 33, 4.6, 1.6, 5, ['infantry', 'stealth'], ['ranged'], {
    archetype: 'infantry', style: 'Desert', primaryColor: 0xb3492c, accentColor: 0xf0c259, weaponKind: 'sword', shieldKind: 'round', headgear: 'helm',
  }, 'Master pit-duelist slicing through enemy melee ranks.'),
  uRow('greatsword_knight', 'Greatsword Champion', 'infantry', 3, 5, 'gladiator_arena', { food: 65, stone: 20, gold: 70 }, 7, 2, 250, 44, 3.7, 1.9, 9, ['infantry', 'heavy'], ['ranged'], {
    archetype: 'infantry', style: 'Stone', primaryColor: 0x4b5869, accentColor: 0xe6d3b5, weaponKind: 'sword', headgear: 'helm', cape: true, scale: 1.08,
  }, 'Two-handed steel claymore specialist crushing heavy footmen.', 1.4),
  uRow('juggernaut', 'Iron Juggernaut', 'infantry', 3, 7, 'gladiator_arena', { food: 80, stone: 55, gold: 100 }, 9, 3, 420, 42, 2.6, 1.7, 17, ['infantry', 'ranged'], ['magic'], {
    archetype: 'shield', style: 'Dwarven', primaryColor: 0x4b4e54, accentColor: 0xd99e43, weaponKind: 'axe', shieldKind: 'tower', headgear: 'horns', scale: 1.18,
  }, 'Walking fortress clad in double dwarven iron plate.'),

  // ---- RANGED (+9 -> 13 units) ----
  uRow('slinger', 'Valley Slinger', 'ranged', 1, 1, 'ranger_lodge', { food: 22, stone: 12, gold: 10 }, 3, 1, 65, 13, 4.3, 8.5, 1, ['light', 'mage'], ['cavalry'], {
    archetype: 'ranged', style: 'Wood', primaryColor: 0x8c6d4e, accentColor: 0xe6d3b5, weaponKind: 'sling', headgear: 'none',
  }, 'Light quick skirmisher pelting foes with stone sling volleys.'),
  uRow('ranger', 'Forest Ranger', 'ranged', 2, 3, 'ranger_lodge', { food: 40, wood: 30, gold: 35 }, 5, 1, 95, 25, 4.6, 11.5, 2, ['creature', 'stealth'], ['shield'], {
    archetype: 'ranged', style: 'Elven', primaryColor: 0x2f7d4d, accentColor: 0xa8f0c8, weaponKind: 'bow', headgear: 'hood', cape: true,
  }, 'Agile woodland tracker sniping monsters & hidden scouts.'),
  uRow('elven_sharpshooter', 'Elven Sharpshooter', 'ranged', 3, 6, 'ranger_lodge', { food: 50, wood: 45, gold: 65 }, 7, 1, 110, 34, 4.4, 14.5, 3, ['magic', 'infantry'], ['cavalry'], {
    archetype: 'ranged', style: 'Elven', primaryColor: 0x22786a, accentColor: 0xf4cf63, weaponKind: 'bow', headgear: 'crown', cape: true,
  }, 'Peerless silverbow archer firing from unmatched range.'),
  uRow('poison_dart_hunter', 'Venom Dart Hunter', 'ranged', 2, 4, 'ranger_lodge', { food: 35, wood: 25, gold: 45 }, 5, 1, 82, 24, 4.8, 9.5, 2, ['creature', 'cavalry'], ['shield'], {
    archetype: 'ranged', style: 'Wood', primaryColor: 0x3b6e35, accentColor: 0x99f24b, weaponKind: 'sling', headgear: 'hood',
  }, 'Silent marksman whose darts weaken beasts and mounts.'),
  uRow('blowpipe_skirmisher', 'Mist Skirmisher', 'ranged', 2, 3, 'ranger_lodge', { food: 32, wood: 22, gold: 35 }, 4, 1, 78, 20, 5.1, 9.0, 2, ['mage', 'ranged'], ['cavalry'], {
    archetype: 'ranged', style: 'Elven', primaryColor: 0x2d8a88, accentColor: 0xd9f6ff, weaponKind: 'sling', headgear: 'hood', cape: true,
  }, 'Fast skirmisher disrupting enemy archers & casters.'),
  uRow('heavy_arbalest', 'Heavy Arbalest', 'ranged', 3, 5, 'gunsmith_range', { food: 50, wood: 45, gold: 60 }, 7, 2, 135, 38, 2.9, 12.0, 6, ['heavy', 'cavalry'], ['siege'], {
    archetype: 'crossbow', style: 'Dwarven', primaryColor: 0x5c534c, accentColor: 0xe2b144, weaponKind: 'crossbow', headgear: 'helm',
  }, 'Steel-winch crossbowman punching clean through heavy armor.'),
  uRow('hand_cannoneer', 'Hand Cannoneer', 'ranged', 3, 6, 'gunsmith_range', { food: 50, stone: 30, gold: 80 }, 8, 2, 130, 48, 3.0, 10.5, 5, ['heavy', 'wall'], ['cavalry', 'stealth'], {
    archetype: 'crossbow', style: 'Dwarven', primaryColor: 0x7d3629, accentColor: 0xffb347, weaponKind: 'cannon', headgear: 'helm',
  }, 'Dwarven powder gunner blasting armored lines at medium range.', 1.6),
  uRow('musketeer', 'Royal Musketeer', 'ranged', 3, 6, 'gunsmith_range', { food: 50, wood: 30, gold: 75 }, 7, 1, 115, 42, 3.7, 12.5, 4, ['infantry', 'creature'], ['cavalry'], {
    archetype: 'crossbow', style: 'Marble', primaryColor: 0x2c568c, accentColor: 0xf4cf63, weaponKind: 'cannon', headgear: 'hat', cape: true,
  }, 'Disciplined powder-rifle soldier in feathered royal crest.'),
  uRow('sun_javelin_thrower', 'Sunreach Skirmisher', 'ranged', 2, 4, 'gunsmith_range', { food: 40, wood: 30, gold: 45 }, 5, 1, 112, 27, 4.4, 8.5, 4, ['cavalry', 'shield'], ['ranged'], {
    archetype: 'spear', style: 'Desert', primaryColor: 0xc26e2b, accentColor: 0xf5d67b, weaponKind: 'spear', shieldKind: 'round', headgear: 'turban',
  }, 'Agile desert thrower hurling armor-piercing javelins at riders.'),

  // ---- CAVALRY (+9 -> 13 units) ----
  uRow('heavy_knight', 'Heavy Knight', 'cavalry', 3, 5, 'joust_yard', { food: 85, stone: 25, gold: 85 }, 8, 3, 320, 38, 6.2, 1.7, 12, ['ranged', 'infantry'], ['spear', 'magic'], {
    archetype: 'cavalry', style: 'Marble', primaryColor: 0x3b5f9e, accentColor: 0xf0c259, weaponKind: 'lance', shieldKind: 'kite', mountKind: 'horse', headgear: 'plume', cape: true, scale: 1.08,
  }, 'Plated warhorse charger shattering enemy backlines.'),
  uRow('cataphract', 'Imperial Cataphract', 'cavalry', 3, 6, 'joust_yard', { food: 90, stone: 35, gold: 95 }, 9, 3, 360, 40, 5.9, 1.7, 14, ['ranged', 'siege'], ['spear'], {
    archetype: 'cavalry', style: 'Gold', primaryColor: 0xb38222, accentColor: 0xfff0aa, weaponKind: 'lance', shieldKind: 'round', mountKind: 'horse', headgear: 'crown', scale: 1.1,
  }, 'Golden-barded charger built to endure hailstorms of arrows.'),
  uRow('desert_mamluk', 'Desert Mamluk', 'cavalry', 2, 5, 'joust_yard', { food: 70, gold: 70 }, 6, 2, 235, 33, 7.1, 1.6, 8, ['ranged', 'stealth'], ['spear'], {
    archetype: 'cavalry', style: 'Desert', primaryColor: 0x1f828a, accentColor: 0xf0c259, weaponKind: 'sword', shieldKind: 'round', mountKind: 'horse', headgear: 'turban',
  }, 'Curved-scimitar rider sweeping flanks with blinding speed.'),
  uRow('reaver_rider', 'Obsidian Reaver', 'cavalry', 3, 6, 'joust_yard', { food: 80, gold: 90 }, 7, 2, 260, 44, 6.8, 1.6, 8, ['infantry', 'mage'], ['spear'], {
    archetype: 'cavalry', style: 'Obsidian', primaryColor: 0x2b2833, accentColor: 0xff5a36, weaponKind: 'axe', mountKind: 'horse', headgear: 'horns', cape: true,
  }, 'Fierce dark charger dealing crushing melee cleave.'),
  uRow('camel_rider', 'Camel Rider', 'cavalry', 2, 4, 'beast_paddock', { food: 65, gold: 55 }, 6, 2, 250, 26, 6.3, 1.7, 7, ['cavalry', 'ranged'], ['spear'], {
    archetype: 'exotic_rider', style: 'Desert', primaryColor: 0xc2955d, accentColor: 0xe6cf75, weaponKind: 'spear', mountKind: 'camel', headgear: 'turban',
  }, 'Desert dune steed unsettling rival horse cavalry.'),
  uRow('wolf_rider', 'Wolf Rider', 'cavalry', 2, 4, 'beast_paddock', { food: 60, gold: 50 }, 5, 2, 195, 29, 7.6, 1.5, 5, ['ranged', 'stealth'], ['spear'], {
    archetype: 'exotic_rider', style: 'Wood', primaryColor: 0x5d6775, accentColor: 0xe05b2b, weaponKind: 'axe', mountKind: 'wolf', headgear: 'hood',
  }, 'Ferocious wolf-mounted outrider tearing down archers.'),
  uRow('boar_rider', 'Boar Charger', 'cavalry', 2, 5, 'beast_paddock', { food: 75, gold: 65 }, 6, 2, 275, 34, 6.2, 1.6, 9, ['wall', 'infantry'], ['ranged'], {
    archetype: 'exotic_rider', style: 'Dwarven', primaryColor: 0x7a4932, accentColor: 0xd99e43, weaponKind: 'axe', mountKind: 'boar', headgear: 'horns',
  }, 'Armored tusked boar smashing straight through wooden gates.'),
  uRow('unicorn_lancer', 'Moonlight Unicorn Lancer', 'cavalry', 3, 7, 'beast_paddock', { food: 85, gold: 115 }, 8, 2, 285, 42, 7.4, 1.8, 9, ['magic', 'stealth'], ['spear'], {
    archetype: 'exotic_rider', style: 'Elven', primaryColor: 0xdde8f5, accentColor: 0x99f0ff, weaponKind: 'lance', mountKind: 'horse', headgear: 'crown', cape: true,
  }, 'Sacred shimmering steed piercing arcane defenses.'),
  uRow('griffin_knight', 'Sky Griffin Knight', 'cavalry', 3, 7, 'griffin_roost', { food: 95, gold: 135 }, 9, 3, 330, 46, 7.5, 2.0, 9, ['siege', 'ranged'], ['ranged'], {
    archetype: 'exotic_rider', style: 'Marble', primaryColor: 0xd4a45a, accentColor: 0x4ca6d4, weaponKind: 'lance', mountKind: 'griffin', headgear: 'plume', wings: true,
  }, 'Airborne knight soaring straight over walls to crush catapults.'),

  // ---- SIEGE (+9 -> 13 units) ----
  uRow('siege_tower', 'Armored Siege Tower', 'siege', 2, 4, 'siege_yard_east', { wood: 145, stone: 70, gold: 80 }, 10, 4, 620, 45, 1.8, 3.0, 16, ['wall', 'gate'], ['fire'], {
    archetype: 'siege_cart', style: 'Wood', primaryColor: 0x6b4528, accentColor: 0xc4beb0, weaponKind: 'ram', scale: 1.28,
  }, 'Rolling timber fortress shielding troops until reaching walls.'),
  uRow('mantlet_cart', 'Shielded Mantlet Cart', 'siege', 1, 3, 'siege_yard_east', { wood: 90, stone: 40, gold: 45 }, 7, 2, 410, 22, 2.4, 2.0, 15, ['ranged', 'tower'], ['fire'], {
    archetype: 'siege_cart', style: 'Stone', primaryColor: 0x7a5738, accentColor: 0x8f99a3, weaponKind: 'ram', scale: 1.0,
  }, 'Thick mobile barricade absorbing enemy watch-tower volleys.'),
  uRow('sky_ballista', 'Twin Sky-Ballista', 'siege', 3, 5, 'siege_yard_east', { wood: 115, stone: 60, gold: 95 }, 8, 3, 210, 56, 2.2, 16.5, 4, ['creature', 'tower'], ['cavalry'], {
    archetype: 'siege_cart', style: 'Elven', primaryColor: 0x3b6e5c, accentColor: 0xf0c259, weaponKind: 'ballista', scale: 1.12,
  }, 'Double-limbed repeater ballista slaying flying beasts & towers.'),
  uRow('cannon', 'Field Cannon', 'siege', 3, 6, 'cannon_foundry', { wood: 90, stone: 85, gold: 130 }, 10, 3, 230, 88, 1.8, 15.0, 5, ['wall', 'fort'], ['cavalry'], {
    archetype: 'siege_cart', style: 'Dwarven', primaryColor: 0x454952, accentColor: 0xe2b144, weaponKind: 'cannon',
  }, 'Wheeled iron cannon blasting clean breaches in masonry.', 2.8),
  uRow('bombard', 'Grand Bombard', 'siege', 3, 7, 'cannon_foundry', { wood: 120, stone: 130, gold: 170 }, 12, 4, 290, 115, 1.5, 17.5, 7, ['wall', 'fort'], ['cavalry', 'stealth'], {
    archetype: 'siege_cart', style: 'Gold', primaryColor: 0x7a4e26, accentColor: 0xffc857, weaponKind: 'cannon', scale: 1.24,
  }, 'Colossal bronze bombard shattering castle keeps.', 3.8),
  uRow('mortar', 'Siege Mortar', 'siege', 3, 6, 'cannon_foundry', { wood: 95, stone: 95, gold: 135 }, 10, 3, 200, 74, 1.7, 17.0, 3, ['swarm', 'ranged'], ['cavalry'], {
    archetype: 'siege_cart', style: 'Brick', primaryColor: 0x543828, accentColor: 0xff8040, weaponKind: 'catapult',
  }, 'High-arc explosive shell launcher raining shrapnel over walls.', 4.2),
  uRow('flame_cart', 'Greek-Fire Siphon', 'siege', 2, 5, 'cannon_foundry', { wood: 105, stone: 50, gold: 110 }, 8, 3, 240, 54, 2.5, 8.0, 6, ['wood', 'infantry'], ['ranged'], {
    archetype: 'siege_cart', style: 'Obsidian', primaryColor: 0x8f2521, accentColor: 0xffa33b, weaponKind: 'cannon',
  }, 'Spouts liquid fire igniting timber forts and clustered foes.', 2.8),
  uRow('hwacha_cart', 'Rocket Arrow Cart', 'siege', 3, 6, 'cannon_foundry', { wood: 115, stone: 45, gold: 125 }, 9, 3, 190, 64, 2.3, 14.5, 3, ['swarm', 'infantry'], ['cavalry'], {
    archetype: 'siege_cart', style: 'Desert', primaryColor: 0xb3442c, accentColor: 0xffe08a, weaponKind: 'ballista',
  }, 'Launches whistling fire-arrow salvos across enemy lines.', 3.5),
  uRow('steam_ram', 'Clockwork Steam Ram', 'siege', 3, 7, 'cannon_foundry', { wood: 110, stone: 120, gold: 150 }, 11, 4, 580, 96, 2.6, 1.8, 16, ['wall', 'gate'], ['magic'], {
    archetype: 'siege_cart', style: 'Dwarven', primaryColor: 0x565d66, accentColor: 0xffa33b, weaponKind: 'ram', scale: 1.2,
  }, 'Piston-driven iron ram obliterating stone gates in seconds.'),

  // ---- MAGIC (+9 -> 13 units) ----
  uRow('storm_mage', 'Storm Wizard', 'magic', 3, 6, 'elemental_sanctum', { food: 45, gold: 95 }, 8, 2, 130, 42, 4.1, 11.5, 3, ['armour', 'naval'], ['stealth'], {
    archetype: 'mage', style: 'Ice', primaryColor: 0x2f6899, accentColor: 0x99f0ff, weaponKind: 'staff', headgear: 'hat', cape: true,
  }, 'Lightning conjurer arcing bolts across armored squads.', 2.2),
  uRow('necromancer', 'Grave Binder', 'magic', 3, 6, 'elemental_sanctum', { food: 40, gold: 100 }, 8, 2, 135, 38, 3.7, 10.5, 4, ['infantry', 'heavy'], ['paladin', 'ranged'], {
    archetype: 'mage', style: 'Obsidian', primaryColor: 0x3b2a47, accentColor: 0x7be382, weaponKind: 'staff', headgear: 'hood', cape: true,
  }, 'Dark sorcerer draining armor & weakening defenders.'),
  uRow('star_weaver', 'Star Weaver', 'magic', 3, 7, 'elemental_sanctum', { food: 50, gold: 125 }, 9, 2, 145, 48, 4.2, 12.0, 4, ['armour', 'creature'], ['stealth'], {
    archetype: 'mage', style: 'Gold', primaryColor: 0x453075, accentColor: 0xffe885, weaponKind: 'staff', headgear: 'crown', cape: true,
  }, 'Celestial archmage calling down radiant starlight meteors.', 2.4),
  uRow('illusionist', 'Mirage Illusionist', 'magic', 2, 5, 'crystal_spire', { food: 35, gold: 75 }, 6, 2, 110, 31, 4.4, 10.0, 3, ['ranged', 'stealth'], ['cavalry'], {
    archetype: 'mage', style: 'Marble', primaryColor: 0x6b4ca6, accentColor: 0xf29be8, weaponKind: 'wand', headgear: 'hat', cape: true,
  }, 'Phantasm caster confounding tower gunners.'),
  uRow('chrono_mage', 'Chrono Sage', 'magic', 3, 7, 'crystal_spire', { food: 45, gold: 115 }, 8, 2, 140, 40, 4.1, 11.0, 4, ['cavalry', 'siege'], ['assassin'], {
    archetype: 'mage', style: 'Ice', primaryColor: 0x2c608a, accentColor: 0xf4cf63, weaponKind: 'staff', headgear: 'crown', cape: true,
  }, 'Time-bending scholar slowing rushing chargers with temporal fields.'),
  uRow('druid', 'Elder Grove Druid', 'magic', 2, 4, 'rune_circle', { food: 45, wood: 20, gold: 65 }, 6, 2, 150, 29, 4.0, 9.5, 5, ['cavalry', 'support'], ['fire'], {
    archetype: 'mage', style: 'Elven', primaryColor: 0x3b7843, accentColor: 0x99f24b, weaponKind: 'staff', headgear: 'horns', cape: true,
  }, 'Wields living thorn magic and mends wounded beasts.'),
  uRow('runemaster', 'Dwarven Runemaster', 'magic', 3, 6, 'rune_circle', { food: 45, stone: 30, gold: 95 }, 8, 2, 195, 39, 3.3, 9.0, 9, ['armour', 'siege'], ['ranged'], {
    archetype: 'mage', style: 'Dwarven', primaryColor: 0x6d7078, accentColor: 0x6ce5ff, weaponKind: 'staff', headgear: 'helm',
  }, 'Armored rune-carver blasting runes that shatter shields.'),
  uRow('sun_priest', 'Radiant Sun Priest', 'magic', 2, 5, 'sun_shrine', { food: 45, gold: 75 }, 6, 2, 140, 31, 4.0, 10.0, 4, ['support', 'armour'], ['stealth'], {
    archetype: 'mage', style: 'Gold', primaryColor: 0xe2a944, accentColor: 0xfff5c0, weaponKind: 'staff', headgear: 'crown', cape: true,
  }, 'Channeler of dawn light blessing allies and scorching foes.'),
  uRow('arcane_scholar', 'Grand Arcane Scholar', 'magic', 3, 7, 'arcane_library', { food: 50, gold: 120 }, 9, 2, 135, 52, 3.9, 12.5, 3, ['armour', 'heavy'], ['stealth'], {
    archetype: 'mage', style: 'Marble', primaryColor: 0x2f5396, accentColor: 0x82e6ff, weaponKind: 'staff', headgear: 'hat', cape: true,
  }, 'Master theorist unleashing concentrated arcane rays.'),

  // ---- STEALTH & SUPPORT (+8 -> 13 units) ----
  uRow('spy', 'Master Spy', 'stealth', 2, 4, 'assassins_den', { food: 35, gold: 65 }, 5, 1, 105, 29, 6.2, 1.5, 3, ['ranged', 'scout'], ['infantry'], {
    archetype: 'stealth', style: 'Obsidian', primaryColor: 0x333642, accentColor: 0x8ad0ff, weaponKind: 'dagger', headgear: 'hood', cape: true,
  }, 'Silent infiltrator revealing hidden traps and picking off archers.'),
  uRow('trapper', 'Snare Trapper', 'stealth', 2, 3, 'assassins_den', { food: 35, wood: 25, gold: 45 }, 5, 1, 125, 24, 4.6, 5.5, 4, ['cavalry', 'creature'], ['ranged'], {
    archetype: 'stealth', style: 'Wood', primaryColor: 0x5c4732, accentColor: 0x9be09c, weaponKind: 'crossbow', headgear: 'hood',
  }, 'Lays caltrop snares to stop charging horses and wolves.'),
  uRow('ninja_blade', 'Shadow Blade', 'stealth', 3, 6, 'assassins_den', { food: 50, gold: 105 }, 8, 2, 145, 54, 6.5, 1.8, 4, ['magic', 'ranged'], ['shield'], {
    archetype: 'stealth', style: 'Obsidian', primaryColor: 0x1b1924, accentColor: 0xf0567a, weaponKind: 'sword', headgear: 'hood', cape: true,
  }, 'Master acrobat dashing behind shields to strike mages.'),
  uRow('alchemist_sapper', 'Alchemist Sapper', 'stealth', 2, 5, 'assassins_den', { food: 40, gold: 75 }, 6, 2, 120, 42, 4.8, 3.5, 4, ['wall', 'wood'], ['ranged'], {
    archetype: 'support', style: 'Brick', primaryColor: 0x7d3629, accentColor: 0x62d985, weaponKind: 'dagger', headgear: 'helm',
  }, 'Carries demolition flasks bursting timber & stone gates.', 2.2),
  uRow('war_drummer', 'War Drummer', 'stealth', 2, 4, 'war_drum_pavilion', { food: 40, gold: 55 }, 5, 1, 165, 14, 4.3, 1.5, 6, ['aura'], ['ranged'], {
    archetype: 'support', style: 'Brick', primaryColor: 0xb03a2e, accentColor: 0xf4cf63, weaponKind: 'drum', headgear: 'plume',
  }, 'Rallies nearby allies into unstoppable marching tempo.'),
  uRow('flare_signaler', 'Signal Watchman', 'stealth', 2, 4, 'war_drum_pavilion', { food: 35, gold: 50 }, 5, 1, 130, 16, 4.8, 9.0, 4, ['recon', 'stealth'], ['cavalry'], {
    archetype: 'support', style: 'Gold', primaryColor: 0x3b6699, accentColor: 0xffc857, weaponKind: 'banner', headgear: 'helm',
  }, 'Fires golden flares exposing enemy ambushers from afar.'),
  uRow('field_medic', 'Battlefield Surgeon', 'stealth', 2, 4, 'war_drum_pavilion', { food: 45, gold: 65 }, 6, 1, 140, 12, 4.2, 5.5, 5, ['support'], ['assassin'], {
    archetype: 'support', style: 'Marble', primaryColor: 0xeae5dc, accentColor: 0xd93b3b, weaponKind: 'wand', headgear: 'hood',
  }, 'Mends wounds swiftly right behind the shield line.'),
  uRow('treasure_hunter', 'Relic Pathfinder', 'stealth', 2, 4, 'war_drum_pavilion', { food: 45, gold: 60 }, 5, 1, 155, 25, 5.6, 2.0, 5, ['ruins', 'stealth'], ['heavy'], {
    archetype: 'stealth', style: 'Desert', primaryColor: 0xa67c3b, accentColor: 0x4ca6d4, weaponKind: 'sword', headgear: 'hat', cape: true,
  }, 'Nimble adventurer boosting spoils from ruins & forts.'),

  // ---- CREATURES (+10 -> 13 units) ----
  uRow('war_elephant', 'Armored War Elephant', 'creature', 3, 7, 'elephant_stables', { food: 160, gold: 180 }, 13, 5, 920, 72, 2.6, 2.2, 18, ['infantry', 'wall', 'cavalry'], ['spear', 'fire'], {
    archetype: 'elephant', style: 'Gold', primaryColor: 0x7b7e85, accentColor: 0xe2b144, weaponKind: 'ram', mountKind: 'elephant', scale: 1.35,
  }, 'Colossal tusker trampling infantry ranks and timber barricades.', 2.6),
  uRow('frost_giant', 'Frost Giant', 'creature', 3, 7, 'golem_forge', { food: 130, stone: 80, gold: 160 }, 12, 4, 760, 66, 2.4, 2.2, 14, ['infantry', 'tower'], ['fire'], {
    archetype: 'creature_elemental', style: 'Ice', primaryColor: 0x73b6d9, accentColor: 0xd9f6ff, weaponKind: 'axe', headgear: 'horns', scale: 1.32,
  }, 'Towering glacial titan swinging an ice-forged maul.', 2.2),
  uRow('iron_golem', 'Dwarven Iron Golem', 'creature', 3, 6, 'golem_forge', { stone: 150, gold: 145 }, 11, 4, 720, 54, 2.2, 2.0, 20, ['ranged', 'tower'], ['magic'], {
    archetype: 'creature_elemental', style: 'Dwarven', primaryColor: 0x5c626b, accentColor: 0xffb347, weaponKind: 'claws', scale: 1.28,
  }, 'Clockwork automaton shrugging off hails of iron arrows.'),
  uRow('crystal_elemental', 'Crystal Elemental', 'creature', 3, 6, 'crystal_spire', { stone: 110, gold: 155 }, 10, 3, 460, 52, 3.2, 7.5, 11, ['armour', 'heavy'], ['siege'], {
    archetype: 'creature_elemental', style: 'Ice', primaryColor: 0x62d9e8, accentColor: 0xffffff, weaponKind: 'wand', scale: 1.15,
  }, 'Floating prism entity refracting searing beams at steel armor.'),
  uRow('phoenix', 'Ember Phoenix', 'creature', 3, 8, 'dragon_hatchery', { food: 120, gold: 210 }, 13, 4, 480, 62, 6.2, 8.0, 9, ['wood', 'swarm'], ['ice', 'ranged'], {
    archetype: 'creature_flying', style: 'Gold', primaryColor: 0xe66225, accentColor: 0xffe478, weaponKind: 'flame', wings: true, scale: 1.18,
  }, 'Immortal solar firebird raining blazing ash from the skies.', 2.6),
  uRow('lava_hound', 'Magma Hound', 'creature', 2, 5, 'dragon_hatchery', { food: 75, stone: 40, gold: 85 }, 7, 2, 310, 34, 5.2, 1.6, 10, ['wood', 'tower'], ['ice'], {
    archetype: 'creature_quadruped', style: 'Obsidian', primaryColor: 0x3b2420, accentColor: 0xff621a, weaponKind: 'flame',
  }, 'Molten stone beast surging straight toward enemy defenses.'),
  uRow('griffin', 'Wild Griffin', 'creature', 2, 5, 'griffin_roost', { food: 80, gold: 95 }, 8, 2, 270, 38, 6.8, 1.8, 6, ['ranged', 'stealth'], ['ranged'], {
    archetype: 'creature_flying', style: 'Wood', primaryColor: 0x996d3f, accentColor: 0xf0c259, weaponKind: 'claws', wings: true,
  }, 'Fierce winged predator swooping down on exposed bowmen.'),
  uRow('thunder_roc', 'Thunder Roc', 'creature', 3, 7, 'griffin_roost', { food: 110, gold: 155 }, 11, 3, 390, 52, 6.5, 6.5, 8, ['cavalry', 'siege'], ['heavy'], {
    archetype: 'creature_flying', style: 'Marble', primaryColor: 0x45699e, accentColor: 0x99f0ff, weaponKind: 'claws', wings: true, scale: 1.25,
  }, 'Giant storm-eagle diving onto enemy siege engines.', 2.2),
  uRow('shadow_panther', 'Moon Panther', 'creature', 2, 4, 'moon_shrine', { food: 65, gold: 70 }, 6, 2, 210, 36, 7.4, 1.5, 4, ['magic', 'ranged'], ['shield'], {
    archetype: 'creature_quadruped', style: 'Obsidian', primaryColor: 0x262638, accentColor: 0xb082ff, weaponKind: 'claws',
  }, 'Silent midnight stalker pouncing on enemy spellcasters.'),
  uRow('ancient_treant', 'Ancient Treant', 'creature', 3, 6, 'moon_shrine', { food: 90, wood: 90, gold: 120 }, 10, 4, 680, 49, 2.0, 2.0, 15, ['cavalry', 'tower'], ['fire'], {
    archetype: 'creature_elemental', style: 'Elven', primaryColor: 0x5c422a, accentColor: 0x62c95e, weaponKind: 'claws', scale: 1.3,
  }, 'Towering oak guardian uprooting boulders and walls.'),

  // ---- NAVAL (+10 -> 13 units) ----
  uRow('war_galley', 'Bronze War Galley', 'naval', 2, 4, 'drydock', { wood: 145, stone: 40, gold: 110 }, 9, 3, 440, 38, 5.2, 10.0, 11, ['naval', 'coastal'], ['cannon_ship'], {
    archetype: 'naval', style: 'Desert', primaryColor: 0x804b27, accentColor: 0xe2b144, weaponKind: 'sail', scale: 1.15,
  }, 'Oar-driven warship ramming enemy vessels on rough seas.'),
  uRow('frigate', 'Swift Frigate', 'naval', 2, 5, 'drydock', { wood: 175, gold: 145 }, 11, 3, 480, 46, 6.2, 12.5, 10, ['recon', 'corsair'], ['bombard'], {
    archetype: 'naval', style: 'Marble', primaryColor: 0x6b4528, accentColor: 0xf4f0e8, weaponKind: 'sail', scale: 1.2,
  }, 'Three-masted escort patrolling far ocean routes.'),
  uRow('cannon_ship', 'Broadside Man-o-War', 'naval', 3, 6, 'drydock', { wood: 220, stone: 90, gold: 190 }, 13, 4, 680, 68, 4.6, 14.0, 15, ['fort', 'naval'], ['fire_ship'], {
    archetype: 'naval', style: 'Dwarven', primaryColor: 0x4b3322, accentColor: 0xe0523c, weaponKind: 'cannon', scale: 1.28,
  }, 'Double-decked warship unleashing thunderous coastal broadsides.', 2.5),
  uRow('fire_ship', 'Ember Fireship', 'naval', 2, 4, 'drydock', { wood: 120, gold: 110 }, 8, 2, 260, 72, 6.4, 3.5, 5, ['naval', 'wood'], ['ranged'], {
    archetype: 'naval', style: 'Obsidian', primaryColor: 0x45221a, accentColor: 0xff6a1a, weaponKind: 'flame', scale: 1.0,
  }, 'Pitch-laden hull setting enemy fleets ablaze.', 3.0),
  uRow('dwarven_ironclad', 'Dwarven Ironclad', 'naval', 3, 7, 'drydock', { wood: 140, stone: 180, gold: 230 }, 14, 4, 880, 62, 4.2, 11.5, 22, ['fire_ship', 'ranged'], ['magic'], {
    archetype: 'naval', style: 'Dwarven', primaryColor: 0x525761, accentColor: 0xd99e43, weaponKind: 'cannon', scale: 1.25,
  }, 'Steam-powered iron hull immune to burning arrows.'),
  uRow('turtle_ram_ship', 'Spiked Turtle Ship', 'naval', 3, 6, 'trade_wharf', { wood: 200, stone: 110, gold: 185 }, 12, 4, 760, 56, 4.8, 7.5, 19, ['naval', 'boarding'], ['bombard'], {
    archetype: 'naval', style: 'Brick', primaryColor: 0x4d6b47, accentColor: 0xd99e43, weaponKind: 'ram', scale: 1.22,
  }, 'Armored dragon-prowed ship crushing sea serpents.'),
  uRow('elven_swan_ship', 'Elven Swan Vessel', 'naval', 3, 6, 'trade_wharf', { wood: 190, gold: 190 }, 11, 3, 460, 52, 7.0, 13.5, 9, ['corsair', 'monster'], ['cannon_ship'], {
    archetype: 'naval', style: 'Elven', primaryColor: 0xe6efe8, accentColor: 0x8ad0ff, weaponKind: 'sail', scale: 1.18,
  }, 'Graceful silverwood cruiser gliding across storm waves.'),
  uRow('corsair_brig', 'Corsair Raider Brig', 'naval', 2, 5, 'trade_wharf', { wood: 150, gold: 130 }, 9, 2, 360, 44, 6.9, 9.5, 8, ['merchant', 'recon'], ['ironclad'], {
    archetype: 'naval', style: 'Wood', primaryColor: 0x3b2a22, accentColor: 0xc94a38, weaponKind: 'sail', scale: 1.08,
  }, 'Fast pirate-hunting brigantine sweeping sea lanes.'),
  uRow('icebreaker_galleon', 'Glacial Icebreaker', 'naval', 3, 7, 'trade_wharf', { wood: 210, stone: 120, gold: 210 }, 13, 4, 740, 58, 5.0, 12.0, 16, ['frost', 'kraken'], ['fire_ship'], {
    archetype: 'naval', style: 'Ice', primaryColor: 0x4a7b9c, accentColor: 0xd9f6ff, weaponKind: 'ram', scale: 1.26,
  }, 'Reinforced bow ship cleaving frozen northern waters.'),
  uRow('royal_flagship', 'Emberthrone Royal Flagship', 'naval', 3, 8, 'trade_wharf', { wood: 260, stone: 160, gold: 280 }, 16, 5, 960, 82, 5.4, 15.0, 18, ['naval', 'coastal'], ['swarm'], {
    archetype: 'naval', style: 'Gold', primaryColor: 0x7d3a24, accentColor: 0xffd06b, weaponKind: 'sail', scale: 1.38,
  }, 'Sovereign golden armada command ship leading ocean voyages.', 3.2),
];

export const EXPANDED_HEROES: DataHeroDef[] = [
  {
    id: 'shadowblade',
    name: 'Lyra Shadowblade',
    title: 'Mistress of the Silent Veil',
    role: 'High-speed shadow assassin eliminating mages & towers',
    story: 'Born in the twilight borderlands, Lyra dismantled three warlord camps before swearing fealty to Emberthrone.',
    unlockCost: { gold: 280, cores: 1 },
    baseHp: 370,
    hpPerLevel: 75,
    baseAttack: 48,
    attackPerLevel: 12,
    speed: 5.6,
    range: 1.8,
    cooldown: 0.72,
    restSeconds: 120,
    accentColor: '#9c5ee0',
    abilities: [
      { name: 'Shadow Strike', summary: 'Dashes in silence & cuts nearby enemies with critical shadow daggers.', cooldown: 16, duration: 5, radius: 5.5, powerScale: 1.5, kind: 'stealth' },
      { name: 'Smoke Cloak', summary: 'Grants brief evasion while slashing nearest guard commander.', cooldown: 18, duration: 4, radius: 4.5, powerScale: 1.3, kind: 'smite' },
    ],
    modelRecipe: { archetype: 'stealth', style: 'Obsidian', primaryColor: 0x3b2854, accentColor: 0xe268a4, weaponKind: 'dagger', headgear: 'hood', cape: true, scale: 1.15 },
  },
  {
    id: 'stormarcher',
    name: 'Kael Stormarcher',
    title: 'Falcon of the High Pines',
    role: 'Long-range gale marksman raining arrow volleys',
    story: 'Once guardian of Whispering Woods, Kael commands the wind to guide every silver-fletched shaft.',
    unlockCost: { gold: 300, cores: 1 },
    baseHp: 350,
    hpPerLevel: 70,
    baseAttack: 42,
    attackPerLevel: 11,
    speed: 4.5,
    range: 13.5,
    cooldown: 0.9,
    restSeconds: 120,
    accentColor: '#3ec48f',
    abilities: [
      { name: 'Gale Volley', summary: 'Fires a sky-splitting hail of arrows across wide ground.', cooldown: 17, duration: 4, radius: 7.0, powerScale: 1.45, kind: 'volley' },
      { name: 'Hawk Sight', summary: 'Focuses wind currents to pierce heavy armor from afar.', cooldown: 14, duration: 6, radius: 6.0, powerScale: 1.25, kind: 'stealth' },
    ],
    modelRecipe: { archetype: 'ranged', style: 'Elven', primaryColor: 0x2d7a5e, accentColor: 0xa8f0c8, weaponKind: 'bow', headgear: 'hood', cape: true, scale: 1.16 },
  },
  {
    id: 'beastmaster',
    name: 'Torin Beastmaster',
    title: 'Warden of the Wild Pack',
    role: 'Ferocious pack-leader summoning spirit wolves in battle',
    story: 'Raised among alpine hounds, Torin fights beside loyal beasts who fear no wall nor cannon.',
    unlockCost: { gold: 320, cores: 2 },
    baseHp: 490,
    hpPerLevel: 95,
    baseAttack: 38,
    attackPerLevel: 9,
    speed: 4.6,
    range: 1.8,
    cooldown: 0.9,
    restSeconds: 120,
    accentColor: '#d98c3f',
    abilities: [
      { name: 'Call of the Pack', summary: 'Rallies allies & unleashes feral pack fury in melee.', cooldown: 20, duration: 7, radius: 6.5, powerScale: 1.4, kind: 'summon' },
      { name: 'Alpha Roar', summary: 'Inspires nearby troops and rattles defenders.', cooldown: 16, duration: 6, radius: 7.0, powerScale: 1.2, kind: 'shield' },
    ],
    modelRecipe: { archetype: 'infantry', style: 'Wood', primaryColor: 0x7a5429, accentColor: 0xf0b865, weaponKind: 'axe', headgear: 'horns', cape: true, scale: 1.18 },
  },
  {
    id: 'sun_paladin',
    name: 'Valeria Sun-Paladin',
    title: 'Champion of the Golden Dawn',
    role: 'Armored holy lancer shattering shields & shielding allies',
    story: 'After liberating Sunreach caravans from desert bandits, Valeria forged the Order of the Golden Dawn.',
    unlockCost: { gold: 360, cores: 2 },
    baseHp: 610,
    hpPerLevel: 120,
    baseAttack: 40,
    attackPerLevel: 10,
    speed: 4.2,
    range: 1.8,
    cooldown: 0.92,
    restSeconds: 120,
    accentColor: '#f0c259',
    abilities: [
      { name: 'Solar Aegis', summary: 'Shields nearby troops (-50% dmg) and smites close raiders.', cooldown: 20, duration: 8, radius: 7.5, powerScale: 1.35, kind: 'shield' },
      { name: 'Dawnbreaker Smite', summary: 'Slams radiant sunlight into fortress walls & guards.', cooldown: 16, duration: 3, radius: 5.5, powerScale: 1.6, kind: 'smite' },
    ],
    modelRecipe: { archetype: 'shield', style: 'Gold', primaryColor: 0xc78c28, accentColor: 0xfff0aa, weaponKind: 'sword', shieldKind: 'kite', headgear: 'crown', cape: true, scale: 1.22 },
  },
  {
    id: 'frost_queen',
    name: 'Freya Frostweaver',
    title: 'Sovereign of Winter Spire',
    role: 'Cryomancer freezing rushing armies in glacial rings',
    story: 'Mistress of the northern glaciers who bent an avalanche to shield her mountain village.',
    unlockCost: { gold: 360, cores: 2 },
    baseHp: 390,
    hpPerLevel: 80,
    baseAttack: 44,
    attackPerLevel: 11,
    speed: 4.0,
    range: 10.5,
    cooldown: 1.05,
    restSeconds: 120,
    accentColor: '#78d5ff',
    abilities: [
      { name: 'Glacial Nova', summary: 'Freezes & blasts clustered foes in crystal shards.', cooldown: 18, duration: 6, radius: 6.5, powerScale: 1.45, kind: 'frost' },
      { name: 'Ice Barrier', summary: 'Encases nearby squads in protective frost armor.', cooldown: 19, duration: 7, radius: 7.0, powerScale: 1.25, kind: 'shield' },
    ],
    modelRecipe: { archetype: 'mage', style: 'Ice', primaryColor: 0x357aa8, accentColor: 0xb8eeff, weaponKind: 'staff', headgear: 'crown', cape: true, scale: 1.18 },
  },
  {
    id: 'iron_engineer',
    name: 'Thorne Iron-Engineer',
    title: 'Grand Tinker of the Forge',
    role: 'Dwarven inventor deploying clockwork turrets & cannons',
    story: 'Builder of the first Brass Orrery and Steam Ram, Thorne never enters siege without spare springs and powder.',
    unlockCost: { gold: 340, cores: 2 },
    baseHp: 520,
    hpPerLevel: 100,
    baseAttack: 44,
    attackPerLevel: 10,
    speed: 3.4,
    range: 8.0,
    cooldown: 1.1,
    restSeconds: 120,
    accentColor: '#e2a944',
    abilities: [
      { name: 'Clockwork Bombard', summary: 'Fires explosive brass shells blasting walls & towers.', cooldown: 17, duration: 5, radius: 6.0, powerScale: 1.55, kind: 'turret' },
      { name: 'Reinforced Gear', summary: 'Tempers nearby friendly armor plates against arrows.', cooldown: 20, duration: 8, radius: 7.0, powerScale: 1.2, kind: 'shield' },
    ],
    modelRecipe: { archetype: 'support', style: 'Dwarven', primaryColor: 0x6b6660, accentColor: 0xf0c259, weaponKind: 'cannon', headgear: 'helm', scale: 1.16 },
  },
  {
    id: 'moon_druid',
    name: 'Elowen Moon-Druid',
    title: 'Voice of the Silver Boughs',
    role: 'Mystic healer restoring fallen vitality across the battlefield',
    story: 'Keeper of the sacred Moonwell Grove whose songs mend shattered shields and weary warriors alike.',
    unlockCost: { gold: 350, cores: 2 },
    baseHp: 420,
    hpPerLevel: 85,
    baseAttack: 34,
    attackPerLevel: 9,
    speed: 4.2,
    range: 9.5,
    cooldown: 1.0,
    restSeconds: 120,
    accentColor: '#7be382',
    abilities: [
      { name: 'Moonwell Bloom', summary: 'Restores health to all nearby friendly troops & heroes.', cooldown: 18, duration: 6, radius: 8.5, powerScale: 1.5, kind: 'heal' },
      { name: 'Starlight Thorns', summary: 'Snares rushing cavalry and protects allies.', cooldown: 16, duration: 5, radius: 6.5, powerScale: 1.25, kind: 'frost' },
    ],
    modelRecipe: { archetype: 'mage', style: 'Elven', primaryColor: 0x2c5480, accentColor: 0x99f2b8, weaponKind: 'staff', headgear: 'crown', cape: true, scale: 1.16 },
  },
  {
    id: 'dragon_rider',
    name: 'Ignis Dragon-Rider',
    title: 'Marshal of the Obsidian Wing',
    role: 'Winged flame champion scorching castles from the front',
    story: 'Tamer of the last Ember Wyrm hatchling, Ignis sweeps over castle battlements with living dragonfire.',
    unlockCost: { gold: 450, cores: 3 },
    baseHp: 580,
    hpPerLevel: 115,
    baseAttack: 52,
    attackPerLevel: 13,
    speed: 5.4,
    range: 7.5,
    cooldown: 1.05,
    restSeconds: 120,
    accentColor: '#ff7038',
    abilities: [
      { name: 'Dragonfire Breath', summary: 'Breathes blazing inferno burning wood & fortifications for 6s.', cooldown: 19, duration: 6, radius: 7.0, powerScale: 1.65, kind: 'dragonfire' },
      { name: 'Sky Dive', summary: 'Dives onto defenses with seismic shockwave damage.', cooldown: 16, duration: 3, radius: 5.5, powerScale: 1.5, kind: 'smite' },
    ],
    modelRecipe: { archetype: 'creature_flying', style: 'Obsidian', primaryColor: 0x9c2d1f, accentColor: 0xffa942, weaponKind: 'flame', headgear: 'helm', wings: true, cape: true, scale: 1.28 },
  },
];

registerExpandedCatalogItems({
  buildings: EXPANDED_BUILDINGS,
  units: EXPANDED_UNITS,
  heroes: EXPANDED_HEROES,
});
