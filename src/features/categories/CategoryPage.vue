<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import {
  Archive,
  BookOpen,
  BriefcaseBusiness,
  Bus,
  Check,
  Circle,
  Coins,
  Folder,
  Home,
  MoreHorizontal,
  Pencil,
  Pill,
  Plus,
  Receipt,
  Repeat,
  Search,
  Shirt,
  ShoppingBag,
  Sparkles,
  Tags,
  Utensils,
  Wallet,
  X,
} from 'lucide-vue-next'
import BaseButton from '../../components/base/BaseButton.vue'
import BaseDrawer from '../../components/feedback/BaseDrawer.vue'
import BaseInput from '../../components/base/BaseInput.vue'
import BaseSelect from '../../components/base/BaseSelect.vue'
import { useBookkeepingStore } from '../../stores/bookkeepingStore'
import { useUiStore } from '../../stores/uiStore'
import type { Category } from '../../types/category'
import type { TransactionType } from '../../types/transaction'
import { formatMoney } from '../../utils/money'

type CategoryTab = TransactionType | 'tags'

interface CategoryForm {
  name: string
  type: TransactionType
  color: string
  icon: string
  parentId: string
  note: string
  budgetId: string
}

const store = useBookkeepingStore()
const ui = useUiStore()
const router = useRouter()
const selectedTab = ref<CategoryTab>('expense')
const editing = ref<Category | null>(null)
const isCreating = ref(false)
const saving = ref(false)
const errorMessage = ref('')
const showTip = ref(true)
const tagDrawerOpen = ref(false)
const actionDrawerOpen = ref(false)
const budgetDrawerOpen = ref(false)
const tagSaving = ref(false)
const tagError = ref('')
const templatesExpanded = ref(false)
const actionCategory = ref<Category | null>(null)
const budgetCategory = ref<Category | null>(null)
const budgetDraft = ref('')
const budgetError = ref('')
const categoryKeyword = ref('')
const advancedEditorOpen = ref(false)
const suppressTabReset = ref(false)

const form = reactive<CategoryForm>({
  name: '',
  type: 'expense',
  color: '#2f6bff',
  icon: 'utensils',
  parentId: '',
  note: '',
  budgetId: '',
})
const tagForm = reactive({
  name: '',
  color: '#2f6bff',
})

const tabOptions: Array<{ value: CategoryTab; label: string }> = [
  { value: 'expense', label: '支出分类' },
  { value: 'income', label: '收入分类' },
  { value: 'repayment', label: '还款分类' },
  { value: 'transfer', label: '转账分类' },
  { value: 'tags', label: '标签' },
]

const typeOptions = [
  { value: 'expense', label: '支出' },
  { value: 'income', label: '收入' },
  { value: 'repayment', label: '还款' },
  { value: 'transfer', label: '转账' },
]

const colorOptions = ['#2f6bff', '#62d6b3', '#9b6cff', '#ffb15c', '#f472b6', '#7dd3fc']
const iconOptions = ['utensils', 'bus', 'shopping-bag', 'home', 'pill', 'book', 'wallet', 'briefcase', 'receipt', 'repeat']
const expenseDisplayOrder = ['餐饮', '交通', '购物', '住房', '医疗', '教育', '娱乐', '日用']
const defaultCategoryBudgets: Record<string, number> = {
  餐饮: 1500,
  交通: 1000,
  购物: 1200,
  住房: 1500,
  娱乐: 600,
  教育: 800,
  医疗: 800,
  日用: 800,
}
const templateMap: Record<string, Array<{ name: string; type: TransactionType; color: string; icon: string }>> = {
  日常生活: [
    { name: '餐饮', type: 'expense', color: '#ef4444', icon: 'utensils' },
    { name: '交通', type: 'expense', color: '#0f766e', icon: 'bus' },
    { name: '日用', type: 'expense', color: '#2563eb', icon: 'shopping-bag' },
  ],
  学生党: [
    { name: '学习', type: 'expense', color: '#2f6bff', icon: 'book' },
    { name: '餐饮', type: 'expense', color: '#ef4444', icon: 'utensils' },
    { name: '生活费', type: 'income', color: '#22c55e', icon: 'wallet' },
  ],
  精简必备: [
    { name: '餐饮', type: 'expense', color: '#ef4444', icon: 'utensils' },
    { name: '工资', type: 'income', color: '#22c55e', icon: 'wallet' },
  ],
  家庭记账: [
    { name: '家居', type: 'expense', color: '#7c3aed', icon: 'home' },
    { name: '医疗', type: 'expense', color: '#ef4444', icon: 'pill' },
  ],
  生意经营: [
    { name: '采购', type: 'expense', color: '#f59e0b', icon: 'shopping-bag' },
    { name: '销售收入', type: 'income', color: '#22c55e', icon: 'coins' },
  ],
  自由职业: [
    { name: '项目收入', type: 'income', color: '#22c55e', icon: 'briefcase' },
    { name: '软件订阅', type: 'expense', color: '#2f6bff', icon: 'receipt' },
  ],
}

const iconMap = {
  book: BookOpen,
  briefcase: BriefcaseBusiness,
  bus: Bus,
  circle: Circle,
  coins: Coins,
  home: Home,
  pill: Pill,
  receipt: Receipt,
  repeat: Repeat,
  shirt: Shirt,
  'shopping-bag': ShoppingBag,
  utensils: Utensils,
  wallet: Wallet,
}

const currentType = computed<TransactionType>(() => (selectedTab.value === 'tags' ? 'expense' : selectedTab.value))
const visibleCategories = computed(() =>
  store.activeCategories.filter((category) => category.type === currentType.value),
)
const expenseCategories = computed(() =>
  [...store.activeCategories]
    .filter((category) => category.type === 'expense')
    .sort((first, second) => {
      const firstIndex = expenseDisplayOrder.indexOf(first.name)
      const secondIndex = expenseDisplayOrder.indexOf(second.name)
      return (firstIndex === -1 ? Number.MAX_SAFE_INTEGER : firstIndex) - (secondIndex === -1 ? Number.MAX_SAFE_INTEGER : secondIndex)
    }),
)
const incomeCategories = computed(() => store.activeCategories.filter((category) => category.type === 'income'))

function makeCategoryCards(categories: Category[], type: TransactionType) {
  const typeTotal = store.monthTransactions
    .filter((transaction) => transaction.type === type)
    .reduce((total, transaction) => total + transaction.amount, 0)

  return categories.map((category) => {
    const transactions = store.monthTransactions.filter((transaction) => transaction.categoryId === category.id)
    const amount = transactions.reduce((total, transaction) => total + transaction.amount, 0)
    return {
      ...category,
      amount,
      count: transactions.length,
      percent: Math.round((amount / Math.max(typeTotal, 1)) * 1000) / 10,
    }
  })
}

const categoryCards = computed(() => makeCategoryCards(visibleCategories.value, currentType.value))
const expenseCategoryCards = computed(() => makeCategoryCards(expenseCategories.value, 'expense'))
const incomeCategoryCards = computed(() => makeCategoryCards(incomeCategories.value, 'income'))
const filteredCategoryCards = computed(() => {
  const keyword = categoryKeyword.value.trim().toLowerCase()
  if (!keyword) return categoryCards.value
  return categoryCards.value.filter((category) => category.name.toLowerCase().includes(keyword))
})
const filteredTags = computed(() => {
  const keyword = categoryKeyword.value.trim().toLowerCase()
  if (!keyword) return store.activeTags
  return store.activeTags.filter((tag) => tag.name.toLowerCase().includes(keyword))
})
const selectedCategory = computed(() => (isCreating.value ? null : editing.value))
const editorOpen = computed(() => isCreating.value || Boolean(editing.value))
const parentOptions = computed(() => [{ value: '', label: '无（一级分类）' }])
const templateNames = computed(() => Object.keys(templateMap))
const visibleTemplateNames = computed(() => (templatesExpanded.value ? templateNames.value : templateNames.value.slice(0, 4)))
const budgetOptions = computed(() => [
  { value: '', label: '不关联预算' },
  ...categoryCards.value.map((category) => ({
    value: category.id,
    label: `${category.name}预算（本月 ${formatMoney(category.amount)} / ${formatMoney(categoryBudget(category))}）`,
  })),
])
const selectedBudgetCategory = computed(() => budgetCategory.value ?? selectedCategory.value)
const actionCategoryStats = computed(() => {
  if (!actionCategory.value) return null
  return categoryCards.value.find((category) => category.id === actionCategory.value?.id)
    ?? expenseCategoryCards.value.find((category) => category.id === actionCategory.value?.id)
    ?? incomeCategoryCards.value.find((category) => category.id === actionCategory.value?.id)
    ?? null
})

function categoryIcon(icon: string) {
  return iconMap[icon as keyof typeof iconMap] ?? Tags
}

function tabForType(type: TransactionType): CategoryTab {
  return type
}

function categoryTypeLabel(type: TransactionType): string {
  return {
    expense: '支出',
    income: '收入',
    repayment: '还款',
    transfer: '转账',
  }[type]
}

function selectCategoryTab(tab: CategoryTab): void {
  selectedTab.value = tab
}

function syncTabToType(type: TransactionType): void {
  const nextTab = tabForType(type)
  if (selectedTab.value === nextTab) return
  suppressTabReset.value = true
  selectedTab.value = nextTab
}

function resetForm(type: TransactionType = currentType.value): void {
  editing.value = null
  form.name = ''
  form.type = type
  form.color = type === 'income' ? '#22c55e' : type === 'repayment' ? '#d97706' : type === 'transfer' ? '#64748b' : '#2f6bff'
  form.icon = type === 'income' ? 'wallet' : type === 'repayment' ? 'receipt' : type === 'transfer' ? 'repeat' : 'utensils'
  form.parentId = ''
  form.note = ''
  form.budgetId = ''
  errorMessage.value = ''
}

function startCreate(): void {
  isCreating.value = true
  advancedEditorOpen.value = false
  resetForm(currentType.value)
}

function startCreateFor(type: TransactionType): void {
  isCreating.value = true
  advancedEditorOpen.value = false
  resetForm(type)
}

function populateForm(category: Category): void {
  form.name = category.name
  form.type = category.type
  form.color = category.color
  form.icon = category.icon
  form.parentId = ''
  form.note = ''
  form.budgetId = category.id
  errorMessage.value = ''
}

function categoryBudget(category: Pick<Category, 'id' | 'type' | 'name'>): number {
  if (category.type !== 'expense') return 0
  return store.settings?.categoryBudgets?.[category.id] ?? defaultCategoryBudgets[category.name] ?? 800
}

function editCategory(category: Category): void {
  syncTabToType(category.type)
  isCreating.value = false
  editing.value = category
  advancedEditorOpen.value = false
  populateForm(category)
}

async function submit(): Promise<void> {
  if (!form.name.trim()) {
    errorMessage.value = '请输入分类名称'
    return
  }

  saving.value = true
  errorMessage.value = ''
  try {
    const category = await store.saveCategory(
      {
        name: form.name,
        type: form.type,
        color: form.color,
        icon: form.icon,
      },
      editing.value?.id,
    )
    ui.showToast(editing.value ? '分类已更新' : '分类已添加')
    syncTabToType(category.type)
    isCreating.value = false
    editing.value = category
    populateForm(category)
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : '保存失败'
    ui.showToast(errorMessage.value, 'danger')
  } finally {
    saving.value = false
  }
}

async function archiveCategory(): Promise<void> {
  if (!editing.value) return
  const confirmed = await ui.confirm({
    title: '停用这个分类？',
    message: `${editing.value.name}\n停用后不会出现在记账分类中，历史账单仍会保留。`,
    confirmText: '停用分类',
    tone: 'danger',
  })
  if (!confirmed) return
  await store.removeCategory(editing.value.id)
  ui.showToast('分类已停用，历史账单已保留', 'info')
  isCreating.value = false
  resetForm(currentType.value)
}

function cancelEditor(): void {
  isCreating.value = false
  resetForm(currentType.value)
}

async function batchOrganize(): Promise<void> {
  const sortedIds = [...categoryCards.value]
    .sort((first, second) => second.count - first.count || second.amount - first.amount || first.name.localeCompare(second.name))
    .map((category) => category.id)
  if (sortedIds.length === 0) {
    ui.showToast('当前没有可整理的分类', 'info')
    return
  }
  await store.reorderCategories(sortedIds)
  editing.value = null
  ui.showToast(`已按本月使用频率整理 ${sortedIds.length} 个分类`, 'success')
}

async function importTemplate(templateName = '日常生活'): Promise<void> {
  const template = templateMap[templateName] ?? templateMap['日常生活'] ?? []
  let added = 0
  for (const item of template) {
    const exists = store.activeCategories.some((category) => category.name === item.name && category.type === item.type)
    if (!exists) {
      await store.saveCategory(item)
      added += 1
    }
  }
  ui.showToast(added > 0 ? `已导入 ${templateName} 模板` : `${templateName} 模板已存在`, added > 0 ? 'success' : 'info')
}

function moreCategoryAction(category: Category): void {
  actionCategory.value = category
  actionDrawerOpen.value = true
}

function editActionCategory(): void {
  if (!actionCategory.value) return
  editCategory(actionCategory.value)
  actionDrawerOpen.value = false
}

async function viewCategoryTransactions(category = actionCategory.value): Promise<void> {
  if (!category) return
  actionDrawerOpen.value = false
  await store.applyFilters({
    keyword: '',
    type: category.type,
    categoryId: category.id,
    accountId: '',
    tagId: '',
    status: 'all',
    minAmount: '',
    maxAmount: '',
  })
  await router.push({ name: 'transactions' })
}

async function duplicateCategory(): Promise<void> {
  if (!actionCategory.value) return
  const source = actionCategory.value
  const copyName = `${source.name}副本`
  const category = await store.saveCategory({
    name: copyName,
    type: source.type,
    color: source.color,
    icon: source.icon,
  })
  actionDrawerOpen.value = false
  editCategory(category)
  ui.showToast('分类副本已创建', 'success')
}

async function deleteActionCategory(): Promise<void> {
  if (!actionCategory.value) return
  editCategory(actionCategory.value)
  actionDrawerOpen.value = false
  await archiveCategory()
}

function openTagDrawer(): void {
  tagForm.name = ''
  tagForm.color = '#2f6bff'
  tagError.value = ''
  tagDrawerOpen.value = true
}

async function submitTag(): Promise<void> {
  const name = tagForm.name.trim()
  if (!name) {
    tagError.value = '请输入标签名称'
    return
  }
  if (store.activeTags.some((tag) => tag.name === name)) {
    tagError.value = '标签已存在'
    return
  }
  tagSaving.value = true
  tagError.value = ''
  try {
    await store.saveTag(name, tagForm.color)
    ui.showToast('标签已添加', 'success')
    tagDrawerOpen.value = false
  } catch (error) {
    tagError.value = error instanceof Error ? error.message : '保存失败'
    ui.showToast(tagError.value, 'danger')
  } finally {
    tagSaving.value = false
  }
}

function showMoreTemplates(): void {
  templatesExpanded.value = !templatesExpanded.value
}

function changeIcon(): void {
  const index = iconOptions.indexOf(form.icon)
  form.icon = iconOptions[(index + 1) % iconOptions.length] ?? iconOptions[0] ?? 'circle'
}

function addColor(): void {
  const nextColor = '#14b8a6'
  form.color = nextColor
  ui.showToast('已使用新的分类颜色', 'info')
}

function createBudget(categoryOverride?: Category): void {
  const category = categoryOverride ?? selectedCategory.value
  if (!category) {
    ui.showToast('请先选择一个分类', 'info')
    return
  }
  budgetCategory.value = category
  budgetDraft.value = String(categoryBudget(category) || 800)
  budgetError.value = ''
  budgetDrawerOpen.value = true
}

async function saveBudget(): Promise<void> {
  const category = selectedBudgetCategory.value
  if (!category) return
  const amount = Number(budgetDraft.value)
  if (!Number.isFinite(amount) || amount <= 0) {
    budgetError.value = '请输入大于 0 的预算金额'
    return
  }
  if (!store.settings) return
  await store.saveSettings({
    ...store.settings,
    categoryBudgets: {
      ...(store.settings.categoryBudgets ?? {}),
      [category.id]: amount,
    },
    updatedAt: new Date().toISOString(),
  })
  form.budgetId = category.id
  budgetDrawerOpen.value = false
  budgetCategory.value = null
  ui.showToast(`${category.name}预算已保存`, 'success')
}

function closeBudgetDrawer(): void {
  budgetDrawerOpen.value = false
  budgetCategory.value = null
  budgetError.value = ''
}

function openBudgetFromAction(): void {
  if (!actionCategory.value) return
  const category = actionCategory.value
  actionDrawerOpen.value = false
  createBudget(category)
}

watch(selectedTab, () => {
  if (suppressTabReset.value) {
    suppressTabReset.value = false
    return
  }
  isCreating.value = false
  categoryKeyword.value = ''
  resetForm(currentType.value)
})

watch(
  categoryCards,
  (categories) => {
    if (selectedTab.value === 'tags' || isCreating.value) return
    if (editing.value && categories.some((category) => category.id === editing.value?.id)) return
    editing.value = null
    resetForm(currentType.value)
  },
)
</script>

<template>
  <div class="category-page" :class="{ 'editor-open': editorOpen }">
    <main class="category-main">
      <header class="category-head">
        <div>
          <h1><Folder :size="28" aria-hidden="true" />分类管理</h1>
          <p>管理收支分类，让记账更有条理</p>
        </div>
        <div class="head-actions">
          <button class="primary-action" type="button" @click="startCreate"><Plus :size="18" aria-hidden="true" />新增分类</button>
          <button type="button" @click="batchOrganize"><Pencil :size="18" aria-hidden="true" />整理分类</button>
          <button type="button" @click="importTemplate()"><Archive :size="18" aria-hidden="true" />导入模板</button>
        </div>
      </header>

      <section class="tab-shell" aria-label="分类标签页">
        <button
          v-for="tab in tabOptions"
          :key="tab.value"
          :class="{ active: selectedTab === tab.value }"
          type="button"
          @click="selectCategoryTab(tab.value)"
        >
          {{ tab.label }}
        </button>
      </section>

      <section v-if="showTip" class="tip-bar">
        <Sparkles :size="17" aria-hidden="true" />
        <span>拖拽卡片可调整排序，分类将在记账时展示为当前顺序</span>
        <button type="button" @click="showTip = false">知道了</button>
      </section>

      <section class="category-tools">
        <label class="category-search">
          <Search :size="18" aria-hidden="true" />
          <input v-model="categoryKeyword" type="search" placeholder="搜索分类或标签" />
        </label>
        <p v-if="selectedTab === 'tags'">分类表示钱花在哪里，标签表示账单的场景或属性。</p>
      </section>

      <template v-if="selectedTab !== 'tags'">
        <section class="category-section">
          <h2>{{ categoryTypeLabel(currentType) }}分类 <span>（{{ filteredCategoryCards.length }}）</span></h2>
          <div class="category-grid">
            <article
              v-for="category in filteredCategoryCards"
              :key="category.id"
              class="category-card"
              :class="{ selected: editing?.id === category.id }"
              :style="{ '--card-color': category.color }"
              @click="editCategory(category)"
            >
              <div class="card-top">
                <span class="card-icon">
                  <component :is="categoryIcon(category.icon)" :size="24" aria-hidden="true" />
                </span>
                <div class="card-title">
                  <strong>{{ category.name }}</strong>
                  <small>使用 {{ category.count }} 笔</small>
                </div>
                <button type="button" aria-label="更多操作" @click.stop="moreCategoryAction(category)"><MoreHorizontal :size="18" aria-hidden="true" /></button>
              </div>
              <div class="card-metrics">
                <b>本月 {{ formatMoney(category.amount) }}</b>
                <em>占{{ categoryTypeLabel(category.type) }} {{ category.percent }}%</em>
              </div>
              <i :aria-label="`占本月${categoryTypeLabel(category.type)} ${category.percent}%`">
                <span :style="{ width: `${Math.min(100, category.percent)}%` }" />
              </i>
            </article>
            <p v-if="filteredCategoryCards.length === 0" class="empty-state">没有找到匹配的分类</p>
            <button class="add-category-card" type="button" @click="startCreateFor(currentType)"><Plus :size="22" aria-hidden="true" />新增分类</button>
          </div>
        </section>
      </template>

      <section v-else class="tag-section">
        <h2>标签 <span>（{{ filteredTags.length }}）</span></h2>
        <div class="tag-grid">
          <span v-for="tag in filteredTags" :key="tag.id" :style="{ '--tag-color': tag.color }">{{ tag.name }}</span>
          <p v-if="filteredTags.length === 0" class="empty-state">没有找到匹配的标签</p>
          <button type="button" @click="openTagDrawer"><Plus :size="18" aria-hidden="true" />新增标签</button>
        </div>
      </section>

      <section class="template-panel">
        <div>
          <h2>推荐模板</h2>
          <button type="button" @click="showMoreTemplates">{{ templatesExpanded ? '收起模板' : '更多模板 ›' }}</button>
        </div>
        <div class="template-list">
          <button v-for="templateName in visibleTemplateNames" :key="templateName" type="button" @click="importTemplate(String(templateName))">
            {{ templateName }}
          </button>
        </div>
      </section>
    </main>

    <aside v-if="editorOpen" class="editor-side">
      <div class="editor-head">
        <h2>{{ isCreating ? '新增分类' : '编辑分类' }}</h2>
        <button type="button" aria-label="关闭编辑" @click="cancelEditor"><X :size="19" aria-hidden="true" /></button>
      </div>

      <form class="editor-form" @submit.prevent="submit">
        <div class="icon-preview" :style="{ '--preview-color': form.color }">
          <component :is="categoryIcon(form.icon)" :size="42" aria-hidden="true" />
        </div>
        <button class="change-icon" type="button" @click="changeIcon">更换图标</button>

        <section class="form-block">
          <h3>基础信息</h3>
          <BaseInput v-model="form.name" label="分类名称 *" maxlength="20" placeholder="例如：餐饮" />
          <BaseSelect v-model="form.type" label="分类类型" :options="typeOptions" />
          <label class="color-field">
            <span class="field-label">颜色</span>
            <div class="color-list">
              <button
                v-for="color in colorOptions"
                :key="color"
                :class="{ active: form.color === color }"
                :style="{ background: color }"
                type="button"
                @click="form.color = color"
              />
              <button class="add-color" type="button" @click="addColor">+</button>
            </div>
          </label>
        </section>

        <button class="advanced-editor-toggle" type="button" @click="advancedEditorOpen = !advancedEditorOpen">
          {{ advancedEditorOpen ? '收起高级设置' : '高级设置' }}
        </button>

        <section v-if="advancedEditorOpen" class="form-block">
          <BaseSelect v-model="form.parentId" label="父级分类" :options="parentOptions" />
          <div class="block-title">
            <h3>预算关联 <span>（可选）</span></h3>
            <button type="button" @click="createBudget()">+ 新建预算</button>
          </div>
          <BaseSelect v-model="form.budgetId" label="选择预算" :options="budgetOptions" />
          <BaseInput v-model="form.note" label="备注" maxlength="100" placeholder="填写备注信息（选填）" />
        </section>

        <section class="preview-card">
          <h3>预览 <span>（记账时将展示）</span></h3>
          <div>
            <span :style="{ background: form.color }">
              <component :is="categoryIcon(form.icon)" :size="22" aria-hidden="true" />
            </span>
            <p><strong>{{ form.name || '分类名称' }}</strong><small>{{ categoryTypeLabel(form.type) }}分类</small></p>
          </div>
        </section>

        <p v-if="errorMessage" class="form-error">{{ errorMessage }}</p>

        <div class="editor-actions">
          <BaseButton v-if="editing" variant="danger" @click="archiveCategory">
            <Archive :size="17" aria-hidden="true" />
            停用分类
          </BaseButton>
          <BaseButton variant="secondary" @click="cancelEditor">取消</BaseButton>
          <BaseButton :loading="saving" type="submit" variant="primary">
            <Check :size="17" aria-hidden="true" />
            保存
          </BaseButton>
        </div>
      </form>
    </aside>

    <BaseDrawer :open="tagDrawerOpen" title="新增标签" @close="tagDrawerOpen = false">
      <form class="tag-form" @submit.prevent="submitTag">
        <BaseInput v-model="tagForm.name" label="标签名称 *" maxlength="16" placeholder="例如：工作、通勤、家庭" :error="tagError" />
        <label class="tag-color-field">
          <span class="field-label">标签颜色</span>
          <div>
            <button
              v-for="color in colorOptions"
              :key="color"
              :class="{ active: tagForm.color === color }"
              :style="{ background: color }"
              type="button"
              @click="tagForm.color = color"
            />
          </div>
        </label>
        <section class="tag-preview">
          <span :style="{ '--tag-color': tagForm.color }">{{ tagForm.name || '标签名称' }}</span>
        </section>
        <div class="tag-actions">
          <BaseButton variant="secondary" @click="tagDrawerOpen = false">取消</BaseButton>
          <BaseButton :loading="tagSaving" type="submit" variant="primary">保存标签</BaseButton>
        </div>
      </form>
    </BaseDrawer>

    <BaseDrawer :open="actionDrawerOpen" title="分类操作" @close="actionDrawerOpen = false">
      <section v-if="actionCategory" class="category-action-panel">
        <div class="action-hero" :style="{ '--card-color': actionCategory.color }">
          <span>
            <component :is="categoryIcon(actionCategory.icon)" :size="24" aria-hidden="true" />
          </span>
          <div>
            <strong>{{ actionCategory.name }}</strong>
            <small>{{ categoryTypeLabel(actionCategory.type) }}分类</small>
          </div>
        </div>

        <div class="action-stats">
          <article>
            <span>本月金额</span>
            <b>{{ formatMoney(actionCategoryStats?.amount ?? 0) }}</b>
          </article>
          <article>
            <span>使用笔数</span>
            <b>{{ actionCategoryStats?.count ?? 0 }} 笔</b>
          </article>
          <article>
            <span>本月占比</span>
            <b>{{ actionCategoryStats?.percent ?? 0 }}%</b>
          </article>
          <article v-if="actionCategory.type === 'expense'">
            <span>预算</span>
            <b>{{ formatMoney(categoryBudget(actionCategory)) }}</b>
          </article>
        </div>

        <div class="action-list">
          <button type="button" @click="editActionCategory"><Pencil :size="17" aria-hidden="true" />编辑分类</button>
          <button type="button" @click="viewCategoryTransactions()"><Receipt :size="17" aria-hidden="true" />查看明细</button>
          <button v-if="actionCategory.type === 'expense'" type="button" @click="openBudgetFromAction"><Wallet :size="17" aria-hidden="true" />设置预算</button>
          <button type="button" @click="duplicateCategory"><Plus :size="17" aria-hidden="true" />复制分类</button>
          <button class="danger" type="button" @click="deleteActionCategory"><Archive :size="17" aria-hidden="true" />停用分类</button>
        </div>
      </section>
    </BaseDrawer>

    <BaseDrawer :open="budgetDrawerOpen" title="分类预算" @close="closeBudgetDrawer">
      <form v-if="selectedBudgetCategory" class="budget-form" @submit.prevent="saveBudget">
        <div class="action-hero" :style="{ '--card-color': selectedBudgetCategory.color }">
          <span>
            <component :is="categoryIcon(selectedBudgetCategory.icon)" :size="24" aria-hidden="true" />
          </span>
          <div>
            <strong>{{ selectedBudgetCategory.name }}</strong>
            <small>本月已用 {{ formatMoney(actionCategoryStats?.amount ?? categoryCards.find((item) => item.id === selectedBudgetCategory?.id)?.amount ?? 0) }}</small>
          </div>
        </div>
        <BaseInput v-model="budgetDraft" label="月度预算金额 *" min="0" step="0.01" type="number" placeholder="例如：1500" :error="budgetError" />
        <p>保存后会同步影响分类页预算选项和看板预算进度。</p>
        <div class="tag-actions">
          <BaseButton variant="secondary" @click="closeBudgetDrawer">取消</BaseButton>
          <BaseButton type="submit" variant="primary">保存预算</BaseButton>
        </div>
      </form>
    </BaseDrawer>
  </div>
</template>

<style scoped>
.category-page {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  height: 100%;
  min-height: 0;
  gap: 0;
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: 20px;
  background: var(--surface);
  box-shadow: var(--shadow-sm);
}

.category-page.editor-open {
  grid-template-columns: minmax(0, 1fr) 356px;
}

.category-main {
  display: grid;
  grid-auto-rows: max-content;
  min-height: 0;
  overflow: auto;
  gap: 10px;
  min-width: 0;
  padding: clamp(14px, 1.8vh, 22px);
}

.category-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
}

.category-head h1 {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0;
  color: var(--text);
  font-size: 26px;
}

.category-head p {
  margin: 8px 0 0;
  color: var(--text-muted);
  font-weight: 650;
}

.head-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: flex-end;
}

.head-actions button,
.template-panel button,
.tip-bar button,
.change-icon {
  display: inline-flex;
  min-height: 36px;
  align-items: center;
  gap: 7px;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: var(--surface);
  color: var(--text);
  padding: 0 12px;
  font-weight: 850;
}

.head-actions .primary-action {
  border-color: transparent;
  background: linear-gradient(135deg, var(--primary), #5d86ff);
  color: #fff;
}

.tab-shell {
  display: grid;
  width: min(100%, 720px);
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: var(--surface);
  grid-template-columns: repeat(5, minmax(0, 1fr));
}

.tab-shell button {
  min-height: 44px;
  border: 0;
  border-right: 1px solid var(--line-soft);
  background: transparent;
  color: var(--text-muted);
  font-size: 15px;
  font-weight: 900;
}

.tab-shell button:last-child {
  border-right: 0;
}

.tab-shell button.active {
  background: var(--primary-tint);
  color: var(--primary);
  box-shadow: inset 0 -2px 0 var(--primary);
}

.tip-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  border: 1px solid var(--primary-soft);
  border-radius: 12px;
  background: var(--primary-tint);
  color: var(--text-muted);
  padding: 10px 14px;
  font-weight: 750;
}

.tip-bar button {
  margin-left: auto;
  min-height: 28px;
  border: 0;
  background: transparent;
  color: var(--primary);
}

.category-tools {
  display: flex;
  align-items: center;
  gap: 12px;
  justify-content: space-between;
}

.category-tools p {
  margin: 0;
  color: var(--text-muted);
  font-size: 13px;
  font-weight: 750;
}

.category-search {
  display: flex;
  width: min(100%, 360px);
  min-height: 38px;
  align-items: center;
  gap: 9px;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: var(--surface-soft);
  color: var(--text-muted);
  padding: 0 12px;
}

.category-search input {
  width: 100%;
  min-width: 0;
  border: 0;
  outline: none;
  background: transparent;
  color: var(--text);
  font-weight: 750;
}

.category-search input::placeholder {
  color: var(--text-soft);
}

.category-section,
.tag-section {
  display: grid;
  gap: 12px;
}

.category-section h2,
.tag-section h2,
.template-panel h2 {
  margin: 0;
  color: var(--text);
  font-size: 19px;
}

.category-section h2 span,
.tag-section h2 span {
  color: var(--text-muted);
  font-weight: 600;
}

.category-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
}

.category-card,
.add-category-card {
  min-width: 0;
  border: 1px solid var(--line);
  border-radius: 13px;
  background: var(--surface);
  padding: 10px;
  text-align: left;
  box-shadow: var(--shadow-sm);
}

.category-card {
  display: grid;
  gap: 7px;
  cursor: pointer;
  transition:
    border-color 0.16s ease,
    transform 0.16s ease,
    box-shadow 0.16s ease;
}

.category-card:hover,
.category-card.selected {
  border-color: color-mix(in srgb, var(--card-color) 48%, var(--primary));
  transform: translateY(-1px);
}

.category-card.selected {
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--card-color) 18%, var(--surface)), var(--shadow-sm);
}

.card-top,
.card-metrics {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 9px;
}

.card-top button {
  border: 0;
  background: transparent;
  color: var(--text-muted);
}

.card-icon {
  display: grid;
  flex: 0 0 auto;
  width: 44px;
  height: 44px;
  place-items: center;
  border-radius: 13px;
  background: color-mix(in srgb, var(--card-color) 14%, var(--surface));
  color: var(--card-color);
}

.card-title {
  display: grid;
  min-width: 0;
  gap: 4px;
  margin-right: auto;
}

.category-card strong {
  color: var(--text);
  font-size: 16px;
}

.category-card small {
  color: var(--text-muted);
  font-size: 13px;
}

.card-metrics b,
.card-metrics em {
  color: var(--text);
  font-size: 13px;
  font-style: normal;
}

.card-metrics em {
  color: var(--text-soft);
}

.category-card i {
  display: block;
  overflow: hidden;
  height: 4px;
  border-radius: 999px;
  background: var(--line-soft);
}

.category-card i span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--card-color);
}

.add-category-card {
  display: grid;
  min-height: 52px;
  place-items: center;
  border-style: dashed;
  color: var(--primary);
  font-size: 15px;
  font-weight: 900;
  text-align: center;
}

.empty-state {
  display: grid;
  min-height: 96px;
  place-items: center;
  border: 1px dashed var(--line);
  border-radius: 13px;
  color: var(--text-muted);
  font-weight: 750;
}

.tag-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.tag-grid span,
.tag-grid button {
  display: inline-flex;
  min-height: 36px;
  align-items: center;
  border: 1px solid color-mix(in srgb, var(--tag-color, var(--primary)) 24%, var(--line));
  border-radius: 999px;
  background: color-mix(in srgb, var(--tag-color, var(--primary)) 10%, var(--surface));
  color: var(--text);
  padding: 0 13px;
  font-weight: 850;
}

.template-panel {
  display: grid;
  gap: 12px;
  border: 1px solid var(--line);
  border-radius: 14px;
  background: var(--surface);
  padding: 14px;
}

.template-panel > div:first-child {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.template-panel > div:first-child button {
  border: 0;
  color: var(--primary);
}

.template-list {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.template-list button {
  min-height: 32px;
  color: var(--text-muted);
  padding: 0 12px;
}

.tag-form {
  display: grid;
  gap: 16px;
}

.tag-color-field {
  display: grid;
  gap: 9px;
}

.tag-color-field div {
  display: flex;
  flex-wrap: wrap;
  gap: 11px;
}

.tag-color-field button {
  width: 26px;
  height: 26px;
  border: 1px solid transparent;
  border-radius: 9px;
}

.tag-color-field button.active {
  box-shadow: 0 0 0 3px var(--surface), 0 0 0 5px var(--primary);
}

.tag-preview {
  display: flex;
  align-items: center;
  min-height: 54px;
  border: 1px solid var(--line);
  border-radius: 14px;
  background: var(--surface);
  padding: 0 14px;
}

.tag-preview span {
  display: inline-flex;
  min-height: 34px;
  align-items: center;
  border: 1px solid color-mix(in srgb, var(--tag-color) 24%, var(--line));
  border-radius: 999px;
  background: color-mix(in srgb, var(--tag-color) 10%, var(--surface));
  color: var(--text);
  padding: 0 13px;
  font-weight: 850;
}

.tag-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.category-action-panel,
.budget-form {
  display: grid;
  gap: 14px;
}

.action-hero {
  display: grid;
  grid-template-columns: 48px minmax(0, 1fr);
  gap: 12px;
  align-items: center;
  border: 1px solid color-mix(in srgb, var(--card-color) 26%, var(--line));
  border-radius: 15px;
  background: color-mix(in srgb, var(--card-color) 9%, var(--surface));
  padding: 14px;
}

.action-hero > span {
  display: grid;
  width: 48px;
  height: 48px;
  place-items: center;
  border-radius: 14px;
  background: var(--card-color);
  color: #fff;
}

.action-hero strong,
.action-hero small {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.action-hero strong {
  color: var(--text);
  font-size: 17px;
}

.action-hero small {
  margin-top: 4px;
  color: var(--text-muted);
  font-weight: 750;
}

.action-stats {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.action-stats article {
  border: 1px solid var(--line);
  border-radius: 13px;
  background: var(--surface);
  padding: 12px;
}

.action-stats span,
.budget-form p {
  color: var(--text-muted);
  font-size: 13px;
  font-weight: 750;
}

.action-stats b {
  display: block;
  margin-top: 6px;
  color: var(--text);
}

.action-list {
  display: grid;
  gap: 9px;
}

.action-list button {
  display: flex;
  min-height: 42px;
  align-items: center;
  gap: 9px;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: var(--surface);
  color: var(--text);
  padding: 0 13px;
  font-weight: 850;
}

.action-list button:hover {
  border-color: var(--primary-soft);
  background: var(--primary-tint);
  color: var(--primary);
}

.action-list button.danger {
  color: var(--danger);
}

.budget-form p {
  margin: 0;
  line-height: 1.6;
}

.editor-side {
  border-left: 1px solid var(--line);
  background: var(--surface);
  min-height: 0;
  overflow: hidden;
}

.editor-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid var(--line);
  padding: 12px 16px;
}

.editor-head h2 {
  margin: 0;
  color: var(--text);
  font-size: 18px;
}

.editor-head button {
  border: 0;
  background: transparent;
  color: var(--text-muted);
}

.editor-form {
  display: grid;
  min-height: 0;
  overflow: auto;
  gap: 9px;
  padding: 12px 16px;
}

.icon-preview {
  display: grid;
  width: 68px;
  height: 68px;
  place-items: center;
  justify-self: center;
  border: 1px solid color-mix(in srgb, var(--preview-color) 38%, var(--line));
  border-radius: 18px;
  background: color-mix(in srgb, var(--preview-color) 14%, var(--surface));
  color: var(--preview-color);
}

.change-icon {
  justify-self: center;
  min-height: 32px;
}

.form-block {
  display: grid;
  gap: 10px;
}

.form-block h3,
.preview-card h3 {
  margin: 0;
  color: var(--text);
  font-size: 15px;
}

.advanced-editor-toggle {
  min-height: 36px;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: var(--surface-soft);
  color: var(--text-muted);
  font-weight: 850;
}

.block-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.block-title span,
.preview-card h3 span {
  color: var(--text-muted);
  font-weight: 600;
}

.block-title button {
  border: 0;
  background: transparent;
  color: var(--primary);
  font-weight: 850;
}

.color-field {
  display: grid;
  gap: 7px;
}

.color-list {
  display: flex;
  flex-wrap: wrap;
  gap: 11px;
}

.color-list button {
  width: 22px;
  height: 22px;
  border: 1px solid transparent;
  border-radius: 8px;
}

.color-list button.active {
  box-shadow: 0 0 0 3px var(--surface), 0 0 0 5px var(--primary);
}

.color-list .add-color {
  background: var(--surface);
  border-color: var(--line);
  color: var(--text-muted);
}

.preview-card {
  display: grid;
  gap: 8px;
  border: 1px solid var(--line);
  border-radius: 14px;
  background: var(--surface-soft);
  padding: 11px 12px;
}

.preview-card h3 {
  overflow: hidden;
  font-size: 14px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.preview-card h3 span {
  font-size: 12px;
}

.preview-card div {
  display: flex;
  align-items: center;
  gap: 12px;
}

.preview-card span {
  display: grid;
  width: 40px;
  height: 40px;
  place-items: center;
  border-radius: 12px;
  color: #fff;
}

.preview-card p,
.preview-card strong,
.preview-card small {
  display: block;
  margin: 0;
}

.preview-card small {
  margin-top: 2px;
  color: var(--text-muted);
}

.form-error {
  margin: 0;
  color: var(--danger);
  font-size: 13px;
}

.editor-actions {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 10px;
  margin-top: 2px;
}

.editor-form :deep(.field) {
  gap: 6px;
}

.editor-form :deep(.field-label) {
  font-size: 12px;
}

.editor-form :deep(.control) {
  min-height: 38px;
  border-radius: 10px;
}

.editor-actions :deep(.button) {
  min-height: 36px;
  padding-inline: 10px;
}

@media (max-width: 1180px) {
  .category-page,
  .category-page.editor-open {
    grid-template-columns: 1fr;
  }

  .editor-side {
    border-left: 0;
    border-top: 1px solid var(--line);
  }

  .category-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 680px) {
  .category-main {
    padding: 18px;
  }

  .category-head {
    align-items: stretch;
    flex-direction: column;
  }

  .category-tools {
    align-items: stretch;
    flex-direction: column;
  }

  .category-search {
    width: 100%;
  }

  .category-grid,
  .editor-actions {
    grid-template-columns: 1fr;
  }
}
</style>
