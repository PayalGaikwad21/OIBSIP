(function () {
  const alertEl = document.getElementById('dashboard-alert');
  const logoutBtn = document.getElementById('logout-btn');

  function showDashboardError(message) {
    if (!alertEl) return;
    alertEl.textContent = message;
    alertEl.className = 'alert alert-error';
  }

  function formatMemberDate(dateValue) {
    if (!dateValue) return 'Just now';
    const parsed = new Date(dateValue);
    if (Number.isNaN(parsed.getTime())) return 'Active Member';
    return parsed.toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  }

  function renderUser(user) {
    const fullName = user.fullName || 'User';
    const email = user.email || '';
    const initial = fullName.trim().charAt(0).toUpperCase() || 'U';

    const avatarEl = document.getElementById('user-avatar');
    const topbarNameEl = document.getElementById('topbar-user-name');
    const welcomeNameEl = document.getElementById('welcome-name');
    const fullNameEl = document.getElementById('user-full-name');
    const emailEl = document.getElementById('user-email');
    const createdAtEl = document.getElementById('user-created-at');

    if (avatarEl) avatarEl.textContent = initial;
    if (topbarNameEl) topbarNameEl.textContent = fullName;
    if (welcomeNameEl) welcomeNameEl.textContent = fullName;
    if (fullNameEl) fullNameEl.textContent = fullName;
    if (emailEl) emailEl.textContent = email;
    if (createdAtEl) createdAtEl.textContent = formatMemberDate(user.createdAt);
  }

  async function verifySessionAndLoadUser() {
    try {
      const response = await fetch('/api/auth/me', {
        method: 'GET',
        cache: 'no-store',
        credentials: 'same-origin'
      });

      if (response.status === 401 || !response.ok) {
        window.location.replace('/');
        return;
      }

      const data = await response.json();
      if (!data.success || !data.user) {
        window.location.replace('/');
        return;
      }

      renderUser(data.user);
    } catch (_err) {
      showDashboardError('Could not verify your session. Redirecting to sign in...');
      setTimeout(() => {
        window.location.replace('/');
      }, 1000);
    }
  }

  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      logoutBtn.disabled = true;
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          cache: 'no-store',
          credentials: 'same-origin'
        });
      } catch (_err) {
        // Proceed to login redirect even if network request had a transient issue
      } finally {
        window.location.replace('/');
      }
    });
  }

  // Re-verify session if browser restores page via Back/Forward cache (bfcache)
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
      verifySessionAndLoadUser();
    }
  });

  verifySessionAndLoadUser();
})();
