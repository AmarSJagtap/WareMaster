const PAGE_SCREEN_MAP = {
  dashboard: 'dashboard',
  inward: 'inward',
  'inward-list': 'inward',
  outward: 'outward',
  'challan-list': 'outward',
  stock: 'stock',
  locations: 'locations',
  billing: 'billing',
  reports: 'reports',
  masters: 'masters',
  audit: 'audit',
  users: 'users',
};

const PAGE_HANDLERS = {
  dashboard: initDashboard,
  inward: initInwardForm,
  'inward-list': initInwardList,
  outward: initOutward,
  'challan-list': renderChallanList,
  stock: initStock,
  locations: initLocations,
  billing: () => showBillingTab('rate'),
  reports: () => showReport('stock'),
  masters: () => showMaster('parts'),
  audit: renderAudit,
  users: renderUserManagement,
};

function getScreenForPage(page) {
  return PAGE_SCREEN_MAP[page] || page;
}

function navigateToPage(page) {
  const screen = getScreenForPage(page);
  if (typeof hasScreenAccess === 'function' && !hasScreenAccess(screen)) {
    showToast('You do not have access to that screen');
    return;
  }

  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

  const pg = document.getElementById('page-' + page);
  const item = document.querySelector(`.nav-item[data-page="${page}"]`);
  if (!pg || !item || item.style.display === 'none') return;

  pg.classList.add('active');
  item.classList.add('active');

  if (PAGE_HANDLERS[page]) PAGE_HANDLERS[page]();
}

// Main App — event bindings and navigation
document.addEventListener('DOMContentLoaded', () => {
  // Login
  document.getElementById('loginBtn').addEventListener('click', doLogin);
  document.getElementById('lp').addEventListener('keydown', e => { if (e.key === 'Enter') doLogin(); });
  document.getElementById('toggleCreateUserBtn')?.addEventListener('click', toggleCreateUserMode);
  document.getElementById('cancelCreateUserBtn')?.addEventListener('click', () => setCreateUserMode(false));
  document.getElementById('cancelCreateUserBtn2')?.addEventListener('click', () => setCreateUserMode(false));
  // Close modal on backdrop click
  document.getElementById('createUserModal')?.addEventListener('click', e => {
    if (e.target === document.getElementById('createUserModal')) setCreateUserMode(false);
  });
  document.getElementById('createUserBtn')?.addEventListener('click', createUserFromLogin);
  document.querySelectorAll('#createUserModal input').forEach(input => {
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter') createUserFromLogin();
    });
  });
  document.getElementById('logoutBtn').addEventListener('click', doLogout);

  // Theme toggle
  (function initTheme() {
    const saved = localStorage.getItem('warepro-theme') || 'light';
    document.documentElement.setAttribute('data-theme', saved);
  })();
  document.getElementById('themeToggleBtn')?.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('warepro-theme', next);
  });

  // Mobile sidebar drawer
  const menuBtn = document.getElementById('menuBtn');
  const sidebarEl = document.getElementById('sidebar');
  const sidebarOverlay = document.getElementById('sidebarOverlay');
  function closeMobileSidebar() {
    sidebarEl?.classList.remove('open');
    sidebarOverlay?.classList.remove('open');
    document.body.style.overflow = '';
  }
  menuBtn?.addEventListener('click', () => {
    const opening = !sidebarEl?.classList.contains('open');
    sidebarEl?.classList.toggle('open', opening);
    sidebarOverlay?.classList.toggle('open', opening);
    document.body.style.overflow = opening ? 'hidden' : '';
  });
  sidebarOverlay?.addEventListener('click', closeMobileSidebar);

  // Sidebar navigation
  document.querySelectorAll('.nav-item[data-page]').forEach(item => {
    item.addEventListener('click', () => {
      navigateToPage(item.dataset.page);
      if (window.innerWidth <= 720) closeMobileSidebar();
    });
  });

  // Inward form
  document.getElementById('addPartBtn').addEventListener('click', addPartRow);
  document.getElementById('saveInwardBtn').addEventListener('click', saveInward);
  document.getElementById('clearInwardBtn').addEventListener('click', initInwardForm);

  // Inward list filters
  document.getElementById('iwSrch').addEventListener('input', renderInwardList);
  document.getElementById('iwSupF').addEventListener('change', renderInwardList);
  document.getElementById('iwExportBtn').addEventListener('click', () => exportTable('inwardListTable', 'Inward_Register'));

  // Outward
  document.getElementById('addOutwardBtn').addEventListener('click', addOutwardRow);
  document.getElementById('saveOutwardBtn').addEventListener('click', saveOutward);
  document.getElementById('clearOutwardBtn').addEventListener('click', clearOutward);

  // Challan filters
  document.getElementById('dcSrch').addEventListener('input', renderChallanList);
  document.getElementById('dcExportBtn').addEventListener('click', () => exportTable('challanTable', 'Delivery_Challans'));

  // Stock filters
  document.getElementById('stSrch').addEventListener('input', renderStock);
  document.getElementById('stSupF').addEventListener('change', renderStock);
  document.getElementById('stLocF').addEventListener('change', renderStock);
  document.getElementById('stExportBtn').addEventListener('click', () => exportTable('stockTable', 'Stock_Ledger'));

  // Location tabs — populated dynamically from warehouse master

  // Billing tabs
  document.querySelectorAll('#billingTabs .tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('#billingTabs .tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      showBillingTab(tab.dataset.tab);
    });
  });
  document.getElementById('createBillingBtn').addEventListener('click', () => { openModal('billingModal'); populateBillingToName(); });
  document.getElementById('bi_totype').addEventListener('change', populateBillingToName);
  document.getElementById('addBillingLineBtn').addEventListener('click', addBillingLine);
  document.getElementById('saveBillingBtn').addEventListener('click', saveBillingInvoice);

  // Billing calc on input
  document.getElementById('billingLines').addEventListener('input', e => {
    if (e.target.classList.contains('bi-qty') || e.target.classList.contains('bi-rate')) calcBilling();
  });

  // Report tabs
  document.querySelectorAll('#reportTabs .tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('#reportTabs .tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      showReport(tab.dataset.tab);
    });
  });

  // Master tabs
  document.querySelectorAll('#masterTabs .tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('#masterTabs .tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      showMaster(tab.dataset.tab);
    });
  });

  // Audit
  document.getElementById('auditSrch').addEventListener('input', renderAudit);
  document.getElementById('auditExportBtn').addEventListener('click', async () => {
    // Download audit CSV with auth header
    try {
      const res = await fetch(API_BASE + '/audit/export', { headers: { 'Authorization': 'Bearer ' + Api.getToken() } });
      if (!res.ok) throw new Error('Export failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = 'audit-log.csv'; a.click();
      URL.revokeObjectURL(url);
    } catch (e) { showToast('⚠️ ' + (e.message || 'Export failed')); }
  });

  // Modal close buttons
  document.querySelectorAll('[data-close]').forEach(btn => {
    btn.addEventListener('click', () => closeModal(btn.dataset.close));
  });

  // Close modal on backdrop click
  document.querySelectorAll('.modal-bg').forEach(m => {
    m.addEventListener('click', e => { if (e.target === m) m.classList.remove('open'); });
  });

  // Check for existing session
  checkExistingSession();
});
