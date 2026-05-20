// Authentication module
let SESSION = null;

function getSession() {
  if (!SESSION) {
    const stored = localStorage.getItem('warepro_session');
    if (stored) SESSION = JSON.parse(stored);
  }
  return SESSION;
}

function setSession(session) {
  SESSION = session;
  localStorage.setItem('warepro_session', JSON.stringify(session));
}

function setCreateUserMode(open) {
  const modal = document.getElementById('createUserModal');
  if (!modal) return;
  if (open) {
    modal.classList.add('open');
    document.getElementById('cuAdminUsername')?.focus();
  } else {
    modal.classList.remove('open');
    resetCreateUserForm();
  }
}

function toggleCreateUserMode() {
  const modal = document.getElementById('createUserModal');
  if (!modal) return;
  setCreateUserMode(!modal.classList.contains('open'));
}

function resetCreateUserForm() {
  ['cuAdminUsername', 'cuAdminPassword', 'cuUsername', 'cuPassword', 'cuAccount'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });

  const role = document.getElementById('cuRole');
  if (role) role.value = 'operator';
}

async function readJsonOrThrow(res) {
  const payload = await res.json().catch(() => null);
  if (!res.ok) throw new Error(payload?.message || 'Request failed');
  return payload;
}

async function createUserFromLogin() {
  const adminUsername = document.getElementById('cuAdminUsername')?.value.trim();
  const adminPassword = document.getElementById('cuAdminPassword')?.value.trim();
  const username = document.getElementById('cuUsername')?.value.trim();
  const password = document.getElementById('cuPassword')?.value.trim();
  const role = document.getElementById('cuRole')?.value || 'operator';
  const account = document.getElementById('cuAccount')?.value.trim();
  const submitBtn = document.getElementById('createUserBtn');

  if (!adminUsername || !adminPassword) {
    showToast('Admin username and password are required');
    return;
  }
  if (!username || !password) {
    showToast('New username and password are required');
    return;
  }

  const permissions = typeof defaultPermissionsForRole === 'function'
    ? defaultPermissionsForRole(role)
    : ['dashboard'];

  if (submitBtn) submitBtn.disabled = true;

  try {
    const adminSession = await readJsonOrThrow(await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: adminUsername, password: adminPassword, portal: 'admin' }),
    }));

    await readJsonOrThrow(await fetch(`${API_BASE}/users`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminSession.token}`,
      },
      body: JSON.stringify({
        username,
        password,
        role,
        account: account || null,
        permissions,
      }),
    }));

    document.getElementById('lu').value = username;
    document.getElementById('lp').value = password;
    document.getElementById('lr').value = role;
    resetCreateUserForm();
    setCreateUserMode(false);
    showToast('User created. Sign in with the new account.');
  } catch (e) {
    showToast(e.message || 'Failed to create user');
  } finally {
    if (submitBtn) submitBtn.disabled = false;
  }
}

function hasScreenAccess(screen) {
  const s = getSession();
  if (!s) return false;
  const permissions = Array.isArray(s.permissions) ? s.permissions : [];
  return permissions.includes(screen) || (s.role === 'admin' && screen !== 'users');
}

function applySessionUI(session) {
  document.getElementById('loginScreen').style.display = 'none';
  document.getElementById('app').style.display = 'block';
  document.getElementById('userChip').textContent = session.username;

  const rb = document.getElementById('roleBadge');
  const roleNames = { operator: 'Operator', supplier: 'Supplier', customer: 'Customer', admin: 'Admin' };
  const badgeClasses = { operator: 'badge-operator', supplier: 'badge-supplier', customer: 'badge-customer', admin: 'badge-admin' };
  rb.textContent = roleNames[session.role] || session.role;
  rb.className = 'role-badge ' + (badgeClasses[session.role] || '');

  applyRoleNav();
}

async function refreshSession() {
  const token = Api.getToken();
  if (!token) return null;
  const res = await Api.getCurrentSession();
  setSession({ username: res.username, role: res.role, account: res.account, permissions: res.permissions || [] });
  applySessionUI(SESSION);
  return SESSION;
}

async function doLogin() {
  const u = document.getElementById('lu').value.trim();
  const p = document.getElementById('lp').value.trim();
  const role = document.getElementById('lr').value;

  if (!u || !p) { alert('Enter username and password'); return; }

  try {
    const res = await Api.login(u, p, role);
    Api.setToken(res.token);
    setSession({ username: res.username, role: res.role, account: res.account, permissions: res.permissions || [] });
    applySessionUI(SESSION);
    if (typeof navigateToPage === 'function') navigateToPage('dashboard');
    else initDashboard();

    const todayStr = today();
    ['iw_invdate', 'iw_indate', 'ow_date'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = todayStr;
    });
  } catch (e) {
    alert('Invalid credentials.\nTry: operator/op1 · supplier1/sup1 · customer1/cus1 · admin/admin');
  }
}

function doLogout() {
  SESSION = null;
  Api.clearToken();
  document.getElementById('app').style.display = 'none';
  document.getElementById('loginScreen').style.display = 'flex';
  setCreateUserMode(false);
}

function applyRoleNav() {
  const s = getSession();
  if (!s) return;

  document.querySelectorAll('.nav-item[data-page]').forEach(item => {
    const screen = typeof getScreenForPage === 'function' ? getScreenForPage(item.dataset.page) : item.dataset.page;
    const visible = hasScreenAccess(screen) && (item.dataset.page !== 'users' || s.role === 'admin');
    item.style.display = visible ? '' : 'none';
  });

  document.querySelectorAll('.nav-section').forEach(section => {
    let visible = false;
    let next = section.nextElementSibling;
    while (next && !next.classList.contains('nav-section')) {
      if (next.matches('.nav-item[data-page]') && next.style.display !== 'none') {
        visible = true;
        break;
      }
      next = next.nextElementSibling;
    }
    section.style.display = visible ? '' : 'none';
  });

  const activeItem = document.querySelector('.nav-item.active[data-page]');
  if ((!activeItem || activeItem.style.display === 'none') && typeof navigateToPage === 'function') {
    const firstVisible = [...document.querySelectorAll('.nav-item[data-page]')].find(item => item.style.display !== 'none');
    if (firstVisible) navigateToPage(firstVisible.dataset.page);
  }
}

async function checkExistingSession() {
  const s = getSession();
  const t = Api.getToken();
  if (s && t) {
    applySessionUI(s);
    try {
      await refreshSession();
      if (typeof navigateToPage === 'function') navigateToPage('dashboard');
      else initDashboard();
    } catch (e) {
      doLogout();
    }
  }
}
