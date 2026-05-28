# Bookkeeping 详细设计

## 1. 项目定位

Bookkeeping 是一个本地优先的个人记账 Web 应用，目标是让用户可以用尽量少的操作完成每日记账，同时可以从年、月、日多个维度清楚查看支出、收入、分类、账户、趋势和明细。

本项目不再兼容旧的 Markdown 账单文件。数据以浏览器本地数据库为主，页面直接展示和管理账单数据。后续如果需要，可以再增加导入、导出、备份和同步功能。

## 2. 核心目标

1. 快速记账：用户打开页面后，优先看到记账入口，输入金额、分类、项目后即可保存。
2. 清楚看账：支持年看板、月看板、日看板，提供图表和表格。
3. 方便维护：每笔账单支持新增、编辑、删除、复制、搜索、筛选。
4. 本地可靠：数据默认保存在本机浏览器 IndexedDB，支持导出备份。
5. 可扩展：前端采用 Vue3 + TypeScript 架构，后续可以扩展云同步、多账本、预算、周期账单。

## 3. 技术选型

| 类型 | 方案 | 说明 |
|---|---|---|
| 前端框架 | Vue 3 | 使用 Composition API，适合复杂交互和模块化 |
| 开发语言 | TypeScript | 账单、账户、分类、统计模型需要强类型 |
| 构建工具 | Vite | 启动快，配置轻 |
| 路由 | Vue Router | 管理看板、账单、设置等页面 |
| 状态管理 | Pinia | 管理账单数据、筛选条件、用户设置 |
| 本地存储 | IndexedDB | 保存大量账单数据，比 localStorage 更适合结构化数据 |
| IndexedDB 封装 | Dexie | 简化 IndexedDB 查询、事务和迁移 |
| 图表 | ECharts | 支持折线图、柱状图、饼图、日历热力图 |
| 日期处理 | dayjs | 日期格式化、月/年范围计算 |
| 表格 | 自研轻量表格或 TanStack Table | 初期可自研，后期账单量大再升级 |
| UI | 自研基础组件 | 记账工具偏工作台，不依赖大型 UI 框架，保持可控 |

## 4. 信息架构

```text
Bookkeeping
  首页 / 快速记账
  年看板
  月看板
  日看板
  账单明细
  分类管理
  账户管理
  预算管理
  设置 / 数据备份
```

首页默认是工作台，不做营销式首页。用户进入后应立即可以记账和查看近期数据。

## 5. 页面设计

### 5.1 首页工作台

用途：每天打开软件后最常用的页面。

模块：

| 模块 | 内容 |
|---|---|
| 快速记账面板 | 日期、类型、金额、分类、项目、账户、备注、保存按钮 |
| 今日概览 | 今日支出、今日收入、今日净流出、今日笔数 |
| 本月概览 | 本月支出、本月收入、预算剩余、最高分类 |
| 最近账单 | 最近 20 笔账单，支持编辑、删除、复制 |
| 快捷分类 | 餐饮、交通、日用、服饰、家居、数码、医疗、娱乐等 |

交互要求：

1. 默认日期为今天。
2. 默认类型为支出。
3. 用户输入金额后按 Enter 可以提交。
4. 分类支持按钮快速选择，也支持搜索选择。
5. 保存成功后只清空金额、项目、备注，保留日期、类型、分类、账户，方便连续记账。
6. 最近账单行内支持编辑、删除、复制。

### 5.2 年看板

用途：查看全年消费结构和趋势。

核心指标：

| 指标 | 说明 |
|---|---|
| 年总支出 | 当前年份所有支出 |
| 年总收入 | 当前年份所有收入 |
| 年净流出 | 年总支出 - 年总收入 |
| 月均支出 | 年总支出 / 已发生月份数 |
| 最高支出月份 | 支出最高的月份 |
| 最高支出分类 | 年度支出最高分类 |

图表：

1. 月度收支趋势折线图：按 1-12 月展示支出、收入、净流出。
2. 月度支出柱状图：快速比较每月支出。
3. 年度分类占比饼图：展示分类支出占比。
4. 年度账户流出柱状图：按账户统计支出。
5. 年度日历热力图：每天支出强度。

表格：

| 月份 | 支出 | 收入 | 净流出 | 最高分类 | 笔数 |
|---|---:|---:|---:|---|---:|

### 5.3 月看板

用途：最重要的分析页面，查看本月钱花在哪里。

核心指标：

| 指标 | 说明 |
|---|---|
| 本月支出 | 当前月份所有支出 |
| 本月收入 | 当前月份所有收入 |
| 本月净流出 | 支出 - 收入 |
| 日均支出 | 本月支出 / 已发生天数 |
| 剩余日均可用 | 预算剩余 / 本月剩余天数 |
| 最大单笔 | 本月金额最大的账单 |

图表：

1. 每日支出柱状图：横轴为日期，纵轴为支出。
2. 分类支出排行：横向条形图，展示分类金额和占比。
3. 收支趋势折线图：支出、收入、净流出。
4. 账户支出排行：微信、支付宝、银行卡、信用卡等。
5. 分类堆叠图：每天由哪些分类构成。

表格：

1. 本月账单明细表。
2. 分类汇总表。
3. 每日汇总表。

筛选：

| 筛选项 | 说明 |
|---|---|
| 日期范围 | 默认当前月 |
| 类型 | 支出、收入、转账、还款 |
| 分类 | 多选 |
| 账户 | 多选 |
| 金额范围 | 最小金额、最大金额 |
| 关键词 | 搜索项目和备注 |

### 5.4 日看板

用途：复盘一天的消费。

模块：

| 模块 | 内容 |
|---|---|
| 今日概览 | 支出、收入、净流出、笔数 |
| 时间线 | 按创建时间或发生时间展示账单 |
| 分类分布 | 今日分类支出 |
| 账户分布 | 今日账户支出 |
| 明细表 | 今日所有账单 |

交互：

1. 支持切换前一天、后一天。
2. 支持复制昨天常用账单模板。
3. 支持快速补记今天账单。

### 5.5 账单明细

用途：集中查询、编辑、导出所有账单。

功能：

1. 表格展示所有账单。
2. 支持高级筛选。
3. 支持排序：日期、金额、分类、账户、创建时间。
4. 支持批量删除。
5. 支持批量修改分类、账户。
6. 支持导出 CSV、JSON。
7. 支持导入 JSON 备份。

表格列：

| 字段 | 说明 |
|---|---|
| 日期 | 账单发生日期 |
| 类型 | 支出、收入、转账、还款 |
| 分类 | 支出或收入分类 |
| 项目 | 具体内容 |
| 金额 | 账单金额 |
| 账户 | 支付或收入账户 |
| 标签 | 可选标签 |
| 备注 | 补充信息 |
| 操作 | 编辑、删除、复制 |

### 5.6 分类管理

用途：管理分类体系。

默认分类：

| 类型 | 分类 |
|---|---|
| 支出 | 餐饮、交通、日用、服饰、家居、医疗、娱乐、学习、数码、旅行、人情、其他 |
| 收入 | 工资、奖金、报销、投资、退款、其他 |
| 还款 | 花呗、信用卡、美团月付、借款 |
| 转账 | 内部转账 |

功能：

1. 新增分类。
2. 编辑分类名称、颜色、图标。
3. 禁用分类。
4. 合并分类。
5. 调整排序。

### 5.7 账户管理

默认账户：

| 账户 | 类型 |
|---|---|
| 微信 | 支付账户 |
| 支付宝 | 支付账户 |
| 现金 | 现金 |
| 银行卡 | 银行账户 |
| 花呗 | 信用账户 |
| 美团月付 | 信用账户 |
| 信用卡 | 信用账户 |

账户字段：

| 字段 | 说明 |
|---|---|
| id | 账户 ID |
| name | 账户名称 |
| type | cash、bank、wallet、credit |
| color | 展示颜色 |
| isArchived | 是否归档 |
| createdAt | 创建时间 |
| updatedAt | 更新时间 |

### 5.8 预算管理

初期实现月预算。

功能：

1. 设置总月预算。
2. 设置分类预算。
3. 看板展示预算使用率。
4. 预算超额提示。
5. 预算剩余日均可用金额。

## 6. 数据模型

### 6.1 Transaction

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

说明：

1. `date` 使用 `YYYY-MM-DD`。
2. `amount` 使用正数，类型决定收入或支出方向。
3. `transfer` 使用 `accountId` 和 `targetAccountId`。
4. 删除采用软删除，避免误删后不可恢复。

### 6.2 Category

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

### 6.3 Account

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

### 6.4 Budget

```ts
export interface Budget {
  id: string
  month: string
  totalAmount: number
  categoryBudgets: CategoryBudget[]
  createdAt: string
  updatedAt: string
}

export interface CategoryBudget {
  categoryId: string
  amount: number
}
```

### 6.5 AppSettings

```ts
export interface AppSettings {
  currency: 'CNY'
  firstDayOfWeek: 1 | 7
  defaultAccountId?: string
  defaultCategoryId?: string
  theme: 'light' | 'dark' | 'system'
}
```

## 7. IndexedDB 设计

数据库名称：`bookkeeping`

表：

| 表 | 主键 | 索引 |
|---|---|---|
| transactions | id | date、type、categoryId、accountId、createdAt、deletedAt |
| categories | id | type、sortOrder、isArchived |
| accounts | id | type、isArchived |
| budgets | id | month |
| settings | key | key |

迁移策略：

1. 使用 Dexie version 管理 schema。
2. 每次数据结构变化新增版本迁移。
3. 初始化时写入默认分类和默认账户。
4. 删除账单使用软删除，导出时可选择是否包含已删除记录。

## 8. 统计口径

### 8.1 金额方向

| 类型 | 统计方式 |
|---|---|
| expense | 计入支出 |
| repayment | 计入支出，也可单独展示还款 |
| income | 计入收入 |
| transfer | 不计入收入和支出，只影响账户流转 |

### 8.2 核心计算

```ts
expenseTotal = sum(transactions where type in ['expense', 'repayment'])
incomeTotal = sum(transactions where type === 'income')
netOutflow = expenseTotal - incomeTotal
```

### 8.3 年范围

```ts
start = `${year}-01-01`
end = `${year}-12-31`
```

### 8.4 月范围

```ts
start = `${year}-${month}-01`
end = lastDayOfMonth(year, month)
```

### 8.5 日范围

```ts
date = 'YYYY-MM-DD'
```

## 9. 前端架构

### 9.1 目录结构

```text
Bookkeeping/
  docs/
    detailed-design.md
  src/
    app/
      App.vue
      router.ts
      providers.ts
    assets/
    components/
      base/
      charts/
      forms/
      layout/
      table/
    features/
      dashboard/
      transactions/
      categories/
      accounts/
      budgets/
      settings/
    stores/
      transactionStore.ts
      categoryStore.ts
      accountStore.ts
      budgetStore.ts
      settingStore.ts
    services/
      db/
        database.ts
        migrations.ts
      repositories/
        transactionRepository.ts
        categoryRepository.ts
        accountRepository.ts
        budgetRepository.ts
      analytics/
        transactionAnalytics.ts
      export/
        exportService.ts
        importService.ts
    types/
      transaction.ts
      category.ts
      account.ts
      budget.ts
    utils/
      date.ts
      money.ts
      id.ts
      validation.ts
    main.ts
```

### 9.2 分层原则

| 层 | 职责 |
|---|---|
| components | 通用 UI，不直接访问数据库 |
| features | 业务页面和业务组件 |
| stores | 页面状态、筛选条件、缓存数据 |
| repositories | 数据读写，封装 IndexedDB |
| analytics | 统计计算，纯函数优先 |
| utils | 日期、金额、校验、ID |

### 9.3 状态管理

Pinia Store：

| Store | 职责 |
|---|---|
| transactionStore | 账单列表、当前筛选、新增、编辑、删除 |
| categoryStore | 分类列表、默认分类、分类颜色 |
| accountStore | 账户列表、默认账户 |
| budgetStore | 月预算和分类预算 |
| settingStore | 主题、默认账户、默认分类 |

原则：

1. Store 调 repository，不直接写 IndexedDB。
2. 统计函数放到 analytics，不塞进组件。
3. 组件只关心展示和交互。

## 10. 路由设计

```ts
const routes = [
  { path: '/', name: 'home', component: HomePage },
  { path: '/dashboard/year/:year?', name: 'year-dashboard', component: YearDashboardPage },
  { path: '/dashboard/month/:month?', name: 'month-dashboard', component: MonthDashboardPage },
  { path: '/dashboard/day/:date?', name: 'day-dashboard', component: DayDashboardPage },
  { path: '/transactions', name: 'transactions', component: TransactionListPage },
  { path: '/categories', name: 'categories', component: CategorySettingsPage },
  { path: '/accounts', name: 'accounts', component: AccountSettingsPage },
  { path: '/budgets', name: 'budgets', component: BudgetPage },
  { path: '/settings', name: 'settings', component: SettingsPage }
]
```

## 11. 组件设计

### 11.1 快速记账组件

组件：`QuickTransactionForm.vue`

Props：

```ts
interface Props {
  defaultDate?: string
  mode?: 'create' | 'edit'
  transaction?: Transaction
}
```

事件：

```ts
defineEmits<{
  submit: [payload: TransactionDraft]
  cancel: []
}>()
```

字段：

| 字段 | 控件 |
|---|---|
| 日期 | date input |
| 类型 | segmented control |
| 金额 | number input |
| 分类 | searchable select + quick buttons |
| 项目 | text input |
| 账户 | select |
| 标签 | tag input |
| 备注 | textarea |

校验：

1. 金额必填且大于 0。
2. 日期必填。
3. 分类必填。
4. 账户必填。
5. 项目建议必填，但可在设置中允许为空。

### 11.2 账单表格

组件：`TransactionTable.vue`

功能：

1. 展示账单明细。
2. 支持排序。
3. 支持行内操作：编辑、删除、复制。
4. 支持批量选择。
5. 支持空状态。

列：

```ts
date, type, category, title, amount, account, tags, note, actions
```

### 11.3 图表组件

| 组件 | 图表 |
|---|---|
| MonthlyTrendChart | 月度趋势折线图 |
| DailyExpenseBarChart | 每日支出柱状图 |
| CategoryPieChart | 分类占比饼图 |
| CategoryRankChart | 分类排行横向条形图 |
| CalendarHeatmap | 年度日历热力图 |
| AccountFlowChart | 账户支出图 |

图表要求：

1. 图表为空时显示空状态，不显示空白画布。
2. 鼠标悬停显示金额、占比、笔数。
3. 点击分类图表可跳转到账单明细，并自动带上筛选条件。

## 12. 关键业务流程

### 12.1 新增账单

```text
用户填写快速记账表单
  -> 前端校验
  -> transactionStore.createTransaction
  -> transactionRepository.add
  -> IndexedDB 写入
  -> 刷新当前看板统计
  -> 最近账单插入新记录
  -> 表单清空部分字段
```

### 12.2 编辑账单

```text
用户点击账单编辑
  -> 打开编辑抽屉或弹窗
  -> 加载原始账单
  -> 用户修改
  -> 校验
  -> transactionRepository.update
  -> 刷新统计和表格
```

### 12.3 删除账单

```text
用户点击删除
  -> 二次确认
  -> 设置 deletedAt
  -> 刷新统计和表格
  -> 提供撤销入口
```

### 12.4 复制账单

```text
用户点击复制
  -> 使用原账单创建草稿
  -> 日期默认今天
  -> 用户确认保存
```

### 12.5 导出备份

```text
用户点击导出
  -> 读取所有数据表
  -> 生成 JSON 文件
  -> 下载到本地
```

### 12.6 导入备份

```text
用户选择 JSON 文件
  -> 校验版本和结构
  -> 显示导入预览
  -> 用户确认
  -> 写入 IndexedDB
  -> 刷新页面数据
```

## 13. 交互设计原则

1. 记账入口始终优先，不隐藏到多层菜单。
2. 金额输入框要足够醒目，支持键盘快速提交。
3. 高频分类使用按钮，低频分类使用搜索选择。
4. 删除必须二次确认，删除后提供撤销。
5. 图表和表格联动，点击图表可以看到对应明细。
6. 不用营销式大首页，直接进入工具界面。
7. 看板信息密度适中，适合长期反复查看。
8. 移动端优先保证快速记账，桌面端优先保证看板分析效率。

## 14. 视觉设计方向

风格：安静、清晰、工作台式。

布局：

1. 左侧导航栏。
2. 顶部时间范围选择器。
3. 主区域为看板和表格。
4. 快速记账可以常驻左侧或以抽屉形式打开。

颜色：

| 用途 | 建议 |
|---|---|
| 主色 | 青绿色或蓝绿色，用于主要操作 |
| 支出 | 红色或橙红色 |
| 收入 | 绿色 |
| 转账 | 蓝色 |
| 背景 | 浅灰 |
| 卡片 | 白色 |

不要使用过重的渐变和装饰背景。记账软件应以数据可读性为优先。

## 15. 性能设计

1. 账单列表分页加载。
2. 明细表超过 1000 条时考虑虚拟滚动。
3. 看板统计按查询范围计算，必要时做缓存。
4. ECharts 组件按页面懒加载。
5. IndexedDB 查询加日期和分类索引。

## 16. 错误处理

| 场景 | 处理 |
|---|---|
| IndexedDB 初始化失败 | 显示错误页和重试按钮 |
| 保存账单失败 | 表单保留输入，提示失败原因 |
| 导入数据格式错误 | 显示具体字段错误 |
| 删除误操作 | 提供撤销 |
| 图表数据为空 | 显示空状态 |

## 17. 测试策略

### 17.1 单元测试

重点测试：

1. 金额统计函数。
2. 日期范围计算。
3. 分类汇总。
4. 预算剩余计算。
5. 导入数据校验。

### 17.2 组件测试

重点测试：

1. 快速记账表单校验。
2. 账单表格编辑和删除。
3. 筛选条件变化。
4. 空状态展示。

### 17.3 E2E 测试

核心流程：

1. 新增一笔支出。
2. 编辑一笔支出。
3. 删除一笔支出。
4. 查看月看板统计变化。
5. 导出备份。
6. 导入备份。

## 18. 开发阶段

### 阶段 1：项目基础

目标：搭好 Vue3 项目骨架。

任务：

1. 初始化 Vite + Vue3 + TypeScript。
2. 配置 ESLint、Prettier。
3. 配置 Vue Router。
4. 配置 Pinia。
5. 建立基础目录结构。
6. 建立基础布局。

### 阶段 2：本地数据层

目标：完成 IndexedDB 数据读写。

任务：

1. 引入 Dexie。
2. 定义数据库 schema。
3. 初始化默认分类和账户。
4. 实现 transactionRepository。
5. 实现 categoryRepository。
6. 实现 accountRepository。

### 阶段 3：快速记账

目标：用户可以高效新增账单。

任务：

1. 实现快速记账表单。
2. 实现分类快捷按钮。
3. 实现账户选择。
4. 实现表单校验。
5. 保存后刷新最近账单。

### 阶段 4：账单明细

目标：可查看和维护所有账单。

任务：

1. 实现账单表格。
2. 实现编辑功能。
3. 实现删除和撤销。
4. 实现复制账单。
5. 实现筛选和搜索。

### 阶段 5：看板统计

目标：完成年、月、日看板。

任务：

1. 实现统计函数。
2. 实现年看板。
3. 实现月看板。
4. 实现日看板。
5. 加入 ECharts 图表。

### 阶段 6：设置和备份

目标：提升长期使用可靠性。

任务：

1. 分类管理。
2. 账户管理。
3. 预算管理。
4. JSON 导出备份。
5. JSON 导入恢复。

## 19. MVP 范围

第一版必须完成：

1. 快速记账。
2. 本地 IndexedDB 保存。
3. 最近账单表格。
4. 编辑账单。
5. 删除账单。
6. 月看板。
7. 分类支出图。
8. 每日支出图。
9. JSON 导出备份。

第一版暂不做：

1. 云同步。
2. 多用户。
3. OCR 识别。
4. 银行账单自动导入。
5. 多币种。

## 20. 后续扩展

1. 多账本：个人账本、家庭账本、项目账本。
2. 周期账单：房租、会员、订阅自动生成。
3. 预算提醒：接近预算时提示。
4. 消费习惯分析：同比、环比、异常支出。
5. 桌面应用：使用 Tauri 打包。
6. 移动端 PWA：添加到手机桌面。
7. 数据同步：WebDAV、Git、私有服务端。

## 21. 设计结论

本项目应从“快速记账 + 月看板 + 明细维护”开始，而不是一开始追求复杂系统。技术上使用 Vue3 + TypeScript + Pinia + IndexedDB，既能支撑长期扩展，又不会过早引入后端复杂度。

第一阶段重点是把日常记账路径做到足够顺手：打开页面、输入金额、选分类、保存。第二重点是把月看板做好，因为用户最常查看的是“这个月花了多少、花在哪里、哪天花得多”。
