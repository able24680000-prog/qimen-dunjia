# 奇门遁甲正式网页

本站提供时家阳盘转盘拆补排盘、知识学习、案例与本地复盘。React/Vite 负责界面；排盘页用浏览器 Worker 运行 Python v2.6，不用旧 JS 排盘结果替代。首次启动需要访问 jsDelivr 下载固定版本的 Pyodide；盘面和问题在浏览器内计算。

## 本地运行

需要 Node.js 22.12+（也可用 Node.js 24）与 npm；运行 Python 校验另需 Python 3.10+。在本目录执行：

```bash
npm ci
npm run dev
```

访问 Vite 给出的地址，在末尾加 `/#/divination` 打开排盘页。发布前用 `npm run build` 构建，再用 `npm run preview` 检查生产产物。当前部署预期放在域名根路径。

## 排盘验收

```bash
npm run verify:web-engine
python3 -m unittest discover -s tests
npm run verify:knowledge
npm run build
```

- `verify:web-engine` 直接运行浏览器加载的 `public/qimen_api/qimen.py`，覆盖子时换日、立春前后、交节提醒、阴阳遁切换与九宫字段，并检查部署副本是否和 Python 源文件一致。它不启动浏览器，也不证明交节能精确到分钟。
- 原有 `verify:qimen` 检查旧 JS 引擎，不能用来验收网页主入口。
- **浏览器冒烟测试：** 用移动端视口干净打开 `/#/divination`，等待「盘面信息」和九宫出现；再指定北京时间 2024-02-04 16:26，确认结果旁显示立春交节提醒。首次加载需能访问 Pyodide CDN；若 CDN 不可用，页面应给出加载错误，而不是悄悄用旧引擎起局。
- 交节计算为近似。比如 [香港天文台 2024 年年历](https://www.hko.gov.hk/tc/gts/astron2024/files/HKO_almanac_2024.pdf#page=7) 记录立春为 2 月 4 日 16:27（UTC+8）；当前 Python 算法约得 16:21。临近交节请按可靠历表核对两侧候选盘。

参见 [时家奇门 v2.6 接入说明](SHIJIA_INTEGRATION.md)。代码和资料授权见[仓库首页](../README.md)。

### 复盘与网络

- 首次加载若失败，确认网络可访问 jsDelivr 后，使用「重试上一次排盘」。不会在失败时切换到旧算法。自托管尚未启用；如需减少 CDN 依赖，需在同一来源提供固定版本的 Pyodide、WASM、标准库和 sqlite3，并复测缓存和首次加载。
- 新版复盘：排盘页 → 深入分析与案例复盘 → 案例复盘。可导出 JSON，或在确认后清空新版记录。旧版样本单独显示，可导出 CSV 或单独清空。
- 问题和复盘不传给分析服务；本地记录不会跨浏览器、域名或设备同步，清理站点数据会删除。在线部署域名由发布环境决定；不要把历史设计小样当正式站。
