function plSetTod(selectId, value, btn) {
    const sel = document.getElementById(selectId);
    if (sel) sel.value = value;
    if (btn) {
        btn.closest('.segmented-control').querySelectorAll('.segmented-btn').forEach(b => {
            b.classList.toggle('active', b.getAttribute('data-value') === value);
        });
        btn.blur();
    }
}

function addPlaylistEntry() {
    const game = getGame();
    const data = GAME_DATA[game];
    const idx = plEntryCount++;
    const div = document.createElement('div');
    div.className = 'pl-entry';
    div.id = 'plEntry' + idx;

    const levelId = 'plLevel' + idx;
    const modeId = 'plMode' + idx;
    const todId = 'plTod' + idx;
    const modContainerId = 'plMods' + idx;

    // level options - use bare l.id so picker bg lookup works
    let levelOpts = '';
    const cats = {};
    data.levels.forEach(l => { if (!cats[l.cat]) cats[l.cat] = []; cats[l.cat].push(l); });
    for (const cat in cats) {
        levelOpts += '<optgroup label="' + cat + '">';
        cats[cat].forEach(l => {
            let optVal = (game === 'GW1' && l.variant !== undefined) ? l.id + '#' + l.variant : l.id;
            levelOpts += '<option value="' + optVal + '">' + l.name + '</option>';
        });
        levelOpts += '</optgroup>';
    }
    let modeOpts = '';
    const modeCats = {};
    data.modes.forEach(m => { if (!modeCats[m.cat]) modeCats[m.cat] = []; modeCats[m.cat].push(m); });
    for (const cat in modeCats) {
        modeOpts += '<optgroup label="' + cat + '">';
        modeCats[cat].forEach(m => { modeOpts += '<option value="' + m.id + '">' + m.name + '</option>'; });
        modeOpts += '</optgroup>';
    }

    let spSection = '';
    if (game === 'BFN') {
        let spOpts = data.startPoints.map(s => '<option value="' + s.id + '">' + s.name + '</option>').join('');
        spSection = '<div class="pl-field"><label class="field-label" data-i18n="mapmode.start_point_label">Start Point</label><select class="select-input select-input-sm" data-pl="startpoint">' + spOpts + '</select></div>';
    }

    const chevron = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"/></svg>';

    div.innerHTML = '<div class="pl-entry-header"><span class="pl-entry-num">#' + (idx + 1) + '</span><button class="btn btn-sm btn-danger" data-i18n="playlist.entry_remove" onclick="removePlaylistEntry(' + idx + ')">Remove</button></div>'
        + '<div class="pl-entry-fields">'
        + '<div class="pl-field"><label class="field-label" data-i18n="mapmode.level_label">Level</label>'
        + '<div class="smart-picker" data-picker-id="' + levelId + '">'
        + '<button type="button" class="smart-picker-trigger" id="' + levelId + 'Trigger" onclick="togglePicker(\'' + levelId + '\')">'
        + '<span id="' + levelId + 'TriggerText" data-i18n="mapmode.select_level">Select level</span>' + chevron + '</button>'
        + '<div class="smart-picker-panel" id="' + levelId + 'Panel">'
        + '<input type="text" id="' + levelId + 'Search" class="text-input picker-search" placeholder="Filter levels..." data-i18n-placeholder="mapmode.filter_levels" oninput="filterPickerOptions(\'' + levelId + '\')">'
        + '<div class="smart-picker-options" id="' + levelId + 'Options"></div></div></div>'
        + '<select id="' + levelId + '" class="select-input ui-hidden" data-pl="level">' + levelOpts + '</select></div>'
        + '<div class="pl-field"><label class="field-label" data-i18n="mapmode.mode_label">Game Mode</label>'
        + '<div class="smart-picker" data-picker-id="' + modeId + '">'
        + '<button type="button" class="smart-picker-trigger" id="' + modeId + 'Trigger" onclick="togglePicker(\'' + modeId + '\')">'
        + '<span id="' + modeId + 'TriggerText" data-i18n="mapmode.select_mode">Select game mode</span>' + chevron + '</button>'
        + '<div class="smart-picker-panel" id="' + modeId + 'Panel">'
        + '<input type="text" id="' + modeId + 'Search" class="text-input picker-search" placeholder="Filter modes..." data-i18n-placeholder="mapmode.filter_modes" oninput="filterPickerOptions(\'' + modeId + '\')">'
        + '<div class="smart-picker-options" id="' + modeId + 'Options"></div></div></div>'
        + '<select id="' + modeId + '" class="select-input ui-hidden" data-pl="mode">' + modeOpts + '</select></div>'
        + spSection
        + '<div class="pl-field"><label class="field-label" data-i18n="playlist.entry_tod_label">TOD</label>'
        + '<div class="segmented-control" data-select-target="' + todId + '">'
        + '<button type="button" class="segmented-btn active" data-value="" data-i18n="playlist.entry_tod_default" onclick="plSetTod(\'' + todId + '\',\'\',this)">Default</button>'
        + '<button type="button" class="segmented-btn" data-value="Day" onclick="plSetTod(\'' + todId + '\',\'Day\',this)" title="Day" data-i18n-title="mapmode.tod_day_title"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg></button>'
        + '<button type="button" class="segmented-btn" data-value="Night" onclick="plSetTod(\'' + todId + '\',\'Night\',this)" title="Night" data-i18n-title="mapmode.tod_night_title"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg></button>'
        + '</div>'
        + '<select id="' + todId + '" class="select-input ui-hidden" data-pl="tod"><option value="" data-i18n="playlist.entry_tod_default">Default</option><option value="Day" data-i18n="mapmode.tod_day_title">Day</option><option value="Night" data-i18n="mapmode.tod_night_title">Night</option></select></div>'
        + '<div class="pl-field full-width pl-mods-toggle"><button class="btn btn-sm btn-secondary" data-i18n="playlist.entry_game_modifiers_btn" onclick="this.nextElementSibling.style.display=this.nextElementSibling.style.display===\'none\'?\'\':\'none\'">Game Modifiers</button>'
        + '<div class="pl-mods-container" id="' + modContainerId + '" style="display:none;"></div></div>'
        + '<div class="pl-field full-width pl-loadscreen-toggle"><button class="btn btn-sm btn-secondary" data-i18n="playlist.entry_loadscreen_overrides_btn" onclick="this.nextElementSibling.style.display=this.nextElementSibling.style.display===\'none\'?\'\':\'none\'">Loadscreen Overrides</button>'
        + '<div class="pl-loadscreen-fields" style="display:none;">'
        + '<div class="pl-field"><label class="field-label" data-i18n="playlist.mode_name_override">Mode Name Override</label><input type="text" class="text-input text-input-sm" data-pl="ls_mode" placeholder="e.g. ID_MODENAME_TVM" data-i18n-placeholder="playlist.entry_mode_name_placeholder"></div>'
        + '<div class="pl-field"><label class="field-label" data-i18n="playlist.level_name_override">Level Name Override</label><input type="text" class="text-input text-input-sm" data-pl="ls_level" placeholder="e.g. ID_LEVEL_TC_TVM" data-i18n-placeholder="playlist.entry_level_name_placeholder"></div>'
        + '<div class="pl-field"><label class="field-label" data-i18n="playlist.desc_override">Description Override</label><input type="text" class="text-input text-input-sm" data-pl="ls_desc" placeholder="Optional" data-i18n-placeholder="playlist.entry_desc_placeholder"></div>'
        + '<div class="pl-field"><label class="field-label" data-i18n="playlist.asset_override">UI Asset Path Override</label><input type="text" class="text-input text-input-sm" data-pl="ls_asset" placeholder="e.g. _pvz/UI/Assets/LoadScreen_CP_Sasquatch" data-i18n-placeholder="playlist.entry_asset_placeholder"></div>'
        + '</div></div>'
        + '</div>';

    document.getElementById('plEntries').appendChild(div);

    // register and render smart pickers
    registerPicker(levelId, { type: 'level' });
    registerPicker(modeId, { type: 'mode' });
    renderPickerOptions(levelId);
    renderPickerOptions(modeId);
    updatePickerTrigger(levelId);
    updatePickerTrigger(modeId);

    // populate modifier toggles
    if (typeof populateInstanceModifiers === 'function') {
        populateInstanceModifiers(modContainerId, game);
    }
    if (typeof applyTranslationsTo === 'function') applyTranslationsTo(div);
}

// extract settings string from a playlist entry's modifier container
function getPlaylistEntrySettings(entry) {
    const modContainer = entry.querySelector('.pl-mods-container');
    if (!modContainer) return '';
    const parts = [];
    modContainer.querySelectorAll('.inst-mod-toggle').forEach(el => {
        const key = el.getAttribute('data-key');
        if (el.type === 'checkbox') {
            if (el.checked) parts.push(key + ' true');
        } else if (el.type === 'range') {
            const def = el.getAttribute('data-default');
            if (def === null || el.value !== def) parts.push(key + ' ' + el.value);
        } else if (el.tagName === 'SELECT') {
            if (el.value) parts.push(key + ' ' + el.value);
        } else {
            if (el.value) parts.push(key + ' ' + el.value);
        }
    });
    return parts.join('|');
}

// convert bare level id to full frostbite path for playlist json
function levelIdToPlaylistPath(levelId, game) {
    if (game === 'GW1') return levelId;
    return 'Levels/' + levelId + '/' + levelId;
}

function removePlaylistEntry(idx) {
    const el = document.getElementById('plEntry' + idx);
    if (el) el.remove();
}

function onPlModeChanged() {
    const mode = document.getElementById('plMode').value;
    document.getElementById('plOrderedSection').style.display = mode === 'ordered' ? '' : 'none';
    document.getElementById('plMixedSection').style.display = mode === 'mixed' ? '' : 'none';
}

function generatePlaylistJSON() {
    const mode = document.getElementById('plMode').value;
    const rounds = parseInt(document.getElementById('plRoundsPerSetup').value) || 1;
    const obj = { RoundsPerSetup: rounds, IsMixed: mode === 'mixed' };

    const gmo = document.getElementById('plGlobalModeName')?.value;
    const glo = document.getElementById('plGlobalLevelName')?.value;
    const gdo = document.getElementById('plGlobalDesc')?.value;
    const gao = document.getElementById('plGlobalAsset')?.value;
    if (gmo) obj.Loadscreen_GamemodeNameOverride = gmo;
    if (glo) obj.Loadscreen_LevelNameOverride = glo;
    if (gdo) obj.Loadscreen_LevelDescriptionOverride = gdo;
    if (gao) obj.Loadscreen_UIAssetPathOverride = gao;

    if (mode === 'ordered') {
        obj.PlaylistRotation = [];
        var currentGame = getGame();
        document.querySelectorAll('.pl-entry').forEach(entry => {
            const e = {};
            const get = s => entry.querySelector('[data-pl="' + s + '"]');
            if (get('level')) {
                let levelVal = get('level').value;
                let variant = '0';
                if (currentGame === 'GW1' && levelVal.includes('#')) {
                    const idx = levelVal.lastIndexOf('#');
                    variant = levelVal.substring(idx + 1);
                    levelVal = levelVal.substring(0, idx);
                }
                e.LevelName = levelIdToPlaylistPath(levelVal, currentGame);
                if (get('mode')) {
                    let modeVal = get('mode').value;
                    if (currentGame === 'GW1') {
                        modeVal = modeVal + variant;
                    }
                    e.GameMode = modeVal;
                }
            } else if (get('mode')) {
                e.GameMode = get('mode').value;
            }
            if (get('startpoint')?.value) e.StartPoint = get('startpoint').value;
            if (get('tod')?.value) e.TOD = get('tod').value;
            // build settings from modifier toggles
            var settingsStr = getPlaylistEntrySettings(entry);
            if (settingsStr) e.SettingsToApply = settingsStr;
            if (get('ls_mode')?.value) e.Loadscreen_GamemodeName = get('ls_mode').value;
            if (get('ls_level')?.value) e.Loadscreen_LevelName = get('ls_level').value;
            if (get('ls_desc')?.value) e.Loadscreen_LevelDescription = get('ls_desc').value;
            if (get('ls_asset')?.value) e.Loadscreen_UIAssetPath = get('ls_asset').value;
            obj.PlaylistRotation.push(e);
        });
    } else {
        const modes = document.getElementById('plMixedModes').value.split(',').map(s => s.trim()).filter(Boolean);
        const levels = document.getElementById('plMixedLevels').value.split(',').map(s => s.trim()).filter(Boolean);
        obj.AvailableModes = modes;
        obj.AvailableLevelsForModes = {};
        modes.forEach(m => { obj.AvailableLevelsForModes[m] = levels; });
        const todText = document.getElementById('plMixedTOD')?.value?.trim();
        if (todText) {
            try { obj.AvailableTODForLevels = JSON.parse(todText); } catch(e) {}
        }
    }

    document.getElementById('plOutput').value = JSON.stringify(obj, null, 2);
}

var playlistDialogAction = null;

function copyPlaylistJSON() {
    const text = document.getElementById('plOutput').value;
    if (text) { navigator.clipboard.writeText(text); showStatus(t('playlist.copied'), 'success'); }
}

// Manage playlist JSON files in the selected game's Playlists folder.
function populatePlaylistFileSelect(files) {
    const sel = document.getElementById('plFileSelect');
    if (!sel) return;
    const previous = sel.value;
    sel.innerHTML = '';
    const emptyOption = document.createElement('option');
    emptyOption.value = '';
    emptyOption.setAttribute('data-i18n', 'playlist.new_playlist');
    emptyOption.textContent = t('playlist.new_playlist');
    sel.appendChild(emptyOption);
    (files || []).forEach(function (file) {
        const option = document.createElement('option');
        option.value = file;
        option.textContent = file;
        sel.appendChild(option);
    });
    if (previous && Array.from(sel.options).some(option => option.value === previous)) sel.value = previous;
}

function promptSavePlaylist() {
    generatePlaylistJSON();
    const selectedName = document.getElementById('plFileSelect')?.value || '';
    playlistDialogAction = { type: 'save' };
    document.getElementById('playlistDialogTitle').textContent = t('playlist.save_prompt_title');
    document.getElementById('playlistDialogBody').textContent = t('playlist.save_filename_label');
    document.getElementById('playlistDialogInputWrap').style.display = '';
    document.getElementById('playlistDialogCancel').style.display = '';
    const input = document.getElementById('playlistDialogInput');
    input.value = selectedName || 'MyPlaylist.json';
    const modal = document.getElementById('playlistActionModal');
    modal.style.display = 'flex';
    input.focus();
}

function loadSelectedPlaylist() {
    const name = document.getElementById('plFileSelect')?.value || '';
    if (!name) {
        clearPlaylistBuilder();
        return;
    }
    send('loadPlaylist', { name: name });
}

function deleteSelectedPlaylist() {
    const name = document.getElementById('plFileSelect')?.value || '';
    if (!name) return;
    playlistDialogAction = { type: 'delete', name: name };
    document.getElementById('playlistDialogTitle').textContent = t('playlist.delete_confirm_title');
    document.getElementById('playlistDialogBody').textContent = t('playlist.delete_confirm_body', { name: name });
    document.getElementById('playlistDialogInputWrap').style.display = 'none';
    document.getElementById('playlistDialogCancel').style.display = '';
    document.getElementById('playlistActionModal').style.display = 'flex';
}

function closePlaylistDialog() {
    document.getElementById('playlistActionModal').style.display = 'none';
    playlistDialogAction = null;
}

function confirmPlaylistDialog() {
    const action = playlistDialogAction;
    if (!action) return;
    if (action.type === 'save') {
        const name = document.getElementById('playlistDialogInput').value.trim();
        if (!name) return;
        send('savePlaylist', { name: name, content: document.getElementById('plOutput').value });
    } else if (action.type === 'delete') {
        send('deletePlaylist', { name: action.name });
    }
    closePlaylistDialog();
}

function onPlaylistSaved(data) {
    if (!data.ok) {
        showStatus(t('playlist.save_failed', { error: data.error || '' }), 'error');
        return;
    }
    const sel = document.getElementById('plFileSelect');
    if (sel && data.name) {
        if (!Array.from(sel.options).some(option => option.value === data.name)) {
            const option = document.createElement('option');
            option.value = data.name;
            option.textContent = data.name;
            sel.appendChild(option);
        }
        sel.value = data.name;
    }
    showStatus(t('playlist.saved', { name: data.name || '' }), 'success');
}

function onPlaylistLoaded(data) {
    if (!data.ok) {
        showStatus(t('playlist.load_failed', { error: data.error || '' }), 'error');
        return;
    }
    try {
        const playlist = JSON.parse(data.content);
        importPlaylistJSON(playlist);
        document.getElementById('plOutput').value = JSON.stringify(playlist, null, 2);
        showStatus(t('playlist.loaded', { name: data.name || '' }), 'success');
    } catch (error) {
        showStatus(t('playlist.invalid_json'), 'error');
    }
}

function onPlaylistDeleted(data) {
    if (!data.ok) {
        showStatus(t('playlist.delete_failed', { error: data.error || '' }), 'error');
        return;
    }
    const sel = document.getElementById('plFileSelect');
    if (sel) sel.value = '';
    showStatus(t('playlist.deleted', { name: data.name || '' }), 'success');
}

function clearPlaylistBuilder() {
    document.getElementById('plEntries').innerHTML = '';
    plEntryCount = 0;
    document.getElementById('plRoundsPerSetup').value = '1';
    document.getElementById('plMode').value = 'ordered';
    onPlModeChanged();
    document.getElementById('plMixedModes').value = '';
    document.getElementById('plMixedLevels').value = '';
    const tod = document.getElementById('plMixedTOD');
    if (tod) tod.value = '';
    ['plGlobalModeName', 'plGlobalLevelName', 'plGlobalDesc', 'plGlobalAsset'].forEach(function (id) {
        const input = document.getElementById(id);
        if (input) input.value = '';
    });
    document.getElementById('plOutput').value = '';
}

function importPlaylistJSON(playlist) {
    clearPlaylistBuilder();
    if (playlist.RoundsPerSetup) document.getElementById('plRoundsPerSetup').value = playlist.RoundsPerSetup;
    if (playlist.Loadscreen_GamemodeNameOverride) document.getElementById('plGlobalModeName').value = playlist.Loadscreen_GamemodeNameOverride;
    if (playlist.Loadscreen_LevelNameOverride) document.getElementById('plGlobalLevelName').value = playlist.Loadscreen_LevelNameOverride;
    if (playlist.Loadscreen_LevelDescriptionOverride) document.getElementById('plGlobalDesc').value = playlist.Loadscreen_LevelDescriptionOverride;
    if (playlist.Loadscreen_UIAssetPathOverride) document.getElementById('plGlobalAsset').value = playlist.Loadscreen_UIAssetPathOverride;

    if (playlist.IsMixed) {
        document.getElementById('plMode').value = 'mixed';
        onPlModeChanged();
        if (playlist.AvailableModes) document.getElementById('plMixedModes').value = playlist.AvailableModes.join(', ');
        if (playlist.AvailableLevelsForModes) {
            const levels = [];
            Object.values(playlist.AvailableLevelsForModes).forEach(function (items) {
                (items || []).forEach(function (level) { if (!levels.includes(level)) levels.push(level); });
            });
            document.getElementById('plMixedLevels').value = levels.join(', ');
        }
        const tod = document.getElementById('plMixedTOD');
        if (tod && playlist.AvailableTODForLevels) tod.value = JSON.stringify(playlist.AvailableTODForLevels, null, 2);
        return;
    }

    document.getElementById('plMode').value = 'ordered';
    onPlModeChanged();
    (playlist.PlaylistRotation || []).forEach(function (entry) {
        addPlaylistEntry();
        const entryEl = document.getElementById('plEntry' + (plEntryCount - 1));
        if (!entryEl) return;
        const get = field => entryEl.querySelector('[data-pl="' + field + '"]');
        if (entry.LevelName && get('level')) {
            const pathParts = entry.LevelName.split('/');
            const levelId = pathParts[pathParts.length - 1] || pathParts[pathParts.length - 2] || entry.LevelName;
            const levelSelect = get('level');
            if (levelSelect.querySelector('option[value="' + levelId + '"]')) levelSelect.value = levelId;
            if (typeof updatePickerTrigger === 'function') updatePickerTrigger(levelSelect.id);
        }
        if (entry.GameMode && get('mode')) {
            get('mode').value = entry.GameMode;
            if (typeof updatePickerTrigger === 'function') updatePickerTrigger(get('mode').id);
        }
        if (entry.StartPoint && get('startpoint')) get('startpoint').value = entry.StartPoint;
        if (entry.TOD && get('tod')) {
            get('tod').value = entry.TOD;
            const control = entryEl.querySelector('.segmented-control');
            if (control) control.querySelectorAll('.segmented-btn').forEach(function (button) {
                button.classList.toggle('active', button.getAttribute('data-value') === entry.TOD);
            });
        }
        if (entry.Loadscreen_GamemodeName && get('ls_mode')) get('ls_mode').value = entry.Loadscreen_GamemodeName;
        if (entry.Loadscreen_LevelName && get('ls_level')) get('ls_level').value = entry.Loadscreen_LevelName;
        if (entry.Loadscreen_LevelDescription && get('ls_desc')) get('ls_desc').value = entry.Loadscreen_LevelDescription;
        if (entry.Loadscreen_UIAssetPath && get('ls_asset')) get('ls_asset').value = entry.Loadscreen_UIAssetPath;
    });
}
