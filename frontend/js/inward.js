// Inward module
let partRowCount = 0;

async function initInwardForm() {
  document.getElementById('partLinesContainer').innerHTML = '';
  partRowCount = 0;
  addPartRow();
  document.getElementById('iw_indate').value = today();
  document.getElementById('iw_invdate').value = today();
  document.getElementById('qrOutputCard').style.display = 'none';

  // Populate header dropdowns from master data
  populateSupplierSelect('iw_supplier');
  populateLocationSelect('iw_loc');

  try {
    const res = await Api.getNextGrn();
    document.getElementById('iw_refno').value = res.grnNo;
  } catch (e) {
    document.getElementById('iw_refno').value = 'GRN-2024-' + Date.now();
  }
}

function addPartRow() {
  partRowCount++;
  const id = partRowCount;
  const div = document.createElement('div');
  div.className = 'part-row';
  div.id = `pr_${id}`;
  div.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
      <span style="font-size:12px;font-weight:700;color:var(--cyan)">PART ${id}</span>
      ${id > 1 ? `<button class="btn btn-danger btn-xs" onclick="document.getElementById('pr_${id}').remove()">✕ Remove</button>` : ''}
    </div>
    <div class="f-3col">
      <div class="f-row"><label>Part Code / SKU</label><input id="pr_${id}_code" placeholder="SKU-001"></div>
      <div class="f-row"><label>Part Description</label><input id="pr_${id}_desc" placeholder="Product description"></div>
      <div class="f-row"><label>Category</label>
        <select id="pr_${id}_cat"></select>
      </div>
    </div>
    <div class="f-3col">
      <div class="f-row"><label>Packing Type</label>
        <select id="pr_${id}_pktype"></select>
      </div>
      <div class="f-row"><label>No. of Packing Units</label><input type="number" id="pr_${id}_numpks" placeholder="e.g. 10" oninput="calcTotalQty(${id})"></div>
      <div class="f-row"><label>Qty per Packing Unit</label><input type="number" id="pr_${id}_perpack" placeholder="e.g. 50" oninput="calcTotalQty(${id})"></div>
    </div>
    <div class="f-3col">
      <div class="f-row"><label>Total Qty (auto)</label><input type="number" id="pr_${id}_totalqty" readonly placeholder="Auto-calculated"></div>
      <div class="f-row"><label>Lot / Batch No.</label><input id="pr_${id}_lot" placeholder="LOT-2024-01A"></div>
      <div class="f-row"><label>Expiry Date (if any)</label><input type="date" id="pr_${id}_expiry"></div>
    </div>
    <div class="f-3col">
      <div class="f-row"><label>Storage Location</label>
        <select id="pr_${id}_loc"></select>
      </div>
      <div class="f-row"><label>Unit Weight (kg)</label><input type="number" id="pr_${id}_wt" placeholder="1.5"></div>
      <div class="f-row"><label>Customer Linked</label>
        <select id="pr_${id}_cust"></select>
      </div>
    </div>`;
  document.getElementById('partLinesContainer').appendChild(div);

  // Populate dropdowns from master data
  populateCategorySelect(`pr_${id}_cat`);
  populatePackTypeSelect(`pr_${id}_pktype`);
  populateLocationSelect(`pr_${id}_loc`);
  populateCustomerSelect(`pr_${id}_cust`, '— General Stock —');
}

function calcTotalQty(id) {
  const n = parseFloat(document.getElementById(`pr_${id}_numpks`).value) || 0;
  const p = parseFloat(document.getElementById(`pr_${id}_perpack`).value) || 0;
  document.getElementById(`pr_${id}_totalqty`).value = n * p || '';
}

function getPartRows() {
  const rows = [];
  for (let i = 1; i <= partRowCount; i++) {
    const el = document.getElementById(`pr_${i}`);
    if (!el) continue;
    const code = document.getElementById(`pr_${i}_code`).value.trim();
    if (!code) continue;
    rows.push({
      partCode: code,
      description: document.getElementById(`pr_${i}_desc`).value || code,
      category: document.getElementById(`pr_${i}_cat`).value,
      packType: document.getElementById(`pr_${i}_pktype`).value,
      numPacks: parseInt(document.getElementById(`pr_${i}_numpks`).value) || 1,
      perPackQty: parseInt(document.getElementById(`pr_${i}_perpack`).value) || 1,
      qty: parseInt(document.getElementById(`pr_${i}_totalqty`).value) || 0,
      lotBatch: document.getElementById(`pr_${i}_lot`).value || `LOT-${Date.now()}`,
      expiry: document.getElementById(`pr_${i}_expiry`).value || '',
      location: document.getElementById(`pr_${i}_loc`).value,
      weight: parseFloat(document.getElementById(`pr_${i}_wt`).value) || 0,
      linkedCustomer: document.getElementById(`pr_${i}_cust`).value,
    });
  }
  return rows;
}

async function saveInward() {
  const refno = document.getElementById('iw_refno').value.trim();
  const invno = document.getElementById('iw_invno').value.trim();
  const supplier = document.getElementById('iw_supplier').value;
  if (!refno || !invno || !supplier) { showToast('⚠️ Fill GRN#, Invoice No., Supplier'); return; }

  const lines = getPartRows();
  if (lines.length === 0) { showToast('⚠️ Add at least one part line'); return; }

  const dto = {
    grnNo: refno,
    invoiceNo: invno,
    invoiceDate: document.getElementById('iw_invdate').value,
    inwardDate: document.getElementById('iw_indate').value,
    supplier,
    vehicle: document.getElementById('iw_vehicle').value,
    grossWeight: parseFloat(document.getElementById('iw_grosswt').value) || null,
    condition: document.getElementById('iw_cond').value,
    remarks: document.getElementById('iw_remarks').value,
    lines,
  };

  try {
    const rec = await Api.createInward(dto);
    generateQRLabels(rec);
    document.getElementById('qrOutputCard').style.display = 'block';
    showToast('✅ Inward saved! QR labels generated.');
  } catch (e) {
    showToast('⚠️ ' + e.message);
  }
}

function generateQRLabels(rec) {
  const container = document.getElementById('qrContainer');
  container.innerHTML = '';
  rec.lines.forEach(l => {
    for (let pk = 1; pk <= Math.min(l.numPacks, 6); pk++) {
      const data = JSON.stringify({
        GRN: rec.grnNo, INV: rec.invoiceNo,
        Supplier: rec.supplier, Part: l.partCode, Desc: l.description,
        Lot: l.lotBatch, Loc: l.location,
        PkgNo: `${pk}/${l.numPacks}`, PkgType: l.packType,
        QtyInPkg: l.perPackQty, TotalQty: l.qty,
      });
      const card = document.createElement('div');
      card.className = 'qr-card';
      const qrId = `qr_${rec.grnNo}_${l.partCode}_${pk}`.replace(/[^a-zA-Z0-9_]/g, '_');
      card.innerHTML = `<div id="${qrId}"></div>
        <div class="qr-lbl">
          <b>${esc(l.partCode)}</b><br>
          ${esc(rec.grnNo)}<br>
          Pkg ${pk}/${l.numPacks}<br>
          ${l.perPackQty} pcs · ${esc(l.packType)}<br>
          Loc: ${esc(l.location)}
        </div>`;
      container.appendChild(card);
      try {
        new QRCode(document.getElementById(qrId), {
          text: data, width: 100, height: 100, colorDark: '#000', colorLight: '#fff'
        });
      } catch (e) { /* QR lib might not be loaded */ }
    }
  });
}

async function initInwardList() {
  await populateSupplierSelect('iwSupF', 'All Suppliers');
  renderInwardList();
}

async function renderInwardList() {
  const srch = document.getElementById('iwSrch')?.value || '';
  const supF = document.getElementById('iwSupF')?.value || '';

  try {
    const data = await Api.getInwards(srch, supF);
    document.getElementById('inwardListBody').innerHTML = data.map(i => `
      <tr>
        <td><b>${esc(i.grnNo)}</b></td><td>${esc(i.invoiceNo)}</td><td>${esc(i.invoiceDate)}</td><td>${esc(i.inwardDate)}</td>
        <td>${esc(i.supplier)}</td><td>${i.lines.length}</td>
        <td>${i.lines.reduce((a, b) => a + b.qty, 0).toLocaleString()}</td>
        <td>${i.lines.reduce((a, b) => a + (b.numPacks || 0), 0)}</td>
        <td><span class="bin-chip">${esc(i.lines[0]?.location || '—')}</span></td>
        <td><span class="tag ${i.condition === 'Good' ? 'tg' : i.condition.includes('Minor') ? 'ty' : 'tr'}">${esc(i.condition)}</span></td>
        <td><span class="tag tg">${esc(i.status)}</span></td>
        <td>
          <button class="btn btn-outline btn-xs" onclick="viewInward('${esc(i.grnNo)}')">View</button>
          <button class="btn btn-outline btn-xs" onclick="viewInwardQR('${esc(i.grnNo)}')">🏷️ QR</button>
        </td>
      </tr>`).join('') || '<tr><td colspan="12" class="no-data">No records found</td></tr>';
  } catch (e) {
    console.error('Inward list error:', e);
  }
}

async function viewInward(grnNo) {
  try {
    const rec = await Api.getInward(grnNo);
    document.getElementById('inwardDetailBody').innerHTML = `
      <div class="f-3col" style="margin-bottom:16px">
        <div><label style="font-size:10px;color:var(--cyan);text-transform:uppercase">GRN No.</label><div style="font-weight:700">${esc(rec.grnNo)}</div></div>
        <div><label style="font-size:10px;color:var(--cyan);text-transform:uppercase">Supplier Invoice</label><div>${esc(rec.invoiceNo)}</div></div>
        <div><label style="font-size:10px;color:var(--cyan);text-transform:uppercase">Invoice Date</label><div>${esc(rec.invoiceDate)}</div></div>
        <div><label style="font-size:10px;color:var(--cyan);text-transform:uppercase">Inward Date</label><div>${esc(rec.inwardDate)}</div></div>
        <div><label style="font-size:10px;color:var(--cyan);text-transform:uppercase">Supplier</label><div>${esc(rec.supplier)}</div></div>
        <div><label style="font-size:10px;color:var(--cyan);text-transform:uppercase">Condition</label><div><span class="tag ${rec.condition === 'Good' ? 'tg' : 'ty'}">${esc(rec.condition)}</span></div></div>
        <div><label style="font-size:10px;color:var(--cyan);text-transform:uppercase">Vehicle/AWB</label><div>${esc(rec.vehicle || '—')}</div></div>
        <div><label style="font-size:10px;color:var(--cyan);text-transform:uppercase">Gross Weight</label><div>${rec.grossWeight || '—'} kg</div></div>
        <div><label style="font-size:10px;color:var(--cyan);text-transform:uppercase">Remarks</label><div style="font-size:12px">${esc(rec.remarks || '—')}</div></div>
      </div>
      <div style="font-size:11px;text-transform:uppercase;letter-spacing:1px;color:var(--cyan);margin-bottom:8px">Part Lines</div>
      <div class="tbl-wrap">
      <table><thead><tr><th>#</th><th>Part Code</th><th>Description</th><th>Pack Type</th><th>No. of Pkgs</th><th>Qty/Pkg</th><th>Total Qty</th><th>Lot/Batch</th><th>Location</th><th>Expiry</th></tr></thead>
      <tbody>${rec.lines.map((l, i) => `
        <tr><td>${i + 1}</td><td><b>${esc(l.partCode)}</b></td><td>${esc(l.description)}</td><td>${esc(l.packType)}</td>
        <td>${l.numPacks}</td><td>${l.perPackQty}</td><td><b>${l.qty}</b></td>
        <td style="font-size:11px">${esc(l.lotBatch)}</td>
        <td><span class="bin-chip">${esc(l.location)}</span></td><td>${esc(l.expiry)}</td></tr>`).join('')}
      </tbody></table></div>
      <div style="margin-top:16px">
        <button class="btn btn-primary btn-sm" onclick="showDetailQR('${esc(rec.grnNo)}')">🏷️ Generate QR Labels</button>
      </div>
      <div id="detailQrContainer" style="display:flex;flex-wrap:wrap;gap:16px;margin-top:12px"></div>`;
    openModal('inwardDetailModal');
  } catch (e) {
    showToast('Failed to load inward detail');
  }
}

async function viewInwardQR(grnNo) {
  try {
    const rec = await Api.getInward(grnNo);
    document.getElementById('inwardDetailBody').innerHTML = `
      <div style="margin-bottom:12px"><b>${esc(rec.grnNo)}</b> · ${esc(rec.supplier)} · ${esc(rec.invoiceNo)}</div>
      <div id="detailQrContainer" style="display:flex;flex-wrap:wrap;gap:16px"></div>
      <div style="margin-top:16px"><button class="btn btn-outline btn-sm" onclick="window.print()">🖨️ Print Labels</button></div>`;
    generateQRLabelsInContainer(rec, 'detailQrContainer');
    openModal('inwardDetailModal');
  } catch (e) {
    showToast('Failed to load QR labels');
  }
}

async function showDetailQR(grnNo) {
  try {
    const rec = await Api.getInward(grnNo);
    generateQRLabelsInContainer(rec, 'detailQrContainer');
  } catch (e) {
    showToast('Failed to generate QR labels');
  }
}

function generateQRLabelsInContainer(rec, containerId) {
  const container = document.getElementById(containerId);
  container.innerHTML = '';
  rec.lines.forEach(l => {
    for (let pk = 1; pk <= Math.min(l.numPacks, 6); pk++) {
      const data = JSON.stringify({
        GRN: rec.grnNo, INV: rec.invoiceNo,
        Supplier: rec.supplier, Part: l.partCode, Desc: l.description,
        Lot: l.lotBatch, Loc: l.location,
        PkgNo: `${pk}/${l.numPacks}`, PkgType: l.packType,
        QtyInPkg: l.perPackQty, TotalQty: l.qty,
      });
      const card = document.createElement('div');
      card.className = 'qr-card';
      const qrId = `qrd_${rec.grnNo}_${l.partCode}_${pk}`.replace(/[^a-zA-Z0-9_]/g, '_');
      card.innerHTML = `<div id="${qrId}"></div>
        <div class="qr-lbl">
          <b>${esc(l.partCode)}</b><br>
          ${esc(rec.grnNo)}<br>
          Pkg ${pk}/${l.numPacks}<br>
          ${l.perPackQty} pcs · ${esc(l.packType)}<br>
          Loc: ${esc(l.location)}
        </div>`;
      container.appendChild(card);
      try {
        new QRCode(document.getElementById(qrId), {
          text: data, width: 100, height: 100, colorDark: '#000', colorLight: '#fff'
        });
      } catch (e) { console.error('QR generation error:', e); }
    }
  });
}
