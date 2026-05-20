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
      const data = await Api.getPartsMaster();
      c.innerHTML = `<div class="card"><div class="card-header"><span class="card-title">Part Code Master</span></div>
        <div class="tbl-wrap"><table><thead><tr><th>Part Code</th><th>Description</th><th>Category</th><th>Primary Supplier</th><th>Linked Customer</th><th>In Stock</th></tr></thead>
        <tbody>${data.map(p => `<tr><td><b>${esc(p.partCode)}</b></td><td>${esc(p.description)}</td><td>${esc(p.category)}</td><td>${esc(p.primarySupplier)}</td><td>${esc(p.linkedCustomer)}</td><td><b>${p.inStock}</b></td></tr>`).join('')}
        </tbody></table></div></div>`;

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
      const data = await Api.getLocationsMaster();
      c.innerHTML = masterCard('Storage Location Master', '+ Add Location',
        `<table><thead><tr><th>Code</th><th>Description</th><th>Bin Capacity</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>${data.length ? data.map(l => `<tr><td><b>${esc(l.code)}</b></td><td>${esc(l.description||'')}</td><td>${l.binCapacity || 1000}</td><td>${statusTag(l.isActive)}</td>
        <td><button class="btn btn-sm btn-outline" onclick="editLocation(${l.id})">Edit</button> <button class="btn btn-sm btn-outline" style="color:var(--red)" onclick="deleteLocation(${l.id},'${esc(l.code)}')">Delete</button></td></tr>`).join('') : '<tr><td colspan="5" style="text-align:center;color:var(--gray)">No locations yet.</td></tr>'}
        </tbody></table>`,
        `<div class="f-2col">
          <div class="f-row"><label>Code *</label><input class="f-inp" id="mLocCode" placeholder="e.g. A-01-01"></div>
          <div class="f-row"><label>Description</label><input class="f-inp" id="mLocDesc"></div>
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
  const binCapacity = parseInt(document.getElementById('mLocCapacity').value) || 1000;
  await Api.createLocation({ code, description: document.getElementById('mLocDesc').value.trim(), binCapacity, isActive: true });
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
async function deleteSupplier(id, name) { if (confirm(`Delete supplier "${name}"?`)) { await Api.deleteSupplier(id); showMaster('suppliers'); } }
async function deleteCustomer(id, name) { if (confirm(`Delete customer "${name}"?`)) { await Api.deleteCustomer(id); showMaster('customers'); } }
async function deleteLocation(id, name) { if (confirm(`Delete location "${name}"?`)) { await Api.deleteLocation(id); showMaster('locations'); } }
async function deleteCategory(id, name) { if (confirm(`Delete category "${name}"?`)) { await Api.deleteCategory(id); showMaster('categories'); } }
async function deleteCarrier(id, name) { if (confirm(`Delete carrier "${name}"?`)) { await Api.deleteCarrier(id); showMaster('carriers'); } }
async function deleteWarehouse(id, name) { if (confirm(`Delete warehouse "${name}"?`)) { await Api.deleteWarehouse(id); showMaster('warehouses'); } }
async function deletePackType(id, name) { if (confirm(`Delete pack type "${name}"?`)) { await Api.deletePackType(id); showMaster('packtypes'); } }
async function deleteUnit(id, name) { if (confirm(`Delete unit "${name}"?`)) { await Api.deleteUnit(id); showMaster('units'); } }

// ── Edit functions ──
async function editSupplier(id) {
  const data = (await Api.getSuppliersMaster()).find(s => s.id === id);
  if (!data) return;
  const name = prompt('Supplier Name:', data.name); if (!name) return;
  const contactPerson = prompt('Contact Person:', data.contactPerson || '');
  const phone = prompt('Phone:', data.phone || '');
  const email = prompt('Email:', data.email || '');
  const address = prompt('Address:', data.address || '');
  const gstin = prompt('GSTIN:', data.gstin || '');
  await Api.updateSupplier(id, { ...data, name, contactPerson, phone, email, address, gstin });
  showMaster('suppliers');
}

async function editCustomer(id) {
  const data = (await Api.getCustomersMaster()).find(s => s.id === id);
  if (!data) return;
  const name = prompt('Customer Name:', data.name); if (!name) return;
  const contactPerson = prompt('Contact Person:', data.contactPerson || '');
  const phone = prompt('Phone:', data.phone || '');
  const email = prompt('Email:', data.email || '');
  const address = prompt('Address:', data.address || '');
  const gstin = prompt('GSTIN:', data.gstin || '');
  await Api.updateCustomer(id, { ...data, name, contactPerson, phone, email, address, gstin });
  showMaster('customers');
}

async function editLocation(id) {
  const data = (await Api.getLocationsMaster()).find(l => l.id === id);
  if (!data) return;
  const code = prompt('Location Code:', data.code); if (!code) return;
  const description = prompt('Description:', data.description || '');
  const binCapacity = parseInt(prompt('Bin Capacity:', data.binCapacity || 1000)) || 1000;
  await Api.updateLocation(id, { ...data, code, description, binCapacity });
  showMaster('locations');
}

async function editCategory(id) {
  const data = (await Api.getCategoriesMaster()).find(c => c.id === id);
  if (!data) return;
  const name = prompt('Category Name:', data.name); if (!name) return;
  await Api.updateCategory(id, { ...data, name });
  showMaster('categories');
}

async function editCarrier(id) {
  const data = (await Api.getCarriersMaster()).find(c => c.id === id);
  if (!data) return;
  const name = prompt('Carrier Name:', data.name); if (!name) return;
  const contactPerson = prompt('Contact Person:', data.contactPerson || '');
  const phone = prompt('Phone:', data.phone || '');
  await Api.updateCarrier(id, { ...data, name, contactPerson, phone });
  showMaster('carriers');
}

async function editWarehouse(id) {
  const data = (await Api.getWarehousesMaster()).find(w => w.id === id);
  if (!data) return;
  const name = prompt('Warehouse Name:', data.name); if (!name) return;
  const address = prompt('Address:', data.address || '');
  await Api.updateWarehouse(id, { ...data, name, address });
  showMaster('warehouses');
}

async function editPackType(id) {
  const data = (await Api.getPackTypesMaster()).find(p => p.id === id);
  if (!data) return;
  const name = prompt('Pack Type Name:', data.name); if (!name) return;
  await Api.updatePackType(id, { ...data, name });
  showMaster('packtypes');
}

async function editUnit(id) {
  const data = (await Api.getUnitsMaster()).find(u => u.id === id);
  if (!data) return;
  const name = prompt('Unit Name:', data.name); if (!name) return;
  const symbol = prompt('Symbol:', data.symbol || '');
  await Api.updateUnit(id, { ...data, name, symbol });
  showMaster('units');
}
