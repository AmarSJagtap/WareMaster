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
      </tr>`).join('') || '<tr><td colspan="12" class="no-data">No stock data</td></tr>';
  } catch (e) {
    console.error('Stock error:', e);
  }
}
