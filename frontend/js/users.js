const USER_MGMT_STATE = {
  users: [],
  screens: [],
  selectedId: null,
};

function defaultPermissionsForRole(role) {
  if (role === 'admin') return ['dashboard', 'inward', 'outward', 'stock', 'locations', 'billing', 'reports', 'masters', 'audit', 'users'];
  if (role === 'operator') return ['dashboard', 'inward', 'outward', 'stock', 'locations', 'billing', 'reports'];
  if (role === 'supplier' || role === 'customer') return ['dashboard', 'stock', 'reports'];
  return ['dashboard'];
}

async function renderUserManagement() {
  const container = document.getElementById('userManagementContent');
  if (!container) return;

  container.innerHTML = '<div class="card"><div class="card-body"><span style="color:var(--gray)">Loading users...</span></div></div>';

  try {
    const [users, screens] = await Promise.all([Api.getUsers(), Api.getUserScreens()]);
    USER_MGMT_STATE.users = users;
    USER_MGMT_STATE.screens = screens;

    if (USER_MGMT_STATE.selectedId == null && users.length) {
      USER_MGMT_STATE.selectedId = users[0].id;
    }
    if (USER_MGMT_STATE.selectedId != null && !users.some(u => u.id === USER_MGMT_STATE.selectedId)) {
      USER_MGMT_STATE.selectedId = users[0]?.id ?? null;
    }

    paintUserManagement();
  } catch (e) {
    container.innerHTML = `<div class="alert alert-danger">Failed to load user management: ${esc(e.message)}</div>`;
  }
}

function paintUserManagement() {
  const container = document.getElementById('userManagementContent');
  if (!container) return;

  const currentUser = USER_MGMT_STATE.users.find(u => u.id === USER_MGMT_STATE.selectedId) || null;
  const isCreateMode = currentUser == null;
  const formUser = currentUser || {
    id: 0,
    username: '',
    role: 'operator',
    account: '',
    permissions: [],
  };

  const screenCards = USER_MGMT_STATE.screens.map(screen => {
    const checked = (formUser.permissions || []).includes(screen.key) ? 'checked' : '';
    const disabled = screen.adminOnly && formUser.role !== 'admin' ? 'disabled' : '';
    return `<label style="display:block;padding:10px 12px;border:1px solid var(--border);border-radius:12px;background:var(--panel2)">
      <div style="display:flex;align-items:flex-start;gap:10px">
        <input type="checkbox" name="um_permission" value="${esc(screen.key)}" ${checked} ${disabled}>
        <div>
          <div style="font-weight:700">${esc(screen.label)}</div>
          <div style="font-size:12px;color:var(--gray)">${esc(screen.description)}</div>
        </div>
      </div>
    </label>`;
  }).join('');

  container.innerHTML = `
    <div style="display:grid;grid-template-columns:minmax(280px, 1.05fr) minmax(360px, 1.2fr);gap:18px;align-items:start">
      <div class="card">
        <div class="card-header">
          <span class="card-title">Users</span>
          <button class="btn btn-outline btn-sm" id="umNewBtn">+ New User</button>
        </div>
        <div class="card-body" style="padding:0">
          <div class="tbl-wrap">
            <table>
              <thead><tr><th>User</th><th>Role</th><th>Account</th><th>Screens</th></tr></thead>
              <tbody>
                ${USER_MGMT_STATE.users.map(user => `
                  <tr class="${user.id === USER_MGMT_STATE.selectedId ? 'row-selected' : ''}" data-um-user="${user.id}" style="cursor:pointer">
                    <td><b>${esc(user.username)}</b></td>
                    <td><span class="tag ${user.role === 'admin' ? 'tp' : user.role === 'operator' ? 'to' : user.role === 'supplier' ? 'tg' : 'tb'}">${esc(user.role)}</span></td>
                    <td>${esc(user.account || '—')}</td>
                    <td>${(user.permissions || []).length}</td>
                  </tr>`).join('') || '<tr><td colspan="4" style="color:var(--gray)">No users found</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <span class="card-title">${isCreateMode ? 'Create User' : 'Edit User'}</span>
          <button class="btn btn-outline btn-sm" id="umDefaultsBtn">Apply Role Defaults</button>
        </div>
        <div class="card-body">
          <input type="hidden" id="umId" value="${formUser.id || ''}">
          <div class="f-2col">
            <div class="f-row"><label>Username</label><input id="umUsername" value="${esc(formUser.username)}" placeholder="e.g. storelead" autocomplete="off"></div>
            <div class="f-row"><label>Role</label>
              <select id="umRole">
                ${['operator', 'supplier', 'customer', 'admin'].map(role => `<option value="${role}" ${formUser.role === role ? 'selected' : ''}>${role}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="f-2col">
            <div class="f-row"><label>${isCreateMode ? 'Password' : 'Password (leave blank to keep current)'}</label><input id="umPassword" type="password" placeholder="${isCreateMode ? 'Required' : 'Optional'}" autocomplete="new-password"></div>
            <div class="f-row"><label>Linked Account</label><input id="umAccount" value="${esc(formUser.account || '')}" placeholder="Supplier or customer name if applicable" autocomplete="off"></div>
          </div>
          <div class="section-label" style="margin-top:12px">Screen Access</div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;margin-top:10px">${screenCards}</div>
          <div style="display:flex;gap:10px;margin-top:16px">
            <button class="btn btn-success" id="umSaveBtn">${isCreateMode ? 'Create User' : 'Save Changes'}</button>
            ${isCreateMode ? '' : '<button class="btn btn-outline" id="umCreateModeBtn">Create Another</button>'}
            ${isCreateMode ? '' : '<button class="btn btn-outline" style="color:var(--yellow)" id="umResetPwBtn">🔑 Reset Password</button>'}
            ${isCreateMode ? '' : '<button class="btn btn-outline" style="color:var(--red)" id="umDeleteBtn">🗑️ Delete</button>'}
          </div>
        </div>
      </div>
    </div>`;

  bindUserManagementEvents();
}

function clearUserForm() {
  const username = document.getElementById('umUsername');
  const password = document.getElementById('umPassword');
  const account = document.getElementById('umAccount');
  const umId = document.getElementById('umId');
  if (username) username.value = '';
  if (password) password.value = '';
  if (account) account.value = '';
  if (umId) umId.value = '';
  document.querySelectorAll('input[name="um_permission"]').forEach(input => {
    input.checked = false;
  });
}

function bindUserManagementEvents() {
  document.querySelectorAll('[data-um-user]').forEach(row => {
    row.addEventListener('click', () => {
      USER_MGMT_STATE.selectedId = Number(row.dataset.umUser);
      paintUserManagement();
    });
  });

  document.getElementById('umNewBtn')?.addEventListener('click', () => {
    USER_MGMT_STATE.selectedId = null;
    paintUserManagement();
    clearUserForm();
  });

  document.getElementById('umCreateModeBtn')?.addEventListener('click', () => {
    USER_MGMT_STATE.selectedId = null;
    paintUserManagement();
    clearUserForm();
  });

  document.getElementById('umRole')?.addEventListener('change', () => {
    const role = document.getElementById('umRole').value;
    const defaults = new Set(defaultPermissionsForRole(role));
    document.querySelectorAll('input[name="um_permission"]').forEach(input => {
      input.checked = defaults.has(input.value);
      input.disabled = input.value === 'users' && role !== 'admin';
    });
  });

  document.getElementById('umDefaultsBtn')?.addEventListener('click', () => {
    const role = document.getElementById('umRole').value;
    const defaults = new Set(defaultPermissionsForRole(role));
    document.querySelectorAll('input[name="um_permission"]').forEach(input => {
      input.checked = defaults.has(input.value);
      input.disabled = input.value === 'users' && role !== 'admin';
    });
    showToast('Applied default screen access for selected role');
  });

  document.getElementById('umSaveBtn')?.addEventListener('click', saveManagedUser);

  document.getElementById('umDeleteBtn')?.addEventListener('click', async () => {
    const id = USER_MGMT_STATE.selectedId;
    if (!id) return;
    const user = USER_MGMT_STATE.users.find(u => u.id === id);
    if (!confirm(`Delete user "${user?.username}"? This cannot be undone.`)) return;
    try {
      await Api.deleteUser(id);
      showToast('✅ User deleted');
      USER_MGMT_STATE.selectedId = null;
      renderUserManagement();
    } catch (e) {
      showToast('⚠️ ' + (e.message || 'Delete failed'));
    }
  });

  document.getElementById('umResetPwBtn')?.addEventListener('click', async () => {
    const id = USER_MGMT_STATE.selectedId;
    if (!id) return;
    const newPw = prompt('Enter new password (min 4 characters):');
    if (!newPw || newPw.length < 4) { showToast('⚠️ Password must be at least 4 characters'); return; }
    try {
      await Api.resetUserPassword(id, newPw);
      showToast('✅ Password reset successfully');
    } catch (e) {
      showToast('⚠️ ' + (e.message || 'Reset failed'));
    }
  });
}

async function saveManagedUser() {
  const id = document.getElementById('umId').value.trim();
  const username = document.getElementById('umUsername').value.trim();
  const password = document.getElementById('umPassword').value.trim();
  const role = document.getElementById('umRole').value;
  const account = document.getElementById('umAccount').value.trim();
  const permissions = [...document.querySelectorAll('input[name="um_permission"]:checked')].map(input => input.value);

  if (!username) {
    showToast('Username is required');
    return;
  }
  if (!id && !password) {
    showToast('Password is required for a new user');
    return;
  }

  const payload = {
    username,
    password: password || null,
    role,
    account: account || null,
    permissions,
  };

  try {
    if (id) {
      await Api.updateUser(id, payload);
      showToast('User updated');
    } else {
      const created = await Api.createUser(payload);
      USER_MGMT_STATE.selectedId = created.id;
      showToast('User created');
    }

    if (typeof refreshSession === 'function') {
      try { await refreshSession(); } catch (e) { }
    }

    await renderUserManagement();
  } catch (e) {
    showToast(e.message || 'Failed to save user');
  }
}