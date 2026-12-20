# 泊舟 · 工具库 设计规范 v2.0

> 以码为舟 · 以心为灯 —— 安静、克制、专业。信息先行，装饰退后。

本规范约束站点内所有页面。新增任何功能（AI 抠图、图片超分、OCR、新闻、股票……）都按这里的结构与组件搭建，不需要单独设计。

---

## 1. 信息架构

站点只有一个信息来源：**`src/app/modules.tsx`**。侧栏、首页模块卡、⌘K 命令面板、面包屑全部由它生成。

| 分组 `section` | 名称 | 分组色 | 适合放什么 |
| --- | --- | --- | --- |
| `tools` | 开发与效率 | 青瓷 `--tone-jade` | 纯本地、确定性的工具 |
| `ai` | AI 实验室 | 天蓝 `--tone-blue` | 抠图、超分、OCR、写作、字幕等 AI 能力 |
| `info` | 资讯与生活 | 琥珀 `--tone-amber` | 新闻、行情、羊毛等会变化的内容 |
| `fun` | 创作与娱乐 | 玫红 `--tone-rose` | 简谱、小游戏 |

模块状态 `status`：`live` 正常、`beta` 显示 BETA 徽标、`soon` 显示「规划中」并自动使用统一的占位页。

## 2. 新增一个页面（三步）

```tsx
// 1) src/pages/CutoutPage.tsx
import { PageHeader, Panel } from '../components/ui';
import { Icon } from '../components/Icon';
import type { PageProps } from '../types/hub';

export function CutoutPage({ onToast }: PageProps) {
  return (
    <>
      <PageHeader
        moduleId="cutout"
        actions={
          <>
            <button className="bz-btn"><Icon name="upload" size={15} />上传图片</button>
            <button className="bz-btn bz-btn--primary"><Icon name="download" size={15} />导出 PNG</button>
          </>
        }
      />
      <div className="bz-split">
        <Panel title="原图" extra="JPG / PNG / WebP">…</Panel>
        <Panel title="结果" extra="透明背景">…</Panel>
      </div>
    </>
  );
}
```

```tsx
// 2) + 3) src/app/modules.tsx 中找到 cutout 这一条，改成：
{
  id: 'cutout',
  title: 'AI 抠图',
  desc: '一键去除背景，输出透明 PNG',
  section: 'ai',
  icon: 'scissors',
  status: 'live',
  page: named(() => import('../pages/CutoutPage'), 'CutoutPage')
}
```

完成。路由 `#/cutout`、侧栏入口、首页卡片、⌘K 搜索都会自动出现。新图标在 `src/components/Icon.tsx` 的 `PATHS` 中追加一行即可（24×24 网格、1.75 描边，推荐取自 Lucide）。

## 3. 页面结构

每个模块页面都是同一个骨架：

```
顶栏（面包屑 · ⌘K 搜索 · GitHub）           ← AppShell 自动提供
──────────────────────────────────────────
[分组色图标]  分组名 · 徽标                     [次要操作] [主操作]
             页面标题                                        ← <PageHeader>
             一句话说明
──────────────────────────────────────────
内容区：<Panel> / .bz-split（左右两栏）/ .bz-kpi-grid（指标）/ .bz-table-wrap（表格）
```

- 一个页面只放 **一个** 主按钮（`bz-btn--primary`），放在页头最右。
- 页头标题来自注册表，不要在页面里另写标题。
- 内容最大宽度 1240px，左右留白 40 / 24 / 16px（桌面 / 平板 / 手机）。

## 4. 颜色

| 变量 | 值 | 用途 |
| --- | --- | --- |
| `--bz-bg-0` | `#070c16` | 页面底 |
| `--bz-bg-1` | `#0a101c` | 侧栏、顶栏、凹陷区域 |
| `--bz-bg-2` | `#0e1626` | 卡片、面板 |
| `--bz-bg-3` | `#131d31` | 悬停、嵌套面板、次要按钮 |
| `--bz-line` / `--bz-line-2` | `#1b2740` / `#26355a` | 边框 / 悬停边框 |
| `--bz-ink` / `-2` / `-3` / `-4` | `#e8eef6` / `#a3b0c2` / `#6c7b91` / `#4b5970` | 标题 / 次要 / 说明 / 禁用 |
| `--bz-jade` | `#34d1bb` | 主色：主按钮、选中、链接、成功 |
| `--bz-lamp` | `#f3a640` | 点睛：星标、私藏、推荐，单屏 ≤ 3 处 |
| `--bz-err` | `#f26b7f` | 错误 |

规则：层级靠「底色深浅 + 1px 边框」表达，不用发光、不用大面积渐变；分组色只出现在 36–44px 的图标块上。

## 5. 字体

- 界面：Inter + 苹方 / 微软雅黑。标题 24px / 650，分区标题 15px / 600，正文 14px，说明 12.5–13px。
- 等宽（JetBrains Mono）：数字、代码、两字母代号。
- 宋体：**只用于品牌名「泊舟 · 工具库」和 slogan**，界面标题不再使用宋体。

## 6. 尺寸

- 间距：4px 栅格（4 / 8 / 12 / 16 / 20 / 24 / 32 / 40）。
- 圆角：徽标 4、小按钮 6、按钮与输入框 8、卡片与面板 12、Hero 与弹窗 16。
- 控件高度：小 28、标准 34–36、大 40。

## 7. 组件清单

| 组件 | 类名 / 组件 | 说明 |
| --- | --- | --- |
| 页头 | `<PageHeader moduleId actions>` | 每页必用 |
| 面板 | `<Panel title extra>` / `.bz-panel` | 内容容器 |
| 分区标题 | `<SectionTitle>` | 首页等长页面的分组 |
| 空状态 | `<EmptyState>` | 无数据、无结果 |
| 按钮 | `.bz-btn` + `--primary / --ghost / --lamp / --sm / --lg` | 图标 15px 放文字前 |
| 图标按钮 | `.icon-btn`（`.sm`） | 工具栏、行内操作 |
| 输入 | `.bz-input`（外框）内放 `<input>`；`.bz-select`；`.bz-textarea` | |
| 分段切换 | `.bz-tabs > .bz-tab(.on)` 或 `.seg > button(.on)` | 模式切换 |
| 徽标 | `.bz-badge` + `.is-ok / .is-lamp / .is-err / .is-beta / .is-soon` | |
| 表格 | `.bz-table-wrap > .bz-table` | |
| 指标卡 | `.bz-kpi-grid > .bz-card` + `.bz-kpi-lbl / .bz-kpi-val` | |
| 两栏布局 | `.bz-split` | 输入 / 输出类工具 |
| 图标块 | `.tone-tile.tone-*` / `.mono-tile` | |

## 8. 动效

- 过渡 0.15–0.2s，`cubic-bezier(.2,.7,.2,1)`。
- 卡片悬停：边框变亮 + 上移 1px；不缩放、不发光。
- 弹窗与命令面板：淡入 + 轻微下落。
- 遵循系统「减少动态效果」设置。

## 9. 文案

- 标题 2–6 个字，名词：「AI 抠图」「羊毛清单」。
- 说明一句话说清做什么，不用感叹号、不用营销腔。
- 按钮用动词：打开、导出、复制、上传。
- 中英文之间加空格。

## 10. 上线检查

- [ ] 模块已登记在 `modules.tsx`，页面用 `PageHeader`
- [ ] 没有写死的颜色值，只用 `--bz-*` 变量
- [ ] 一个主按钮；灯色不超过 3 处
- [ ] 1440 / 1024 / 768 / 390 四个宽度无横向滚动
- [ ] 所有可点元素有悬停与键盘焦点样式
