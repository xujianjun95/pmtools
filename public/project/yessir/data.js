export const LINKS = {
  github: 'https://github.com/xujianjun95/YesSir',
  githubDev: 'https://github.com/xujianjun95/YesSir/tree/dev',
  downloadZip:
    'https://github.com/xujianjun95/YesSir/archive/0aeb1f40e9b0bd1077c48578c91fcc0abf57ec7b.zip',
  chromeStore:
    'https://chromewebstore.google.com/detail/%E6%A0%87%E7%AD%BE%E9%A1%B5ai%E8%87%AA%E5%8A%A8%E5%88%86%E7%BB%84%E8%B7%A8%E7%AA%97%E5%8F%A3%E7%AE%A1%E7%90%86%E5%BF%AB%E9%80%9F%E5%88%87%E6%8D%A2%E5%8F%8C%E5%87%BB%E5%85%B3%E9%97%AD%E6%99%BA%E8%83%BD%E8%AF%AD/ggdplmigmgopdecjadbgakofifnonacb',
  email: 'xujianjun1995@gmail.com',
};

export const ACCENT_PRESETS = [
  { key: 'blue', label: '钴蓝', swatch: '#2563EB', darkSwatch: '#60A5FA' },
  { key: 'emerald', label: '翡翠绿', swatch: '#059669', darkSwatch: '#34D399' },
  { key: 'amber', label: '琥珀橙', swatch: '#D97706', darkSwatch: '#FBBF24' },
  { key: 'rose', label: '玫瑰红', swatch: '#E11D48', darkSwatch: '#FB7185' },
  { key: 'violet', label: '丁香紫', swatch: '#7C3AED', darkSwatch: '#A78BFA' },
  { key: 'graphite', label: '石墨灰', swatch: '#334155', darkSwatch: '#94A3B8' },
];

export const THEME_MODES = [
  { key: 'auto', label: '自动', desc: '按当前网页明暗自动适配' },
  { key: 'light', label: '浅色', desc: '保持通透浅色玻璃面板' },
  { key: 'dark', label: '深色', desc: '切换至深邃暮色玻璃面板' },
  { key: 'system', label: '系统', desc: '跟随操作系统深浅模式' },
];

export const AI_GROUPS = [
  { key: '产品设计', color: '#2563EB', soft: 'rgba(37, 99, 235, 0.14)', darkSoft: 'rgba(96, 165, 250, 0.22)' },
  { key: '开发进度', color: '#7C3AED', soft: 'rgba(124, 58, 237, 0.14)', darkSoft: 'rgba(167, 139, 250, 0.22)' },
  { key: '用户研究', color: '#059669', soft: 'rgba(5, 150, 105, 0.14)', darkSoft: 'rgba(52, 211, 153, 0.22)' },
];

export const INITIAL_DEMO_TABS = [
  {
    id: 'tab-1',
    title: '首页改版 · 发布清单',
    site: '飞书',
    badge: 'F',
    badgeBg: '#3B66F5',
    url: 'feishu.cn/docx/homepage-launch',
    tag: '在线编辑',
    aiGroup: '产品设计',
    heroChip: '首页需求',
    windowLabel: '窗口 1',
  },
  {
    id: 'tab-2',
    title: '新用户访谈 · 第三轮纪要',
    site: '飞书',
    badge: 'F',
    badgeBg: '#3B66F5',
    url: 'feishu.cn/docx/user-interview-3',
    tag: '在线编辑',
    aiGroup: '用户研究',
    windowLabel: '窗口 1',
  },
  {
    id: 'tab-3',
    title: '移动端首页 · 交互稿',
    site: 'Figma',
    badge: 'F',
    badgeBg: '#9357F7',
    url: 'figma.com/file/mobile-home-ux',
    tag: '内容详情',
    aiGroup: '产品设计',
    heroChip: '首页设计稿',
    windowLabel: '窗口 2',
  },
  {
    id: 'tab-4',
    title: '首页组件 · 设计规范',
    site: 'Figma',
    badge: 'F',
    badgeBg: '#9357F7',
    url: 'figma.com/file/home-design-system',
    tag: '在线编辑',
    aiGroup: '产品设计',
    windowLabel: '窗口 2',
  },
  {
    id: 'tab-5',
    title: '首页加载优化 · Pull Request #42',
    site: 'GitHub',
    badge: 'G',
    badgeBg: '#24292F',
    url: 'github.com/team/web/pull/42',
    tag: '内容详情',
    aiGroup: '开发进度',
    heroChip: '首页开发',
    windowLabel: '窗口 3',
  },
  {
    id: 'tab-6',
    title: '搜索框键盘操作 · Issue #36',
    site: 'GitHub',
    badge: 'G',
    badgeBg: '#24292F',
    url: 'github.com/team/web/issues/36',
    tag: '搜索结果',
    aiGroup: '开发进度',
    windowLabel: '窗口 3',
  },
];

export const INITIAL_CLOSED_TABS = [
  {
    id: 'closed-1',
    title: '定价页文案草稿',
    site: '飞书',
    badge: 'F',
    badgeBg: '#3B66F5',
    url: 'feishu.cn/docx/pricing-copy-draft',
    tag: '在线编辑',
    aiGroup: '产品设计',
    windowLabel: '窗口 1',
  },
  {
    id: 'closed-2',
    title: '性能埋点看板 · Q4',
    site: 'GitHub',
    badge: 'G',
    badgeBg: '#24292F',
    url: 'github.com/team/web/projects/metrics',
    tag: '内容详情',
    aiGroup: '开发进度',
    windowLabel: '窗口 3',
  },
  {
    id: 'closed-3',
    title: '动效节奏评审表',
    site: 'Figma',
    badge: 'F',
    badgeBg: '#9357F7',
    url: 'figma.com/file/motion-timing-review',
    tag: '在线编辑',
    aiGroup: '产品设计',
    windowLabel: '窗口 2',
  },
];

export const DEFAULT_WEB_SUGGESTIONS = [
  'Chrome 标签页管理技巧',
  'YesSir AI 分组规则示例',
  'Figma 移动端首页规范',
  '键盘快捷键效率提升',
];

export function buildWebSuggestions(query) {
  const q = query.trim();
  if (!q) return DEFAULT_WEB_SUGGESTIONS;
  return [
    q,
    `${q} 最佳实践`,
    `${q} 教程与示例`,
    `${q} Chrome 扩展`,
  ];
}

export const SHORTCUTS = [
  {
    action: '打开或收起面板',
    detail: '任意普通网页中快速唤出，也可点工具栏图标',
    mac: ['双击 ⌘'],
    win: ['双击 Ctrl'],
  },
  {
    action: '切回上一个标签页',
    detail: '跨窗口稳定往返，前一页关闭时自动顺延',
    mac: ['⌘', 'E'],
    win: ['Ctrl', 'E'],
  },
  {
    action: '关闭当前标签页',
    detail: '不用费力找右上角的小叉号，双击空白即可',
    mac: ['按住 ⌘', '双击空白处'],
    win: ['按住 Ctrl', '双击空白处'],
  },
  {
    action: '找回最近关闭的 3 个标签',
    detail: '点击面板右上角「后悔药」图标一键恢复',
    mac: ['后悔药 ↶'],
    win: ['后悔药 ↶'],
  },
];

export const FEATURE_DETAILS = [
  {
    eyebrow: '置顶槽',
    title: '常用页面拖到两侧常驻',
    text: '面板左右各有三个固定槽，把正在盯的文档或设计稿拖进去，打开面板就能一眼点开。',
  },
  {
    eyebrow: '后悔药',
    title: '误关网页一键找回',
    text: '右上角随时恢复最近关闭的 3 个标签页，不用再切去历史记录里翻找。',
  },
  {
    eyebrow: '外观定制',
    title: '四档外观与 6 款主题色',
    text: '支持系统、自动、浅色与深色四档外观，钴蓝、翡翠绿、琥珀橙等 6 色实时切换。',
  },
  {
    eyebrow: '双语界面',
    title: '简体中文 / English 随心切',
    text: '跟随浏览器语言自动选用，也可以在设置菜单里手动切换中英文界面与分类用语。',
  },
];

export const CHANGELOG = [
  {
    version: 'V1.5.8',
    date: '2026 年 12 月 24 日',
    title: '液态玻璃界面与主题色定制',
    bullets: [
      { lead: '液态玻璃质感焕新：', text: '顶栏与面板升级为通透液态玻璃风格，搭配全新双色动效图标，打开和收起更轻快。' },
      { lead: '外观与主题色自由切换：', text: '外观支持跟随系统、按网页明暗自动适配、浅色与深色四档，并可自由切换 6 款主题色。' },
      { lead: '切回上一页更顺手：', text: '按 ⌘/Ctrl + E 可随时跨窗口切回上一页，上一页关闭时会自动顺延到更早看过的页面。' },
      { lead: '置顶引导与指引更直观：', text: '面板新增拖拽置顶动态提示，使用指引同步精简并直观展示快捷键与 AI 聚合按钮。' },
    ],
  },
  {
    version: 'V1.5.7',
    date: '2026 年 11 月 20 日',
    title: 'AI 分组优先识别项目',
    bullets: [
      { lead: '同一项目归到一组：', text: '同一项目的工作台、详情和设置放在一组，共用同一主机的不同项目也能分开。' },
      { lead: '零散标签灵活收纳：', text: '少量零散标签留在标签栏，较多时折叠到「其他标签」，也能在面板的「其他」里找到。' },
      { lead: '当前页面保持可见：', text: 'AI 整理完成后，当前页面所在的标签组保持展开，方便接着手头的工作浏览。' },
    ],
  },
  {
    version: 'V1.5.6',
    date: '2026 年 8 月 5 日',
    title: '中文搜索输入更顺手',
    bullets: [
      { lead: '中文选词与切换标签分开：', text: '在搜索框用中文输入法选词时，回车用于确认候选词。完成输入后，按回车可打开选中的标签页。' },
    ],
  },
  {
    version: 'V1.5.5',
    date: '2026 年 7 月 24 日',
    title: '自定义 AI 分组上线',
    bullets: [
      { lead: '分组规则自己定：', text: '新增「自定义 AI 分组规则」，支持自然语言描述或结构化规则精细设置。' },
      { lead: '生效方式更灵活：', text: '支持始终生效或按时段生效，可覆盖跨夜时段并设置优先级；结构化规则可按域名、标题或网址匹配并自定义颜色。' },
      { lead: '重新分组更彻底：', text: '主动使用 AI 分组时，会重新审视当前全部标签页，让新规则即时生效。' },
    ],
  },
  {
    version: 'V1.5.4',
    date: '2026 年 6 月 3 日',
    title: '分组体验更稳定',
    bullets: [
      { lead: '分类标签与真实组同步：', text: '重启浏览器、恢复上次会话或手动建组后，分类标签与标签栏保持同步。' },
      { lead: '本地网页识别更干净：', text: 'localhost、IP 地址和内网站点会直接归入「本地网页/其他」。' },
      { lead: '面板尺寸更稳定：', text: '标签数量较少时面板保持均衡高度，搜索框高度不受宿主页样式影响。' },
    ],
  },
  {
    version: 'V1.5.3',
    date: '2026 年 5 月 27 日',
    title: '交互与稳定性加固',
    bullets: [
      { lead: '置顶卡片交换更丝滑：', text: '置顶槽中两张卡片互换位置时，新增流畅滑动过渡，操作反馈更自然。' },
      { lead: '分类栏与标签组一致：', text: '分类状态与浏览器标签组实时同步，筛选与切换更顺畅。' },
      { lead: '长时间使用更轻盈：', text: '持续优化资源清理与快捷键识别，开一整天依然跟手。' },
    ],
  },
  {
    version: 'V1.5.2',
    date: '2026 年 5 月 18 日',
    title: 'AI 分组升级 · 新增置顶槽',
    bullets: [
      { lead: '分类筛选与拖拽调教：', text: 'AI 分组完成后自动生成分类栏，把标签拖到目标分类即可记住你的偏好。' },
      { lead: '改名即记忆：', text: '在浏览器标签栏给分组改名，下次 AI 分组会优先沿用你定义的名字。' },
      { lead: '新增置顶槽：', text: '拖动标签越过面板边界，三个固定槽从侧边优雅浮现，重要网页一键直达。' },
    ],
  },
  {
    version: 'V1.5.1',
    date: '2026 年 5 月 3 日',
    title: '支持中英双语界面',
    bullets: [
      { lead: '双语切换：', text: '可在设置里切换中文 / English，也会根据浏览器语言自动选用。' },
      { lead: '深色模式优化：', text: '提升深色主题下的文字清晰度，提示条样式更统一。' },
    ],
  },
  {
    version: 'V1.5.0',
    date: '2026 年 4 月 22 日',
    title: '网页搜索模式与暗黑模式上线',
    bullets: [
      { lead: '网页搜索模式：', text: '在搜索框轻敲 Tab 键，即可直接用浏览器默认引擎发起全网搜索。' },
      { lead: '暗黑模式：', text: '无论白昼还是黑夜，提供沉浸舒适的浏览与切换体验。' },
    ],
  },
];

export const PRIVACY_PERMISSIONS = [
  { name: 'tabs / windows / tabGroups', desc: '读取当前打开的标签页列表、执行跨窗口切换并创建标签组。' },
  { name: 'storage', desc: '在本地保存快捷键、外观偏好、AI 缓存、可选 API Key 与匿名 UUID。' },
  { name: 'sessions', desc: '用于「后悔药」功能，一键恢复最近关闭的 3 个标签页。' },
  { name: 'search', desc: '在「网页搜索模式」下调用浏览器默认搜索引擎。' },
  { name: 'favicon', desc: '在面板列表中获取并展示对应网站图标。' },
  { name: 'host_permissions', desc: '仅限访问 DeepSeek 接口、YesSir 官方中转/统计服务与 Google 搜索建议。' },
];
