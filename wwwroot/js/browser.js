// server browser

var browserServers = [];  // raw list from master server
var browserIconCache = {}; // key -> base64 icon string
var browserIconRequested = {}; // key -> true (pending fetch)
var browserIconObserver = null;
var browserAutoRefreshTimer = null;
var browserPlayerCache = {}; // key -> player count from side-channel
var browserPlayerNames = {}; // key -> array of player names from side-channel
var browserPingCache = {}; // key -> measured side-channel latency
var browserPingRequested = {}; // key -> request already sent
var selectedBrowserKey = null; // key of the last-clicked browser entry
var browserSortAsc = false;
var browserRefreshInFlight = false;
var browserRefreshTimeout = null;
var browserRefreshResultTimeout = null;
var browserRefreshStartedAt = 0;
var browserRefreshMinAnimationMs = 1400;

function setBrowserRefreshLoading(loading) {
    var button = document.getElementById('browserRefreshBtn');
    if (!button) return;
    button.classList.toggle('is-loading', loading);
    button.disabled = loading;
    button.setAttribute('aria-busy', loading ? 'true' : 'false');
}

function finishBrowserRefresh() {
    browserRefreshInFlight = false;
    if (browserRefreshTimeout) {
        clearTimeout(browserRefreshTimeout);
        browserRefreshTimeout = null;
    }
    if (browserRefreshResultTimeout) {
        clearTimeout(browserRefreshResultTimeout);
        browserRefreshResultTimeout = null;
    }
    setBrowserRefreshLoading(false);
}

// resolve a raw level id to its friendly name from GAME_DATA
function resolveLevelName(game, levelId) {
    if (!levelId || typeof GAME_DATA === 'undefined') return levelId;
    var gd = GAME_DATA[game];
    if (!gd || !gd.levels) return levelId;
    for (var i = 0; i < gd.levels.length; i++) {
        if (gd.levels[i].id === levelId) return gd.levels[i].name;
    }
    // try partial match (level id might be a substring)
    for (var i = 0; i < gd.levels.length; i++) {
        if (levelId.indexOf(gd.levels[i].id) !== -1 || gd.levels[i].id.indexOf(levelId) !== -1) return gd.levels[i].name;
    }
    return levelId;
}

// resolve a raw mode id to its friendly name from GAME_DATA
function resolveModeName(game, modeId) {
    if (!modeId || typeof GAME_DATA === 'undefined') return modeId;
    var gd = GAME_DATA[game];
    if (!gd || !gd.modes) return modeId;
    for (var i = 0; i < gd.modes.length; i++) {
        if (gd.modes[i].id === modeId) return gd.modes[i].name;
    }
    for (var i = 0; i < gd.modes.length; i++) {
        if (modeId.indexOf(gd.modes[i].id) === 0) return gd.modes[i].name;
    }
    return modeId;
}

function escapeBrowserJs(value) {
    return String(value || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/[\r\n]/g, '');
}

function refreshBrowser() {
    if (browserRefreshInFlight) return;
    browserRefreshInFlight = true;
    browserRefreshStartedAt = Date.now();
    setBrowserRefreshLoading(true);
    // Recover the button if the webview never receives a response.
    browserRefreshTimeout = setTimeout(finishBrowserRefresh, 30000);
    try {
        send('fetchBrowser', {});
    } catch (e) {
        finishBrowserRefresh();
    }
}

function onBrowserList(data) {
    // Keep the spinner visible for a full turn (two on the normal animation
    // speed) before replacing the list, even when the response is very fast.
    var remainingAnimation = browserRefreshMinAnimationMs - (Date.now() - browserRefreshStartedAt);
    if (browserRefreshInFlight && remainingAnimation > 0) {
        if (browserRefreshResultTimeout) clearTimeout(browserRefreshResultTimeout);
        browserRefreshResultTimeout = setTimeout(function () {
            browserRefreshResultTimeout = null;
            applyBrowserList(data);
        }, remainingAnimation);
        return;
    }
    applyBrowserList(data);
}

function applyBrowserList(data) {
    browserServers = Array.isArray(data.servers) ? data.servers : [];
    browserPingCache = {};
    browserPingRequested = {};
    filterBrowserList();
    finishBrowserRefresh();
    if (data.error && typeof showStatus === 'function') showStatus(t('browser.connection_error'), 'error');
}

function requestBrowserIcon(key) {
    if (!key || browserIconCache[key] || browserIconRequested[key]) return;
    var server = findBrowserServer(key);
    if (!server || !server.hasIcon) return;
    browserIconRequested[key] = true;
    send('fetchBrowserIcon', { key: key });
}

function requestBrowserPing(key) {
    if (!key || browserPingCache[key] != null || browserPingRequested[key]) return;
    var server = findBrowserServer(key);
    if (!server) return;
    browserPingRequested[key] = true;
    send('checkServer', { address: key });
}

function observeVisibleBrowserIcons(container) {
    var icons = container.querySelectorAll('.browser-entry-icon[data-has-icon="true"]');
    var pings = container.querySelectorAll('.browser-entry-ping[data-key]');
    if (!icons.length && !pings.length) return;

    if (!('IntersectionObserver' in window)) {
        // Older embedded webviews: keep the request count bounded.
        Array.prototype.slice.call(icons, 0, 12).forEach(function (el) { requestBrowserIcon(el.dataset.key); });
        Array.prototype.slice.call(pings, 0, 8).forEach(function (el) { requestBrowserPing(el.dataset.key); });
        return;
    }

    if (!browserIconObserver) {
        browserIconObserver = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) return;
                browserIconObserver.unobserve(entry.target);
                if (entry.target.classList.contains('browser-entry-icon')) requestBrowserIcon(entry.target.dataset.key);
                else requestBrowserPing(entry.target.dataset.key);
            });
        }, { root: container, rootMargin: '100px' });
    }
    icons.forEach(function (el) { browserIconObserver.observe(el); });
    pings.forEach(function (el) { browserIconObserver.observe(el); });
}

function onBrowserIcon(data) {
    if (!data.key) return;
    delete browserIconRequested[data.key];
    if (data.icon) {
        if (typeof isValidBase64 === 'function' && isValidBase64(data.icon)) {
            browserIconCache[data.key] = data.icon;
        }
        // re-render the specific icon element if visible
        var el = document.querySelector('.browser-entry-icon[data-key="' + data.key + '"]');
        if (el && browserIconCache[data.key]) {
            el.innerHTML = '<img src="data:image/jpeg;base64,' + browserIconCache[data.key] + '" alt="" draggable="false">';
        }
    }
}

function filterBrowserList() {
    var gameFilter = (document.getElementById('browserFilterGame') || {}).value || '';
    var searchTerm = ((document.getElementById('browserSearch') || {}).value || '').toLowerCase().trim();
    var sortBy = (document.getElementById('browserSort') || {}).value || 'players';
    var typeFilter = (document.getElementById('browserFilterModded') || {}).value || '';
    var minPlayers = Math.max(0, parseInt((document.getElementById('browserMinPlayers') || {}).value, 10) || 0);

    var filtered = browserServers.filter(function (s) {
        // This build supports direct/Radmin VPN sessions only.
        if (s.relayAddress || s.relayKey || s.relayCode || s.connectionMode === 'Relay' || s.isRelay) return false;
        // Show only Radmin VPN servers and established public servers.
        // Local/solo hosts have no icon, mods, modpack or password.
        var plainMotd = (typeof stripMotdTags === 'function' ? stripMotdTags(s.motd || '') : (s.motd || '')).trim();
        var isOwnRadminServer = !!(s.vpnType || s.vpnNetwork || (detectedDeviceIP && s.address && String(s.address) === String(detectedDeviceIP)));
        var isPublicServer = !!(s.hasIcon || s.modded || s.modpackUrl || s.hasPassword);
        var unnamed = !plainMotd || plainMotd === 'An Infinity Server' || plainMotd === 'A Infinity Server';
        if (!isOwnRadminServer && (!isPublicServer || unnamed)) return false;
        if (gameFilter && s.game !== gameFilter) return false;
        if (typeFilter === 'modded' && !s.modded) return false;
        if (typeFilter === 'vanilla' && s.modded) return false;
        var key = s.address + ':' + (s.port || 14638);
        var live = typeof serverStatusCache !== 'undefined' ? serverStatusCache[key] : null;
        var playerCount = browserPlayerCache[key] != null ? browserPlayerCache[key] : (live && live.players != null ? live.players : (s.players || 0));
        if (playerCount < minPlayers) return false;
        if (searchTerm) {
            var motd = typeof stripMotdTags === 'function' ? stripMotdTags(s.motd || '') : (s.motd || '');
            var haystack = (motd + ' ' + (s.address || '') + ' ' + (s.game || '') + ' ' + (s.level || '') + ' ' + (s.mode || '')).toLowerCase();
            if (haystack.indexOf(searchTerm) === -1) return false;
        }
        return true;
    });

    var direction = browserSortAsc ? 1 : -1;
    filtered.sort(function (a, b) {
        var aPinned = a.pinned ? 1 : 0, bPinned = b.pinned ? 1 : 0;
        if (aPinned !== bPinned) return bPinned - aPinned;
        var aKey = a.address + ':' + (a.port || 14638), bKey = b.address + ':' + (b.port || 14638);
        if (sortBy === 'players') {
            var ap = browserPlayerCache[aKey] != null ? browserPlayerCache[aKey] : (a.players || 0);
            var bp = browserPlayerCache[bKey] != null ? browserPlayerCache[bKey] : (b.players || 0);
            return (ap - bp) * direction;
        }
        if (sortBy === 'name') {
            var an = typeof stripMotdTags === 'function' ? stripMotdTags(a.motd || '') : (a.motd || '');
            var bn = typeof stripMotdTags === 'function' ? stripMotdTags(b.motd || '') : (b.motd || '');
            return an.localeCompare(bn) * direction;
        }
        if (sortBy === 'game') return (a.game || '').localeCompare(b.game || '') * direction;
        if (sortBy === 'ping') return ((browserPingCache[aKey] == null ? 9999 : browserPingCache[aKey]) - (browserPingCache[bKey] == null ? 9999 : browserPingCache[bKey])) * direction;
        return 0;
    });

    renderBrowserList(filtered);
}

function toggleBrowserSortDirection() {
    browserSortAsc = !browserSortAsc;
    var button = document.getElementById('browserSortDir');
    if (button) button.classList.toggle('sort-asc', browserSortAsc);
    filterBrowserList();
}

function getBrowserGameIcon(game) {
    var option = document.querySelector('.game-picker-option[data-game="' + game + '"] img');
    return option ? (option.getAttribute('src') || '') : '';
}

function getBrowserMapBgKey(game, level) {
    if (!level || typeof LEVEL_MAP_BG === 'undefined') return null;
    if (LEVEL_MAP_BG[level]) return LEVEL_MAP_BG[level];
    var data = typeof GAME_DATA !== 'undefined' ? GAME_DATA[game] : null;
    if (data && data.levels) {
        for (var i = 0; i < data.levels.length; i++) {
            if (level.indexOf(data.levels[i].id) !== -1 || data.levels[i].id.indexOf(level) !== -1) {
                if (LEVEL_MAP_BG[data.levels[i].id]) return LEVEL_MAP_BG[data.levels[i].id];
            }
        }
    }
    return null;
}

function getBrowserModeBgKey(mode) {
    if (!mode || typeof MODE_BG === 'undefined') return null;
    if (MODE_BG[mode]) return MODE_BG[mode];
    var keys = Object.keys(MODE_BG);
    for (var i = 0; i < keys.length; i++) if (mode.indexOf(keys[i]) === 0) return MODE_BG[keys[i]];
    return null;
}

function renderBrowserList(servers) {
    var container = document.getElementById('browserList');
    var emptyEl = document.getElementById('browserEmpty');

    if (!servers.length) {
        container.querySelectorAll('.browser-entry').forEach(function (e) { e.remove(); });
        if (emptyEl) emptyEl.style.display = 'flex';
        return;
    }

    // detach empty-state element before replacing innerHTML so it survives
    if (emptyEl) emptyEl.remove();
    if (emptyEl) emptyEl.style.display = 'none';

    var html = '';
    for (var i = 0; i < servers.length; i++) {
        var s = servers[i];
        var key = s.address + ':' + (s.port || 14638);
        var motd = s.motd || t('browser.default_server_name');
        // Older hosts may explicitly publish the launcher fallback string.
        if (motd === 'An Infinity Server') motd = t('browser.default_server_name');
        var live = typeof serverStatusCache !== 'undefined' ? serverStatusCache[key] : null;
        var liveCount = browserPlayerCache[key] != null ? browserPlayerCache[key] : (live && live.players != null ? live.players : undefined);
        var players = liveCount !== undefined ? liveCount : s.players;
        var playerText = (players !== undefined && players !== null ? players : '?') + '/' + (s.maxPlayers || '?');
        var game = s.game || 'GW2';
        var gameClass = game.toLowerCase().replace(/[^a-z0-9]/g, '');
        var cachedIcon = browserIconCache[key];

        html += '<div class="browser-entry" onclick="onBrowserEntryClick(\'' + escapeBrowserJs(key) + '\')" ondblclick="onBrowserEntryDblClick(\'' + escapeBrowserJs(key) + '\')">';
        if (typeof initGameBgCache === 'function') initGameBgCache();
        var gameBg = typeof GAME_BG_CACHE !== 'undefined' && GAME_BG_CACHE[game] ? 'data:image/jpeg;base64,' + GAME_BG_CACHE[game] : '';
        if (gameBg) html += '<img class="browser-entry-bg" src="' + gameBg + '" alt="" draggable="false">';
        html += '<div class="browser-entry-icon" data-key="' + escapeAttr(key) + '" data-has-icon="' + (s.hasIcon ? 'true' : 'false') + '">';
        if (cachedIcon) {
            html += '<img src="data:image/jpeg;base64,' + cachedIcon + '" alt="" draggable="false">';
        } else {
            html += '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" stroke-width="1.5" opacity="0.6"><rect x="2" y="2" width="20" height="20" rx="3" ry="3"/><path d="M8 12h8M12 8v8"/></svg>';
        }
        html += '</div>';
        html += '<div class="browser-entry-info">';
        html += '<div class="browser-entry-title" title="' + escapeAttr(motd) + '">';
        var gameIcon = getBrowserGameIcon(game);
        html += '<span class="game-pill game-pill-' + gameClass + '">' + (gameIcon ? '<img src="' + gameIcon + '" class="game-pill-icon" alt="" draggable="false">' : escapeHtml(game)) + '</span> ';
        html += '<span class="browser-entry-motd motd-rendered">' + (typeof renderMotd === 'function' ? renderMotd(motd) : escapeHtml(motd)) + '</span>';
        if (s.hasPassword) {
            html += ' <span class="browser-lock-badge"><svg class="browser-lock-icon" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg> ' + t('browser.locked_badge') + '</span>';
        }
        html += '</div>';
        html += '<div class="browser-entry-meta">';
        html += escapeHtml(s.gamePort && s.gamePort !== 25200 ? s.address + ':' + s.gamePort : s.address);
        var displayServer = { game: game, level: s.level, mode: s.mode };
        if (live) { if (live.level) displayServer.level = live.level; if (live.mode) displayServer.mode = live.mode; }
        var mapLabel = displayServer.level ? resolveLevelName(game, displayServer.level) : '';
        var modeLabel = displayServer.mode ? resolveModeName(game, displayServer.mode) : '';
        var mapKey = getBrowserMapBgKey(game, displayServer.level);
        var modeKey = getBrowserModeBgKey(displayServer.mode);
        var tags = [];
        // Only mark this PC's Radmin VPN servers, never public servers.
        var isRadminServer = !!(s.vpnType || s.vpnNetwork || (detectedDeviceIP && String(s.address) === String(detectedDeviceIP)));
        if (isRadminServer) tags.push('<span class="browser-tag-pill browser-tag-vpn">' + escapeHtml(t('browser.radmin_vpn_tag')) + '</span>');
        if (mapLabel) {
            var mapBg = mapKey && MAP_BG_CACHE[mapKey] ? 'data:image/jpeg;base64,' + MAP_BG_CACHE[mapKey] : '';
            tags.push('<span class="browser-tag-pill' + (mapBg ? ' has-bg' : '') + '"' + (mapBg ? ' style="background-image:url(' + mapBg + ')"' : '') + '>' + escapeHtml(mapLabel) + '</span>');
            if (mapKey && MAP_BG_CACHE[mapKey] === undefined) { MAP_BG_CACHE[mapKey] = null; send('getMapBg', { key: mapKey }); }
        }
        if (modeLabel) {
            var modeBg = modeKey && MODE_BG_CACHE[modeKey] ? 'data:image/jpeg;base64,' + MODE_BG_CACHE[modeKey] : '';
            tags.push('<span class="browser-tag-pill' + (modeBg ? ' has-bg' : '') + '"' + (modeBg ? ' style="background-image:url(' + modeBg + ')"' : '') + '>' + escapeHtml(modeLabel) + '</span>');
            if (modeKey && MODE_BG_CACHE[modeKey] === undefined) { MODE_BG_CACHE[modeKey] = null; send('getModeBg', { key: modeKey }); }
        }
        if (s.modded) tags.push('<span class="browser-tag-pill browser-tag-modded">' + escapeHtml(t('browser.modded_tag')) + '</span>');
        if (s.vpnNetwork) tags.push('<span class="browser-tag-pill browser-tag-info"><span class="browser-tag-label">' + escapeHtml(t('browser.network_label')) + '</span> ' + escapeHtml(s.vpnNetwork) + '</span>');
        if (s.vpnPassword) tags.push('<span class="browser-tag-pill browser-tag-info"><span class="browser-tag-label">' + escapeHtml(t('browser.password_info_label')) + '</span> ' + escapeHtml(s.vpnPassword) + '</span>');
        if (tags.length) html += ' &middot; ' + tags.join(' ');
        html += '</div>';
        if (s.modded && s.modpackUrl) {
            html += '<a class="browser-entry-modpack" href="#" data-url="' + escapeAttr(s.modpackUrl) + '" onclick="event.stopPropagation(); openModpackLink(this.dataset.url); return false;" title="' + escapeHtml(t('server_entry.download_modpack')) + '">';
            html += '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>';
            html += ' ' + escapeHtml(t('browser.modpack_link'));
            html += '</a>';
        }
        html += '</div>';
        html += '<div class="browser-entry-players">';
        html += '<span class="browser-player-count">' + playerText + '</span>';
        html += '<span class="browser-player-label">' + escapeHtml(t('browser.players_label')) + '</span>';
        var names = browserPlayerNames[key];
        html += '<div class="browser-player-tooltip">';
        if (names && names.length) {
            for (var n = 0; n < names.length; n++) {
                html += '<div class="browser-player-tooltip-name">' + escapeHtml(names[n]) + '</div>';
            }
        } else {
            html += '<div class="browser-player-tooltip-name browser-player-tooltip-muted">' + escapeHtml(t('browser.players_connected', { count: playerText })) + '</div>';
        }
        html += '</div>';
        html += '</div>'; // keep the player count as its own vertical group
        var pingValue = browserPingCache[key] != null ? browserPingCache[key] : (live && live.ping != null ? live.ping : (s.ping != null ? s.ping : null));
        var ping = pingValue != null && isFinite(+pingValue) ? Math.floor(+pingValue) : null;
        var pingClass = ping == null ? 'ping-unknown' : ping < 80 ? 'ping-good' : ping < 150 ? 'ping-ok' : 'ping-bad';
        html += '<div class="browser-entry-ping" data-key="' + escapeAttr(key) + '"><div class="ping-bars ' + pingClass + '"><span></span><span></span><span></span></div><span class="ping-ms">' + (ping == null ? '--' : ping + 'ms') + '</span></div>';
        html += '</div>';
    }
    container.innerHTML = html;
    // re-append the empty-state element so it's available for future renders
    if (emptyEl) container.appendChild(emptyEl);

    // Artwork and latency checks are requested only for visible rows to keep
    // the server browser responsive when the public list is large.
    observeVisibleBrowserIcons(container);

    // position fixed tooltips on hover
    container.querySelectorAll('.browser-entry-players').forEach(function (el) {
        el.addEventListener('mouseenter', function () {
            var tip = el.querySelector('.browser-player-tooltip');
            if (!tip) return;
            var rect = el.getBoundingClientRect();
            tip.style.right = (window.innerWidth - rect.right) + 'px';
            tip.style.bottom = (window.innerHeight - rect.top + 4) + 'px';
        });
    });
}

function onBrowserEntryClick(address) {
    selectedBrowserKey = address;
    // find the server entry to check for relay info
    var server = findBrowserServer(address);
    // The browser contains all three games. Select the entry's game before
    // joining so a BFN selection in the sidebar cannot launch a GW server as BFN.
    if (server && ['GW1', 'GW2', 'BFN'].indexOf(server.game) !== -1 && server.game !== getGame()) {
        selectGame(server.game);
    }
    // Relay-only entries are filtered from this browser. Join by direct IP.
    var input = document.getElementById('serverIP');
    if (input) input.value = address.replace(/:.*$/, '');
    var cached = typeof browserPlayerCache !== 'undefined' && typeof serverStatusCache !== 'undefined' ? serverStatusCache[address] : null;
    window._selectedBrowserGamePort = (cached && cached.gamePort) ? cached.gamePort : (server && server.gamePort) ? server.gamePort : 0;
    console.log('[browser] click', address, 'cached:', cached, 'gamePort:', window._selectedBrowserGamePort);
    // if passworded, pop the modal so they don't have to click join first
    if (server && server.hasPassword) {
        showPasswordModal(address);
    }
}

function onBrowserEntryDblClick(address) {
    onBrowserEntryClick(address);
    var server = findBrowserServer(address);
    if (server && server.hasPassword) {
        showPasswordModal(address);
        return;
    }
    if (typeof joinServer === 'function') joinServer();
}

function findBrowserServer(key) {
    for (var i = 0; i < browserServers.length; i++) {
        var s = browserServers[i];
        var k = s.address + ':' + (s.port || 14638);
        if (k === key) return s;
    }
    return null;
}

function startBrowserAutoRefresh() {
    if (browserAutoRefreshTimer) return;
    browserAutoRefreshTimer = setInterval(refreshBrowser, 30000);
}

function stopBrowserAutoRefresh() {
    if (browserAutoRefreshTimer) {
        clearInterval(browserAutoRefreshTimer);
        browserAutoRefreshTimer = null;
    }
}

// password prompt modal for passworded servers
var _pendingPasswordJoinKey = null;

function showPasswordModal(key) {
    _pendingPasswordJoinKey = key;
    var input = document.getElementById('passwordModalInput');
    if (input) input.value = '';
    var backdrop = document.getElementById('passwordModalBackdrop');
    if (backdrop) backdrop.style.display = 'flex';
    if (input) input.focus();
}

function closePasswordModal() {
    _pendingPasswordJoinKey = null;
    var backdrop = document.getElementById('passwordModalBackdrop');
    if (backdrop) backdrop.style.display = 'none';
}

function submitPasswordModal() {
    var pw = document.getElementById('passwordModalInput');
    var field = document.getElementById('serverPassword');
    if (field && pw) field.value = pw.value;
    closePasswordModal();
    if (typeof joinServer === 'function') joinServer();
}
