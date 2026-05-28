# 数据库设计文档

## 1. 设计原则

1. 本轮重构不考虑旧数据迁移。
2. IndexedDB 数据库可以直接升级或重建。
3. 数据结构以截图功能为准。
4. 所有金额用 number 保存，写入前统一规范到两位小数。
5. 日期统一保存 ISO-like 字符串：
   - 日期：`YYYY-MM-DD`
   - 日期时间：ISO string
6. 所有实体保留 `createdAt`、`updatedAt`。
7. 删除优先软删除或归档，避免影响历史统计。

## 2. 数据库版本

新数据库名称建议：`jianjizhang-db`。

Dexie version：`1`。

本轮可以清空旧库或使用新库名，不需要迁移。

## 3. 表结构

### 3.1 users

用户资料。

| 字段 | 类型 | 说明 |
|---|---|---|
| id | string | 主键 |
| nickname | string | 昵称 |
| email | string | 邮箱 |
| phoneMasked | string | 脱敏手机号 |
| avatarUrl | string | 头像 |
| planName | string | 专业版用户 |
| timezone | string | 时区 |
| streakDays | number | 连续记账天数 |
| createdAt | string | 创建时间 |
| updatedAt | string | 更新时间 |

索引：`id`

### 3.2 accounts

账户。

| 字段 | 类型 | 说明 |
|---|---|---|
| id | string | 主键 |
| name | string | 账户名 |
| type | string | bank、cash、wallet、credit、other |
| institution | string | 招商银行、支付宝等 |
| maskedNo | string | 尾号 8888 |
| color | string | 颜色 |
| icon | string | 图标 |
| balance | number | 当前余额 |
| isDefault | boolean | 默认账户 |
| archived | boolean | 是否归档 |
| sortOrder | number | 排序 |
| createdAt | string | 创建时间 |
| updatedAt | string | 更新时间 |

索引：`id, type, isDefault, archived, sortOrder`

### 3.3 categories

分类。

| 字段 | 类型 | 说明 |
|---|---|---|
| id | string | 主键 |
| name | string | 分类名 |
| direction | string | expense、income、transfer |
| color | string | 颜色 |
| icon | string | 图标 |
| parentId | string | 父分类 |
| budgetId | string | 关联预算 |
| note | string | 备注 |
| archived | boolean | 是否归档 |
| sortOrder | number | 排序 |
| createdAt | string | 创建时间 |
| updatedAt | string | 更新时间 |

索引：`id, direction, parentId, budgetId, archived, sortOrder`

### 3.4 tags

标签。

| 字段 | 类型 | 说明 |
|---|---|---|
| id | string | 主键 |
| name | string | 标签名 |
| color | string | 颜色 |
| archived | boolean | 是否归档 |
| sortOrder | number | 排序 |
| createdAt | string | 创建时间 |
| updatedAt | string | 更新时间 |

索引：`id, archived, sortOrder`

### 3.5 transactions

账单流水。

| 字段 | 类型 | 说明 |
|---|---|---|
| id | string | 主键 |
| direction | string | expense、income、transfer |
| amount | number | 金额 |
| date | string | 日期 |
| time | string | 时间 |
| occurredAt | string | 完整发生时间 |
| categoryId | string | 分类 |
| categoryName | string | 分类冗余名 |
| accountId | string | 账户 |
| accountName | string | 账户冗余名 |
| item | string | 项目 |
| tagIds | string[] | 标签 ID |
| tagNames | string[] | 标签冗余名 |
| note | string | 备注 |
| status | string | posted、pending、ignored |
| source | string | manual、template、import |
| relatedTransactionId | string | 转账关联账单 |
| createdAt | string | 创建时间 |
| updatedAt | string | 更新时间 |

索引：`id, direction, date, occurredAt, categoryId, accountId, status, source, createdAt`

### 3.6 budgets

预算。

| 字段 | 类型 | 说明 |
|---|---|---|
| id | string | 主键 |
| name | string | 预算名 |
| period | string | month、week、year |
| amount | number | 预算金额 |
| categoryId | string | 关联分类 |
| color | string | 颜色 |
| enabled | boolean | 是否启用 |
| createdAt | string | 创建时间 |
| updatedAt | string | 更新时间 |

索引：`id, period, categoryId, enabled`

### 3.7 quickTemplates

快捷记账模板。

| 字段 | 类型 | 说明 |
|---|---|---|
| id | string | 主键 |
| name | string | 模板名 |
| type | string | 支出、收入、还款、转账 |
| amount | number | 默认金额 |
| categoryId | string | 分类 |
| accountId | string | 账户 |
| item | string | 项目 |
| tagIds | string[] | 标签 |
| note | string | 备注 |
| icon | string | 图标 |
| color | string | 颜色 |
| sortOrder | number | 排序 |
| enabled | boolean | 是否启用 |
| createdAt | string | 创建时间 |
| updatedAt | string | 更新时间 |

索引：`id, direction, enabled, sortOrder`

### 3.8 settings

设置。

| 字段 | 类型 | 说明 |
|---|---|---|
| id | string | 主键，默认 default |
| defaultAccountId | string | 默认账户 |
| currency | string | CNY |
| decimalPlaces | number | 小数位数 |
| thousandSeparator | boolean | 千位分隔符 |
| dailyReminder | boolean | 每日提醒 |
| monthlyBudgetReminder | boolean | 月度预算提醒 |
| billDueReminder | boolean | 账单到期提醒 |
| productUpdateNotice | boolean | 活动通知 |
| loginProtection | boolean | 登录保护 |
| twoFactorAuth | boolean | 二次验证 |
| autoLockMinutes | number | 自动锁定 |
| privacyMode | boolean | 隐私模式 |
| cloudSync | boolean | 云同步 |
| backupFrequency | string | 备份频率 |
| autoCategoryRule | boolean | 自动分类 |
| autoTagMatch | boolean | 自动匹配标签 |
| mergeDuplicate | boolean | 合并重复交易 |
| themeMode | string | light、dark |
| defaultHomeView | string | dashboard、entry |
| pageSize | number | 每页显示数 |
| chartPalette | string[] | 图表配色 |
| categoryBudgets | Record<string, number> | 分类月度预算，key 为分类 id |
| lastBackupAt | string | 上次本地备份时间 |
| lastSyncAt | string | 上次同步时间 |
| syncStatus | string | synced、syncing、disabled |
| memberExpiresAt | string | 会员有效期 |
| feedbackHistory | SettingsMessage[] | 本地反馈记录 |
| supportHistory | SettingsMessage[] | 本地客服请求记录 |
| updatedAt | string | 更新时间 |

索引：`id`

### 3.9 notifications

通知。

| 字段 | 类型 | 说明 |
|---|---|---|
| id | string | 主键 |
| title | string | 标题 |
| body | string | 内容 |
| type | string | 类型 |
| read | boolean | 是否已读 |
| createdAt | string | 创建时间 |

索引：`id, read, createdAt`

### 3.10 syncStatus

同步状态目前并入 `appSettings` 保存，不再单独建表。这样设置中心、头像菜单和备份导出使用同一份状态，避免同一状态在多个表中重复维护。

| 字段 | 类型 | 说明 |
|---|---|---|
| syncStatus | string | synced、syncing、disabled |
| lastBackupAt | string | 上次备份 |
| lastSyncAt | string | 上次同步 |
| storageUsed | number | 运行时根据本地数据体积估算 |

## 4. 统计派生数据

统计不单独入库，运行时从 transactions 派生：

1. 今日支出。
2. 今日收入。
3. 本月支出。
4. 本月收入。
5. 结余。
6. 预算使用率。
7. 分类占比。
8. 趋势图数据。
9. 热力图数据。
10. 账户余额概览。

## 5. 初始化种子数据

初始化时写入：

1. 用户小简。
2. 默认账户 4 个。
3. 支出分类 8 个。
4. 收入分类 4 个。
5. 标签 8 个。
6. 预算 5 个。
7. 快捷模板 6 个。
8. 最近交易 20-40 条，用于还原截图。
9. 设置默认值。
10. 同步状态默认值。

## 6. 查询设计

### 6.1 明细查询

输入：

1. 日期范围。
2. 类型。
3. 账户。
4. 分类。
5. 金额范围。
6. 标签。
7. 搜索关键词。
8. 页码。
9. 每页条数。

输出：

1. records。
2. totalCount。
3. summary。

### 6.2 看板查询

输入：日期范围。

输出：

1. metric cards。
2. trend series。
3. category ranking。
4. budget progress。
5. heatmap values。
6. recent transactions。
7. account balances。

### 6.3 记账页查询

输出：

1. active categories。
2. active accounts。
3. active tags。
4. quick templates。
5. today overview。
6. recent transactions。
7. frequent categories。
