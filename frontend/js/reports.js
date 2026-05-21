// Reports module
async function showReport(type) {
  const rc = document.getElementById('reportContent');
  rc.innerHTML = '<span style="color:var(--gray)">Loading...</span>';

  try {
    if (type === 'stock') {
      const data = await Api.getStockStatement();
      rc.innerHTML = `<div class="card"><div class="card-header"><span class="card-title">Stock Statement</span>
        <button class="btn btn-outline btn-sm" onclick="exportTable('rptStock','Report_Stock')">⬇ CSV</button></div>
        <div class="tbl-wrap"><table id="rptStock">
          <thead><tr><th>Part Code</th><th>Description</th><th>Supplier</th><th>Location</th><th>Total Qty</th><th>No. of Lots</th><th>Min DOH</th><th>Max DOH</th><th>Status</th></tr></thead>
          <tbody>${data.map(s => `<tr><td><b>${esc(s.partCode)}</b></td><td>${esc(s.description)}</td><td>${esc(s.supplier)}</td>
            <td><span class="bin-chip">${esc(s.location)}</span></td><td><b>${s.totalQty.toLocaleString()}</b></td><td>${s.lots}</td>
            <td>${s.minDoh}d</td><td>${s.maxDoh}d</td>
            <td><span class="tag ${s.status === 'Low' ? 'tr' : s.status === 'Normal' ? 'ty' : 'tg'}">${esc(s.status)}</span></td></tr>`).join('')}
          </tbody></table></div></div>`;

    } else if (type === 'aging') {
      const data = await Api.getAgingReport();
      rc.innerHTML = `<div class="card"><div class="card-header"><span class="card-title">Aging Report</span>
        <button class="btn btn-outline btn-sm" onclick="exportTable('rptAging','Report_Aging')">⬇ CSV</button></div>
        <div class="tbl-wrap"><table id="rptAging">
          <thead><tr><th>Part Code</th><th>Description</th><th>Supplier</th><th>GRN</th><th>Lot</th><th>Qty</th><th>Inward Date</th><th>Days on Hand</th><th>Risk</th></tr></thead>
          <tbody>${data.map(s => `<tr><td><b>${esc(s.partCode)}</b></td><td>${esc(s.description)}</td><td>${esc(s.supplier)}</td>
            <td style="font-size:11px">${esc(s.grnNo)}</td><td style="font-size:11px">${esc(s.lotBatch)}</td><td>${s.qty}</td><td>${esc(s.inwardDate)}</td>
            <td style="font-weight:700;color:${s.daysOnHand > 60 ? 'var(--red)' : s.daysOnHand > 30 ? 'var(--yellow)' : 'var(--green)'}">${s.daysOnHand}d</td>
            <td><span class="tag ${s.risk === 'High Risk' ? 'tr' : s.risk === 'Medium' ? 'ty' : 'tg'}">${esc(s.risk)}</span></td></tr>`).join('')}
          </tbody></table></div></div>`;

    } else if (type === 'movement') {
      const fromDate = document.getElementById('mvFromDate')?.value || '';
      const toDate = document.getElementById('mvToDate')?.value || '';
      const data = await Api.getMovementReport(fromDate, toDate);
      rc.innerHTML = `<div class="card"><div class="card-header"><span class="card-title">Movement Register (Inward + Outward)</span>
        <div style="display:flex;gap:8px;align-items:center">
          <input type="date" id="mvFromDate" class="f-inp" style="width:140px;font-size:12px" value="${fromDate}" onchange="showReport('movement')">
          <input type="date" id="mvToDate" class="f-inp" style="width:140px;font-size:12px" value="${toDate}" onchange="showReport('movement')">
          <button class="btn btn-outline btn-sm" onclick="exportTable('rptMov','Report_Movement')">⬇ CSV</button>
        </div></div>
        <div class="tbl-wrap"><table id="rptMov">
          <thead><tr><th>Date</th><th>Type</th><th>Reference</th><th>Part Code</th><th>Supplier/Customer</th><th>Qty</th><th>Warehouse</th><th>Location</th><th>Lot</th></tr></thead>
          <tbody>${data.map(m => `
            <tr><td>${esc(m.date)}</td><td><span class="tag ${m.type === 'IN' ? 'tg' : 'to'}">${m.type}</span></td><td style="font-size:11px">${esc(m.reference)}</td><td><b>${esc(m.partCode)}</b></td><td>${esc(m.party)}</td><td>${m.type === 'IN' ? '+' : '-'}${m.qty}</td><td style="font-size:11px">${esc(m.warehouse)}</td><td><span class="bin-chip">${esc(m.location)}</span></td><td style="font-size:11px">${esc(m.lotBatch)}</td></tr>`).join('')}
          </tbody></table></div></div>`;

    } else if (type === 'billing') {
      const data = await Api.getBillingSummary();
      rc.innerHTML = `<div class="stats-grid">
        <div class="stat-card sc-blue"><div class="stat-icon">💰</div><div class="stat-val">${fmtMoney(data.totalBilled)}</div><div class="stat-label">Total Billed</div></div>
        <div class="stat-card sc-green"><div class="stat-icon">✅</div><div class="stat-val">${fmtMoney(data.collected)}</div><div class="stat-label">Collected</div></div>
        <div class="stat-card sc-red"><div class="stat-icon">⚠️</div><div class="stat-val">${fmtMoney(data.outstanding)}</div><div class="stat-label">Outstanding</div></div>
      </div>
      <div class="card"><div class="card-header"><span class="card-title">Billing Summary</span></div>
        <div class="tbl-wrap"><table id="rptBill">
          <thead><tr><th>Invoice No.</th><th>Date</th><th>Period</th><th>Bill To</th><th>Type</th><th>Total</th><th>Status</th></tr></thead>
          <tbody>${data.invoices.map(b => `<tr><td>${esc(b.invoiceNo)}</td><td>${esc(b.date)}</td><td>${esc(b.period)}</td><td>${esc(b.toName)}</td>
            <td><span class="tag ${b.toType === 'Supplier' ? 'tg' : 'tb'}">${esc(b.toType)}</span></td><td><b>${fmtMoney(b.total)}</b></td>
            <td><span class="tag ${b.status === 'Paid' ? 'tg' : b.status === 'Overdue' ? 'tr' : 'ty'}">${esc(b.status)}</span></td></tr>`).join('')}
          </tbody></table></div></div>`;
    }
  } catch (e) {
    rc.innerHTML = `<div class="alert alert-danger">Failed to load report: ${esc(e.message)}</div>`;
  }
}
