/* Penny 集中 Mock 数据源 — 所有页面读取此对象，禁止散落硬编码
   币种：人民币 ¥；真实中文文案，无 lorem */
(function (global) {
  const DB = {
    user: {
      id: 'u1001',
      name: '林小满',
      initial: '林',
      phone: '138****2046',
      member: '高级会员',
      memberSince: '2025-09-12',
      email: 'xiaoman@penny.app'
    },

    categories: [
      { id: 'c1', type: 'expense', name: '餐饮', icon: 'coffee', color: '#E0584A', enabled: true },
      { id: 'c2', type: 'expense', name: '交通', icon: 'car', color: '#3B82F6', enabled: true },
      { id: 'c3', type: 'expense', name: '购物', icon: 'shopping-bag', color: '#8B5CF6', enabled: true },
      { id: 'c4', type: 'expense', name: '娱乐', icon: 'gamepad-2', color: '#F59E0B', enabled: true },
      { id: 'c5', type: 'expense', name: '居家', icon: 'home', color: '#0F9D7A', enabled: true },
      { id: 'c6', type: 'expense', name: '医疗', icon: 'heart-pulse', color: '#EF4444', enabled: true },
      { id: 'c7', type: 'expense', name: '学习', icon: 'zap', color: '#0EA5E9', enabled: true },
      { id: 'c8', type: 'income',  name: '工资', icon: 'wallet', color: '#0F9D7A', enabled: true },
      { id: 'c9', type: 'income',  name: '理财收益', icon: 'trending-up', color: '#0EA5E9', enabled: true },
      { id: 'c10', type: 'income', name: '兼职', icon: 'briefcase', color: '#6366F1', enabled: false }
    ],

    transactions: [
      // 2026-12
      { id: 't301', date: '2026-12-29', type: 'expense', categoryId: 'c1', amount: 38, note: '星巴克拿铁' },
      { id: 't300', date: '2026-12-29', type: 'expense', categoryId: 'c2', amount: 6, note: '地铁通勤' },
      { id: 't299', date: '2026-12-28', type: 'expense', categoryId: 'c5', amount: 256, note: '盒马鲜生 周末采购' },
      { id: 't298', date: '2026-12-28', type: 'income', categoryId: 'c9', amount: 320, note: '基金分红' },
      { id: 't297', date: '2026-12-27', type: 'expense', categoryId: 'c4', amount: 88, note: '电影票 两张' },
      { id: 't296', date: '2026-12-27', type: 'expense', categoryId: 'c1', amount: 128, note: '海底捞 双人餐' },
      { id: 't295', date: '2026-12-26', type: 'expense', categoryId: 'c3', amount: 459, note: 'Nike 运动鞋' },
      { id: 't294', date: '2026-12-25', type: 'expense', categoryId: 'c2', amount: 32, note: '打车回家' },
      { id: 't293', date: '2026-12-24', type: 'expense', categoryId: 'c7', amount: 199, note: '得到年度会员' },
      { id: 't292', date: '2026-12-23', type: 'expense', categoryId: 'c1', amount: 45, note: '午餐 萨莉亚' },
      { id: 't291', date: '2026-12-22', type: 'income', categoryId: 'c8', amount: 18500, note: '12月工资' },
      { id: 't290', date: '2026-12-21', type: 'expense', categoryId: 'c5', amount: 1280, note: '房租 12月' },
      { id: 't289', date: '2026-12-20', type: 'expense', categoryId: 'c6', amount: 86, note: '感冒药 药店' },
      { id: 't288', date: '2026-12-19', type: 'expense', categoryId: 'c3', amount: 168, note: '京东 生活用品' },
      { id: 't287', date: '2026-12-18', type: 'expense', categoryId: 'c1', amount: 32, note: '瑞幸咖啡' },
      { id: 't286', date: '2026-12-17', type: 'expense', categoryId: 'c2', amount: 15, note: '公交月卡充值' },
      { id: 't285', date: '2026-12-15', type: 'expense', categoryId: 'c4', amount: 68, note: 'Steam 游戏' },
      { id: 't284', date: '2026-12-12', type: 'expense', categoryId: 'c3', amount: 899, note: '双十二 耳机' },
      { id: 't283', date: '2026-12-10', type: 'expense', categoryId: 'c1', amount: 56, note: '工作日午餐' },
      { id: 't282', date: '2026-12-08', type: 'income', categoryId: 'c9', amount: 156, note: '余额宝收益' },
      // 2026-11
      { id: 't271', date: '2026-11-28', type: 'expense', categoryId: 'c1', amount: 210, note: '朋友聚餐' },
      { id: 't270', date: '2026-11-25', type: 'expense', categoryId: 'c3', amount: 320, note: '护肤品' },
      { id: 't269', date: '2026-11-22', type: 'income', categoryId: 'c8', amount: 18500, note: '11月工资' },
      { id: 't268', date: '2026-11-20', type: 'expense', categoryId: 'c5', amount: 1280, note: '房租 11月' },
      { id: 't267', date: '2026-11-15', type: 'expense', categoryId: 'c4', amount: 120, note: '演唱会门票' },
      { id: 't266', date: '2026-11-10', type: 'expense', categoryId: 'c2', amount: 200, note: '加油' }
    ],

    budget: {
      total: 8000,
      byCategory: [
        { categoryId: 'c1', limit: 1500 },
        { categoryId: 'c2', limit: 500 },
        { categoryId: 'c3', limit: 2000 },
        { categoryId: 'c4', limit: 800 },
        { categoryId: 'c5', limit: 2500 },
        { categoryId: 'c6', limit: 400 },
        { categoryId: 'c7', limit: 300 }
      ]
    },

    // 管理后台数据
    adminUsers: [
      { id: 'u1001', name: '林小满', phone: '138****2046', registerDate: '2025-09-12', lastActive: '2026-12-29 09:24', status: 'active', totalTx: 128, totalAmount: 45680 },
      { id: 'u1002', name: '陈志远', phone: '139****8821', registerDate: '2025-11-03', lastActive: '2026-12-29 08:11', status: 'active', totalTx: 96, totalAmount: 32100 },
      { id: 'u1003', name: '王思琪', phone: '137****3309', registerDate: '2026-01-21', lastActive: '2026-12-28 21:40', status: 'active', totalTx: 204, totalAmount: 78900 },
      { id: 'u1004', name: '李浩然', phone: '136****7712', registerDate: '2026-02-18', lastActive: '2026-12-15 10:02', status: 'inactive', totalTx: 42, totalAmount: 12300 },
      { id: 'u1005', name: '赵雨桐', phone: '135****5567', registerDate: '2026-03-30', lastActive: '2026-12-29 12:05', status: 'active', totalTx: 156, totalAmount: 54300 },
      { id: 'u1006', name: '孙明轩', phone: '134****9901', registerDate: '2026-05-07', lastActive: '2026-12-27 19:30', status: 'active', totalTx: 73, totalAmount: 21400 },
      { id: 'u1007', name: '周梦琪', phone: '133****1234', registerDate: '2026-06-14', lastActive: '2026-12-20 08:45', status: 'inactive', totalTx: 31, totalAmount: 8700 },
      { id: 'u1008', name: '吴俊杰', phone: '132****6678', registerDate: '2026-08-02', lastActive: '2026-12-29 11:18', status: 'active', totalTx: 89, totalAmount: 35600 },
      { id: 'u1009', name: '郑欣怡', phone: '131****4422', registerDate: '2026-09-25', lastActive: '2026-12-28 16:22', status: 'active', totalTx: 64, totalAmount: 19800 },
      { id: 'u1010', name: '黄子墨', phone: '130****8890', registerDate: '2026-10-19', lastActive: '2026-12-01 09:10', status: 'banned', totalTx: 18, totalAmount: 4500 }
    ],

    adminStats: {
      totalUsers: 12846,
      activeUsers: 4521,
      newUsersThisMonth: 684,
      totalIncome: 2845600,
      totalExpense: 1963200,
      // 近 6 个月趋势
      trend: [
        { month: '07月', income: 412000, expense: 286000 },
        { month: '08月', income: 458000, expense: 312000 },
        { month: '09月', income: 489000, expense: 335000 },
        { month: '10月', income: 521000, expense: 368000 },
        { month: '11月', income: 496000, expense: 341000 },
        { month: '12月', income: 542000, expense: 391000 }
      ],
      topCategories: [
        { name: '餐饮', count: 3420, amount: 286500, color: '#E0584A' },
        { name: '购物', count: 2180, amount: 412300, color: '#8B5CF6' },
        { name: '居家', count: 1860, amount: 358900, color: '#0F9D7A' },
        { name: '交通', count: 2740, amount: 142600, color: '#3B82F6' },
        { name: '娱乐', count: 1320, amount: 98700, color: '#F59E0B' }
      ]
    }
  };

  global.DB = DB;
})(window);
