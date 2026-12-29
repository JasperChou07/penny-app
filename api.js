/* Penny API 桩层 — 模拟真实后端：async + 延迟 + 真实返回形状
   每个函数标记了未来接入真实后端的位置（// TODO: replace with fetch ...）
   不连接真实服务、不写库；登录用前端 mock 校验 */
(function (global) {
  const delay = (ms) => new Promise((r) => setTimeout(r, ms));

  function catById(id) { return DB.categories.find((c) => c.id === id); }
  function inMonth(tx, month) {
    // month 形如 '2026-12' 或 '2026-11'
    return tx.date.startsWith(month);
  }
  function sum(list, filter) {
    return list.filter(filter).reduce((s, t) => s + t.amount, 0);
  }

  /* ---- 账单导入：智能分类匹配（商户/商品关键词 → 分类） ---- */
  function matchCategory(merchant, note, type) {
    const text = (merchant + ' ' + (note || '')).toLowerCase();
    if (type === 'income') {
      if (/工资|薪水|薪资|红包|转账|零花钱/.test(text)) return 'c8';
      return 'c9'; // 理财收益
    }
    const rules = [
      { cat: 'c3', kws: ['京东','淘宝','天猫','拼多多','得物','nike','耐克','阿迪','商城','购物','服饰','鞋','耳机','数码','家电','冬装'] },
      { cat: 'c2', kws: ['滴滴','打车','出租','地铁','公交','高铁','火车','机票','航空','加油','石化','石油','停车','单车','哈啰','骑行','月卡','通勤'] },
      { cat: 'c4', kws: ['电影','影城','影院','steam','游戏','演唱会','门票','ktv','娱乐','爱奇艺','腾讯视频','优酷','网飞','哔哩哔哩','网易云','音乐','会员'] },
      { cat: 'c6', kws: ['药店','医院','医疗','诊所','体检','药','感冒','健康','挂号','大药房'] },
      { cat: 'c7', kws: ['得到','课程','学习','书店','教育','培训','知识'] },
      { cat: 'c5', kws: ['盒马','房租','物业','水电','燃气','宽带','家居','宜家','超市','鲜生','叮咚','买菜','优选','日用品'] },
      { cat: 'c1', kws: ['星巴克','咖啡','瑞幸','luckin','餐饮','餐厅','饭店','美团','饿了么','外卖','麦当劳','肯德基','海底捞','奶茶','喜茶','茶百道','午餐','晚餐','早餐','萨莉亚'] }
    ];
    for (const r of rules) {
      if (r.kws.some((k) => text.includes(k.toLowerCase()))) return r.cat;
    }
    return 'c1';
  }

  // 模拟从微信/支付宝导出的账单文件解析出的原始流水
  const WECHAT_SAMPLES = [
    { merchant: '星巴克咖啡', amount: 38, type: 'expense', note: '拿铁', date: '2026-12-28' },
    { merchant: '滴滴出行', amount: 24.5, type: 'expense', note: '打车回家', date: '2026-12-28' },
    { merchant: '京东商城', amount: 199, type: 'expense', note: '生活用品', date: '2026-12-27' },
    { merchant: '万达影城', amount: 80, type: 'expense', note: '电影票 两张', date: '2026-12-27' },
    { merchant: '盒马鲜生', amount: 156.8, type: 'expense', note: '周末采购', date: '2026-12-26' },
    { merchant: '微信红包-来自老妈', amount: 500, type: 'income', note: '零花钱', date: '2026-12-26' },
    { merchant: '瑞幸咖啡', amount: 13.9, type: 'expense', note: '生椰拿铁', date: '2026-12-25' },
    { merchant: '地铁', amount: 6, type: 'expense', note: '通勤', date: '2026-12-25' },
    { merchant: '美团外卖', amount: 42, type: 'expense', note: '午餐', date: '2026-12-24' },
    { merchant: '网易云音乐', amount: 15, type: 'expense', note: '会员月卡', date: '2026-12-24' }
  ];
  const ALIPAY_SAMPLES = [
    { merchant: '淘宝', amount: 329, type: 'expense', note: '冬装外套', date: '2026-12-28' },
    { merchant: '饿了么', amount: 28.5, type: 'expense', note: '外卖', date: '2026-12-28' },
    { merchant: '哈啰单车', amount: 2.5, type: 'expense', note: '骑行', date: '2026-12-27' },
    { merchant: '天猫超市', amount: 88, type: 'expense', note: '日用品', date: '2026-12-27' },
    { merchant: '得到', amount: 199, type: 'expense', note: '年度课程', date: '2026-12-26' },
    { merchant: '余额宝收益', amount: 12.3, type: 'income', note: '利息', date: '2026-12-26' },
    { merchant: '滴滴打车', amount: 31, type: 'expense', note: '出行', date: '2026-12-25' },
    { merchant: '电影院', amount: 45, type: 'expense', note: '观影', date: '2026-12-25' },
    { merchant: '老百姓大药房', amount: 56, type: 'expense', note: '感冒药', date: '2026-12-24' }
  ];

  const api = {
    /* ---------------- App 端 ---------------- */
    // POST /api/auth/login  { phone, code }
    async login({ phone, code }) {
      await delay(500);
      // TODO: replace with fetch('/api/auth/login', {method:'POST', body: JSON.stringify({phone, code})})
      if (!/^1\d{10}$/.test(phone)) return { code: 4001, msg: '请输入正确的手机号' };
      if (code !== '1234') return { code: 4002, msg: '验证码错误（演示验证码为 1234）' };
      return { code: 0, data: { token: 'mock-jwt-' + Date.now(), user: DB.user } };
    },

    // GET /api/summary
    async getSummary(month) {
      month = month || '2026-12';
      await delay(300);
      const txs = DB.transactions.filter((t) => inMonth(t, month));
      const income = sum(txs, (t) => t.type === 'income');
      const expense = sum(txs, (t) => t.type === 'expense');
      const recent = [...txs].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);
      return { code: 0, data: { month, income, expense, balance: income - expense, recent } };
    },

    // GET /api/transactions?month=2026-12
    async getTransactions({ month, type, categoryId, q } = {}) {
      month = month || '2026-12';
      await delay(350);
      let txs = DB.transactions.filter((t) => inMonth(t, month));
      if (type && type !== 'all') txs = txs.filter((t) => t.type === type);
      if (categoryId) txs = txs.filter((t) => t.categoryId === categoryId);
      if (q) txs = txs.filter((t) => (t.note || '').includes(q));
      txs.sort((a, b) => b.date.localeCompare(a.date));
      return { code: 0, data: { list: txs, total: txs.length } };
    },

    // POST /api/transactions
    async addTransaction(payload) {
      await delay(400);
      // TODO: replace with fetch('/api/transactions', {method:'POST', body: JSON.stringify(payload)})
      const tx = { id: 't' + (Date.now()), date: payload.date || '2026-12-29', ...payload };
      DB.transactions.unshift(tx);
      return { code: 0, data: tx };
    },

    // GET /api/stats?month=2026-12
    async getStats({ month } = {}) {
      month = month || '2026-12';
      await delay(400);
      const txs = DB.transactions.filter((t) => inMonth(t, month));
      const income = sum(txs, (t) => t.type === 'income');
      const expense = sum(txs, (t) => t.type === 'expense');
      // 月度洞察指标
      const expTxs = txs.filter((t) => t.type === 'expense');
      const [yy, mm] = month.split('-').map(Number);
      const dim = new Date(yy, mm, 0).getDate();
      const days = new Set(expTxs.map((t) => t.date)).size;
      const insights = {
        count: expTxs.length,
        days,
        dim,
        maxSingle: expTxs.reduce((m, t) => Math.max(m, t.amount), 0),
        avgDaily: days ? Math.round(expense / days) : 0
      };
      // 按分类汇总支出
      const byCat = {};
      txs.filter((t) => t.type === 'expense').forEach((t) => {
        byCat[t.categoryId] = (byCat[t.categoryId] || 0) + t.amount;
      });
      const breakdown = Object.keys(byCat).map((id) => ({
        categoryId: id,
        name: catById(id)?.name || '其他',
        color: catById(id)?.color || '#999',
        amount: byCat[id]
      })).sort((a, b) => b.amount - a.amount);
      // 近 6 个月趋势
      const months = ['2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12'];
      const labels = ['07月', '08月', '09月', '10月', '11月', '12月'];
      const trend = months.map((m, i) => {
        const mtx = DB.transactions.filter((t) => inMonth(t, m));
        return {
          label: labels[i],
          income: sum(mtx, (t) => t.type === 'income'),
          expense: sum(mtx, (t) => t.type === 'expense')
        };
      });
      return { code: 0, data: { month, income, expense, breakdown, trend, insights } };
    },

    // GET /api/budget
    async getBudget() {
      await delay(350);
      const month = '2026-12';
      const txs = DB.transactions.filter((t) => inMonth(t, month) && t.type === 'expense');
      const byCat = {};
      txs.forEach((t) => { byCat[t.categoryId] = (byCat[t.categoryId] || 0) + t.amount; });
      const items = DB.budget.byCategory.map((b) => {
        const spent = byCat[b.categoryId] || 0;
        const cat = catById(b.categoryId);
        return { ...b, spent, name: cat?.name, icon: cat?.icon, color: cat?.color };
      });
      const spent = items.reduce((s, i) => s + i.spent, 0);
      return { code: 0, data: { total: DB.budget.total, spent, items } };
    },

    /* ---------------- 账单导入（微信 / 支付宝） ---------------- */
    // POST /api/bills/parse  { source: 'wechat'|'alipay', file } — 解析导出的账单文件
    async parseBill(source, fileName) {
      await delay(1100); // 模拟文件解析耗时，让“解析中”状态可见
      // TODO: replace with fetch('/api/bills/parse', {method:'POST', body: FormData(file)})
      //       真实实现：服务端解析微信/支付宝导出的 CSV/Excel，按列映射后返回标准化流水
      const samples = source === 'wechat' ? WECHAT_SAMPLES : ALIPAY_SAMPLES;
      const list = samples.map((s, i) => ({
        _key: 'imp_' + source + '_' + i,
        merchant: s.merchant,
        amount: s.amount,
        type: s.type,
        categoryId: matchCategory(s.merchant, s.note, s.type),
        note: s.note,
        date: s.date
      }));
      return { code: 0, data: { fileName, source, list } };
    },

    // POST /api/bills/confirm  { list } — 确认导入，合并到账单
    async confirmImport(list) {
      await delay(500);
      // TODO: replace with fetch('/api/bills/confirm', {method:'POST', body: JSON.stringify({list})})
      list.forEach((it) => {
        DB.transactions.unshift({
          id: 't' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
          date: it.date,
          type: it.type,
          categoryId: it.categoryId,
          amount: it.amount,
          note: it.merchant + (it.note && it.note !== it.merchant ? ' · ' + it.note : '')
        });
      });
      return { code: 0, data: { count: list.length } };
    },

    /* ---------------- 管理后台 ---------------- */
    // GET /api/admin/dashboard
    async adminGetDashboard() {
      await delay(400);
      return { code: 0, data: DB.adminStats };
    },

    // GET /api/admin/users
    async adminGetUsers({ status, q } = {}) {
      await delay(350);
      let list = [...DB.adminUsers];
      if (status && status !== 'all') list = list.filter((u) => u.status === status);
      if (q) list = list.filter((u) => u.name.includes(q) || u.phone.includes(q) || u.id.includes(q));
      return { code: 0, data: { list, total: list.length } };
    },

    // GET /api/admin/categories
    async adminGetCategories() {
      await delay(300);
      return { code: 0, data: { list: [...DB.categories] } };
    },

    // POST /api/admin/categories  (新增或更新)
    async adminSaveCategory(payload) {
      await delay(400);
      if (payload.id) {
        const idx = DB.categories.findIndex((c) => c.id === payload.id);
        if (idx > -1) DB.categories[idx] = { ...DB.categories[idx], ...payload };
      } else {
        DB.categories.push({ id: 'c' + (Date.now()), enabled: true, ...payload });
      }
      return { code: 0, data: payload };
    },

    // DELETE /api/admin/categories/:id
    async adminDeleteCategory(id) {
      await delay(300);
      const idx = DB.categories.findIndex((c) => c.id === id);
      if (idx > -1) DB.categories.splice(idx, 1);
      return { code: 0 };
    }
  };

  global.api = api;
})(window);
