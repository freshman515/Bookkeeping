# 前端设计文档

## 1. 视觉目标

目标视觉完全参考 `ui` 目录截图：

1. 白色和浅灰蓝为主背景。
2. 主品牌色为亮蓝 `#2f6bff`。
3. 卡片圆角约 `14-18px`。
4. 控件圆角约 `10-14px`。
5. 阴影轻、边框浅。
6. 图标使用彩色方形或圆角底。
7. 侧栏和顶部栏留白充足。
8. 表格密度适中，信息多但不拥挤。

## 2. Design Tokens

建议定义：

```css
:root {
  --app-bg: #f7f9fd;
  --surface: #ffffff;
  --surface-soft: #f8fbff;
  --line: #e6ebf5;
  --line-strong: #d7dfef;
  --text: #182033;
  --text-muted: #8a93a6;
  --primary: #2f6bff;
  --primary-soft: #eef4ff;
  --success: #18c58f;
  --danger: #ff4d5e;
  --warning: #ff8a1f;
  --purple: #8b5cf6;
  --radius-card: 16px;
  --radius-control: 12px;
  --shadow-card: 0 12px 32px rgba(29, 45, 80, 0.06);
}
```

## 3. 组件体系

### 3.1 Layout

1. `AppShell`
2. `SidebarNav`
3. `TopBar`
4. `StreakCard`
5. `UserProfilePopover`
6. `PageContainer`

### 3.2 Base Components

1. `BaseButton`
2. `BaseInput`
3. `BaseSelect`
4. `BaseSegmented`
5. `BaseSwitch`
6. `BaseCard`
7. `IconTile`
8. `ProgressBar`
9. `TagPill`
10. `AmountText`

### 3.3 Business Components

1. `QuickEntryPanel`
2. `CategoryIconPicker`
3. `AccountSelect`
4. `TransactionTable`
5. `TransactionDetailPanel`
6. `MetricCard`
7. `TrendChart`
8. `DonutChart`
9. `BudgetProgressList`
10. `HeatmapCalendar`
11. `CategoryCard`
12. `CategoryEditorPanel`
13. `SettingsSection`

## 4. 全局布局规格

### 4.1 Sidebar

宽度：`224px`。

布局：

1. 品牌区高度约 `88px`。
2. 导航项高度 `52px`。
3. 导航项图标 `22px`。
4. 当前项背景为蓝色渐变浅底。
5. 左侧活动竖线宽 `3px`。

### 4.2 TopBar

高度约 `76px`。

布局：

1. 菜单按钮左侧。
2. 搜索框宽 `420-460px`。
3. 日期选择器宽 `220-260px`。
4. 通知、头像、用户名右侧。

### 4.3 Content

主区域左右 padding：`24px`。

页面最大宽度不强制居中，按照截图铺满剩余空间。

## 5. 页面视觉规格

### 5.1 记账页

主布局：中间大卡片 + 右侧信息栏。

比例：

1. 主卡片约占 70%。
2. 右侧栏约占 30%。

主卡片：

1. 标题大号。
2. 账单类型横向三段。
3. 金额输入高度约 `86px`。
4. 分类图标横向排列。
5. 表单为两列。
6. 备注横跨全宽。
7. 保存按钮左大右小。

右侧栏：

1. 今日总览。
2. 最近记录。
3. 预算进度。
4. 常用分类。

### 5.2 看板页

布局：

1. 顶部四张指标卡横向排列。
2. 第二行：趋势图大卡 + 环形图中卡 + 预算进度侧卡。
3. 第三行：账户余额、最近记录、热力图。
4. 底部本周概览横向四卡。

### 5.3 明细页

布局：

1. 左侧主区域，右侧详情面板。
2. 筛选卡在顶部。
3. 快捷筛选在筛选卡下方。
4. 表格卡占主体。
5. 右侧详情面板固定宽度约 `260px`。

### 5.4 分类管理页

布局：

1. 左侧分类内容区。
2. 右侧编辑面板。
3. 分类卡片 `4列 x 多行`。
4. 推荐模板在底部。

### 5.5 设置页

布局：

1. 左侧设置主表单。
2. 右侧状态栏。
3. 每个设置分组为横向卡片。
4. 底部固定操作按钮区域。

## 6. 交互规范

### 6.1 自动筛选

明细页所有筛选控件修改后自动生效。

搜索输入 debounce：`250-350ms`。

### 6.2 侧栏详情

点击表格行后打开或刷新右侧详情面板。

关闭按钮只关闭面板，不清空筛选。

### 6.3 头像面板

点击头像打开。

点击外部关闭。

面板右上浮出，宽约 `320px`。

### 6.4 保存反馈

所有保存动作成功后显示 toast。

错误使用红色提示。

## 7. 图标规范

优先使用 `lucide-vue-next`。

图标与截图对应：

| 功能 | 图标建议 |
|---|---|
| 记账 | SquarePen |
| 看板 | Grid2X2 |
| 明细 | ReceiptText |
| 分类 | Folder |
| 账户 | CreditCard |
| 设置 | Settings |
| 餐饮 | Utensils |
| 交通 | Bus |
| 购物 | ShoppingCart |
| 住房 | House |
| 医疗 | BriefcaseMedical |
| 教育 | BookOpen |
| 通知 | Bell |
| 搜索 | Search |

## 8. 响应式策略

第一优先级为桌面 1448px 宽截图还原。

响应式规则：

1. 小于 `1100px` 时右侧栏下移。
2. 小于 `900px` 时侧栏改为顶部横向或折叠。
3. 小于 `720px` 时表格横向滚动。
4. 表单从两列变一列。

## 9. 浏览器验证

每次完成页面需要检查：

1. 截图对比目标图片。
2. 主内容无无意义横向溢出。
3. 控制台无 error/warn。
4. 交互状态准确。
5. 按钮、输入框、下拉框都可操作。
