# Bookkeeping 数据与存储设计

## 1. 文档目标

本文档定义 Bookkeeping MVP 的数据存储方案，作为后续编码时实现 IndexedDB、Dexie、repository、统计查询、导入导出和数据迁移的依据。

MVP 数据层的核心目标：

1. 本地优先，所有数据默认保存在浏览器 IndexedDB。
2. 数据结构稳定，支撑账单新增、编辑、删除、复制、筛选、统计。
3. 统计口径统一，图表和表格必须来自同一套数据模型和统计函数。
4. 支持 JSON 导出和导入，避免本地浏览器数据丢失后无法恢复。
5. 为后续预算、多账本、同步预留扩展空间，但 MVP 不提前实现复杂功能。

## 2. 存储技术

| 项 | 方案 |
|---|---|
| 浏览器存储 | IndexedDB |
| 封装库 | Dexie |
| 数据库名 | `bookkeeping` |
| MVP schema 版本 | `1` |
| 主键策略 | 应用层生成字符串 ID |
| 时间格式 | ISO 字符串 |
| 日期格式 | `YYYY-MM-DD` |
| 金额格式 | number，单位为元 |

## 3. 设计原则

1. 账单金额统一存正数，通过 `type` 判断收入、支出、转账方向。
2. 账单删除采用软删除，写入 `deletedAt`，不立即物理删除。
3. 分类和账户禁用不删除，保证历史账单仍然可读。
4. repository 是唯一直接访问 IndexedDB 的业务层。
5. Store 调用 repository，不直接操作 Dexie。
6. 统计函数优先使用纯函数，避免图表和表格重复计算口径。
7. 导入数据必须先校验，再写入。
8. 备份 JSON 必须带 schema 版本，便于后续迁移。

## 4. 数据库 Schema

Dexie version 1：

```ts
db.version(1).stores({
  transactions: 'id, date, type, categoryId, accountId, createdAt, updatedAt, deletedAt',
  categories: 'id, type, sortOrder, isArchived',
  accounts: 'id, type, isArchived',
  settings: 'key'
})
```

说明：

| 表 | 主键 | 用途 |
|---|---|---|
| transactions | id | 账单流水 |
| categories | id | 分类 |
| accounts | id | 账户 |
| settings | key | 应用设置 |

MVP 不创建 `budgets` 表。预算进入下一阶段时使用 Dexie version 2 新增。

## 5. ID 规则

所有实体 ID 由应用层生成，格式建议：

```ts
`${prefix}_${timestamp}_${random}`
```

示例：

```text
tx_20260526213015000_a8f3k2
cat_20260526213015000_b1n9q0
acc_20260526213015000_z7p4m1
```

前缀：

| 实体 | 前缀 |
|---|---|
| Transaction | tx |
| Category | cat |
| Account | acc |
| Setting | 不需要前缀，使用固定 key |

ID 生成函数：

```ts
export function createId(prefix: string, now = new Date()): string {
  const timestamp = now.toISOString().replace(/[-:.TZ]/g, '')
  const random = Math.random().toString(36).slice(2, 8)
  return `${prefix}_${timestamp}_${random}`
}
```

## 6. 数据类型

### 6.1 TransactionType

```ts
export type TransactionType = 'expense' | 'income' | 'transfer' | 'repayment'
```

| 类型 | 含义 | 是否计入支出 | 是否计入收入 |
|---|---|---:|---:|
| expense | 普通消费 | 是 | 否 |
| repayment | 还款 | 是 | 否 |
| income | 收入 | 否 | 是 |
| transfer | 账户间转账 | 否 | 否 |

### 6.2 Transaction

```ts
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

字段说明：

| 字段 | 必填 | 说明 |
|---|---|---|
| id | 是 | 账单 ID |
| type | 是 | 账单类型 |
| date | 是 | 发生日期，格式 `YYYY-MM-DD` |
| amount | 是 | 正数金额，单位元 |
| categoryId | 是 | 分类 ID |
| accountId | 是 | 支出账户、收入账户或转出账户 |
| targetAccountId | transfer 必填 | 转入账户 |
| title | 是 | 项目名称 |
| note | 否 | 备注 |
| tags | 是 | 标签数组，MVP 默认空数组 |
| createdAt | 是 | 创建时间 ISO 字符串 |
| updatedAt | 是 | 更新时间 ISO 字符串 |
| deletedAt | 否 | 软删除时间 |

约束：

1. `amount > 0`。
2. `date` 必须符合 `YYYY-MM-DD`。
3. `title` 不能为空。
4. `categoryId` 必须存在于 categories。
5. `accountId` 必须存在于 accounts。
6. `transfer` 的 `targetAccountId` 必须存在，且不能等于 `accountId`。
7. 非 `transfer` 类型不使用 `targetAccountId`。

### 6.3 Category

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

字段说明：

| 字段 | 必填 | 说明 |
|---|---|---|
| id | 是 | 分类 ID |
| type | 是 | 适用账单类型 |
| name | 是 | 分类名称 |
| color | 是 | 展示颜色 |
| icon | 否 | 图标名 |
| sortOrder | 是 | 排序 |
| isArchived | 是 | 是否禁用 |
| createdAt | 是 | 创建时间 |
| updatedAt | 是 | 更新时间 |

规则：

1. 同一 `type` 下分类名称不建议重复。
2. 禁用分类不出现在新账单选择列表。
3. 历史账单引用禁用分类时仍然展示分类名称。

### 6.4 Account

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

字段说明：

| 字段 | 必填 | 说明 |
|---|---|---|
| id | 是 | 账户 ID |
| name | 是 | 账户名称 |
| type | 是 | 账户类型 |
| color | 是 | 展示颜色 |
| initialBalance | 是 | 初始余额，MVP 可默认为 0 |
| isArchived | 是 | 是否禁用 |
| createdAt | 是 | 创建时间 |
| updatedAt | 是 | 更新时间 |

规则：

1. 禁用账户不出现在新账单选择列表。
2. 历史账单引用禁用账户时仍然展示账户名称。
3. MVP 不强制维护实时账户余额，但模型保留 `initialBalance`。

### 6.5 Setting

```ts
export interface SettingRecord<T = unknown> {
  key: string
  value: T
  updatedAt: string
}
```

MVP 设置 key：

| key | value |
|---|---|
| app.settings | AppSettings |

```ts
export interface AppSettings {
  currency: 'CNY'
  theme: 'light' | 'dark' | 'system'
  defaultAccountId?: string
  defaultCategoryId?: string
}
```

## 7. 默认数据 Seed

首次启动时，如果分类表和账户表为空，写入默认数据。

### 7.1 默认分类

支出分类：

| name | color |
|---|---|
| 餐饮 | #ef4444 |
| 交通 | #f97316 |
| 日用 | #eab308 |
| 服饰 | #ec4899 |
| 家居 | #8b5cf6 |
| 医疗 | #14b8a6 |
| 娱乐 | #06b6d4 |
| 学习 | #3b82f6 |
| 数码 | #6366f1 |
| 旅行 | #84cc16 |
| 人情 | #f43f5e |
| 其他 | #64748b |

收入分类：

| name | color |
|---|---|
| 工资 | #22c55e |
| 奖金 | #16a34a |
| 报销 | #10b981 |
| 投资 | #0f766e |
| 退款 | #65a30d |
| 其他 | #64748b |

还款分类：

| name | color |
|---|---|
| 花呗 | #0ea5e9 |
| 信用卡 | #2563eb |
| 美团月付 | #f59e0b |
| 借款 | #7c3aed |
| 其他 | #64748b |

转账分类：

| name | color |
|---|---|
| 内部转账 | #64748b |

### 7.2 默认账户

| name | type | color |
|---|---|---|
| 微信 | wallet | #22c55e |
| 支付宝 | wallet | #1677ff |
| 现金 | cash | #a16207 |
| 银行卡 | bank | #334155 |
| 花呗 | credit | #0ea5e9 |
| 美团月付 | credit | #f59e0b |
| 信用卡 | credit | #7c3aed |

### 7.3 默认设置

```ts
{
  currency: 'CNY',
  theme: 'light',
  defaultAccountId: '<微信账户 ID>',
  defaultCategoryId: '<餐饮分类 ID>'
}
```

## 8. Repository API

### 8.1 TransactionRepository

```ts
export interface TransactionFilters {
  startDate?: string
  endDate?: string
  types?: TransactionType[]
  categoryIds?: string[]
  accountIds?: string[]
  keyword?: string
  includeDeleted?: boolean
}

export interface TransactionRepository {
  create(input: CreateTransactionInput): Promise<Transaction>
  update(id: string, input: UpdateTransactionInput): Promise<Transaction>
  softDelete(id: string): Promise<void>
  restore(id: string): Promise<Transaction>
  getById(id: string): Promise<Transaction | undefined>
  list(filters?: TransactionFilters): Promise<Transaction[]>
  listRecent(limit: number): Promise<Transaction[]>
}
```

Create input：

```ts
export interface CreateTransactionInput {
  type: TransactionType
  date: string
  amount: number
  categoryId: string
  accountId: string
  targetAccountId?: string
  title: string
  note?: string
  tags?: string[]
}
```

Update input：

```ts
export type UpdateTransactionInput = Partial<CreateTransactionInput>
```

实现要求：

1. `create` 必须补齐 `id`、`createdAt`、`updatedAt`、`tags`。
2. `update` 必须更新 `updatedAt`。
3. `softDelete` 只写入 `deletedAt` 和 `updatedAt`。
4. `restore` 清空 `deletedAt`。
5. `list` 默认排除软删除。
6. `listRecent` 按 `date desc`、`createdAt desc` 返回。

### 8.2 CategoryRepository

```ts
export interface CategoryRepository {
  create(input: CreateCategoryInput): Promise<Category>
  update(id: string, input: UpdateCategoryInput): Promise<Category>
  archive(id: string): Promise<Category>
  restore(id: string): Promise<Category>
  getById(id: string): Promise<Category | undefined>
  list(type?: TransactionType, includeArchived?: boolean): Promise<Category[]>
}
```

规则：

1. `archive` 只设置 `isArchived = true`。
2. 历史账单仍可通过 `getById` 读取分类。
3. 新账单选择列表只使用 `isArchived = false`。

### 8.3 AccountRepository

```ts
export interface AccountRepository {
  create(input: CreateAccountInput): Promise<Account>
  update(id: string, input: UpdateAccountInput): Promise<Account>
  archive(id: string): Promise<Account>
  restore(id: string): Promise<Account>
  getById(id: string): Promise<Account | undefined>
  list(includeArchived?: boolean): Promise<Account[]>
}
```

规则：

1. `archive` 只设置 `isArchived = true`。
2. 历史账单仍可通过 `getById` 读取账户。
3. 新账单选择列表只使用 `isArchived = false`。

### 8.4 SettingsRepository

```ts
export interface SettingsRepository {
  getAppSettings(): Promise<AppSettings>
  updateAppSettings(input: Partial<AppSettings>): Promise<AppSettings>
}
```

规则：

1. 如果 `app.settings` 不存在，返回默认设置。
2. 更新设置时保留已有字段。

## 9. 数据校验

### 9.1 账单校验

```ts
validateTransactionDraft(input: CreateTransactionInput | UpdateTransactionInput): ValidationResult
```

校验项：

| 字段 | 规则 |
|---|---|
| type | 必须是 expense、income、transfer、repayment |
| date | 必须是 `YYYY-MM-DD` |
| amount | 必须为 number，且大于 0 |
| categoryId | 必填 |
| accountId | 必填 |
| targetAccountId | transfer 必填 |
| title | 必填，trim 后不为空 |
| note | 可选，建议不超过 500 字 |
| tags | 可选，MVP 默认为空数组 |

### 9.2 分类校验

| 字段 | 规则 |
|---|---|
| type | 必须是合法 TransactionType |
| name | 必填，trim 后不为空 |
| color | 必须是 hex color |
| sortOrder | number |

### 9.3 账户校验

| 字段 | 规则 |
|---|---|
| name | 必填，trim 后不为空 |
| type | cash、bank、wallet、credit |
| color | 必须是 hex color |
| initialBalance | number |

## 10. 查询策略

### 10.1 日期范围查询

优先使用 `date` 索引：

```ts
db.transactions
  .where('date')
  .between(startDate, endDate, true, true)
```

查询后再在内存中应用其他筛选：

1. 排除 `deletedAt`。
2. 筛选 `type`。
3. 筛选 `categoryId`。
4. 筛选 `accountId`。
5. 搜索 `title` 和 `note`。

原因：IndexedDB 组合查询能力有限，MVP 阶段先用日期范围缩小数据量，再内存过滤，足够支撑个人账单规模。

### 10.2 最近账单

MVP 实现：

1. 读取未删除账单。
2. 按 `date desc`、`createdAt desc` 排序。
3. 取前 N 条。

后续账单量很大时，可以增加 `createdAt` 查询优化或分页。

### 10.3 明细分页

MVP 可以先加载筛选结果后前端分页。账单超过 5000 条后再考虑 cursor 分页。

## 11. 统计口径

### 11.1 统计输入

统计函数只接收未删除账单，调用前由 repository 或 store 排除 `deletedAt`。

### 11.2 支出

```ts
expenseTotal = sum(amount where type in ['expense', 'repayment'])
```

### 11.3 收入

```ts
incomeTotal = sum(amount where type === 'income')
```

### 11.4 净流出

```ts
netOutflow = expenseTotal - incomeTotal
```

### 11.5 转账

`transfer` 不计入支出和收入。后续做账户余额时再单独处理。

### 11.6 分类统计

分类统计默认包含：

1. expense
2. repayment

不包含：

1. income
2. transfer

收入分类统计后续可单独提供。

## 12. 软删除与撤销

### 12.1 删除

删除账单时：

```ts
deletedAt = nowIso()
updatedAt = nowIso()
```

不物理删除记录。

### 12.2 撤销

撤销删除时：

```ts
deletedAt = undefined
updatedAt = nowIso()
```

### 12.3 物理删除

MVP 不提供物理删除入口。后续可以在设置里增加“清理回收站”。

## 13. 备份 JSON 格式

### 13.1 文件命名

```text
bookkeeping-backup-YYYYMMDD-HHmmss.json
```

### 13.2 JSON 结构

```ts
export interface BackupFile {
  app: 'Bookkeeping'
  schemaVersion: 1
  exportedAt: string
  data: {
    transactions: Transaction[]
    categories: Category[]
    accounts: Account[]
    settings: SettingRecord[]
  }
}
```

示例：

```json
{
  "app": "Bookkeeping",
  "schemaVersion": 1,
  "exportedAt": "2026-05-26T13:30:00.000Z",
  "data": {
    "transactions": [],
    "categories": [],
    "accounts": [],
    "settings": []
  }
}
```

## 14. 导出策略

导出时读取：

1. 全部 transactions，包括软删除记录。
2. 全部 categories，包括禁用分类。
3. 全部 accounts，包括禁用账户。
4. 全部 settings。

原因：备份应尽量完整，避免恢复后历史账单引用缺失。

## 15. 导入策略

### 15.1 MVP 导入模式

MVP 只支持覆盖导入。

流程：

```text
选择 JSON 文件
  -> 解析 JSON
  -> 校验 app 和 schemaVersion
  -> 校验 data 结构
  -> 校验 transactions/categories/accounts/settings
  -> 显示覆盖导入风险提示
  -> 用户确认
  -> 清空现有表
  -> 写入备份数据
  -> 刷新应用状态
```

### 15.2 导入校验

必须校验：

| 项 | 规则 |
|---|---|
| app | 必须等于 `Bookkeeping` |
| schemaVersion | MVP 必须等于 `1` |
| transactions | 必须是数组 |
| categories | 必须是数组 |
| accounts | 必须是数组 |
| settings | 必须是数组 |
| transaction.amount | 必须为正数 |
| transaction.date | 必须是 `YYYY-MM-DD` |
| transaction.categoryId | 必须能在 categories 找到 |
| transaction.accountId | 必须能在 accounts 找到 |
| category.id | 不为空 |
| account.id | 不为空 |

### 15.3 冲突策略

MVP 覆盖导入不处理冲突。导入前清空现有表，再写入备份。

后续可以增加：

1. 合并导入。
2. 按 ID 去重。
3. 导入前自动导出现有备份。

## 16. 数据迁移策略

使用 Dexie version 管理迁移。

### 16.1 Version 1

包含：

1. transactions
2. categories
3. accounts
4. settings

### 16.2 Version 2 预留

后续预算功能：

```ts
db.version(2).stores({
  budgets: 'id, month'
})
```

迁移要求：

1. 迁移必须幂等。
2. 迁移失败要显示明确错误。
3. 不在迁移中删除用户数据。
4. 每次 schema 变化必须更新备份 schemaVersion 或提供导入兼容。

## 17. Store 与 Repository 边界

### 17.1 Repository 职责

1. 访问 Dexie。
2. 执行 CRUD。
3. 做基础数据校验。
4. 维护 `createdAt`、`updatedAt`、`deletedAt`。
5. 返回实体对象。

### 17.2 Store 职责

1. 管理页面状态。
2. 管理当前筛选条件。
3. 调用 repository。
4. 调用 analytics 生成看板数据。
5. 处理 loading 和 error 状态。

### 17.3 Analytics 职责

1. 金额汇总。
2. 日期分组。
3. 分类分组。
4. 账户分组。
5. 排行榜。
6. 图表数据转换。

Analytics 不访问 Dexie。

## 18. 错误处理

| 场景 | 处理 |
|---|---|
| IndexedDB 打开失败 | 显示初始化失败提示和重试按钮 |
| 数据校验失败 | 返回字段级错误 |
| 新增失败 | 保留表单数据 |
| 编辑失败 | 保留编辑弹窗 |
| 删除失败 | 不从 UI 移除 |
| 导入失败 | 不改动现有数据 |
| 导出失败 | 提示用户重试 |

## 19. 测试要求

### 19.1 Repository 测试

必须覆盖：

1. create transaction。
2. update transaction。
3. soft delete transaction。
4. restore transaction。
5. list filters。
6. create category。
7. archive category。
8. create account。
9. archive account。

### 19.2 Analytics 测试

必须覆盖：

1. expense 计入支出。
2. repayment 计入支出。
3. income 计入收入。
4. transfer 不计入收支。
5. deletedAt 记录不参与统计。
6. 分类分组金额正确。
7. 每日分组金额正确。
8. 账户分组金额正确。

### 19.3 Backup 测试

必须覆盖：

1. 导出 JSON 结构正确。
2. 导入合法 JSON 成功。
3. 导入非法 app 失败。
4. 导入不支持 schemaVersion 失败。
5. 导入缺失引用失败。

## 20. 实施顺序

数据层建议按此顺序实现：

1. `types/*`
2. `utils/id.ts`
3. `utils/date.ts`
4. `utils/money.ts`
5. `utils/validation.ts`
6. `services/db/database.ts`
7. `services/db/seed.ts`
8. `services/repositories/categoryRepository.ts`
9. `services/repositories/accountRepository.ts`
10. `services/repositories/transactionRepository.ts`
11. `services/repositories/settingsRepository.ts`
12. `services/analytics/transactionAnalytics.ts`
13. `services/backup/backupService.ts`
14. repository 和 analytics 单元测试

## 21. 完成定义

数据层完成需要满足：

1. 首次启动能初始化默认分类和账户。
2. 可以新增、编辑、软删除、恢复账单。
3. 可以按日期、类型、分类、账户、关键词查询账单。
4. 可以生成月看板所需的统计数据。
5. 可以导出完整 JSON 备份。
6. 可以覆盖导入合法 JSON 备份。
7. 非法导入不会破坏现有数据。
8. 关键 repository 和 analytics 函数有测试。

## 22. 下一步

数据与存储设计完成后，下一份文档建议写：

```text
docs/ui-interaction-design.md
```

该文档用于细化：

1. 页面布局。
2. 快速记账表单交互。
3. 表格编辑和删除交互。
4. 月看板图表布局。
5. 空状态、错误状态、加载状态。
6. 桌面端和移动端的响应式规则。
