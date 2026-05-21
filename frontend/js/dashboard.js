// Dashboard module
let _charts = {};

async function initDashboard() {
  try {
    const data = await Api.getDashboard();
    const s = getSession();

    document.getElementById('dashSub').textContent =
      s.role === 'operator' || s.role === 'admin' ? 'Full warehouse overview · All accounts' :
      s.role === 'supplier' ? `Supplier view: ${s.account} — your materials only` :
      `Customer view: ${s.account} — your orders & deliveries`;

    // Stats
    document.getElementById('statsGrid').innerHTML = data.stats.map(s => `
      <div class="stat-card ${esc(s.cssClass)}">
        <div class="stat-icon">${esc(s.icon)}</div>
        <div class="stat-val">${esc(s.value)}</div>
        <div class="stat-label">${esc(s.label)}</div>
        ${s.delta ? `<div class="stat-delta delta-up">${esc(s.delta)}</div>` : ''}
      </div>`).join('');

    // Charts
    Object.values(_charts).forEach(c => { try { c.destroy(); } catch (e) {} });
    _charts = {};
    const gridC = 'rgba(120,144,171,0.07)';
    const copts = { responsive: true, plugins: { legend: { labels: { color: '#7a90ab', font: { size: 11 } } } } };
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

    _charts.mov = new Chart(document.getElementById('cMovement'), {
      type: 'bar',
      data: {
        labels: days,
        datasets: [
          { label: 'Inward', data: data.charts.inwardDaily, backgroundColor: 'rgba(0,194,224,0.6)', borderRadius: 5 },
          { label: 'Outward', data: data.charts.outwardDaily, backgroundColor: 'rgba(0,214,143,0.6)', borderRadius: 5 },
        ]
      },
      options: { ...copts, scales: { x: { ticks: { color: '#7a90ab' }, grid: { color: gridC } }, y: { ticks: { color: '#7a90ab' }, grid: { color: gridC } } } }
    });

    const supLabels = Object.keys(data.charts.stockBySupplier);
    const supValues = Object.values(data.charts.stockBySupplier);
    _charts.cat = new Chart(document.getElementById('cCategory'), {
      type: 'doughnut',
      data: { labels: supLabels, datasets: [{ data: supValues, backgroundColor: ['#00c2e0', '#00d68f', '#ff7043', '#1a6fc4', '#ffb300'], borderWidth: 0 }] },
      options: { ...copts }
    });

    const grnLabels = Object.keys(data.charts.grnBySupplier || {});
    const grnValues = Object.values(data.charts.grnBySupplier || {});
    _charts.sup = new Chart(document.getElementById('cSupplier'), {
      type: 'bar',
      data: { labels: grnLabels, datasets: [{ label: 'GRNs', data: grnValues, backgroundColor: 'rgba(26,111,196,0.7)', borderRadius: 5 }] },
      options: { ...copts, indexAxis: 'y', scales: { x: { ticks: { color: '#7a90ab' }, grid: { color: gridC } }, y: { ticks: { color: '#7a90ab' }, grid: { color: gridC } } } }
    });

    const agingLabels = Object.keys(data.charts.aging);
    const agingValues = Object.values(data.charts.aging);
    _charts.age = new Chart(document.getElementById('cAging'), {
      type: 'bar',
      data: { labels: agingLabels, datasets: [{ label: 'Units', data: agingValues, backgroundColor: ['#00d68f', '#00c2e0', '#ffb300', '#ff7043', '#f44336'], borderRadius: 5 }] },
      options: { ...copts, scales: { x: { ticks: { color: '#7a90ab' }, grid: { color: gridC } }, y: { ticks: { color: '#7a90ab' }, grid: { color: gridC } } } }
    });

    // Alerts
    document.getElementById('dashAlerts').innerHTML = data.alerts.map(a =>
      `<div class="alert ${a.type === 'info' ? 'alert-info' : 'alert-warn'}">${esc(a.message)}</div>`
    ).join('') || '<span style="color:var(--gray)">No active alerts</span>';

  } catch (e) {
    console.error('Dashboard error:', e);
    document.getElementById('dashAlerts').innerHTML = `<div class="alert alert-danger">Failed to load dashboard: ${esc(e.message)}</div>`;
  }
}
