document.addEventListener('DOMContentLoaded', function () {
    renderPickerOptions('modePicker');
    renderPickerOptions('browserFilterGame');
    updatePickerTrigger('browserFilterGame');
    renderPickerOptions('browserSort');
    renderPickerOptions('browserFilterModded');
    renderPickerOptions('broadcastDuration');
    renderPickerOptions('modSayDuration');
    renderPickerOptions('srvSayToPlayerSelect');
    syncPickerCompatibility();
    populateModifierToggles();
    onInclusionChanged();
    syncSegmentedGroup('todPicker');
    syncSegmentedGroup('hostedModePicker');
    syncRelayUi('join');
    syncRelayUi('host');
    syncFloatingFooter('join');
    addPlaylistEntry();
    initMotdEditor();
    buildMotdColorPresets();
    send('getTranslationsList', {});
    // A fresh install has no saved language yet. Match the OS/browser locale so
    // the first-run terms dialog is readable before the user reaches Settings.
    let initialLanguage = localStorage.getItem('infinity_lang');
    if (!initialLanguage) {
        const preferredLanguage = (navigator.languages && navigator.languages[0]) || navigator.language || 'en-US';
        if (/^es(?:-|$)/i.test(preferredLanguage)) initialLanguage = 'es-419';
        else if (/^zh(?:-|$)/i.test(preferredLanguage)) {
            initialLanguage = /(?:^zh-(?:HK|TW|MO)|Hant)/i.test(preferredLanguage) ? 'zh-HK' : 'zh-CN';
        } else initialLanguage = 'en-US';
        try { localStorage.setItem('infinity_lang', initialLanguage); } catch (e) { }
    }
    window._requestedI18nLang = initialLanguage;
    send('getTranslations', { lang: initialLanguage });
    send('checkTos', {});
});

document.addEventListener('click', function (event) {
    const anchor = event.target.closest('a.external-link, a[href^="http://"], a[href^="https://"]');
    if (anchor) {
        event.preventDefault();
        send('openExternal', { url: anchor.href });
        return;
    }

    if (!event.target.closest('.smart-picker')) {
        document.querySelectorAll('.smart-picker-panel.open').forEach(panel => {
            const selectId = panel.id.replace(/Panel$/, '');
            if (typeof closePicker === 'function') closePicker(selectId);
            else panel.classList.remove('open');
        });
    }
});

document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') {
        const panel = document.querySelector('.smart-picker-panel.open');
        if (panel) {
            const selectId = panel.id.replace(/Panel$/, '');
            if (typeof closePicker === 'function') closePicker(selectId);
            const trigger = document.getElementById(selectId + 'Trigger');
            if (trigger) trigger.focus();
            event.preventDefault();
            return;
        }
    }
    const key = event.key.toLowerCase();
    if ((event.ctrlKey && ['u', 'r'].includes(key)) ||
        event.key === 'F5' ||
        event.key === 'F12' ||
        (event.ctrlKey && event.shiftKey && ['i', 'j', 'c'].includes(key))) {
        event.preventDefault();
        event.stopPropagation();
    }
});
