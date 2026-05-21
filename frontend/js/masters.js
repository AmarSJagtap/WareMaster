// Masters module — full CRUD for all master entities

function masterCard(title, addBtnLabel, tableHtml, addFormHtml) {
  return `<div class="card"><div class="card-header"><span class="card-title">${title}</span>
    <button class="btn btn-primary btn-sm" onclick="document.getElementById('masterAddForm').style.display=document.getElementById('masterAddForm').style.display==='none'?'block':'none'">${addBtnLabel}</button></div>
    <div id="masterAddForm" style="display:none;padding:16px;border-bottom:1px solid var(--border);">${addFormHtml}</div>
    <div class="tbl-wrap">${tableHtml}</div></div>`;
}

function statusTag(isActive) {
  return isActive ? '<span class="tag tg">Active</span>' : '<span class="tag to">Inactive</span>';
}

async function showMaster(tab) {
  MasterCache.invalidate();
  const c = document.getElementById('masterContent');
  c.innerHTML = '<span style="color:var(--gray)">Loading...</span>';

  try {
    if (tab === 'parts') {
      const [data, categories, units] = await Promise.all([Api.getProductsMaster(), Api.getCategoriesMaster(), Api.getUnitsMaster()]);
      window._partCategories = categories;
      window._partUnits = units;
      c.innerHTML = masterCard('Part Code Master', '+ Add Part',
        `<table><thead><tr><th>Part Code</th><th>Description</th><th>Category</th><th>Unit</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>${data.length ? data.map(p => `<tr><td><b>${esc(p.partCode)}</b></td><td>${esc(p.description)}</td><td>${esc(p.category?.name||'')}</td><td>${esc(p.unit?.name||'')}</td><td>${statusTag(p.isActive)}</td>
        <td><button class="btn btn-sm btn-outline" onclick="editProduct(${p.id})">Edit</button> <button class="btn btn-sm btn-outline" style="color:var(--red)" onclick="deleteProduct(${p.id},'${esc(p.partCode)}')">Delete</button></td></tr>`).join('') : '<tr><td colspan="6" style="text-align:center;color:var(--gray)">No parts yet. Click "+ Add Part" to create one.</td></tr>'}
        </tbody></table>`,
        `<div class="f-2col">
          <div class="f-row"><label>Part Code *</label><input class="f-inp" id="mProdCode"></div>
          <div class="f-row"><label>Description *</label><input class="f-inp" id="mProdDesc"></div>
          <div class="f-row"><label>Category</label><select class="f-inp" id="mProdCat"><option value="0">-- Select --</option>${categories.map(c2=>`<option value="${c2.id}">${esc(c2.name)}</option>`).join('')}</select></div>
          <div class="f-row"><label>Unit</label><select class="f-inp" id="mProdUnit"><option value="0">-- Select --</option>${units.map(u=>`<option value="${u.id}">${esc(u.name)}</option>`).join('')}</select></div>
        </div>
        <button class="btn btn-primary btn-sm" style="margin-top:12px" onclick="saveProduct()">Save Part</button>`
      );

    } else if (tab === 'suppliers') {
      const data = await Api.getSuppliersMaster();
      c.innerHTML = masterCard('Supplier Master', '+ Add Supplier',
        `<table><thead><tr><th>Name</th><th>Address</th><th>Contact Person</th><th>Phone</th><th>Email</th><th>GSTIN</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>${data.length ? data.map(s => `<tr><td><b>${esc(s.name)}</b></td><td>${esc(s.address||'')}</td><td>${esc(s.contactPerson||'')}</td><td>${esc(s.phone||'')}</td><td>${esc(s.email||'')}</td><td>${esc(s.gstin||'')}</td><td>${statusTag(s.isActive)}</td>
        <td><button class="btn btn-sm btn-outline" onclick="editSupplier(${s.id})">Edit</button> <button class="btn btn-sm btn-outline" style="color:var(--red)" onclick="deleteSupplier(${s.id},'${esc(s.name)}')">Delete</button></td></tr>`).join('') : '<tr><td colspan="8" style="text-align:center;color:var(--gray)">No suppliers yet. Click "+ Add Supplier" to create one.</td></tr>'}
        </tbody></table>`,
        `<div class="f-2col">
          <div class="f-row"><label>Name *</label><input class="f-inp" id="mSupName"></div>
          <div class="f-row"><label>Contact Person</label><input class="f-inp" id="mSupContact"></div>
          <div class="f-row"><label>Phone</label><input class="f-inp" id="mSupPhone"></div>
          <div class="f-row"><label>Email</label><input class="f-inp" id="mSupEmail"></div>
          <div class="f-row"><label>Address</label><input class="f-inp" id="mSupAddress"></div>
          <div class="f-row"><label>GSTIN</label><input class="f-inp" id="mSupGstin"></div>
        </div>
        <button class="btn btn-primary btn-sm" style="margin-top:12px" onclick="saveSupplier()">Save Supplier</button>`
      );

    } else if (tab === 'customers') {
      const data = await Api.getCustomersMaster();
      c.innerHTML = masterCard('Customer Master', '+ Add Customer',
        `<table><thead><tr><th>Name</th><th>Address</th><th>Contact Person</th><th>Phone</th><th>Email</th><th>GSTIN</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>${data.length ? data.map(s => `<tr><td><b>${esc(s.name)}</b></td><td>${esc(s.address||'')}</td><td>${esc(s.contactPerson||'')}</td><td>${esc(s.phone||'')}</td><td>${esc(s.email||'')}</td><td>${esc(s.gstin||'')}</td><td>${statusTag(s.isActive)}</td>
        <td><button class="btn btn-sm btn-outline" onclick="editCustomer(${s.id})">Edit</button> <button class="btn btn-sm btn-outline" style="color:var(--red)" onclick="deleteCustomer(${s.id},'${esc(s.name)}')">Delete</button></td></tr>`).join('') : '<tr><td colspan="8" style="text-align:center;color:var(--gray)">No customers yet. Click "+ Add Customer" to create one.</td></tr>'}
        </tbody></table>`,
        `<div class="f-2col">
          <div class="f-row"><label>Name *</label><input class="f-inp" id="mCustName"></div>
          <div class="f-row"><label>Contact Person</label><input class="f-inp" id="mCustContact"></div>
          <div class="f-row"><label>Phone</label><input class="f-inp" id="mCustPhone"></div>
          <div class="f-row"><label>Email</label><input class="f-inp" id="mCustEmail"></div>
          <div class="f-row"><label>Address</label><input class="f-inp" id="mCustAddress"></div>
          <div class="f-row"><label>GSTIN</label><input class="f-inp" id="mCustGstin"></div>
        </div>
        <button class="btn btn-primary btn-sm" style="margin-top:12px" onclick="saveCustomer()">Save Customer</button>`
      );

    } else if (tab === 'locations') {
      const [data, warehouses] = await Promise.all([Api.getLocationsMaster(), Api.getWarehousesMaster()]);
      window._locWarehouses = warehouses;
      c.innerHTML = masterCard('Storage Location Master', '+ Add Location',
        `<table><thead><tr><th>Code</th><th>Description</th><th>Warehouse</th><th>Bin Capacity</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>${data.length ? data.map(l => `<tr><td><b>${esc(l.code)}</b></td><td>${esc(l.description||'')}</td><td>${esc(l.warehouse||'')}</td><td>${l.binCapacity || 1000}</td><td>${statusTag(l.isActive)}</td>
        <td><button class="btn btn-sm btn-outline" onclick="editLocation(${l.id})">Edit</button> <button class="btn btn-sm btn-outline" style="color:var(--red)" onclick="deleteLocation(${l.id},'${esc(l.code)}')">Delete</button></td></tr>`).join('') : '<tr><td colspan="6" style="text-align:center;color:var(--gray)">No locations yet.</td></tr>'}
        </tbody></table>`,
        `<div class="f-2col">
          <div class="f-row"><label>Code *</label><input class="f-inp" id="mLocCode" placeholder="e.g. A-01-01"></div>
          <div class="f-row"><label>Description</label><input class="f-inp" id="mLocDesc"></div>
          <div class="f-row"><label>Warehouse *</label><select class="f-inp" id="mLocWarehouse">${warehouses.filter(w=>w.isActive).map(w=>`<option value="${esc(w.name)}">${esc(w.name)}</option>`).join('')}</select></div>
          <div class="f-row"><label>Bin Capacity</label><input type="number" class="f-inp" id="mLocCapacity" placeholder="1000" value="1000"></div>
        </div>
        <button class="btn btn-primary btn-sm" style="margin-top:12px" onclick="saveLocation()">Save Location</button>`
      );

    } else if (tab === 'categories') {
      const data = await Api.getCategoriesMaster();
      c.innerHTML = masterCard('Category Master', '+ Add Category',
        `<table><thead><tr><th>Name</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>${data.length ? data.map(c2 => `<tr><td><b>${esc(c2.name)}</b></td><td>${statusTag(c2.isActive)}</td>
        <td><button class="btn btn-sm btn-outline" onclick="editCategory(${c2.id})">Edit</button> <button class="btn btn-sm btn-outline" style="color:var(--red)" onclick="deleteCategory(${c2.id},'${esc(c2.name)}')">Delete</button></td></tr>`).join('') : '<tr><td colspan="3" style="text-align:center;color:var(--gray)">No categories yet.</td></tr>'}
        </tbody></table>`,
        `<div class="f-2col">
          <div class="f-row"><label>Name *</label><input class="f-inp" id="mCatName"></div>
        </div>
        <button class="btn btn-primary btn-sm" style="margin-top:12px" onclick="saveCategory()">Save Category</button>`
      );

    } else if (tab === 'carriers') {
      const data = await Api.getCarriersMaster();
      c.innerHTML = masterCard('Carrier / Transporter Master', '+ Add Carrier',
        `<table><thead><tr><th>Name</th><th>Contact Person</th><th>Phone</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>${data.length ? data.map(c2 => `<tr><td><b>${esc(c2.name)}</b></td><td>${esc(c2.contactPerson||'')}</td><td>${esc(c2.phone||'')}</td><td>${statusTag(c2.isActive)}</td>
        <td><button class="btn btn-sm btn-outline" onclick="editCarrier(${c2.id})">Edit</button> <button class="btn btn-sm btn-outline" style="color:var(--red)" onclick="deleteCarrier(${c2.id},'${esc(c2.name)}')">Delete</button></td></tr>`).join('') : '<tr><td colspan="5" style="text-align:center;color:var(--gray)">No carriers yet.</td></tr>'}
        </tbody></table>`,
        `<div class="f-2col">
          <div class="f-row"><label>Name *</label><input class="f-inp" id="mCarName"></div>
          <div class="f-row"><label>Contact Person</label><input class="f-inp" id="mCarContact"></div>
          <div class="f-row"><label>Phone</label><input class="f-inp" id="mCarPhone"></div>
        </div>
        <button class="btn btn-primary btn-sm" style="margin-top:12px" onclick="saveCarrier()">Save Carrier</button>`
      );

    } else if (tab === 'warehouses') {
      const data = await Api.getWarehousesMaster();
      c.innerHTML = masterCard('Warehouse Master', '+ Add Warehouse',
        `<table><thead><tr><th>Name</th><th>Address</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>${data.length ? data.map(w => `<tr><td><b>${esc(w.name)}</b></td><td>${esc(w.address||'')}</td><td>${statusTag(w.isActive)}</td>
        <td><button class="btn btn-sm btn-outline" onclick="editWarehouse(${w.id})">Edit</button> <button class="btn btn-sm btn-outline" style="color:var(--red)" onclick="deleteWarehouse(${w.id},'${esc(w.name)}')">Delete</button></td></tr>`).join('') : '<tr><td colspan="4" style="text-align:center;color:var(--gray)">No warehouses yet.</td></tr>'}
        </tbody></table>`,
        `<div class="f-2col">
          <div class="f-row"><label>Name *</label><input class="f-inp" id="mWhName"></div>
          <div class="f-row"><label>Address</label><input class="f-inp" id="mWhAddress"></div>
        </div>
        <button class="btn btn-primary btn-sm" style="margin-top:12px" onclick="saveWarehouse()">Save Warehouse</button>`
      );

    } else if (tab === 'packtypes') {
      const data = await Api.getPackTypesMaster();
      c.innerHTML = masterCard('Pack Type Master', '+ Add Pack Type',
        `<table><thead><tr><th>Name</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>${data.length ? data.map(p => `<tr><td><b>${esc(p.name)}</b></td><td>${statusTag(p.isActive)}</td>
        <td><button class="btn btn-sm btn-outline" onclick="editPackType(${p.id})">Edit</button> <button class="btn btn-sm btn-outline" style="color:var(--red)" onclick="deletePackType(${p.id},'${esc(p.name)}')">Delete</button></td></tr>`).join('') : '<tr><td colspan="3" style="text-align:center;color:var(--gray)">No pack types yet.</td></tr>'}
        </tbody></table>`,
        `<div class="f-2col">
          <div class="f-row"><label>Name *</label><input class="f-inp" id="mPtName"></div>
        </div>
        <button class="btn btn-primary btn-sm" style="margin-top:12px" onclick="savePackType()">Save Pack Type</button>`
      );

    } else if (tab === 'units') {
      const data = await Api.getUnitsMaster();
      c.innerHTML = masterCard('Unit of Measure Master', '+ Add Unit',
        `<table><thead><tr><th>Name</th><th>Symbol</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>${data.length ? data.map(u => `<tr><td><b>${esc(u.name)}</b></td><td>${esc(u.symbol||'')}</td><td>${statusTag(u.isActive)}</td>
        <td><button class="btn btn-sm btn-outline" onclick="editUnit(${u.id})">Edit</button> <button class="btn btn-sm btn-outline" style="color:var(--red)" onclick="deleteUnit(${u.id},'${esc(u.name)}')">Delete</button></td></tr>`).join('') : '<tr><td colspan="4" style="text-align:center;color:var(--gray)">No units yet.</td></tr>'}
        </tbody></table>`,
        `<div class="f-2col">
          <div class="f-row"><label>Name *</label><input class="f-inp" id="mUnitName"></div>
          <div class="f-row"><label>Symbol</label><input class="f-inp" id="mUnitSymbol" placeholder="e.g. kg, pcs, m"></div>
        </div>
        <button class="btn btn-primary btn-sm" style="margin-top:12px" onclick="saveUnit()">Save Unit</button>`
      );
    }
  } catch (e) {
    c.innerHTML = `<div class="alert alert-danger">Failed to load master data: ${esc(e.message)}</div>`;
  }
}

// ── Save functions ──
async function saveProduct() {
  const partCode = document.getElementById('mProdCode').value.trim();
  const description = document.getElementById('mProdDesc').value.trim();
  if (!partCode) return alert('Part code is required');
  if (!description) return alert('Description is required');
  const categoryId = parseInt(document.getElementById('mProdCat').value) || 0;
  const unitId = parseInt(document.getElementById('mProdUnit').value) || 0;
  await Api.createProduct({ partCode, description, categoryId, unitId, isActive: true });
  showMaster('parts');
}

async function saveSupplier() {
  const name = document.getElementById('mSupName').value.trim();
  if (!name) return alert('Supplier name is required');
  await Api.createSupplier({ name, contactPerson: document.getElementById('mSupContact').value.trim(), phone: document.getElementById('mSupPhone').value.trim(), email: document.getElementById('mSupEmail').value.trim(), address: document.getElementById('mSupAddress').value.trim(), gstin: document.getElementById('mSupGstin').value.trim(), isActive: true });
  showMaster('suppliers');
}

async function saveCustomer() {
  const name = document.getElementById('mCustName').value.trim();
  if (!name) return alert('Customer name is required');
  await Api.createCustomer({ name, contactPerson: document.getElementById('mCustContact').value.trim(), phone: document.getElementById('mCustPhone').value.trim(), email: document.getElementById('mCustEmail').value.trim(), address: document.getElementById('mCustAddress').value.trim(), gstin: document.getElementById('mCustGstin').value.trim(), isActive: true });
  showMaster('customers');
}

async function saveLocation() {
  const code = document.getElementById('mLocCode').value.trim();
  if (!code) return alert('Location code is required');
  const warehouse = document.getElementById('mLocWarehouse').value;
  if (!warehouse) return alert('Please select a warehouse');
  const binCapacity = parseInt(document.getElementById('mLocCapacity').value) || 1000;
  await Api.createLocation({ code, description: document.getElementById('mLocDesc').value.trim(), warehouse, binCapacity, isActive: true });
  showMaster('locations');
}

async function saveCategory() {
  const name = document.getElementById('mCatName').value.trim();
  if (!name) return alert('Category name is required');
  await Api.createCategory({ name, isActive: true });
  showMaster('categories');
}

async function saveCarrier() {
  const name = document.getElementById('mCarName').value.trim();
  if (!name) return alert('Carrier name is required');
  await Api.createCarrier({ name, contactPerson: document.getElementById('mCarContact').value.trim(), phone: document.getElementById('mCarPhone').value.trim(), isActive: true });
  showMaster('carriers');
}

async function saveWarehouse() {
  const name = document.getElementById('mWhName').value.trim();
  if (!name) return alert('Warehouse name is required');
  await Api.createWarehouse({ name, address: document.getElementById('mWhAddress').value.trim(), isActive: true });
  showMaster('warehouses');
}

async function savePackType() {
  const name = document.getElementById('mPtName').value.trim();
  if (!name) return alert('Pack type name is required');
  await Api.createPackType({ name, isActive: true });
  showMaster('packtypes');
}

async function saveUnit() {
  const name = document.getElementById('mUnitName').value.trim();
  if (!name) return alert('Unit name is required');
  await Api.createUnit({ name, symbol: document.getElementById('mUnitSymbol').value.trim(), isActive: true });
  showMaster('units');
}

// ── Delete functions ──
async function deleteProduct(id, code) { if (confirm(`Delete part "${code}"?`)) { await Api.deleteProduct(id); showMaster('parts'); } }
async function deleteSupplier(id, name) { if (confirm(`Delete supplier "${name}"?`)) { await Api.deleteSupplier(id); showMaster('suppliers'); } }
async function deleteCustomer(id, name) { if (confirm(`Delete customer "${name}"?`)) { await Api.deleteCustomer(id); showMaster('customers'); } }
async function deleteLocation(id, name) { if (confirm(`Delete location "${name}"?`)) { await Api.deleteLocation(id); showMaster('locations'); } }
async function deleteCategory(id, name) { if (confirm(`Delete category "${name}"?`)) { await Api.deleteCategory(id); showMaster('categories'); } }
async function deleteCarrier(id, name) { if (confirm(`Delete carrier "${name}"?`)) { await Api.deleteCarrier(id); showMaster('carriers'); } }
async function deleteWarehouse(id, name) { if (confirm(`Delete warehouse "${name}"?`)) { await Api.deleteWarehouse(id); showMaster('warehouses'); } }
async function deletePackType(id, name) { if (confirm(`Delete pack type "${name}"?`)) { await Api.deletePackType(id); showMaster('packtypes'); } }
async function deleteUnit(id, name) { if (confirm(`Delete unit "${name}"?`)) { await Api.deleteUnit(id); showMaster('units'); } }

// ── Generic Edit Modal ──
function openMasterEditModal(title, fields, onSave) {
  // fields: [{ label, id, value, type?, options? }]
  let existing = document.getElementById('masterEditOverlay');
  if (existing) existing.remove();

  const overlay = document.createElement('div');
  overlay.id = 'masterEditOverlay';
  overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.45);z-index:9999;display:flex;align-items:center;justify-content:center';

  const fieldsHtml = fields.map(f => {
    if (f.type === 'select') {
      return `<div class="f-row"><label>${esc(f.label)}</label><select class="f-inp" id="${f.id}">${(f.options||[]).map(o => `<option value="${esc(o)}"${o===f.value?' selected':''}>${esc(o)}</option>`).join('')}</select></div>`;
    }
    return `<div class="f-row"><label>${esc(f.label)}</label><input class="f-inp" id="${f.id}" value="${esc(f.value||'')}" type="${f.type||'text'}"></div>`;
  }).join('');

  overlay.innerHTML = `<div class="modal" style="max-width:520px;width:100%;animation:cuSlideIn .18s ease">
    <div class="modal-title"><span>✏️</span> ${esc(title)} <button class="modal-close" id="meClose" style="margin-left:auto">✕</button></div>
    <div class="f-2col">${fieldsHtml}</div>
    <div style="display:flex;gap:10px;margin-top:18px">
      <button class="btn btn-primary btn-sm" id="meSaveBtn">Save</button>
      <button class="btn btn-outline btn-sm" id="meCancelBtn">Cancel</button>
    </div>
  </div>`;

  document.body.appendChild(overlay);
  overlay.querySelector('#meClose').onclick = () => overlay.remove();
  overlay.querySelector('#meCancelBtn').onclick = () => overlay.remove();
  overlay.addEventListener('click', e => { if (e.target === overlay) overlay.remove(); });
  overlay.querySelector('#meSaveBtn').onclick = async () => {
    const vals = {};
    fields.forEach(f => { vals[f.id] = document.getElementById(f.id).value.trim(); });
    await onSave(vals);
    overlay.remove();
  };
  // Focus first input
  const firstInput = overlay.querySelector('input,select');
  if (firstInput) firstInput.focus();
}

// ── Edit functions ──
async function editProduct(id) {
  const data = (await Api.getProductsMaster()).find(p => p.id === id);
  if (!data) return;
  openMasterEditModal('Edit Part', [
    { label: 'Part Code *', id: 'ePartCode', value: data.partCode },
    { label: 'Description *', id: 'ePartDesc', value: data.description },
  ], async (v) => {
    if (!v.ePartCode || !v.ePartDesc) return alert('Part code and description are required');
    await Api.updateProduct(id, { ...data, partCode: v.ePartCode, description: v.ePartDesc });
    showMaster('parts');
  });
}

async function editSupplier(id) {
  const data = (await Api.getSuppliersMaster()).find(s => s.id === id);
  if (!data) return;
  openMasterEditModal('Edit Supplier', [
    { label: 'Name *', id: 'eName', value: data.name },
    { label: 'Contact Person', id: 'eContact', value: data.contactPerson },
    { label: 'Phone', id: 'ePhone', value: data.phone },
    { label: 'Email', id: 'eEmail', value: data.email },
    { label: 'Address', id: 'eAddress', value: data.address },
    { label: 'GSTIN', id: 'eGstin', value: data.gstin },
  ], async (v) => {
    if (!v.eName) return alert('Name is required');
    await Api.updateSupplier(id, { ...data, name: v.eName, contactPerson: v.eContact, phone: v.ePhone, email: v.eEmail, address: v.eAddress, gstin: v.eGstin });
    showMaster('suppliers');
  });
}

async function editCustomer(id) {
  const data = (await Api.getCustomersMaster()).find(s => s.id === id);
  if (!data) return;
  openMasterEditModal('Edit Customer', [
    { label: 'Name *', id: 'eName', value: data.name },
    { label: 'Contact Person', id: 'eContact', value: data.contactPerson },
    { label: 'Phone', id: 'ePhone', value: data.phone },
    { label: 'Email', id: 'eEmail', value: data.email },
    { label: 'Address', id: 'eAddress', value: data.address },
    { label: 'GSTIN', id: 'eGstin', value: data.gstin },
  ], async (v) => {
    if (!v.eName) return alert('Name is required');
    await Api.updateCustomer(id, { ...data, name: v.eName, contactPerson: v.eContact, phone: v.ePhone, email: v.eEmail, address: v.eAddress, gstin: v.eGstin });
    showMaster('customers');
  });
}

async function editLocation(id) {
  const data = (await Api.getLocationsMaster()).find(l => l.id === id);
  if (!data) return;
  const warehouses = window._locWarehouses || await Api.getWarehousesMaster();
  const whOptions = warehouses.filter(w => w.isActive).map(w => w.name);
  openMasterEditModal('Edit Location', [
    { label: 'Code *', id: 'eCode', value: data.code },
    { label: 'Description', id: 'eDesc', value: data.description },
    { label: 'Warehouse *', id: 'eWarehouse', value: data.warehouse, type: 'select', options: whOptions },
    { label: 'Bin Capacity', id: 'eCapacity', value: String(data.binCapacity || 1000), type: 'number' },
  ], async (v) => {
    if (!v.eCode) return alert('Code is required');
    if (!v.eWarehouse || !whOptions.includes(v.eWarehouse)) return alert('Invalid warehouse');
    await Api.updateLocation(id, { ...data, code: v.eCode, description: v.eDesc, warehouse: v.eWarehouse, binCapacity: parseInt(v.eCapacity) || 1000 });
    showMaster('locations');
  });
}

async function editCategory(id) {
  const data = (await Api.getCategoriesMaster()).find(c => c.id === id);
  if (!data) return;
  openMasterEditModal('Edit Category', [
    { label: 'Name *', id: 'eName', value: data.name },
  ], async (v) => {
    if (!v.eName) return alert('Name is required');
    await Api.updateCategory(id, { ...data, name: v.eName });
    showMaster('categories');
  });
}

async function editCarrier(id) {
  const data = (await Api.getCarriersMaster()).find(c => c.id === id);
  if (!data) return;
  openMasterEditModal('Edit Carrier', [
    { label: 'Name *', id: 'eName', value: data.name },
    { label: 'Contact Person', id: 'eContact', value: data.contactPerson },
    { label: 'Phone', id: 'ePhone', value: data.phone },
  ], async (v) => {
    if (!v.eName) return alert('Name is required');
    await Api.updateCarrier(id, { ...data, name: v.eName, contactPerson: v.eContact, phone: v.ePhone });
    showMaster('carriers');
  });
}

async function editWarehouse(id) {
  const data = (await Api.getWarehousesMaster()).find(w => w.id === id);
  if (!data) return;
  openMasterEditModal('Edit Warehouse', [
    { label: 'Name *', id: 'eName', value: data.name },
    { label: 'Address', id: 'eAddress', value: data.address },
  ], async (v) => {
    if (!v.eName) return alert('Name is required');
    await Api.updateWarehouse(id, { ...data, name: v.eName, address: v.eAddress });
    showMaster('warehouses');
  });
}

async function editPackType(id) {
  const data = (await Api.getPackTypesMaster()).find(p => p.id === id);
  if (!data) return;
  openMasterEditModal('Edit Pack Type', [
    { label: 'Name *', id: 'eName', value: data.name },
  ], async (v) => {
    if (!v.eName) return alert('Name is required');
    await Api.updatePackType(id, { ...data, name: v.eName });
    showMaster('packtypes');
  });
}

async function editUnit(id) {
  const data = (await Api.getUnitsMaster()).find(u => u.id === id);
  if (!data) return;
  openMasterEditModal('Edit Unit', [
    { label: 'Name *', id: 'eName', value: data.name },
    { label: 'Symbol', id: 'eSymbol', value: data.symbol },
  ], async (v) => {
    if (!v.eName) return alert('Name is required');
    await Api.updateUnit(id, { ...data, name: v.eName, symbol: v.eSymbol });
    showMaster('units');
  });
}
