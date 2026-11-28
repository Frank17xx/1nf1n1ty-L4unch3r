function parseInclusionValue(inclusion) {
    const result = {};
    if (!inclusion) {
        return result;
    }

    inclusion.split(';').forEach(part => {
        const idx = part.indexOf('=');
        if (idx <= 0) {
            return;
        }

        const key = part.slice(0, idx).trim();
        const value = part.slice(idx + 1).trim();
        if (key) {
            result[key] = value;
        }
    });

    return result;
}

function setSelectValue(id, value) {
    const el = document.getElementById(id);
    if (!el || value === undefined || value === null || value === '') {
        return;
    }

    const match = Array.from(el.options).find(option => option.value === value);
    if (match) {
        el.value = value;
        syncSegmentedGroup(id);
        updatePickerTrigger(id);
        syncPickerSelection(id);
    }
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function modifierTranslationKey(text) {
    const keys = {
        'Server Settings': 'modifier.server_settings',
        'Core server configuration': 'modifier.server_settings_desc',
        'Friendly Fire': 'modifier.friendly_fire',
        'Enable friendly fire for all players': 'modifier.friendly_fire_desc',
        'Difficulty': 'modifier.difficulty',
        'Set the game difficulty for Ops modes': 'modifier.difficulty_desc',
        'Crazy Settings': 'modifier.gw2_crazy_settings',
        'Tale of the Taco': 'modifier.gw2_taco_title',
        'Server & Match Settings': 'modifier.gw2_server_match_title',
        'AI & Bots': 'modifier.gw2_ai_bots_title',
        'Control bot behavior and counts': 'modifier.gw2_ai_bots_desc',
        'Gameplay mutators': 'modifier.gw2_crazy_desc',
        'Invisi-ghoul': 'modifier.gw2_invisighoul',
        'Invisibility for everyone': 'modifier.gw2_invisighoul_desc',
        'Low Gravity': 'modifier.gw2_low_gravity',
        'Reduced gravity for all players': 'modifier.gw2_low_gravity_desc',
        'Ridiculously Low Health': 'modifier.gw2_low_health',
        'Everyone dies in a couple hits': 'modifier.gw2_low_health_desc',
        'Infini-ammo': 'modifier.gw2_infinite_ammo',
        'Unlimited ammunition': 'modifier.gw2_infinite_ammo_desc',
        'Speed Boost Craziness': 'modifier.gw2_speed_boost',
        'Everyone moves super fast': 'modifier.gw2_speed_boost_desc',
        'Simply Explode!': 'modifier.gw2_explode',
        'Players randomly explode': 'modifier.gw2_explode_desc',
        'Time Warp': 'modifier.gw2_time_warp',
        'Slow-mo when inflicting damage': 'modifier.gw2_time_warp_desc',
        'Super Knock-back': 'modifier.gw2_knockback',
        'Insane knockback on all attacks': 'modifier.gw2_knockback_desc',
        'Time Bomb Madness': 'modifier.gw2_time_bomb',
        'Everyone has a countdown timer': 'modifier.gw2_time_bomb_desc',
        'Character Jumble': 'modifier.gw2_character_jumble',
        'Random character each spawn': 'modifier.gw2_character_jumble_desc',
        'Crazy Regeneration': 'modifier.gw2_regeneration',
        'Ultra-fast health regeneration': 'modifier.gw2_regeneration_desc',
        'Healing Auras': 'modifier.gw2_healing_auras',
        'Everyone passively heals nearby allies': 'modifier.gw2_healing_auras_desc',
        'Berserker': 'modifier.gw2_berserker',
        'Damage increases as health drops': 'modifier.gw2_berserker_desc',
        'Rain of Flavors': 'modifier.gw2_rain_flavors',
        'Suburbination only': 'modifier.gw2_rain_flavors_desc',
        'Taco Panic': 'modifier.gw2_taco_panic',
        'Capture the Taco only': 'modifier.gw2_taco_panic_desc',
        'Propulsive Salsa': 'modifier.gw2_salsa',
        'Team Vanquish only (except Backyard)': 'modifier.gw2_salsa_desc',
        'Dairy Disaster': 'modifier.gw2_dairy_disaster',
        'Gardens & Graveyards only': 'modifier.gw2_dairy_disaster_desc',
        'Hot Headed Rumble': 'modifier.gw2_hot_headed',
        'Soil Survivors only': 'modifier.gw2_hot_headed_desc',
        'Devious Cheese': 'modifier.gw2_devious_cheese',
        'Gnome Bomb only': 'modifier.gw2_devious_cheese_desc',
        'Snack Attack': 'modifier.gw2_snack_attack',
        'Herbal Assault only': 'modifier.gw2_snack_attack_desc',
        'Farewell Taco': 'modifier.gw2_farewell_taco',
        'Vanquish Confirmed only (except Backyard)': 'modifier.gw2_farewell_taco_desc',
        'Friendly Fire': 'modifier.friendly_fire',
        'Allow damaging teammates': 'modifier.gw2_friendly_fire_desc',
        'Idle Timeout': 'modifier.idle_timeout',
        'Seconds before kicking idle players': 'modifier.gw2_idle_timeout_desc',
        'Kick Idle Players': 'modifier.gw2_kick_idle',
        'Whether to kick players for inactivity': 'modifier.gw2_kick_idle_desc',
        'Affects Ops mode difficulty': 'modifier.gw2_difficulty_desc',
        'Force Team': 'modifier.gw2_force_team',
        'Force all players onto one team (for Boss Hunt / Infinity Time)': 'modifier.gw2_force_team_desc',
        'Default': 'modifier.gw2_default',
        'Zombies': 'modifier.gw2_zombies',
        'Plants': 'modifier.gw2_plants',
        'Disable Backyard AI': 'modifier.gw2_disable_backyard_ai',
        'No AI spawns in the Backyard Battleground': 'modifier.gw2_disable_backyard_ai_desc',
        'Bots Per Team': 'modifier.gw2_bots_per_team',
        'Max AI bots on each team': 'modifier.gw2_bots_per_team_desc',
        'Plant AI Set': 'modifier.gw2_plant_ai_set',
        'Which set of plant bots to spawn': 'modifier.gw2_plant_ai_set_desc',
        'Zombie AI Set': 'modifier.gw2_zombie_ai_set',
        'Which set of zombie bots to spawn': 'modifier.gw2_zombie_ai_set_desc',
        'count': 'modifier.gw2_count_placeholder',
        'Character Restrictions': 'modifiers.char_restrictions_title',
        'Restrict which characters can be used': 'modifiers.char_restrictions_desc',
        'Restrict which classes can be used': 'modifiers.restrict_classes_desc',
        'Class Kill Switches': 'modifiers.class_kill_switches_title',
        'Prevent players from selecting these classes': 'modifiers.class_kill_switches_desc',
        'AI Spawn Restrictions': 'modifiers.ai_spawn_restrictions_title',
        'Disable specific AI classes from spawning': 'modifiers.ai_spawn_restrictions_desc',
        'All Playable': 'modifiers.all_playable',
        'All classes are playable.': 'modifiers.all_classes_playable',
        'All AI classes can spawn.': 'modifiers.all_ai_spawn',
        'All Characters': 'modifiers.all_characters',
        'Plants Only': 'modifiers.plants_only',
        'Zombies Only': 'modifiers.zombies_only',
        'Weekly Presets': 'modifiers.weekly_presets',
        'All characters are playable.': 'modifiers.all_chars_playable',
        'Raw Costume IDs': 'modifiers.raw_costume_ids',
        'Still editable manually if you want to paste a custom AvailableCostumes string.': 'modifiers.raw_costume_desc',
        'Only Plants': 'modifiers.only_plants',
        'Only Zombies': 'modifiers.only_zombies',
        'Half Health': 'modifier.bfn_half_health',
        'Everyone has reduced HP': 'modifier.bfn_half_health_desc',
        'Reduced gravity': 'modifier.bfn_low_gravity_desc',
        'Fast Reload': 'modifier.bfn_fast_reload',
        'Much faster ability cooldowns': 'modifier.bfn_fast_reload_desc',
        'Speed Boost': 'modifier.bfn_speed_boost',
        'Everyone moves faster': 'modifier.bfn_speed_boost_desc',
        'Random explosions': 'modifier.bfn_random_explosions',
        'Slow-mo on hit': 'modifier.bfn_slowmo_hit',
        'Countdown timers (timer doesn\'t reset on kill)': 'modifier.bfn_countdown_desc',
        'Death Bomb (Zombies)': 'modifier.bfn_death_bomb_zombies',
        'Zombies explode on death': 'modifier.bfn_zombies_explode_desc',
        'Death Bomb (Plants)': 'modifier.bfn_death_bomb_plants',
        'Plants explode on death': 'modifier.bfn_plants_explode_desc',
        'Fast Reload (Zombies)': 'modifier.bfn_fast_reload_zombies',
        'Fast cooldowns for zombies only': 'modifier.bfn_fast_cooldown_zombies_desc',
        'Fast Reload (Plants)': 'modifier.bfn_fast_reload_plants',
        'Fast cooldowns for plants only': 'modifier.bfn_fast_cooldown_plants_desc',
        'Half Health (Zombies)': 'modifier.bfn_half_health_zombies',
        'Reduced HP zombies only': 'modifier.bfn_half_health_zombies_desc',
        'Half Health (Plants)': 'modifier.bfn_half_health_plants',
        'Reduced HP plants only': 'modifier.bfn_half_health_plants_desc',
        'Speed Boost (Zombies)': 'modifier.bfn_speed_boost_zombies',
        'Speed boost zombies only': 'modifier.bfn_speed_boost_zombies_desc',
        'Speed Boost (Plants)': 'modifier.bfn_speed_boost_plants',
        'Speed boost plants only': 'modifier.bfn_speed_boost_plants_desc',
        'Random character every spawn': 'modifier.bfn_random_character_desc',
        'Mode Modifiers': 'modifier.bfn_mode_modifiers',
        'Special mode-specific tweaks': 'modifier.bfn_mode_modifiers_desc',
        'Satellite Takeover': 'modifier.bfn_satellite',
        'Lasers knock you back on capture points (Turf Takeover)': 'modifier.bfn_satellite_desc',
        'Suburbination Isolation': 'modifier.bfn_suburbination',
        'Only one active capture point at a time': 'modifier.bfn_suburbination_desc',
        'Weekly Event': 'modifier.bfn_weekly_event',
        'Enable special event mode variants': 'modifier.bfn_weekly_event_desc',
        'None': 'modifier.bfn_none',
        'Giddy Park / Hub': 'modifier.bfn_giddy_hub',
        'Social space settings': 'modifier.bfn_giddy_hub_desc',
        'No AI in Giddy Park': 'modifier.bfn_no_ai_giddy',
        'Disable bot spawns in the hub': 'modifier.bfn_no_ai_giddy_desc',
        'Force Season': 'modifier.bfn_force_season',
        'Force a specific Giddy Park seasonal theme': 'modifier.bfn_force_season_desc',
        'Default Day': 'modifier.bfn_default_day',
        'Default Night': 'modifier.bfn_default_night',
        'Lawn of Doom (Oct)': 'modifier.bfn_lawn_of_doom',
        'Food Fight (Nov)': 'modifier.bfn_food_fight',
        'Feastivus (Dec)': 'modifier.bfn_feastivus',
        'Snow Day (Jan)': 'modifier.bfn_snow_day',
        'Valenbrainz (Feb)': 'modifier.bfn_valenbrainz',
        'Luck of the Zombie (Mar)': 'modifier.bfn_luck_zombie',
        'Springening (Apr)': 'modifier.bfn_springening',
        'Birthdayz (May)': 'modifier.bfn_birthdayz',
        'Summer Nights (Jun)': 'modifier.bfn_summer_nights',
        'Summer Days (Jul)': 'modifier.bfn_summer_days',
        'Summer Nights Closing': 'modifier.bfn_summer_nights_closing',
        'Season 12 Placeholder': 'modifier.bfn_season12_placeholder',
        'Server & Match': 'modifier.bfn_server_match',
        'Match configuration': 'modifier.bfn_server_match_desc',
        'Pre-round Time': 'modifier.bfn_preround_time',
        'Seconds before match starts': 'modifier.bfn_preround_time_desc',
        'Min Players to Start': 'modifier.bfn_min_players',
        'Players needed before round begins': 'modifier.bfn_min_players_desc',
        'Bot behavior and composition': 'modifier.gw2_ai_bots_desc',
        'AI Backfill': 'modifier.bfn_ai_backfill',
        'Fill empty slots with AI bots': 'modifier.bfn_ai_backfill_desc',
        'Plant Bots': 'modifier.bfn_plant_bots',
        'Number of plant AI per team': 'modifier.bfn_plant_bots_desc',
        'Zombie Bots': 'modifier.bfn_zombie_bots',
        'Number of zombie AI per team': 'modifier.bfn_zombie_bots_desc',
        'Which group of plant bots spawn': 'modifier.bfn_plant_ai_set_desc',
        'Which group of zombie bots spawn': 'modifier.bfn_zombie_ai_set_desc',
        'Control which classes are playable and which AI spawn': 'modifiers.restrict_classes_desc',
        'Plants AI': 'modifier.bfn_plants_ai',
        'Zombies AI': 'modifier.bfn_zombies_ai',
        'Idle Timeout': 'modifier.idle_timeout',
        'Seconds before an idle player is kicked': 'modifier.idle_timeout_desc',
        'TKs Before Kick': 'modifier.team_kills_before_kick',
        'Team kills before auto-kick': 'modifier.team_kills_before_kick_desc',
        'seconds': 'modifier.seconds_placeholder',
        'kills': 'modifier.kills_placeholder',
        'Easy': 'modifier.difficulty_easy',
        'Normal': 'modifier.difficulty_normal',
        'Hard': 'modifier.difficulty_hard',
        'CRAZY': 'modifier.difficulty_crazy'
    };
    return keys[text] || '';
}

function modifierTextMarkup(text, extraAttributes) {
    const key = modifierTranslationKey(text);
    const attrs = extraAttributes || '';
    const safeText = escapeHtml(text || '');
    return key || attrs ? '<span' + (key ? ' data-i18n="' + key + '"' : '') + attrs + '>' + safeText + '</span>' : safeText;
}

function modifierTranslatedText(text) {
    const key = modifierTranslationKey(text);
    return key ? t(key) : text;
}

function buildModifierTitle(name, desc) {
    const nameKey = modifierTranslationKey(name);
    const descKey = modifierTranslationKey(desc);
    const safeName = nameKey ? '<span data-i18n="' + nameKey + '">' + escapeHtml(name || '') + '</span>' : escapeHtml(name || '');
    const safeDesc = escapeHtml(desc || '');
    const localizedDesc = descKey ? '<span class="mod-tooltip-bubble" data-i18n="' + descKey + '">' + safeDesc + '</span>' : '<span class="mod-tooltip-bubble">' + safeDesc + '</span>';
    if (!safeDesc) {
        return '<span class="mod-title-text">' + safeName + '</span>';
    }

    return '<span class="mod-title-text">' + safeName + '</span>'
        + '<span class="mod-tooltip" tabindex="0" aria-label="' + safeDesc + '"' + (descKey ? ' data-i18n-aria-label="' + descKey + '"' : '') + '>'
        + '<span class="mod-tooltip-icon">?</span>'
        + localizedDesc
        + '</span>';
}
