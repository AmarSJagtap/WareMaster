// Billing module
async function showBillingTab(tab) {
  const c = document.getElementById('billingTabContent');

  if (tab === 'rate') {
    try {
      const rates = await Api.getRateCard();
      c.innerHTML = `
        <div class="card"><div class="card-header"><span class="card-title">💲 Standard Rate Card (USD)</span></div>
        <div class="tbl-wrap"><table>
          <thead><tr><th>Service</th><th>Unit</th><th>Rate (USD)</th><th>Billed To</th><th>Notes</th></tr></thead>
          <tbody>${rates.map(r => `
            <tr><td>${esc(r.service)}</td><td>${esc(r.unit)}</td><td><b>${fmtMoney(r.rate)}</b></td><td>${esc(r.billedTo)}</td><td>${esc(r.notes)}</td></tr>
          `).join('')}</tbody>
        </table></div></div>`;
    } catch (e) {
      c.innerHTML = `<div class="alert alert-danger">Failed to load rate card</div>`;
    }
  } else if (tab === 'invoices') {
    try {
      const data = await Api.getBillingInvoices();
      c.innerHTML = `<div class="card"><div class="card-header"><span class="card-title">All Service Invoices</span></div>
        <div class="tbl-wrap"><table>
          <thead><tr><th>Invoice No.</th><th>Date</th><th>Period</th><th>Bill To</th><th>Type</th><th>Subtotal</th><th>Tax</th><th>Total</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>${data.map(b => `
            <tr><td><b>${esc(b.invoiceNo)}</b></td><td>${esc(b.date)}</td><td>${esc(b.period)}</td><td>${esc(b.toName)}</td>
            <td><span class="tag ${b.toType === 'Supplier' ? 'tg' : 'tb'}">${esc(b.toType)}</span></td>
            <td>${fmtMoney(b.subtotal)}</td><td>${fmtMoney(b.tax)}</td><td><b>${fmtMoney(b.total)}</b></td>
            <td><span class="tag ${b.status === 'Paid' ? 'tg' : b.status === 'Unpaid' ? 'ty' : 'tr'}">${esc(b.status)}</span></td>
            <td><button class="btn btn-outline btn-xs" onclick="previewBillingInv('${esc(b.invoiceNo)}')">View</button></td></tr>`).join('')}
          </tbody></table></div></div>`;
    } catch (e) {
      c.innerHTML = `<div class="alert alert-danger">Failed to load invoices</div>`;
    }
  } else {
    try {
      const data = await Api.getBillingInvoices();
      const unpaid = data.filter(b => b.status !== 'Paid');
      c.innerHTML = `<div class="card"><div class="card-header"><span class="card-title">Outstanding Invoices</span></div>
        <div class="tbl-wrap"><table>
          <thead><tr><th>Invoice No.</th><th>Date</th><th>Bill To</th><th>Total</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>${unpaid.map(b => `
            <tr><td>${esc(b.invoiceNo)}</td><td>${esc(b.date)}</td><td>${esc(b.toName)}</td><td><b>${fmtMoney(b.total)}</b></td>
            <td><span class="tag ${b.status === 'Overdue' ? 'tr' : 'ty'}">${esc(b.status)}</span></td>
            <td><button class="btn btn-success btn-xs" onclick="markInvoicePaid('${esc(b.invoiceNo)}')">✓ Mark Paid</button></td></tr>`).join('') || '<tr><td colspan="6" class="no-data">No outstanding invoices</td></tr>'}
          </tbody></table></div></div>`;
    } catch (e) {
      c.innerHTML = `<div class="alert alert-danger">Failed to load outstanding invoices</div>`;
    }
  }
}

async function markInvoicePaid(no) {
  try {
    await Api.markPaid(no);
    showToast('✅ ' + no + ' marked as paid');
    showBillingTab('outstanding');
  } catch (e) {
    showToast('⚠️ ' + e.message);
  }
}

function calcBilling() {
  const qtys = [...document.querySelectorAll('.bi-qty')].map(e => parseFloat(e.value) || 0);
  const rates = [...document.querySelectorAll('.bi-rate')].map(e => parseFloat(e.value) || 0);
  const sub = qtys.reduce((acc, q, i) => acc + q * rates[i], 0);
  const tax = sub * 0.1;
  document.getElementById('bi_sub').textContent = fmtMoney(sub);
  document.getElementById('bi_tax').textContent = fmtMoney(tax);
  document.getElementById('bi_total').textContent = fmtMoney(sub + tax);
}

function addBillingLine() {
  const c = document.getElementById('billingLines');
  const div = document.createElement('div');
  div.className = 'f-3col';
  div.style.marginBottom = '8px';
  div.innerHTML = `
    <div class="f-row"><label>Service</label>
      <select class="bi-svc">
        <option>Storage (per pallet/week)</option><option>Inward Handling (per consignment)</option><option>Outward Handling (per dispatch)</option><option>Labeling / QR Printing</option><option>Repackaging</option><option>Pick & Pack</option>
      </select></div>
    <div class="f-row"><label>Qty / Units</label><input type="number" class="bi-qty" placeholder="1"></div>
    <div class="f-row"><label>Rate (USD)</label><input type="number" class="bi-rate" placeholder="25.00"></div>`;
  c.appendChild(div);
}

async function saveBillingInvoice() {
  const dto = {
    invoiceNo: document.getElementById('bi_no').value || `WHINV-${Date.now()}`,
    date: document.getElementById('bi_date').value || today(),
    period: document.getElementById('bi_period').value || 'Current Month',
    toType: document.getElementById('bi_totype').value === 'supplier' ? 'Supplier' : 'Customer',
    toName: document.getElementById('bi_toname').value,
    lines: [...document.querySelectorAll('.bi-svc')].map((e, i) => ({
      service: e.value,
      qty: parseInt(document.querySelectorAll('.bi-qty')[i]?.value) || 0,
      rate: parseFloat(document.querySelectorAll('.bi-rate')[i]?.value) || 0,
    })),
  };

  try {
    const inv = await Api.createBillingInvoice(dto);
    closeModal('billingModal');
    previewBillingInv(inv.invoiceNo);
    showToast('✅ Invoice ' + inv.invoiceNo + ' created');
  } catch (e) {
    showToast('⚠️ ' + e.message);
  }
}

async function previewBillingInv(no) {
  try {
    const inv = await Api.getBillingInvoice(no);
    document.getElementById('billingPreviewBody').innerHTML = `
      <div class="doc-preview">
        <div style="display:flex;justify-content:space-between;align-items:flex-start">
          <div>
            <h2>SERVICE INVOICE</h2>
            <div class="doc-sub">3PL WarePro Logistics LLC · Chicago-IL-01<br>1234 Commerce Drive, Chicago, IL 60601 · EIN: 12-3456789</div>
          </div>
          <div style="text-align:right">
            <div style="font-weight:800;font-size:16px;color:#1a6fc4">${esc(inv.invoiceNo)}</div>
            <div>Date: ${esc(inv.date)}</div>
            <div>Period: ${esc(inv.period)}</div>
            <div>Status: <span style="font-weight:700;color:${inv.status === 'Paid' ? 'green' : inv.status === 'Overdue' ? 'red' : 'orange'}">${esc(inv.status)}</span></div>
          </div>
        </div>
        <div class="doc-header">
          <div><div style="font-weight:700">BILL TO:</div><div style="font-weight:600">${esc(inv.toName)}</div><div style="font-size:11px">(${esc(inv.toType)})</div></div>
        </div>
        <table>
          <thead><tr><th>#</th><th>Service Description</th><th>Qty</th><th>Rate (USD)</th><th>Amount (USD)</th></tr></thead>
          <tbody>
            ${inv.lines.map((l, i) => `<tr><td>${i + 1}</td><td>${esc(l.service)}</td><td>${l.qty}</td><td>${fmtMoney(l.rate)}</td><td>${fmtMoney(l.amount)}</td></tr>`).join('')}
          </tbody>
          <tfoot>
            <tr><td colspan="4" style="text-align:right;padding:7px 10px">Subtotal</td><td style="font-weight:700;border:1px solid #eee;padding:7px 10px">${fmtMoney(inv.subtotal)}</td></tr>
            <tr><td colspan="4" style="text-align:right;padding:7px 10px">Tax (10%)</td><td style="border:1px solid #eee;padding:7px 10px">${fmtMoney(inv.tax)}</td></tr>
            <tr class="total-row"><td colspan="4" style="text-align:right;padding:9px 10px">TOTAL DUE (USD)</td><td style="font-size:15px;font-weight:800;border:1px solid #ddd;padding:9px 10px">${fmtMoney(inv.total)}</td></tr>
          </tfoot>
        </table>
        <div style="margin-top:14px;font-size:11px">
          <b>Payment Terms:</b> Net 30 days · Bank Transfer to: Chase Bank · Acct: 123456789 · Routing: 021000021<br>
          <b>Late Payment:</b> 1.5% per month on overdue balances.
        </div>
        <div class="footer-note">Computer-generated invoice. For queries contact: billing@warepro.com | © 3PL WarePro Logistics LLC</div>
      </div>`;
    openModal('billingPreviewModal');
  } catch (e) {
    showToast('Failed to load invoice');
  }
}
