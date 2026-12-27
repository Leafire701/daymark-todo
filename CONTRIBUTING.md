# 参与贡献 · Contributing to DayMark

感谢你愿意让日迹变得更好！这是一个小而有温度的开源项目，任何大小的贡献都受欢迎：修正错别字、改进无障碍、补充测试、报告 Android 上的显示问题、翻译或新功能想法。

## 开始之前

- 请先搜索已有的 [Issues](../../issues)，避免重复。
- 大型功能或改数据格式的提案，请先开一个 Issue 讨论，避免做完之后方向不一致。
- 参与即表示你同意让自己的贡献同样以仓库的 MIT License 发布，并遵守基本的尊重与友善。

## 本地开发

项目没有构建步骤、没有运行时依赖。

```bash
# 1. Fork + clone 你自己的仓库后进入项目
cd daymark-todo

# 2. 运行测试（Node.js ≥ 18，内置测试运行器）
npm test
# 或 node --test

# 3. 本地预览
python -m http.server 4173
# 打开 http://127.0.0.1:4173/
```

### 调试 PWA 的提示

- Service Worker 只在 `http://localhost` / `http://127.0.0.1` 或 HTTPS 下工作；改完 `sw.js` 或静态文件后，如发现旧资源仍在，请在 DevTools → Application → Service Workers 勾选 “Update on reload”，或 Unregister 后刷新。
- 发布更新时请同步提升 `sw.js` 中的 `VERSION`（例如 `1.0.1`），`activate` 会自动清理旧的 `daymark-*` 缓存。
- Local Storage 键为 `daymark.v1`；测试时可清空站点数据回到空白状态。**不要在真实用户数据上随意执行清空。**
- 状态变更不应直接操作 DOM；把规则加到 `assets/js/core.js` 的纯函数里，再在 `app.js` 中调用 `render()`。

## 代码风格

- 原生 ES Modules、现代 JavaScript；核心逻辑不访问 DOM。
- 不引入运行时第三方库 / CDN / 字体 / 外部图片请求；图标与插图自绘。除非有充分讨论，否则保持零运行时依赖。
- 中文界面文案统一使用简体中文全角标点；代码标识符与注释可中英混用。
- 对用户可见的字符串要经过 `escapeHtml`（`app.js`）或 `textContent`，避免 XSS。
- 日期一律用本地日历日 `YYYY-MM-DD` 字符串；不要用 `new Date('YYYY-MM-DD')` 直接做本地日期运算（会按 UTC 解析）。使用 `core.js` 的 `addDays` / `weekdayOf` 等纯函数。
- 新逻辑优先写进 `tests/core.test.mjs`（或新测试文件），保持 `npm test` 通过。
- 修改界面时，请在窄屏（约 360–430 CSS px）和桌面都看一眼，并确认键盘 Tab、Esc 仍可用。

## 数据格式变更

`version` 与 `sw.js` 的 `VERSION` 是不同概念：

- `state.version` / 导出文件 `schemaVersion` 是**用户数据格式**。若变更，请递增整数并提供迁移函数，且保证旧备份仍可导入。
- `sw.js` 的 `VERSION` 是**缓存版本**，每次发布静态资源更新时递增。

破坏性变更需要同时更新 README 的数据格式说明和 CHANGELOG。

## 提交 Pull Request

1. 一个 PR 只做一件聚焦的事；提交信息用清晰的短句说明动机（如 `fix: 月历在跨年时显示错误`）。
2. 包含对应测试或说明为什么纯界面改动不需要额外测试。
3. 本地 `npm test` 通过；在描述里写明你实际验证了什么设备/浏览器/场景，没验证的也说清楚。
4. 不要提交 `node_modules`、临时测试输出、个人数据或真实备份文件。
5. 如 UI 有可见变化，请附前后截图（推荐 430 × 932 的移动视口）。

## 报告问题

请使用 Issue 模板，附上：

- 设备与 Android 版本、浏览器版本；
- 复现步骤、期望行为、实际行为；
- 如果是数据问题，尽量先导出备份并在脱敏后附上相关结构（不要暴露不想公开的内容）。

## 安全或隐私

日迹没有服务器也没有账号收集。若你发现可能导致本地任意代码执行、XSS（特别是导入备份文件名/标题/备注）、离线缓存污染或隐私泄露的问题，请先通过 issue 告知大致范围，不要在公开 issue 附上可直接利用的个人数据或完整攻击 payload。我们会尽快回应。
