// Audit module
async function renderAudit() {
  const srch = document.getElementById('auditSrch')?.value || '';
  try {
    const data = await Api.getAuditLogs(srch);
    document.getElementById('auditContainer').innerHTML = data.map(l => `
      <div style="display:flex;gap:12px;align-items:flex-start;padding:9px 0;border-bottom:1px solid var(--border)">
        <div style="font-family:'Space Mono',monospace;font-size:10.5px;color:var(--gray);min-width:70px;margin-top:2px">${esc(l.time)}</div>
        <div style="min-width:80px"><span class="tag ${l.user === 'admin' ? 'tp' : l.user.startsWith('op') ? 'to' : l.user.startsWith('sup') ? 'tg' : 'tb'}">${esc(l.user)}</span></div>
        <div style="font-size:13px"><b>${esc(l.action)}</b> <span style="color:var(--gray);font-size:11.5px">— ${esc(l.detail)}</span></div>
      </div>`).join('') || '<span style="color:var(--gray)">No logs</span>';
  } catch (e) {
    document.getElementById('auditContainer').innerHTML = `<div class="alert alert-danger">Failed to load audit log</div>`;
  }
}
