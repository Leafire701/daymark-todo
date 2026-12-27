<div align="center">

<img src="assets/icons/icon-192.png" width="112" height="112" alt="日迹 DayMark 应用图标">

# 日迹 · DayMark

**打勾，打叉，都是认真生活的一天。**

一个为 Android 手机设计的、离线优先的每日待办清单。  
零账号 · 零广告 · 零运行时依赖 · 可安装 PWA · MIT 开源

[![PWA](https://img.shields.io/badge/PWA-installable-1b5a4a?style=flat-square)](#-在安卓手机上使用)
[![License](https://img.shields.io/badge/license-MIT-e7775f?style=flat-square)](LICENSE)
![No dependencies](https://img.shields.io/badge/runtime%20dependencies-0-f4c56c?style=flat-square)

</div>

<p align="center">
  <img src="docs/screenshots/day.png" width="255" alt="12月27日的日迹清单，显示已完成、未完成和待记录">
  <img src="docs/screenshots/history.png" width="255" alt="日迹的足迹月历，用绿色和珊瑚色圆点标记每一天">
  <img src="docs/screenshots/add-task.png" width="255" alt="添加待办底部面板，支持选择日期、循环方式与每周固定日">
</p>

<p align="center"><sub>界面截图使用演示数据，实际记录只保存在你的设备上。</sub></p>

## 它是什么？

日迹不是那种“做完就消失”的清单。它像一本放在口袋里的小手账：

- **做完的事，打一个 ✓**——留下一点成就感。
- **没做成的事，打一个 ✕**——诚实面对，也是一种完成。
- **还没决定的事，就让它空着**——不必急，慢慢来。

每一天的每一个记号都单独保存。今天的你，不必为昨天的空白负责；明天再打开，又是干净的一页。

## 功能

- **自由添加待办**：标题（最多 80 字）＋ 可选备注（最多 240 字），点击文字即可再次编辑。
- **选择任意日期**：点击大日期打开原生日期选择器，也可以点前后箭头、周条上的日期，回到“今天”。
- **循环 / 不循环**
  - 不循环：只在选定的那一天出现。
  - 每天循环：每天出现，可设置结束日期；留空则一直循环。
  - 每周循环：自由勾选周一到周日，可设置结束日期。
  - 每月循环：每月同一天出现；遇到小月自动落在月末（例如 1 月 31 日 → 2 月 28/29 日 → 3 月 31 日）。
  - **每个循环实例互相独立**：今天打了勾，只影响今天；明天依然等待你的选择。
- **✓ / ✕ 三种状态**：待记录、已完成、未完成。两侧大按钮方便拇指操作；再点一次当前状态可撤销，恢复为“待记录”。已完成按钮为松石绿、未完成按钮为珊瑚红，并带 `aria-pressed` 与触觉反馈（设备支持时）。
- **保留每日数据**
  - 状态按 `日期 × 待办` 独立保存，不是只保存一个布尔值。
  - “足迹”页提供整月日历：绿点 = 当天有完成，珊瑚点 = 当天有未完成；轻点任意一天即可回看当天全部待办和当时的状态。
  - 月度统计：已完成次数、未完成次数、有记录的天数；下方按日期列出本月印记。
  - 删除待办是**软归档**：过去已经留下的晨昏与勾叉仍然能回看；删除当天尚未标记的待办会从当天消失，未来不再出现。历史记录只读，不会被误点修改。
  - 每次标记还会在本地保存当时的标题/备注快照，为历史留一个上下文。
- **数据由你掌握**
  - 所有数据保存在浏览器的 `localStorage`（键名 `daymark.v1`），不联网、不需要账号、不接入统计或广告 SDK。
  - “数据与设置 → 导出备份”生成可读的 JSON；换手机、重装或升级后可“导入备份”完整恢复。
  - “清空全部数据”需确认，且支持一键重新开始。
- **离线可安装 PWA**
  - 有 Web App Manifest、多次尺寸图标、maskable 图标、Apple touch icon。
  - Service Worker 预缓存应用壳；首次联网打开后，断网也能打开并记录，数据留在本机。
  - Android Chrome / Edge 中可“安装应用”到主屏幕，以独立窗口运行。
  - 触屏优先、安全区适配、`prefers-reduced-motion` 支持、键盘与屏幕阅读器友好的语义标签。
- **零依赖、无构建**
  - 原生 HTML + CSS + ES Modules，没有 React/Vue，没有 CDN，没有外部字体。
  - 克隆下来就能运行，不需要 `npm install`。Node.js 只用于运行单元测试。

## 在安卓手机上使用

这是一个 **可安装的 PWA（渐进式 Web 应用）**，不是需要侧载的原生 APK；不需要应用商店，不需要安装任何第三方软件。

1. 先把仓库发布为 HTTPS 网站（下面有 GitHub Pages 一键步骤）。也可以在同一 Wi-Fi 的电脑上启动本地预览，用手机访问电脑的局域网地址（Service Worker 需要 `localhost` 或 HTTPS，局域网 HTTP 仅适合体验界面）。
2. 用 Android **Chrome 或 Edge** 打开站点。
3. 首次完全加载后，在浏览器菜单中选择 **“安装应用”** 或 **“添加到主屏幕”**。
4. 从主屏幕启动“日迹”，即有独立图标与独立窗口；之后断网也可以使用。

> 也可以用浏览器开发者工具的设备模式（如 430 × 932）预览手机布局。应用完全自适应，桌面浏览器同样可用。

### 第一次使用可以这样试

1. 点底部 **＋ 添加** → 写一件今天想做的事 → 保持默认的今天日期和“不循环” → 添加。
2. 点击左侧 ✓ 打勾，或右侧 ✕ 打叉；再点一次切换为待记录。
3. 再添加一件小事，把“是否循环”改为“每天”，明天回来看看：它会在明天以“待记录”状态重新出现，而今天的记录原封不动。
4. 点底部 **足迹**，在月历里找到今天，点一下回到当天；也可以用左上箭头查看其他月份。
5. 点右上角滑杆按钮 → **导出备份**。得到一个 `daymark-backup-YYYY-MM-DD.json`。换设备后在相同位置“导入备份”即可恢复。

## 部署为 GitHub Pages

项目没有构建产物，仓库根目录就是可直接部署的静态站点。

### 方式 A：GitHub Actions 自动发布（推荐）

1. 在 GitHub 新建一个 **Public** 仓库，例如 `daymark-todo`（公开仓库可免费使用 Pages）。
2. 把本项目**文件夹里的内容**上传到仓库默认分支 `main`（包括隐藏的 `.github/`、`.gitignore`、`.nojekyll`）。  
   如果你在本地拿到了已经 `git init` 的目录，也可以直接：
   ```bash
   git remote add origin https://github.com/<你的用户名>/daymark-todo.git
   git branch -M main
   git push -u origin main
   ```
3. 打开仓库 **Settings → Pages → Build and deployment → Source**，选择 **GitHub Actions**。
4. 推送后仓库的 Actions 会运行 **Deploy DayMark to GitHub Pages**。如果还没有运行，到 Actions 页面选该工作流点 **Run workflow**；首次部署等待 1–2 分钟。
5. 发布地址形如：`https://<你的用户名>.github.io/daymark-todo/`。

项目已经带有 [Pages 工作流](.github/workflows/pages.yml)，之后每次向 `main` 推送都会自动更新站点。

### 方式 B：不用 Actions，直接从分支发布

1. 同样把内容上传到公开仓库。
2. **Settings → Pages → Source** 选择 **Deploy from a branch**。
3. Branch 选 `main`，文件夹选 **/(root)**，Save。
4. 等页面顶部出现站点地址即可。所有资源均使用相对路径，项目页、用户主页或自定义域名都能工作。

> **不要直接双击 `index.html` 来体验完整功能**：`file://` 下浏览器通常禁止注册 Service Worker、也不会提供离线壳。请用 `http://localhost` 或 HTTPS。应用逻辑本身仍可在本地文件打开，但数据会按文件来源单独保存。
>
> 仓库改名不会影响应用路径；若使用自定义域名，也无需改代码。

## 本地运行与测试

环境：现代浏览器；运行测试只需要 Node.js ≥ 18。

```bash
# 1. 运行核心逻辑单元测试（不需要安装任何 npm 依赖）
npm test
# 等价于：node --test

# 2. 本地预览（任选其一）
python -m http.server 4173
# 或
npm start
# 然后打开 http://127.0.0.1:4173/
```

> `npm start` 调用的是系统 `python`；没有 Python 的话，用任何静态文件服务器指向项目根目录即可，例如 `npx serve .`。**运行应用不需要 Node 或任何包。**

测试覆盖（[tests/core.test.mjs](tests/core.test.mjs)，10 组）：

- 日期严格解析、闰年、跨月跨年、周一为一周开始的周条与月历网格
- 输入校验与中文错误提示
- 每日 / 每周选日 / 每月月末的循环计算、结束日期
- ✓ / ✕ 状态记录、按日隔离、重复点击撤销与覆盖
- 编辑任务不破坏已标记日期，快照保留
- 软删除后历史可回看、已标记记录保留、未来不再出现
- 跨月月度统计、有印记日期列表
- JSON 导出 → 导入的完整往返、损坏备份拒绝

开发时还在 Chromium 的 430 × 932 移动视口里自动化走查了完整流程：创建、打勾/打叉/撤销、循环跨日、任意日期、每周选日、编辑、删除、月历跳转、导出备份、导入到干净设备、断网重载与清空数据。

## 数据与设计说明

### 存储格式

`localStorage['daymark.v1']` 是一个可直接阅读的 JSON：

```jsonc
{
  "version": 1,
  "tasks": [
    {
      "id": "uuid",
      "title": "晨间精读 20 分钟",
      "note": "《边城》读到第 46 页",
      "date": "2026-12-27",        // 开始日期，本地日历日 YYYY-MM-DD
      "repeat": "daily",           // none | daily | weekly | monthly
      "weekdays": [],              // 仅 weekly 使用；0=周日 … 6=周六
      "until": "2026-12-31",       // 结束日期；null 为不限
      "createdAt": "2026-12-26T…Z",
      "updatedAt": "2026-12-26T…Z",
      "archived": false,
      "archivedOn": null
    }
  ],
  "days": {
    "2026-12-27": {
      "uuid": {
        "status": "done",          // done：已完成 ✓；missed：未完成 ✕
        "at": "2026-12-27T…Z",
        "title": "晨间精读 20 分钟", // 标记时快照
        "note": "……",
        "repeat": "daily",
        "repeatText": "每天循环",
        "createdAt": "…"
      }
    }
  }
}
```

- **没有记录 = 待记录**，不需要为每一天的每个待办写空对象；日历上不会把“没标记”误判成失败。
- 时间戳用 UTC ISO 字符串；**日期是本地日历日**，由设备时区下的年/月/日得出，不会因夏令时或跨时区换算丢失一天。
- 导出文件外层是 `{ app: "DayMark", schemaVersion: 1, exportedAt, data: state }`；导入也接受裸 `state`。
- 所有输入都会修剪、校验并规范化；导入容错：错误的 JSON、结构、重复 ID、非法状态会被拒绝，不会污染现有数据；孤儿历史记录仍可展示。

### 项目结构

```text
daymark-todo/
├─ index.html                  应用入口（无框架）
├─ manifest.webmanifest        PWA 清单：名称、主题色、图标、截图
├─ sw.js                       Service Worker：预缓存、离线导航回退
├─ assets/
│  ├─ css/app.css              设计系统 + 响应式布局 + 动效
│  ├─ js/core.js               ★ 纯函数领域逻辑：日期、循环、状态、汇总、导入导出
│  ├─ js/app.js                视图渲染、事件委托、本地存储、安装提示
│  └─ icons/                   全部自绘图标 PNG（32–512 / maskable / Apple）
├─ design/make_icons.py        图标生成脚本（可选，需 Python + Pillow + numpy）
├─ docs/screenshots/           README 截图（真实应用渲染，非设计稿）
├─ tests/core.test.mjs         Node 内置测试器，无外部依赖
├─ .github/workflows/pages.yml GitHub Pages 自动部署
├─ CONTRIBUTING.md
├─ CHANGELOG.md
└─ LICENSE                     MIT
```

`core.js` 不碰 DOM，可被以后的小程序、原生壳、CLI 或同步服务复用。`app.js` 只负责“把状态画出来”和“把操作派发给纯函数”；数据变更后立即写入 localStorage。

### 配色与无障碍

- 松林深绿 `#103c33 → #1b5a4a` 主视觉 + 暖纸色 `#f3eee2` 底 + 完成绿 `#2d8769` + 未完成珊瑚 `#e7775f` + 落日金 `#f4c56c`。
- 状态不仅靠颜色区分：同时有 ✓/✕ 图标、文字统计、`aria-pressed`、`aria-label`。
- 主要按钮触控目标约 40–44 px；表单有显式 `<label>`；弹层有 `role="dialog"`、焦点自动进入与 Esc 关闭；动画遵循 `prefers-reduced-motion`。
- 日期输入使用系统原生控件，没有第三方选择器、字体或图标库。
- 高对比弱视/色弱友好度仍可继续打磨，欢迎 issue/PR。

## 已知边界

- 数据保存在**当前浏览器 + 当前站点来源**的 localStorage；不会自动同步到其他设备。换浏览器、清除站点数据、卸载浏览器或丢失设备前，请先导出 JSON 备份。
- 这是离线优先的单机应用；没有账号、云同步、协作、推送提醒或小组件。这些在 [未来想法](#未来想法) 中，但当前 v1.0.0 不包含。
- **PWA 不等于原生 APK**：主屏幕安装后是独立窗口、可离线，但仍然由浏览器内核运行。若需要可上架的应用商店安装包，后续可以在此代码基础上套 Capacitor/TWA；本项目当前有意保持零构建、零依赖。
- 浏览器隐私模式、存储空间不足或系统清理工具可能清除本地数据。应用会尽量给出错误提示，备份是最终保障。
- 仅针对现代 Chromium/Safari；不支持 IE。主要语言为简体中文。

## 未来想法

- [ ] 可选的应用级锁屏 / 隐私模式（本地）
- [ ] 周报、月报的图文分享卡片（离线生成）
- [ ] 拖拽排序、标签、可选提醒时间（本地通知）
- [ ] 数据加密导出 / 密码保护
- [ ] 可选开源同步后端（端到端加密），默认完全本地
- [ ] Capacitor / Trusted Web Activity 壳，产出可签名的 Android APK

这些都是想法，不是已承诺功能；欢迎在 Issues 里投票或直接提 PR。

## 参与贡献

见 [CONTRIBUTING.md](CONTRIBUTING.md)。也欢迎只做一件小事：把日迹部署到 GitHub Pages，用几天，再告诉作者哪个瞬间让你觉得好用或别扭。

## 许可

代码、图标、截图与文档均以 [MIT License](LICENSE) 开源。你可以自由使用、修改、分发、商用，请保留版权与许可声明。

<p align="center"><sub>日迹 DayMark · 愿你的每一个今天，都有一点点痕迹。</sub></p>
