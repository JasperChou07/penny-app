/* Penny App 交互逻辑 — 单文件 SPA（手机框内屏幕切换）
   状态集中管理；数据来自 api.js（mock）；图表用内联 SVG 绘制 */
(function () {
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const TODAY = '2026-12-29';
  const CUR_MONTH = '2026-12';

  const fmtMoney = (n) => '¥' + Number(n || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const fmtMoney0 = (n) => '¥' + Math.round(n || 0).toLocaleString('zh-CN');

  // 把 [data-icon] 替换为内联 SVG
  function mountIcons(root) {
    $$('[data-icon]', root || document).forEach((el) => {
      if (el.dataset._mounted) return;
      const name = el.dataset.icon;
      const size = parseInt(el.dataset.size || '20', 10);
      el.outerHTML = icon(name, size);
      el.dataset._mounted = '1';
    });
  }
  function setHTML(el, html) {
    el.innerHTML = html;
    mountIcons(el);
  }

  const state = {
    current: 'splash',
    loggedIn: !!localStorage.getItem('penny_token'),
    obStep: 0,
    tx: { month: CUR_MONTH, type: 'all', categoryId: '', q: '' },
    add: { amount: '0', type: 'expense', categoryId: 'c1', date: TODAY, note: '' },
    imp: { step: 1, source: null, file: null, parsed: [], prevScreen: 'home' },
    cal: { month: CUR_MONTH, selectedDay: null, prevScreen: 'transactions' }
  };

  const TAB_SCREENS = ['home', 'transactions', 'stats', 'profile'];
  const AUTH_SCREENS = ['splash', 'onboarding', 'login'];

  /* ============ 屏幕路由 ============ */
  function go(screen, opts) {
    opts = opts || {};
    state.current = screen;
    $$('#screenStack .screen').forEach((s) => s.classList.toggle('is-active', s.dataset.screen === screen));
    // tabbar 显隐（导入 / 日历为全屏引导页，隐藏 tabbar）
    const showTab = !AUTH_SCREENS.includes(screen) && screen !== 'import' && screen !== 'calendar';
    $('#tabbar').classList.toggle('hidden', !showTab);
    // tab 高亮
    $$('#tabbar .tab-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === screen));
    // dock 高亮
    $$('#screenDock .dk').forEach((d) => d.classList.toggle('active', d.dataset.to === screen));
    // 渲染动态屏
    if (screen === 'home') renderHome();
    if (screen === 'transactions') renderTransactions();
    if (screen === 'stats') renderStats();
    if (screen === 'budget') renderBudget();
    if (screen === 'profile') renderProfile();
    if (screen === 'import') renderImport();
    if (screen === 'calendar') renderCalendar();
    // 重置滚动
    const sc = $('.screen.is-active .screen-content');
    if (sc) sc.scrollTop = 0;
  }

  /* ============ Toast ============ */
  function toast(msg, type) {
    const root = $('#toastRoot');
    const t = document.createElement('div');
    t.className = 'toast';
    t.innerHTML = icon(type === 'error' ? 'alert-triangle' : 'check', 15) + '<span>' + msg + '</span>';
    root.appendChild(t);
    requestAnimationFrame(() => t.classList.add('show'));
    setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, 1800);
  }

  /* ============ 启动 / 引导 / 登录 ============ */
  const OB = [
    { icon: 'zap', title: '轻松记一笔', desc: '三秒完成记账，大键盘输入超顺手，分类自动归类。' },
    { icon: 'pie-chart', title: '看清钱去哪了', desc: '月度报表自动生成，每一笔支出的去向一目了然。' },
    { icon: 'target', title: '预算心中有数', desc: '设置月度预算，超支及时提醒，花钱不再焦虑。' }
  ];

  function startSplash() {
    setTimeout(() => {
      if (state.loggedIn) { go('home'); }
      else { go('onboarding'); renderOnboarding(); }
    }, 1700);
  }

  function renderOnboarding() {
    state.obStep = 0;
    paintOb();
  }
  function paintOb() {
    const o = OB[state.obStep];
    setHTML($('#obIllus'), '<div style="width:90px;height:90px;border-radius:24px;background:var(--primary-soft);color:var(--primary);display:grid;place-items:center;">' + icon(o.icon, 46) + '</div>');
    $('#obTitle').textContent = o.title;
    $('#obDesc').textContent = o.desc;
    const dots = $('#obDots');
    dots.innerHTML = OB.map((_, i) => '<i class="' + (i === state.obStep ? 'on' : '') + '"></i>').join('');
    $('#obNext').textContent = state.obStep === OB.length - 1 ? '开始使用' : '下一步';
  }

  function initAuth() {
    $('#obNext').onclick = () => {
      if (state.obStep < OB.length - 1) { state.obStep++; paintOb(); }
      else { go('login'); }
    };
    $('#obSkip').onclick = () => go('login');

    // 发送验证码倒计时
    let cd = 0;
    $('#sendCode').onclick = function () {
      const phone = $('#loginPhone').value.trim();
      if (!/^1\d{10}$/.test(phone)) { toast('请输入正确的手机号', 'error'); return; }
      if (cd > 0) return;
      cd = 60;
      const btn = this;
      btn.disabled = true;
      toast('验证码已发送（演示码：1234）');
      const timer = setInterval(() => {
        cd--;
        btn.textContent = cd > 0 ? cd + 's 后重发' : '获取验证码';
        if (cd <= 0) { clearInterval(timer); btn.disabled = false; }
      }, 1000);
    };

    $('#loginBtn').onclick = async function () {
      const phone = $('#loginPhone').value.trim();
      const code = $('#loginCode').value.trim();
      if (!$('#agreeBox').checked) { toast('请先同意用户协议', 'error'); return; }
      const btn = this;
      btn.disabled = true; btn.textContent = '登录中...';
      const res = await api.login({ phone, code });
      btn.disabled = false; btn.textContent = '登录 / 注册';
      if (res.code === 0) {
        localStorage.setItem('penny_token', res.data.token);
        state.loggedIn = true;
        toast('登录成功');
        go('home');
      } else {
        toast(res.msg, 'error');
      }
    };
  }

  /* ============ 首页 ============ */
  async function renderHome() {
    const c = $('#homeContent');
    setHTML(c, '<div class="rise" style="padding:2px 0 16px;">加载中…</div>');
    const res = await api.getSummary(state.tx.month);
    const d = res.data;
    const budget = (await api.getBudget()).data;
    const pct = Math.min(100, Math.round((budget.spent / budget.total) * 100));
    const stats = (await api.getStats({ month: state.tx.month })).data;
    const recentHTML = d.recent.map(txRow).join('') || emptyTpl('本月还没有账单');
    setHTML(c, `
      <div class="rise summary-card">
        <div class="sc-label">本月结余（${d.month}）</div>
        <div class="sc-amount mono">${fmtMoney0(d.balance)}</div>
        <div class="sc-row">
          <div class="sc-col"><div class="v">${fmtMoney0(d.income)}</div><div class="l">收入</div></div>
          <div class="sc-col"><div class="v">${fmtMoney0(d.expense)}</div><div class="l">支出</div></div>
        </div>
      </div>

      <div class="rise quick-add" onclick="App.openAdd()">
        ${icon('plus', 18)} <span>记一笔</span>
      </div>

      <div class="rise imp-banner" onclick="App.openImport('home')">
        <span class="ib-ico">${icon('download', 18)}</span>
        <div class="ib-txt">
          <div>导入微信 / 支付宝账单</div>
          <div class="ib-sub">导出账单文件 · 自动分类入账</div>
        </div>
        ${icon('chevron-right', 16)}
      </div>

      <div class="rise card pad" style="margin-top:14px;cursor:pointer;" onclick="App.go('budget')">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-3">
            <div class="cat-ico" style="background:var(--primary-soft);color:var(--primary);">${icon('target', 20)}</div>
            <div>
              <div style="font-weight:600;">月度预算</div>
              <div class="txt-sub" style="font-size:11px;">已用 ${fmtMoney0(budget.spent)} / ${fmtMoney0(budget.total)}</div>
            </div>
          </div>
          <div class="mono ${pct > 90 ? 'txt-expense' : 'txt-income'}" style="font-size:18px;font-weight:700;">${pct}%</div>
        </div>
        <div class="progress" style="margin-top:10px;"><i style="width:${pct}%;${pct > 90 ? 'background:var(--expense);' : ''}"></i></div>
      </div>

      <div class="rise card pad" style="margin-top:14px;cursor:pointer;" onclick="App.go('stats')">
        <div class="flex items-center justify-between" style="margin-bottom:10px;">
          <div class="section-title" style="margin-bottom:0;">本月支出结构</div>
          <span class="txt-faint" style="font-size:11px;">查看报表 ${icon('chevron-right', 12)}</span>
        </div>
        ${stats.breakdown.length ? hbarList(stats.breakdown.slice(0, 3), stats.expense) : emptyTpl('暂无支出数据')}
      </div>

      <div class="rise" style="margin-top:18px;">
        <div class="section-title">最近账单 <span class="txt-faint" style="font-weight:400;">· ${d.month}</span></div>
        <div class="card pad">
          ${recentHTML}
          <div class="flex" style="justify-content:center;padding-top:6px;">
            <button class="btn btn-ghost btn-sm" onclick="App.go('transactions')">查看全部流水 ${icon('chevron-right', 14)}</button>
          </div>
        </div>
      </div>
    `);
  }

  function txRow(t) {
    const cat = DB.categories.find((c) => c.id === t.categoryId) || {};
    const isExp = t.type === 'expense';
    return `
      <div class="tx-row">
        <div class="cat-ico" style="background:${cat.color}1A;color:${cat.color};">${icon(cat.icon || 'wallet', 20)}</div>
        <div class="tx-meta">
          <div class="tx-name">${cat.name || '其他'}</div>
          <div class="tx-note">${t.note || ''}</div>
        </div>
        <div class="tx-amt ${isExp ? 'txt-expense' : 'txt-income'}">${isExp ? '-' : '+'}${fmtMoney0(t.amount)}</div>
      </div>`;
  }

  function emptyTpl(text) {
    return `<div class="empty"><div class="e-ico">${icon('wallet', 24)}</div><p>${text}</p></div>`;
  }

  /* ============ 账单流水 ============ */
  async function renderTransactions() {
    const c = $('#txContent');
    setHTML(c, '<div class="rise">加载中…</div>');
    const res = await api.getTransactions(state.tx);
    const d = res.data;
    const catChips = DB.categories.filter((x) => x.type === 'expense').map((c2) =>
      `<button class="chip outline ${state.tx.categoryId === c2.id ? 'active' : ''}" data-cat="${c2.id}">${c2.name}</button>`
    ).join('');
    const dd = dailyExpense(state.tx.month); // 每日支出聚合，用于迷你柱图 + 分组进度条

    // 按日期分组
    const groups = {};
    d.list.forEach((t) => { (groups[t.date] = groups[t.date] || []).push(t); });
    const dates = Object.keys(groups).sort((a, b) => b.localeCompare(a));
    let listHTML = '';
    if (dates.length === 0) {
      listHTML = emptyTpl('没有找到符合条件的账单');
    } else {
      dates.forEach((date) => {
        const dayExp = groups[date].filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
        const dayInc = groups[date].filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
        const sub = `支 ${fmtMoney0(dayExp)}${dayInc ? ' · 收 ' + fmtMoney0(dayInc) : ''}`;
        const barW = dd.maxExp ? Math.round((dayExp / dd.maxExp) * 100) : 0;
        listHTML += `<div class="group-date"><span class="gd-label">${date}</span><span class="gd-bar"><i style="width:${barW}%"></i></span><span class="gd-sub txt-faint">${sub}</span></div>`;
        listHTML += groups[date].map(txRow).join('');
      });
    }

    const [y, m] = state.tx.month.split('-');
    setHTML(c, `
      <div class="rise">
        <div class="imp-banner tx" onclick="App.openImport('transactions')">
          <span class="ib-ico">${icon('download', 16)}</span>
          <div class="ib-txt"><div>导入微信 / 支付宝账单</div><div class="ib-sub">自动解析 · 智能分类</div></div>
          ${icon('chevron-right', 14)}
        </div>
        <div class="card pad" style="margin-top:10px;margin-bottom:12px;">
          <div class="flex justify-between" style="margin-bottom:8px;">
            <span class="section-title" style="margin-bottom:0;">每日支出</span>
            <span class="mono" style="font-size:12px;font-weight:700;">${fmtMoney0(dd.totalExp)} <span class="txt-faint" style="font-weight:400;">日均 ${fmtMoney0(dd.avg)}</span></span>
          </div>
          ${miniBarChart(dd.days, dd.maxExp)}
        </div>
        <div class="search-bar">
          ${icon('search', 16)}
          <input id="txSearch" placeholder="搜索账单备注" value="${state.tx.q}" />
        </div>
        <div class="month-switch">
          <button class="icon-btn" onclick="App.switchMonth(-1)">${icon('chevron-left', 18)}</button>
          <div class="ms-label">${y}年${m}月</div>
          <button class="icon-btn" onclick="App.switchMonth(1)">${icon('chevron-right', 18)}</button>
        </div>
        <div class="filter-row">
          <button class="chip ${state.tx.type === 'all' ? 'active' : ''}" data-type="all">全部</button>
          <button class="chip ${state.tx.type === 'expense' ? 'active' : ''}" data-type="expense">支出</button>
          <button class="chip ${state.tx.type === 'income' ? 'active' : ''}" data-type="income">收入</button>
        </div>
        <div class="filter-row" style="margin-bottom:6px;">
          <button class="chip outline ${!state.tx.categoryId ? 'active' : ''}" data-cat="">全部分类</button>
          ${catChips}
        </div>
      </div>
      <div class="rise card pad" style="margin-top:6px;">${listHTML}</div>
    `);
    // 事件
    $('#txSearch').oninput = (e) => { state.tx.q = e.target.value; clearTimeout(window._t); window._t = setTimeout(renderTransactions, 250); };
    $$('#txContent [data-type]').forEach((b) => b.onclick = () => { state.tx.type = b.dataset.type; renderTransactions(); });
    $$('#txContent [data-cat]').forEach((b) => b.onclick = () => { state.tx.categoryId = b.dataset.cat; renderTransactions(); });
  }

  function switchMonth(delta) {
    const [y, m] = state.tx.month.split('-').map(Number);
    let ny = y, nm = m + delta;
    if (nm < 1) { nm = 12; ny--; } if (nm > 12) { nm = 1; ny++; }
    state.tx.month = ny + '-' + String(nm).padStart(2, '0');
    renderTransactions();
  }

  /* ============ 账单日历（热力视图） ============ */
  function openCalendar(prev) {
    if (!state.loggedIn) { go('login'); return; }
    state.cal = { month: CUR_MONTH, selectedDay: null, prevScreen: prev || state.current || 'transactions' };
    go('calendar');
  }
  function backFromCalendar() { go(state.cal.prevScreen || 'transactions'); }
  function switchCalMonth(delta) {
    const [y, m] = state.cal.month.split('-').map(Number);
    let ny = y, nm = m + delta;
    if (nm < 1) { nm = 12; ny--; }
    if (nm > 12) { nm = 1; ny++; }
    state.cal.month = ny + '-' + String(nm).padStart(2, '0');
    state.cal.selectedDay = null;
    renderCalendar();
  }
  function selectCalDay(day) {
    state.cal.selectedDay = state.cal.selectedDay === day ? null : day;
    renderCalendar();
  }
  function renderCalendar() {
    const c = $('#calContent');
    if (!c) return;
    const mon = state.cal.month;
    const [y, m] = mon.split('-').map(Number);
    const dd = dailyExpense(mon);
    const firstWd = new Date(y, m - 1, 1).getDay(); // 0=周日
    const weekday = ['日', '一', '二', '三', '四', '五', '六'].map((w) => `<div class="cal-wd">${w}</div>`).join('');
    let cells = '';
    for (let i = 0; i < firstWd; i++) cells += `<div class="cal-cell blank"></div>`;
    dd.days.forEach((d) => {
      const sel = state.cal.selectedDay === d.day;
      const lvl = dd.maxExp ? Math.min(4, Math.ceil((d.expense / dd.maxExp) * 4)) : 0;
      cells += `<div class="cal-cell ${sel ? 'sel' : ''} ${d.isToday ? 'today' : ''}" data-day="${d.day}">
        <div class="cal-day">${d.day}</div>
        <div class="cal-amt ${d.expense > 0 ? '' : 'faint'}">${d.expense > 0 ? fmtMoney0(d.expense).replace('¥', '') : '·'}</div>
        <span class="cal-heat l${lvl}"></span>
      </div>`;
    });
    const sel = state.cal.selectedDay;
    let dayHTML;
    if (sel) {
      const date = mon + '-' + String(sel).padStart(2, '0');
      const list = DB.transactions.filter((t) => t.date === date).sort((a, b) => (b.type === 'expense' ? 1 : 0) - (a.type === 'expense' ? 1 : 0));
      dayHTML = list.length ? list.map(txRow).join('') : emptyTpl('当天没有账单');
    } else {
      dayHTML = `<div class="empty"><div class="e-ico">${icon('calendar', 24)}</div><p>点击日期查看当天账单</p></div>`;
    }
    const selExp = sel ? (dd.days[sel - 1] ? dd.days[sel - 1].expense : 0) : 0;
    const activeDays = dd.days.filter((d) => d.expense > 0).length;
    setHTML(c, `
      <div class="rise card pad" style="margin-bottom:14px;">
        <div class="cal-switch">
          <button class="icon-btn" onclick="App.switchCalMonth(-1)" title="上个月">${icon('chevron-left', 18)}</button>
          <div class="cal-mon">${y}年${m}月</div>
          <button class="icon-btn" onclick="App.switchCalMonth(1)" title="下个月">${icon('chevron-right', 18)}</button>
        </div>
        <div class="cal-summary">
          <div><div class="mono" style="font-size:18px;font-weight:800;color:var(--expense);">${fmtMoney0(dd.totalExp)}</div><div class="txt-sub" style="font-size:10px;">本月支出</div></div>
          <div><div class="mono" style="font-size:18px;font-weight:800;">${fmtMoney0(dd.avg)}</div><div class="txt-sub" style="font-size:10px;">日均</div></div>
          <div><div class="mono" style="font-size:18px;font-weight:800;color:var(--primary);">${activeDays}</div><div class="txt-sub" style="font-size:10px;">有支出天数</div></div>
        </div>
        ${miniBarChart(dd.days, dd.maxExp, { height: 56 })}
        <div class="cal-heat-legend"><span class="f">少</span><i class="l0"></i><i class="l1"></i><i class="l2"></i><i class="l3"></i><i class="l4"></i><span class="f">多</span></div>
      </div>
      <div class="rise card pad" style="margin-bottom:14px;">
        <div class="cal-grid wd">${weekday}</div>
        <div class="cal-grid">${cells}</div>
      </div>
      <div class="rise">
        <div class="section-title">${sel ? m + '月' + sel + '日 · 支出 ' + fmtMoney0(selExp) : '当日账单'}</div>
        <div class="card pad">${dayHTML}</div>
      </div>
    `);
    $$('#calContent .cal-cell[data-day]').forEach((el) => {
      el.onclick = () => selectCalDay(Number(el.dataset.day));
    });
  }

  /* ============ 统计报表 ============ */
  async function renderStats() {
    const c = $('#statsContent');
    setHTML(c, '<div class="rise">加载中…</div>');
    const res = await api.getStats({ month: CUR_MONTH });
    const d = res.data;
    const total = d.breakdown.reduce((s, x) => s + x.amount, 0) || 1;
    setHTML(c, `
      <div class="rise card pad" style="text-align:center;margin-bottom:16px;">
        <div class="txt-sub" style="font-size:12px;">${d.month} 总支出</div>
        <div class="mono" style="font-size:34px;font-weight:800;letter-spacing:-.02em;color:var(--expense);">${fmtMoney0(d.expense)}</div>
        <div class="flex" style="justify-content:center;gap:24px;margin-top:8px;">
          <div><span class="txt-sub" style="font-size:11px;">收入</span> <span class="mono txt-income" style="font-weight:700;">${fmtMoney0(d.income)}</span></div>
          <div><span class="txt-sub" style="font-size:11px;">结余</span> <span class="mono" style="font-weight:700;">${fmtMoney0(d.income - d.expense)}</span></div>
        </div>
        <div class="insight-grid">
          <div><div class="iv mono">${d.insights.count}</div><div class="il">记账笔数</div></div>
          <div><div class="iv mono">${d.insights.days}<span class="txt-faint">/${d.insights.dim}</span></div><div class="il">支出天数</div></div>
          <div><div class="iv mono">${fmtMoney0(d.insights.avgDaily)}</div><div class="il">日均支出</div></div>
          <div><div class="iv mono txt-expense">${fmtMoney0(d.insights.maxSingle)}</div><div class="il">最大单笔</div></div>
        </div>
      </div>

      <div class="rise card pad" style="margin-bottom:16px;">
        <div class="section-title">近 6 个月收支趋势</div>
        ${barChart(d.trend)}
      </div>

      <div class="rise card pad">
        <div class="section-title">支出分类占比</div>
        <div style="display:flex;justify-content:center;margin:2px 0 4px;">${donutChart(d.breakdown, total)}</div>
        ${hbarList(d.breakdown, total)}
      </div>
    `);
  }
  function catIcon(id) { const c = DB.categories.find((x) => x.id === id); return c ? c.icon : 'wallet'; }

  // 柱状图：收支对比（增强：网格线 + 数值标签）
  function barChart(trend) {
    const w = 320, h = 168, pad = 30;
    const max = Math.max(...trend.flatMap((t) => [t.income, t.expense])) || 1;
    const bw = 11, gap = 4;
    const groupW = (w - pad * 2) / trend.length;
    const plotH = h - pad * 2;
    let grid = '';
    for (let i = 0; i <= 3; i++) {
      const gy = pad + (i / 3) * plotH;
      grid += `<line x1="${pad}" y1="${gy}" x2="${w - pad}" y2="${gy}" stroke="#F1F1F1" stroke-dasharray="3 3"/>`;
    }
    const k = (n) => fmtMoney0(n).replace('¥', '');
    let bars = '';
    trend.forEach((t, i) => {
      const gx = pad + i * groupW + groupW / 2;
      const hi = (t.income / max) * plotH;
      const he = (t.expense / max) * plotH;
      bars += `<rect x="${gx - bw - gap / 2}" y="${h - pad - hi}" width="${bw}" height="${hi}" rx="3" fill="#0F9D7A"/>`;
      bars += `<rect x="${gx + gap / 2}" y="${h - pad - he}" width="${bw}" height="${he}" rx="3" fill="#E0584A"/>`;
      if (hi > 14) bars += `<text x="${gx - bw / 2 - gap / 2}" y="${h - pad - hi - 4}" text-anchor="middle" font-size="8" fill="#0F9D7A" font-weight="600">${k(t.income)}</text>`;
      if (he > 14) bars += `<text x="${gx + bw / 2 + gap / 2}" y="${h - pad - he - 4}" text-anchor="middle" font-size="8" fill="#E0584A" font-weight="600">${k(t.expense)}</text>`;
      bars += `<text x="${gx}" y="${h - 8}" text-anchor="middle" font-size="9" fill="#8A8F8D">${t.label}</text>`;
    });
    return `<svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}">${grid}${bars}</svg>
    <div class="legend" style="justify-content:center;margin-top:6px;">
      <span><i style="background:#0F9D7A;"></i>收入</span>
      <span><i style="background:#E0584A;"></i>支出</span>
    </div>`;
  }

  // 环形图
  function donutChart(segs, total) {
    const size = 130, r = 52, cx = 65, cy = 65, sw = 18;
    const C = 2 * Math.PI * r;
    let acc = 0;
    let circles = segs.map((s) => {
      const len = (s.amount / total) * C;
      const el = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${s.color}" stroke-width="${sw}"
        stroke-dasharray="${len} ${C}" stroke-dashoffset="${-acc}" transform="rotate(-90 ${cx} ${cy})"/>`;
      acc += len;
      return el;
    }).join('');
    return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#ECECEC" stroke-width="${sw}"/>
      ${circles}
    </svg>`;
  }

  // 聚合某月每日收支（用于迷你柱图 / 日历热力图）
  function dailyExpense(month) {
    const [y, m] = month.split('-').map(Number);
    const dim = new Date(y, m, 0).getDate();
    const days = [];
    let maxExp = 0, totalExp = 0;
    for (let d = 1; d <= dim; d++) {
      const date = month + '-' + String(d).padStart(2, '0');
      const dayTxs = DB.transactions.filter((t) => t.date === date);
      const expense = dayTxs.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
      const income = dayTxs.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
      days.push({ day: d, date, expense, income, count: dayTxs.length, isToday: date === TODAY });
      if (expense > maxExp) maxExp = expense;
      totalExp += expense;
    }
    return { days, maxExp, totalExp, avg: dim ? Math.round(totalExp / dim) : 0 };
  }

  // 迷你每日支出柱图（流水页 / 日历页复用）
  function miniBarChart(days, maxExp, opts) {
    opts = opts || {};
    const h = opts.height || 66, pad = 4, w = 300;
    const n = days.length;
    const max = maxExp || 1;
    const bw = (w - pad * 2) / n;
    let bars = '';
    days.forEach((d, i) => {
      const bh = d.expense > 0 ? Math.max(3, (d.expense / max) * (h - pad * 2)) : 1;
      const x = pad + i * bw + bw * 0.18;
      const y = h - pad - bh;
      const wdt = bw * 0.64;
      const fill = d.expense > 0 ? (d.isToday ? '#0F9D7A' : '#9BD9C2') : '#F1F1F1';
      bars += `<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${wdt.toFixed(2)}" height="${bh.toFixed(2)}" rx="1.5" fill="${fill}"/>`;
    });
    return `<svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}">${bars}</svg>`;
  }

  // 分类占比横向条形图（带分类图标）
  function hbarList(breakdown, total) {
    const max = breakdown.reduce((m, b) => Math.max(m, b.amount), 0) || 1;
    return breakdown.map((b) => {
      const pct = total ? Math.round((b.amount / total) * 100) : 0;
      const w = Math.round((b.amount / max) * 100);
      return `<div class="hbar">
        <div class="hbar-top">
          <span class="hbar-name"><span class="hbar-ico" style="background:${b.color}1A;color:${b.color};">${icon(catIcon(b.categoryId), 14)}</span>${b.name}</span>
          <span class="mono hbar-val">${fmtMoney0(b.amount)} · ${pct}%</span>
        </div>
        <div class="hbar-track"><i style="width:${w}%;background:${b.color};"></i></div>
      </div>`;
    }).join('');
  }

  /* ============ 预算管理 ============ */
  async function renderBudget() {
    const c = $('#budgetContent');
    setHTML(c, '<div class="rise">加载中…</div>');
    const res = await api.getBudget();
    const d = res.data;
    const pct = Math.round((d.spent / d.total) * 100);
    const over = pct >= 100;
    const itemsHTML = d.items.map((it) => {
      const p = Math.min(100, Math.round((it.spent / it.limit) * 100));
      const o = it.spent > it.limit;
      return `
        <div class="tx-row">
          <div class="cat-ico" style="background:${it.color}1A;color:${it.color};">${icon(it.icon, 20)}</div>
          <div class="tx-meta">
            <div class="flex justify-between">
              <span class="tx-name">${it.name}</span>
              <span class="mono" style="font-size:12px;font-weight:600;">${fmtMoney0(it.spent)} / ${fmtMoney0(it.limit)}</span>
            </div>
            <div class="progress" style="margin-top:7px;"><i style="width:${p}%;${o ? 'background:var(--expense);' : ''}"></i></div>
          </div>
        </div>`;
    }).join('');

    setHTML(c, `
      <div class="rise card pad" style="text-align:center;">
        <div class="txt-sub" style="font-size:12px;">12月总预算</div>
        <div class="ring-wrap" style="margin:14px auto;">
          ${ring(pct, over ? '#E0584A' : '#0F9D7A')}
          <div class="ring-center">
            <div>
              <div class="mono ${over ? 'txt-expense' : 'txt-income'}" style="font-size:30px;font-weight:800;">${pct}%</div>
              <div class="txt-sub" style="font-size:11px;">已用 ${fmtMoney0(d.spent)}</div>
            </div>
          </div>
        </div>
        <div class="flex justify-between" style="padding:0 6px;">
          <div><span class="txt-sub" style="font-size:11px;">预算</span><div class="mono" style="font-weight:700;">${fmtMoney0(d.total)}</div></div>
          <div><span class="txt-sub" style="font-size:11px;">剩余</span><div class="mono ${over ? 'txt-expense' : 'txt-income'}" style="font-weight:700;">${fmtMoney0(d.total - d.spent)}</div></div>
        </div>
        ${over ? `<div class="tag tag-danger" style="margin-top:12px;display:inline-block;">已超出预算 ${fmtMoney0(d.spent - d.total)}</div>` : ''}
      </div>
      <div class="rise card pad" style="margin-top:16px;">
        <div class="section-title">分类预算</div>
        ${itemsHTML}
      </div>
    `);
  }
  function ring(pct, color) {
    const size = 150, r = 64, cx = 75, cy = 75, sw = 12, C = 2 * Math.PI * r;
    const len = (pct / 100) * C;
    return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#ECECEC" stroke-width="${sw}"/>
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${color}" stroke-width="${sw}"
        stroke-linecap="round" stroke-dasharray="${len} ${C}" transform="rotate(-90 ${cx} ${cy})"/>
    </svg>`;
  }

  /* ============ 我的 ============ */
  function renderProfile() {
    const c = $('#profileContent');
    setHTML(c, `
      <div class="rise profile-head">
        <div class="avatar">${DB.user.initial}</div>
        <div style="flex:1;">
          <div style="font-size:17px;font-weight:700;">${DB.user.name}</div>
          <div class="txt-sub" style="font-size:12px;margin-top:2px;">${DB.user.phone} · ${DB.user.member}</div>
        </div>
        <button class="icon-btn" onclick="App.toast('编辑资料')">${icon('edit-2', 18)}</button>
      </div>

      <div class="rise card pad" style="margin-bottom:16px;">
        <div class="flex justify-between" style="text-align:center;">
          <div style="flex:1;"><div class="mono" style="font-size:20px;font-weight:700;">128</div><div class="txt-sub" style="font-size:11px;">记账天数</div></div>
          <div style="flex:1;border-left:1px solid var(--border);"><div class="mono" style="font-size:20px;font-weight:700;">4.5万</div><div class="txt-sub" style="font-size:11px;">累计记录</div></div>
          <div style="flex:1;border-left:1px solid var(--border);"><div class="mono" style="font-size:20px;font-weight:700;">¥2.1万</div><div class="txt-sub" style="font-size:11px;">累计结余</div></div>
        </div>
      </div>

      <div class="rise list-group" style="margin-bottom:14px;">
        ${listRow('download', '导入账单', '微信 / 支付宝', "App.openImport('profile')")}
        ${listRow('wallet', '我的账户', '3 张银行卡')}
        ${listRow('target', '预算管理', '', "App.go('budget')")}
        ${listRow('upload', '导出账单', 'Excel / CSV')}
      </div>

      <div class="rise list-group" style="margin-bottom:14px;">
        ${listRow('bell', '消息通知', '已开启')}
        ${listRow('shield', '隐私与安全', '')}
        ${listRow('help-circle', '帮助与反馈', '')}
      </div>

      <div class="rise list-group" style="margin-bottom:14px;">
        ${listRow('layout-dashboard', '管理后台', '运营数据', "window.location.href='admin/index.html'")}
        ${listRow('info', '关于 Penny', 'v1.0.0')}
      </div>

      <div class="rise">
        <button class="btn btn-outline btn-block" onclick="App.logout()">${icon('log-out', 18)} 退出登录</button>
      </div>
    `);
  }
  function listRow(ic, label, val, onclick) {
    return `<div class="list-row" ${onclick ? `onclick="${onclick}"` : ''}>
      <div class="lr-icon">${icon(ic, 16)}</div>
      <div class="lr-label">${label}</div>
      ${val ? `<div class="lr-val">${val}</div>` : ''}
      ${icon('chevron-right', 16).replace('<svg', '<svg style="color:var(--text-faint);"')}
    </div>`;
  }

  function logout() {
    localStorage.removeItem('penny_token');
    state.loggedIn = false;
    toast('已退出登录');
    go('login');
  }

  /* ============ 导入账单（微信 / 支付宝） ============ */
  const IMP_STEPS = ['选择来源', '上传文件', '确认导入', '完成'];

  function openImport(prev) {
    if (!state.loggedIn) { go('login'); return; }
    state.imp = { step: 1, source: null, file: null, parsed: [], prevScreen: prev || state.current || 'home' };
    go('import');
  }
  function backFromImport() {
    go(state.imp.prevScreen || 'home');
  }
  function chooseFile(source) {
    state.imp.source = source;
    state.imp.file = source === 'wechat' ? '微信账单_202612.csv' : '支付宝账单_202612.csv';
    state.imp.step = 2;
    renderImport();
    // 真实场景：此处弹出文件选择 → 上传 → 后端解析
    setTimeout(async () => {
      const res = await api.parseBill(source, state.imp.file);
      state.imp.parsed = res.data.list;
      state.imp.step = 3;
      renderImport();
    }, 1400);
  }
  function renderImport() {
    const c = $('#importContent');
    if (!c) return;
    const st = state.imp;
    if (st.step === 1) return paintImportSource(c);
    if (st.step === 2) return paintImportParsing(c);
    if (st.step === 3) return paintImportPreview(c);
    if (st.step === 4) return paintImportDone(c);
  }
  function stepBar(activeIdx) {
    return `<div class="step-bar">${IMP_STEPS.map((lbl, i) => {
      const done = i < activeIdx, on = i === activeIdx;
      return `<span class="sd"><span class="dot ${done ? 'done' : ''} ${on ? 'on' : ''}">${done ? icon('check', 12) : (i + 1)}</span><span class="lbl ${on ? 'on' : ''}">${lbl}</span></span>${i < IMP_STEPS.length - 1 ? `<span class="line ${done ? 'done' : ''}"></span>` : ''}`;
    }).join('')}</div>`;
  }
  function paintImportSource(c) {
    setHTML(c, `
      ${stepBar(0)}
      <div class="rise" style="margin-top:18px;">
        <div class="section-title">选择账单来源</div>
        <div class="src-card" onclick="App.chooseFile('wechat')">
          <div class="si" style="background:#07C1601A;color:#07C160;">${icon('message-circle', 22)}</div>
          <div style="flex:1;"><div class="sn">微信账单</div><div class="src-sub">微信 → 服务 → 钱包 → 账单 → 导出</div></div>
          <span class="arr">${icon('chevron-right', 16)}</span>
        </div>
        <div class="src-card" onclick="App.chooseFile('alipay')">
          <div class="si" style="background:#1677FF1A;color:#1677FF;">${icon('wallet', 22)}</div>
          <div style="flex:1;"><div class="sn">支付宝账单</div><div class="src-sub">支付宝 → 我的 → 账单 → 开具交易流水证明</div></div>
          <span class="arr">${icon('chevron-right', 16)}</span>
        </div>
        <div class="card pad" style="margin-top:18px;background:var(--bg);border:none;">
          <div class="flex" style="gap:8px;align-items:flex-start;">
            <span style="color:var(--primary);">${icon('info', 16)}</span>
            <div class="txt-sub" style="font-size:11px;line-height:1.65;">出于隐私保护，微信 / 支付宝不开放直接读取账单的接口。请先在对应 App 内导出账单文件（CSV / Excel），再导入 Penny，由系统自动解析并智能分类。</div>
          </div>
        </div>
      </div>
    `);
  }
  function paintImportParsing(c) {
    const f = state.imp.file;
    setHTML(c, `
      ${stepBar(1)}
      <div class="rise" style="margin-top:18px;">
        <div class="dropzone">
          <div class="spinner" style="margin:0 auto 14px;"></div>
          <div class="dz-file">${f}</div>
          <div class="dz-sub">正在解析账单并智能分类…</div>
        </div>
        <div class="card pad" style="margin-top:14px;">
          <div class="section-title" style="margin-bottom:8px;">解析进度</div>
          <div style="font-size:12px;color:var(--text-sub);line-height:2.1;">
            <div class="flex justify-between"><span>读取文件</span><span class="txt-income">✓ 完成</span></div>
            <div class="flex justify-between"><span>识别交易记录</span><span><span class="spinner" style="width:14px;height:14px;border-width:2px;"></span></span></div>
            <div class="flex justify-between"><span>智能分类匹配</span><span class="txt-faint">等待中</span></div>
          </div>
        </div>
      </div>
    `);
  }
  function impRow(it) {
    const cat = DB.categories.find((c) => c.id === it.categoryId) || {};
    const isExp = it.type === 'expense';
    return `
      <div class="tx-row">
        <div class="cat-ico" style="background:${cat.color}1A;color:${cat.color};">${icon(cat.icon || 'wallet', 20)}</div>
        <div class="tx-meta">
          <div class="tx-name">${it.merchant}</div>
          <div class="tx-note">${cat.name || '未分类'} · ${it.date}${it.note && it.note !== it.merchant ? ' · ' + it.note : ''}</div>
        </div>
        <div class="tx-amt ${isExp ? 'txt-expense' : 'txt-income'}">${isExp ? '-' : '+'}${fmtMoney0(it.amount)}</div>
      </div>`;
  }
  function paintImportPreview(c) {
    const list = state.imp.parsed;
    const income = list.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expense = list.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    setHTML(c, `
      ${stepBar(2)}
      <div class="rise" style="margin-top:18px;">
        <div class="prev-summary">
          <div><div class="v">${list.length}</div><div class="l">笔记录</div></div>
          <div><div class="v txt-expense">${fmtMoney0(expense)}</div><div class="l">支出</div></div>
          <div><div class="v txt-income">${fmtMoney0(income)}</div><div class="l">收入</div></div>
        </div>
        <div class="section-title">预览 · 已自动匹配分类（入账后可修改）</div>
        <div class="card pad">
          ${list.map(impRow).join('')}
        </div>
        <button class="btn btn-primary btn-block" style="margin-top:16px;" id="confirmImpBtn">确认导入 ${list.length} 笔</button>
        <button class="btn btn-outline btn-block" style="margin-top:10px;" onclick="App.backFromImport()">取消</button>
      </div>
    `);
    $('#confirmImpBtn').onclick = doImport;
  }
  async function doImport() {
    const btn = $('#confirmImpBtn');
    btn.disabled = true;
    btn.textContent = '导入中…';
    const res = await api.confirmImport(state.imp.parsed);
    if (res.code === 0) {
      state.imp.step = 4;
      renderImport();
      toast('账单导入成功');
    } else {
      btn.disabled = false;
      btn.textContent = '确认导入 ' + state.imp.parsed.length + ' 笔';
      toast(res.msg || '导入失败', 'error');
    }
  }
  function paintImportDone(c) {
    const n = state.imp.parsed.length;
    setHTML(c, `
      ${stepBar(3)}
      <div class="imp-success">
        <div class="big-check">${icon('check', 36)}</div>
        <div style="font-size:19px;font-weight:700;">导入成功</div>
        <div class="txt-sub" style="font-size:13px;margin-top:6px;">已入账 ${n} 笔账单，报表与预算已同步更新</div>
        <button class="btn btn-primary btn-block" style="margin-top:24px;" onclick="App.go('transactions')">查看账单流水</button>
        <button class="btn btn-outline btn-block" style="margin-top:10px;" onclick="App.go('home')">返回首页</button>
      </div>
    `);
  }

  /* ============ 记一笔 抽屉 ============ */
  function openAdd() {
    if (!state.loggedIn) { go('login'); return; }
    state.add = { amount: '0', type: 'expense', categoryId: DB.categories.find((c) => c.type === 'expense')?.id || 'c1', date: TODAY, note: '' };
    paintAdd();
    $('#addMask').classList.add('open');
    $('#addSheet').classList.add('open');
  }
  function closeAdd() {
    $('#addMask').classList.remove('open');
    $('#addSheet').classList.remove('open');
  }
  function paintAdd() {
    const a = state.add;
    const cats = DB.categories.filter((c) => c.type === a.type && c.enabled);
    const isExp = a.type === 'expense';
    setHTML($('#addBody'), `
      <div class="seg ${isExp ? 'expense' : 'income'}" style="margin-bottom:14px;">
        <button class="${!isExp ? '' : 'active exp'}" data-atype="expense">支出</button>
        <button class="${isExp ? '' : 'active inc'}" data-atype="income">收入</button>
      </div>
      <div class="amount-display"><span class="cur">¥</span><span id="addAmt" class="${isExp ? 'txt-expense' : 'txt-income'}">${a.amount}</span></div>
      <div class="section-title">选择分类</div>
      <div class="cat-grid">
        ${cats.map((c) => `
          <div class="cg ${a.categoryId === c.id ? 'sel' : ''}" data-acat="${c.id}">
            <div class="ci" style="background:${c.color}1A;color:${c.color};">${icon(c.icon, 22)}</div>
            <span>${c.name}</span>
          </div>`).join('')}
      </div>
      <div class="flex gap-3" style="margin-top:16px;">
        <div class="field" style="flex:1;">
          <label>日期</label>
          <input class="input" type="date" id="addDate" value="${a.date}" />
        </div>
        <div class="field" style="flex:1.4;">
          <label>备注</label>
          <input class="input" id="addNote" placeholder="添加备注（可选）" value="${a.note}" />
        </div>
      </div>
      <div class="keypad" id="keypad"></div>
      <button class="btn btn-primary btn-block" id="saveTx" style="margin-top:8px;">保存</button>
    `);
    // 键盘
    const keys = ['1','2','3','4','5','6','7','8','9','.','0','del'];
    $('#keypad').innerHTML = keys.map((k) => {
      if (k === 'del') return `<button class="kp-key fn" data-k="del">${icon('backspace', 22)}</button>`;
      return `<button class="kp-key" data-k="${k}">${k}</button>`;
    }).join('') + `<button class="kp-key go" data-k="save" style="grid-column:span 1;">${icon('check', 22)}</button>`;
    mountIcons($('#keypad'));
    // 事件
    $$('#addBody [data-atype]').forEach((b) => b.onclick = () => {
      state.add.type = b.dataset.atype;
      state.add.categoryId = DB.categories.find((c) => c.type === state.add.type && c.enabled)?.id;
      paintAdd();
    });
    $$('#addBody [data-acat]').forEach((b) => b.onclick = () => { state.add.categoryId = b.dataset.acat; paintAdd(); });
    $$('#keypad .kp-key').forEach((b) => b.onclick = () => pressKey(b.dataset.k));
    $('#addDate').onchange = (e) => { state.add.date = e.target.value; };
    $('#addNote').oninput = (e) => { state.add.note = e.target.value; };
    $('#saveTx').onclick = saveTx;
  }
  function pressKey(k) {
    let v = state.add.amount;
    if (k === 'del') { v = v.length > 1 ? v.slice(0, -1) : '0'; }
    else if (k === '.') { if (!v.includes('.')) v += '.'; }
    else if (k === 'save') { saveTx(); return; }
    else { if (v === '0') v = k; else v += k; }
    // 限制两位小数
    if (v.includes('.') && v.split('.')[1].length > 2) return;
    if (v.length > 9) return;
    state.add.amount = v;
    $('#addAmt').textContent = v;
  }
  async function saveTx() {
    const a = state.add;
    const amt = parseFloat(a.amount);
    if (!amt || amt <= 0) { toast('请输入金额', 'error'); return; }
    if (!a.categoryId) { toast('请选择分类', 'error'); return; }
    $('#saveTx').disabled = true;
    const res = await api.addTransaction({ type: a.type, categoryId: a.categoryId, amount: amt, date: a.date, note: a.note });
    $('#saveTx').disabled = false;
    if (res.code === 0) {
      toast('记账成功');
      closeAdd();
      if (state.current === 'home') renderHome();
      if (state.current === 'transactions') renderTransactions();
      if (state.current === 'stats') renderStats();
    }
  }

  /* ============ Dock 快速跳转 ============ */
  function buildDock() {
    const screens = [
      ['splash', '启动'], ['onboarding', '引导'], ['login', '登录'],
      ['home', '首页'], ['add', '记一笔'], ['transactions', '流水'],
      ['stats', '报表'], ['budget', '预算'], ['profile', '我的'],
      ['import', '导入'], ['calendar', '日历']
    ];
    $('#screenDock').innerHTML = screens.map(([k, l]) =>
      `<button class="dk" data-to="${k}">${l}</button>`
    ).join('');
    $$('#screenDock .dk').forEach((b) => b.onclick = () => {
      if (b.dataset.to === 'add') { openAdd(); return; }
      if (b.dataset.to === 'import') { openImport('home'); return; }
      if (b.dataset.to === 'calendar') { openCalendar('home'); return; }
      go(b.dataset.to);
    });
  }

  /* ============ Tab 点击 ============ */
  function bindTabs() {
    $$('#tabbar .tab-btn').forEach((b) => b.onclick = () => go(b.dataset.tab));
  }

  /* ============ 初始化 ============ */
  function init() {
    mountIcons();
    buildDock();
    bindTabs();
    initAuth();
    // 恢复会话
    if (state.loggedIn) { go('home'); }
    else { go('splash'); startSplash(); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  // 暴露给 HTML onclick
  window.App = { go, openAdd, closeAdd, toast, switchMonth, logout, openImport, backFromImport, chooseFile, openCalendar, backFromCalendar, switchCalMonth };
})();
