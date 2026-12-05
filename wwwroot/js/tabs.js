const tutorialCatalogUrl = 'https://raw.githubusercontent.com/Frank17xx/1nf1n1ty-L4unch3r/main/tutorials.json';
const tutorialFallbackItems = [{
    id: 'pvz-bots',
    title: {
        'en-US': 'How to play with bots in all three PVZ games',
        'es-419': 'Cómo jugar con bots en los tres PVZ',
        'zh-CN': '如何在三款PVZ游戏中与机器人一起游玩',
        'zh-HK': '如何在三款PVZ遊戲中與機器人一起玩'
    },
    gameLabels: ['PVZ GW', 'PVZ GW 2', 'PVZ BFN'],
    videoUrl: 'https://github.com/Frank17xx/public/releases/download/ewffws/Como.juagr.con.bots.en.los.tres.PVZ.mp4',
    previewUrl: 'https://github.com/Frank17xx/public/releases/download/ewffws/Como.juagr.con.bots.en.los.tres.PVZ.mp4'
}];
let tutorialItems = tutorialFallbackItems;
let tutorialCatalogRequest = null;

function isTutorialHttpsUrl(value) {
    if (typeof value !== 'string' || !value.trim()) return false;
    try { return new URL(value).protocol === 'https:'; }
    catch { return false; }
}

function normalizeTutorialCatalog(data) {
    if (!Array.isArray(data?.tutorials)) return [];
    const ids = new Set();
    return data.tutorials.filter(item => {
        if (!item || typeof item.id !== 'string' || !/^[a-z0-9-]{1,64}$/i.test(item.id) || ids.has(item.id)) return false;
        if (!item.title || (typeof item.title !== 'string' && typeof item.title !== 'object')) return false;
        if (!isTutorialHttpsUrl(item.videoUrl)) return false;
        if (item.thumbnailUrl && !isTutorialHttpsUrl(item.thumbnailUrl)) return false;
        if (item.previewUrl && !isTutorialHttpsUrl(item.previewUrl)) return false;
        ids.add(item.id);
        return true;
    }).map(item => ({
        id: item.id,
        title: item.title,
        gameLabels: (Array.isArray(item.gameLabels) ? item.gameLabels : (typeof item.gameLabel === 'string' ? [item.gameLabel] : []))
            .filter(label => typeof label === 'string' && label.trim())
            .slice(0, 6),
        videoUrl: item.videoUrl,
        thumbnailUrl: item.thumbnailUrl || '',
        previewUrl: item.previewUrl || ''
    }));
}

function getTutorialTitle(item) {
    if (typeof item.title === 'string') return item.title;
    const lang = document.getElementById('languageSelect')?.value || localStorage.getItem('infinity_lang') || 'en-US';
    return item.title?.[lang] || item.title?.[lang.split('-')[0]] || item.title?.['en-US'] || Object.values(item.title || {})[0] || '';
}

function renderTutorialCatalog(items) {
    const grid = document.querySelector('.tutorial-video-grid');
    if (!grid) return;
    tutorialItems = items.length ? items : tutorialFallbackItems;
    grid.replaceChildren();
    tutorialItems.forEach(item => {
        const tile = document.createElement('article');
        tile.className = 'tutorial-video-tile';
        const frame = document.createElement('div');
        frame.className = 'tutorial-preview-frame';
        frame.setAttribute('role', 'button');
        frame.tabIndex = 0;
        frame.setAttribute('aria-label', window.t('tutorials.play'));
        frame.addEventListener('click', () => openTutorialPlayer(item.id));
        frame.addEventListener('keydown', event => {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                openTutorialPlayer(item.id);
            }
        });

        if (item.thumbnailUrl) {
            const image = document.createElement('img');
            image.className = 'tutorial-preview-image';
            image.src = item.thumbnailUrl;
            image.alt = '';
            image.loading = 'lazy';
            image.decoding = 'async';
            frame.appendChild(image);
            const play = document.createElement('span');
            play.className = 'tutorial-preview-play';
            play.setAttribute('aria-hidden', 'true');
            play.innerHTML = '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>';
            frame.appendChild(play);
        } else if (item.previewUrl) {
            const video = document.createElement('video');
            video.className = 'tutorial-preview-video';
            video.dataset.previewSrc = item.previewUrl;
            video.playsInline = true;
            video.preload = 'none';
            frame.appendChild(video);
        } else {
            const play = document.createElement('span');
            play.className = 'tutorial-preview-play';
            play.setAttribute('aria-hidden', 'true');
            play.innerHTML = '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>';
            frame.appendChild(play);
        }

        if (item.gameLabels.length) {
            const badges = document.createElement('div');
            badges.className = 'tutorial-game-badges';
            item.gameLabels.forEach(label => {
                const badge = document.createElement('span');
                badge.className = 'tutorial-game-badge';
                badge.textContent = label;
                badges.appendChild(badge);
            });
            frame.appendChild(badges);
        }
        const copy = document.createElement('div');
        copy.className = 'tutorial-tile-copy';
        const title = document.createElement('strong');
        title.dataset.tutorialId = item.id;
        title.textContent = getTutorialTitle(item);
        copy.appendChild(title);
        tile.append(frame, copy);
        grid.appendChild(tile);
    });
    if (document.getElementById('tab-tutorials')?.classList.contains('active')) playTutorialPreview();
}

window.refreshTutorialCatalogLanguage = function () {
    document.querySelectorAll('.tutorial-tile-copy strong[data-tutorial-id]').forEach(title => {
        const item = tutorialItems.find(tutorial => tutorial.id === title.dataset.tutorialId);
        if (item) title.textContent = getTutorialTitle(item);
    });
};

async function loadTutorialCatalog() {
    if (tutorialCatalogRequest) return tutorialCatalogRequest;
    if (!window._tutorialCatalogInitialized) {
        let cached = [];
        try { cached = normalizeTutorialCatalog(JSON.parse(localStorage.getItem('infinity_tutorial_catalog') || 'null')); }
        catch { cached = []; }
        renderTutorialCatalog(cached.length ? cached : tutorialFallbackItems);
        window._tutorialCatalogInitialized = true;
    }
    tutorialCatalogRequest = (async () => {
        try {
            const response = await fetch(tutorialCatalogUrl + '?v=' + Date.now(), { cache: 'no-store' });
            if (!response.ok) throw new Error('Tutorial catalog request failed: ' + response.status);
            const catalog = normalizeTutorialCatalog(await response.json());
            if (!catalog.length) throw new Error('Tutorial catalog has no valid entries');
            tutorialItems = catalog;
            try { localStorage.setItem('infinity_tutorial_catalog', JSON.stringify({ tutorials: catalog })); }
            catch { /* Keep the remote catalog available for this session when storage is full. */ }
            renderTutorialCatalog(catalog);
        } catch (error) {
            console.warn('Using cached tutorial catalog:', error);
        } finally {
            tutorialCatalogRequest = null;
        }
    })();
    return tutorialCatalogRequest;
}

function refreshProfileHeader() {
    const name = (document.getElementById('username')?.value || '').trim();
    const lang = document.getElementById('languageSelect')?.value || 'en-US';
    const greetings = {
        'en-US': ['Welcome, {name}', 'Welcome back, {name}', 'Hello, {name}', 'Good to see you, {name}', 'Nice to see you again, {name}'],
        'es-419': ['\u00a1Bienvenido, {name}!', '\u00a1Qu\u00e9 bueno verte, {name}!', '\u00a1Hola de nuevo, {name}!', '\u00a1Nos alegra tenerte aqu\u00ed, {name}!', '\u00a1Has vuelto, {name}!'],
        'zh-CN': ['\u6b22\u8fce\u56de\u6765\uff0c{name}', '\u4f60\u597d\uff0c{name}', '\u5f88\u9ad8\u5174\u89c1\u5230\u4f60\uff0c{name}', '\u5f88\u9ad8\u5174\u518d\u6b21\u89c1\u5230\u4f60\uff0c{name}', '{name}\uff0c\u6b22\u8fce'],
        'zh-HK': ['\u6b61\u8fce\u56de\u4f86\uff0c{name}', '\u4f60\u597d\uff0c{name}', '\u5f88\u9ad8\u8208\u898b\u5230\u4f60\uff0c{name}', '\u5f88\u9ad8\u8208\u518d\u6b21\u898b\u5230\u4f60\uff0c{name}', '{name}\uff0c\u6b61\u8fce']
    };
    const choices = greetings[lang] || greetings['en-US'];
    if (!window._infinityGreeting) {
        window._infinityGreeting = { variant: Math.floor(Math.random() * 5) };
    }
    const template = choices[window._infinityGreeting.variant] || choices[0];
    const greeting = name ? template.replace('{name}', name) : template.replace('{name}', '').replace(/[,，]\s*$/, '').trim();
    const initial = name ? name.charAt(0).toUpperCase() : '?';
    const avatar = document.getElementById('profileAvatar');
    const cardAvatar = document.getElementById('profileCardAvatar');
    const navGreeting = document.getElementById('profileGreeting');
    const cardGreeting = document.getElementById('profileCardGreeting');
    [avatar, cardAvatar].forEach(function (element) {
        if (!element) return;
        if (window._profileAvatarData) {
            element.textContent = '';
            let image = element.querySelector('img');
            if (!image) {
                image = document.createElement('img');
                image.className = 'profile-avatar-image';
                image.alt = '';
                element.appendChild(image);
            }
            image.src = window._profileAvatarData;
        } else {
            element.querySelector('img')?.remove();
            element.textContent = initial;
        }
    });
    if (navGreeting) navGreeting.textContent = greeting;
    if (cardGreeting) cardGreeting.textContent = greeting;
}

function switchTab(tab) {
    document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.nav-btn').forEach(el => el.classList.remove('active'));
    document.getElementById('tab-' + tab).classList.add('active');
    const activeNav = document.querySelector('[data-tab="' + tab + '"]');
    if (activeNav) activeNav.classList.add('active');
    if (tab === 'profile') refreshProfileHeader();
    if (tab === 'docs') switchDoc('quickstart');
    if (tab === 'instances') send('getInstances');
    if (tab === 'join' && typeof pingAllServers === 'function') pingAllServers();
    if (tab === 'browser') {
        refreshBrowser();
        if (typeof startBrowserAutoRefresh === 'function') startBrowserAutoRefresh();
    } else {
        if (typeof stopBrowserAutoRefresh === 'function') stopBrowserAutoRefresh();
    }
    syncFloatingFooter(tab);
    if (tab === 'tutorials') { loadTutorialCatalog(); playTutorialPreview(); }
    else pauseTutorialPreview();
}

function playTutorialPreview() {
    document.querySelectorAll('.tutorial-preview-video').forEach(video => {
        const previewUrl = video.dataset.previewSrc;
        if (!previewUrl) return;
        const fitPreviewToVideo = () => {
            if (!video.videoWidth || !video.videoHeight) return;
            const frame = video.closest('.tutorial-preview-frame');
            if (frame) frame.style.aspectRatio = video.videoWidth + ' / ' + video.videoHeight;
        };
        if (!video.dataset.previewSizingBound) {
            video.dataset.previewSizingBound = 'true';
            video.addEventListener('loadedmetadata', fitPreviewToVideo);
            video.addEventListener('canplay', () => {
                if (document.getElementById('tab-tutorials')?.classList.contains('active') && video.paused && !document.body.classList.contains('tutorial-player-open'))
                    video.play().catch(() => {});
            });
        }
        if (video.getAttribute('src') !== previewUrl) {
            video.src = previewUrl;
            video.load();
        }
        fitPreviewToVideo();
        video.muted = true;
        video.defaultMuted = true;
        video.loop = true;
        video.autoplay = true;
        video.play().catch(() => {});
    });
}

function pauseTutorialPreview() {
    document.querySelectorAll('.tutorial-preview-video').forEach(video => {
        video.pause();
        video.currentTime = 0;
    });
}

function openTutorialPlayer(id) {
    const backdrop = document.getElementById('tutorialPlayerBackdrop');
    const video = document.getElementById('tutorialPlayerVideo');
    const item = tutorialItems.find(tutorial => tutorial.id === id) || tutorialItems[0];
    if (!item || !backdrop || !video) return;
    pauseTutorialPreview();
    document.getElementById('tutorialPlayerTitle').textContent = getTutorialTitle(item);
    video.dataset.tutorialId = item.id;
    delete video.dataset.restoredTutorialId;
    video.pause();
    video.src = item.videoUrl;
    video.poster = item.thumbnailUrl || '';
    video.load();
    backdrop.classList.add('is-open');
    backdrop.setAttribute('aria-hidden', 'false');
    document.body.classList.add('tutorial-player-open');
    initTutorialControls(video);
    video.muted = false;
    video.play().catch(() => {});
}

function closeTutorialPlayer() {
    const backdrop = document.getElementById('tutorialPlayerBackdrop');
    const video = document.getElementById('tutorialPlayerVideo');
    if (!backdrop || !video) return;
    saveTutorialPosition(video, true);
    video.pause();
    backdrop.classList.remove('is-open');
    backdrop.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('tutorial-player-open');
    video.removeAttribute('src');
    video.removeAttribute('poster');
    video.load();
    playTutorialPreview();
}

let tutorialPlaybackFeedbackTimer = 0;
function showTutorialPlaybackFeedback(isPlaying) {
    const feedback = document.getElementById('tutorialPlaybackFeedback');
    if (!feedback) return;
    feedback.innerHTML = isPlaying
        ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>'
        : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>';
    feedback.classList.remove('is-visible');
    void feedback.offsetWidth;
    feedback.classList.add('is-visible');
    clearTimeout(tutorialPlaybackFeedbackTimer);
    tutorialPlaybackFeedbackTimer = setTimeout(() => feedback.classList.remove('is-visible'), 620);
}

function saveTutorialPosition(video, force = false, positionOverride = null) {
    const tutorialId = video.dataset.tutorialId;
    const position = positionOverride === null ? video.currentTime : positionOverride;
    if (!tutorialId || !Number.isFinite(position) || position < 0) return;
    const positions = window._tutorialPositions || (window._tutorialPositions = {});
    positions[tutorialId] = position;
    try { localStorage.setItem('infinity_tutorial_positions', JSON.stringify(positions)); } catch { }
    const now = Date.now();
    if (!force && now - (window._tutorialPositionLastSavedAt || 0) < 2500) return;
    window._tutorialPositionLastSavedAt = now;
    send('saveProfile', { tutorialId, tutorialPosition: position });
}

function restoreTutorialPosition(video) {
    const tutorialId = video.dataset.tutorialId;
    if (!tutorialId || video.dataset.restoredTutorialId === tutorialId || !Number.isFinite(video.duration) || video.duration <= 0) return;
    video.dataset.restoredTutorialId = tutorialId;
    let positions = window._tutorialPositions;
    if (!positions) {
        try { positions = JSON.parse(localStorage.getItem('infinity_tutorial_positions') || '{}'); } catch { positions = {}; }
    }
    const position = Number(positions?.[tutorialId]);
    if (Number.isFinite(position) && position > 0)
        video.currentTime = Math.min(position, Math.max(0, video.duration - 0.5));
}

document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && document.getElementById('tutorialPlayerBackdrop')?.classList.contains('is-open'))
        closeTutorialPlayer();
});

function initTutorialControls(video) {
    if (video.dataset.controlsReady) return;
    video.dataset.controlsReady = 'true';
    const playButton = document.getElementById('tutorialPlayPause');
    const muteButton = document.getElementById('tutorialMute');
    const seek = document.getElementById('tutorialSeek');
    const volume = document.getElementById('tutorialVolume');
    const time = document.getElementById('tutorialTime');
    const fullscreen = document.getElementById('tutorialFullscreen');
    let savedVolume = Number.isFinite(window._tutorialVolumePreference) ? window._tutorialVolumePreference : 1;
    if (!Number.isFinite(window._tutorialVolumePreference)) {
        try {
            const storedVolume = localStorage.getItem('infinity_tutorial_volume');
            if (storedVolume !== null && Number.isFinite(Number(storedVolume)))
                savedVolume = Math.max(0, Math.min(1, Number(storedVolume)));
        } catch { /* The native preference is the persistent source of truth. */ }
    }
    video.volume = savedVolume;
    volume.value = String(savedVolume);
    volume.style.setProperty('--volume-level', (savedVolume * 100) + '%');
    const icons = {
        play: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m8 5 12 7-12 7z"/></svg>',
        pause: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 5v14M15 5v14"/></svg>',
        sound: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/></svg>',
        muted: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="m16 9 5 6m0-6-5 6"/></svg>'
    };
    const format = value => {
        if (!Number.isFinite(value)) return '0:00';
        const seconds = Math.floor(value);
        return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
    };
    const updatePlay = () => {
        const playing = !video.paused && !video.ended;
        playButton.querySelector('span').innerHTML = playing ? icons.pause : icons.play;
        const label = window.t(playing ? 'tutorials.pause' : 'tutorials.play');
        playButton.setAttribute('aria-label', label);
        playButton.title = label;
    };
    const updateMute = () => {
        const muted = video.muted || video.volume === 0;
        muteButton.querySelector('span').innerHTML = muted ? icons.muted : icons.sound;
        const label = window.t(muted ? 'tutorials.unmute' : 'tutorials.mute');
        muteButton.setAttribute('aria-label', label);
        muteButton.title = label;
    };
    const updateTime = () => {
        const duration = Number.isFinite(video.duration) ? video.duration : 0;
        time.textContent = format(video.currentTime) + ' / ' + format(duration);
        if (!seek.matches(':active')) {
            seek.value = duration ? String(Math.round(video.currentTime / duration * 1000)) : '0';
            seek.style.setProperty('--seek-progress', duration ? (video.currentTime / duration * 100) + '%' : '0%');
        }
    };
    const togglePlayback = () => {
        if (video.paused) video.play().then(() => showTutorialPlaybackFeedback(true)).catch(() => {});
        else { video.pause(); showTutorialPlaybackFeedback(false); }
    };
    playButton.addEventListener('click', togglePlayback);
    video.addEventListener('click', togglePlayback);
    muteButton.addEventListener('click', () => { video.muted = !video.muted; updateMute(); });
    seek.addEventListener('input', () => {
        seek.style.setProperty('--seek-progress', (Number(seek.value) / 10) + '%');
        if (Number.isFinite(video.duration) && video.duration > 0)
            video.currentTime = Number(seek.value) / 1000 * video.duration;
    });
    volume.addEventListener('input', () => {
        video.volume = Number(volume.value);
        volume.style.setProperty('--volume-level', (video.volume * 100) + '%');
        window._tutorialVolumePreference = video.volume;
        window._tutorialVolumeChangedByUser = true;
        try { localStorage.setItem('infinity_tutorial_volume', String(video.volume)); }
        catch { /* Native preferences persist the volume across sessions. */ }
        video.muted = video.volume === 0;
        updateMute();
        clearTimeout(window._tutorialVolumeSaveTimer);
        window._tutorialVolumeSaveTimer = setTimeout(() => send('saveProfile', { tutorialVolume: video.volume }), 200);
    });
    volume.addEventListener('change', () => send('saveProfile', { tutorialVolume: video.volume }));
    fullscreen.addEventListener('click', () => {
        const frame = document.querySelector('.tutorial-player-frame');
        if (!document.fullscreenElement) frame?.requestFullscreen?.();
        else document.exitFullscreen?.();
    });
    video.addEventListener('play', updatePlay);
    video.addEventListener('pause', () => { updatePlay(); saveTutorialPosition(video, true); });
    video.addEventListener('ended', () => { updatePlay(); saveTutorialPosition(video, true, 0); });
    video.addEventListener('timeupdate', () => { updateTime(); saveTutorialPosition(video); });
    video.addEventListener('loadedmetadata', () => { restoreTutorialPosition(video); updateTime(); });
    video.addEventListener('durationchange', updateTime);
    video.addEventListener('volumechange', updateMute);
    updatePlay();
    updateMute();
    updateTime();
}

function applyTutorialVolumePreference(value) {
    const volume = Number(value);
    if (!Number.isFinite(volume) || window._tutorialVolumeChangedByUser) return;
    const normalizedVolume = Math.max(0, Math.min(1, volume));
    window._tutorialVolumePreference = normalizedVolume;
    try { localStorage.setItem('infinity_tutorial_volume', String(normalizedVolume)); } catch { }
    const playerVolume = document.getElementById('tutorialVolume');
    const video = document.getElementById('tutorialPlayerVideo');
    if (playerVolume) {
        playerVolume.value = String(normalizedVolume);
        playerVolume.style.setProperty('--volume-level', (normalizedVolume * 100) + '%');
    }
    if (video) video.volume = normalizedVolume;
}

// host sub-tabs (network, map & mode, modifiers, anticheat, playlist)
function switchHostTab(tab) {
    document.querySelectorAll('.host-sub-content').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.host-sub-tab').forEach(el => el.classList.remove('active'));
    document.getElementById('htab-' + tab).classList.add('active');
    document.querySelector('.host-sub-tab[data-htab="' + tab + '"]').classList.add('active');
}

// instance server sub-tabs (map, modifiers, anticheat) - shared by srv and mod scopes
function switchSrvSubTab(scope, tab) {
    document.querySelectorAll('.srv-sub-content[data-stab-scope="' + scope + '"]').forEach(el => el.classList.remove('active'));
    var parent = document.getElementById('stab-' + scope + '-' + tab);
    if (parent) parent.classList.add('active');
    var tabBar = parent ? parent.closest('.srv-ctrl-scroll')?.previousElementSibling : null;
    if (tabBar && tabBar.classList.contains('srv-sub-tabs')) {
        tabBar.querySelectorAll('.srv-sub-tab').forEach(el => el.classList.remove('active'));
        tabBar.querySelector('.srv-sub-tab[data-stab="' + tab + '"]')?.classList.add('active');
    }
    if (tab === 'bans' && typeof fetchLocalBans === 'function') fetchLocalBans();
    if (tab === 'history' && typeof updateHistoryTab === 'function') updateHistoryTab();
}

function syncFloatingFooter(tab) {
    const currentTab = tab || document.querySelector('.tab-content.active')?.id?.replace('tab-', '') || 'join';
    const footer = document.getElementById('floatingActionFooter');
    const joinBtn = document.getElementById('floatingJoinButton');
    const hostBtn = document.getElementById('floatingHostButton');
    const playlistBtn = document.getElementById('floatingPlaylistButton');
    const playlistCopyBtn = document.getElementById('floatingPlaylistCopyButton');
    const playlistSaveBtn = document.getElementById('floatingPlaylistSaveButton');
    const profileSaveBtn = document.getElementById('floatingProfileSaveButton');

    if (!footer) {
        return;
    }

    [joinBtn, hostBtn, playlistBtn, playlistCopyBtn, playlistSaveBtn, profileSaveBtn].forEach(button => {
        if (button) {
            button.style.display = 'none';
        }
    });

    if (currentTab === 'join') {
        footer.classList.remove('hidden');
        joinBtn.style.display = 'inline-flex';
        return;
    }

    if (currentTab === 'host') {
        footer.classList.remove('hidden');
        hostBtn.style.display = 'inline-flex';
        return;
    }

    if (currentTab === 'playlists') {
        footer.classList.remove('hidden');
        playlistBtn.style.display = 'inline-flex';
        playlistCopyBtn.style.display = 'inline-flex';
        playlistSaveBtn.style.display = 'inline-flex';
        return;
    }

    if (currentTab === 'profile' && window._profileDirty) {
        footer.classList.remove('hidden');
        profileSaveBtn.style.display = 'inline-flex';
        return;
    }

    footer.classList.add('hidden');
}

function getGame() { return document.getElementById('gameSelector').value; }

const GAME_LABELS = {
    'GW1': 'Garden Warfare 1',
    'GW2': 'Garden Warfare 2',
    'BFN': 'Battle for Neighborville'
};

function toggleGamePicker() {
    document.getElementById('gamePicker').classList.toggle('open');
}

function selectGame(game) {
    document.getElementById('gameSelector').value = game;
    document.getElementById('gamePickerLabel').textContent = GAME_LABELS[game] || game;
    const selectedOption = document.querySelector('.game-picker-option[data-game="' + game + '"]');
    if (selectedOption) {
        const iconSrc = selectedOption.querySelector('img').src;
        document.getElementById('gamePickerIcon').src = iconSrc;
    }
    document.querySelectorAll('.game-picker-option').forEach(opt => {
        opt.classList.toggle('selected', opt.dataset.game === game);
    });
    document.getElementById('gamePicker').classList.remove('open');
    onGameChanged();
}

document.addEventListener('click', function(e) {
    const picker = document.getElementById('gamePicker');
    if (picker && !picker.contains(e.target)) {
        picker.classList.remove('open');
    }
});

const GAME_INFO = {
    'GW1': { title: 'Garden Warfare 1' },
    'GW2': { title: 'Garden Warfare 2' },
    'BFN': { title: 'Battle for Neighborville' }
};

function updateGameBranding() {
    const game = getGame();
    const bgName = document.getElementById('gameBgName');
    const bgIcon = document.getElementById('gameBgIcon');
    if (bgName) bgName.textContent = game;

    const selectedOption = document.querySelector('.game-picker-option[data-game="' + game + '"]');
    const iconSrc = selectedOption ? selectedOption.querySelector('img').src : '';
    if (bgIcon && iconSrc) bgIcon.src = iconSrc;

    const bgData = document.getElementById('bgData' + game);
    const bgSrc = bgData ? bgData.src : '';

    const info = GAME_INFO[game] || GAME_INFO['GW2'];
    ['join', 'host'].forEach(function(tab) {
        var bgEl = document.getElementById(tab + 'GameInfoBg');
        var iconEl = document.getElementById(tab + 'GameInfoIcon');
        var titleEl = document.getElementById(tab + 'GameInfoTitle');
        if (bgEl && bgSrc) bgEl.src = bgSrc;
        if (iconEl && iconSrc) iconEl.src = iconSrc;
        if (titleEl) titleEl.textContent = info.title;
    });
}

function onGameChanged() {
    const game = getGame();
    const isBFN = game === 'BFN';
    const isGW1 = game === 'GW1';
    const fovGroup = document.getElementById('fovGroup');
    if (fovGroup) fovGroup.style.display = isGW1 ? 'none' : '';
    if (window.updateFovBounds) window.updateFovBounds();
    document.getElementById('username').maxLength = isBFN ? 16 : 32;
    if (window.refreshProfileNameHint) window.refreshProfileNameHint();
    document.getElementById('aiBackfillGroup').style.display = isBFN ? '' : 'none';
    document.getElementById('hostedModeGroup').style.display = (game === 'GW2') ? '' : 'none';
    document.getElementById('hostAnticheatTab').style.display = (game === 'GW2') ? '' : 'none';
    // if switching away from GW2 while on anticheat tab, go back to network
    if (game !== 'GW2') {
        var activeHtab = document.querySelector('.host-sub-tab.active');
        if (activeHtab && activeHtab.dataset.htab === 'anticheat') switchHostTab('network');
    }
    document.getElementById('startPointGroup').style.display = isBFN ? '' : 'none';
    document.getElementById('startPointValueGroup').style.display = isBFN ? '' : 'none';
    document.getElementById('variantGroup').style.display = isGW1 ? '' : 'none';
    const levelPickerLabel = document.getElementById('levelPickerLabel');
    if (levelPickerLabel) {
        levelPickerLabel.setAttribute('data-i18n', isBFN ? 'tabs.dsub_label' : 'mapmode.level_label');
        levelPickerLabel.textContent = t(isBFN ? 'tabs.dsub_label' : 'mapmode.level_label');
    }
    populateLevelPicker(true);
    populateModePicker();
    if (isBFN) populateStartPointPicker();
    syncPickerCompatibility();
    populateModifierToggles();
    onInclusionChanged();
    syncSegmentedGroup('todPicker');
    syncSegmentedGroup('hostedModePicker');
    syncRelayUi('join');
    syncRelayUi('host');
    syncFloatingFooter();
    updateGameBranding();
    if (!isApplyingBackendState) {
        send('gameChanged', { game });
    }
}

window.refreshProfileNameHint = function() {
    var usernameHint = document.getElementById('usernameHint');
    if (!usernameHint) return;
    var maxLength = getGame() === 'BFN' ? 16 : 32;
    usernameHint.textContent = t('profile.display_name_length_hint', { max: maxLength });
};
