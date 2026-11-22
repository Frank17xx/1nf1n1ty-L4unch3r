function relayId(prefix, suffix) {
    return prefix + suffix.charAt(0).toUpperCase() + suffix.slice(1);
}

function normalizeConnectionMode(mode) {
    return mode === 'Relay' ? 'Relay' : 'Direct';
}

function setRelayMode(prefix, mode) {
    document.getElementById(relayId(prefix, 'relayMode')).value = normalizeConnectionMode(mode);
    syncRelayUi(prefix);
}

function setRelayPreset(prefix, preset) {
    document.getElementById(relayId(prefix, 'relayPreset')).value = preset;
    syncRelayUi(prefix);
}

function syncRelayButtonGroup(selector, activeValue) {
    document.querySelectorAll(selector + ' .relay-pill').forEach(button => {
        button.classList.toggle('active', button.dataset.value === activeValue);
    });
}

function syncRelayUi(prefix) {
    const mode = normalizeConnectionMode(document.getElementById(relayId(prefix, 'relayMode')).value || 'Direct');
    document.getElementById(relayId(prefix, 'relayMode')).value = mode;
    const config = document.getElementById(relayId(prefix, 'relayConfig'));

    syncRelayButtonGroup('[data-relay-mode-group="' + prefix + '"]', mode);

    if (config) config.style.display = mode === 'Relay' ? '' : 'none';

    if (prefix === 'join') {
        const serverIP = document.getElementById('serverIP');
        const serverIPHint = document.getElementById('serverIPHint');
        const serverAddressGroup = document.getElementById('joinServerAddressGroup');
        if (mode === 'Relay') {
            serverAddressGroup.style.display = 'none';
            serverIP.placeholder = '';
            serverIPHint.textContent = t('relay.status_auto_relay');
        } else {
            serverAddressGroup.style.display = '';
            document.getElementById('joinServerAddressLabel').textContent = t('join.server_address_label');
            serverIP.placeholder = t('relay.join_address_placeholder');
            serverIPHint.textContent = t('relay.join_address_hint');
        }
    }

    if (prefix === 'host') {
        const deviceIP = document.getElementById('deviceIP');
        const deviceIPLabel = document.getElementById('deviceIPLabel');
        const deviceIPHint = document.getElementById('deviceIPHint');
        const relayHint = document.getElementById('hostRelayHint');
        if (mode === 'Relay') {
            deviceIPLabel.textContent = t('host.bind_address_label');
            deviceIP.placeholder = t('relay.auto_detected_placeholder');
            deviceIPHint.textContent = t('relay.bind_address_relay_hint');
            if (relayHint) relayHint.textContent = t('host.relay_hostname_hint');
        } else {
            deviceIPLabel.textContent = t('host.bind_address_label');
            deviceIP.placeholder = t('relay.auto_detected_placeholder');
            deviceIPHint.textContent = t('relay.bind_address_direct_hint');
        }

        updateDetectedDeviceIpNote();
    }
}

function updateDetectedDeviceIpNote() {
    const note = document.getElementById('deviceIPDetectedNote');
    if (!note) {
        return;
    }

    if (!detectedDeviceIP) {
        note.style.display = 'none';
        note.textContent = '';
        return;
    }

    note.style.display = '';
    note.textContent = t('relay.detected_on_pc', { ip: detectedDeviceIP });
}

function parseRelayLink(prefix) {
    // Accept Infinity links and older Vortex/Cypress links for compatibility.
    const codeInput = document.getElementById('joinRelayCode');
    if (!codeInput) return;
    const raw = codeInput.value.trim();
    const normalizedRaw = raw.toLowerCase();
    if (!normalizedRaw.startsWith('infinity://') && !normalizedRaw.startsWith('vortex://') && !normalizedRaw.startsWith('cypress://') && !normalizedRaw.startsWith('http://') && !normalizedRaw.startsWith('https://')) return;
    try {
        const link = new URL(raw);
        const addr = link.searchParams.get('relay') || '';
        const key = link.searchParams.get('key') || '';
        if (addr) document.getElementById('joinRelayAddress').value = addr;
        if (key) document.getElementById('joinRelayKey').value = key;
        codeInput.value = '';
        showStatus('Parsed relay link.', 'info');
    } catch (e) {
        showStatus('Could not parse relay link.', 'error');
    }
}

function resolveRelayCode() {
    const codeInput = document.getElementById('joinRelayCode');
    const code = (codeInput ? codeInput.value : '').trim().toUpperCase();
    if (!code) { showStatus('Enter a relay code first.', 'error'); return; }
    // if it looks like an Infinity or legacy branded link, parse it instead
    if (code.startsWith('INFINITY://') || code.startsWith('VORTEX://') || code.startsWith('CYPRESS://') || code.startsWith('HTTP')) {
        codeInput.value = code;
        parseRelayLink('join');
        return;
    }
    // use manual override, then hidden joinRelayAddress (defaults to v0e), then host relay address
    var relayAddr = (document.getElementById('joinRelayAddressManual') || {}).value || '';
    if (!relayAddr) relayAddr = (document.getElementById('joinRelayAddress') || {}).value || '';
    if (!relayAddr) relayAddr = (document.getElementById('hostRelayAddress') || {}).value || '';
    if (!relayAddr) relayAddr = 'relay.v0e.dev:25200';
    send('resolveRelayCode', { relayAddress: relayAddr, code: code });
}

// auto-resolve when code reaches 6 alphanumeric chars
var _autoResolveTimer = null;
function autoResolveRelayCode() {
    if (_autoResolveTimer) clearTimeout(_autoResolveTimer);
    var code = (document.getElementById('joinRelayCode').value || '').trim();
    if (/^[A-Z0-9]{6}$/.test(code)) {
        _autoResolveTimer = setTimeout(function() { resolveRelayCode(); }, 300);
    }
}

function onRelayResolved(data) {
    const infoEl = document.getElementById('joinRelayResolved');
    const hintEl = document.getElementById('joinRelayCodeHint');
    if (data.error) {
        if (infoEl) { infoEl.style.display = 'none'; infoEl.innerHTML = ''; }
        if (hintEl) hintEl.textContent = translateStatusMessage(data.error);
        showStatus(data.error, 'error');
        return;
    }
    // fill hidden fields for join
    document.getElementById('joinRelayAddress').value = data.relayAddress || '';
    document.getElementById('joinRelayKey').value = data.relayKey || '';
    if (hintEl) hintEl.textContent = 'Code verified!';
    if (infoEl) {
        infoEl.style.display = '';
        infoEl.innerHTML = '<strong>' + escapeHtml(data.serverName || 'Server') + '</strong> <span class="text-muted">(' + escapeHtml(data.game || '?') + ')</span>';
    }
}

function copyRelayCode() {
    const code = document.getElementById('hostRelayCodeValue');
    if (!code) return;
    navigator.clipboard.writeText(code.textContent).then(function() {
        showStatus('Relay code copied!', 'success');
    });
}

function useV0eRelay() {
    document.getElementById('hostRelayAddress').value = 'relay.v0e.dev:25200';
    syncRelayUi('host');
}

// eu relay toggle
function onEuRelayToggled() {
    var on = document.getElementById('hostUseEuRelay').checked;
    document.getElementById('hostRelayMode').value = on ? 'Relay' : 'Direct';
    document.getElementById('hostRelayAddress').value = on ? 'relay.v0e.dev:25200' : '';
    // clear stale lease when toggling off
    if (!on) {
        document.getElementById('hostRelayKey').value = '';
        document.getElementById('hostRelayCode').value = '';
        var codeDisplay = document.getElementById('hostRelayCodeDisplay');
        if (codeDisplay) codeDisplay.style.display = 'none';
    }
}

// auto-lease: startServer() calls this when EU relay is on
// requests a fresh lease, then fires the real start on callback
var _pendingRelayStart = false;

function requestRelayLeaseAndStart() {
    _pendingRelayStart = true;
    var motd = '';
    if (typeof getMotdRaw === 'function') motd = getMotdRaw();
    var serverName = motd || (getGame() + ' Server');
    document.getElementById('hostRelayServerName').value = serverName;
    send('getRelayLease', {
        relayAddress: document.getElementById('hostRelayAddress').value,
        relayServerName: serverName,
        game: getGame()
    });
    showStatus('Getting relay lease...', 'info');
}

function requestRelayLease() {
    send('getRelayLease', {
        relayAddress: document.getElementById('hostRelayAddress').value,
        relayServerName: document.getElementById('hostRelayServerName').value,
        game: getGame()
    });
}

function applyRelayLease(data) {
    if (data.relayAddress !== undefined) {
        document.getElementById('hostRelayAddress').value = data.relayAddress;
    }
    if (data.hostRelayKey !== undefined) {
        document.getElementById('hostRelayKey').value = data.hostRelayKey;
    }
    if (data.hostRelayJoinLink !== undefined) {
        document.getElementById('hostRelayJoinLink').value = data.hostRelayJoinLink;
    }
    if (data.relayServerName !== undefined) {
        document.getElementById('hostRelayServerName').value = data.relayServerName;
    }

    // show the code prominently
    if (data.hostRelayCode) {
        document.getElementById('hostRelayCode').value = data.hostRelayCode;
        var codeVal = document.getElementById('hostRelayCodeValue');
        if (codeVal) codeVal.textContent = data.hostRelayCode;
        var codeDisp = document.getElementById('hostRelayCodeDisplay');
        if (codeDisp) codeDisp.style.display = '';
    }

    // auto-fill join side relay address if empty
    if (!document.getElementById('joinRelayAddress').value) {
        document.getElementById('joinRelayAddress').value = data.relayAddress || '';
    }

    // if we were waiting on a lease to start, fire the real start now
    if (_pendingRelayStart) {
        _pendingRelayStart = false;
        doStartServer();
    }
}
