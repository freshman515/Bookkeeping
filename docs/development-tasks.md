# Bookkeeping 开发任务清单

## 1. 文档目标

本文档把 `detailed-design.md`、`mvp-implementation-plan.md`、`data-storage-design.md`、`ui-interaction-design.md` 拆解为可执行的开发任务。

任务拆分原则：

1. 每个任务都应有明确产出文件。
2. 每个任务都应有验收标准。
3. 优先数据层，再做表单和看板。
4. UI 实现必须遵循 `ui-interaction-design.md`。
5. 核心统计逻辑必须有测试。
6. 每个阶段完成后都要能运行和手动验证。

## 2. 总体阶段

| 阶段 | 名称 | 目标 |
|---|---|---|
| P0 | 项目初始化 | 项目能启动，基础路由可访问 |
| P1 | 基础类型与工具 | 完成类型、日期、金额、ID、校验工具 |
| P2 | IndexedDB 数据层 | 完成 Dexie、seed、repository |
| P3 | Store 与统计 | 完成 Pinia store 和 analytics |
| P4 | 基础 UI 系统 | 完成布局、基础组件、全局样式 |
| P5 | 首页快速记账 | 完成新增账单和最近账单 |
| P6 | 编辑删除复制 | 完成账单维护操作 |
| P7 | 月看板 | 完成图表和月度数据展示 |
| P8 | 账单明细 | 完成筛选、搜索、排序 |
| P9 | 分类账户管理 | 完成基础管理页 |
| P10 | 备份导入导出 | 完成 JSON 备份和恢复 |
| P11 | 测试与验收 | 完成核心测试和手动验收 |

## 3. P0 项目初始化

### P0.1 初始化 Vite 项目

目标：创建 Vue3 + TypeScript 项目。

建议命令：

```powershell
npm create vite@latest . -- --template vue-ts
```

产出：

```text
package.json
index.html
src/main.ts
src/App.vue
vite.config.ts
tsconfig.json
```

验收：

1. `npm install` 成功。
2. `npm run dev` 成功启动。
3. 浏览器能打开默认页面。
4. 控制台无启动错误。

### P0.2 安装核心依赖

目标：安装 MVP 必需依赖。

依赖：

```powershell
npm install vue-router pinia dexie dayjs echarts
npm install -D vitest @vue/test-utils jsdom
```

产出：

```text
package.json
package-lock.json
```

验收：

1. `package.json` 包含依赖。
2. `npm run dev` 仍可启动。
3. TypeScript 无依赖类型错误。

### P0.3 配置脚本

目标：统一开发、构建、测试命令。

修改：

```json
{
  "scripts": {
    "dev": "vite",
    "build": "vue-tsc -b && vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "test:watch": "vitest"
  }
}
```

验收：

1. `npm run dev` 可运行。
2. `npm run build` 可运行。
3. `npm run test` 可运行，即使暂时没有测试也不能报配置错误。

### P0.4 创建目录结构

目标：建立项目骨架。

新增目录：

```text
src/
  app/
  components/
    base/
    charts/
    layout/
    table/
  features/
    home/
    dashboard/
    transactions/
    categories/
    accounts/
    settings/
  services/
    db/
    repositories/
    analytics/
    backup/
  stores/
  types/
  utils/
  styles/
```

验收：

1. 目录存在。
2. 后续文件有明确归属，不把所有逻辑堆在 `App.vue`。

### P0.5 配置路由

目标：创建基础路由和页面占位。

新增文件：

```text
src/app/router.ts
src/features/home/HomePage.vue
src/features/dashboard/MonthDashboardPage.vue
src/features/transactions/TransactionListPage.vue
src/features/categories/CategoryPage.vue
src/features/accounts/AccountPage.vue
src/features/settings/SettingsPage.vue
```

路由：

```text
/
/dashboard/month
/transactions
/categories
/accounts
/settings
```

验收：

1. 每个路由能访问。
2. 直接刷新路由页面不报错。
3. 页面显示对应标题。

### P0.6 配置 Pinia

目标：应用启用 Pinia。

修改：

```text
src/main.ts
```

验收：

1. Pinia 已挂载。
2. 后续 store 可以正常使用。

## 4. P1 基础类型与工具

### P1.1 定义账单类型

新增文件：

```text
src/types/transaction.ts
```

内容：

1. `TransactionType`
2. `Transaction`
3. `CreateTransactionInput`
4. `UpdateTransactionInput`
5. `TransactionFilters`
6. `DailySummary`
7. `CategorySummary`
8. `AccountSummary`

验收：

1. 类型与 `data-storage-design.md` 一致。
2. 其他文件可以从该文件导入类型。

### P1.2 定义分类类型

新增文件：

```text
src/types/category.ts
```

内容：

1. `Category`
2. `CreateCategoryInput`
3. `UpdateCategoryInput`

验收：

1. 字段包含 `id`、`type`、`name`、`color`、`sortOrder`、`isArchived`。
2. 类型引用 `TransactionType`。

### P1.3 定义账户类型

新增文件：

```text
src/types/account.ts
```

内容：

1. `AccountType`
2. `Account`
3. `CreateAccountInput`
4. `UpdateAccountInput`

验收：

1. 支持 `cash`、`bank`、`wallet`、`credit`。
2. 包含 `initialBalance`。

### P1.4 定义设置类型

新增文件：

```text
src/types/settings.ts
```

内容：

1. `AppSettings`
2. `SettingRecord<T>`

验收：

1. 支持 `currency`、`theme`、`defaultAccountId`、`defaultCategoryId`。

### P1.5 ID 工具

新增文件：

```text
src/utils/id.ts
```

函数：

```ts
createId(prefix: string, now?: Date): string
```

验收：

1. ID 带 prefix。
2. 同一时间多次调用不应重复。
3. 添加单元测试。

### P1.6 日期工具

新增文件：

```text
src/utils/date.ts
```

函数：

```ts
today(): string
nowIso(): string
isDateText(value: string): boolean
getMonthText(date: string): string
getDateRangeForMonth(month: string): { startDate: string; endDate: string }
getDateRangeForYear(year: string): { startDate: string; endDate: string }
```

验收：

1. 月份范围正确处理大小月。
2. 闰年 2 月正确。
3. 添加单元测试。

### P1.7 金额工具

新增文件：

```text
src/utils/money.ts
```

函数：

```ts
normalizeAmount(value: unknown): number
formatMoney(value: number): string
isValidAmount(value: unknown): boolean
```

验收：

1. `18` 显示为 `18.00`。
2. `18.5` 显示为 `18.50`。
3. 非数字校验失败。
4. 小于等于 0 校验失败。

### P1.8 校验工具

新增文件：

```text
src/utils/validation.ts
```

内容：

```ts
export interface ValidationError {
  field: string
  message: string
}

export interface ValidationResult {
  valid: boolean
  errors: ValidationError[]
}
```

函数：

```ts
validateTransactionDraft(input): ValidationResult
validateCategoryDraft(input): ValidationResult
validateAccountDraft(input): ValidationResult
```

验收：

1. 缺金额返回字段级错误。
2. 缺分类返回字段级错误。
3. transfer 缺 targetAccountId 返回错误。
4. 添加单元测试。

## 5. P2 IndexedDB 数据层

### P2.1 创建 Dexie 数据库

新增文件：

```text
src/services/db/database.ts
```

内容：

1. `BookkeepingDatabase extends Dexie`
2. tables:
   - transactions
   - categories
   - accounts
   - settings
3. version 1 schema
4. export `db`

验收：

1. 应用启动时可打开 IndexedDB。
2. 浏览器 DevTools 能看到 `bookkeeping` 数据库。
3. schema 与文档一致。

### P2.2 默认数据 seed

新增文件：

```text
src/services/db/seed.ts
```

函数：

```ts
seedDefaultData(): Promise<void>
```

行为：

1. categories 为空时写入默认分类。
2. accounts 为空时写入默认账户。
3. settings 不存在时写入默认设置。

验收：

1. 首次启动有默认分类。
2. 首次启动有默认账户。
3. 重复调用不会重复插入。

### P2.3 CategoryRepository

新增文件：

```text
src/services/repositories/categoryRepository.ts
```

API：

```ts
create(input)
update(id, input)
archive(id)
restore(id)
getById(id)
list(type?, includeArchived?)
```

验收：

1. 可以新增分类。
2. 可以禁用分类。
3. 默认 list 不返回禁用分类。
4. includeArchived 为 true 时返回禁用分类。
5. 添加测试。

### P2.4 AccountRepository

新增文件：

```text
src/services/repositories/accountRepository.ts
```

API：

```ts
create(input)
update(id, input)
archive(id)
restore(id)
getById(id)
list(includeArchived?)
```

验收：

1. 可以新增账户。
2. 可以禁用账户。
3. 默认 list 不返回禁用账户。
4. 历史引用账户可通过 getById 读取。
5. 添加测试。

### P2.5 TransactionRepository

新增文件：

```text
src/services/repositories/transactionRepository.ts
```

API：

```ts
create(input)
update(id, input)
softDelete(id)
restore(id)
getById(id)
list(filters?)
listRecent(limit)
```

验收：

1. 可以新增账单。
2. 可以编辑账单。
3. softDelete 后默认 list 不返回。
4. restore 后默认 list 返回。
5. 日期范围筛选正确。
6. 类型、分类、账户筛选正确。
7. keyword 搜索 title 和 note。
8. 添加测试。

### P2.6 SettingsRepository

新增文件：

```text
src/services/repositories/settingsRepository.ts
```

API：

```ts
getAppSettings()
updateAppSettings(input)
```

验收：

1. 没有设置时返回默认设置。
2. 更新设置后刷新仍存在。

## 6. P3 Store 与统计

### P3.1 Transaction Analytics

新增文件：

```text
src/services/analytics/transactionAnalytics.ts
```

函数：

```ts
filterTransactions(transactions, filters)
sumExpense(transactions)
sumIncome(transactions)
sumNetOutflow(transactions)
groupByDate(transactions)
groupByCategory(transactions)
groupByAccount(transactions)
getRecentTransactions(transactions, limit)
buildMonthDashboard(transactions, categories, accounts, month)
```

验收：

1. expense 计入支出。
2. repayment 计入支出。
3. income 计入收入。
4. transfer 不计入收支。
5. deletedAt 不参与统计。
6. 分类统计金额正确。
7. 每日统计金额正确。
8. 添加单元测试。

### P3.2 Category Store

新增文件：

```text
src/stores/categoryStore.ts
```

状态：

1. `categories`
2. `loading`
3. `error`

actions：

1. `loadCategories`
2. `createCategory`
3. `updateCategory`
4. `archiveCategory`
5. `restoreCategory`

验收：

1. 页面可读取分类列表。
2. 禁用分类后列表刷新。

### P3.3 Account Store

新增文件：

```text
src/stores/accountStore.ts
```

actions：

1. `loadAccounts`
2. `createAccount`
3. `updateAccount`
4. `archiveAccount`
5. `restoreAccount`

验收：

1. 页面可读取账户列表。
2. 禁用账户后列表刷新。

### P3.4 Transaction Store

新增文件：

```text
src/stores/transactionStore.ts
```

状态：

1. `transactions`
2. `recentTransactions`
3. `filters`
4. `loading`
5. `error`
6. `lastDeletedTransaction`

actions：

1. `loadTransactions`
2. `loadRecentTransactions`
3. `createTransaction`
4. `updateTransaction`
5. `deleteTransaction`
6. `restoreLastDeleted`
7. `copyTransaction`
8. `setFilters`
9. `clearFilters`

验收：

1. 新增后 recent 刷新。
2. 编辑后列表刷新。
3. 删除后统计刷新。
4. 撤销后记录恢复。

### P3.5 Settings Store

新增文件：

```text
src/stores/settingsStore.ts
```

actions：

1. `loadSettings`
2. `updateSettings`

验收：

1. 默认账户和默认分类可读取。
2. 更新后刷新仍存在。

## 7. P4 基础 UI 系统

### P4.1 全局样式

新增文件：

```text
src/styles/tokens.css
src/styles/base.css
src/styles/utilities.css
```

内容：

1. CSS 变量。
2. 字体。
3. 背景色。
4. focus 样式。
5. 金额等宽数字。
6. 滚动条基础样式。

验收：

1. 全局视觉与 `ui-interaction-design.md` 一致。
2. 页面无默认浏览器丑样式。
3. focus 状态清晰。

### P4.2 AppLayout

新增文件：

```text
src/components/layout/AppLayout.vue
src/components/layout/SidebarNav.vue
```

功能：

1. 左侧导航。
2. 顶部栏。
3. 主内容区域。
4. active 路由高亮。

验收：

1. 导航能切换页面。
2. 当前页面高亮。
3. 桌面端布局稳定。
4. 移动端先可垂直显示，不崩坏。

### P4.3 BaseButton

新增文件：

```text
src/components/base/BaseButton.vue
```

props：

1. `variant`
2. `size`
3. `loading`
4. `disabled`

验收：

1. primary、secondary、ghost、danger 样式可用。
2. loading 时禁用点击。
3. danger 样式用于删除。

### P4.4 BaseInput

新增文件：

```text
src/components/base/BaseInput.vue
```

props：

1. `modelValue`
2. `label`
3. `error`
4. `type`
5. `placeholder`

验收：

1. label 和输入框关联。
2. error 显示在输入框下方。
3. focus 样式正确。

### P4.5 BaseSelect

新增文件：

```text
src/components/base/BaseSelect.vue
```

MVP 可先实现原生 select 包装，后续再升级 searchable select。

验收：

1. 可以选择分类和账户。
2. 支持错误状态。

### P4.6 BaseModal

新增文件：

```text
src/components/base/BaseModal.vue
```

功能：

1. 标题。
2. 内容。
3. 底部操作。
4. Esc 关闭。
5. focus 管理。

验收：

1. 删除确认可复用。
2. 点击取消关闭。
3. danger 操作样式正确。

### P4.7 BaseDrawer

新增文件：

```text
src/components/base/BaseDrawer.vue
```

用途：编辑账单。

验收：

1. 右侧滑出。
2. 保存按钮固定底部。
3. 小屏宽度 100%。

### P4.8 Toast

新增文件：

```text
src/components/base/AppToast.vue
src/stores/toastStore.ts
```

功能：

1. success。
2. error。
3. action 按钮，例如撤销。

验收：

1. 删除后显示撤销。
2. 5 秒后自动消失。

## 8. P5 首页快速记账

### P5.1 HomePage 布局

文件：

```text
src/features/home/HomePage.vue
```

布局：

1. 左侧快速记账。
2. 右侧今日概览、本月概览、最近账单。

验收：

1. 桌面端左右布局。
2. 小屏单列布局。
3. 第一屏能看到快速记账。

### P5.2 QuickTransactionForm

文件：

```text
src/features/home/QuickTransactionForm.vue
```

字段：

1. amount
2. type
3. date
4. categoryId
5. accountId
6. targetAccountId
7. title
8. note

交互：

1. 默认今天。
2. 默认支出。
3. 金额输入最醒目。
4. Enter 保存。
5. 保存后清空金额、项目、备注。

验收：

1. 可以新增支出。
2. 可以新增收入。
3. 可以新增还款。
4. 可以新增转账。
5. 校验错误显示在字段下方。

### P5.3 分类快捷按钮

文件：

```text
src/features/home/CategoryQuickButtons.vue
```

功能：

1. 根据 type 显示分类。
2. 点击设置 categoryId。
3. 当前分类高亮。

验收：

1. 切换类型后分类列表变化。
2. 禁用分类不显示。

### P5.4 首页概览

文件：

```text
src/features/home/HomeOverview.vue
```

展示：

1. 今日支出。
2. 今日收入。
3. 今日净流出。
4. 本月支出。
5. 本月收入。

验收：

1. 新增账单后数字更新。
2. 删除账单后数字更新。

### P5.5 最近账单

文件：

```text
src/features/home/RecentTransactions.vue
```

功能：

1. 展示最近 20 条。
2. 行内编辑。
3. 删除。
4. 复制。

验收：

1. 新增后记录出现在第一行。
2. 刷新后记录仍存在。

## 9. P6 编辑、删除、复制

### P6.1 TransactionEditor

文件：

```text
src/features/transactions/TransactionEditor.vue
```

形式：右侧 Drawer。

功能：

1. 编辑字段。
2. 保存。
3. 取消。
4. 未保存关闭确认。

验收：

1. 点击编辑打开原数据。
2. 修改金额后看板同步。
3. Esc 可关闭。

### P6.2 删除确认

文件：

```text
src/features/transactions/DeleteTransactionDialog.vue
```

功能：

1. 显示日期、分类、标题、金额。
2. 确认删除。
3. 取消。

验收：

1. 删除前必须确认。
2. 删除成功后 toast 出现。
3. 点击撤销恢复。

### P6.3 复制账单

实现位置：

```text
src/stores/transactionStore.ts
src/features/transactions/TransactionEditor.vue
```

规则：

1. 复制原账单。
2. 日期默认今天。
3. 打开编辑抽屉让用户确认。
4. 保存后成为新账单。

验收：

1. 原账单不变。
2. 新账单有新 ID。
3. 新账单日期默认今天。

## 10. P7 月看板

### P7.1 MonthDashboardPage

文件：

```text
src/features/dashboard/MonthDashboardPage.vue
```

内容：

1. 月份选择。
2. 指标卡片。
3. 每日支出图。
4. 分类支出排行。
5. 账户支出排行。
6. 本月账单表格。

验收：

1. 切换月份后全部模块刷新。
2. 空月份显示空状态。

### P7.2 MonthOverviewCards

文件：

```text
src/features/dashboard/MonthOverviewCards.vue
```

指标：

1. 本月支出。
2. 本月收入。
3. 净流出。
4. 日均支出。
5. 最大单笔。

验收：

1. 数字格式正确。
2. 小数保留两位。
3. 金额对齐。

### P7.3 ChartContainer

文件：

```text
src/components/charts/ChartContainer.vue
```

功能：

1. 标题。
2. 副标题。
3. loading。
4. empty。
5. error。

验收：

1. 无数据时不显示空白图表。
2. loading 状态稳定。

### P7.4 DailyExpenseBarChart

文件：

```text
src/components/charts/DailyExpenseBarChart.vue
```

功能：

1. 展示每日支出。
2. hover tooltip。
3. 点击日期跳转明细页。

验收：

1. 图表金额与明细一致。
2. 点击日期带筛选参数。

### P7.5 CategoryExpenseBarChart

文件：

```text
src/components/charts/CategoryExpenseBarChart.vue
```

功能：

1. 横向排行。
2. 分类颜色点。
3. 金额和占比。
4. 点击分类跳转明细。

验收：

1. 按金额降序。
2. 占比正确。

### P7.6 AccountExpenseRank

文件：

```text
src/features/dashboard/AccountExpenseRank.vue
```

功能：

1. 账户排行。
2. 支出金额。
3. 占比。

验收：

1. 禁用账户历史账单仍能显示账户名。

## 11. P8 账单明细

### P8.1 TransactionListPage

文件：

```text
src/features/transactions/TransactionListPage.vue
```

内容：

1. 筛选区。
2. 批量操作条。
3. 表格。
4. 编辑抽屉。

验收：

1. 页面可加载全部账单。
2. 没有账单时显示空状态。

### P8.2 TransactionFilters

文件：

```text
src/features/transactions/TransactionFilters.vue
```

筛选项：

1. 日期范围。
2. 类型。
3. 分类。
4. 账户。
5. 金额范围。
6. 关键词。

验收：

1. 每个筛选项都能影响表格。
2. 清空筛选恢复全部数据。
3. URL query 可选，MVP 可先不做。

### P8.3 TransactionTable

文件：

```text
src/components/table/TransactionTable.vue
```

列：

1. 日期。
2. 类型。
3. 分类。
4. 项目。
5. 金额。
6. 账户。
7. 备注。
8. 操作。

验收：

1. 金额右对齐。
2. 操作列 sticky right。
3. 表头 sticky top。
4. 行 hover 正常。
5. 支持编辑、删除、复制事件。

## 12. P9 分类和账户管理

### P9.1 CategoryPage

文件：

```text
src/features/categories/CategoryPage.vue
```

功能：

1. 按 type 分组展示分类。
2. 新增分类。
3. 编辑分类。
4. 禁用分类。
5. 恢复分类。

验收：

1. 新增后快速记账可选择。
2. 禁用后新账单不可选择。
3. 历史账单仍显示名称。

### P9.2 CategoryEditor

文件：

```text
src/features/categories/CategoryEditor.vue
```

字段：

1. name。
2. type。
3. color。
4. sortOrder。

验收：

1. name 必填。
2. color 必填。
3. 保存后列表刷新。

### P9.3 AccountPage

文件：

```text
src/features/accounts/AccountPage.vue
```

功能：

1. 账户列表。
2. 新增账户。
3. 编辑账户。
4. 禁用账户。
5. 恢复账户。

验收：

1. 新增后快速记账可选择。
2. 禁用后新账单不可选择。
3. 历史账单仍显示名称。

### P9.4 AccountEditor

文件：

```text
src/features/accounts/AccountEditor.vue
```

字段：

1. name。
2. type。
3. color。
4. initialBalance。

验收：

1. name 必填。
2. type 必填。
3. 保存后列表刷新。

## 13. P10 设置与备份

### P10.1 SettingsPage

文件：

```text
src/features/settings/SettingsPage.vue
```

模块：

1. 基础设置。
2. 默认账户。
3. 默认分类。
4. 备份导出。
5. 备份导入。

验收：

1. 默认账户可修改。
2. 默认分类可修改。
3. 修改后快速记账使用新默认值。

### P10.2 BackupService

文件：

```text
src/services/backup/backupService.ts
```

函数：

```ts
exportBackup(): Promise<BackupFile>
downloadBackup(): Promise<void>
validateBackup(input: unknown): ValidationResult
importBackup(file: BackupFile): Promise<void>
```

验收：

1. 导出 JSON 结构符合文档。
2. 导入合法 JSON 成功。
3. 导入非法 JSON 不改动现有数据。
4. 导入前有确认。

### P10.3 BackupPanel

文件：

```text
src/features/settings/BackupPanel.vue
```

功能：

1. 导出按钮。
2. 文件选择。
3. 导入预览。
4. 覆盖风险确认。

验收：

1. 点击导出下载文件。
2. 选择非法文件显示错误。
3. 选择合法文件显示数量预览。

## 14. P11 测试与质量

### P11.1 Vitest 配置

文件：

```text
vitest.config.ts
```

要求：

1. jsdom 环境。
2. 支持 TypeScript。
3. 支持 Vue Test Utils。

验收：

1. `npm run test` 可运行。

### P11.2 工具函数测试

测试文件：

```text
src/utils/id.test.ts
src/utils/date.test.ts
src/utils/money.test.ts
src/utils/validation.test.ts
```

验收：

1. 日期范围。
2. 金额格式化。
3. 账单校验。
4. ID 生成。

### P11.3 Analytics 测试

测试文件：

```text
src/services/analytics/transactionAnalytics.test.ts
```

验收：

1. 支出统计。
2. 收入统计。
3. 转账不计入。
4. 分类分组。
5. 日期分组。
6. 账户分组。

### P11.4 Repository 测试

测试文件：

```text
src/services/repositories/transactionRepository.test.ts
src/services/repositories/categoryRepository.test.ts
src/services/repositories/accountRepository.test.ts
```

验收：

1. CRUD。
2. 软删除。
3. 恢复。
4. 筛选。

### P11.5 手动验收

每次阶段完成后检查：

1. 页面能打开。
2. 控制台无错误。
3. 新增账单后刷新仍存在。
4. 编辑账单后统计同步。
5. 删除账单后统计同步。
6. 空数据状态正常。
7. 小数金额显示正确。
8. 导出导入不破坏数据。

## 15. 开发顺序细化

严格按此顺序执行：

1. P0.1 初始化 Vite 项目。
2. P0.2 安装依赖。
3. P0.3 配置脚本。
4. P0.4 创建目录。
5. P0.5 配置路由。
6. P0.6 配置 Pinia。
7. P1.1 - P1.8 类型和工具。
8. P2.1 - P2.6 数据层。
9. P3.1 analytics。
10. P3.2 - P3.5 store。
11. P4.1 全局样式。
12. P4.2 布局。
13. P4.3 - P4.8 基础组件。
14. P5 首页快速记账。
15. P6 编辑删除复制。
16. P7 月看板。
17. P8 账单明细。
18. P9 分类账户。
19. P10 备份。
20. P11 测试和验收。

## 16. MVP 完成标准

MVP 完成必须满足：

1. `npm run dev` 正常。
2. `npm run build` 正常。
3. `npm run test` 正常。
4. 可以新增支出、收入、还款、转账。
5. 可以编辑账单。
6. 可以删除并撤销账单。
7. 可以复制账单。
8. 可以查看月看板。
9. 月看板图表与表格金额一致。
10. 可以筛选账单。
11. 可以新增和禁用分类。
12. 可以新增和禁用账户。
13. 可以导出 JSON。
14. 可以从 JSON 恢复。
15. 刷新浏览器后数据仍存在。
16. 控制台无明显错误。

## 17. 非 MVP 任务池

以下任务不进入 MVP，但保留后续规划：

1. 年看板完整页面。
2. 日看板完整页面。
3. 预算管理。
4. 多账本。
5. 标签管理。
6. 周期账单。
7. WebDAV 同步。
8. Tauri 桌面端。
9. PWA。
10. 银行账单导入。
11. OCR。
12. 多币种。

## 18. 下一步

开发任务清单完成后，下一步可以开始真正初始化项目。

建议第一轮执行：

1. P0 项目初始化。
2. P1 基础类型与工具。
3. P2 数据层。

在 P2 完成之前，不建议先做复杂 UI 和图表。数据层稳定后，再进入快速记账和月看板开发。
