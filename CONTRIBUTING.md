# 贡献指南（Contributing）

感谢你关注并参与本项目。为保证排盘准确性与代码可维护性，提交 Issue 或 Pull Request 前请参考以下约定。

## 开发环境

- **Node.js**：>= 22（推荐与 CI 一致的 Node 24）
- **Python**：>= 3.12

```bash
cd qimen-website
npm install
npm run dev
```

## 修改 Python 引擎的注意事项

- `qimen-website/qimen_engine/` 与 `qimen-website/api/qimen.py` 是唯一真源。
- 修改后请运行 `npm run sync:engine`（或 `npm run dev` / `npm run build` 自动触发），并确保 `npm run verify:engine` 通过。
- 涉及排盘规则或断语文案修改时，需保证表述理性克制，不得使用恐吓性或宿命论措辞，不替代医疗、法律及投资决策。

## 提交 PR 前的本地检查清单

请确保以下命令全部通过后再提交 PR：

```bash
cd qimen-website
npm run verify:engine
npm run verify:lint
npm run verify:qimen
npm run verify:knowledge
npm run verify:browser-modules
npm run build
python3 -B -m unittest discover -s tests
python3 -B qimen_engine/selftest.py
```

## 分支与提交规范

- 建议从 `main` 切出功能分支（如 `feat/xxx`、`fix/xxx`、`refactor/xxx`）。
- Commit 标题建议采用 Conventional Commits 风格（如 `feat:`、`fix:`、`refactor:`、`docs:`、`chore:`）。
