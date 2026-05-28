# 软件详细设计

## 1. 总体架构

技术栈保持 Vue 3 + TypeScript + Vite + Pinia + IndexedDB/Dexie。当前项目可以直接重构，不需要兼容旧数据，不需要数据库迁移。

架构分层：

| 层 | 职责 |
|---|---|
| UI 层 | 页面、布局、组件、弹窗、侧栏、表格、图表 |
| 状态层 | Pinia stores，管理业务状态和页面状态 |
| 服务层 | 账单、分类、账户、预算、设置等业务服务 |
| 数据层 | Dexie 数据库表、查询、初始化种子数据 |
| 工具层 | 金额、日期、统计、图表数据转换 |

## 2. 应用布局

### 2.1 AppShell

所有页面包在统一 `AppShell` 中。

组成：

1. `SidebarNav`
2. `TopBar`
3. `MainContent`
4. `UserProfilePopover`
5. `GlobalModalHost`
6. `ToastHost`

### 2.2 SidebarNav

左侧固定宽度，包含：

1. 品牌区
2. 导航菜单
3. 连续记账激励卡

导航配置：

```ts
[
  { route: '/', label: '记账', icon: 'square-pen' },
  { route: '/dashboard', label: '看板', icon: 'grid-2x2' },
  { route: '/transactions', label: '明细', icon: 'receipt-text' },
  { route: '/categories', label: '分类管理', icon: 'folder' },
  { route: '/accounts', label: '账户管理', icon: 'credit-card' },
  { route: '/settings', label: '设置', icon: 'settings' },
]
```

### 2.3 TopBar

顶部栏固定出现在主内容上方。

包含：

1. 菜单按钮
2. 全局搜索
3. 日期范围选择器
4. 通知按钮
5. 用户头像和下拉入口

全局搜索用于匹配：

1. 分类名
2. 项目名
3. 标签名
4. 金额
5. 备注

## 3. 页面设计

### 3.1 记账页

路由：`/`

页面组件：

1. `QuickEntryPanel`
2. `TodayOverviewCard`
3. `RecentRecordsCard`
4. `BudgetProgressCard`
5. `FrequentCategoriesCard`
6. `QuickTemplatesPanel`

主要交互：

1. 选择账单类型：支出、收入、转账。
2. 输入金额。
3. 选择分类。
4. 选择账户。
5. 选择日期时间。
6. 输入项目和可选标签。
7. 选择标签。
8. 输入备注。
9. 保存。
10. 保存并再记一笔。

保存逻辑：

1. 校验金额大于 0。
2. 校验类型存在。
3. 校验分类存在。
4. 校验账户存在。
5. 创建交易记录。
6. 刷新今日总览、最近记录、预算进度、常用分类。

### 3.2 财务看板

路由：`/dashboard`

页面组件：

1. `DashboardHeaderActions`
2. `MetricCardGrid`
3. `IncomeExpenseTrendCard`
4. `ExpenseCategoryDonutCard`
5. `BudgetProgressPanel`
6. `AccountBalanceOverview`
7. `DashboardRecentRecords`
8. `MonthlyHeatmapCard`
9. `WeeklyOverviewCards`

统计口径：

1. 支出 = 支出类型交易 + 还款类型交易。
2. 收入 = 收入类型交易。
3. 结余 = 收入 - 支出。
4. 预算使用率 = 支出 / 月预算。
5. 分类占比默认只统计支出分类，转账不计入。

### 3.3 明细页

路由：`/transactions`

页面组件：

1. `TransactionFilterPanel`
2. `TransactionShortcutFilters`
3. `TransactionToolbar`
4. `TransactionDataTable`
5. `TransactionDetailSidePanel`
6. `PaginationBar`

筛选项：

1. 日期范围
2. 账户
3. 分类
4. 类型
5. 金额范围
6. 标签
7. 搜索关键词
8. 快捷筛选

筛选交互：

1. 任意筛选项变更后自动刷新列表。
2. 搜索框输入需要 debounce。
3. 重置按钮清空全部筛选条件。

表格行为：

1. 支持单选和全选。
2. 选中行显示蓝色背景。
3. 点击行显示右侧详情。
4. 行操作菜单支持编辑、复制、删除。
5. 批量操作支持导出、批量编辑、删除。

### 3.4 分类管理页

路由：`/categories`

页面组件：

1. `CategoryTabs`
2. `CategorySortHint`
3. `CategoryCardGrid`
4. `CategoryTemplatePanel`
5. `CategoryEditorSidePanel`

功能：

1. 支出分类、收入分类、标签三种 Tab。
2. 分类卡片展示使用笔数、金额、占比、进度条。
3. 拖拽排序。
4. 新增分类。
5. 编辑分类。
6. 删除分类。
7. 选择图标。
8. 选择颜色。
9. 关联预算。
10. 导入模板。

### 3.5 账户管理页

截图没有单独提供账户管理页，但导航中包含。账户管理需要与整体风格一致。

建议实现：

1. 账户卡片列表。
2. 净资产概览。
3. 各账户余额。
4. 默认账户设置。
5. 新增、编辑、归档账户。
6. 账户流水入口。

### 3.6 设置页

路由：`/settings`

页面组件：

1. `ProfileSettingsSection`
2. `AccountingPreferenceSection`
3. `ReminderSettingsSection`
4. `SecuritySettingsSection`
5. `CloudSyncSettingsSection`
6. `AutomationRulesSection`
7. `ThemeSettingsSection`
8. `SettingsRightRail`

设置保存：

1. 表单修改先进入本地状态。
2. 点击保存设置后写入 IndexedDB。
3. “恢复默认”恢复默认设置。
4. “导出数据”生成 JSON 或 CSV。

### 3.7 用户头像面板

组件：`UserProfilePopover`

触发：

1. 点击顶部头像。
2. 点击用户名。

关闭：

1. 点击外部。
2. Esc。
3. 路由切换。

面板内容：

1. 用户资料。
2. 本月统计。
3. 菜单入口。
4. 浅色模式开关。
5. 隐私模式开关。
6. 查看个人资料。
7. 退出登录。

## 4. 状态管理

建议拆分 stores：

| Store | 职责 |
|---|---|
| `appStore` | 全局搜索、当前日期范围、侧栏折叠、用户菜单 |
| `transactionStore` | 交易列表、筛选、详情、批量选择 |
| `entryStore` | 快速记账表单、快捷模板 |
| `dashboardStore` | 看板统计和图表数据 |
| `categoryStore` | 分类、标签、模板、编辑状态 |
| `accountStore` | 账户、余额、默认账户 |
| `settingsStore` | 用户设置、系统状态 |
| `uiStore` | toast、confirm、drawer、modal |

## 5. 数据刷新策略

1. 记账成功后刷新：
   - 全量交易
   - 最近记录
   - 今日总览
   - 看板指标
   - 预算进度
   - 分类使用量
2. 明细筛选只影响明细页。
3. 看板和记账页必须使用全量数据，不受明细筛选影响。
4. 设置保存后只刷新相关模块。

## 6. 图表设计

图表建议继续使用 ECharts。

需要的图表：

1. 指标卡迷你趋势线。
2. 收支趋势折线图。
3. 分类占比环形图。
4. 预算进度条。
5. 月度支出热力图。
6. 周概览指标卡。

## 7. 验证方式

1. 每完成一个页面，使用浏览器截图。
2. 与 `ui` 目录对应图片进行视觉比对。
3. 检查所有功能入口是否存在。
4. 检查控制台无错误。
5. 检查构建和测试通过。
