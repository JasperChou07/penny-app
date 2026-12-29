/* Penny 管理后台 — 共享助手（侧栏高亮、图标挂载、Toast、图表、弹层） */
(function (global) {
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const fmtMoney = (n) => '¥' + Number(n || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const fmtMoney0 = (n) => '¥' + Math.round(n || 0).toLocaleString('zh-CN');

  function mountIcons(root) {
    $$('[data-icon]', root || document).forEach((el) => {
      if (el.dataset._mounted) return;
      const size = parseInt(el.dataset.size || '18', 10);
      el.outerHTML = icon(el.dataset.icon, size);
      el.dataset._mounted = '1';
    });
  }
  function setHTML(el, html) { el.innerHTML = html; mountIcons(el); }

  function setActiveNav() {
    const page = document.body.dataset.page;
    $$('.nav-item').forEach((a) => a.classList.toggle('active', a.dataset.nav === page));
    const titleMap = { dashboard: '数据看板', categories: '分类管理', users: '用户管理' };
    const t = $('#pageTitle'); if (t && titleMap[page]) t.textContent = titleMap[page];
  }

  function toast(msg, type) {
    let root = $('#adminToast');
    if (!root) {
      root = document.createElement('div');
      root.id = 'adminToast';
      root.style.cssText = 'position:fixed;top:20px;left:50%;transform:translateX(-50%);z-index:200;display:flex;flex-direction:column;gap:8px;';
      document.body.appendChild(root);
    }
    const t = document.createElement('div');
    t.className = 'toast';
    t.innerHTML = icon(type === 'error' ? 'alert-triangle' : 'check', 15) + '<span>' + msg + '</span>';
    root.appendChild(t);
    requestAnimationFrame(() => t.classList.add('show'));
    setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, 1800);
  }

  function openModal(id) { const m = $('#' + id); if (m) m.classList.add('open'); }
  function closeModal(id) { const m = $('#' + id); if (m) m.classList.remove('open'); }

  // 折线图：多条线
  function lineChart(series, opts) {
    opts = opts || {};
    const w = opts.w || 640, h = opts.h || 260, pad = 36;
    const labels = series.labels;
    const all = series.lines.flatMap((l) => l.data);
    const max = Math.max(...all) * 1.15;
    const min = 0;
    const innerW = w - pad * 2, innerH = h - pad * 2;
    const x = (i) => pad + (i / (labels.length - 1)) * innerW;
    const y = (v) => h - pad - ((v - min) / (max - min)) * innerH;

    // 网格线
    let grid = '';
    for (let i = 0; i <= 4; i++) {
      const gy = pad + (i / 4) * innerH;
      const val = Math.round(max - (i / 4) * max);
      grid += `<line x1="${pad}" y1="${gy}" x2="${w - pad}" y2="${gy}" stroke="#ECECEC"/>`;
      grid += `<text x="${pad - 8}" y="${gy + 3}" text-anchor="end" font-size="9" fill="#B5B9B7">${val >= 10000 ? (val / 10000) + '万' : val}</text>`;
    }
    let lines = '', dots = '';
    series.lines.forEach((ln) => {
      const pts = ln.data.map((v, i) => `${x(i)},${y(v)}`).join(' ');
      lines += `<polyline points="${pts}" fill="none" stroke="${ln.color}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`;
      ln.data.forEach((v, i) => { dots += `<circle cx="${x(i)}" cy="${y(v)}" r="3.5" fill="${ln.color}"/>`; });
    });
    let xlabels = labels.map((lb, i) => `<text x="${x(i)}" y="${h - 10}" text-anchor="middle" font-size="10" fill="#8A8F8D">${lb}</text>`).join('');
    return `<svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}">${grid}${lines}${dots}${xlabels}</svg>`;
  }

  global.Admin = { $, $$, mountIcons, setHTML, setActiveNav, toast, openModal, closeModal, lineChart, fmtMoney, fmtMoney0 };
})(window);
