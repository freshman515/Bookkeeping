# Bookkeeping 升级实施计划

## 1. 文档目标

本文档把 `docs/upgrade-design.md` 拆解为可执行的开发计划，目标是指导 Bookkeeping 从当前 MVP 升级为更好用、更漂亮、更完整的本地记账软件。

本计划关注三件事：

1. 开发顺序：先做能立刻提升体验的基础，再扩展复杂功能。
2. 文件落点：每个阶段明确会新增或修改哪些模块。
3. 验收标准：每个阶段完成后必须能运行、能验证、能继续迭代。

## 2. 当前基线

当前项目已经具备：

| 模块 | 当前状态 |
|---|---|
| 项目骨架 | Vue3 + TypeScript + Vite 已完成 |
| 路由 | 首页、看板、明细、分类、账户、设置已完成 |
| 状态管理 | Pinia store 已完成基础数据加载 |
| 本地存储 | Dexie + IndexedDB 已完成 |
| 账单操作 | 新增、编辑、删除已完成 |
| 图表 | 月度趋势图、分类占比图已完成基础版 |
| UI | 基础布局、按钮、统计卡、表格已完成 |
| 测试 | 工具函数测试已存在 |

当前主要问题：

1. 首页记账效率还不够高。
2. 页面视觉仍偏基础工程版本。
3. 编辑删除还使用页面内表单和原生确认框。
4. 分类、账户、设置页只是展示，不是完整管理页。
5. 没有年看板、日看板、预算、备份恢复。

## 3. 总体实施原则

### 3.1 优先级原则

先做高频体验，再做低频功能。

优先级：

1. 首页快速记账。
2. 全局视觉和基础组件。
3. 明细页编辑、筛选、删除。
4. 月看板增强。
5. 分类、账户维护。
6. 年看板、日看板。
7. 预算。
8. 数据导入导出。

### 3.2 工程原则

1. 不一次性大重构目录。
2. 不引入大型 UI 框架。
3. 基础组件自研，保持视觉可控。
4. 每个阶段都要保证 `npm run build` 通过。
5. 涉及统计和数据转换的逻辑必须补测试。
6. IndexedDB schema 变更必须写迁移策略。
7. 不破坏当前已有账单数据。

### 3.3 视觉原则

1. 主色从当前蓝色调整为青绿色。
2. 支出、收入、还款、转账颜色保持稳定。
3. 页面不做营销式 Hero。
4. 卡片不套卡片。
5. 表格和面板保持清爽克制。
6. 移动端优先保证记账和查账顺手。

## 4. 阶段总览

| 阶段 | 名称 | 目标 | 预计改动级别 |
|---|---|---|---|
| U1 | 视觉系统与基础组件升级 | 页面更好看，交互组件更完整 | 中 |
| U2 | 首页快速记账升级 | 记账更快，连续记账更顺 | 中 |
| U3 | 明细页体验升级 | 查账、编辑、删除更舒服 | 中 |
| U4 | 月看板增强 | 月度分析更清楚 | 中 |
| U5 | 分类账户管理 | 支持用户维护分类和账户 | 中 |
| U6 | 年看板与日看板 | 补齐时间维度 | 大 |
| U7 | 预算系统 | 判断是否超支 | 大 |
| U8 | 数据中心 | 导出、导入、恢复、清理 | 大 |
| U9 | 移动端深度优化 | 小屏体验接近原生工具 | 中 |
| U10 | 测试与性能优化 | 更稳、更快、更可维护 | 中 |

推荐先完成 U1-U4，再进入 U5-U8。

## 5. U1 视觉系统与基础组件升级

## 5.1 阶段目标

让当前所有页面立刻变得更统一、更精致，为后续功能提供稳定组件基础。

完成后应该达到：

1. 首页、看板、明细、分类、账户、设置视觉风格统一。
2. 主操作色调整为青绿色。
3. 按钮、输入框、面板、统计卡、表格状态更完整。
4. 后续编辑、删除、导入导出能使用统一 Modal、Drawer、Toast。

## 5.2 任务清单

| 编号 | 任务 | 说明 |
|---|---|---|
| U1.1 | 重构 CSS tokens | 调整颜色、间距、阴影、圆角 |
| U1.2 | 优化全局样式 | body、标题、面板、表单基础状态 |
| U1.3 | 升级 BaseButton | 支持 size、loading、icon-only、danger、ghost |
| U1.4 | 新增 BaseInput | 统一输入框、错误、前缀后缀 |
| U1.5 | 新增 BaseSelect | 统一下拉样式 |
| U1.6 | 新增 BaseModal | 替代原生 confirm |
| U1.7 | 新增 BaseDrawer | 桌面端编辑抽屉 |
| U1.8 | 新增 BaseToast | 保存、删除、导入导出反馈 |
| U1.9 | 升级 StatCard | 增加趋势、说明、图标、强调态 |
| U1.10 | 升级 TransactionTable 视觉 | hover、操作按钮、金额对齐 |

## 5.3 文件清单

预计修改：

```text
src/styles/tokens.css
src/styles/base.css
src/components/base/BaseButton.vue
src/components/base/StatCard.vue
src/components/table/TransactionTable.vue
src/components/layout/AppLayout.vue
src/components/layout/SidebarNav.vue
```

预计新增：

```text
src/components/base/BaseInput.vue
src/components/base/BaseSelect.vue
src/components/base/BaseTextarea.vue
src/components/base/BaseSegmented.vue
src/components/feedback/BaseModal.vue
src/components/feedback/BaseDrawer.vue
src/components/feedback/BaseToast.vue
src/stores/uiStore.ts
```

## 5.4 实施顺序

1. 先改 tokens，不碰业务逻辑。
2. 再改 BaseButton、StatCard、表格。
3. 新增 BaseInput、BaseSelect，但先不大范围替换。
4. 新增 Modal、Drawer、Toast。
5. 在首页和明细页小范围接入 Toast 和 Modal。

## 5.5 验收标准

1. `npm run build` 通过。
2. `npm run test` 通过。
3. 首页、看板、明细、分类、账户、设置都能打开。
4. 桌面端无明显错位。
5. 移动端无整页横向滚动。
6. 删除确认不再使用原生 confirm。
7. 保存账单有 toast 反馈。

## 5.6 风险

| 风险 | 处理 |
|---|---|
| 一次替换太多表单控件导致 bug | 基础组件先新增，再逐步替换 |
| 视觉调整影响图表尺寸 | 每次调整后检查看板 |
| Toast/Modal 状态散乱 | 使用 `uiStore` 集中管理 |

## 6. U2 首页快速记账升级

## 6.1 阶段目标

把首页从“基础表单”升级为“金额优先的快速记账工作台”。

完成后用户应该可以：

1. 打开首页直接输入金额。
2. 快速点分类和账户。
3. 保存后继续录下一笔。
4. 通过模板减少重复输入。
5. 一眼看到今天和本月状态。

## 6.2 任务清单

| 编号 | 任务 | 说明 |
|---|---|---|
| U2.1 | 重做 QuickTransactionForm 布局 | 金额优先 |
| U2.2 | 增加 CategoryQuickPicker | 快捷分类按钮 |
| U2.3 | 增加 AccountQuickPicker | 快捷账户按钮 |
| U2.4 | 增加保存并继续 | 连续记账 |
| U2.5 | 增加金额表达式解析 | 支持 `12+8.5` |
| U2.6 | 增加项目历史建议 | 按分类推荐项目 |
| U2.7 | 增加常用账单模板 | 点击填入，双击保存 |
| U2.8 | 增加今日概览 | 今日支出、收入、笔数 |
| U2.9 | 最近记录新增高亮 | 保存后新记录短暂高亮 |
| U2.10 | 首页移动端优化 | 单列、按钮更大 |

## 6.3 文件清单

预计修改：

```text
src/features/home/HomePage.vue
src/features/transactions/QuickTransactionForm.vue
src/stores/bookkeepingStore.ts
src/services/analytics/summary.ts
src/types/transaction.ts
```

预计新增：

```text
src/features/transactions/CategoryQuickPicker.vue
src/features/transactions/AccountQuickPicker.vue
src/features/transactions/AmountInput.vue
src/features/transactions/TemplateStrip.vue
src/features/home/TodaySummaryPanel.vue
src/features/home/MonthProgressPanel.vue
src/services/repositories/templateRepository.ts
src/types/template.ts
src/utils/amountExpression.ts
src/utils/amountExpression.test.ts
```

## 6.4 数据调整

新增 `TransactionTemplate`：

```ts
interface TransactionTemplate {
  id: string
  name: string
  type: TransactionType
  categoryId: string
  item: string
  amount?: number
  accountId: string
  note: string
  useCount: number
  lastUsedAt?: string
  createdAt: string
  updatedAt: string
}
```

Dexie schema 需要升级：

```ts
this.version(2).stores({
  templates: 'id, type, categoryId, accountId, useCount, lastUsedAt',
})
```

## 6.5 实施顺序

1. 先写金额表达式工具和测试。
2. 新增模板类型和 repository。
3. 升级 Dexie schema。
4. 新增分类、账户快捷选择组件。
5. 重做 QuickTransactionForm。
6. 首页接入今日概览和模板。
7. 手动验证连续记账。

## 6.6 验收标准

1. 输入金额和项目后可以保存。
2. 保存后分类和账户保留，金额和项目清空。
3. `12+8.5` 可以保存为 `20.50`。
4. 分类按钮可切换分类。
5. 账户按钮可切换账户。
6. 最近记录新增项有高亮。
7. 移动端首页没有横向滚动。
8. `npm run build` 和 `npm run test` 通过。

## 7. U3 明细页体验升级

## 7.1 阶段目标

让明细页真正适合查账、改账和整理账单。

完成后用户应该可以：

1. 快速搜索账单。
2. 使用快捷筛选查看本月、上月、今天、最近 7 天。
3. 看到筛选结果汇总。
4. 用抽屉编辑账单。
5. 用统一确认弹窗删除账单。
6. 移动端使用卡片流查看账单。

## 7.2 任务清单

| 编号 | 任务 | 说明 |
|---|---|---|
| U3.1 | 拆分 TransactionFilterBar | 筛选逻辑组件化 |
| U3.2 | 增加快捷筛选 chips | 今天、本月、上月、最近 7 天 |
| U3.3 | 增加筛选汇总条 | 笔数、支出、收入、净流入 |
| U3.4 | 表格排序 | 日期、金额、分类、账户 |
| U3.5 | 编辑改为 Drawer | 不再页面内插入编辑表单 |
| U3.6 | 删除改为 Modal | 统一视觉 |
| U3.7 | 增加复制账单 | 复制到快速表单或直接创建 |
| U3.8 | 移动端卡片列表 | 替代表格横向滚动 |
| U3.9 | 增加空状态优化 | 不同筛选条件下不同文案 |

## 7.3 文件清单

预计修改：

```text
src/features/transactions/TransactionListPage.vue
src/components/table/TransactionTable.vue
src/stores/bookkeepingStore.ts
src/services/repositories/transactionRepository.ts
src/services/analytics/summary.ts
```

预计新增：

```text
src/features/transactions/TransactionFilterBar.vue
src/features/transactions/TransactionSummaryBar.vue
src/features/transactions/TransactionEditorDrawer.vue
src/features/transactions/TransactionCardList.vue
src/features/transactions/DeleteTransactionModal.vue
src/utils/filterPresets.ts
```

## 7.4 验收标准

1. 明细页筛选后列表正确。
2. 筛选汇总与表格数据一致。
3. 编辑账单通过抽屉完成。
4. 删除弹窗显示账单摘要。
5. 删除后有 toast。
6. 移动端使用卡片列表。
7. 筛选条件不会因为编辑而丢失。

## 8. U4 月看板增强

## 8.1 阶段目标

把月看板从“基础图表”升级为“本月花费分析中心”。

完成后用户应该能清楚知道：

1. 本月花了多少钱。
2. 哪个分类最多。
3. 哪几天花得多。
4. 哪个账户用得多。
5. 是否接近预算。

## 8.2 任务清单

| 编号 | 任务 | 说明 |
|---|---|---|
| U4.1 | 月度指标扩展 | 日均支出、最大单笔、剩余日均 |
| U4.2 | 趋势图改造 | 支出柱状 + 收入折线 |
| U4.3 | 分类排行 | 饼图旁边增加排行 |
| U4.4 | 账户排行 | 统计本月账户支出 |
| U4.5 | 月度明细摘要 | 最大单笔、最近大额 |
| U4.6 | 图表点击跳转 | 点击日期进入日看板或筛选明细 |
| U4.7 | 空状态优化 | 分图表空状态 |

## 8.3 文件清单

预计修改：

```text
src/features/dashboard/MonthDashboardPage.vue
src/components/charts/DailyTrendChart.vue
src/components/charts/CategoryPieChart.vue
src/services/analytics/summary.ts
```

预计新增：

```text
src/features/dashboard/month/MonthMetricGrid.vue
src/features/dashboard/month/CategoryRankList.vue
src/features/dashboard/month/AccountRankList.vue
src/features/dashboard/month/MonthInsightPanel.vue
src/components/charts/MonthlyFlowChart.vue
src/services/analytics/monthSummary.ts
src/services/analytics/monthSummary.test.ts
```

## 8.4 验收标准

1. 月看板有关键指标、趋势、分类、账户四类信息。
2. 图表 tooltip 显示金额和笔数。
3. 分类排行金额与分类占比一致。
4. 无数据时不显示空图表。
5. 移动端图表不压缩文字到不可读。

## 9. U5 分类账户管理

## 9.1 阶段目标

让用户可以维护自己的分类和账户，而不是只能使用默认项。

## 9.2 任务清单

| 编号 | 任务 | 说明 |
|---|---|---|
| U5.1 | 分类列表增强 | 金额、笔数、快捷显示状态 |
| U5.2 | 分类新增编辑 | 名称、类型、颜色、图标、预算 |
| U5.3 | 分类归档 | 已有关联账单不能硬删 |
| U5.4 | 分类排序 | 影响快速记账展示顺序 |
| U5.5 | 账户列表增强 | 本月支出、收入、笔数 |
| U5.6 | 账户新增编辑 | 名称、颜色、默认账户 |
| U5.7 | 账户归档 | 历史账单仍显示 |

## 9.3 文件清单

预计修改：

```text
src/features/categories/CategoryPage.vue
src/features/accounts/AccountPage.vue
src/types/category.ts
src/types/account.ts
src/services/repositories/categoryRepository.ts
src/services/repositories/accountRepository.ts
src/services/db/database.ts
src/services/db/seed.ts
```

预计新增：

```text
src/features/categories/CategoryEditorDrawer.vue
src/features/categories/CategoryCard.vue
src/features/categories/CategoryTypeTabs.vue
src/features/accounts/AccountEditorDrawer.vue
src/features/accounts/AccountCard.vue
src/services/analytics/categoryUsage.ts
src/services/analytics/accountUsage.ts
```

## 9.4 Dexie schema 调整

分类增加：

```ts
monthlyBudget?: number
showInQuickEntry: boolean
```

账户增加：

```ts
isDefault: boolean
```

需要 version 迁移，给旧数据补默认值。

## 9.5 验收标准

1. 可以新增分类。
2. 可以编辑分类名称、颜色、图标。
3. 可以归档分类，历史账单仍显示。
4. 可以新增账户。
5. 可以设置默认账户。
6. 快速记账使用默认账户。
7. 分类排序影响首页快捷分类顺序。

## 10. U6 年看板与日看板

## 10.1 阶段目标

补齐年、月、日三个核心时间维度。

## 10.2 年看板任务

| 编号 | 任务 | 说明 |
|---|---|---|
| U6.1 | 新增 YearDashboardPage | 年度页面 |
| U6.2 | 年度指标 | 年支出、收入、净流入、月均 |
| U6.3 | 月度趋势图 | 12 个月趋势 |
| U6.4 | 月度对比表 | 每月汇总 |
| U6.5 | 年度分类排行 | 全年分类 |
| U6.6 | 日历热力图 | 每天支出强度 |

## 10.3 日看板任务

| 编号 | 任务 | 说明 |
|---|---|---|
| U6.7 | 新增 DayDashboardPage | 某天详情 |
| U6.8 | 当日指标 | 支出、收入、笔数、最大单笔 |
| U6.9 | 时间线账单 | 按时间或创建时间排序 |
| U6.10 | 当日分类小结 | 当天分类占比 |
| U6.11 | 快速补记 | 在日看板直接补账 |

## 10.4 文件清单

预计修改：

```text
src/app/router.ts
src/components/layout/SidebarNav.vue
src/types/transaction.ts
src/services/analytics/summary.ts
```

预计新增：

```text
src/features/dashboard/year/YearDashboardPage.vue
src/features/dashboard/year/YearMetricGrid.vue
src/features/dashboard/year/MonthCompareTable.vue
src/features/dashboard/day/DayDashboardPage.vue
src/features/dashboard/day/DayTimeline.vue
src/components/charts/YearFlowChart.vue
src/components/charts/YearHeatmapChart.vue
src/services/analytics/yearSummary.ts
src/services/analytics/daySummary.ts
src/services/analytics/yearSummary.test.ts
src/services/analytics/daySummary.test.ts
```

## 10.5 验收标准

1. 年看板可以通过年份切换。
2. 月度趋势图能点击跳转月看板。
3. 日历热力图能点击跳转日看板。
4. 日看板能显示当天账单。
5. 日看板可以补记账单。

## 11. U7 预算系统

## 11.1 阶段目标

让用户知道本月是否超支、哪些分类接近预算。

## 11.2 任务清单

| 编号 | 任务 | 说明 |
|---|---|---|
| U7.1 | 新增预算类型 | Budget |
| U7.2 | 新增预算表 | Dexie schema |
| U7.3 | 新增预算 repository | CRUD |
| U7.4 | 新增 BudgetPage | 预算管理页 |
| U7.5 | 月总预算 | 设置和展示 |
| U7.6 | 分类预算 | 分类维度预算 |
| U7.7 | 预算进度组件 | 首页和月看板复用 |
| U7.8 | 超预算提示 | toast 或视觉提示 |

## 11.3 文件清单

预计新增：

```text
src/types/budget.ts
src/services/repositories/budgetRepository.ts
src/services/analytics/budgetSummary.ts
src/services/analytics/budgetSummary.test.ts
src/features/budgets/BudgetPage.vue
src/features/budgets/BudgetEditor.vue
src/features/budgets/BudgetProgressList.vue
src/components/base/BaseProgress.vue
```

预计修改：

```text
src/app/router.ts
src/components/layout/SidebarNav.vue
src/services/db/database.ts
src/features/home/HomePage.vue
src/features/dashboard/MonthDashboardPage.vue
```

## 11.4 验收标准

1. 可以设置月总预算。
2. 可以设置分类预算。
3. 首页能看到本月预算进度。
4. 月看板能看到分类预算使用率。
5. 超预算状态颜色明确。

## 12. U8 数据中心

## 12.1 阶段目标

保证本地软件的数据可控、可备份、可恢复。

## 12.2 任务清单

| 编号 | 任务 | 说明 |
|---|---|---|
| U8.1 | JSON 导出 | 导出全部数据 |
| U8.2 | JSON 导入 | 校验、预览、恢复 |
| U8.3 | CSV 导出 | 导出账单明细 |
| U8.4 | 导入前备份 | 防止覆盖出错 |
| U8.5 | 清空数据 | 二次确认 |
| U8.6 | 数据统计 | 账单数、分类数、账户数 |
| U8.7 | 数据版本 | 备份文件带版本号 |

## 12.3 文件清单

预计新增：

```text
src/features/data/DataPage.vue
src/features/data/BackupPanel.vue
src/features/data/ImportPreviewModal.vue
src/features/data/DangerZone.vue
src/services/backup/exportJson.ts
src/services/backup/importJson.ts
src/services/backup/exportCsv.ts
src/services/backup/backupValidation.ts
src/services/backup/backupValidation.test.ts
src/types/backup.ts
```

预计修改：

```text
src/app/router.ts
src/components/layout/SidebarNav.vue
src/features/settings/SettingsPage.vue
```

## 12.4 验收标准

1. 导出的 JSON 可以重新导入。
2. 导入前显示预览。
3. 格式错误的文件不会写入数据库。
4. CSV 能用表格软件打开。
5. 清空数据必须二次确认。

## 13. U9 移动端深度优化

## 13.1 阶段目标

让移动端不只是“能打开”，而是适合真实快速记账。

## 13.2 任务清单

| 编号 | 任务 | 说明 |
|---|---|---|
| U9.1 | 移动端底部导航 | 记账、看板、明细、更多 |
| U9.2 | 首页表单单手操作优化 | 控件高度、顺序 |
| U9.3 | 明细卡片流 | 替代表格 |
| U9.4 | 编辑底部弹层 | 替代抽屉 |
| U9.5 | 图表高度适配 | 不挤压文本 |
| U9.6 | 移动端更多页 | 分类、账户、预算、数据、设置入口 |

## 13.3 文件清单

预计新增：

```text
src/components/layout/BottomNav.vue
src/features/more/MorePage.vue
src/components/feedback/BaseSheet.vue
```

预计修改：

```text
src/components/layout/AppLayout.vue
src/components/layout/SidebarNav.vue
src/app/router.ts
src/features/transactions/TransactionCardList.vue
src/features/transactions/TransactionEditorDrawer.vue
```

## 13.4 验收标准

1. 390px 宽度下没有整页横向滚动。
2. 底部导航可访问主要页面。
3. 首页可以单列完成记账。
4. 明细页卡片可编辑和删除。
5. 弹层按钮不被屏幕底部遮挡。

## 14. U10 测试与性能优化

## 14.1 阶段目标

保证升级后功能稳定，首包和图表性能可接受。

## 14.2 任务清单

| 编号 | 任务 | 说明 |
|---|---|---|
| U10.1 | analytics 单元测试 | 年、月、日、预算 |
| U10.2 | repository 测试 | Dexie 可用 fake-indexeddb |
| U10.3 | 表单校验测试 | 金额、必填、类型 |
| U10.4 | 路由懒加载 | 降低首包 |
| U10.5 | ECharts 按需加载 | 降低首包 |
| U10.6 | 大量数据性能检查 | 5000 笔账单 |
| U10.7 | 手动验收脚本 | 每次版本检查 |

## 14.3 文件清单

预计修改：

```text
src/app/router.ts
src/components/charts/*.vue
vite.config.ts
vitest.config.ts
```

预计新增：

```text
src/test/factories/transactionFactory.ts
src/test/setup.ts
docs/manual-test-checklist.md
```

## 14.4 验收标准

1. `npm run test` 通过。
2. `npm run build` 通过。
3. 首包警告得到处理或有明确记录。
4. 5000 笔账单下明细页可用。
5. 手动验收清单覆盖新增、编辑、删除、筛选、看板、导入导出。

## 15. 推荐开发顺序

建议实际执行顺序：

1. U1.1-U1.10：视觉系统和基础组件。
2. U2.1-U2.6：快速记账重做，不先做模板。
3. U3.1-U3.6：明细页编辑删除升级。
4. U4.1-U4.5：月看板增强。
5. U2.7：常用模板。
6. U5：分类账户管理。
7. U7：预算。
8. U6：年看板和日看板。
9. U8：数据中心。
10. U9-U10：移动端深度优化和性能测试。

这样排序的原因：

1. U1 是所有后续页面的基础。
2. U2 和 U3 是用户每天最高频功能。
3. U4 能提升“看账”的核心价值。
4. 模板、预算、年日看板重要，但可以在基础体验稳定后开发。
5. 数据中心要谨慎做，最好等数据模型稳定后再做。

## 16. 每阶段通用验收流程

每个阶段完成后都执行：

```powershell
npm run test
npm run build
```

手动检查：

1. 首页能打开。
2. 能新增一笔账单。
3. 能编辑这笔账单。
4. 能删除这笔账单。
5. 看板统计跟账单一致。
6. 明细页筛选不报错。
7. 分类和账户页能打开。
8. 控制台无 error。
9. 390px 移动宽度无整页横向滚动。

## 17. 第一轮开发建议

下一轮正式编码建议只做 U1，不要同时做 U2。

第一轮开发范围：

1. `tokens.css` 主色和视觉变量升级。
2. `base.css` 全局布局细节升级。
3. `BaseButton` 升级。
4. 新增 `BaseInput`、`BaseSelect`、`BaseSegmented`。
5. 新增 `BaseToast` 和 `uiStore`。
6. 新增 `BaseModal`。
7. 删除账单改用 `BaseModal`。
8. 保存账单增加 Toast。
9. 分类页、账户页卡片视觉优化。

第一轮不做：

1. 不做年看板。
2. 不做预算。
3. 不做导入导出。
4. 不改 Dexie schema。
5. 不做模板。

原因：

1. 先把基础交互和视觉打稳。
2. 避免数据迁移和 UI 重构同时发生。
3. 第一轮完成后，页面观感会立刻提升，后续开发也更顺。

