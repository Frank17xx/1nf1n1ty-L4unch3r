// i18n translation system
// usage: t('key') or t('key', {var: value}) for {var} interpolation
// html: add data-i18n="key" on elements whose textContent should be translated
//       add data-i18n-placeholder="key" for input placeholders
//       add data-i18n-title="key" for title attributes
//       add data-i18n-tip="key" for data-tip tooltip attributes

window._i18nStrings = {};
window._i18nLangMeta = {};
// Track the latest requested locale so a slower startup response cannot
// overwrite the user's saved language with the browser's initial locale.
window._requestedI18nLang = null;

window.t = function(key, vars) {
    var str = window._i18nStrings[key];
    if (str === undefined) return key;
    if (vars) {
        str = str.replace(/\{(\w+)\}/g, function(_, k) {
            return vars[k] !== undefined ? String(vars[k]) : '{' + k + '}';
        });
    }
    return str;
};

window.onTranslationsList = function(data) {
    var select = document.getElementById('languageSelect');
    if (!select || !data.langs) return;
    // migrate old underscore-format locale codes to BCP 47 (e.g. zh_hk -> zh-HK, es_419 -> es-419)
    var _storedLang = localStorage.getItem('infinity_lang');
    if (_storedLang && _storedLang.indexOf('_') !== -1) {
        var _parts = _storedLang.split('_');
        var _normalized = _parts[0].toLowerCase() + '-' + (/^\d+$/.test(_parts[1]) ? _parts[1] : _parts[1].toUpperCase());
        localStorage.setItem('infinity_lang', _normalized);
    }
    var current = localStorage.getItem('infinity_lang') || 'en-US';
    select.innerHTML = '';
    data.langs.forEach(function(item) {
        var lang   = typeof item === 'string' ? item : item.lang;
        var name   = (typeof item === 'object' && item.name)   ? item.name   : lang;
        var author = (typeof item === 'object' && item.author) ? item.author : '';
        window._i18nLangMeta[lang] = { name: name, author: author };
        var opt = document.createElement('option');
        opt.value = lang;
        opt.textContent = name;
        if (lang === current) opt.selected = true;
        select.appendChild(opt);
    });
    if (typeof renderPickerOptions === 'function') renderPickerOptions('languageSelect');
    _updateLangAuthorHint(current);
}

window.onLanguageChanged = function(lang) {
    if (!lang) return;
    window._requestedI18nLang = lang;
    try { localStorage.setItem('infinity_lang', lang); } catch (e) { }
    // Update the profile greeting immediately; do not wait for the translation response.
    if (typeof refreshProfileHeader === 'function') refreshProfileHeader();
    if (typeof refreshModifierLocalizedSummaries === 'function') refreshModifierLocalizedSummaries();
    send('getTranslations', { lang: lang });
    send('saveProfile', {
        game: getGame(),
        username: document.getElementById('username')?.value || '',
        fov: document.getElementById('fov')?.value || '',
        additionalArgs: document.getElementById('additionalArgs')?.value || '',
        language: lang
    });
    _updateLangAuthorHint(lang);
}

function _updateLangAuthorHint(lang) {
    var hint = document.getElementById('langAuthorHint');
    if (!hint) return;
    var cached = window._i18nLangMeta[lang];
    var author = cached ? cached.author : '';
    if (author) {
        hint.textContent = t('profile.translation_by') + ' ' + author;
        hint.style.display = '';
    } else {
        hint.style.display = 'none';
    }
}

window.applyTranslationsTo = function(root) {
    var scope = root || document;
    scope.querySelectorAll('[data-i18n]').forEach(function(el) {
        var key = el.getAttribute('data-i18n');
        var val = window._i18nStrings[key];
        if (val !== undefined) {
            el.textContent = val;
            el.dir = 'auto';
        }
    });
    scope.querySelectorAll('[data-i18n-placeholder]').forEach(function(el) {
        var key = el.getAttribute('data-i18n-placeholder');
        var val = window._i18nStrings[key];
        if (val !== undefined) el.placeholder = val;
    });
    scope.querySelectorAll('[data-i18n-title]').forEach(function(el) {
        var key = el.getAttribute('data-i18n-title');
        var val = window._i18nStrings[key];
        if (val !== undefined) el.title = val;
    });
    scope.querySelectorAll('[data-i18n-aria-label]').forEach(function(el) {
        var key = el.getAttribute('data-i18n-aria-label');
        var val = window._i18nStrings[key];
        if (val !== undefined) el.setAttribute('aria-label', val);
    });
    scope.querySelectorAll('[data-i18n-tip]').forEach(function(el) {
        var key = el.getAttribute('data-i18n-tip');
        var val = window._i18nStrings[key];
        if (val !== undefined) el.setAttribute('data-tip', val);
    });
};

window.applyDomTranslations = function() {
    document.body.style.visibility = '';
    window.applyTranslationsTo(document);
    if (typeof window.renderLauncherUpdateBanner === 'function') window.renderLauncherUpdateBanner();
    if (typeof window.refreshTutorialCatalogLanguage === 'function') window.refreshTutorialCatalogLanguage();
    // The night option uses a map-dependent tooltip, so restore its translated warning
    // after the generic data-i18n-title pass above.
    if (typeof updateNightModeTooltip === 'function') updateNightModeTooltip();
    document.querySelectorAll('.picker-option-unsupported').forEach(function(option) {
        option.setAttribute('data-unsupported-label', t('mapmode.unsupported_badge'));
    });

    // rerender picker uis whose option elements carry data-i18n translations,
    // since renderPickerOptions runs at init before translations arrive
    // (this is a bit hacky i know)
    if (typeof renderPickerOptions === 'function') {
        var translatedSelects = new Set();
        document.querySelectorAll('select option[data-i18n]').forEach(function(opt) {
            var select = opt.closest('select');
            if (select && select.id) translatedSelects.add(select.id);
        });
        translatedSelects.forEach(function(id) { renderPickerOptions(id); });
        document.querySelectorAll('select.mod-toggle[id^="modpk_"]').forEach(function(select) {
            renderPickerOptions(select.id);
        });
    }
    if (typeof addPlaylistEntry === 'function') {
        var plEntries = document.getElementById('plEntries');
        if (plEntries && !plEntries.querySelector('.pl-entry')) {
            addPlaylistEntry();
        }
    }

    // re-render author hint with now-translated "Translation by" string
    var _loadedMeta = window._i18nStrings && window._i18nStrings['_meta'];
    if (_loadedMeta && _loadedMeta.lang) _updateLangAuthorHint(_loadedMeta.lang);
    if (typeof window.refreshProfileNameHint === 'function') window.refreshProfileNameHint();
    if (typeof window.updateModStatusPill === 'function') window.updateModStatusPill();
    if (typeof window.syncRelayUi === 'function') {
        window.syncRelayUi('join');
        window.syncRelayUi('host');
    }
    if (typeof window.updateDetectedDeviceIpNote === 'function') window.updateDetectedDeviceIpNote();
    if (typeof refreshProfileHeader === 'function') refreshProfileHeader();
    if (typeof updateInstanceList === 'function') updateInstanceList();
    if (typeof updateInstanceDetailHeader === 'function') updateInstanceDetailHeader();
    if (typeof updateDetailStatus === 'function') updateDetailStatus();
    if (typeof updatePlayerList === 'function') updatePlayerList();
    // The public browser tooltip is generated dynamically and needs a rerender
    // after locale changes so its player-count label is translated as well.
    if (document.getElementById('browserList') && typeof filterBrowserList === 'function') filterBrowserList();
    if (typeof rebuildLogView === 'function') rebuildLogView();
    if (typeof rebuildConsoleView === 'function') rebuildConsoleView();
    // Dynamic documentation content and map warnings use t() at render time.
    var activeDoc = document.querySelector('.docs-nav-btn.active');
    if (activeDoc && typeof switchDoc === 'function') {
        var docId = activeDoc.getAttribute('data-doc');
        if (docId) switchDoc(docId);
    }
    if (typeof checkCompatibility === 'function') checkCompatibility();
};
