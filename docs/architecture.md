# 奇门网站现行架构

正式应用是 [qimen-website/](../qimen-website/)，运行指引见[项目 README](../qimen-website/README.md)。

| 模块 | 现行做法 |
| --- | --- |
| 路由与皮肤 | React/Vite + HashRouter；正式首页使用宣纸（默认）、玄青。正式入口 `/#/divination`；历史原型不用于上线。 |
| 排盘主链路 | `Divination.jsx` → `browserEngine.js` → `qimenWorker.js` → Pyodide 中的 `public/qimen_api/qimen.py`，调用时家 v2.6 引擎。 |
| 发布副本 | `api/` 和 `qimen_engine/` 是供维护和独立 Python API 使用的源目录；浏览器加载 `public/qimen_api/` 和 `public/qimen_engine/`。改引擎时同步，回归会检查一致性。 |
| 旧引擎 | `src/lib/qimen.js` 保留历史实现和基准，不能替代网页实际引擎的验证。 |
| 知识与案例 | 术语、课件摘要、断语规则和案例索引。技术验收不等于预测有效，也不等于第三方资料已获授权。 |
| 隐私 | 正式 UI 把计算输入发给页面内 Worker，不提交到分析 API。首次加载会访问 CDN；复盘存在当前浏览器、当前站点，旧版和新版记录分开。 |
| 自动化 | Node 24 锁定安装后检查 lint 增量、构建、旧 JS、知识库与 Python 测试；时间基准设置为北京时间。 |

## 首页决策

2026-12-06：保留正式的宣纸与玄青。PR #1 调整的是未出现在正式皮肤菜单的旧 `LightHome`（月白）分支；在主分支叠加其改动后，本地桌面与手机尺寸对照未改变两套正式皮肤的标题配色、底色和键盘进入排盘的行为。不合并该草案。历史方向见 [原型启动包](../archive/qimen-web-project/) 与 `archive/design-explorations/` 中的各版首页预览。
