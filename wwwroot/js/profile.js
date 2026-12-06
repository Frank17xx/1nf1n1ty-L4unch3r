function updateProfileWidget() { refreshProfileHeader(); }
function syncProfileDisplay() { refreshProfileHeader(); }
let savedProfileName = '';
let savedProfileAvatarData = '';
let pendingProfileAvatarData = '';
let liveFovTimer = null;
const availableColorThemes = ['vortex', 'aurora', 'ocean', 'sunset', 'berry', 'emerald', 'crimson', 'galaxy', 'candy', 'arctic', 'neon', 'volcanic'];

function getFovBounds() {
    return { min: 30, max: getGame() === 'GW1' ? 120 : 200 };
}

function updateFovBounds() {
    const bounds = getFovBounds();
    const field = document.getElementById('fov');
    const range = document.getElementById('fovRange');
    const maxLabel = document.getElementById('fovMaxLabel');
    if (field) field.max = bounds.max;
    if (range) range.max = bounds.max;
    if (maxLabel) maxLabel.textContent = bounds.max;
    syncFovControls();
}

function syncFovControls(value) {
    const fovField = document.getElementById('fov');
    const fovRange = document.getElementById('fovRange');
    if (!fovField || !fovRange) return;
    if (value !== undefined && value !== null && value !== '') fovField.value = value;
    const fov = Number(fovField.value);
    if (!Number.isFinite(fov)) return;
    const bounds = getFovBounds();
    const boundedFov = Math.max(bounds.min, Math.min(bounds.max, fov));
    fovField.value = String(boundedFov);
    fovRange.value = boundedFov;
    const progress = ((boundedFov - bounds.min) / (bounds.max - bounds.min)) * 100;
    fovRange.style.background = 'linear-gradient(to right, var(--accent) 0%, var(--accent) ' + progress + '%, var(--bg-input) ' + progress + '%, var(--bg-input) 100%)';
}

function onFovSliderChanged() {
    const fovRange = document.getElementById('fovRange');
    const fovField = document.getElementById('fov');
    if (!fovRange || !fovField) return;
    fovField.value = fovRange.value;
    syncFovControls();
    onProfileFieldChanged();
}

function onFovNumberChanged() {
    const fovField = document.getElementById('fov');
    const fovRange = document.getElementById('fovRange');
    if (!fovField || !fovRange) return;
    if (fovField.value === '') {
        onProfileFieldChanged();
        return;
    }
    const bounds = getFovBounds();
    if (Number(fovField.value) > bounds.max) fovField.value = bounds.max;
    const fov = Number(fovField.value);
    if (Number.isFinite(fov) && fov >= bounds.min && fov <= bounds.max) {
        fovRange.value = String(fov);
        fovRange.dispatchEvent(new Event('input', { bubbles: true }));
    } else {
        syncFovControls();
        onProfileFieldChanged();
    }
}

function normalizeFovInput() {
    const fovField = document.getElementById('fov');
    if (!fovField || fovField.value === '') return;
    const fov = Number(fovField.value);
    const bounds = getFovBounds();
    if (Number.isFinite(fov)) fovField.value = Math.max(bounds.min, Math.min(bounds.max, fov));
    onFovNumberChanged();
}

function onProfileFieldChanged() {
    const fovField = document.getElementById('fov');
    syncFovControls();
    send('saveProfile', {
        game: getGame(),
        fov: fovField.value,
        additionalArgs: document.getElementById('additionalArgs').value
    });
    if (liveFovTimer) clearTimeout(liveFovTimer);
    liveFovTimer = setTimeout(function () {
        const fov = Number(fovField.value);
        if (getGame() !== 'GW1' && Number.isFinite(fov) && fov >= 30 && fov <= 200)
            send('setLiveFov', { fov: fov });
    }, 300);
}
function initializeProfileSettings(data) {
    const username = document.getElementById('username');
    savedProfileName = (data?.username ?? username?.value ?? '').trim();
    savedProfileAvatarData = data?.avatarData || '';
    pendingProfileAvatarData = savedProfileAvatarData;
    updateFovBounds();
    syncFovControls(data?.fov);
    window._profileAvatarData = pendingProfileAvatarData;
    updateProfileWidget();
    updateProfileSaveButton();
}
function onProfileNameChanged() {
    syncProfileDisplay();
    updateProfileSaveButton();
}
function updateProfileSaveButton() {
    const name = (document.getElementById('username')?.value || '').trim();
    const dirty = name !== savedProfileName || pendingProfileAvatarData !== savedProfileAvatarData;
    window._profileDirty = dirty;
    const button = document.getElementById('floatingProfileSaveButton');
    if (button) {
        const maxLength = getGame() === 'BFN' ? 16 : 32;
        button.disabled = name.length < 3 || name.length > maxLength;
        button.title = button.disabled ? t('profile.name_length_error', { max: maxLength }) : '';
    }
    if (typeof syncFloatingFooter === 'function') syncFloatingFooter();
}
function saveProfileChanges() {
    const name = (document.getElementById('username')?.value || '').trim();
    const maxLength = getGame() === 'BFN' ? 16 : 32;
    if (name.length < 3 || name.length > maxLength) return;
    send('saveProfile', {
        game: getGame(),
        username: name,
        avatarData: pendingProfileAvatarData,
        fov: document.getElementById('fov')?.value || '',
        additionalArgs: document.getElementById('additionalArgs')?.value || ''
    });
    savedProfileName = name;
    savedProfileAvatarData = pendingProfileAvatarData;
    updateProfileSaveButton();
}
function chooseProfileAvatar() {
    document.getElementById('profileAvatarInput')?.click();
}
function onProfileAvatarSelected(input) {
    const file = input?.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
        if (typeof showStatus === 'function') showStatus(t('profile.avatar_invalid'), 'error');
        input.value = '';
        return;
    }
    const reader = new FileReader();
    reader.onload = function () {
        const image = new Image();
        image.onload = function () {
            const canvas = document.createElement('canvas');
            canvas.width = canvas.height = 160;
            const side = Math.min(image.naturalWidth, image.naturalHeight);
            const sx = (image.naturalWidth - side) / 2;
            const sy = (image.naturalHeight - side) / 2;
            canvas.getContext('2d').drawImage(image, sx, sy, side, side, 0, 0, 160, 160);
            pendingProfileAvatarData = canvas.toDataURL('image/jpeg', 0.86);
            window._profileAvatarData = pendingProfileAvatarData;
            updateProfileWidget();
            updateProfileSaveButton();
        };
        image.onerror = function () {
            if (typeof showStatus === 'function') showStatus(t('profile.avatar_open_error'), 'error');
        };
        image.src = reader.result;
    };
    reader.readAsDataURL(file);
    input.value = '';
}
function applyColorTheme(theme) {
    const selected = availableColorThemes.includes(theme) ? theme : 'vortex';
    document.body.dataset.colorTheme = selected;
    document.querySelectorAll('.gradient-theme-option').forEach(function (button) {
        const active = button.dataset.colorTheme === selected;
        button.classList.toggle('selected', active);
        button.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    try { localStorage.setItem('vortex_color_theme', selected); } catch (e) { }
    return selected;
}
function selectColorTheme(theme) {
    const selected = applyColorTheme(theme);
    send('saveProfile', { colorTheme: selected });
}
function applyPersistedColorTheme(theme) {
    applyColorTheme(theme || 'vortex');
}

function initializeUpdateSettings(data) {
    const checkbox = document.getElementById('autoUpdatesEnabled');
    if (!checkbox) return;
    checkbox.checked = data?.autoUpdatesEnabled !== false;
    applyUpdateStatus({ state: checkbox.checked ? 'idle' : 'disabled' });
    if (checkbox.checked && !window._autoUpdateStartupCheckSent) {
        window._autoUpdateStartupCheckSent = true;
        send('checkForUpdates', { automatic: true });
    }
}

function onAutoUpdatesChanged() {
    const enabled = !!document.getElementById('autoUpdatesEnabled')?.checked;
    send('saveUpdatePreference', { enabled: enabled });
    if (enabled) send('checkForUpdates', { automatic: true });
    else applyUpdateStatus({ state: 'disabled' });
}

function checkForUpdatesNow() {
    send('checkForUpdates', { automatic: false });
}

function openUpdateSettings() {
    switchTab('profile');
    requestAnimationFrame(() => requestAnimationFrame(() => {
        const scroller = document.querySelector('.content');
        const section = document.getElementById('profileUpdatesSection');
        if (!scroller || !section) return;
        const banner = document.getElementById('launcherUpdateBanner');
        const reservedTop = banner && !banner.hidden ? banner.getBoundingClientRect().height + 28 : 20;
        const scrollerTop = scroller.getBoundingClientRect().top;
        const sectionTop = section.getBoundingClientRect().top;
        const targetScroll = scroller.scrollTop + sectionTop - scrollerTop - reservedTop;
        scroller.scrollTo({ top: Math.max(0, targetScroll), behavior: 'smooth' });
    }));
}

function applyUpdateStatus(data) {
    window._launcherUpdateStatus = data || { state: 'idle' };
    const status = document.getElementById('updateStatus');
    const button = document.getElementById('checkForUpdatesBtn');
    const state = data?.state || 'idle';
    const variables = { version: data?.version || '', progress: Number(data?.progress) || 0 };
    if (status) {
        status.textContent = t('profile.updates_status_' + state, variables);
        status.dataset.state = state;
    }
    if (button) button.disabled = state === 'checking' || state === 'downloading';
    renderLauncherUpdateBanner();
}

function renderLauncherUpdateBanner() {
    const banner = document.getElementById('launcherUpdateBanner');
    if (!banner) return;
    const data = window._launcherUpdateStatus || {};
    const state = data.state || 'idle';
    const visible = state === 'downloading' || state === 'ready';
    banner.hidden = !visible;
    if (!visible) return;
    const variables = { version: data.version || '', progress: Number(data.progress) || 0 };
    const title = document.getElementById('launcherUpdateTitle');
    const message = document.getElementById('launcherUpdateMessage');
    if (title) title.textContent = t('updates.banner_title', variables);
    if (message) message.textContent = t(state === 'ready' ? 'updates.banner_ready' : 'updates.banner_downloading', variables);
}

// This file is concatenated inside the app's ready callback; expose handlers
// used by inline HTML events and backend data loading on the window object.
Object.assign(window, {
    syncFovControls,
    updateFovBounds,
    onFovSliderChanged,
    onFovNumberChanged,
    normalizeFovInput,
    onProfileFieldChanged,
    initializeProfileSettings,
    onProfileNameChanged,
    updateProfileSaveButton,
    saveProfileChanges,
    chooseProfileAvatar,
    onProfileAvatarSelected,
    updateProfileWidget,
    selectColorTheme,
    applyPersistedColorTheme,
    initializeUpdateSettings,
    onAutoUpdatesChanged,
    checkForUpdatesNow,
    openUpdateSettings,
    applyUpdateStatus,
    renderLauncherUpdateBanner
});

applyPersistedColorTheme(document.body.dataset.colorTheme || 'vortex');

