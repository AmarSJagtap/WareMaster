// Audit module
let _auditPage = 1;
const _auditPageSize = 300;
let _auditAllLoaded = false;

async function renderAudit(append) {
  if (!append) { _auditPage = 1; _auditAllLoaded = false; }
  const srch = document.getElementById('auditSrch')?.value || '';
  try {
    const data = await Api.getAuditLogs(srch, _auditPage, _auditPageSize);
    if (data.length < _auditPageSize) _auditAllLoaded = true;

    const html = data.map(l => `
      <div style="display:flex;gap:12px;align-items:flex-start;padding:9px 0;border-bottom:1px solid var(--border)">
        <div style="font-family:'Space Mono',monospace;font-size:10.5px;color:var(--gray);min-width:70px;margin-top:2px">${esc(l.time)}</div>
        <div style="min-width:80px"><span class="tag ${l.user === 'admin' ? 'tp' : l.user.startsWith('op') ? 'to' : l.user.startsWith('sup') ? 'tg' : 'tb'}">${esc(l.user)}</span></div>
        <div style="font-size:13px"><b>${esc(l.action)}</b> <span style="color:var(--gray);font-size:11.5px">— ${esc(l.detail)}</span></div>
      </div>`).join('');

    const container = document.getElementById('auditContainer');
    if (append) {
      // Remove existing load-more button before appending
      container.querySelector('#auditLoadMore')?.remove();
      container.insertAdjacentHTML('beforeend', html);
    } else {
      container.innerHTML = html || '<span style="color:var(--gray)">No logs</span>';
    }

    if (!_auditAllLoaded && data.length > 0) {
      container.insertAdjacentHTML('beforeend',
        `<div id="auditLoadMore" style="text-align:center;padding:12px"><button class="btn btn-outline btn-sm" onclick="_auditPage++;renderAudit(true)">Load More</button></div>`);
    }
  } catch (e) {
    document.getElementById('auditContainer').innerHTML = `<div class="alert alert-danger">Failed to load audit log</div>`;
  }
}
