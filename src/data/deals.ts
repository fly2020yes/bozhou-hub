import type { DealItem } from '../types/hub';

export const DEFAULT_DEALS: DealItem[] = [
  {
    id: 'cf',
    ic: 'CF',
    name: 'Cloudflare Workers + Pages + R2',
    cat: 'dev',
    catLabel: '开发者免费',
    benefit: '每日 10 万次 Workers 请求 + 无限静态托管 + 10GB 零出口费 R2 存储',
    code: 'https://dash.cloudflare.com/ — 开通 Pages 与 R2 免费套餐即可长期托管个人工具站',
    url: 'https://dash.cloudflare.com/',
    status: '今日推荐',
    featured: true,
    updated: '2026-12-20'
  },
  {
    id: 'mt',
    ic: 'MT',
    name: '外卖每日隐藏大额满减券',
    cat: 'life',
    catLabel: '生活与外卖',
    benefit: '午/晚餐高峰前领取神券包叠加店铺满减，单笔常省 8–18 元',
    code: '美团/饿了么 App 搜索「天天神券」与「膨胀红包」每日 11:00 / 17:00 刷新',
    status: '每日有效',
    updated: '2026-12-20'
  },
  {
    id: 'vc',
    ic: 'VC',
    name: 'Vercel Hobby 边缘托管',
    cat: 'dev',
    catLabel: '开发者免费',
    benefit: '100GB/月免费流量 + Git 推送自动构建预览 + 免费 HTTPS 证书',
    code: 'https://vercel.com/ — 连接 GitHub 仓库一键部署静态与 Serverless 应用',
    url: 'https://vercel.com/',
    status: '长期稳定',
    updated: '2026-12-19'
  },
  {
    id: 'sb',
    ic: 'SB',
    name: 'Supabase 免费 PostgreSQL + Auth',
    cat: 'dev',
    catLabel: '开发者免费',
    benefit: '500MB 云端数据库 + 内置登录鉴权 + 1GB 文件存储，适合工具站云同步',
    code: 'https://supabase.com/ — 2 个免费活跃项目额度，适合个人私密书签同步',
    url: 'https://supabase.com/',
    status: '长期稳定',
    updated: '2026-12-19'
  },
  {
    id: 'qk',
    ic: 'QK',
    name: '夸克 / 阿里网盘每日签到扩容',
    cat: 'cloud',
    catLabel: '网盘与存储',
    benefit: '每日移动端签到领 1GB–5GB 空间与不定期限时高速下载体验',
    code: '网盘 App「福利中心 / 每日签到」领取容量与加速体验券',
    status: '实测可用',
    updated: '2026-12-18'
  },
  {
    id: 'bk',
    ic: 'BK',
    name: '银行 App 咖啡与交通立减金',
    cat: 'life',
    catLabel: '生活与外卖',
    benefit: '每周五可领 5–10 元微信/支付宝无门槛立减金与乘车优惠',
    code: '招行/工行/建行手机银行「生活-热门活动」每周五 10:00 领取',
    status: '每周五',
    updated: '2026-12-18'
  },
  {
    id: 'gh',
    ic: 'GH',
    name: 'GitHub Pages + Actions CI',
    cat: 'dev',
    catLabel: '开发者免费',
    benefit: '公开仓库免费静态托管 + 每月 2000 分钟自动化构建与定时任务',
    code: 'https://pages.github.com/ — 配合 Vite build 零成本部署个人站',
    url: 'https://pages.github.com/',
    status: '长期稳定',
    updated: '2026-12-17'
  }
];
