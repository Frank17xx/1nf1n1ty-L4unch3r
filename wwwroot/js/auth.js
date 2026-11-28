// Optional EA sign-in and Infinity identity setup for servers that require it.
window._eaLoggedIn = false;
window._identityRegistered = false;
window._identityUsername = '';
window._eaDisplayName = '';

function showAuthModal() {
    const modal = document.getElementById('authModalBackdrop');
    const status = document.getElementById('authStatus');
    if (!modal) return;
    modal.style.display = 'flex';
    if (status) { status.textContent = ''; status.className = 'auth-status'; }
    const btn = document.getElementById('authLoginBtn');
    if (btn) btn.disabled = false;
}

function hideAuthModal() {
    const modal = document.getElementById('authModalBackdrop');
    if (modal) modal.style.display = 'none';
}

function showIdentityModalFromProfile() {
    showIdentityModal(window._eaDisplayName, []);
}

function hideIdentityModal() {
    const modal = document.getElementById('identityModalBackdrop');
    if (modal) modal.style.display = 'none';
}

function startEaLogin() {
    const btn = document.getElementById('profileEaLoginBtn') || document.getElementById('authLoginBtn');
    const statuses = [document.getElementById('profileAuthStatus'), document.getElementById('authStatus')].filter(Boolean);
    if (btn && btn.disabled) return;
    if (window._eaLoginWatchdog) clearTimeout(window._eaLoginWatchdog);
    if (btn) btn.disabled = true;
    statuses.forEach(function(status) { status.textContent = t('auth.opening_ea'); status.className = 'auth-status waiting'; });
    try {
        if (!window.external || typeof window.external.sendMessage !== 'function')
            throw new Error(t('auth.bridge_unavailable'));
        send('eaLogin', {});
        // Recover if the native host never acknowledges or completes the flow.
        window._eaLoginWatchdog = setTimeout(function() {
            if (!btn || !btn.disabled) return;
            btn.disabled = false;
            statuses.forEach(function(status) {
                status.textContent = t('auth.open_timeout');
                status.className = 'auth-status error';
            });
        }, 45000);
    } catch (error) {
        if (window._eaLoginWatchdog) clearTimeout(window._eaLoginWatchdog);
        if (btn) btn.disabled = false;
        statuses.forEach(function(status) { status.textContent = error.message || t('auth.login_failed'); status.className = 'auth-status error'; });
    }
}

function handleAuthLoginProgress(data) {
    const statuses = [document.getElementById('profileAuthStatus'), document.getElementById('authStatus')].filter(Boolean);
    if (window._eaLoginWatchdog) clearTimeout(window._eaLoginWatchdog);
    const exchanging = data.stage === 'exchanging';
    const key = exchanging ? 'auth.finishing_ea' : 'auth.opening_ea';
    statuses.forEach(function(status) { status.textContent = t(key); status.className = 'auth-status waiting'; });
    window._eaLoginWatchdog = setTimeout(function() {
        const btn = document.getElementById('profileEaLoginBtn') || document.getElementById('authLoginBtn');
        if (btn) btn.disabled = false;
        statuses.forEach(function(status) {
            status.textContent = t(exchanging ? 'auth.finish_timeout' : 'auth.open_timeout');
            status.className = 'auth-status error';
        });
    }, 45000);
}

function logoutEaAccount() { send('eaLogout', {}); }

function updateAccountSignIn() {
    const signedOut = document.getElementById('profileSignedOutBlock');
    const signedIn = document.getElementById('profileSignedInBlock');
    const accountStatus = document.getElementById('eaAccountStatus');
    const identityStatus = document.getElementById('eaIdentityStatus');
    const setupButton = document.getElementById('identitySetupBtn');
    if (signedOut) signedOut.style.display = window._eaLoggedIn ? 'none' : '';
    if (signedIn) signedIn.style.display = window._eaLoggedIn ? '' : 'none';
    if (accountStatus) accountStatus.textContent = window._eaLoggedIn
        ? t('auth.logged_in_as', { name: window._eaDisplayName || '' }) : '';
    if (identityStatus) identityStatus.textContent = window._identityRegistered
        ? t('auth.identity_username_hint') + ': ' + window._identityUsername
        : (window._eaLoggedIn ? t('identity.setup_hint') : '');
    if (setupButton) setupButton.style.display = window._identityRegistered ? 'none' : '';
}

function handleAuthStatus(data) {
    window._eaLoggedIn = !!data.loggedIn;
    window._eaDisplayName = data.displayName || '';
    updateAccountSignIn();
    // The session is restored silently; signing in is never required to use Infinity.
}

function handleAuthLoginResult(data) {
    const btn = document.getElementById('profileEaLoginBtn') || document.getElementById('authLoginBtn');
    const statuses = [document.getElementById('profileAuthStatus'), document.getElementById('authStatus')].filter(Boolean);
    if (window._eaLoginWatchdog) clearTimeout(window._eaLoginWatchdog);
    if (data.ok) {
        window._eaLoggedIn = true;
        window._eaDisplayName = data.displayName || '';
        statuses.forEach(function(status) { status.textContent = ''; status.className = 'auth-status'; });
        updateAccountSignIn();
        hideAuthModal();
    } else {
        if (btn) btn.disabled = false;
        const cancelled = data.cancelled || data.error === 'Login cancelled';
        statuses.forEach(function(status) {
            status.textContent = cancelled ? t('auth.login_cancelled') : (data.error || t('auth.login_failed'));
            status.className = cancelled ? 'auth-status' : 'auth-status error';
        });
    }
}

function handleAuthLogoutResult(data) {
    if (!data.ok) return;
    window._eaLoggedIn = false;
    window._identityRegistered = false;
    window._identityUsername = '';
    window._eaDisplayName = '';
    updateAccountSignIn();
}

function handleIdentityStatus(data) {
    if (data.registered) {
        window._identityRegistered = true;
        window._identityUsername = data.username || '';
        updateAccountSignIn();
        hideIdentityModal();
        return;
    }
    window._identityRegistered = false;
    updateAccountSignIn();
    if (window._eaLoggedIn && data.eaDisplayName) {
        window._eaDisplayName = data.eaDisplayName;
        showIdentityModal(data.eaDisplayName, data.ownedGames || []);
    }
}

function showIdentityModal(eaDisplayName, ownedGames) {
    const name = document.getElementById('identityConfirmEaName');
    const list = document.getElementById('identityConfirmGamesList');
    const confirmStep = document.getElementById('identityConfirmStep');
    const usernameStep = document.getElementById('identityUsernameStep');
    if (!document.getElementById('identityModalBackdrop')) return;
    if (confirmStep) confirmStep.style.display = '';
    if (usernameStep) usernameStep.style.display = 'none';
    if (name) name.textContent = eaDisplayName || '';
    if (list) {
        list.innerHTML = '';
        const games = ownedGames || [];
        (games.length ? games : [t('auth.no_games_found')]).forEach(function(game) {
            const item = document.createElement('li');
            item.textContent = game;
            list.appendChild(item);
        });
    }
    const status = document.getElementById('identityConfirmStatus');
    if (status) { status.textContent = ''; status.className = 'auth-status'; }
    document.getElementById('identityModalBackdrop').style.display = 'flex';
    window.focus();
    setTimeout(function() { window.focus(); }, 100);
}

function proceedToUsernameStep() {
    const confirmStep = document.getElementById('identityConfirmStep');
    const usernameStep = document.getElementById('identityUsernameStep');
    if (confirmStep) confirmStep.style.display = 'none';
    if (usernameStep) usernameStep.style.display = '';
    const input = document.getElementById('identityUsernameInput');
    if (input) { input.value = ''; setTimeout(function() { input.focus(); }, 80); }
}

function submitIdentityRegistration() {
    const input = document.getElementById('identityUsernameInput');
    const status = document.getElementById('identityRegStatus');
    const btn = document.getElementById('identityRegisterBtn');
    const username = input ? input.value.trim() : '';
    if (username.length < 3 || username.length > 32) {
        if (status) { status.textContent = t('auth.username_length_error'); status.className = 'auth-status error'; }
        return;
    }
    if (!/^[a-zA-Z0-9][a-zA-Z0-9 _-]*[a-zA-Z0-9]$/.test(username) && !/^[a-zA-Z0-9]$/.test(username)) {
        if (status) { status.textContent = t('auth.username_chars_error'); status.className = 'auth-status error'; }
        return;
    }
    if (btn) btn.disabled = true;
    if (status) { status.textContent = t('auth.registering'); status.className = 'auth-status waiting'; }
    send('registerIdentity', { username: username });
}

function handleRegisterResult(data) {
    const status = document.getElementById('identityRegStatus');
    const btn = document.getElementById('identityRegisterBtn');
    if (data.ok) {
        window._identityRegistered = true;
        window._identityUsername = data.username || '';
        updateAccountSignIn();
        hideIdentityModal();
    } else {
        if (btn) btn.disabled = false;
        if (status) { status.textContent = data.error || t('auth.registration_failed'); status.className = 'auth-status error'; }
    }
}

// Keep the profile action explicitly wired in Photino's embedded WebView.
// Inline HTML handlers can be missed by cached/older rendered documents.
const profileEaLoginButton = document.getElementById('profileEaLoginBtn');
if (profileEaLoginButton) profileEaLoginButton.addEventListener('click', startEaLogin);

Object.assign(window, {
    startEaLogin,
    handleAuthLoginProgress,
    showAuthModal,
    hideAuthModal,
    logoutEaAccount,
    showIdentityModalFromProfile,
    hideIdentityModal,
    proceedToUsernameStep,
    submitIdentityRegistration
});
