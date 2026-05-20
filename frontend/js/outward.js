// Outward module
let owRowCount = 0;

async function initOutward() {
  if (document.getElementById('outwardPartsContainer').children.length === 0) addOutwardRow();
  document.getElementById('ow_date').value = today();

  // Populate dropdowns from master data
  populateCustomerSelect('ow_cust');
  populateCarrierSelect('ow_carrier');

  try {
    const res = await Api.getNextDc();
    document.getElementById('ow_dcno').value = res.dcNo;
  } catch (e) {
    document.getElementById('ow_dcno').value = 'DC-2024-' + Date.now();
  }
}

function addOutwardRow() {
  owRowCount++;
  const id = owRowCount;
  const div = document.createElement('div');
  div.className = 'part-row';
  div.id = `ow_${id}`;
  div.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
      <span style="font-size:12px;font-weight:700;color:var(--green)">LINE ${id}</span>
      ${id > 1 ? `<button class="btn btn-danger btn-xs" onclick="document.getElementById('ow_${id}').remove()">✕</button>` : ''}
    </div>
    <div class="f-3col">
      <div class="f-row"><label>Part Code / SKU</label>
        <input id="ow_${id}_code" placeholder="SKU-001" onchange="fillFifoInfo(${id})"></div>
      <div class="f-row"><label>Description</label><input id="ow_${id}_desc" readonly placeholder="Auto from FIFO"></div>
      <div class="f-row"><label>Dispatch Qty</label><input type="number" id="ow_${id}_qty" placeholder="Enter qty"></div>
    </div>
    <div class="f-3col">
      <div class="f-row"><label>FIFO GRN (auto)</label><input id="ow_${id}_grn" readonly></div>
      <div class="f-row"><label>FIFO Lot (auto)</label><input id="ow_${id}_lot" readonly></div>
      <div class="f-row"><label>Pick Location (auto)</label><input id="ow_${id}_loc" readonly></div>
    </div>
    <div class="f-3col">
      <div class="f-row"><label>Available Stock</label><input id="ow_${id}_avail" readonly style="color:var(--green);font-weight:700"></div>
      <div class="f-row"><label>No. of Packs</label><input type="number" id="ow_${id}_numpks" placeholder="Auto / Override"></div>
      <div class="f-row"><label>Pack Type</label><input id="ow_${id}_pktype" placeholder="Carton Box"></div>
    </div>`;
  document.getElementById('outwardPartsContainer').appendChild(div);
}

async function fillFifoInfo(id) {
  const code = document.getElementById(`ow_${id}_code`).value.trim();
  if (!code) return;
  try {
    const f = await Api.getFifoInfo(code);
    document.getElementById(`ow_${id}_desc`).value = f.description;
    document.getElementById(`ow_${id}_grn`).value = f.grnNo + ' (FIFO)';
    document.getElementById(`ow_${id}_lot`).value = f.lotBatch || '';
    document.getElementById(`ow_${id}_loc`).value = f.location;
    document.getElementById(`ow_${id}_avail`).value = f.qty + ' units available';
    document.getElementById(`ow_${id}_pktype`).value = f.packType;
  } catch (e) {
    document.getElementById(`ow_${id}_avail`).value = '⚠️ Part not found in stock';
  }
}

function getOutwardLines() {
  const lines = [];
  for (let i = 1; i <= owRowCount; i++) {
    const el = document.getElementById(`ow_${i}`);
    if (!el) continue;
    const code = document.getElementById(`ow_${i}_code`).value.trim();
    if (!code) continue;
    lines.push({
      partCode: code,
      description: document.getElementById(`ow_${i}_desc`).value,
      dispQty: parseInt(document.getElementById(`ow_${i}_qty`).value) || 0,
      fromGRN: (document.getElementById(`ow_${i}_grn`).value || '').replace(' (FIFO)', ''),
      lotBatch: document.getElementById(`ow_${i}_lot`).value,
      location: document.getElementById(`ow_${i}_loc`).value,
      numPacks: parseInt(document.getElementById(`ow_${i}_numpks`).value) || 1,
      packType: document.getElementById(`ow_${i}_pktype`).value,
    });
  }
  return lines;
}

async function saveOutward() {
  const dcNo = document.getElementById('ow_dcno').value.trim();
  const customer = document.getElementById('ow_cust').value;
  if (!dcNo || !customer) { showToast('⚠️ DC No. and Customer required'); return; }

  const lines = getOutwardLines();
  if (lines.length === 0) { showToast('⚠️ Add at least one part line'); return; }

  const dto = {
    dcNo,
    poNo: document.getElementById('ow_pono').value,
    date: document.getElementById('ow_date').value,
    customer,
    carrier: document.getElementById('ow_carrier').value,
    vehicle: document.getElementById('ow_vehicle').value,
    address: document.getElementById('ow_addr').value,
    lines,
  };

  try {
    const dc = await Api.createDispatch(dto);
    showChallanPreview(dc);
    showToast('✅ Dispatch saved! Delivery Challan generated.');
  } catch (e) {
    showToast('⚠️ ' + e.message);
  }
}

function clearOutward() {
  document.getElementById('outwardPartsContainer').innerHTML = '';
  owRowCount = 0;
  addOutwardRow();
  initOutward();
}

async function renderChallanList() {
  const srch = document.getElementById('dcSrch')?.value || '';
  try {
    const data = await Api.getChallans(srch);
    document.getElementById('challanBody').innerHTML = data.map(c => `
      <tr>
        <td><b>${esc(c.dcNo)}</b></td><td>${esc(c.date)}</td><td>${esc(c.poNo || '—')}</td><td>${esc(c.customer)}</td>
        <td>${c.lines.length}</td><td>${c.lines.reduce((a, b) => a + b.dispQty, 0)}</td>
        <td>${esc(c.carrier || '—')}</td>
        <td><span class="tag ${c.status === 'Delivered' ? 'tg' : c.status === 'In Transit' ? 'tb' : 'to'}">${esc(c.status)}</span></td>
        <td><button class="btn btn-outline btn-xs" onclick="loadAndShowChallan('${esc(c.dcNo)}')">📄 View</button></td>
      </tr>`).join('') || '<tr><td colspan="9" class="no-data">No challans found</td></tr>';
  } catch (e) {
    console.error('Challan list error:', e);
  }
}

async function loadAndShowChallan(dcNo) {
  try {
    const dc = await Api.getChallan(dcNo);
    showChallanPreview(dc);
  } catch (e) {
    showToast('Failed to load challan');
  }
}

function showChallanPreview(dc) {
  document.getElementById('challanBody2').innerHTML = `
    <div class="doc-preview">
      <div style="display:flex;justify-content:space-between;align-items:flex-start">
        <div>
          <h2>DELIVERY CHALLAN</h2>
          <div class="doc-sub">3PL WarePro Logistics · Chicago-IL-01 Warehouse<br>1234 Commerce Drive, Chicago, IL 60601 · Tel: (312) 555-0100</div>
        </div>
        <div style="text-align:right;font-size:12px">
          <div style="font-weight:800;font-size:16px;color:#1a6fc4">DC No: ${esc(dc.dcNo)}</div>
          <div>Date: ${esc(dc.date)}</div>
          <div>PO Ref: ${esc(dc.poNo || '—')}</div>
        </div>
      </div>
      <div class="doc-header">
        <div style="flex:1">
          <div style="font-weight:700;margin-bottom:4px">DELIVER TO:</div>
          <div style="font-weight:600">${esc(dc.customer)}</div>
          <div style="white-space:pre-line;font-size:11px;color:#444">${esc(dc.address || 'As per PO address')}</div>
        </div>
        <div style="text-align:right;font-size:11px">
          <div>Carrier: <b>${esc(dc.carrier || '—')}</b></div>
          <div>Vehicle/AWB: <b>${esc(dc.vehicle || '—')}</b></div>
          <div>Status: <b>${esc(dc.status)}</b></div>
        </div>
      </div>
      <table>
        <thead><tr><th>#</th><th>Part Code</th><th>Description</th><th>From GRN</th><th>Lot/Batch</th><th>Location</th><th>Pkgs</th><th>Pack Type</th><th>Dispatch Qty</th></tr></thead>
        <tbody>
          ${dc.lines.map((l, i) => `
            <tr><td>${i + 1}</td><td><b>${esc(l.partCode)}</b></td><td>${esc(l.description)}</td><td>${esc(l.fromGRN || '—')}</td>
            <td>${esc(l.lotBatch || '—')}</td><td>${esc(l.location || '—')}</td><td>${l.numPacks || 1}</td>
            <td>${esc(l.packType || 'Carton Box')}</td><td><b>${l.dispQty}</b></td></tr>`).join('')}
        </tbody>
        <tfoot>
          <tr class="total-row"><td colspan="6"></td><td><b>${dc.lines.reduce((a, b) => a + (b.numPacks || 1), 0)}</b></td><td></td><td><b>${dc.lines.reduce((a, b) => a + b.dispQty, 0)}</b></td></tr>
        </tfoot>
      </table>
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:20px;margin-top:28px;font-size:11px">
        <div style="border-top:1px solid #ccc;padding-top:8px">Prepared By<br><br><br>Sign & Date</div>
        <div style="border-top:1px solid #ccc;padding-top:8px">Warehouse Manager<br><br><br>Sign & Date</div>
        <div style="border-top:1px solid #ccc;padding-top:8px">Received By (Customer)<br><br><br>Sign & Date</div>
      </div>
      <div class="footer-note">Computer-generated Delivery Challan. FIFO compliance confirmed. © 3PL WarePro.</div>
    </div>`;
  openModal('challanModal');
}
