## 改动说明

<!-- 简述本次 PR 解决的问题、改动动机与主要影响范围 -->

## 关联 Issue

Closes #

## 改动类型

- [ ] 新功能（feat）
- [ ] 问题修复（fix）
- [ ] 架构重构 / 性能优化（refactor / perf）
- [ ] 排盘或断语规则校准
- [ ] 文档 / CI / 工程配置（docs / chore）

## 提交前自检

- [ ] `npm run verify:engine` 通过
- [ ] `npm run verify:lint` 与 `npm run build` 通过
- [ ] `npm run verify:qimen`、`verify:knowledge`、`verify:browser-modules` 通过
- [ ] `python3 -B -m unittest discover -s tests` 与 `python3 -B qimen_engine/selftest.py` 通过
- [ ] 如涉及界面改动，已在本地浏览器确认「宣纸」「玄青」双主题显示正常
