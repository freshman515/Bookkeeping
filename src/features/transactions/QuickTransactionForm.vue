<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import dayjs from 'dayjs'
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  BookOpen,
  BriefcaseBusiness,
  Bus,
  CalendarDays,
  Calculator,
  CheckCircle2,
  Circle,
  Coins,
  CreditCard,
  Home,
  Pill,
  PlusCircle,
  ReceiptText,
  Repeat2,
  Shirt,
  ShoppingBag,
  Tag,
  Tags,
  Utensils,
  Wallet,
} from 'lucide-vue-next'
import BaseButton from '../../components/base/BaseButton.vue'
import BaseInput from '../../components/base/BaseInput.vue'
import { useBookkeepingStore } from '../../stores/bookkeepingStore'
import { useUiStore } from '../../stores/uiStore'
import type { Transaction, TransactionDraft, TransactionType } from '../../types/transaction'
import { currentTime, today } from '../../utils/date'
import { validateTransactionDraft } from '../../utils/validation'
import CategoryQuickPicker from './CategoryQuickPicker.vue'

const props = defineProps<{
  copySource?: Transaction | null
  copyToken?: number
  transaction?: Transaction | null
}>()

const emit = defineEmits<{
  saved: []
  cancel: []
}>()

const store = useBookkeepingStore()
const ui = useUiStore()
const router = useRouter()
const saving = ref(false)
const errorMessage = ref('')
const autoHint = ref('')

const draft = reactive<TransactionDraft>({
  date: today(),
  time: currentTime(),
  type: 'expense',
  categoryId: '',
  item: '',
  amount: 0,
  accountId: '',
  tagIds: [],
  note: '',
})

const categories = computed(() => store.activeCategories.filter((category) => category.type === draft.type))
const typeOptions: { value: TransactionType; label: string }[] = [
  { value: 'expense', label: '支出' },
  { value: 'income', label: '收入' },
  { value: 'repayment', label: '还款' },
  { value: 'transfer', label: '转账' },
]

const categoryIcons = {
  book: BookOpen,
  briefcase: BriefcaseBusiness,
  bus: Bus,
  circle: Circle,
  coins: Coins,
  home: Home,
  pill: Pill,
  receipt: ReceiptText,
  repeat: Repeat2,
  shirt: Shirt,
  'shopping-bag': ShoppingBag,
  utensils: Utensils,
  wallet: Wallet,
}

function typeIcon(type: TransactionType) {
  return {
    expense: ArrowDownToLine,
    income: ArrowUpFromLine,
    repayment: ReceiptText,
    transfer: Repeat2,
  }[type]
}

function iconComponent(icon: string) {
  return categoryIcons[icon as keyof typeof categoryIcons] ?? Tags
}

function suggestionVisual(transaction: Transaction) {
  const category = store.activeCategories.find((item) => item.id === transaction.categoryId)
  return {
    color: category?.color ?? '#2f6bff',
    icon: iconComponent(category?.icon ?? 'circle'),
  }
}

function normalizeKeyword(value: string): string {
  return value.trim().toLowerCase()
}

function findCategoryByName(name: string): string {
  return categories.value.find((category) => category.name === name)?.id ?? ''
}

function findTagByName(name: string): string {
  return store.activeTags.find((tag) => tag.name === name)?.id ?? ''
}

function hasKeyword(value: string, keywords: string[]): boolean {
  return keywords.some((keyword) => value.includes(keyword))
}

function mergeTagIds(tagIds: string[]): void {
  const nextTagIds = tagIds.filter(Boolean)
  if (!nextTagIds.length) return
  draft.tagIds = Array.from(new Set([...draft.tagIds, ...nextTagIds]))
}

function categoryByKeyword(item: string): string {
  if (draft.type === 'income') {
    if (hasKeyword(item, ['工资', '薪资', '薪水', '社保工资'])) return findCategoryByName('工资')
    if (hasKeyword(item, ['奖金', '年终奖', '绩效'])) return findCategoryByName('奖金')
    if (hasKeyword(item, ['理财', '利息', '收益'])) return findCategoryByName('理财收益')
    if (hasKeyword(item, ['兼职', '外快', '副业'])) return findCategoryByName('兼职')
    return ''
  }
  if (draft.type === 'repayment') return findCategoryByName('还款')
  if (draft.type === 'transfer') return findCategoryByName('转账')

  if (hasKeyword(item, ['早餐', '午餐', '晚餐', '饭', '面', '米线', '奶茶', '咖啡', '小吃', '鸭头', '豆浆', '外卖'])) return findCategoryByName('餐饮')
  if (hasKeyword(item, ['地铁', '公交', '通勤', '打车', '停车', '油费', '高铁', '机票'])) return findCategoryByName('交通')
  if (hasKeyword(item, ['超市', '购物', '衣服', '裤', '鞋', '包', '电器', '数码'])) return findCategoryByName('购物')
  if (hasKeyword(item, ['房租', '物业', '水电', '燃气', '宽带', '住房'])) return findCategoryByName('住房')
  if (hasKeyword(item, ['纸巾', '洗衣', '牙膏', '指甲刀', '日用', '清洁'])) return findCategoryByName('日用')
  if (hasKeyword(item, ['电影', '游戏', '娱乐', '演出', '会员'])) return findCategoryByName('娱乐')
  if (hasKeyword(item, ['书', '课程', '学习', '培训', '教育'])) return findCategoryByName('教育')
  if (hasKeyword(item, ['药', '医院', '体检', '医疗'])) return findCategoryByName('医疗')
  return ''
}

function tagIdsByKeyword(item: string): string[] {
  const result: string[] = []
  if (hasKeyword(item, ['地铁', '公交', '通勤', '打车'])) result.push(findTagByName('通勤'))
  if (hasKeyword(item, ['房租', '物业', '水电', '燃气', '宽带', '固定'])) result.push(findTagByName('固定支出'))
  if (hasKeyword(item, ['家庭', '家用', '超市', '孩子', '父母'])) result.push(findTagByName('家庭'))
  if (hasKeyword(item, ['早餐', '午餐', '工作餐', '通勤']) && dayjs(draft.date).day() >= 1 && dayjs(draft.date).day() <= 5) {
    result.push(findTagByName('工作日'))
  }
  return result
}

const matchedHistoryTransaction = computed(() => {
  const keyword = normalizeKeyword(draft.item)
  if (!keyword) return null
  return (
    store.allTransactions
      .filter((transaction) => transaction.type === draft.type && transaction.item.trim())
      .map((transaction) => {
        const item = normalizeKeyword(transaction.item)
        let score = 0
        if (item === keyword) score += 100
        else if (item.includes(keyword) || keyword.includes(item)) score += 70
        else if ([...keyword].some((char) => item.includes(char))) score += 8
        if (transaction.categoryId === draft.categoryId) score += 10
        return { transaction, score }
      })
      .filter((item) => item.score >= 50)
      .sort((first, second) => second.score - first.score)[0]?.transaction ?? null
  )
})

function fillFromTransaction(transaction: Transaction | null | undefined): void {
  if (!transaction) {
    draft.date = today()
    draft.time = currentTime()
    draft.type = 'expense'
    draft.categoryId = ''
    draft.item = ''
    draft.amount = 0
    draft.accountId = store.activeAccounts[0]?.id ?? ''
    draft.tagIds = []
    draft.note = ''
    return
  }

  draft.date = transaction.date
  draft.time = transaction.time || currentTime()
  draft.type = transaction.type
  draft.categoryId = transaction.categoryId
  draft.item = transaction.item
  draft.amount = Number(transaction.amount.toFixed(2))
  draft.accountId = transaction.accountId
  draft.tagIds = [...transaction.tagIds]
  draft.note = transaction.note
}

function clearInputForNext(): void {
  draft.item = ''
  draft.amount = 0
  draft.tagIds = []
  draft.note = ''
}

function fillFromCopySource(transaction: Transaction): void {
  draft.date = today()
  draft.time = currentTime()
  draft.type = transaction.type
  draft.categoryId = transaction.categoryId
  draft.item = transaction.item
  draft.amount = Number(transaction.amount.toFixed(2))
  draft.accountId = transaction.accountId
  draft.tagIds = [...transaction.tagIds]
  draft.note = transaction.note
}

const projectSuggestions = computed(() => {
  const seen = new Set<string>()
  const keyword = normalizeKeyword(draft.item)
  return store.allTransactions
    .filter(
      (transaction) =>
        transaction.type === draft.type &&
        transaction.item.trim().length > 0 &&
        (keyword
          ? normalizeKeyword(transaction.item).includes(keyword) || keyword.includes(normalizeKeyword(transaction.item))
          : transaction.categoryId === draft.categoryId),
    )
    .filter((transaction) => {
      const key = transaction.item.trim()
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
    .slice(0, 6)
})

function applySuggestion(transaction: Transaction): void {
  draft.item = transaction.item
  draft.amount = Number(transaction.amount.toFixed(2))
  draft.categoryId = transaction.categoryId
  draft.accountId = transaction.accountId
  draft.tagIds = [...transaction.tagIds]
  if (!draft.note) draft.note = transaction.note
}

function toggleTag(tagId: string): void {
  if (!tagId) return
  draft.tagIds = draft.tagIds.includes(tagId)
    ? draft.tagIds.filter((currentTagId) => currentTagId !== tagId)
    : [...draft.tagIds, tagId]
}

watch(
  () => props.transaction,
  (transaction) => fillFromTransaction(transaction),
  { immediate: true },
)

watch(
  () => [props.copyToken, props.copySource?.id, props.transaction?.id] as const,
  () => {
    if (!props.transaction && props.copySource) {
      fillFromCopySource(props.copySource)
    }
  },
  { immediate: true },
)

watch(
  () => [draft.type, categories.value.length] as const,
  () => {
    if (!categories.value.some((category) => category.id === draft.categoryId)) {
      draft.categoryId = categories.value[0]?.id ?? ''
    }
  },
  { immediate: true },
)

watch(
  () => [draft.item, draft.type, draft.date, store.settings?.autoCategoryRule, store.settings?.autoTagMatch] as const,
  () => {
    if (props.transaction) return
    const keyword = normalizeKeyword(draft.item)
    autoHint.value = ''
    if (!keyword) return

    const hints: string[] = []
    const matched = matchedHistoryTransaction.value
    if (store.settings?.autoCategoryRule) {
      const nextCategoryId = matched?.categoryId ?? categoryByKeyword(keyword)
      if (nextCategoryId && categories.value.some((category) => category.id === nextCategoryId) && draft.categoryId !== nextCategoryId) {
        draft.categoryId = nextCategoryId
        hints.push('分类')
      }
    }

    if (store.settings?.autoTagMatch) {
      const beforeCount = draft.tagIds.length
      mergeTagIds([...(matched?.tagIds ?? []), ...tagIdsByKeyword(keyword)])
      if (draft.tagIds.length > beforeCount) hints.push('标签')
    }

    if (hints.length) {
      autoHint.value = `已按项目自动匹配${hints.join('、')}`
    }
  },
)

watch(
  () => store.activeAccounts.length,
  () => {
    if (!store.activeAccounts.some((account) => account.id === draft.accountId)) {
      draft.accountId = store.activeAccounts[0]?.id ?? ''
    }
  },
  { immediate: true },
)

async function submit(mode: 'done' | 'continue' = 'done'): Promise<void> {
  const result = validateTransactionDraft(draft)
  if (!result.valid) {
    errorMessage.value = result.message
    return
  }

  saving.value = true
  errorMessage.value = ''
  try {
    await store.saveTransaction({ ...draft }, props.transaction?.id)
    const message = props.transaction
      ? '账单已更新'
      : store.lastSaveAction === 'merged'
        ? '已合并重复账单'
        : mode === 'continue'
          ? '已添加，可以继续记下一笔'
          : '账单已添加'
    ui.showToast(message)
    if (!props.transaction) {
      clearInputForNext()
    }
    if (props.transaction || mode === 'done') {
      emit('saved')
    }
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : '保存失败'
    ui.showToast(errorMessage.value, 'danger')
  } finally {
    saving.value = false
  }
}

async function openCategoryManager(): Promise<void> {
  await router.push({ name: 'categories' })
}
</script>

<template>
  <form class="quick-form" @submit.prevent="submit('done')">
    <div class="type-tabs" aria-label="账单类型">
      <button
        v-for="option in typeOptions"
        :key="option.value"
        class="type-tab"
        :class="{ active: draft.type === option.value }"
        type="button"
        @click="draft.type = option.value"
      >
        <component :is="typeIcon(option.value)" :size="22" aria-hidden="true" />
        <span>{{ option.label }}</span>
      </button>
    </div>

    <BaseInput v-model="draft.item" class="project-field" label="项目" maxlength="40" placeholder="例如：三鲜米线" />

    <CategoryQuickPicker v-model="draft.categoryId" :categories="categories" @custom="openCategoryManager" />
    <p v-if="autoHint && !transaction" class="auto-hint">{{ autoHint }}</p>

    <label class="amount-field">
      <span>金额</span>
      <div class="amount-control">
        <span>¥</span>
        <input v-model.number="draft.amount" min="0" step="0.01" type="number" placeholder="0.00" />
        <Calculator :size="22" aria-hidden="true" />
      </div>
    </label>

    <div class="meta-grid">
      <label class="select-field">
        <span>账户</span>
        <div class="select-control">
          <CreditCard :size="20" aria-hidden="true" />
          <select v-model="draft.accountId">
            <option v-for="account in store.activeAccounts" :key="account.id" :value="account.id">
              {{ account.name }}
            </option>
          </select>
        </div>
      </label>

      <label class="select-field">
        <span>日期</span>
        <div class="select-control">
          <CalendarDays :size="20" aria-hidden="true" />
          <input v-model="draft.date" type="date" />
        </div>
      </label>

      <label class="select-field">
        <span>时间</span>
        <div class="select-control">
          <CalendarDays :size="20" aria-hidden="true" />
          <input v-model="draft.time" type="time" />
        </div>
      </label>
    </div>

    <div class="optional-grid">
      <div class="tag-picker">
        <span>标签（可选）</span>
        <div class="tag-list">
          <button
            v-for="tag in store.activeTags"
            :key="tag.id"
            :class="{ active: draft.tagIds.includes(tag.id) }"
            :style="{ '--tag-color': tag.color }"
            type="button"
            @click="toggleTag(tag.id)"
          >
            <Tag :size="15" aria-hidden="true" />
            {{ tag.name }}
          </button>
        </div>
      </div>

      <BaseInput v-model="draft.note" class="note-field" label="备注（可选）" maxlength="80" placeholder="写点备注..." />
    </div>

    <div v-if="projectSuggestions.length > 0 && !transaction" class="suggestions">
      <div class="suggestions-head">
        <span>快速记账</span>
        <small>根据项目和分类推荐</small>
      </div>
      <div class="suggestion-list">
        <button
          v-for="suggestion in projectSuggestions"
          :key="suggestion.id"
          :style="{ '--suggestion-color': suggestionVisual(suggestion).color }"
          type="button"
          @click="applySuggestion(suggestion)"
        >
          <component :is="suggestionVisual(suggestion).icon" :size="18" aria-hidden="true" />
          <strong>{{ suggestion.item }}</strong>
          <small>{{ suggestion.accountName }} · ¥{{ suggestion.amount.toFixed(2) }}</small>
        </button>
      </div>
    </div>

    <div class="form-actions">
      <p v-if="errorMessage" class="form-error">{{ errorMessage }}</p>
      <BaseButton v-if="transaction" variant="ghost" @click="emit('cancel')">取消</BaseButton>
      <BaseButton :disabled="saving" type="submit" variant="primary">
        <CheckCircle2 :size="18" aria-hidden="true" />
        {{ transaction ? '保存修改' : '保存记录' }}
      </BaseButton>
      <BaseButton v-if="!transaction" :disabled="saving" variant="secondary" @click="submit('continue')">
        <PlusCircle :size="17" aria-hidden="true" />
        保存并再记一笔
      </BaseButton>
    </div>
  </form>
</template>

<style scoped>
.quick-form {
  display: grid;
  gap: clamp(6px, 0.9vh, 9px);
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
}

.type-tabs {
  display: grid;
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: 14px;
  background: linear-gradient(180deg, var(--surface) 0%, var(--surface-soft) 100%);
  box-shadow: inset 0 1px 0 color-mix(in srgb, var(--surface) 68%, transparent);
  grid-template-columns: repeat(4, minmax(0, 1fr));
}

.type-tab {
  position: relative;
  display: inline-flex;
  min-height: clamp(34px, 4.4vh, 40px);
  align-items: center;
  justify-content: center;
  gap: 7px;
  border: 0;
  border-right: 1px solid var(--line-soft);
  background: transparent;
  color: var(--text-muted);
  font-size: 14px;
  font-weight: 850;
  transition:
    background 0.16s ease,
    color 0.16s ease,
    box-shadow 0.16s ease;
}

.type-tab:last-child {
  border-right: 0;
}

.type-tab.active {
  margin: 3px;
  border-radius: 11px;
  background: linear-gradient(135deg, #2f6bff 0%, #4c7dff 100%);
  color: #fff;
  box-shadow: 0 14px 28px rgba(47, 107, 255, 0.26);
}

.type-tab.active + .type-tab {
  border-left: 0;
}

.amount-field {
  display: grid;
  gap: 5px;
}

.amount-field > span {
  color: var(--text-muted);
  font-size: 13px;
  font-weight: 850;
}

.amount-control {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: clamp(44px, 5.6vh, 52px);
  border: 1px solid color-mix(in srgb, var(--primary) 18%, var(--line));
  border-radius: 14px;
  background: linear-gradient(135deg, var(--surface) 0%, var(--surface-soft) 100%);
  padding: 0 14px;
  box-shadow: inset 0 1px 0 color-mix(in srgb, var(--surface) 74%, transparent);
}

.amount-control span {
  color: var(--text);
  font-size: 18px;
  font-weight: 850;
}

.amount-control input {
  width: 100%;
  min-width: 0;
  border: 0;
  background: transparent;
  color: var(--text);
  font-size: clamp(24px, 2.6vw, 30px);
  font-weight: 850;
  line-height: 1.15;
}

.amount-control svg {
  color: var(--text-muted);
}

.amount-control input:focus {
  outline: none;
}

.amount-control:focus-within {
  border-color: var(--primary);
  box-shadow: var(--focus-ring);
}

.meta-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) minmax(190px, 0.55fr) minmax(160px, 0.45fr);
  gap: 8px;
}

.optional-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(280px, 0.9fr);
  gap: 8px;
  align-items: start;
}

.tag-picker {
  display: grid;
  gap: 5px;
}

.tag-picker > span {
  color: var(--text-muted);
  font-size: 13px;
  font-weight: 850;
}

.tag-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.tag-list button {
  display: inline-flex;
  min-height: 28px;
  align-items: center;
  gap: 5px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: var(--surface);
  color: var(--text-muted);
  padding: 0 9px;
  font-size: 12px;
  font-weight: 800;
  transition:
    background 0.16s ease,
    border-color 0.16s ease,
    color 0.16s ease,
    box-shadow 0.16s ease;
}

.tag-list button svg {
  color: color-mix(in srgb, var(--tag-color) 84%, var(--primary));
}

.tag-list button.active {
  border-color: color-mix(in srgb, var(--tag-color) 58%, var(--primary));
  background: color-mix(in srgb, var(--tag-color) 12%, var(--surface));
  color: var(--text);
  box-shadow: 0 10px 20px color-mix(in srgb, var(--tag-color) 14%, transparent);
}

.auto-hint {
  margin: -6px 0 0;
  border: 1px solid color-mix(in srgb, var(--success) 18%, var(--line));
  border-radius: 12px;
  background: color-mix(in srgb, var(--success) 8%, var(--surface));
  color: var(--success);
  padding: 9px 12px;
  font-size: 13px;
  font-weight: 820;
}

.select-field {
  display: grid;
  gap: 5px;
}

.select-field > span,
.suggestions-head span {
  color: var(--text-muted);
  font-size: 13px;
  font-weight: 850;
}

.select-control {
  display: flex;
  min-height: clamp(34px, 4.5vh, 40px);
  align-items: center;
  gap: 8px;
  border: 1px solid var(--line);
  border-radius: 11px;
  background: var(--surface);
  padding: 0 11px;
}

.select-control svg {
  color: var(--text-muted);
}

.select-control input,
.select-control select {
  width: 100%;
  min-width: 0;
  border: 0;
  background: transparent;
  color: var(--text);
  font: inherit;
  font-weight: 650;
}

.select-control input:focus,
.select-control select:focus {
  outline: none;
}

.muted-control {
  color: var(--text-soft);
}

.project-field :deep(.control),
.note-field :deep(.control) {
  min-height: clamp(34px, 4.5vh, 40px);
  border-radius: 11px;
  background: var(--surface);
}

.note-field :deep(.control) {
  padding-right: 72px;
}

.suggestions {
  display: grid;
  gap: 6px;
  border: 1px solid var(--line);
  border-radius: 14px;
  background: var(--surface);
  padding: 8px;
  box-shadow: var(--shadow-sm);
}

.suggestions-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
}

.suggestions-head small {
  color: var(--text-soft);
  font-size: 12px;
  font-weight: 700;
}

.suggestion-list {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 6px;
}

.suggestion-list button {
  display: inline-flex;
  min-width: 0;
  min-height: 34px;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border: 1px solid color-mix(in srgb, var(--suggestion-color, var(--primary)) 18%, var(--line));
  border-radius: 10px;
  background: color-mix(in srgb, var(--suggestion-color, var(--primary)) 6%, var(--surface));
  color: var(--text);
  padding: 0 9px;
}

.suggestion-list button:hover {
  border-color: color-mix(in srgb, var(--suggestion-color, var(--primary)) 36%, var(--line));
  background: color-mix(in srgb, var(--suggestion-color, var(--primary)) 10%, var(--surface));
}

.suggestion-list svg {
  flex: 0 0 auto;
  color: var(--suggestion-color, var(--primary));
}

.suggestion-list strong {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 13px;
}

.suggestion-list small {
  color: var(--text-muted);
  font-size: 12px;
}

.form-actions {
  display: grid;
  align-items: center;
  gap: 8px;
  grid-template-columns: 1fr minmax(200px, 260px);
}

.form-actions :deep(.button) {
  min-height: 36px;
  border-radius: 11px;
  font-size: 14px;
}

@media (max-height: 820px) {
  .tag-picker > span,
  .suggestions-head small {
    display: none;
  }

  .tag-list button {
    min-height: 30px;
    padding: 0 9px;
  }
}

.form-actions :deep(.button-primary) {
  background: linear-gradient(135deg, #2f6bff 0%, #4c7dff 100%);
  box-shadow: 0 16px 28px rgba(47, 107, 255, 0.22);
}

.form-error {
  grid-column: 1 / -1;
  margin: 0;
  color: var(--danger);
  font-size: 14px;
}

@media (max-width: 1080px) {
  .meta-grid,
  .optional-grid,
  .suggestion-list {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 680px) {
  .type-tabs {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .amount-control input {
    font-size: 28px;
  }

  .form-actions {
    grid-template-columns: 1fr;
  }
}
</style>
