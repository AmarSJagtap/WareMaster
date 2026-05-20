// Locations / Bin Map module
async function initLocations() {
  await populateWarehouseTabs('whTabs');
  const firstTab = document.querySelector('#whTabs .tab.active');
  if (firstTab) {
    renderBinGrid(firstTab.dataset.wh);
  } else {
    document.getElementById('binGrid').innerHTML = '<span style="color:var(--gray)">No warehouses configured. Add warehouses in Masters.</span>';
  }
}

async function renderBinGrid(warehouse) {
  const grid = document.getElementById('binGrid');
  grid.innerHTML = '<span style="color:var(--gray)">Loading...</span>';

  try {
    const bins = await Api.getLocations(warehouse);
    grid.innerHTML = '';

    bins.forEach(b => {
      const has = b.qty > 0;
      const bc = !has ? 'var(--navy3)' : b.pct > 85 ? 'rgba(244,67,54,0.15)' : b.pct > 60 ? 'rgba(255,179,0,0.12)' : 'rgba(0,214,143,0.1)';
      const br = !has ? 'var(--border)' : b.pct > 85 ? 'var(--red)' : b.pct > 60 ? 'var(--yellow)' : 'var(--green)';
      const tc = !has ? 'var(--gray)' : b.pct > 85 ? 'var(--red)' : b.pct > 60 ? 'var(--yellow)' : 'var(--green)';

      const el = document.createElement('div');
      el.style.cssText = `background:${bc};border:1px solid ${br};border-radius:7px;padding:7px 4px;cursor:pointer;text-align:center;transition:.15s`;
      el.innerHTML = `<div style="font-size:8.5px;font-family:'Space Mono',monospace;color:var(--gray)">${esc(b.bin)}</div>
        <div style="font-size:11px;font-weight:700;color:${tc};margin-top:2px">${has ? b.pct + '%' : '—'}</div>`;

      el.onclick = () => {
        const items = b.items || [];
        document.getElementById('binDetailCard').innerHTML = `
          <div class="card-body">
            <div style="font-family:'Space Mono',monospace;font-size:14px;color:var(--cyan);margin-bottom:4px">${esc(b.bin)} · ${esc(warehouse)}</div>
            <div style="font-size:12px;color:var(--gray);margin-bottom:12px">Capacity: <b>${b.capacity || 1000}</b> units · Used: <b>${b.qty || 0}</b> (${b.pct || 0}%)</div>
            ${items.length === 0 ? '<span style="color:var(--gray)">Empty — available for putaway</span>' : `
            <div class="tbl-wrap"><table>
              <thead><tr><th>Part Code</th><th>Supplier</th><th>Qty</th><th>Lot</th><th>Packing</th><th>FIFO#</th></tr></thead>
              <tbody>${items.map(x => `<tr><td><b>${esc(x.partCode)}</b></td><td>${esc(x.supplier)}</td><td>${x.qty}</td><td style="font-size:11px">${esc(x.lotBatch)}</td><td style="font-size:11px">${x.numPacks || 1}×${x.perPackQty || 1} ${esc(x.packType || '')}</td><td>#${x.fifoSeq}</td></tr>`).join('')}
              </tbody></table></div>`}
          </div>`;
      };
      grid.appendChild(el);
    });
  } catch (e) {
    grid.innerHTML = `<span style="color:var(--red)">Failed to load locations</span>`;
  }
}
