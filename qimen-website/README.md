# 奇门遁甲在线排盘与复盘研习站（`qimen-website`）

基于 **React 19 + Vite 8 + Tailwind CSS 4 + 浏览器端 Pyodide（时家奇门 v2.6 引擎）** 构建的奇门遁甲在线起局、知识回链与本地复盘系统。

## 核心特性

1. **输入时间即出预测结论（v2.6 + 本地白话直断引擎）**：九宫排盘下方直接输出**预测结论、分条分析依据（1/2/3/4）与可执行行动建议**；无需强制填写繁琐复盘指标，纯输入时间也可直出时局综合推演，选择感情、事业、财运、健康等分类则输出专项实战断语（融合 81 组十干克应、十二长生、双方年命生克与名家实战断法模型）。
2. **双年命公历换算与预留 AI 追问接口**：支持直接输入本人与对方公历出生年份（如 `1997`、`1964`）自动换算六十甲子年命并一键切换重断；默认内置零延迟本地盘面追问应答，同时预留兼容 DeepSeek / 通义千问 / OpenAI 协议的 AI 大模型追问接口（`VITE_LLM_API_URL` / 本地配置）。
3. **浏览器本地隐私计算**：通过 Web Worker 加载固定版本 Pyodide 0.27.7 执行排盘与分析，提问内容与复盘记录默认留在用户本地浏览器，无需额外部署后端即可静态托管（同时保留 `api/qimen.py` 兼容 Serverless Python 接口）。
4. **双主题东方精密视觉与知识回链**：保留「玄枢动态罗盘」宣纸与玄青双皮肤首页及全站统一设计令牌；九宫格支持逐宫查看十干克应、单宫九步拆解并一键跳回知识讲义。

## 开发与校验命令

```bash
# 安装依赖
npm install

# 启动本地开发服务（自动同步 qimen_engine 至 public/）
npm run dev

# 代码规范检查
npm run lint

# 引擎同步、算法基准与知识库完整性校验
npm run verify:engine
npm run verify:qimen
npm run verify:knowledge

# Python 核心引擎回归自检（173 项标尺 + API 单测）
python3 -m unittest discover -s tests -p "test_*.py"
python3 qimen_engine/selftest.py

# 构建生产产物
npm run build
```

## 目录结构

```text
qimen-website/
  api/qimen.py                Python 分析入口与 Serverless 适配层
  qimen_engine/               时家奇门 v2.6 排盘、断局、万年历与原著案例库源码
  public/qimen_engine/        浏览器 Worker 加载的自动同步引擎副本（由 sync-engine.mjs 维护）
  scripts/
    sync-engine.mjs           自动同步与校验 Python 引擎至 public/
    verify-qimen.mjs          JS 参考算法回归校验
    verify-knowledge.mjs      知识库索引、断语表与页面回链完整性校验
  src/
    components/               导航栏、页脚、九宫格、导出操作与进阶工具台
    pages/                    首页、在线排盘、知识体系、实战案例、关于与免责声明
    lib/                      Worker 桥接、九宫象意元数据、按需农历转换
    knowledge/                麦垛十课讲义、结构化断语规则表与外部文献索引
```
