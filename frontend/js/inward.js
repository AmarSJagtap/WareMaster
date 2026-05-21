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
      <div class="f-row"><label>Part Code / SKU</label>
        <div style="display:flex;gap:6px">
          <select id="pr_${id}_code" style="flex:1" onchange="onPartCodeSelect(${id})"><option value="">— Select Part Code —</option></select>
          <button class="btn btn-outline btn-xs" type="button" style="white-space:nowrap" onclick="openNewPartCodeModal(${id})">+ New</button>
        </div>
      </div>
      <div class="f-row"><label>Part Description</label><input id="pr_${id}_desc" placeholder="Auto-filled" readonly></div>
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

  // Populate part code dropdown from products master
  populatePartCodeSelect(`pr_${id}_code`);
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

  const totalQty = lines.reduce((sum, l) => sum + (l.qty || 0), 0);
  const totalPkgs = lines.reduce((sum, l) => sum + (l.numPacks || 1), 0);
  const inwardDate = document.getElementById('iw_indate').value;
  const vehicle = document.getElementById('iw_vehicle').value || '—';
  const condition = document.getElementById('iw_cond').value || 'Good';

  // Check bin capacity for each line's location
  try {
    const bins = await Api.getLocations();
    const binMap = {};
    (bins || []).forEach(b => { binMap[b.bin] = b; });

    const fullBins = [];
    // Group qty by location
    const locQty = {};
    lines.forEach(l => {
      locQty[l.location] = (locQty[l.location] || 0) + (l.qty || 0);
    });
    for (const [loc, addQty] of Object.entries(locQty)) {
      const bin = binMap[loc];
      if (bin && (bin.qty + addQty) > bin.capacity) {
        fullBins.push({ bin: loc, current: bin.qty, capacity: bin.capacity, adding: addQty });
      }
    }

    if (fullBins.length > 0) {
      const binMsg = fullBins.map(b =>
        `• ${b.bin}: ${b.current}/${b.capacity} units (adding ${b.adding})`
      ).join('\n');
      const proceed = await showBinFullConfirm(fullBins);
      if (!proceed) return;
    }
  } catch (e) {
    // If we can't check capacity, continue with normal flow
  }

  const confirmed = await showInwardConfirm({grnNo: refno, invoiceNo: invno, supplier, inwardDate, vehicle, condition, lines, totalQty, totalPkgs});
  if (!confirmed) return;

  const dto = {
    grnNo: refno,
    invoiceNo: invno,
    invoiceDate: document.getElementById('iw_invdate').value,
    inwardDate,
    supplier,
    vehicle: document.getElementById('iw_vehicle').value,
    grossWeight: parseFloat(document.getElementById('iw_grosswt').value) || null,
    condition,
    remarks: document.getElementById('iw_remarks').value,
    lines,
  };

  try {
    const rec = await Api.createInward(dto);
    generateQRLabels(rec);
    document.getElementById('qrOutputCard').style.display = 'block';
    showInwardSuccess(rec);
  } catch (e) {
    showToast('⚠️ ' + e.message);
  }
}

function showBinFullConfirm(fullBins) {
  return new Promise(resolve => {
    const binsHtml = fullBins.map(b => `
      <div class="confirm-row" style="color:#dc2626">
        <span><b>${esc(b.bin)}</b></span>
        <strong>${b.current + b.adding} / ${b.capacity} units</strong>
      </div>`).join('');

    const overlay = document.createElement('div');
    overlay.className = 'confirm-overlay';
    overlay.innerHTML = `
      <div class="confirm-box">
        <div class="confirm-icon">⚠️</div>
        <h3 style="margin:0 0 6px;font-size:18px;color:#dc2626">Bin Capacity Full</h3>
        <p style="color:#64748b;margin:0 0 16px;font-size:13px">The following bin(s) will exceed capacity with this inward entry.</p>
        <div class="confirm-details">
          <div class="confirm-row" style="font-weight:700;font-size:12px;color:#64748b">
            <span>Location</span><strong>After Inward / Capacity</strong>
          </div>
          ${binsHtml}
        </div>
        <p style="color:#64748b;margin:16px 0 0;font-size:14px;font-weight:600">Do you still want to save?</p>
        <div style="display:flex;gap:10px;margin-top:16px;justify-content:center">
          <button class="btn btn-outline" id="binFullCancelBtn">Cancel</button>
          <button class="btn btn-success" id="binFullProceedBtn">Yes, Proceed</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);
    overlay.querySelector('#binFullProceedBtn').onclick = () => { overlay.remove(); resolve(true); };
    overlay.querySelector('#binFullCancelBtn').onclick = () => { overlay.remove(); resolve(false); };
  });
}

function showInwardConfirm({grnNo, invoiceNo, supplier, inwardDate, vehicle, condition, lines, totalQty, totalPkgs}) {
  return new Promise(resolve => {
    const linesHtml = lines.map((l, i) => `
      <tr>
        <td>${i + 1}</td>
        <td><b>${esc(String(l.partCode || ''))}</b></td>
        <td>${esc(String(l.description || ''))}</td>
        <td>${esc(String(l.category || ''))}</td>
        <td>${l.numPacks || 0}</td>
        <td>${l.perPackQty || 0}</td>
        <td><b>${l.qty || 0}</b></td>
        <td>${esc(String(l.location || ''))}</td>
      </tr>`).join('');

    const overlay = document.createElement('div');
    overlay.className = 'confirm-overlay';
    overlay.innerHTML = `
      <div class="confirm-box confirm-box-wide">
        <div class="confirm-icon">📥</div>
        <h3 style="margin:0 0 6px;font-size:18px">Confirm Inward Entry</h3>
        <p style="color:#64748b;margin:0 0 16px;font-size:13px">Please review the details before saving. QR labels will be generated.</p>
        <div class="confirm-details">
          <div class="confirm-row"><span>GRN No:</span><strong>${esc(String(grnNo || ''))}</strong></div>
          <div class="confirm-row"><span>Invoice No:</span><strong>${esc(String(invoiceNo || ''))}</strong></div>
          <div class="confirm-row"><span>Date:</span><strong>${esc(String(inwardDate || ''))}</strong></div>
          <div class="confirm-row"><span>Supplier:</span><strong>${esc(String(supplier || ''))}</strong></div>
          <div class="confirm-row"><span>Vehicle:</span><strong>${esc(String(vehicle || ''))}</strong></div>
          <div class="confirm-row"><span>Condition:</span><strong>${esc(String(condition || ''))}</strong></div>
        </div>
        <div style="margin-top:14px;text-align:left">
          <div style="font-weight:700;font-size:13px;margin-bottom:6px">Part Lines (${lines.length})</div>
          <div style="max-height:180px;overflow-y:auto;border:1px solid #e2e8f0;border-radius:8px">
            <table class="confirm-table">
              <thead><tr><th>#</th><th>Part Code</th><th>Description</th><th>Category</th><th>Pkgs</th><th>Per Pkg</th><th>Total Qty</th><th>Location</th></tr></thead>
              <tbody>${linesHtml}</tbody>
            </table>
          </div>
        </div>
        <div class="confirm-details" style="margin-top:10px">
          <div class="confirm-row"><span>Total Packages:</span><strong>${totalPkgs}</strong></div>
          <div class="confirm-row highlight"><span>Total Qty:</span><strong>${totalQty}</strong></div>
        </div>
        <div style="display:flex;gap:10px;margin-top:18px;justify-content:center">
          <button class="btn btn-outline" id="iwConfirmCancelBtn">Cancel</button>
          <button class="btn btn-success" id="iwConfirmSaveBtn">✅ Confirm & Save</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);
    overlay.querySelector('#iwConfirmSaveBtn').onclick = () => { overlay.remove(); resolve(true); };
    overlay.querySelector('#iwConfirmCancelBtn').onclick = () => { overlay.remove(); resolve(false); };
  });
}

function showInwardSuccess(rec) {
  const totalQty = rec.lines.reduce((a, b) => a + b.qty, 0);
  const overlay = document.createElement('div');
  overlay.className = 'confirm-overlay';
  overlay.innerHTML = `
    <div class="confirm-box">
      <div class="confirm-icon success-icon">✅</div>
      <h3 style="margin:0 0 6px;font-size:18px;color:#16a34a">Inward Entry Saved!</h3>
      <p style="color:#64748b;margin:0 0 16px;font-size:13px">Goods received and QR labels have been generated.</p>
      <div class="confirm-details">
        <div class="confirm-row"><span>GRN No:</span><strong>${esc(String(rec.grnNo || ''))}</strong></div>
        <div class="confirm-row"><span>Supplier:</span><strong>${esc(String(rec.supplier || ''))}</strong></div>
        <div class="confirm-row"><span>Date:</span><strong>${esc(String(rec.inwardDate || ''))}</strong></div>
        <div class="confirm-row"><span>Items:</span><strong>${rec.lines.length} line(s)</strong></div>
        <div class="confirm-row highlight"><span>Total Qty Received:</span><strong>${totalQty}</strong></div>
      </div>
      <div style="display:flex;gap:10px;margin-top:18px;justify-content:center">
        <button class="btn btn-primary" id="iwSuccessOkBtn">OK</button>
      </div>
    </div>`;
  document.body.appendChild(overlay);
  overlay.querySelector('#iwSuccessOkBtn').onclick = () => overlay.remove();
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
          text: data, width: 100, height: 100, colorDark: '#000', colorLight: '#fff',
          correctLevel: QRCode.CorrectLevel.L, typeNumber: 0
        });
      } catch (e) { console.error('QR generation failed:', e); }
    }
  });
}

async function initInwardList() {
  await populateSupplierSelect('iwSupF', 'All Suppliers');
  renderInwardList();
}

async function deleteInward(grnNo) {
  if (!confirm(`Delete inward ${grnNo}? This cannot be undone.`)) return;
  try {
    await Api.deleteInward(grnNo);
    showToast('✅ Inward deleted');
    renderInwardList();
  } catch (e) {
    showToast('⚠️ ' + (e.message || 'Delete failed'));
  }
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
          <button class="btn btn-outline btn-xs" style="color:var(--red)" onclick="deleteInward('${esc(i.grnNo)}')">🗑️</button>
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
          text: data, width: 100, height: 100, colorDark: '#000', colorLight: '#fff',
          correctLevel: QRCode.CorrectLevel.L, typeNumber: 0
        });
      } catch (e) { console.error('QR generation error:', e); }
    }
  });
}

// ── Part Code dropdown & New Part Code modal ──
async function populatePartCodeSelect(selectId) {
  const sel = document.getElementById(selectId);
  if (!sel) return;
  try {
    const products = await MasterCache.products();
    const current = sel.value;
    // Keep the placeholder
    sel.innerHTML = '<option value="">— Select Part Code —</option>';
    (products || []).filter(p => p.isActive !== false).forEach(p => {
      const code = p.partCode || p.PartCode || '';
      const desc = p.description || p.Description || '';
      if (code) {
        const opt = document.createElement('option');
        opt.value = code;
        opt.textContent = `${code} — ${desc}`;
        sel.appendChild(opt);
      }
    });
    if (current) sel.value = current;
  } catch (e) { /* ignore */ }
}

function onPartCodeSelect(rowId) {
  const sel = document.getElementById(`pr_${rowId}_code`);
  if (!sel || !sel.value) return;
  // Auto-fill description and category from products master
  MasterCache.products().then(products => {
    const p = (products || []).find(x => (x.partCode || x.PartCode) === sel.value);
    if (!p) return;
    document.getElementById(`pr_${rowId}_desc`).value = p.description || p.Description || '';
    const catSel = document.getElementById(`pr_${rowId}_cat`);
    if (catSel && p.category) {
      const catName = p.category.name || p.category;
      for (const opt of catSel.options) {
        if (opt.value === catName) { catSel.value = catName; break; }
      }
    }
  });
}

function openNewPartCodeModal(rowId) {
  let existing = document.getElementById('newPartCodeOverlay');
  if (existing) existing.remove();

  const overlay = document.createElement('div');
  overlay.id = 'newPartCodeOverlay';
  overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.45);z-index:9999;display:flex;align-items:center;justify-content:center';

  overlay.innerHTML = `<div class="modal" style="max-width:520px;width:100%;animation:cuSlideIn .18s ease">
    <div class="modal-title"><span>🆕</span> New Part Code <button class="modal-close" id="npcClose" style="margin-left:auto">✕</button></div>
    <div class="f-2col">
      <div class="f-row"><label>Part Code *</label><input class="f-inp" id="npcCode" placeholder="e.g. SKU-001"></div>
      <div class="f-row"><label>Description *</label><input class="f-inp" id="npcDesc" placeholder="Product description"></div>
      <div class="f-row"><label>Category</label><select class="f-inp" id="npcCat"><option value="0">-- Select --</option></select></div>
      <div class="f-row"><label>Unit</label><select class="f-inp" id="npcUnit"><option value="0">-- Select --</option></select></div>
    </div>
    <div style="display:flex;gap:10px;margin-top:18px">
      <button class="btn btn-primary btn-sm" id="npcSaveBtn">Save Part Code</button>
      <button class="btn btn-outline btn-sm" id="npcCancelBtn">Cancel</button>
    </div>
  </div>`;

  document.body.appendChild(overlay);

  // Populate category and unit dropdowns
  MasterCache.categories().then(cats => {
    const catSel = document.getElementById('npcCat');
    (cats || []).forEach(c => {
      const opt = document.createElement('option');
      opt.value = c.id;
      opt.textContent = c.name;
      catSel.appendChild(opt);
    });
  });
  MasterCache.units().then(units => {
    const unitSel = document.getElementById('npcUnit');
    (units || []).forEach(u => {
      const opt = document.createElement('option');
      opt.value = u.id;
      opt.textContent = u.name + (u.symbol ? ` (${u.symbol})` : '');
      unitSel.appendChild(opt);
    });
  });

  overlay.querySelector('#npcClose').onclick = () => overlay.remove();
  overlay.querySelector('#npcCancelBtn').onclick = () => overlay.remove();
  overlay.addEventListener('click', e => { if (e.target === overlay) overlay.remove(); });

  overlay.querySelector('#npcSaveBtn').onclick = async () => {
    const partCode = document.getElementById('npcCode').value.trim();
    const description = document.getElementById('npcDesc').value.trim();
    const categoryId = parseInt(document.getElementById('npcCat').value) || 0;
    const unitId = parseInt(document.getElementById('npcUnit').value) || 0;

    if (!partCode) return alert('Part Code is required');
    if (!description) return alert('Description is required');

    try {
      await Api.createProduct({ partCode, description, categoryId, unitId, isActive: true });
      MasterCache.invalidate(); // Clear cache so new part appears
      showToast('✅ Part code created');
      overlay.remove();

      // Refresh all part code dropdowns on the form
      for (let i = 1; i <= partRowCount; i++) {
        const el = document.getElementById(`pr_${i}`);
        if (el) await populatePartCodeSelect(`pr_${i}_code`);
      }

      // Auto-select new part in the triggering row
      const sel = document.getElementById(`pr_${rowId}_code`);
      if (sel) {
        sel.value = partCode;
        onPartCodeSelect(rowId);
      }
    } catch (e) {
      showToast('⚠️ ' + (e.message || 'Failed to create part'));
    }
  };

  document.getElementById('npcCode').focus();
}
