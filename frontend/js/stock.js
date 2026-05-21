// Stock Ledger module
async function initStock() {
  await Promise.all([
    populateSupplierSelect('stSupF', 'All Suppliers'),
    populateLocationSelect('stLocF', 'All Locations'),
  ]);
  renderStock();
}

async function renderStock() {
  const srch = document.getElementById('stSrch')?.value || '';
  const supF = document.getElementById('stSupF')?.value || '';
  const locF = document.getElementById('stLocF')?.value || '';

  try {
    const data = await Api.getStock(srch, supF, locF);
    document.getElementById('stockBody').innerHTML = data.map(s => `
      <tr>
        <td><b>${esc(s.partCode)}</b></td><td>${esc(s.description)}</td><td style="font-size:12px">${esc(s.supplier)}</td>
        <td style="font-size:11px;color:var(--gray)">${esc(s.grnNo)}</td>
        <td style="font-size:11px">${esc(s.lotBatch)}</td>
        <td style="font-size:11px">${esc(s.warehouse)}</td>
        <td><span class="bin-chip">${esc(s.location)}</span></td>
        <td><b>${s.qty.toLocaleString()}</b></td>
        <td style="font-size:11px">${s.numPacks || 1}×${s.perPackQty || 1} (${esc(s.packType || '—')})</td>
        <td>${esc(s.inwardDate)}</td>
        <td>
          <span style="font-weight:700;color:${s.daysOnHand > 60 ? 'var(--red)' : s.daysOnHand > 30 ? 'var(--yellow)' : 'var(--green)'}">${s.daysOnHand}d</span>
          <div class="progress-bar" style="width:70px"><div class="progress-fill" style="width:${Math.min(100, s.daysOnHand / 90 * 100)}%;background:${s.daysOnHand > 60 ? 'var(--red)' : s.daysOnHand > 30 ? 'var(--yellow)' : 'var(--green)'}"></div></div>
        </td>
        <td><span class="tag tgr" style="font-family:monospace">#${s.fifoSeq}</span></td>
        <td><span class="tag ${s.status === 'Low Stock' ? 'tr' : s.status === 'Normal' ? 'ty' : 'tg'}">${esc(s.status)}</span></td>
        <td><button class="btn btn-outline btn-xs" onclick="openTransferModal('${esc(s.partCode)}','${esc(s.location)}',${s.qty})">📦 Move</button></td>
      </tr>`).join('') || '<tr><td colspan="14" class="no-data">No stock data</td></tr>';
  } catch (e) {
    console.error('Stock error:', e);
  }
}

async function openTransferModal(partCode, fromBin, availableQty) {
  const [locations, warehouses] = await Promise.all([
    MasterCache.locations().catch(() => []),
    Api.getWarehousesMaster().catch(() => [])
  ]);
  const activeWarehouses = warehouses.filter(w => w.isActive);
  const whOptions = activeWarehouses
    .map(w => `<option value="${esc(w.name)}">${esc(w.name)}</option>`)
    .join('');

  const overlay = document.createElement('div');
  overlay.className = 'confirm-overlay';
  overlay.innerHTML = `
    <div class="confirm-box confirm-box-wide">
      <div class="confirm-icon">📦</div>
      <h3 style="margin:0 0 6px;font-size:18px">Transfer Stock</h3>
      <p style="color:#64748b;margin:0 0 16px;font-size:13px">Move stock from one bin to another</p>
      <div class="confirm-details">
        <div class="confirm-row"><span>Part Code:</span><strong>${esc(partCode)}</strong></div>
        <div class="confirm-row"><span>Current Bin:</span><strong>${esc(fromBin)}</strong></div>
        <div class="confirm-row"><span>Available Qty:</span><strong>${availableQty}</strong></div>
      </div>
      <div style="margin-top:16px;text-align:left">
        <div class="f-row" style="margin-bottom:12px">
          <label style="font-weight:600;font-size:13px;margin-bottom:4px;display:block">Destination Warehouse</label>
          <select id="trToWh" style="width:100%;padding:8px 12px;border:1px solid #e2e8f0;border-radius:8px;font-size:13px;background:var(--panel2);color:var(--text)">
            <option value="">— Select Warehouse —</option>
            ${whOptions}
          </select>
        </div>
        <div class="f-row" style="margin-bottom:12px">
          <label style="font-weight:600;font-size:13px;margin-bottom:4px;display:block">Destination Bin</label>
          <select id="trToBin" style="width:100%;padding:8px 12px;border:1px solid #e2e8f0;border-radius:8px;font-size:13px;background:var(--panel2);color:var(--text)" disabled>
            <option value="">— Select Warehouse first —</option>
          </select>
        </div>
        <div class="f-row">
          <label style="font-weight:600;font-size:13px;margin-bottom:4px;display:block">Transfer Qty (max: ${availableQty})</label>
          <input type="number" id="trQty" min="1" max="${availableQty}" value="${availableQty}" style="width:100%;padding:8px 12px;border:1px solid #e2e8f0;border-radius:8px;font-size:13px;background:var(--panel2);color:var(--text)">
        </div>
      </div>
      <div style="display:flex;gap:10px;margin-top:18px;justify-content:center">
        <button class="btn btn-outline" id="trCancelBtn">Cancel</button>
        <button class="btn btn-success" id="trConfirmBtn">✅ Transfer</button>
      </div>
    </div>`;
  document.body.appendChild(overlay);

  // Filter bins by selected warehouse
  overlay.querySelector('#trToWh').onchange = function() {
    const binSel = document.getElementById('trToBin');
    const selectedWh = this.value;
    if (!selectedWh) {
      binSel.innerHTML = '<option value="">— Select Warehouse first —</option>';
      binSel.disabled = true;
      return;
    }
    const filteredLocs = locations.filter(l => l.isActive !== false && l.warehouse === selectedWh && l.code !== fromBin);
    binSel.innerHTML = '<option value="">— Select Bin —</option>' +
      filteredLocs.map(l => `<option value="${esc(l.code)}">${esc(l.code)}${l.description ? ' — ' + esc(l.description) : ''}</option>`).join('');
    binSel.disabled = false;
  };

  overlay.querySelector('#trCancelBtn').onclick = () => overlay.remove();
  overlay.querySelector('#trConfirmBtn').onclick = async () => {
    const toBin = document.getElementById('trToBin').value;
    const qty = parseInt(document.getElementById('trQty').value) || 0;

    if (!toBin) { showToast('⚠️ Select a destination bin'); return; }
    if (qty <= 0 || qty > availableQty) { showToast('⚠️ Invalid transfer quantity'); return; }

    try {
      const res = await Api.transferStock({ partCode, fromBin, toBin, transferQty: qty });
      overlay.remove();

      // Show success
      const successOverlay = document.createElement('div');
      successOverlay.className = 'confirm-overlay';
      successOverlay.innerHTML = `
        <div class="confirm-box">
          <div class="confirm-icon success-icon">✅</div>
          <h3 style="margin:0 0 6px;font-size:18px;color:#16a34a">Transfer Complete!</h3>
          <p style="color:#64748b;margin:0 0 16px;font-size:13px">${esc(res.message)}</p>
          <div class="confirm-details">
            <div class="confirm-row"><span>Part Code:</span><strong>${esc(partCode)}</strong></div>
            <div class="confirm-row"><span>From:</span><strong>${esc(fromBin)}</strong></div>
            <div class="confirm-row"><span>To:</span><strong>${esc(toBin)}</strong></div>
            <div class="confirm-row highlight"><span>Qty Moved:</span><strong>${qty}</strong></div>
          </div>
          <div style="display:flex;gap:10px;margin-top:18px;justify-content:center">
            <button class="btn btn-primary" id="trSuccessOkBtn">OK</button>
          </div>
        </div>`;
      document.body.appendChild(successOverlay);
      successOverlay.querySelector('#trSuccessOkBtn').onclick = () => { successOverlay.remove(); };

      renderStock();
    } catch (e) {
      showToast('⚠️ ' + (e.message || 'Transfer failed'));
    }
  };
}

async function showTransferHistory() {
  try {
    const data = await Api.getTransferHistory();
    const overlay = document.createElement('div');
    overlay.className = 'confirm-overlay';
    overlay.innerHTML = `
      <div class="confirm-box confirm-box-wide" style="max-width:700px">
        <h3 style="margin:0 0 12px;font-size:18px">📋 Transfer History</h3>
        <div class="tbl-wrap" style="max-height:400px;overflow:auto">
          <table>
            <thead><tr><th>Time</th><th>User</th><th>Detail</th></tr></thead>
            <tbody>${data.length ? data.map(t => `
              <tr>
                <td style="font-size:11px;white-space:nowrap">${esc(t.time)}</td>
                <td><b>${esc(t.user)}</b></td>
                <td style="font-size:12px">${esc(t.detail)}</td>
              </tr>`).join('') : '<tr><td colspan="3" class="no-data">No transfers yet</td></tr>'}
            </tbody>
          </table>
        </div>
        <div style="margin-top:16px;text-align:center">
          <button class="btn btn-primary" onclick="this.closest('.confirm-overlay').remove()">Close</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);
  } catch (e) {
    showToast('⚠️ ' + (e.message || 'Failed to load transfer history'));
  }
}
