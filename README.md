# 奇门遁甲 · 在线排盘、白话直断与复盘研习站

[![CI Verify](https://github.com/able24680000-prog/qimen-dunjia/actions/workflows/qimen-ci.yml/badge.svg)](https://github.com/able24680000-prog/qimen-dunjia/actions/workflows/qimen-ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

基于 **React 19 + Vite 8 + Tailwind CSS 4 + 浏览器端 Pyodide（时家奇门 v2.6 引擎）** 构建的时家奇门遁甲在线排盘与研习应用。输入时间即可在九宫排盘下方直接输出**白话预测结论、1/2/3/4 分条分析依据与行动建议**，支持双人年命换算重断、多轮盘面追问与浏览器本地复盘记录。

> **理性边界说明**：本项目属于传统文化、历法演算法与时空符号模型的学习研究工具，不构成医疗诊断、法律意见、投资建议或绝对预测。

---

## 核心特性

- **输入时间即出结论**：保留九宫格排盘与单宫九步专业拆解，排盘下方直接生成结构化白话结论、分条依据与行动建议；支持纯时间起局及婚姻、事业、财运、健康、学业、官司、出行、走失、择吉、天气等专项推演。
- **双年命换算与一键重断**：输入本人与对方公历出生年份（如 `1997`、`1964`）自动换算六十甲子年命（含甲遁六仪），随时切换年命实时重算。
- **零后端本地计算 + 预留 AI 追问**：默认通过 Web Worker + Pyodide（含多 CDN 容错与 Service Worker 二次缓存）在用户浏览器内完成全部排盘与推理，提问记录仅存本地；同时预留兼容 OpenAI / DeepSeek / 通义千问 协议的可选追问接口（API Key 仅存用户浏览器本地，不打包进构建产物）。
- **双主题视觉与知识回链**：提供「宣纸」「玄青」两套主题，九宫格内的十干克应、四害、主客与应期线索可直接跳回站内十课讲义与断语数据表。

---

## 快速开始

环境要求：**Node.js >= 22**、**Python >= 3.12**。

```bash
# 1. 进入主应用目录并安装依赖
cd qimen-website
npm install

# 2. （可选）如需预设默认大模型接口地址，复制环境变量模板
cp .env.example .env.local

# 3. 启动本地开发服务（会自动同步 Python 引擎到 public/）
npm run dev
```

启动后访问本地开发服务 `/#/divination` 路径进入在线排盘页，或直接访问线上版：<https://able24680000-prog.github.io/qimen-dunjia/>。

---

## 常用校验命令

```bash
cd qimen-website
npm run verify:engine          # 校验 Python 引擎与 public/ 同步一致性
npm run verify:lint            # ESLint 基线校验
npm run verify:qimen           # 排盘基准校验
npm run verify:knowledge       # 知识库十课与断语表完整性校验
npm run verify:browser-modules # 浏览器端工具模块单测
npm run build                  # 生产构建（自动为 Service Worker 写入引擎内容哈希）
python3 -B -m unittest discover -s tests  # Web 引擎、白话断语与 JSON Schema 契约测试
python3 -B qimen_engine/selftest.py       # 173 项核心排盘标尺回归自检
npm run verify:e2e             # Playwright 生产构建端到端冒烟测试
```

---

## 仓库结构

```text
qimen-dunjia/
├── qimen-website/             # 正式 Web 应用（React + Vite + Pyodide + Python 引擎）
│   ├── src/
│   │   ├── pages/             # 首页、排盘页（Divination）、复盘工具（Tools）、知识库、案例库、关于页
│   │   ├── components/
│   │   │   ├── divination/    # 排盘表单、宫位拆解、白话结论报告与追问模块
│   │   │   └── ...            # 九宫格、ErrorBoundary、导航与操作栏
│   │   └── lib/               # Pyodide Worker、本地追问与 AI 接口封装、历法工具、复盘存储
│   ├── qimen_engine/          # 时家奇门 v2.6 核心引擎与白话直断引擎（单一真源）
│   ├── api/qimen.py           # Serverless / Web 统一适配层
│   ├── contracts/             # 前后端 JSON Schema 数据契约
│   ├── scripts/               # 引擎同步、排盘与知识库自动化校验脚本
│   └── tests/                 # Python 单测、契约测试、前端模块测试与 Playwright E2E 冒烟测试
├── docs/                      # 架构决策、资料来源登记与研发记录
├── archive/                   # 历史设计稿、早期原型与探索截图归档
├── taobi-src/                 # 第三方历史算法参考源码（见 THIRD_PARTY_NOTICES.md）
├── 奇门遁甲排盘验证基准.md     # 历史排盘对照样本
├── LICENSE                    # 本项目自有代码开源协议（MIT）
├── CONTRIBUTING.md            # 贡献指南
└── THIRD_PARTY_NOTICES.md     # 第三方代码与资料授权说明
```

---

## 架构与文档

- [应用开发指引](qimen-website/README.md)
- [排盘引擎与部署说明](qimen-website/SHIJIA_INTEGRATION.md)
- [现行架构与首页选型](docs/architecture.md)
- [资料与授权登记](docs/source-register.md)
- [贡献指南](CONTRIBUTING.md)

---

## 开源协议与资料声明

本项目自有源码采用 [MIT License](LICENSE) 开源许可。第三方源码（包括 `taobi-src/`）、案例库、图片及其他外部资料各自遵循其原授权，详见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。
