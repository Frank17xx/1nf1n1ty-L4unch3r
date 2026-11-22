function setGameDir(path) {
    const d = document.getElementById('gameDirDisplay');
    if (path) {
        d.textContent = path;
        d.title = path;
        d.removeAttribute('data-i18n');
        d.removeAttribute('data-i18n-title');
    } else {
        d.setAttribute('data-i18n', 'sidebar.no_dir');
        d.setAttribute('data-i18n-title', 'sidebar.no_dir');
        d.textContent = typeof t === 'function' ? t('sidebar.no_dir') : 'No directory set';
        d.title = d.textContent;
    }
}
function selectGameDirectory() { send('selectGameDir', {}); }
function autoFindDirectory() { send('autoFindDir', {}); }

document.getElementById('useModsCheckbox').addEventListener('change', function () {
    document.getElementById('modPackSelect').disabled = !this.checked;
    document.getElementById('modPackPickerTrigger').disabled = !this.checked;
    if (!this.checked) closeModPackPicker();
    if (this.checked) send('getModPacks', {});
    updateModStatusPill();
});

function updateModStatusPill() {
    var checkbox = document.getElementById('useModsCheckbox');
    var pill = document.getElementById('modStatusPill');
    var label = document.getElementById('modStatusLabel');
    if (!checkbox || !pill || !label) return;
    var modsOn = checkbox.checked;
    pill.classList.toggle('mods-on', modsOn);
    var key = modsOn ? 'sidebar.mods_enabled' : 'sidebar.vanilla';
    label.setAttribute('data-i18n', key);
    var text = typeof t === 'function' ? t(key) : key;
    label.textContent = text === key ? (modsOn ? 'Mods Enabled' : 'Vanilla') : text;
}

updateModStatusPill();

function renderModPackPicker() {
    const select = document.getElementById('modPackSelect');
    const menu = document.getElementById('modPackPickerMenu');
    const label = document.getElementById('modPackPickerLabel');
    if (!select || !menu || !label) return;

    const selected = select.options[select.selectedIndex] || select.options[0];
    label.textContent = selected?.textContent || '';
    menu.innerHTML = '';

    Array.from(select.options).forEach(function (option) {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'modpack-picker-option' + (option.value === select.value ? ' selected' : '');
        item.setAttribute('role', 'option');
        item.setAttribute('aria-selected', option.value === select.value ? 'true' : 'false');
        item.disabled = option.disabled;
        item.textContent = option.textContent;
        item.addEventListener('click', function () {
            select.value = option.value;
            renderModPackPicker();
            closeModPackPicker();
        });
        menu.appendChild(item);
    });
}

function toggleModPackPicker() {
    const picker = document.getElementById('modPackPicker');
    if (!picker || document.getElementById('modPackPickerTrigger').disabled) return;
    const open = picker.classList.toggle('open');
    document.getElementById('modPackPickerTrigger').setAttribute('aria-expanded', open ? 'true' : 'false');
}

function closeModPackPicker() {
    const picker = document.getElementById('modPackPicker');
    if (!picker) return;
    picker.classList.remove('open');
    document.getElementById('modPackPickerTrigger')?.setAttribute('aria-expanded', 'false');
}

document.addEventListener('pointerdown', function (event) {
    const picker = document.getElementById('modPackPicker');
    if (picker && !picker.contains(event.target)) closeModPackPicker();
});
document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') closeModPackPicker();
});

function togglePlaylist() {
    const checked = document.getElementById('usePlaylist').checked;
    document.getElementById('playlistSelect').disabled = !checked;
    const trigger = document.getElementById('playlistSelectTrigger');
    if (trigger) trigger.disabled = !checked;
    if (checked) send('getPlaylists', {});
}

function joinServer() {
    // if the selected browser server has a password and none was entered, prompt
    if (typeof selectedBrowserKey !== 'undefined' && selectedBrowserKey) {
        var srv = typeof findBrowserServer === 'function' ? findBrowserServer(selectedBrowserKey) : null;
        if (srv && srv.hasPassword && !document.getElementById('serverPassword').value) {
            showPasswordModal(selectedBrowserKey);
            return;
        }
    }
    parseRelayLink('join');
    const joinMode = document.getElementById('joinRelayMode').value;
    const serverIPVal = joinMode === 'Relay' ? '' : document.getElementById('serverIP').value;
    // include gamePort from cache if we have it, so the launcher can pass the right port
    var cachedStatus = typeof serverStatusCache !== 'undefined' ? serverStatusCache[serverIPVal] : null;
    var gamePort = cachedStatus && cachedStatus.gamePort ? cachedStatus.gamePort : 0;
    // also check gamePort stashed from browser click (cache key includes side channel port, IP field doesn't)
    if (!gamePort && typeof window._selectedBrowserGamePort !== 'undefined' && window._selectedBrowserGamePort)
        gamePort = window._selectedBrowserGamePort;
    send('join', {
        username: document.getElementById('username').value,
        serverIP: serverIPVal,
        gamePort: gamePort,
        joinConnectionMode: joinMode,
        joinRelayPreset: document.getElementById('joinRelayPreset').value,
        joinRelayAddress: document.getElementById('joinRelayAddress').value,
        joinRelayKey: document.getElementById('joinRelayKey').value,
        serverPassword: document.getElementById('serverPassword').value,
        fov: document.getElementById('fov').value,
        additionalArgs: document.getElementById('additionalArgs').value,
        useMods: document.getElementById('useModsCheckbox').checked,
        modPack: document.getElementById('modPackSelect').value,
        game: getGame()
    });
}

function getLoadscreenOverrides() {
    if (getGame() !== 'GW2') return {};
    const levelId = document.getElementById('levelPicker').value;
    const modeId = document.getElementById('modePicker').value;
    const key = levelId + '+' + modeId;
    return GW2_LOADSCREEN_OVERRIDES[key] || {};
}

function startServer() {
    // if EU relay is on, get a fresh lease first then start
    var euRelay = document.getElementById('hostUseEuRelay');
    if (euRelay && euRelay.checked) {
        requestRelayLeaseAndStart();
        return;
    }
    doStartServer();
}

function doStartServer() {
    const argsField = document.getElementById('serverArgsPreview');
    const serverArgs = argsField ? argsField.value : '';
    const lsOverrides = getLoadscreenOverrides();
    send('startServer', {
        deviceIP: document.getElementById('deviceIP').value,
        hostConnectionMode: document.getElementById('hostRelayMode').value,
        hostRelayPreset: document.getElementById('hostRelayPreset').value,
        hostRelayAddress: document.getElementById('hostRelayAddress').value,
        hostRelayKey: document.getElementById('hostRelayKey').value,
        hostRelayServerName: document.getElementById('hostRelayServerName').value,
        hostRelayJoinLink: document.getElementById('hostRelayJoinLink').value,
        hostRelayCode: document.getElementById('hostRelayCode').value,
        level: document.getElementById('level').value,
        inclusion: document.getElementById('inclusion').value,
        startPoint: document.getElementById('startPoint').value,
        dedicatedPassword: document.getElementById('dedicatedPassword').value,
        playerCount: document.getElementById('playerCount').value,
        usePlaylist: document.getElementById('usePlaylist').checked,
        playlist: document.getElementById('playlistSelect').value,
        allowAIBackfill: document.getElementById('allowAIBackfill').checked,
        serverAdditionalArgs: serverArgs,
        useMods: document.getElementById('useModsCheckbox').checked,
        modPack: document.getElementById('modPackSelect').value,
        game: getGame(),
        serverName: getMotdRaw(),
        serverIcon: document.getElementById('serverIconData').value,
        listedInBrowser: document.getElementById('listedInBrowser').checked,
        blockIdNames: document.getElementById('blockIdNames').checked,
        modpackUrl: document.getElementById('modpackUrl').value,
        loadScreenGameMode: lsOverrides.mode || '',
        loadScreenLevelName: lsOverrides.name || '',
        loadScreenLevelDescription: lsOverrides.desc || '',
        loadScreenUIAssetPath: lsOverrides.asset || ''
    });
}

function loadUserData(data) {
    if (data.game) {
        isApplyingBackendState = true;
        selectGame(data.game);
        isApplyingBackendState = false;
    }
    if (data.detectedDeviceIP !== undefined) {
        detectedDeviceIP = data.detectedDeviceIP || '';
    }
    if (data.username !== undefined) {
        document.getElementById('username').value = data.username;
    }
    if (typeof window.initializeProfileSettings === 'function') window.initializeProfileSettings(data);
    if (typeof applyPersistedColorTheme === 'function') {
        applyPersistedColorTheme(data.colorTheme || document.body.dataset.colorTheme || 'vortex');
    }
    if (data.language) {
        window._requestedI18nLang = data.language;
        try { localStorage.setItem('cypress_lang', data.language); } catch (e) { }
        const languageSelect = document.getElementById('languageSelect');
        if (languageSelect && languageSelect.options.length) {
            languageSelect.value = data.language;
            if (typeof renderPickerOptions === 'function') renderPickerOptions('languageSelect');
        }
        send('getTranslations', { lang: data.language });
    }
    if (data.serverIP !== undefined) document.getElementById('serverIP').value = data.serverIP;
    // Start on Direct / VPN each time the launcher opens. Relay remains available
    // as an explicit per-session choice from the Join screen.
    document.getElementById('joinRelayMode').value = 'Direct';
    if (data.joinRelayPreset !== undefined) document.getElementById('joinRelayPreset').value = data.joinRelayPreset;
    if (data.joinRelayAddress !== undefined) document.getElementById('joinRelayAddress').value = data.joinRelayAddress;
    if (data.joinRelayKey !== undefined) document.getElementById('joinRelayKey').value = data.joinRelayKey;
    if (data.serverPassword !== undefined) document.getElementById('serverPassword').value = data.serverPassword;
    if (data.additionalArgs !== undefined) document.getElementById('additionalArgs').value = data.additionalArgs;
    if (data.gameDir) setGameDir(data.gameDir);
    if (data.deviceIP !== undefined) document.getElementById('deviceIP').value = data.deviceIP;
    if (data.hostConnectionMode !== undefined) {
        document.getElementById('hostRelayMode').value = normalizeConnectionMode(data.hostConnectionMode);
        var isRelay = normalizeConnectionMode(data.hostConnectionMode) === 'Relay';
        var euToggle = document.getElementById('hostUseEuRelay');
        if (euToggle) euToggle.checked = isRelay;
    }
    if (data.hostRelayPreset !== undefined) document.getElementById('hostRelayPreset').value = data.hostRelayPreset;
    if (data.hostRelayAddress !== undefined) document.getElementById('hostRelayAddress').value = data.hostRelayAddress;
    if (data.hostRelayKey !== undefined) document.getElementById('hostRelayKey').value = data.hostRelayKey;
    if (data.hostRelayServerName !== undefined) document.getElementById('hostRelayServerName').value = data.hostRelayServerName;
    if (data.hostRelayJoinLink !== undefined) document.getElementById('hostRelayJoinLink').value = data.hostRelayJoinLink;
    if (data.hostRelayCode !== undefined) {
        document.getElementById('hostRelayCode').value = data.hostRelayCode;
        if (data.hostRelayCode) {
            var codeVal = document.getElementById('hostRelayCodeValue');
            if (codeVal) codeVal.textContent = data.hostRelayCode;
            var codeDisp = document.getElementById('hostRelayCodeDisplay');
            if (codeDisp) codeDisp.style.display = '';
        }
    }
    if (data.dedicatedPassword !== undefined) document.getElementById('dedicatedPassword').value = data.dedicatedPassword;
    if (data.listedInBrowser !== undefined) document.getElementById('listedInBrowser').checked = data.listedInBrowser;
    if (data.playerCount !== undefined) document.getElementById('playerCount').value = data.playerCount;
    if (data.fov !== undefined) {
        document.getElementById('fov').value = data.fov;
        if (typeof syncFovControls === 'function') syncFovControls(data.fov);
    }
    if (data.level) {
        let levelPickerVal = data.level;
        // GW1: saved level IDs don't include variant suffix, find matching option
        if (getGame() === 'GW1') {
            const el = document.getElementById('levelPicker');
            const match = el ? Array.from(el.options).find(o => o.value === data.level || o.value.startsWith(data.level + '#')) : null;
            if (match) levelPickerVal = match.value;
        }
        setSelectValue('levelPicker', levelPickerVal);
        document.getElementById('level').value = data.level;
    }
    if (data.inclusion) {
        document.getElementById('inclusion').value = data.inclusion;
        const inclusionParts = parseInclusionValue(data.inclusion);
        let modeVal = inclusionParts.GameMode || '';
        // GW1: strip variant suffix (trailing digit) from mode ID for the picker
        if (getGame() === 'GW1' && modeVal && /\d$/.test(modeVal)) {
            modeVal = modeVal.replace(/\d+$/, '');
        }
        setSelectValue('modePicker', modeVal);
        setSelectValue('todPicker', inclusionParts.TOD);
        setSelectValue('hostedModePicker', inclusionParts.HostedMode);
    }
    if (data.startPoint) {
        document.getElementById('startPoint').value = data.startPoint;
        setSelectValue('startPointPicker', data.startPoint);
    }
    if (data.serverName !== undefined) setMotdRaw(data.serverName);
    if (data.modpackUrl !== undefined) document.getElementById('modpackUrl').value = data.modpackUrl;
    if (data.serverIcon) {
        document.getElementById('serverIconData').value = data.serverIcon;
        document.getElementById('serverIconPreview').innerHTML = '<img src="data:image/jpeg;base64,' + data.serverIcon + '" alt="Server Icon" draggable="false">';
        document.getElementById('clearIconBtn').style.display = '';
    }
    if (typeof updateProfileWidget === 'function') updateProfileWidget();
    if (data.serverList && typeof setServerList === 'function') {
        setServerList(data.serverList);
        if (typeof pingAllServers === 'function') pingAllServers();
    }

    syncPickerCompatibility();
    onInclusionChanged();
    syncSegmentedGroup('todPicker');
    syncSegmentedGroup('hostedModePicker');
    syncRelayUi('join');
    syncRelayUi('host');
    updateDetectedDeviceIpNote();
}

function showStatus(text, level) {
    const el = document.getElementById('gameStatus');
    text = translateStatusMessage(text);
    document.getElementById('gameStatusText').textContent = text;
    el.className = 'game-status ' + level;
    el.style.display = '';
    clearTimeout(el._t);
    el._t = setTimeout(() => el.style.display = 'none', 8000);
}

function translateStatusMessage(message) {
    if (typeof message !== 'string' || typeof t !== 'function') return message;
    if (message.startsWith('i18n:')) {
        const separator = message.indexOf('|');
        const key = message.slice(5, separator < 0 ? undefined : separator);
        const value = separator < 0 ? '' : message.slice(separator + 1);
        const variable = key === 'status.server_dll_not_found' ? 'dll'
            : key === 'status.game_launched' ? 'pid'
            : key === 'status.identity_game_entitlement_missing' ? 'game'
            : 'code';
        return t(key, { [variable]: value });
    }

    const exactMessages = {
        'Invalid link.': 'status.invalid_link',
        'Only http/https links are allowed.': 'status.https_only',
        'Could not automatically find directory': 'status.could_not_find_dir',
        'Game directory not set.': 'status.game_directory_not_set',
        'Must enter a server address.': 'status.server_address_required',
        'Username cannot be empty.': 'status.username_empty',
        'Username must be at least 3 characters.': 'status.username_too_short',
        'Username cannot be longer than 32 characters.': 'status.username_too_long',
        'Could not determine a local IPv4 automatically. Enter a bind address manually.': 'status.bind_address_required',
        'Level not set.': 'status.level_not_set',
        "Level's Inclusion not set.": 'status.level_inclusion_not_set',
        'Game executable not found.': 'status.game_executable_not_found',
        'Could not get info from instance': 'status.instance_info_failed',
        'Instance already tracked': 'status.instance_already_tracked',
        'Failed to connect to instance': 'status.instance_connect_failed',
        'Relay address must be a valid host or host:port.': 'status.relay_address_invalid',
        'Relay key is required for multi-server relay mode.': 'status.relay_key_required',
        'Relay address must be set before requesting a relay lease.': 'status.relay_address_required',
        'Relay lease ready.': 'status.relay_lease_ready',
        'Not logged in as global moderator': 'status.global_moderator_login_required',
        'No player specified': 'status.player_required',
        'Parsed legacy join link.': 'status.legacy_link_parsed',
        'Could not parse relay link.': 'status.relay_link_invalid',
        'Enter a relay code first.': 'status.relay_code_required',
        'Unknown relay code.': 'status.relay_code_unknown',
        'Relay code copied!': 'status.relay_code_copied',
        'Getting relay lease...': 'status.relay_lease_requesting',
        'Copied to clipboard!': 'status.copied_to_clipboard',
        'On Linux, set the game directory by editing launcherdata.json in your Infinity appdata folder, or use auto-find.': 'status.linux_game_directory_hint'
    };
    if (exactMessages[message]) return t(exactMessages[message]);

    let match = message.match(/^Game exited with code (.+)$/i);
    if (match) return t('status.game_exited', { code: match[1] });
    match = message.match(/^Found directory for ([^:]+): (.+)$/);
    if (match) return t('status.game_directory_found', { game: match[1], path: match[2] });
    match = message.match(/^Attached to external (server|client) \(PID (\d+)\)$/i);
    if (match) return t('status.instance_attached', { kind: t(match[1].toLowerCase() === 'server' ? 'instances.type_server' : 'instances.type_client'), pid: match[2] });
    match = message.match(/^Detached from instance \(PID (\d+)\)$/i);
    if (match) return t('status.instance_detached', { pid: match[1] });
    match = message.match(/^Selected folder does not contain (.+)$/);
    if (match) return t('status.game_folder_invalid', { executable: match[1] });
    match = message.match(/^Failed to (?:open browser|attach|copy DLL|launch|request relay lease):?\s*(.*)$/i);
    if (match) {
        const prefix = message.match(/^Failed to (open browser|attach|copy DLL|launch|request relay lease)/i)[1].toLowerCase();
        const keys = { 'open browser': 'status.open_browser_failed', 'attach': 'status.instance_attach_failed', 'copy dll': 'status.dll_copy_failed', 'launch': 'status.game_launch_failed', 'request relay lease': 'status.relay_lease_failed' };
        return t(keys[prefix], { detail: match[1] });
    }
    match = message.match(/^Globally banned (.+)$/);
    if (match) return t('status.player_global_banned', { name: match[1] });
    match = message.match(/^Global ban failed:\s*(.*)$/i);
    if (match) return t('status.global_ban_failed', { detail: match[1] });
    match = message.match(/^Relay API request failed:\s*(.*)$/i);
    if (match) return t('status.relay_api_failed', { detail: match[1] });
    match = message.match(/^No HWID data available for (.+) - they may not have a side-channel connection$/i);
    if (match) return t('status.player_hwid_unavailable', { name: match[1] });
    match = message.match(/^Exception checking executable:\s*(.*)$/i);
    if (match) return t('status.executable_check_failed', { detail: match[1] });
    match = message.match(/^No se pudo guardar el tema:\s*(.*)$/i);
    if (match) return t('status.theme_save_failed', { detail: match[1] });
    match = message.match(/^Error:\s*(.*)$/i);
    if (match) return t('status.generic_error', { detail: match[1] });
    match = message.match(/^JS Error:\s*(.*)$/i);
    if (match) return t('status.js_error', { detail: match[1] });
    return message;
}

function localizeRuntimeLogMessage(message) {
    let text = String(message || '');
    if (typeof t !== 'function') return text;

    const fixedMessages = {
        'Initialized Game Hooks': 'runtime.initialized_game_hooks',
        'Initialized Patches': 'runtime.initialized_patches',
        'Initializing Config': 'runtime.initializing_config',
        'Applied commandline': 'runtime.applied_commandline',
        'Applied command line': 'runtime.applied_commandline',
        'Set Online.Backend = Backend_Peer (direct write)': 'runtime.backend_peer_direct',
        'WSAStartup Success!': 'runtime.wsa_success',
        'EnginePeer::init -> using Server (Clientbound) socket manager': 'runtime.enginepeer_using_server',
        'EnginePeer::init -> using Client (Serverbound) socket manager': 'runtime.enginepeer_using_client',
        'Initialized Dedicated Server': 'runtime.initialized_dedicated_server',
        'SideChannel: Failed to fetch master pubkey, identity verification disabled': 'runtime.sidechannel_master_pubkey_unavailable',
        'SideChannel: Failed to parse master pubkey response': 'runtime.sidechannel_master_pubkey_invalid'
    };
    Object.keys(fixedMessages).forEach(function(source) {
        if (text.includes(source)) text = text.replaceAll(source, t(fixedMessages[source]));
    });

    const dynamicMessages = [
        { pattern: /Initializing (GW1|GW2|BFN) \(Infinity (?:version|versi[oó]n) ([^\r\n]*?)\)(?=\u001b|$)/g, key: 'runtime.initializing_game_version', vars: ['game', 'version'] },
        { pattern: /Applied (GW1|GW2|BFN) dedicated server settings/g, key: 'runtime.applied_dedicated_settings', vars: ['game'] },
        { pattern: /SideChannel: Server listening on port (\d+)/g, key: 'runtime.sidechannel_listening', vars: ['port'] },
        { pattern: /SideChannel: Client listen(?:er)? on port (\d+)/g, key: 'runtime.sidechannel_client_listening', vars: ['port'] },
        { pattern: /SideChannel: Connected to ([0-9a-fA-F:.]+):(\d+)/g, key: 'runtime.sidechannel_connected', vars: ['address', 'port'] },
        { pattern: /SideChannel: Connected to ([^\s:]+):(\d+)/g, key: 'runtime.sidechannel_connected', vars: ['address', 'port'] },
        { pattern: /SideChannel: Sending auth with JWT \((\d+) chars\)/g, key: 'runtime.sidechannel_sending_auth_jwt', vars: ['chars'] },
        { pattern: /SideChannel: Connect to ([0-9a-fA-F:.]+):(\d+) failed \((\d+)\)/g, key: 'runtime.sidechannel_connect_failed', vars: ['address', 'port', 'code'] },
        { pattern: /SideChannel: Disconnected from server/g, key: 'runtime.sidechannel_disconnected_server', vars: [] },
        { pattern: /GameRelay: bridge on ([0-9a-fA-F:.]+):(\d+)/g, key: 'runtime.gamerelay_bridge', vars: ['address', 'port'] },
        { pattern: /Proxy address resolved: ([^\s]+) -> ([0-9a-fA-F:.]+):(\d+)/g, key: 'runtime.proxy_address_resolved', vars: ['source', 'address', 'port'] },
        { pattern: /GameRelay: connected to ([^\s:]+):(\d+)/g, key: 'runtime.gamerelay_connected', vars: ['address', 'port'] },
        { pattern: /GameRelayBridge: learned game addr ([0-9a-fA-F:.]+):(\d+)/g, key: 'runtime.gamerelay_game_address', vars: ['address', 'port'] },
        { pattern: /SideChannel: Responded to auth challenge/g, key: 'runtime.sidechannel_auth_challenge', vars: [] },
        { pattern: /SideChannel: (.+?) disconnected/g, key: 'runtime.sidechannel_player_disconnected', vars: ['name'] },
        { pattern: /SideChannel: (.+?) authenticated(?! \(HWID: [^)]+\))/g, key: 'runtime.sidechannel_player_authenticated_simple', vars: ['name'] },
        { pattern: /SideChannel: (.+?) authenticated \(HWID: ([^)]+)\)/g, key: 'runtime.sidechannel_player_authenticated', vars: ['name', 'hwid'] },
        { pattern: /SideChannel: Authenticated \(moderator\)/g, key: 'runtime.sidechannel_authenticated_moderator', vars: [] },
        { pattern: /SideChannel: Authenticated/g, key: 'runtime.sidechannel_authenticated', vars: [] },
        { pattern: /\[(?:Id|ID): (\d+)\] (.+?) has joined the server/g, key: 'runtime.player_joined', vars: ['id', 'name'] },
        { pattern: /SideChannel: Wrote discovery file ([^\u001b\r\n]+)/g, key: 'runtime.sidechannel_discovery', vars: ['path'] },
        { pattern: /EnginePeer::init address=([0-9a-fA-F.:]+)/g, key: 'runtime.enginepeer_init_address', vars: ['address'] },
        { pattern: /EnginePeer::init -> overriding server port to ([0-9a-fA-F.:]+)/g, key: 'runtime.enginepeer_override_server_port', vars: ['address'] },
        { pattern: /EnginePeer::init -> overriding client port to ([0-9a-fA-F.:]+)/g, key: 'runtime.enginepeer_override_client_port', vars: ['address'] },
        { pattern: /SocketManager listening on ([0-9a-fA-F.:]+)/g, key: 'runtime.socketmanager_listening', vars: ['address'] }
    ];
    dynamicMessages.forEach(function(item) {
        text = text.replace(item.pattern, function() {
            const args = Array.prototype.slice.call(arguments, 1, -2);
            const vars = {};
            item.vars.forEach(function(name, index) { vars[name] = args[index] || ''; });
            return t(item.key, vars);
        });
    });
    text = text.replace(/Game launched \(PID (\d+)\)/g, function(_, pid) {
        return t('status.game_launched', { pid: pid });
    });
    text = text.replace(/Process exited with code 0x([0-9a-f]+)/gi, function(_, code) {
        return t('runtime.process_exited_with_code', { code: code.toUpperCase() });
    });
    text = text.replace(/\bCypress\b(?![.:/\\])/gi, 'Infinity');
    return text;
}

let plEntryCount = 0;
