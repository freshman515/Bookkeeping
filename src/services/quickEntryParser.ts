import dayjs from 'dayjs'
import type { Account } from '../types/account'
import type { Category } from '../types/category'
import type { Tag } from '../types/tag'
import type { Transaction, TransactionDraft } from '../types/transaction'
import { currentTime, today } from '../utils/date'
import { normalizeAmount } from '../utils/money'

export interface QuickEntryContext {
  accounts: Account[]
  categories: Category[]
  defaultAccountId?: string
  recentTransactions?: Transaction[]
  tags: Tag[]
}

export interface ParsedQuickEntry {
  amountCandidates: AmountCandidate[]
  confidence: 'high' | 'medium' | 'low'
  confidenceScore: number
  draft: TransactionDraft
  ignoredNumbers: IgnoredNumber[]
  needsReview: boolean
  rawText: string
  summary: {
    accountName: string
    categoryName: string
    item: string
  }
  transactionKind: QuickEntryTransactionKind
  warnings: string[]
}

export type QuickEntryParseResult =
  | { ok: true; value: ParsedQuickEntry }
  | { ok: false; message: string }

export type QuickEntriesParseResult =
  | { ok: true; value: ParsedQuickEntry[] }
  | { ok: false; message: string }

export interface AiQuickEntryOptions {
  apiKey: string
  model?: string
}

interface AiQuickEntryPayload {
  entries?: AiQuickEntryPayload[]
  accountName?: string
  amount?: number
  categoryName?: string
  date?: string
  item?: string
  needsReview?: boolean
  note?: string
  tagNames?: string[]
  time?: string
  transactionKind?: QuickEntryTransactionKind
  type?: TransactionDraft['type']
  warnings?: string[]
}

interface DeepSeekMessage {
  content?: Array<{ text?: string; type?: string }> | string
  reasoning_content?: string
}

interface DeepSeekChoice {
  finish_reason?: string
  message?: DeepSeekMessage
}

interface DeepSeekChatResponse {
  choices?: DeepSeekChoice[]
}

interface AmountMatch {
  amount: number
  end: number
  ignoreForSplit?: boolean
  priority?: number
  reason?: string
  start: number
  text: string
}

export type QuickEntryTransactionKind =
  | 'expense'
  | 'income'
  | 'transfer'
  | 'repayment'
  | 'refund'
  | 'reimbursement'
  | 'lending'
  | 'borrowing'
  | 'investment'
  | 'deposit'
  | 'unknown'

export interface AmountCandidate {
  amount: number
  reason: string
  score: number
  text: string
}

export interface IgnoredNumber {
  reason: string
  text: string
}

interface DateMatch {
  date: string
  end: number
  start: number
  text: string
}

interface TimeMatch {
  end: number
  start: number
  text: string
  time: string
}

interface AccountMatch {
  account: Account
  aliases: string[]
}

interface StructuredFields {
  account?: AccountMatch
  category?: Category
  item?: string
  note?: string
  tagIds: string[]
  type?: TransactionDraft['type']
}

interface SegmentParseOptions {
  fallbackAccount?: AccountMatch
  fallbackCategory?: Category
  fallbackDate?: string
  fallbackTagIds?: string[]
  fallbackTime?: string
  fallbackType?: TransactionDraft['type']
}

interface TransactionKindMatch {
  kind: QuickEntryTransactionKind
  needsReview: boolean
  type: TransactionDraft['type']
  warnings: string[]
}

interface AmountAnalysis {
  candidates: AmountCandidate[]
  ignoredNumbers: IgnoredNumber[]
  selected: AmountMatch | null
  warnings: string[]
}

interface ProtectedSpan {
  end: number
  reason: string
  start: number
}

const incomeKeywords = [
  '工资',
  '薪资',
  '薪水',
  '奖金',
  '绩效',
  '收入',
  '收款',
  '到账',
  '兼职收入',
  '项目款',
  '理财收益',
  '利息',
  '分红',
  '报销到账',
]

const expenseNoiseWords = [
  '花了',
  '花掉',
  '消费',
  '支付',
  '付款',
  '买了',
  '买',
  '付了',
  '给了',
]

const incomeNoiseWords = ['到账', '收入', '收款', '入账']
const typeNoiseWords = ['支出', '收入', '记账', '一笔', '账单']
const paymentNoiseWords = [
  '实付',
  '实际支付',
  '实际付款',
  '我付',
  '本人付',
  '总共',
  '合计',
  '共计',
  '原价',
  '优惠',
  '优惠券',
  '满减',
  '立减',
  '抵扣',
  '券',
  '人均',
  '每人',
  '均摊',
  '我出',
  '我掏',
  '垫付',
  '代付',
  '待报销',
]
const explicitExpenseKeywords = ['支出', '花了', '花掉', '消费', '支付', '付款', '付了', '买了', '买']
const amountUnits = ['元', '块钱', '块', '人民币', 'rmb', 'cny', 'usd', '美元', '美金', 'hkd', '港币', 'eur', '欧元', 'jpy', '日元', '日币', '円', 'gbp', '英镑']
const measureWords = ['碗', '杯', '个', '份', '瓶', '包', '袋', '张', '件', '盒', '斤', '次', '顿', '盘', '支', '套', '本', '节', '期']
const structuredFieldNames = ['项目', '内容', '事项', '品名', '名称', '金额', '分类', '类别', '账户', '账号', '日期', '时间', '标签', '备注', '类型', '收支']
const highRiskKindLabels: Record<QuickEntryTransactionKind, string> = {
  borrowing: '借入',
  deposit: '押金/定金',
  expense: '普通支出',
  income: '普通收入',
  investment: '投资/资产转换',
  lending: '借出/垫付',
  refund: '退款/退回',
  reimbursement: '报销',
  repayment: '还款',
  transfer: '账户转账',
  unknown: '不确定语义',
}

const categoryAliases: Array<{ names: string[]; keywords: string[] }> = [
  {
    names: ['餐饮'],
    keywords: [
      '早餐',
      '早饭',
      '午餐',
      '午饭',
      '晚餐',
      '晚饭',
      '夜宵',
      '饭',
      '米线',
      '面',
      '粉',
      '饺子',
      '包子',
      '馄饨',
      '豆浆',
      '奶茶',
      '咖啡',
      '面包',
      '蛋糕',
      '甜品',
      '饮料',
      '可乐',
      '外卖',
      '小吃',
      '火锅',
      '烧烤',
      '羊肉',
      '牛肉',
      '鸡',
      '鸭',
      '餐厅',
      '食堂',
    ],
  },
  {
    names: ['交通'],
    keywords: ['地铁', '公交', '打车', '滴滴', '出租', '通勤', '停车', '油费', '加油', '高铁', '火车', '机票', '打车费'],
  },
  {
    names: ['购物'],
    keywords: ['超市', '购物', '买菜', '菜场', '便利店', '淘宝', '京东', '拼多多', '衣服', '裤', '鞋', '包', '数码', '电器', '牛奶', '鸡蛋'],
  },
  {
    names: ['住房'],
    keywords: ['房租', '租房', '物业', '水电', '电费', '水费', '燃气', '宽带', '网费', '房贷'],
  },
  {
    names: ['日用'],
    keywords: ['纸巾', '洗衣', '牙膏', '牙刷', '洗发水', '沐浴露', '清洁', '日用', '生活用品', '给妈妈', '给爸爸', '生活费', '红包'],
  },
  {
    names: ['娱乐'],
    keywords: ['电影', '游戏', '演出', '唱歌', 'ktv', '会员', '视频会员', '娱乐'],
  },
  {
    names: ['教育'],
    keywords: ['书', '课程', '网课', '培训', '学费', '教育', '考试'],
  },
  {
    names: ['医疗'],
    keywords: ['药', '医院', '门诊', '体检', '挂号', '医疗', '感冒'],
  },
]

const incomeCategoryAliases: Array<{ names: string[]; keywords: string[] }> = [
  { names: ['工资'], keywords: ['工资', '薪资', '薪水', '发薪'] },
  { names: ['奖金'], keywords: ['奖金', '绩效', '年终奖'] },
  { names: ['理财收益'], keywords: ['理财', '收益', '利息', '分红'] },
  { names: ['兼职'], keywords: ['兼职', '外快', '副业', '项目款'] },
]

const familyKeywords = ['妈妈', '爸爸', '父母', '家里', '家用', '家庭', '孩子', '生活费', '红包']
const commuteKeywords = ['地铁', '公交', '通勤', '打车', '滴滴']
const fixedKeywords = ['房租', '物业', '水电', '电费', '水费', '燃气', '宽带', '固定']
const sharedCategoryLeadKeywords = ['超市', '便利店', '菜场', '药店', '医院', '地铁', '公交', '停车', '加油', '淘宝', '京东', '拼多多']

export function parseQuickEntry(input: string, context: QuickEntryContext): QuickEntryParseResult {
  const result = parseQuickEntries(input, context)
  if (!result.ok) return result
  if (!result.value[0]) return { ok: false, message: '没有识别到账单，请输入内容和金额' }
  if (result.value.length > 1) return { ok: false, message: '检测到多笔账单，请使用多笔确认后再保存' }
  return { ok: true, value: result.value[0] }
}

export function parseQuickEntries(input: string, context: QuickEntryContext): QuickEntriesParseResult {
  const rawText = input.trim()
  if (!rawText) return { ok: false, message: '请输入一句话账单，例如：一碗羊肉米线22元' }

  const normalized = normalizeInput(rawText)
  const sharedAmount = extractEntryAmounts(normalized)[0]
  const sharedLeadText = sharedAmount ? normalized.slice(0, sharedAmount.start) : normalized
  const sharedFields = extractStructuredFields(sharedLeadText, context)
  const sharedLeadCategory = sharedFields.category ?? pickCategory(sharedLeadText, sharedFields.type ?? 'expense', context.categories)
  const options: SegmentParseOptions = {
    fallbackAccount: sharedFields.account ?? findExplicitAccount(normalized, context.accounts) ?? undefined,
    fallbackCategory: sharedFields.category
      ?? (hasExplicitCategoryMarker(sharedLeadText, context.categories) || hasAny(sharedLeadText, sharedCategoryLeadKeywords)
        ? sharedLeadCategory ?? undefined
        : undefined),
    fallbackDate: extractDate(normalized)?.date,
    fallbackTagIds: sharedFields.tagIds.length ? sharedFields.tagIds : extractExplicitTagIds(normalized, context.tags),
    fallbackTime: extractTime(normalized)?.time,
    fallbackType: sharedFields.type,
  }
  const segments = splitEntrySegments(rawText)
  const entries: ParsedQuickEntry[] = []
  for (const segment of segments) {
    const parsed = parseQuickEntrySegment(segment, context, options)
    if (parsed.ok) entries.push(parsed.value)
  }
  if (!entries.length) return { ok: false, message: '没有识别到账单，请输入内容和金额' }
  return { ok: true, value: entries }
}

function parseQuickEntrySegment(input: string, context: QuickEntryContext, options: SegmentParseOptions = {}): QuickEntryParseResult {
  const rawText = input.trim()
  const normalized = normalizeInput(rawText)
  const structuredFields = extractStructuredFields(normalized, context, options.fallbackType)
  const dateMatch = extractDate(normalized)
  const timeMatch = extractTime(normalized)
  const amountAnalysis = analyzeAmounts(normalized)
  const amountMatch = amountAnalysis.selected
  if (!amountMatch || amountMatch.amount <= 0) {
    return { ok: false, message: '没有识别到金额，例如：羊肉米线22元' }
  }

  const kindMatch = inferTransactionKind(normalized, structuredFields.type ?? options.fallbackType)
  const type = structuredFields.type ?? kindMatch.type
  const account = structuredFields.account ?? pickAccount(normalized, context, options.fallbackAccount)
  if (!account) return { ok: false, message: '请先设置默认账户或创建一个账户' }

  let itemText = structuredFields.item
    ? cleanupStructuredText(structuredFields.item)
    : cleanupItem(normalized, amountMatch, account.aliases, context)
  const itemWarnings: string[] = []
  if (!itemText) {
    itemText = fallbackItemText(normalized, type)
    if (itemText.startsWith('未命名')) itemWarnings.push('缺少明确项目内容，请确认')
  }

  const category = structuredFields.category ?? pickCategory(itemText, type, context.categories, options.fallbackCategory)
  if (!category) return { ok: false, message: type === 'income' ? '请先创建收入分类' : '请先创建支出分类' }

  const tagIds = Array.from(new Set([
    ...(options.fallbackTagIds ?? []),
    ...structuredFields.tagIds,
    ...inferTagIds(itemText, context.tags),
  ]))
  const draft: TransactionDraft = {
    accountId: account.account.id,
    amount: amountMatch.amount,
    categoryId: category.id,
    date: dateMatch?.date ?? options.fallbackDate ?? today(),
    item: itemText,
    note: structuredFields.note ?? rawText,
    source: 'manual',
    tagIds,
    time: timeMatch?.time ?? options.fallbackTime ?? currentTime(),
    type,
  }
  const warnings = [
    ...kindMatch.warnings,
    ...amountAnalysis.warnings,
    ...itemWarnings,
    ...reviewWarnings(normalized, amountMatch),
  ]
  const needsReview = kindMatch.needsReview || warnings.length > 0
  const confidenceScore = needsReview ? 45 : category.name === fallbackCategoryName(type) ? 65 : 90

  return {
    ok: true,
    value: {
      amountCandidates: amountAnalysis.candidates,
      confidence: confidenceScore >= 80 ? 'high' : confidenceScore >= 55 ? 'medium' : 'low',
      confidenceScore,
      draft,
      ignoredNumbers: amountAnalysis.ignoredNumbers,
      needsReview,
      rawText,
      summary: {
        accountName: account.account.name,
        categoryName: category.name,
        item: itemText,
      },
      transactionKind: kindMatch.kind,
      warnings,
    },
  }
}

export async function parseQuickEntryWithAi(
  input: string,
  context: QuickEntryContext,
  options: AiQuickEntryOptions,
): Promise<QuickEntriesParseResult> {
  const apiKey = options.apiKey.trim()
  if (!apiKey) return { ok: false, message: '请先在设置里填写 DeepSeek API Key' }

  let lastError = 'AI 没有返回有效 JSON'
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const result = await requestDeepSeekEntries(input, context, options, attempt)
    if (result.ok) return result
    lastError = result.message
  }
  return { ok: false, message: lastError }
}

async function requestDeepSeekEntries(
  input: string,
  context: QuickEntryContext,
  options: AiQuickEntryOptions,
  attempt: number,
): Promise<QuickEntriesParseResult> {
  const apiKey = options.apiKey.trim()
  const response = await fetch('https://api.deepseek.com/chat/completions', {
    body: JSON.stringify({
      max_tokens: 1200,
      messages: [
        {
          role: 'system',
          content: [
            '你是个人记账软件的账单解析器，只返回 JSON。',
            '禁止输出 Markdown，禁止输出代码块，禁止解释。',
            'type 只允许 expense、income、repayment、transfer，其他高风险语义使用最接近的 type 并设置 needsReview=true。',
            'transactionKind 可为 expense、income、transfer、repayment、refund、reimbursement、lending、borrowing、investment、deposit、unknown。',
            '转账、还款、退款、报销、借贷、投资、押金、分期、外币或无法确定语义时，必须设置 needsReview=true，并在 warnings 写明原因。',
            '必须返回 {"entries":[...]}，每个 entries 元素包含字段：type,transactionKind,needsReview,warnings,item,amount,categoryName,accountName,tagNames,note。',
            `今天是 ${today()}。如果用户提到今天、昨天、前天、5月25日、25号等日期，必须返回 date，格式 YYYY-MM-DD；没有明确日期时 date 为空字符串。`,
            '如果用户提到上午8:30、下午6点、下午四点等时间，必须返回 time，格式 HH:mm；没有明确时间时 time 为空字符串。',
            '如果一句话包含多笔账单，必须拆成多条 entries。',
            '如果一笔账单金额是 23+18+9 这种表达式，必须计算为同一条 entries 的 amount=50，不要拆成三条。',
            '只有用户在该笔账单里明确提到账户时才填写 accountName，否则 accountName 返回空字符串。',
            'categoryName 必须从用户提供的分类列表中选择，accountName 如无法识别可为空，tagNames 必须从用户提供的标签列表中选择。',
            '金额必须是 number；“六十多”按 60，“三百出头”按 300，“三十来块”按 30。',
            'JSON 示例：{"entries":[{"type":"expense","transactionKind":"expense","needsReview":false,"warnings":[],"item":"牛肉面","amount":28,"categoryName":"餐饮","accountName":"","tagNames":[],"note":"","date":"","time":""}]}',
          ].join('\n'),
        },
        {
          role: 'user',
          content: JSON.stringify({
            accounts: context.accounts.map((account) => account.name),
            categories: context.categories
              .filter((category) => !category.archived)
              .map((category) => ({ name: category.name, type: category.type })),
            input,
            tags: context.tags.filter((tag) => !tag.archived).map((tag) => tag.name),
          }),
        },
      ],
      model: options.model || 'deepseek-chat',
      ...(attempt === 0 ? { response_format: { type: 'json_object' } } : {}),
      stream: false,
      temperature: 0,
      thinking: { type: 'disabled' },
    }),
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    method: 'POST',
  })

  if (!response.ok) {
    return { ok: false, message: `AI 解析失败：${response.status}` }
  }

  const data = (await response.json()) as DeepSeekChatResponse
  const choice = data.choices?.[0]
  const content = messageContent(choice?.message)
  const payload = parseAiPayload(content)
  if (!payload) {
    return { ok: false, message: choice?.finish_reason === 'length' ? 'AI 返回被截断，请缩短输入或重试' : 'AI 没有返回有效 JSON' }
  }
  const entries = (payload.entries?.length ? payload.entries : [payload])
    .map((entry) => buildResultFromAiPayload(input, entry, context))
    .filter((result): result is { ok: true; value: ParsedQuickEntry } => result.ok)
    .map((result) => result.value)
  if (!entries.length) return { ok: false, message: 'AI 没有返回有效账单' }
  return { ok: true, value: entries }
}

function messageContent(message: DeepSeekMessage | undefined): string {
  const content = message?.content
  if (typeof content === 'string') return content
  if (Array.isArray(content)) return content.map((part) => part.text ?? '').join('\n')
  return ''
}

function normalizeInput(value: string): string {
  return value
    .replace(/(\d),(?=\d{3}(?:\D|$))/g, '$1')
    .replace(/,/g, ' ')
    .replace(/[，。；;、]/g, ' ')
    .replace(/[￥]/g, '¥')
    .replace(/[＋]/g, '+')
    .replace(/[－]/g, '-')
    .replace(/[×]/g, '*')
    .replace(/[÷]/g, '/')
    .replace(/\s+/g, ' ')
    .trim()
}

function splitEntrySegments(value: string): string[] {
  const clauses = value
    .split(/[；;\n]+/)
    .map((part) =>
      part
        .replace(/[，。、]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim(),
    )
    .filter(Boolean)
  return clauses.flatMap(splitClauseSegments)
}

function splitClauseSegments(normalized: string): string[] {
  const amountMatches = extractEntryAmounts(normalized)
  if (amountMatches.length <= 1) return [normalized]

  const segments: string[] = []
  let segmentStart = 0
  for (let index = 0; index < amountMatches.length; index += 1) {
    const current = amountMatches[index]
    if (!current) continue
    const next = amountMatches[index + 1]
    const segmentEnd = next ? findSegmentBoundary(normalized, current.end, next.start) : normalized.length
    segments.push(normalized.slice(segmentStart, segmentEnd).trim())
    segmentStart = segmentEnd
  }
  return segments.filter(Boolean)
}

function extractAllAmounts(value: string): AmountMatch[] {
  const numberToken = String.raw`(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{1,2})?`
  const currencyPattern = String.raw`(?:元|块钱|块|人民币|rmb|cny|usd|美元|美金|hkd|港币|eur|欧元|jpy|日元|日币|円|gbp|英镑)`
  const expressionPattern = new RegExp(String.raw`(?:[¥$]\s*)?(${numberToken}(?:\s*[+\-*/()]\s*${numberToken})+)\s*${currencyPattern}?`, 'gi')
  const numberPattern = new RegExp(String.raw`(?:(?:[¥$]|rmb|cny|usd|hkd|eur|jpy|gbp)\s*)?(${numberToken})\s*${currencyPattern}?`, 'gi')
  const chineseYuanDecimalPattern = /([零一二两三四五六七八九十百千万亿]+(?:元|块钱|块)[零一二两三四五六七八九](?:毛|角)?)/g
  const chineseCentPattern = /([零一二两三四五六七八九]+(?:毛|角))/g
  const chinesePattern = /([零一二两三四五六七八九十百千万亿几点半]+(?:多|来|左右|上下|出头)?)\s*(?:元|块钱|块|人民币|毛|角|美元|美金|港币|欧元|日元|日币|円|英镑)?/g
  const candidates: AmountMatch[] = []

  collectAmountMatches(value, expressionPattern, (text) => safeEvaluateAmount(text), candidates)
  collectAmountMatches(value, numberPattern, (text) => Number(text), candidates)
  collectAmountMatches(value, chineseYuanDecimalPattern, parseChineseAmount, candidates)
  collectAmountMatches(value, chineseCentPattern, parseChineseAmount, candidates)
  collectAmountMatches(value, chinesePattern, parseChineseAmount, candidates)
  collectContextualAmountMatches(value, candidates)
  collectUnitPriceMatches(value, candidates)
  const ignoredRanges = buildProtectedSpans(value)
  const sorted = candidates
    .filter((match) =>
      Number.isFinite(match.amount)
      && match.amount > 0
      && !ignoredRanges.some((range) => match.start >= range.start && match.end <= range.end)
      && !isLikelyQuantity(value, match),
    )
    .sort((first, second) =>
      first.start - second.start
      || (second.priority ?? 0) - (first.priority ?? 0)
      || second.text.length - first.text.length,
    )

  const result: AmountMatch[] = []
  for (const candidate of sorted) {
    if (result.some((item) => candidate.start >= item.start && candidate.end <= item.end)) continue
    result.push(candidate)
  }
  return result
}

function analyzeAmounts(value: string): AmountAnalysis {
  const ignoredNumbers = ignoredProtectedNumbers(value)
  const amounts = extractAllAmounts(value)
  const candidates = amounts
    .map((amount) => ({
      amount: amount.amount,
      reason: amount.reason ?? '金额候选',
      score: amount.priority ?? 0,
      text: amount.text,
    }))
    .sort((first, second) => second.score - first.score)
  const primary = amounts.filter((amount) => !amount.ignoreForSplit)
  const selected = (primary.length ? primary : amounts)
    .sort((first, second) =>
      (second.priority ?? 0) - (first.priority ?? 0)
      || second.end - first.end
      || second.text.length - first.text.length,
    )[0] ?? null
  const warnings: string[] = []
  if (candidates.length > 1 && Math.abs(candidates[0]!.score - candidates[1]!.score) <= 10) {
    warnings.push('存在多个接近的金额候选，请确认主金额')
  }
  return { candidates, ignoredNumbers, selected, warnings }
}

function extractEntryAmounts(value: string): AmountMatch[] {
  const amounts = extractAllAmounts(value)
  const primaryAmounts = amounts.filter((amount) => !amount.ignoreForSplit)
  return primaryAmounts.length ? primaryAmounts : amounts
}

function findSegmentBoundary(value: string, currentAmountEnd: number, nextAmountStart: number): number {
  const middle = value.slice(currentAmountEnd, nextAmountStart)
  const separator = middle.search(/\s/)
  return separator >= 0 ? currentAmountEnd + separator + 1 : currentAmountEnd
}

function extractDate(value: string): DateMatch | null {
  const referenceDate = dayjs(today())
  const absolute = matchDatePattern(value, /(\d{4})[-年/](\d{1,2})[-月/](\d{1,2})(?:日|号)?/)
  if (absolute) {
    const date = formatParsedDate(Number(absolute.match[1]), Number(absolute.match[2]), Number(absolute.match[3]))
    if (date) return { ...absolute.range, date }
  }

  const monthDay = matchDatePattern(value, /(\d{1,2})\s*月\s*(\d{1,2})\s*(?:日|号)?/)
  if (monthDay) {
    const date = formatParsedDate(referenceDate.year(), Number(monthDay.match[1]), Number(monthDay.match[2]))
    if (date) return { ...monthDay.range, date }
  }

  const slashMonthDay = matchDatePattern(value, /(?:^|\s)(\d{1,2})[/-](\d{1,2})(?:\s|$)/)
  if (slashMonthDay) {
    const date = formatParsedDate(referenceDate.year(), Number(slashMonthDay.match[1]), Number(slashMonthDay.match[2]))
    if (date) return { ...slashMonthDay.range, date }
  }

  const relative = matchDatePattern(value, /(大前天|前天|昨天|昨日|今天|今日|明天|明日|后天|大后天|昨晚|今晚|今早|明早|前晚)/)
  if (relative) {
    const offsets: Record<string, number> = {
      今日: 0,
      今天: 0,
      今早: 0,
      今晚: 0,
      昨日: -1,
      昨天: -1,
      昨晚: -1,
      前天: -2,
      前晚: -2,
      大前天: -3,
      明日: 1,
      明天: 1,
      明早: 1,
      后天: 2,
      大后天: 3,
    }
    return {
      ...relative.range,
      date: referenceDate.add(offsets[relative.match[1] ?? '今天'] ?? 0, 'day').format('YYYY-MM-DD'),
    }
  }

  const weekDay = matchDatePattern(value, /(上上周|上周|本周|这周|下周|下下周)?(?:周|星期|礼拜)([一二三四五六日天])/)
  if (weekDay) {
    const date = parseWeekdayDate(referenceDate, weekDay.match[1] ?? '', weekDay.match[2] ?? '')
    if (date) return { ...weekDay.range, date }
  }

  const relativeMonthDay = matchDatePattern(value, /(上个月|上月|本月|这个月|下个月|下月)\s*(\d{1,2})\s*(?:日|号)?/)
  if (relativeMonthDay) {
    const monthOffset = relativeMonthDay.match[1]?.includes('上') ? -1 : relativeMonthDay.match[1]?.includes('下') ? 1 : 0
    const monthDate = referenceDate.add(monthOffset, 'month')
    const date = formatParsedDate(monthDate.year(), monthDate.month() + 1, Number(relativeMonthDay.match[2]))
    if (date) return { ...relativeMonthDay.range, date }
  }

  const dayOnly = matchDatePattern(value, /(\d{1,2})\s*(?:日|号)(?!线|桌|房间)/)
  if (dayOnly) {
    const date = formatParsedDate(referenceDate.year(), referenceDate.month() + 1, Number(dayOnly.match[1]))
    if (date) return { ...dayOnly.range, date }
  }
  return null
}

function parseWeekdayDate(referenceDate: dayjs.Dayjs, prefix: string, dayText: string): string {
  const dayMap: Record<string, number> = {
    日: 0,
    天: 0,
    一: 1,
    二: 2,
    三: 3,
    四: 4,
    五: 5,
    六: 6,
  }
  const targetDay = dayMap[dayText]
  if (targetDay === undefined) return ''
  let weekOffset = 0
  if (prefix === '上上周') weekOffset = -14
  else if (prefix === '上周') weekOffset = -7
  else if (prefix === '下周') weekOffset = 7
  else if (prefix === '下下周') weekOffset = 14
  let dayOffset = targetDay - referenceDate.day() + weekOffset
  if (!prefix && dayOffset > 0) dayOffset -= 7
  return referenceDate.add(dayOffset, 'day').format('YYYY-MM-DD')
}

function matchDatePattern(value: string, pattern: RegExp): { match: RegExpMatchArray; range: Omit<DateMatch, 'date'> } | null {
  const match = value.match(pattern)
  if (!match || match.index === undefined) return null
  return {
    match,
    range: {
      end: match.index + match[0].length,
      start: match.index,
      text: match[0],
    },
  }
}

function formatParsedDate(year: number, month: number, day: number): string {
  const parsed = dayjs(`${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`)
  return parsed.isValid() && parsed.year() === year && parsed.month() + 1 === month && parsed.date() === day
    ? parsed.format('YYYY-MM-DD')
    : ''
}

function parsePayloadDate(value: string | undefined): string | null {
  if (!value) return null
  const parsed = dayjs(value)
  return parsed.isValid() ? parsed.format('YYYY-MM-DD') : null
}

function extractTime(value: string): TimeMatch | null {
  const dotClockMatch = matchTimePattern(value, /(凌晨|早上|上午|中午|下午|晚上|夜里|傍晚)\s*(\d{1,2}|[零一二两三四五六七八九十]{1,3})\s*[.．]\s*(\d{1,2})/)
  if (dotClockMatch) {
    const time = formatParsedTime(dotClockMatch.match[1] ?? '', parseClockNumber(dotClockMatch.match[2] ?? ''), Number(dotClockMatch.match[3]))
    if (time) return { ...dotClockMatch.range, time }
  }

  const clockMatch = matchTimePattern(value, /(?:(凌晨|早上|上午|中午|下午|晚上|夜里|傍晚)\s*)?(\d{1,2}|[零一二两三四五六七八九十]{1,3})\s*[:：]\s*(\d{1,2})/)
  if (clockMatch) {
    const time = formatParsedTime(clockMatch.match[1] ?? '', parseClockNumber(clockMatch.match[2] ?? ''), Number(clockMatch.match[3]))
    if (time) return { ...clockMatch.range, time }
  }

  const pointMatch = matchTimePattern(value, /(?:(凌晨|早上|上午|中午|下午|晚上|夜里|傍晚)\s*)?(\d{1,2}|[零一二两三四五六七八九十]{1,3})\s*点\s*(半|一刻|三刻|(?:\d{1,2}|[零一二两三四五六七八九十]{1,3})\s*分?)?/)
  if (pointMatch) {
    const minuteText = pointMatch.match[3] ?? ''
    const minute = minuteText.includes('半')
      ? 30
      : minuteText.includes('一刻')
        ? 15
        : minuteText.includes('三刻')
          ? 45
          : minuteText
            ? parseClockNumber(minuteText.replace('分', ''))
            : 0
    const time = formatParsedTime(pointMatch.match[1] ?? '', parseClockNumber(pointMatch.match[2] ?? ''), minute)
    if (time) return { ...pointMatch.range, time }
  }

  const periodOnlyMatch = matchTimePattern(value, /(凌晨|早上|上午|中午|下午|晚上|夜里|傍晚|今早|今晚|昨晚|明早)/)
  if (periodOnlyMatch) {
    const defaults: Record<string, string> = {
      今早: '08:00',
      明早: '08:00',
      凌晨: '01:00',
      早上: '08:00',
      上午: '09:00',
      中午: '12:00',
      下午: '15:00',
      傍晚: '18:00',
      晚上: '20:00',
      夜里: '22:00',
      今晚: '20:00',
      昨晚: '20:00',
    }
    const time = defaults[periodOnlyMatch.match[1] ?? '']
    if (time) return { ...periodOnlyMatch.range, time }
  }
  return null
}

function matchTimePattern(value: string, pattern: RegExp): { match: RegExpMatchArray; range: Omit<TimeMatch, 'time'> } | null {
  const match = value.match(pattern)
  if (!match || match.index === undefined) return null
  return {
    match,
    range: {
      end: match.index + match[0].length,
      start: match.index,
      text: match[0],
    },
  }
}

function parsePayloadTime(value: string | undefined): string | null {
  if (!value) return null
  const parsed = value.match(/^(\d{1,2}):(\d{1,2})$/)
  if (!parsed) return null
  return formatParsedTime('', Number(parsed[1]), Number(parsed[2]))
}

function formatParsedTime(period: string, hour: number, minute: number): string {
  if (!Number.isInteger(hour) || !Number.isInteger(minute) || hour < 0 || hour > 23 || minute < 0 || minute > 59) return ''
  let normalizedHour = hour
  if (['下午', '晚上', '夜里', '傍晚'].includes(period) && normalizedHour < 12) normalizedHour += 12
  if (period === '中午' && normalizedHour > 0 && normalizedHour < 11) normalizedHour += 12
  if (['凌晨', '早上', '上午'].includes(period) && normalizedHour === 12) normalizedHour = 0
  return `${String(normalizedHour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
}

function parseClockNumber(value: string): number {
  const normalized = value.trim()
  if (/^\d+$/.test(normalized)) return Number(normalized)
  return parseChineseAmount(normalized)
}

function dateExpressionRanges(value: string): Array<{ end: number; start: number }> {
  const patterns = [
    /\d{4}[-年/]\d{1,2}[-月/]\d{1,2}(?:日|号)?/g,
    /(?:^|\s)\d{1,2}[/-]\d{1,2}(?:\s|$)/g,
    /\d{1,2}\s*月\s*\d{1,2}\s*(?:日|号)?/g,
    /(?:上上周|上周|本周|这周|下周|下下周)?(?:周|星期|礼拜)[一二三四五六日天]/g,
    /(?:上个月|上月|本月|这个月|下个月|下月)\s*\d{1,2}\s*(?:日|号)?/g,
    /\d{1,2}\s*(?:日|号)(?!线|桌|房间)/g,
    /(大前天|前天|昨天|昨日|今天|今日|明天|明日|后天|大后天|昨晚|今晚|今早|明早|前晚)/g,
  ]
  return patterns.flatMap((pattern) =>
    [...value.matchAll(pattern)].map((match) => ({
      end: (match.index ?? 0) + (match[0]?.length ?? 0),
      start: match.index ?? 0,
    })),
  )
}

function timeExpressionRanges(value: string): Array<{ end: number; start: number }> {
  const patterns = [
    /(凌晨|早上|上午|中午|下午|晚上|夜里|傍晚)\s*(\d{1,2}|[零一二两三四五六七八九十]{1,3})\s*[.．]\s*(\d{1,2})/g,
    /(?:(凌晨|早上|上午|中午|下午|晚上|夜里|傍晚)\s*)?(\d{1,2}|[零一二两三四五六七八九十]{1,3})\s*[:：]\s*(\d{1,2})/g,
    /(?:(凌晨|早上|上午|中午|下午|晚上|夜里|傍晚)\s*)?(\d{1,2}|[零一二两三四五六七八九十]{1,3})\s*点\s*(半|一刻|三刻|(?:\d{1,2}|[零一二两三四五六七八九十]{1,3})\s*分?)?/g,
    /(凌晨|早上|上午|中午|下午|晚上|夜里|傍晚|今早|今晚|昨晚|明早)/g,
  ]
  return patterns.flatMap((pattern) =>
    [...value.matchAll(pattern)].map((match) => ({
      end: (match.index ?? 0) + (match[0]?.length ?? 0),
      start: match.index ?? 0,
    })),
  )
}

function buildProtectedSpans(value: string): ProtectedSpan[] {
  const spans: ProtectedSpan[] = []
  const addMatches = (pattern: RegExp, reason: string): void => {
    for (const match of value.matchAll(pattern)) {
      const text = match[0] ?? ''
      const start = match.index ?? -1
      if (start < 0 || !text) continue
      spans.push({ end: start + text.length, reason, start })
    }
  }

  for (const range of dateExpressionRanges(value)) spans.push({ ...range, reason: '日期数字' })
  for (const range of timeExpressionRanges(value)) spans.push({ ...range, reason: '时间数字' })
  addMatches(/1[3-9]\d{9}/g, '手机号')
  addMatches(/(?:订单号|订单|单号|发票号|发票|流水号|票号)\s*[:：=]?\s*[A-Za-z0-9-]{4,}/gi, '订单或发票号')
  addMatches(/尾号\s*\d{3,6}/g, '账户尾号')
  addBankTailMatches(spans, value)
  addMatches(/(?:地铁)?\d+\s*号线|\d+\s*路公交|[GDCZKT]\d{2,5}|航班\s*[A-Z]{2}\d+/gi, '线路车次')
  addMatches(/iPhone\s*\d+|小米\s*\d+|A\d+\s*纸|[A-Z]\d+\b/g, '型号')
  addMatches(/\d+(?:\.\d+)?%|百分之[零一二两三四五六七八九十百]+/g, '百分比')
  addMatches(/(?:\d{1,2}(?:\.\d)?|[一二两三四五六七八九半])\s*折|满\s*\d+(?:\.\d+)?\s*减\s*\d+(?:\.\d+)?/g, '折扣满减')
  addMatches(/\d+\s*期|分\s*\d+\s*期/g, '分期期数')
  addMatches(/\d+\s*号桌|\d+\s*房间/g, '桌号房号')
  addMatches(/(?:\d+(?:\.\d+)?|半|[一二两三四五六七八九十]+)\s*(?:斤|公斤|杯|个|公里|小时|分钟|盒|瓶|包|袋|张|件|套|本|节|期)(?!\s*(?:元|块|块钱|人民币))/g, '数量')
  return mergeProtectedSpans(spans)
}

function addBankTailMatches(spans: ProtectedSpan[], value: string): void {
  const pattern = /(?:招行|招商|工行|工商|建行|建设|农行|农业|中行|中国银行|交行|交通|邮储|中信|浦发|广发|民生|兴业|平安|光大|银行卡|信用卡|储蓄卡)\s*\d{4}/g
  for (const match of value.matchAll(pattern)) {
    const text = match[0] ?? ''
    const start = match.index ?? -1
    if (start < 0 || !text) continue
    const before = value.slice(Math.max(0, start - 6), start)
    if (/(?:转到|转入|提现到|充值到|还到|到|还)$/.test(before)) continue
    spans.push({ end: start + text.length, reason: '账户尾号', start })
  }
}

function mergeProtectedSpans(spans: ProtectedSpan[]): ProtectedSpan[] {
  return [...spans].sort((first, second) => first.start - second.start || second.end - first.end)
}

function protectedSpanReason(value: string, start: number, end: number): string {
  const span = buildProtectedSpans(value).find((item) => start >= item.start && end <= item.end)
  return span?.reason ?? ''
}

function ignoredProtectedNumbers(value: string): IgnoredNumber[] {
  const ignored: IgnoredNumber[] = []
  for (const span of buildProtectedSpans(value)) {
    const text = value.slice(span.start, span.end)
    for (const match of text.matchAll(/\d+(?:\.\d+)?/g)) {
      ignored.push({ reason: span.reason, text: match[0] ?? '' })
    }
  }
  return ignored
}

function parseAiPayload(content: string): AiQuickEntryPayload | null {
  const candidates = jsonCandidates(content)
  for (const candidate of candidates) {
    try {
      const parsed = JSON.parse(candidate) as AiQuickEntryPayload | string
      if (typeof parsed === 'string') {
        const nested = parseAiPayload(parsed)
        if (nested) return nested
        continue
      }
      return parsed
    } catch {
      // Try the next candidate.
    }
  }
  return null
}

function jsonCandidates(content: string): string[] {
  const trimmed = content.trim()
  const withoutFence = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim()
  const candidates = [trimmed, withoutFence]
  const objectText = extractBalancedJson(withoutFence, '{', '}')
  if (objectText) candidates.push(objectText)
  const arrayText = extractBalancedJson(withoutFence, '[', ']')
  if (arrayText) candidates.push(`{"entries":${arrayText}}`)
  return [...new Set(candidates.filter(Boolean))]
}

function extractBalancedJson(value: string, openChar: '{' | '[', closeChar: '}' | ']'): string {
  const start = value.indexOf(openChar)
  if (start < 0) return ''
  let depth = 0
  let inString = false
  let escaped = false
  for (let index = start; index < value.length; index += 1) {
    const char = value[index]
    if (escaped) {
      escaped = false
      continue
    }
    if (char === '\\') {
      escaped = true
      continue
    }
    if (char === '"') {
      inString = !inString
      continue
    }
    if (inString) continue
    if (char === openChar) depth += 1
    if (char === closeChar) depth -= 1
    if (depth === 0) return value.slice(start, index + 1)
  }
  return ''
}

function buildResultFromAiPayload(input: string, payload: AiQuickEntryPayload, context: QuickEntryContext): QuickEntryParseResult {
  const type = normalizeAiType(payload.type)
  const amount = normalizeAmount(Number(payload.amount))
  const item = cleanupAiText(payload.item || input)
  if (!item || !Number.isFinite(amount) || amount <= 0) {
    return { ok: false, message: 'AI 解析结果缺少内容或金额' }
  }

  const category =
    findCategoryByPayloadName(payload.categoryName, type, context.categories)
    ?? pickCategory(item, type, context.categories)
  if (!category) return { ok: false, message: type === 'income' ? '请先创建收入分类' : '请先创建支出分类' }

  const account =
    findAccountByPayloadName(payload.accountName, context.accounts)
    ?? pickDefaultAccount(context)
  if (!account) return { ok: false, message: '请先设置默认账户或创建一个账户' }

  const tagIds = (payload.tagNames ?? [])
    .map((name) => context.tags.find((tag) => !tag.archived && tag.name === name)?.id ?? '')
    .filter(Boolean)
  const date = parsePayloadDate(payload.date) ?? extractDate(input)?.date ?? today()
  const time = parsePayloadTime(payload.time) ?? extractTime(input)?.time ?? currentTime()
  const kindMatch = inferTransactionKind(input, type)
  const aiKind = normalizeAiTransactionKind(payload.transactionKind)
  const transactionKind = kindMatch.needsReview ? kindMatch.kind : aiKind ?? type
  const warnings = [
    ...kindMatch.warnings,
    ...(payload.warnings ?? []).map((warning) => warning.trim()).filter(Boolean),
  ]
  const needsReview = Boolean(payload.needsReview) || kindMatch.needsReview || !['expense', 'income'].includes(transactionKind)
  if (needsReview && warnings.length === 0) {
    warnings.push(`检测到${highRiskKindLabels[transactionKind]}语义，保存前需要人工确认`)
  }
  const confidenceScore = needsReview ? 45 : 90

  const draft: TransactionDraft = {
    accountId: account.id,
    amount,
    categoryId: category.id,
    date,
    item,
    note: payload.note?.trim() ?? '',
    source: 'manual',
    tagIds,
    time,
    type,
  }

  return {
    ok: true,
    value: {
      amountCandidates: [{ amount, reason: 'AI 返回金额', score: 100, text: String(amount) }],
      confidence: confidenceScore >= 80 ? 'high' : confidenceScore >= 55 ? 'medium' : 'low',
      confidenceScore,
      draft,
      ignoredNumbers: [],
      needsReview,
      rawText: input.trim(),
      summary: {
        accountName: account.name,
        categoryName: category.name,
        item,
      },
      transactionKind,
      warnings,
    },
  }
}

function normalizeAiType(type: AiQuickEntryPayload['type']): TransactionDraft['type'] {
  return type === 'income' || type === 'repayment' || type === 'transfer' ? type : 'expense'
}

function normalizeAiTransactionKind(kind: AiQuickEntryPayload['transactionKind']): QuickEntryTransactionKind | null {
  const kinds: QuickEntryTransactionKind[] = [
    'expense',
    'income',
    'transfer',
    'repayment',
    'refund',
    'reimbursement',
    'lending',
    'borrowing',
    'investment',
    'deposit',
    'unknown',
  ]
  return kind && kinds.includes(kind) ? kind : null
}

function pickDefaultAccount(context: QuickEntryContext): Account | null {
  const accounts = context.accounts.filter((account) => !account.archived)
  return accounts.find((account) => account.id === context.defaultAccountId) ?? accounts[0] ?? null
}

function cleanupAiText(value: string): string {
  return value.replace(/\s+/g, ' ').trim()
}

function findCategoryByPayloadName(name: string | undefined, type: TransactionDraft['type'], categories: Category[]): Category | null {
  if (!name) return null
  return categories.find((category) => !category.archived && category.type === type && category.name === name) ?? null
}

function findAccountByPayloadName(name: string | undefined, accounts: Account[]): Account | null {
  if (!name) return null
  const normalized = name.toLowerCase()
  return accounts.find((account) =>
    !account.archived
    && (account.name === name || accountAliases(account).some((alias) => normalized.includes(alias.toLowerCase()) || alias.toLowerCase().includes(normalized))),
  ) ?? null
}

function collectAmountMatches(
  value: string,
  pattern: RegExp,
  parseAmount: (text: string) => number,
  output: AmountMatch[],
): void {
  for (const match of value.matchAll(pattern)) {
    const amountText = match[1] ?? ''
    const start = match.index ?? -1
    if (start < 0) continue
    const text = match[0] ?? amountText
    const amount = normalizeAmount(parseAmount(amountText.replace(/\s+/g, '').replace(/,/g, '')))
    if (isSingleChineseDigitWithoutCurrency(amountText, text)) continue
    const score = scoreAmountCandidate(value, start, start + text.length, text, amountText)
    output.push({
      amount,
      end: start + text.length,
      ignoreForSplit: isAuxiliaryAmount(value, start, start + text.length),
      priority: score.score,
      reason: score.reason,
      start,
      text,
    })
  }
}

function collectUnitPriceMatches(value: string, output: AmountMatch[]): void {
  const measure = measureWords.join('|')
  const quantityText = String.raw`(?:\d+(?:\.\d{1,2})?|[一二两三四五六七八九十]+)`
  const priceText = String.raw`\d+(?:\.\d{1,2})?`
  const pattern = new RegExp(String.raw`(${quantityText})\s*(?:${measure}).{0,12}?(${priceText})\s*(?:元|块钱|块)?\s*(?:/|每|一)(?:${measure})`, 'g')
  for (const match of value.matchAll(pattern)) {
    const quantity = parseLooseNumber(match[1] ?? '')
    const price = Number(match[2])
    if (!Number.isFinite(quantity) || !Number.isFinite(price) || quantity <= 0 || price <= 0) continue
    const fullText = match[0] ?? ''
    const start = match.index ?? 0
    const end = (match.index ?? 0) + fullText.length
    output.push({
      amount: normalizeAmount(quantity * price),
      end,
      ignoreForSplit: false,
      priority: 80,
      reason: '数量单价计算',
      start,
      text: fullText,
    })
  }
}

function collectContextualAmountMatches(value: string, output: AmountMatch[]): void {
  const numberText = String.raw`(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{1,2})?`
  const highPriority = new RegExp(String.raw`(实付|实际支付|实际付款|实际花了|我付|我出|我掏|本人付|人均|每人|付了|付款|支付|到账)\s*(${numberText})`, 'g')
  for (const match of value.matchAll(highPriority)) {
    const amountText = match[2] ?? ''
    const start = (match.index ?? 0) + (match[0]?.lastIndexOf(amountText) ?? 0)
    output.push({
      amount: normalizeAmount(Number(amountText.replace(/,/g, ''))),
      end: start + amountText.length,
      ignoreForSplit: false,
      priority: 95,
      reason: '高优先级金额词附近',
      start,
      text: amountText,
    })
  }
}

function parseLooseNumber(value: string): number {
  const normalized = value.trim()
  if (/^\d/.test(normalized)) return Number(normalized)
  return parseChineseAmount(normalized)
}

function isSingleChineseDigitWithoutCurrency(amountText: string, fullText: string): boolean {
  return /^[零一二两三四五六七八九]$/.test(amountText)
    && !hasAny(fullText.toLowerCase(), amountUnits)
    && !/[毛角]/.test(fullText)
}

function isLikelyQuantity(value: string, match: AmountMatch): boolean {
  const text = match.text.toLowerCase()
  if (text.includes('¥') || hasAny(text, amountUnits) || /[毛角]/.test(text)) return false
  const after = value.slice(match.end).trimStart()
  if (after.startsWith('支付')) return false
  if (measureWords.some((word) => after.startsWith(word))) return true
  const before = value.slice(Math.max(0, match.start - 4), match.start)
  return /第\s*$|尾号\s*$/.test(before)
}

function scoreAmountCandidate(value: string, start: number, end: number, text: string, amountText: string): { reason: string; score: number } {
  const protectedReason = protectedSpanReason(value, start, end)
  if (protectedReason) return { reason: protectedReason, score: -100 }
  const before = value.slice(Math.max(0, start - 8), start)
  const normalizedText = text.toLowerCase()
  if (/(金额)\s*[:：=]\s*$/.test(before)) return { reason: '字段式金额', score: 100 }
  if (/(实付|实际支付|实际付款|实际花了|我付|我出|我掏|本人付|到账)\s*$/.test(before)) return { reason: '高优先级金额词附近', score: 90 }
  if (normalizedText.includes('¥') || normalizedText.includes('$') || hasAny(normalizedText, amountUnits) || /[毛角]/.test(text)) return { reason: '带货币符号或单位', score: 80 }
  if (/[+\-*/()]/.test(amountText)) return { reason: '纯金额公式', score: 70 }
  if (/^[零一二两三四五六七八九十百千万亿几点半]+/.test(amountText) && /(?:元|块|毛|角)/.test(text)) return { reason: '中文金额带单位', score: 60 }
  if (/(支付|付款|付了|花了|消费|买了|买)\s*$/.test(before)) return { reason: '强支出词附近', score: 50 }
  if (isAuxiliaryAmount(value, start, end)) return { reason: '辅助金额', score: 5 }
  if (isLikelyQuantity(value, { amount: 0, end, start, text })) return { reason: '数量数字', score: -40 }
  return { reason: '裸数字金额', score: 30 }
}

function isAuxiliaryAmount(value: string, start: number, end: number): boolean {
  const before = value.slice(Math.max(0, start - 8), start)
  const after = value.slice(end, end + 4)
  if (/(实付|实际支付|实际付款|我付|本人付|支付|付款|付了|花了)\s*$/.test(before)) return false
  return /(原价|标价|总价|总共|合计|共计|共|优惠券|优惠|满减|立减|减免|折扣|返现|红包|抵扣|券)\s*$/.test(before)
    || /^(折|折扣|优惠券|券)/.test(after)
}

function safeEvaluateAmount(expression: string): number {
  const normalized = expression.replace(/\s+/g, '').replace(/,/g, '')
  const tokens = normalized.match(/\d+(?:\.\d{1,2})?|[+\-*/()]/g) ?? []
  if (tokens.join('') !== normalized) return Number.NaN

  const values: number[] = []
  const operators: string[] = []
  const precedence: Record<string, number> = { '+': 1, '-': 1, '*': 2, '/': 2 }
  const applyOperator = (): void => {
    const operator = operators.pop()
    const right = values.pop()
    const left = values.pop()
    if (!operator || left === undefined || right === undefined) {
      values.push(Number.NaN)
      return
    }
    if (operator === '+') values.push(left + right)
    else if (operator === '-') values.push(left - right)
    else if (operator === '*') values.push(left * right)
    else if (operator === '/') values.push(left / right)
  }

  for (const token of tokens) {
    if (/^\d/.test(token)) {
      values.push(Number(token))
      continue
    }
    if (token === '(') {
      operators.push(token)
      continue
    }
    if (token === ')') {
      while (operators.length && operators[operators.length - 1] !== '(') applyOperator()
      if (operators.pop() !== '(') return Number.NaN
      continue
    }
    const currentPrecedence = precedence[token] ?? 0
    while (
      operators.length
      && operators[operators.length - 1] !== '('
      && (precedence[operators[operators.length - 1] ?? ''] ?? 0) >= currentPrecedence
    ) {
      applyOperator()
    }
    operators.push(token)
  }
  while (operators.length) applyOperator()
  return values.length === 1 ? values[0] ?? Number.NaN : Number.NaN
}

function parseChineseAmount(value: string): number {
  const normalizedValue = value
    .replace(/人民币|块钱|元|块/g, '元')
    .replace(/[多来左右上下出头]/g, '')
    .trim()
  const digitMap: Record<string, number> = {
    零: 0,
    一: 1,
    二: 2,
    两: 2,
    三: 3,
    四: 4,
    五: 5,
    六: 6,
    七: 7,
    八: 8,
    九: 9,
    几: 5,
  }

  const centMatch = normalizedValue.match(/^([一二两三四五六七八九几])\s*(?:毛|角)$/)
  if (centMatch) return (digitMap[centMatch[1] ?? ''] ?? 0) / 10

  const yuanDecimalMatch = normalizedValue.match(/^(.+)元([一二两三四五六七八九几])(?:毛|角)?$/)
  if (yuanDecimalMatch) {
    return parseChineseInteger(yuanDecimalMatch[1] ?? '', digitMap) + (digitMap[yuanDecimalMatch[2] ?? ''] ?? 0) / 10
  }

  const pointParts = normalizedValue.replace(/元$/, '').split('点')
  if (pointParts.length === 2) {
    const integer = parseChineseInteger(pointParts[0] ?? '', digitMap)
    const decimalText = pointParts[1] ?? ''
    const decimal = decimalText
      ? Number(`0.${[...decimalText].map((char) => digitMap[char] ?? '').join('')}`)
      : 0
    return integer + decimal
  }

  return parseChineseInteger(normalizedValue.replace(/元|毛|角/g, ''), digitMap)
}

function parseChineseInteger(value: string, digitMap: Record<string, number>): number {
  const normalized = value.trim()
  if (!normalized) return 0
  const unitMap: Record<string, number> = {
    十: 10,
    百: 100,
    千: 1000,
    万: 10000,
    亿: 100000000,
  }
  const shorthandMatch = normalized.match(/^(.+[百千万亿])([一二两三四五六七八九几])$/)
  if (shorthandMatch && !(shorthandMatch[1] ?? '').endsWith('零')) {
    const prefix = shorthandMatch[1] ?? ''
    const lastUnit = [...prefix].reverse().find((char) => unitMap[char])
    const unit = lastUnit ? unitMap[lastUnit] ?? 1 : 1
    return parseChineseInteger(prefix, digitMap) + (digitMap[shorthandMatch[2] ?? ''] ?? 0) * Math.max(1, unit / 10)
  }
  let result = 0
  let section = 0
  let number = 0
  for (const char of normalized) {
    if (char in digitMap) {
      number = digitMap[char] ?? 0
      continue
    }
    const unit = unitMap[char]
    if (!unit) continue
    if (unit >= 10000) {
      section = (section + number) * unit
      result += section
      section = 0
    } else {
      section += (number || 1) * unit
    }
    number = 0
  }
  return result + section + number
}

function inferType(value: string, fallbackType?: TransactionDraft['type']): TransactionDraft['type'] {
  const explicitType = inferExplicitType(value)
  if (explicitType) return explicitType
  if (hasAny(value, incomeKeywords)) return 'income'
  return fallbackType ?? 'expense'
}

function inferTransactionKind(value: string, fallbackType?: TransactionDraft['type']): TransactionKindMatch {
  const normalized = value.toLowerCase()
  const makeMatch = (kind: QuickEntryTransactionKind, type: TransactionDraft['type']): TransactionKindMatch => ({
    kind,
    needsReview: false,
    type,
    warnings: [],
  })

  if (/(退款|退货|原路退回|退费|微信红包退回|红包退回|退押金)/.test(value)) {
    return makeMatch('refund', 'income')
  }
  if (/(报销到账|已报销|待报销|可报销|公司报销|替公司|报销)/.test(value)) {
    return makeMatch('reimbursement', /待报销|替公司/.test(value) ? 'expense' : 'income')
  }
  if (/(微信零钱提现|提现到|从.+转到|从.+转入|转到|转入|充值到|账户间|转账)/.test(value)) {
    return makeMatch('transfer', 'transfer')
  }
  if (/(还花呗|还信用卡|信用卡还款|花呗还款|还贷款|还房贷|还车贷|还借款)/.test(value)) {
    return makeMatch('repayment', 'repayment')
  }
  if (/(朋友还我|同事还我|.+还我|还款到账|应收回款)/.test(value)) {
    return makeMatch('repayment', 'income')
  }
  if (/(借给|借出|垫付|代付|我先垫|我垫|替.+买|替.+付)/.test(value)) {
    return makeMatch('lending', 'expense')
  }
  if (/(向.+借|借了.+(?:给我|到账)?|借款到账|借入)/.test(value)) {
    return makeMatch('borrowing', 'income')
  }
  if (/(买基金|买股票|买入|申购|认购|定投|基金赎回|赎回|卖出|卖掉|清仓|派息|买理财|理财产品)/.test(value)) {
    return makeMatch('investment', /(赎回|卖出|卖掉|清仓|派息)/.test(value) ? 'income' : 'expense')
  }
  if (/(押金|保证金|定金)/.test(value)) {
    return makeMatch('deposit', value.includes('退') ? 'income' : 'expense')
  }

  const type = inferType(value, fallbackType)
  const kind: QuickEntryTransactionKind = type === 'income' ? 'income' : 'expense'
  if (/(到账)/.test(value) && type === 'income' && !/(工资|薪资|薪水|奖金|绩效|兼职|项目款|利息|分红)/.test(value)) {
    return {
      kind,
      needsReview: true,
      type,
      warnings: ['仅凭“到账”无法确定是否为普通收入'],
    }
  }
  if (normalized.includes('$') || /(usd|美元|美金|hkd|港币|eur|欧元|jpy|日元|日币|円|gbp|英镑)/i.test(value)) {
    return {
      kind,
      needsReview: true,
      type,
      warnings: ['检测到外币金额，当前保存前需要确认币种和汇率'],
    }
  }
  return { kind, needsReview: false, type, warnings: [] }
}

function reviewWarnings(value: string, amount: AmountMatch): string[] {
  const warnings: string[] = []
  if (amount.amount > 100000) warnings.push('金额超过 100000，请确认')
  if (/(分期|期数)/.test(value) && !/每期/.test(value)) warnings.push('检测到分期语义，请确认是否按每期金额记录')
  if (/[-+]\s*\d/.test(value) && !/(收入|支出|退款|冲销)/.test(value)) warnings.push('检测到正负号但语义不明确')
  return warnings
}

function inferExplicitType(value: string): TransactionDraft['type'] | null {
  if (/(?:类型|收支)\s*[:：=]\s*收入/.test(value)) return 'income'
  if (/(?:类型|收支)\s*[:：=]\s*(?:支出|消费)/.test(value)) return 'expense'
  if (hasAny(value, incomeKeywords)) return 'income'
  if (hasAny(value, explicitExpenseKeywords)) return 'expense'
  return null
}

function pickAccount(value: string, context: QuickEntryContext, fallbackAccount?: AccountMatch): AccountMatch | null {
  const explicitAccount = findExplicitAccount(value, context.accounts)
  if (explicitAccount) return explicitAccount
  if (fallbackAccount) return fallbackAccount

  const accounts = context.accounts.filter((account) => !account.archived)
  const defaultAccount = accounts.find((account) => account.id === context.defaultAccountId)
  if (defaultAccount) return { account: defaultAccount, aliases: accountAliases(defaultAccount) }

  const recentAccount = context.recentTransactions?.find((transaction) =>
    accounts.some((account) => account.id === transaction.accountId),
  )
  if (recentAccount) {
    const account = accounts.find((item) => item.id === recentAccount.accountId)
    if (account) return { account, aliases: accountAliases(account) }
  }

  const firstAccount = accounts[0]
  return firstAccount ? { account: firstAccount, aliases: accountAliases(firstAccount) } : null
}

function findExplicitAccount(value: string, accounts: Account[]): AccountMatch | null {
  const activeAccounts = accounts.filter((account) => !account.archived)
  const candidates = activeAccounts.map((account) => ({ account, aliases: accountAliases(account) }))
  const accountFieldValue = readFieldValue(value, ['账户', '账号'])
  if (accountFieldValue) {
    const fieldAccount = candidates.find((candidate) =>
      candidate.aliases.some((alias) =>
        accountFieldValue.includes(alias) || alias.toLowerCase().includes(accountFieldValue.toLowerCase()),
      ),
    )
    if (fieldAccount) return fieldAccount
  }
  return candidates.find((candidate) => candidate.aliases.some((alias) => value.includes(alias))) ?? null
}

function extractStructuredFields(value: string, context: QuickEntryContext, fallbackType?: TransactionDraft['type']): StructuredFields {
  const type = readTypeField(value) ?? fallbackType
  const category = findExplicitCategory(value, context.categories, type)
  const item = readFieldValue(value, ['项目', '内容', '事项', '品名', '名称'])
  const note = readFieldValue(value, ['备注'])
  return {
    account: findExplicitAccount(value, context.accounts) ?? undefined,
    category: category ?? undefined,
    item,
    note,
    tagIds: extractExplicitTagIds(value, context.tags),
    type: type ?? (category?.type === 'income' || category?.type === 'expense' ? category.type : undefined),
  }
}

function readTypeField(value: string): TransactionDraft['type'] | undefined {
  const fieldValue = readFieldValue(value, ['类型', '收支'])
  if (!fieldValue) return undefined
  if (fieldValue.includes('收入')) return 'income'
  if (fieldValue.includes('支出') || fieldValue.includes('消费')) return 'expense'
  return undefined
}

function readFieldValue(value: string, names: string[]): string | undefined {
  const labelPattern = names.join('|')
  const allFieldsPattern = structuredFieldNames.join('|')
  const pattern = new RegExp(String.raw`(?:^|\s)(?:${labelPattern})\s*[:：=]\s*(.*?)(?=\s*(?:${allFieldsPattern})\s*[:：=]|$)`, 'i')
  const match = value.match(pattern)
  const fieldValue = match?.[1]?.trim()
  return fieldValue || undefined
}

function findExplicitCategory(value: string, categories: Category[], type?: TransactionDraft['type']): Category | null {
  const fieldValue = readFieldValue(value, ['分类', '类别'])
  const typeCategories = categories.filter((category) =>
    !category.archived
    && (category.type === 'expense' || category.type === 'income')
    && (!type || category.type === type),
  )
  if (fieldValue) {
    const normalized = fieldValue.toLowerCase()
    return typeCategories.find((category) =>
      normalized.includes(category.name.toLowerCase()) || category.name.toLowerCase().includes(normalized),
    ) ?? null
  }

  return typeCategories.find((category) =>
    new RegExp(String.raw`(?:^|\s|[:：=])${escapeRegExp(category.name)}(?:\s|[:：=]|$)`).test(value),
  ) ?? null
}

function hasExplicitCategoryMarker(value: string, categories: Category[]): boolean {
  return Boolean(readFieldValue(value, ['分类', '类别'])) || categories.some((category) =>
    !category.archived
    && new RegExp(String.raw`(?:^|\s)${escapeRegExp(category.name)}\s*[:：]`).test(value),
  )
}

function extractExplicitTagIds(value: string, tags: Tag[]): string[] {
  const activeTags = tags.filter((tag) => !tag.archived)
  const names = new Set<string>()
  const tagField = readFieldValue(value, ['标签'])
  if (tagField) {
    for (const name of tagField.split(/[\s/|]+/)) {
      if (name.trim()) names.add(name.trim())
    }
  }
  for (const match of value.matchAll(/#([\u4e00-\u9fa5A-Za-z0-9_-]+)/g)) {
    if (match[1]) names.add(match[1])
  }
  return activeTags
    .filter((tag) => names.has(tag.name))
    .map((tag) => tag.id)
}

function accountAliases(account: Account): string[] {
  const aliases = new Set<string>([account.name])
  const tail = account.name.match(/尾号\s*(\d+)/)?.[1] ?? account.name.match(/(\d{4})(?!.*\d)/)?.[1]
  if (tail) aliases.add(tail)
  if (account.name.includes('支付宝')) {
    aliases.add('支付宝')
    aliases.add('余额宝')
  }
  if (account.name.includes('微信')) {
    aliases.add('微信')
    aliases.add('微信零钱')
    aliases.add('零钱包')
  }
  if (account.name.includes('现金')) aliases.add('现金')
  if (account.name.includes('招商')) {
    aliases.add('招商')
    aliases.add('招行')
    aliases.add('银行卡')
    aliases.add('储蓄卡')
  }
  if (account.name.includes('花呗')) aliases.add('花呗')
  if (account.name.includes('美团')) aliases.add('美团')
  return [...aliases].filter((alias) => alias.length >= 2).sort((first, second) => second.length - first.length)
}

function cleanupStructuredText(value: string): string {
  return value
    .replace(/^[:：=\s]+/, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function cleanupItem(value: string, amountMatch: AmountMatch, accountAliases: string[], context: QuickEntryContext): string {
  let item = `${value.slice(0, amountMatch.start)} ${value.slice(amountMatch.end)}`
  for (const alias of accountAliases) {
    item = item.split(alias).join(' ')
  }
  for (const category of context.categories) {
    item = item.replace(new RegExp(String.raw`(?:分类|类别)\s*[:：=]?\s*${escapeRegExp(category.name)}`, 'g'), ' ')
    item = item.replace(new RegExp(String.raw`(?:^|\s)${escapeRegExp(category.name)}\s*[:：]`, 'g'), ' ')
  }
  for (const tag of context.tags) {
    item = item.replace(new RegExp(`#${escapeRegExp(tag.name)}`, 'g'), ' ')
  }
  for (const word of [...incomeNoiseWords, ...expenseNoiseWords, ...typeNoiseWords]) {
    item = item.split(word).join(' ')
  }
  for (const word of paymentNoiseWords) {
    item = item.split(word).join(' ')
  }
  return item
    .replace(removeStructuredFieldsPattern(), ' ')
    .replace(/满\s*\d+(?:\.\d+)?\s*减\s*\d+(?:\.\d+)?/g, ' ')
    .replace(/(?:总共|合计|共计|原价|标价|优惠|满减|立减|减免|折扣|返现|红包|抵扣|券)\s*\d+(?:\.\d+)?/g, ' ')
    .replace(/(?:^|\s)\d+(?:\.\d+)?(?=\s|$)/g, ' ')
    .replace(/\d{4}[-年/]\d{1,2}[-月/]\d{1,2}(?:日|号)?/g, ' ')
    .replace(/(?:上上周|上周|本周|这周|下周|下下周)?(?:周|星期|礼拜)[一二三四五六日天]/g, ' ')
    .replace(/(?:上个月|上月|本月|这个月|下个月|下月)\s*\d{1,2}\s*(?:日|号)?/g, ' ')
    .replace(/\d{1,2}[/-]\d{1,2}/g, ' ')
    .replace(/\d{1,2}\s*月\s*\d{1,2}\s*(?:日|号)?/g, ' ')
    .replace(/\d{1,2}\s*(?:日|号)/g, ' ')
    .replace(/(大前天|前天|昨天|昨日|今天|今日|明天|明日|后天|大后天|昨晚|今晚|今早|明早|前晚)/g, ' ')
    .replace(/(?:凌晨|早上|上午|中午|下午|晚上|夜里|傍晚)\s*(?:\d{1,2}|[零一二两三四五六七八九十]{1,3})\s*[.．]\s*\d{1,2}/g, ' ')
    .replace(/(?:(?:凌晨|早上|上午|中午|下午|晚上|夜里|傍晚)\s*)?(?:\d{1,2}|[零一二两三四五六七八九十]{1,3})\s*[:：]\s*\d{1,2}/g, ' ')
    .replace(/(?:(?:凌晨|早上|上午|中午|下午|晚上|夜里|傍晚)\s*)?(?:\d{1,2}|[零一二两三四五六七八九十]{1,3})\s*点\s*(?:半|一刻|三刻|(?:\d{1,2}|[零一二两三四五六七八九十]{1,3})\s*分?)?/g, ' ')
    .replace(/(?:块钱|人民币|元|块|rmb|cny)/gi, ' ')
    .replace(new RegExp(String.raw`^[我\s]*(?:一|二|两|三|四|五|六|七|八|九|十|\d)+(?:${measureWords.join('|')})`), '')
    .replace(new RegExp(String.raw`(?:一|二|两|三|四|五|六|七|八|九|十|\d)+(?:${measureWords.join('|')})$`), '')
    .replace(/^(?:的|了|给|转给|转|发给)+/, (match) => (match.includes('给') ? '给' : ''))
    .replace(/^[我\s]*(?:一|二|两|三|四|五|六|七|八|九|十|\d)+(?:碗|杯|个|份|瓶|包|袋|张|件|盒|斤|次|顿|盘|支|套|本|节|期)/, '')
    .replace(/^[我\s]*(?:碗|杯|份|瓶|袋|张|件|盒|斤|次|顿|盘|支|套|本|节|期)/, '')
    .replace(/(?:一|二|两|三|四|五|六|七|八|九|十|\d)+(?:碗|杯|个|份|瓶|包|袋|张|件|盒|斤|次|顿|盘|支|套|本|节|期)$/, '')
    .replace(/^(?:在|用|通过|从|从账户)+/, '')
    .replace(/[:：=@]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function pickCategory(item: string, type: TransactionDraft['type'], categories: Category[], fallbackCategory?: Category): Category | null {
  const typeCategories = categories.filter((category) => !category.archived && category.type === type)
  if (!typeCategories.length) return null
  const lowerItem = item.toLowerCase()
  const exact = typeCategories.find((category) => lowerItem.includes(category.name.toLowerCase()))
  if (exact) return exact

  const aliasGroups = type === 'income' ? incomeCategoryAliases : categoryAliases
  for (const group of aliasGroups) {
    if (!hasAny(lowerItem, group.keywords)) continue
    const category = findCategoryByNames(typeCategories, group.names)
    if (category) return category
  }

  if (fallbackCategory && fallbackCategory.type === type && !fallbackCategory.archived) return fallbackCategory
  return findCategoryByNames(typeCategories, [fallbackCategoryName(type)]) ?? typeCategories[0] ?? null
}

function findCategoryByNames(categories: Category[], names: string[]): Category | null {
  return names
    .map((name) => categories.find((category) => category.name === name))
    .find(Boolean) ?? null
}

function fallbackCategoryName(type: TransactionDraft['type']): string {
  if (type === 'income') return '工资'
  if (type === 'transfer') return '转账'
  if (type === 'repayment') return '还款'
  return '日用'
}

function fallbackItemText(value: string, type: TransactionDraft['type']): string {
  if (/满\s*\d+(?:\.\d+)?\s*减\s*\d+(?:\.\d+)?|优惠|券|折扣|实付|付了/.test(value)) return '优惠付款'
  if (type === 'income') return '未命名收入'
  if (type === 'transfer') return '账户转账'
  if (type === 'repayment') return '还款'
  return '未命名支出'
}

function inferTagIds(item: string, tags: Tag[]): string[] {
  const result = new Set<string>()
  addTagIfMatched(result, tags, '家庭', item, familyKeywords)
  addTagIfMatched(result, tags, '通勤', item, commuteKeywords)
  addTagIfMatched(result, tags, '固定支出', item, fixedKeywords)
  return [...result]
}

function addTagIfMatched(result: Set<string>, tags: Tag[], tagName: string, value: string, keywords: string[]): void {
  if (!hasAny(value, keywords)) return
  const tag = tags.find((item) => !item.archived && item.name === tagName)
  if (tag) result.add(tag.id)
}

function removeStructuredFieldsPattern(): RegExp {
  const fieldPattern = structuredFieldNames.join('|')
  return new RegExp(String.raw`(?:^|\s)(?:${fieldPattern})\s*[:：=]\s*.*?(?=\s*(?:${fieldPattern})\s*[:：=]|$)`, 'g')
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function hasAny(value: string, keywords: string[]): boolean {
  const normalized = value.toLowerCase()
  return keywords.some((keyword) => normalized.includes(keyword.toLowerCase()))
}
