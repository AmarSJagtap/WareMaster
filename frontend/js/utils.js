// Utility functions
function today() {
  return new Date().toISOString().split('T')[0];
}

function fmtMoney(v) {
  return '$' + (+v).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

let _toastTimer;
function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(_toastTimer);
  _toastTimer = setTimeout(() => t.classList.remove('show'), 3200);
}

function openModal(id) {
  document.getElementById(id).classList.add('open');
}

function closeModal(id) {
  document.getElementById(id).classList.remove('open');
}

function exportTable(tableId, filename) {
  const t = document.getElementById(tableId);
  if (!t) { showToast('Table not found'); return; }
  const rows = [...t.querySelectorAll('tr')].map(r =>
    [...r.querySelectorAll('th,td')].map(c =>
      '"' + c.innerText.replace(/\n/g, ' ').replace(/"/g, '""') + '"'
    ).join(',')
  );
  downloadFile(filename + '.csv', 'text/csv', rows.join('\n'));
  showToast('⬇ Exported: ' + filename + '.csv');
}

function downloadFile(name, type, content) {
  const a = document.createElement('a');
  a.href = 'data:' + type + ';charset=utf-8,' + encodeURIComponent(content);
  a.download = name;
  a.click();
}

// Escape HTML to prevent XSS
function esc(str) {
  if (str == null) return '';
  const div = document.createElement('div');
  div.textContent = String(str);
  return div.innerHTML;
}

// ─── Master Data Cache & Dropdown Population ───
const MasterCache = {
  _data: {},
  _loading: {},

  async load(key, apiFn) {
    if (this._data[key]) return this._data[key];
    if (this._loading[key]) return this._loading[key];
    this._loading[key] = apiFn().then(data => {
      this._data[key] = data || [];
      delete this._loading[key];
      return this._data[key];
    }).catch(() => {
      delete this._loading[key];
      return [];
    });
    return this._loading[key];
  },

  invalidate(key) { if (key) delete this._data[key]; else this._data = {}; },

  suppliers()  { return this.load('suppliers',  () => Api.getSuppliersMaster()); },
  customers()  { return this.load('customers',  () => Api.getCustomersMaster()); },
  locations()  { return this.load('locations',  () => Api.getLocationsMaster()); },
  categories() { return this.load('categories', () => Api.getCategoriesMaster()); },
  carriers()   { return this.load('carriers',   () => Api.getCarriersMaster()); },
  warehouses() { return this.load('warehouses', () => Api.getWarehousesMaster()); },
  packTypes()  { return this.load('packtypes',  () => Api.getPackTypesMaster()); },
  units()      { return this.load('units',      () => Api.getUnitsMaster()); },
  parts()      { return this.load('parts',      () => Api.getPartsMaster()); },
  products()   { return this.load('products',   () => Api.getProductsMaster()); },
};

// ─── Part Code Autocomplete ───
async function setupPartCodeAutocomplete(inputId, { onSelect } = {}) {
  const input = document.getElementById(inputId);
  if (!input) return;

  const [parts, products] = await Promise.all([
    MasterCache.parts().catch(() => []),
    MasterCache.products().catch(() => [])
  ]);

  // Merge parts from stock + products master, dedupe by partCode
  const seen = new Set();
  const allParts = [];
  (parts || []).forEach(p => {
    const code = p.partCode || p.PartCode || '';
    if (code && !seen.has(code)) {
      seen.add(code);
      allParts.push({ partCode: code, description: p.description || p.Description || '', category: p.category || p.Category || '' });
    }
  });
  (products || []).forEach(p => {
    const code = p.partCode || p.PartCode || '';
    if (code && !seen.has(code)) {
      seen.add(code);
      allParts.push({ partCode: code, description: p.description || p.Description || '', category: p.category || p.Category || '' });
    }
  });

  if (!allParts.length) return;

  input.setAttribute('autocomplete', 'off');
  const wrapper = input.parentElement;
  wrapper.style.position = 'relative';

  let dropdown = null;

  function showDropdown(matches) {
    removeDropdown();
    if (!matches.length) return;
    dropdown = document.createElement('div');
    dropdown.className = 'ac-dropdown';
    matches.slice(0, 8).forEach(p => {
      const item = document.createElement('div');
      item.className = 'ac-item';
      item.innerHTML = `<b>${esc(p.partCode)}</b> <span style="color:#64748b;font-size:11px">— ${esc(p.description)}</span>`;
      item.addEventListener('mousedown', e => {
        e.preventDefault();
        input.value = p.partCode;
        removeDropdown();
        if (onSelect) onSelect(p);
      });
      dropdown.appendChild(item);
    });
    wrapper.appendChild(dropdown);
  }

  function removeDropdown() {
    if (dropdown) { dropdown.remove(); dropdown = null; }
  }

  input.addEventListener('input', () => {
    const val = input.value.trim().toLowerCase();
    if (!val) { removeDropdown(); return; }
    const matches = allParts.filter(p =>
      p.partCode.toLowerCase().includes(val) || p.description.toLowerCase().includes(val)
    );
    showDropdown(matches);
  });

  input.addEventListener('focus', () => {
    const val = input.value.trim().toLowerCase();
    if (val) {
      const matches = allParts.filter(p =>
        p.partCode.toLowerCase().includes(val) || p.description.toLowerCase().includes(val)
      );
      showDropdown(matches);
    }
  });

  input.addEventListener('blur', () => setTimeout(removeDropdown, 150));
}

async function populateSelect(selectEl, items, { valueFn, labelFn, placeholder } = {}) {
  if (typeof selectEl === 'string') selectEl = document.getElementById(selectEl);
  if (!selectEl) return;
  const val = selectEl.value;
  selectEl.innerHTML = '';
  if (placeholder) {
    const opt = document.createElement('option');
    opt.value = '';
    opt.textContent = placeholder;
    selectEl.appendChild(opt);
  }
  (items || []).filter(i => i.isActive !== false).forEach(item => {
    const opt = document.createElement('option');
    opt.value = valueFn ? valueFn(item) : (item.name || item.code || '');
    opt.textContent = labelFn ? labelFn(item) : (item.name || item.code || '');
    selectEl.appendChild(opt);
  });
  if (val) selectEl.value = val;
}

async function populateSupplierSelect(selectId, placeholder) {
  const items = await MasterCache.suppliers();
  await populateSelect(selectId, items, { valueFn: i => i.name, labelFn: i => i.name, placeholder: placeholder || '— Select Supplier —' });
}

async function populateCustomerSelect(selectId, placeholder) {
  const items = await MasterCache.customers();
  await populateSelect(selectId, items, { valueFn: i => i.name, labelFn: i => i.name, placeholder: placeholder || '— Select Customer —' });
}

async function populateLocationSelect(selectId, placeholder) {
  const items = await MasterCache.locations();
  await populateSelect(selectId, items, { valueFn: i => i.code, labelFn: i => i.code + (i.description ? ' — ' + i.description : ''), placeholder });
}

async function populateCategorySelect(selectId, placeholder) {
  const items = await MasterCache.categories();
  await populateSelect(selectId, items, { valueFn: i => i.name, labelFn: i => i.name, placeholder });
}

async function populatePackTypeSelect(selectId, placeholder) {
  const items = await MasterCache.packTypes();
  await populateSelect(selectId, items, { valueFn: i => i.name, labelFn: i => i.name, placeholder });
}

async function populateCarrierSelect(selectId, placeholder) {
  const items = await MasterCache.carriers();
  await populateSelect(selectId, items, { valueFn: i => i.name, labelFn: i => i.name, placeholder });
}

async function populateWarehouseTabs(containerId) {
  const items = await MasterCache.warehouses();
  const container = document.getElementById(containerId);
  if (!container || !items.length) return;
  container.innerHTML = '';
  items.filter(i => i.isActive !== false).forEach((wh, idx) => {
    const div = document.createElement('div');
    div.className = 'tab' + (idx === 0 ? ' active' : '');
    div.dataset.wh = wh.name;
    div.textContent = wh.name;
    div.addEventListener('click', () => {
      container.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
      div.classList.add('active');
      renderBinGrid(wh.name);
    });
    container.appendChild(div);
  });
}

async function populateBillingToName() {
  const typeEl = document.getElementById('bi_totype');
  const nameEl = document.getElementById('bi_toname');
  if (!typeEl || !nameEl) return;
  const type = typeEl.value;
  if (type === 'supplier') {
    await populateSupplierSelect('bi_toname', '— Select Supplier —');
  } else {
    await populateCustomerSelect('bi_toname', '— Select Customer —');
  }
}
