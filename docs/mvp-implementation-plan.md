# Bookkeeping MVP 实施计划

## 1. 文档目标

本文档用于把 `detailed-design.md` 中的完整产品设计收敛为第一版可开发、可验证、可交付的 MVP 实施计划。

MVP 的目标不是一次性做完整记账系统，而是先做出一个每天能稳定使用的核心版本：

1. 能快速新增账单。
2. 数据刷新后仍然存在。
3. 能编辑和删除账单。
4. 能通过月看板看清本月花了多少、花在哪里、哪天花得多。
5. 能导出 JSON 备份，避免本地数据丢失后无法恢复。

## 2. MVP 产品范围

### 2.1 必须完成

| 模块 | 功能 |
|---|---|
| 项目基础 | Vue3 + TypeScript + Vite 项目、路由、Pinia、基础布局 |
| 本地数据 | IndexedDB + Dexie，本地保存账单、分类、账户、设置 |
| 快速记账 | 新增支出、收入、还款、转账 |
| 最近账单 | 展示最近账单，支持编辑、删除、复制 |
| 账单明细 | 表格展示、关键词搜索、日期筛选、分类筛选、账户筛选 |
| 月看板 | 月总览、每日支出图、分类支出图、账户支出排行、月账单表 |
| 分类基础 | 默认分类、分类列表、启用/禁用 |
| 账户基础 | 默认账户、账户列表、启用/禁用 |
| 数据备份 | JSON 导出、JSON 导入 |
| 基础测试 | 统计函数、仓储层、核心记账流程测试 |

### 2.2 暂不完成

| 功能 | 暂缓原因 |
|---|---|
| 云同步 | 会引入后端、账号、安全和冲突合并，超出 MVP |
| 多用户 | 当前目标是个人本地记账 |
| 多账本 | 第一版先固定一个个人账本 |
| OCR 识别 | 需要图像识别和复杂校验，后续再做 |
| 银行账单自动导入 | 银行格式不统一，先做 JSON 备份导入 |
| 多币种 | 当前默认人民币 |
| 复杂预算体系 | 第一版只预留数据模型，不做完整预算 |
| 桌面打包 | 先做浏览器本地 Web，稳定后再考虑 Tauri |
| 移动端深度适配 | 第一版保证可用，不追求完整移动端体验 |

## 3. 技术基线

| 类型 | MVP 方案 |
|---|---|
| 框架 | Vue 3 |
| 语言 | TypeScript |
| 构建 | Vite |
| 路由 | Vue Router |
| 状态管理 | Pinia |
| 本地数据库 | IndexedDB |
| IndexedDB 封装 | Dexie |
| 日期 | dayjs |
| 图表 | ECharts |
| 样式 | 自研 CSS，使用 CSS 变量 |
| 测试 | Vitest，必要时补 Playwright |

MVP 不引入大型 UI 组件库。原因是记账应用的控件复杂度可控，自研基础组件更容易控制信息密度、表格布局和长期维护成本。

## 4. MVP 信息架构

MVP 页面只保留第一版必须用到的部分：

```text
/
  首页工作台

/dashboard/month
  月看板

/transactions
  账单明细

/categories
  分类管理

/accounts
  账户管理

/settings
  设置与备份
```

年看板和日看板在详细设计中保留，但 MVP 第一轮不单独实现完整页面。MVP 中可以在月看板内提供每日趋势；年看板等月看板稳定后再扩展。

## 5. 数据模型落地范围

### 5.1 Transaction

MVP 使用完整账单模型，但部分字段先不做复杂交互。

```ts
export type TransactionType = 'expense' | 'income' | 'transfer' | 'repayment'

export interface Transaction {
  id: string
  type: TransactionType
  date: string
  amount: number
  categoryId: string
  accountId: string
  targetAccountId?: string
  title: string
  note?: string
  tags: string[]
  createdAt: string
  updatedAt: string
  deletedAt?: string
}
```

MVP 规则：

1. `amount` 只能为正数。
2. `date` 固定为 `YYYY-MM-DD`。
3. `expense`、`income`、`repayment` 必须有 `accountId`。
4. `transfer` 必须有 `accountId` 和 `targetAccountId`。
5. 删除使用 `deletedAt` 软删除。
6. `tags` 第一版可以保留字段，但 UI 可暂不做标签管理。

### 5.2 Category

MVP 必须支持默认分类和启用/禁用。

```ts
export interface Category {
  id: string
  type: TransactionType
  name: string
  color: string
  icon?: string
  sortOrder: number
  isArchived: boolean
  createdAt: string
  updatedAt: string
}
```

### 5.3 Account

MVP 必须支持默认账户和启用/禁用。

```ts
export type AccountType = 'cash' | 'bank' | 'wallet' | 'credit'

export interface Account {
  id: string
  name: string
  type: AccountType
  color: string
  initialBalance: number
  isArchived: boolean
  createdAt: string
  updatedAt: string
}
```

### 5.4 Settings

MVP 设置项：

| 设置 | 默认值 |
|---|---|
| currency | CNY |
| theme | light |
| defaultAccountId | 初始化后第一个账户 |
| defaultCategoryId | 初始化后第一个支出分类 |

## 6. IndexedDB MVP Schema

数据库名：`bookkeeping`

Dexie version 1：

```ts
db.version(1).stores({
  transactions: 'id, date, type, categoryId, accountId, createdAt, updatedAt, deletedAt',
  categories: 'id, type, sortOrder, isArchived',
  accounts: 'id, type, isArchived',
  settings: 'key'
})
```

MVP 不创建 `budgets` 表。预算模块后续进入第二阶段时再加 version 2 迁移。

## 7. 目录结构实施

第一轮落地目录：

```text
Bookkeeping/
  docs/
    detailed-design.md
    mvp-implementation-plan.md
  src/
    app/
      App.vue
      router.ts
    components/
      base/
        BaseButton.vue
        BaseInput.vue
        BaseSelect.vue
        BaseModal.vue
      charts/
        ChartContainer.vue
        DailyExpenseBarChart.vue
        CategoryExpenseBarChart.vue
      layout/
        AppLayout.vue
        SidebarNav.vue
      table/
        TransactionTable.vue
    features/
      home/
        HomePage.vue
        QuickTransactionForm.vue
        RecentTransactions.vue
      dashboard/
        MonthDashboardPage.vue
        MonthOverviewCards.vue
      transactions/
        TransactionListPage.vue
        TransactionFilters.vue
        TransactionEditor.vue
      categories/
        CategoryPage.vue
      accounts/
        AccountPage.vue
      settings/
        SettingsPage.vue
        BackupPanel.vue
    services/
      db/
        database.ts
        seed.ts
      repositories/
        transactionRepository.ts
        categoryRepository.ts
        accountRepository.ts
        settingsRepository.ts
      analytics/
        transactionAnalytics.ts
      backup/
        backupService.ts
    stores/
      transactionStore.ts
      categoryStore.ts
      accountStore.ts
      settingsStore.ts
    types/
      transaction.ts
      category.ts
      account.ts
      settings.ts
    utils/
      date.ts
      id.ts
      money.ts
      validation.ts
    main.ts
```

## 8. 开发里程碑

### 8.1 阶段 1：项目初始化

目标：项目能启动，页面骨架可访问。

任务：

1. 初始化 Vite + Vue3 + TypeScript。
2. 安装 Vue Router、Pinia、Dexie、dayjs、ECharts。
3. 配置基础目录。
4. 配置路由。
5. 创建 `AppLayout` 和侧边导航。
6. 创建首页、月看板、账单明细、分类、账户、设置页面占位。

验收标准：

1. `npm run dev` 能启动。
2. 打开首页无控制台错误。
3. 侧边导航可以切换页面。
4. TypeScript 编译无错误。

### 8.2 阶段 2：本地数据层

目标：IndexedDB 可初始化，默认分类和账户自动创建。

任务：

1. 创建类型定义。
2. 创建 Dexie 数据库。
3. 实现初始化 seed。
4. 实现分类 repository。
5. 实现账户 repository。
6. 实现账单 repository。
7. 实现 settings repository。

验收标准：

1. 首次打开应用自动写入默认分类。
2. 首次打开应用自动写入默认账户。
3. 刷新页面后分类和账户仍然存在。
4. repository 单元测试通过。

### 8.3 阶段 3：快速记账

目标：用户可以新增一笔账单。

任务：

1. 实现 `QuickTransactionForm`。
2. 支持类型选择：支出、收入、还款、转账。
3. 支持日期输入，默认今天。
4. 支持金额、分类、项目、账户、备注。
5. 支持常用分类快捷按钮。
6. 实现表单校验。
7. 保存后写入 IndexedDB。
8. 保存后保留日期、类型、分类、账户，清空金额、项目、备注。

验收标准：

1. 新增支出后，最近账单立即出现。
2. 刷新页面后，新增账单仍然存在。
3. 金额为空、金额小于等于 0、分类为空、账户为空时不能保存。
4. 连续新增多笔账单不需要重复选择日期和账户。

### 8.4 阶段 4：最近账单和编辑删除

目标：首页可以维护最近账单。

任务：

1. 实现 `RecentTransactions`。
2. 实现 `TransactionTable` 基础版本。
3. 支持编辑账单。
4. 支持删除账单。
5. 支持删除后撤销。
6. 支持复制账单。

验收标准：

1. 点击编辑可以打开原账单数据。
2. 保存编辑后，表格和看板金额同步变化。
3. 删除后记录从表格消失。
4. 删除后统计金额同步变化。
5. 删除后可以撤销恢复。
6. 复制账单默认日期为今天。

### 8.5 阶段 5：账单明细页

目标：用户可以查找和维护所有账单。

任务：

1. 实现账单明细页面。
2. 实现日期范围筛选。
3. 实现类型筛选。
4. 实现分类筛选。
5. 实现账户筛选。
6. 实现关键词搜索。
7. 实现金额排序和日期排序。

验收标准：

1. 可以按当前月过滤账单。
2. 可以搜索项目和备注。
3. 可以按分类过滤。
4. 可以按账户过滤。
5. 筛选结果和统计结果一致。

### 8.6 阶段 6：月看板

目标：用户可以看清本月账单。

任务：

1. 实现月范围选择。
2. 实现本月概览卡片。
3. 实现每日支出柱状图。
4. 实现分类支出排行图。
5. 实现账户支出排行。
6. 实现本月账单表。
7. 图表点击后跳转到账单明细并带筛选条件。

验收标准：

1. 本月支出、收入、净流出计算正确。
2. 每日支出图与账单明细一致。
3. 分类支出图与账单明细一致。
4. 账户支出排行与账单明细一致。
5. 切换月份后图表和表格同步变化。

### 8.7 阶段 7：分类和账户管理

目标：用户可以维护基础分类和账户。

任务：

1. 分类列表。
2. 新增分类。
3. 编辑分类。
4. 禁用分类。
5. 账户列表。
6. 新增账户。
7. 编辑账户。
8. 禁用账户。

验收标准：

1. 新增分类后，记账表单可选择。
2. 禁用分类后，新账单不能选择，但历史账单仍能显示名称。
3. 新增账户后，记账表单可选择。
4. 禁用账户后，新账单不能选择，但历史账单仍能显示名称。

### 8.8 阶段 8：备份导入导出

目标：用户可以保护本地数据。

任务：

1. 导出所有数据为 JSON。
2. 导入 JSON。
3. 导入前校验结构。
4. 导入前显示风险提示。
5. 支持覆盖导入。

验收标准：

1. 导出的 JSON 包含 transactions、categories、accounts、settings。
2. 清空浏览器数据后可以通过 JSON 恢复。
3. 导入非法 JSON 时给出明确错误。
4. 导入成功后看板和表格正常显示。

## 9. 第一轮开发顺序

严格按以下顺序推进，避免先做图表导致数据层不稳：

1. 项目初始化。
2. 类型定义。
3. IndexedDB 数据库和 seed。
4. repository。
5. Pinia store。
6. 快速记账表单。
7. 最近账单表格。
8. 编辑、删除、复制。
9. 统计函数。
10. 月看板。
11. 账单明细筛选。
12. 分类和账户管理。
13. 备份导入导出。
14. 测试和验收。

## 10. 统计函数清单

MVP 必须实现这些纯函数：

```ts
getDateRangeForMonth(month: string): DateRange
getDateRangeForYear(year: string): DateRange
filterTransactions(transactions, filters): Transaction[]
sumExpense(transactions): number
sumIncome(transactions): number
sumNetOutflow(transactions): number
groupByDate(transactions): DailySummary[]
groupByCategory(transactions): CategorySummary[]
groupByAccount(transactions): AccountSummary[]
getRecentTransactions(transactions, limit): Transaction[]
```

这些函数必须写单元测试。看板和表格只消费这些函数结果，避免多个页面重复实现统计逻辑。

## 11. 页面验收清单

### 11.1 首页

| 验收项 | 标准 |
|---|---|
| 快速记账 | 可以新增支出 |
| 连续记账 | 保存后保留常用字段 |
| 最近账单 | 新账单立即显示 |
| 编辑账单 | 编辑后金额和名称更新 |
| 删除账单 | 删除后表格和统计更新 |
| 复制账单 | 复制后可快速保存为新账单 |

### 11.2 月看板

| 验收项 | 标准 |
|---|---|
| 月份切换 | 切换后所有数据同步变化 |
| 概览卡片 | 支出、收入、净流出正确 |
| 每日图表 | 与明细表金额一致 |
| 分类图表 | 与明细表金额一致 |
| 账户排行 | 与明细表金额一致 |

### 11.3 账单明细

| 验收项 | 标准 |
|---|---|
| 日期筛选 | 只显示范围内账单 |
| 分类筛选 | 只显示对应分类 |
| 账户筛选 | 只显示对应账户 |
| 搜索 | 项目和备注可搜索 |
| 排序 | 日期和金额排序正确 |

### 11.4 设置与备份

| 验收项 | 标准 |
|---|---|
| 导出 | 能下载 JSON 文件 |
| 导入 | 能从 JSON 恢复数据 |
| 错误提示 | 非法文件提示明确 |

## 12. 测试计划

### 12.1 单元测试

必须覆盖：

1. 金额汇总。
2. 日期范围计算。
3. 分类分组。
4. 账户分组。
5. 筛选函数。
6. repository 基础 CRUD。
7. 导入 JSON 校验。

### 12.2 手动验收

每个阶段完成后至少手动验证：

1. 页面刷新后数据是否保留。
2. 控制台是否有错误。
3. 新增、编辑、删除是否影响统计。
4. 空数据状态是否正常。
5. 大金额、小数金额是否正常显示。

### 12.3 E2E 测试

MVP 后期补：

1. 新增账单。
2. 编辑账单。
3. 删除账单。
4. 查看月看板。
5. 导出备份。
6. 导入备份。

## 13. 风险和控制

| 风险 | 影响 | 控制方式 |
|---|---|---|
| IndexedDB 数据结构变更 | 旧数据无法读取 | 使用 Dexie version migration |
| 删除误操作 | 用户数据丢失 | 使用软删除和撤销 |
| 图表与表格金额不一致 | 用户不信任数据 | 统一使用 analytics 统计函数 |
| 分类被禁用后历史账单显示异常 | 历史数据不可读 | 禁用不删除，历史账单仍引用旧分类 |
| 导入覆盖数据 | 数据丢失 | 导入前明确提示，后续支持自动备份 |
| 应用越做越大 | 交付拖延 | MVP 严格不做云同步、多账本、OCR |

## 14. 完成定义

MVP 视为完成，需要同时满足：

1. 用户可以完整完成新增、编辑、删除、复制账单。
2. 用户可以查看月看板，并确认图表和表格金额一致。
3. 用户可以通过筛选找到历史账单。
4. 用户可以导出 JSON 备份，并通过导入恢复。
5. 刷新浏览器后数据仍然存在。
6. 控制台无明显运行错误。
7. 核心统计函数有单元测试。
8. README 或 docs 中有启动和使用说明。

## 15. 建议下一份文档

MVP 实施计划之后，建议继续写：

```text
docs/data-storage-design.md
```

下一份文档应细化：

1. IndexedDB schema。
2. Dexie migration。
3. 默认数据 seed。
4. repository API。
5. 备份 JSON 格式。
6. 导入校验规则。

这份文档完成后，就可以开始初始化 Vue3 项目。
