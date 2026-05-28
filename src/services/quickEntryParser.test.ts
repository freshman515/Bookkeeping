import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Account } from '../types/account'
import type { Category } from '../types/category'
import type { Tag } from '../types/tag'
import { parseQuickEntries, parseQuickEntry, parseQuickEntryWithAi } from './quickEntryParser'

const categories: Category[] = [
  { id: 'cat_food', name: '餐饮', type: 'expense', color: '#f00', icon: 'utensils', sortOrder: 1, archived: false },
  { id: 'cat_daily', name: '日用', type: 'expense', color: '#00f', icon: 'shopping-bag', sortOrder: 2, archived: false },
  { id: 'cat_transport', name: '交通', type: 'expense', color: '#0ff', icon: 'bus', sortOrder: 3, archived: false },
  { id: 'cat_shopping', name: '购物', type: 'expense', color: '#f0f', icon: 'shopping-bag', sortOrder: 4, archived: false },
  { id: 'cat_salary', name: '工资', type: 'income', color: '#0f0', icon: 'wallet', sortOrder: 5, archived: false },
  { id: 'cat_repayment', name: '还款', type: 'repayment', color: '#f90', icon: 'receipt', sortOrder: 6, archived: false },
  { id: 'cat_transfer', name: '转账', type: 'transfer', color: '#999', icon: 'repeat', sortOrder: 7, archived: false },
]

const accounts: Account[] = [
  { id: 'acc_bank', name: '招商银行储蓄卡（尾号 8888）', color: '#f00', balance: 1000, sortOrder: 1, archived: false },
  { id: 'acc_wechat', name: '微信零钱包', color: '#0f0', balance: 1000, sortOrder: 2, archived: false },
  { id: 'acc_alipay', name: '支付宝', color: '#00f', balance: 1000, sortOrder: 3, archived: false },
]

const tags: Tag[] = [
  { id: 'tag_family', name: '家庭', color: '#f90', archived: false, sortOrder: 1, createdAt: '', updatedAt: '' },
  { id: 'tag_commute', name: '通勤', color: '#0ff', archived: false, sortOrder: 2, createdAt: '', updatedAt: '' },
  { id: 'tag_reimburse', name: '待报销', color: '#f0f', archived: false, sortOrder: 3, createdAt: '', updatedAt: '' },
]

const context = {
  accounts,
  categories,
  defaultAccountId: 'acc_bank',
  tags,
}

const generatedStressSegments = [
  { amount: 500, input: '尾号8888信用卡还款500', kind: 'repayment' },
  { amount: 4, input: '地铁2号线花了4元', kind: 'expense' },
  { amount: 88, input: '订单号20260525001退款88到账', kind: 'refund' },
  { amount: 100, input: '原价120优惠20实付100', kind: 'expense' },
  { amount: 30, input: 'iPhone 15手机壳30', kind: 'expense' },
  { amount: 300, input: '12期分期每期300', kind: 'expense' },
  { amount: 1000, input: '从微信零钱转到招行1000', kind: 'transfer' },
  { amount: 36, input: '午饭36待报销', kind: 'reimbursement' },
  { amount: 36, input: '咖啡2杯18一杯', kind: 'expense' },
  { amount: 50, input: '超市23+18+9', kind: 'expense' },
  { amount: 10, input: '昨天晚上8点微信早餐10', kind: 'expense' },
  { amount: 150, input: '支付宝原价200优惠50实付150', kind: 'expense' },
  { amount: 10000, input: '明天招商工资到账10000', kind: 'income' },
  { amount: 23.5, input: '上周五下午三点一刻打车23.5', kind: 'expense' },
  { amount: 22, input: '5/25 咖啡22', kind: 'expense' },
  { amount: 300, input: '发票123456报销300', kind: 'reimbursement' },
  { amount: 200, input: '手机号13800138000客户收款200', kind: 'income' },
  { amount: 230, input: 'G1234高铁票230', kind: 'expense' },
  { amount: 2, input: '3路公交2元', kind: 'expense' },
  { amount: 12, input: 'A4纸12', kind: 'expense' },
  { amount: 28, input: '小米14手机壳28', kind: 'expense' },
  { amount: 88, input: '8号桌晚饭88', kind: 'expense' },
  { amount: 80, input: '吃饭总共200我付80', kind: 'expense' },
  { amount: 60, input: 'AA火锅人均60', kind: 'expense' },
  { amount: 250, input: '满300减50实际付款250', kind: 'expense' },
  { amount: 100, input: '买东西100返现10', kind: 'expense' },
  { amount: 80, input: '红包抵扣20实付80', kind: 'expense' },
  { amount: 300, input: '从支付宝转入微信零钱300', kind: 'transfer' },
  { amount: 1000, input: '微信零钱提现1000到招行', kind: 'transfer' },
  { amount: 200, input: '充值到支付宝200', kind: 'transfer' },
  { amount: 300, input: '还花呗300', kind: 'repayment' },
  { amount: 5000, input: '还信用卡5000', kind: 'repayment' },
  { amount: 200, input: '朋友还我200', kind: 'repayment' },
  { amount: 800, input: '借款到账800', kind: 'borrowing' },
  { amount: 1000, input: '借给小王1000', kind: 'lending' },
  { amount: 800, input: '向小王借了800', kind: 'borrowing' },
  { amount: 300, input: '我先垫付300', kind: 'lending' },
  { amount: 200, input: '替公司买办公用品200待报销', kind: 'reimbursement' },
  { amount: 500, input: '押金500', kind: 'deposit' },
  { amount: 300, input: '退押金300', kind: 'refund' },
  { amount: 1000, input: '买基金1000', kind: 'investment' },
  { amount: 500, input: '基金赎回500', kind: 'investment' },
  { amount: 2000, input: '卖出股票2000', kind: 'investment' },
  { amount: 88, input: '派息88', kind: 'investment' },
  { amount: 1800, input: '房租一千八', kind: 'expense' },
  { amount: 12000, input: '工资到账一万二', kind: 'income' },
  { amount: 30, input: '晚饭三十来块', kind: 'expense' },
  { amount: 3.5, input: '奶茶三元五', kind: 'expense' },
  { amount: 0.5, input: '公交五毛', kind: 'expense' },
  { amount: 2000, input: '奖金二千', kind: 'income' },
  { amount: 22, input: '项目:牛肉面 金额:22 分类:餐饮 账户:微信', kind: 'expense' },
  { amount: 200, input: '项目:办公用品 金额:200 分类:日用 账户:支付宝 标签:待报销 备注:公司报销', kind: 'reimbursement' },
] as const

const generatedStressCases = Array.from({ length: 50 }, (_, index) => {
  const count = 30 + (index % 11)
  const selected = Array.from({ length: count }, (_item, segmentIndex) =>
    generatedStressSegments[(index * 7 + segmentIndex * 5) % generatedStressSegments.length]!,
  )
  return {
    amounts: selected.map((segment) => segment.amount),
    input: selected.map((segment) => segment.input).join('；'),
    kinds: selected.map((segment) => segment.kind),
    name: `生成压力组合 ${index + 1}`,
  }
})

const ultraLongStressCases = Array.from({ length: 10 }, (_, index) => {
  const count = 100 + index
  const selected = Array.from({ length: count }, (_item, segmentIndex) =>
    generatedStressSegments[(index * 13 + segmentIndex * 17) % generatedStressSegments.length]!,
  )
  return {
    amounts: selected.map((segment) => segment.amount),
    input: selected.map((segment) => segment.input).join('；'),
    kinds: selected.map((segment) => segment.kind),
    name: `百笔单句压力组合 ${index + 1}`,
  }
})

describe('quick entry parser', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 4, 28, 10, 30))
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('parses food expense with measure word and currency suffix', () => {
    const result = parseQuickEntry('一碗羊肉米线22元', context)

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.draft.type).toBe('expense')
    expect(result.value.draft.item).toBe('羊肉米线')
    expect(result.value.draft.amount).toBe(22)
    expect(result.value.draft.categoryId).toBe('cat_food')
    expect(result.value.draft.accountId).toBe('acc_bank')
  })

  it('treats money sent to family as expense and tags family', () => {
    const result = parseQuickEntry('给妈妈 500', context)

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.draft.type).toBe('expense')
    expect(result.value.draft.item).toBe('给妈妈')
    expect(result.value.draft.categoryId).toBe('cat_daily')
    expect(result.value.draft.tagIds).toContain('tag_family')
  })

  it('supports amount expressions and account aliases', () => {
    const result = parseQuickEntry('微信 超市 23+18+9', context)

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.draft.amount).toBe(50)
    expect(result.value.draft.accountId).toBe('acc_wechat')
  })

  it('respects operator precedence in amount expressions', () => {
    const result = parseQuickEntry('支付宝 午餐10+2*3', context)

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.draft.amount).toBe(16)
    expect(result.value.draft.accountId).toBe('acc_alipay')
  })

  it('parses relative date words and removes them from item text', () => {
    const result = parseQuickEntry('昨天买面条花了20元', context)

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.draft.date).toBe('2026-05-27')
    expect(result.value.draft.item).toBe('面条')
    expect(result.value.draft.amount).toBe(20)
    expect(result.value.draft.categoryId).toBe('cat_food')
  })

  it.each([
    ['昨天下午6点牛肉面20元', '2026-05-27', '18:00', '牛肉面', 20],
    ['昨天上午8:30包子3元', '2026-05-27', '08:30', '包子', 3],
    ['昨天中午12.40炒菜20', '2026-05-27', '12:40', '炒菜', 20],
    ['前天下午四点买了一杯奶茶12元', '2026-05-26', '16:00', '奶茶', 12],
  ])('parses date and detailed time from "%s"', (input, date, time, item, amount) => {
    const result = parseQuickEntry(input, context)

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.draft.date).toBe(date)
    expect(result.value.draft.time).toBe(time)
    expect(result.value.draft.item).toBe(item)
    expect(result.value.draft.amount).toBe(amount)
  })

  it.each(['5月25日买面条20元', '25号买面条20元'])('parses explicit date from "%s"', (input) => {
    const result = parseQuickEntry(input, context)

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.draft.date).toBe('2026-05-25')
    expect(result.value.draft.item).toBe('面条')
    expect(result.value.draft.amount).toBe(20)
  })

  it('detects income when the wording is explicit', () => {
    const result = parseQuickEntry('工资到账 4300', context)

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.draft.type).toBe('income')
    expect(result.value.draft.categoryId).toBe('cat_salary')
    expect(result.value.draft.amount).toBe(4300)
  })

  it('parses colloquial Chinese amounts locally', () => {
    const salary = parseQuickEntry('工资到账一万二 招商', context)
    const rent = parseQuickEntry('房租一千八百', context)
    const dinner = parseQuickEntry('晚饭三十来块', context)

    expect(salary.ok).toBe(true)
    expect(rent.ok).toBe(true)
    expect(dinner.ok).toBe(true)
    if (!salary.ok || !rent.ok || !dinner.ok) return
    expect(salary.value.draft.type).toBe('income')
    expect(salary.value.draft.amount).toBe(12000)
    expect(rent.value.draft.amount).toBe(1800)
    expect(dinner.value.draft.amount).toBe(30)
  })

  it('parses structured field input without AI', () => {
    const result = parseQuickEntry('项目:牛肉面 金额:22 分类:餐饮 账户:微信 日期:昨天 时间:晚上7点 标签:通勤 备注:加辣', context)

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.draft.item).toBe('牛肉面')
    expect(result.value.draft.amount).toBe(22)
    expect(result.value.draft.categoryId).toBe('cat_food')
    expect(result.value.draft.accountId).toBe('acc_wechat')
    expect(result.value.draft.date).toBe('2026-05-27')
    expect(result.value.draft.time).toBe('19:00')
    expect(result.value.draft.tagIds).toContain('tag_commute')
    expect(result.value.draft.note).toBe('加辣')
  })

  it('keeps discount and AA details as one expense and uses the paid amount', () => {
    const result = parseQuickEntry('和朋友AA火锅总共160我付80，支付宝', context)

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.draft.amount).toBe(80)
    expect(result.value.draft.accountId).toBe('acc_alipay')
    expect(result.value.draft.item).toBe('和朋友AA火锅')
  })

  it('uses actual paid amount over original price, discount and full-reduction numbers', () => {
    const discount = parseQuickEntry('原价120优惠20实付100', context)
    const fullReduction = parseQuickEntry('满100减20，付了80', context)

    expect(discount.ok).toBe(true)
    expect(fullReduction.ok).toBe(true)
    if (!discount.ok || !fullReduction.ok) return
    expect(discount.value.draft.amount).toBe(100)
    expect(fullReduction.value.draft.amount).toBe(80)
    expect(discount.value.amountCandidates[0]?.score).toBeGreaterThan(
      discount.value.amountCandidates[discount.value.amountCandidates.length - 1]?.score ?? 0,
    )
  })

  it('parses week dates, quarter-hour time and account suffixes', () => {
    const result = parseQuickEntry('上周五下午三点一刻打车23.5 微信', context)

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.draft.date).toBe('2026-05-22')
    expect(result.value.draft.time).toBe('15:15')
    expect(result.value.draft.categoryId).toBe('cat_transport')
    expect(result.value.draft.accountId).toBe('acc_wechat')
  })

  it('calculates simple quantity and unit-price inputs', () => {
    const result = parseQuickEntry('咖啡2杯18一杯', context)

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.draft.item).toBe('咖啡')
    expect(result.value.draft.amount).toBe(36)
    expect(result.value.draft.categoryId).toBe('cat_food')
  })

  it('protects non-amount numbers before choosing amount', () => {
    const route = parseQuickEntry('地铁2号线花了4元', context)
    const tail = parseQuickEntry('尾号8888信用卡还款500', context)
    const order = parseQuickEntry('订单号20260525001，退款88', context)
    const model = parseQuickEntry('iPhone 15手机壳30', context)
    const paper = parseQuickEntry('A4纸12', context)

    expect(route.ok).toBe(true)
    expect(tail.ok).toBe(true)
    expect(order.ok).toBe(true)
    expect(model.ok).toBe(true)
    expect(paper.ok).toBe(true)
    if (!route.ok || !tail.ok || !order.ok || !model.ok || !paper.ok) return
    expect(route.value.draft.amount).toBe(4)
    expect(route.value.draft.date).toBe('2026-05-28')
    expect(route.value.ignoredNumbers.some((item) => item.text === '2')).toBe(true)
    expect(tail.value.draft.amount).toBe(500)
    expect(tail.value.transactionKind).toBe('repayment')
    expect(tail.value.needsReview).toBe(false)
    expect(order.value.draft.amount).toBe(88)
    expect(order.value.transactionKind).toBe('refund')
    expect(order.value.needsReview).toBe(false)
    expect(model.value.draft.amount).toBe(30)
    expect(paper.value.draft.amount).toBe(12)
  })

  it('keeps strong separated complex entries intact', () => {
    const result = parseQuickEntries('5月25日晚上8:30，尾号8888信用卡还款500；地铁2号线花了4元；订单号20260525001退款88到账；原价120优惠20实付100；iPhone 15手机壳30；12期分期每期300；从微信零钱转到招行1000；午饭36待报销', context)

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value).toHaveLength(8)
    expect(result.value.map((entry) => entry.draft.amount)).toEqual([500, 4, 88, 100, 30, 300, 1000, 36])
    expect(result.value.every((entry) => entry.draft.date === '2026-05-25')).toBe(true)
    expect(result.value.find((entry) => entry.rawText.includes('地铁'))?.draft.date).toBe('2026-05-25')
    expect(result.value.find((entry) => entry.rawText.includes('iPhone'))?.draft.item).toContain('手机壳')
    expect(result.value.find((entry) => entry.rawText.includes('转到招行'))?.transactionKind).toBe('transfer')
  })

  it.each([
    {
      amounts: [10, 20, 30],
      input: '昨天微信早餐10，支付宝午餐20，今天晚饭30',
      kinds: ['expense', 'expense', 'expense'],
      name: '日期和账户作用域滚动',
    },
    {
      amounts: [100, 80, 50],
      input: '原价120优惠20实付100；满100减20付了80；AA吃饭人均50',
      kinds: ['expense', 'expense', 'expense'],
      name: '优惠实付和 AA 人均',
    },
    {
      amounts: [30, 36, 12, 30],
      input: '2斤苹果15一斤；咖啡2杯18一杯；A4纸12；iPhone 15手机壳30',
      kinds: ['expense', 'expense', 'expense', 'expense'],
      name: '数量单价和型号保护',
    },
    {
      amounts: [88, 120, 36, 1000, 500],
      input: '订单号20260525001退款88；报销到账120；午饭36待报销；买基金1000；基金赎回500',
      kinds: ['refund', 'reimbursement', 'reimbursement', 'investment', 'investment'],
      name: '退款报销投资混合',
    },
    {
      amounts: [500, 1000, 300, 5000],
      input: '从微信转到招行500；微信零钱提现1000到招行；还花呗300；还信用卡5000',
      kinds: ['transfer', 'transfer', 'repayment', 'repayment'],
      name: '转账提现还款混合',
    },
    {
      amounts: [1000, 800, 200, 500, 300],
      input: '借给小王1000；向小王借了800；朋友还我200；押金500；退押金300',
      kinds: ['lending', 'borrowing', 'repayment', 'deposit', 'refund'],
      name: '借贷和押金混合',
    },
    {
      amounts: [4, 230, 2, 88],
      input: '地铁2号线4元；G1234高铁票230；3路公交2元；8号桌晚饭88',
      kinds: ['expense', 'expense', 'expense', 'expense'],
      name: '线路车次桌号保护',
    },
    {
      amounts: [10000, 2000, 35.6, 500],
      input: '工资到账10000；奖金2000；利息35.6；兼职收入500',
      kinds: ['income', 'income', 'income', 'income'],
      name: '收入类关键词混合',
    },
    {
      amounts: [36, 200],
      input: '项目:午饭 金额:36 分类:餐饮 账户:微信 标签:通勤 备注:加辣；项目:办公用品 金额:200 分类:日用 账户:支付宝 标签:待报销 备注:公司报销',
      kinds: ['expense', 'reimbursement'],
      name: '字段式输入和报销备注',
    },
    {
      amounts: [200, 300, 22],
      input: '手机号13800138000客户收款200；发票123456报销300；5/25 咖啡22',
      kinds: ['income', 'reimbursement', 'expense'],
      name: '手机号发票和斜杠日期保护',
    },
  ])('passes complex pressure case: $name', ({ amounts, input, kinds }) => {
    const result = parseQuickEntries(input, context)

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.map((entry) => entry.draft.amount)).toEqual(amounts)
    expect(result.value.map((entry) => entry.transactionKind)).toEqual(kinds)
  })

  it.each(generatedStressCases)('passes generated 50x pressure case: $name', ({ amounts, input, kinds }) => {
    const result = parseQuickEntries(input, context)

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.map((entry) => entry.draft.amount)).toEqual(amounts)
    expect(result.value.map((entry) => entry.transactionKind)).toEqual(kinds)
  })

  it.each(ultraLongStressCases)('passes ultra long one-sentence pressure case: $name', ({ amounts, input, kinds }) => {
    const result = parseQuickEntries(input, context)

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value).toHaveLength(amounts.length)
    expect(result.value.map((entry) => entry.draft.amount)).toEqual(amounts)
    expect(result.value.map((entry) => entry.transactionKind)).toEqual(kinds)
  })

  it.each([
    {
      amounts: [500, 4, 88, 100, 30, 300, 1000, 36, 36, 50],
      input: '5月25日晚上8:30，尾号8888信用卡还款500；地铁2号线花了4元；订单号20260525001退款88到账；原价120优惠20实付100；iPhone 15手机壳30；12期分期每期300；从微信零钱转到招行1000；午饭36待报销；咖啡2杯18一杯；超市23+18+9',
      kinds: ['repayment', 'expense', 'refund', 'expense', 'expense', 'expense', 'transfer', 'reimbursement', 'expense', 'expense'],
      name: '全语义混合长句',
    },
    {
      amounts: [10, 20, 30, 150, 10000, 23.5, 22],
      input: '昨天晚上8点微信早餐10午餐20晚餐30；今天支付宝原价200优惠50实付150；明天招商工资到账10000；上周五下午三点一刻打车23.5；5/25 咖啡22',
      kinds: ['expense', 'expense', 'expense', 'expense', 'income', 'expense', 'expense'],
      name: '跨日期时间账户作用域',
    },
    {
      amounts: [88, 300, 200, 230, 2, 12, 28, 88],
      input: '订单号A20260525001退款88；发票123456报销300；手机号13800138000客户收款200；G1234高铁票230；3路公交2元；A4纸12；小米14手机壳28；8号桌晚饭88',
      kinds: ['refund', 'reimbursement', 'income', 'expense', 'expense', 'expense', 'expense', 'expense'],
      name: '保护数字密集输入',
    },
    {
      amounts: [80, 60, 96, 250, 100, 80],
      input: '吃饭总共200我付80；AA火锅人均60；原价120打8折实付96；满300减50实际付款250；买东西100返现10；红包抵扣20实付80',
      kinds: ['expense', 'expense', 'expense', 'expense', 'expense', 'expense'],
      name: '折扣满减 AA 返现',
    },
    {
      amounts: [500, 300, 1000, 200, 300, 5000, 200, 800],
      input: '从微信转到招行500；从支付宝转入微信零钱300；微信零钱提现1000到招行；充值到支付宝200；还花呗300；还信用卡5000；朋友还我200；借款到账800',
      kinds: ['transfer', 'transfer', 'transfer', 'transfer', 'repayment', 'repayment', 'repayment', 'borrowing'],
      name: '转账提现还款到账',
    },
    {
      amounts: [1000, 800, 300, 200, 500, 300, 1000, 500, 2000, 88],
      input: '借给小王1000；向小王借了800；我先垫付300；替公司买办公用品200待报销；押金500；退押金300；买基金1000；基金赎回500；卖出股票2000；派息88',
      kinds: ['lending', 'borrowing', 'lending', 'reimbursement', 'deposit', 'refund', 'investment', 'investment', 'investment', 'investment'],
      name: '借贷押金投资混合',
    },
    {
      amounts: [1800, 12000, 30, 3.5, 0.5, 2000, 35000],
      input: '房租一千八；工资到账一万二；晚饭三十来块；奶茶三元五；公交五毛；奖金二千；基金赎回三万五',
      kinds: ['expense', 'income', 'expense', 'expense', 'expense', 'income', 'investment'],
      name: '中文金额和模糊金额',
    },
    {
      amounts: [50, 10, 20, 23, 18, 9, 22],
      input: '超市23+18+9；早餐10+午餐20；买菜23 牛奶18 鸡蛋9 合计50；项目:牛肉面 金额:22 分类:餐饮 账户:微信',
      kinds: ['expense', 'expense', 'expense', 'expense', 'expense', 'expense', 'expense'],
      name: '公式多笔和字段式金额',
    },
    {
      amounts: [36, 200, 500],
      input: '项目:午饭 金额:36 分类:餐饮 账户:微信 日期:昨天 时间:晚上7点 标签:通勤 备注:加辣；项目:办公用品 金额:200 分类:日用 账户:支付宝 标签:待报销 备注:公司报销；类型:收入 项目:兼职 金额:500 分类:工资 账户:招行',
      kinds: ['expense', 'reimbursement', 'income'],
      name: '复杂字段式多笔',
    },
    {
      amounts: [45, 18, 2500, 35, 23, 2000],
      input: '微信外卖45；支付宝奶茶18；招行房租2500；余额宝理财收益35；微信零钱包买菜23；招商银行储蓄卡还信用卡2000',
      kinds: ['expense', 'expense', 'expense', 'income', 'expense', 'repayment'],
      name: '账户别名和还款混合',
    },
  ])('passes mega complex pressure case: $name', ({ amounts, input, kinds }) => {
    const result = parseQuickEntries(input, context)

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.map((entry) => entry.draft.amount)).toEqual(amounts)
    expect(result.value.map((entry) => entry.transactionKind)).toEqual(kinds)
  })

  it.each([
    ['从微信转到银行卡500', 'transfer'],
    ['微信零钱提现1000到招行', 'transfer'],
    ['还花呗300', 'repayment'],
    ['朋友还我200', 'repayment'],
    ['借给小王1000', 'lending'],
    ['向小王借了1000', 'borrowing'],
    ['退款到账88', 'refund'],
    ['午饭36 待报销', 'reimbursement'],
    ['报销到账36', 'reimbursement'],
    ['买基金1000', 'investment'],
    ['基金赎回500', 'investment'],
    ['押金500', 'deposit'],
    ['退押金500', 'refund'],
  ] as const)('recognizes "%s" as auto-savable %s semantics', (input, kind) => {
    const result = parseQuickEntry(input, context)

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.transactionKind).toBe(kind)
    expect(result.value.needsReview).toBe(false)
  })

  it('does not let parseQuickEntry silently drop extra entries', () => {
    const result = parseQuickEntry('早餐10 午餐20 晚餐30', context)

    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.message).toContain('多笔账单')
  })

  it('distinguishes formulas from item-separated multiple entries', () => {
    const formula = parseQuickEntries('超市23+18+9', context)
    const entries = parseQuickEntries('早餐10+午餐20', context)
    const total = parseQuickEntries('超市鸡蛋23牛奶18合计41', context)

    expect(formula.ok).toBe(true)
    expect(entries.ok).toBe(true)
    expect(total.ok).toBe(true)
    if (!formula.ok || !entries.ok || !total.ok) return
    expect(formula.value).toHaveLength(1)
    expect(formula.value[0]?.draft.amount).toBe(50)
    expect(entries.value).toHaveLength(2)
    expect(entries.value.map((entry) => entry.draft.amount)).toEqual([10, 20])
    expect(total.value).toHaveLength(2)
    expect(total.value.map((entry) => entry.draft.amount)).toEqual([23, 18])
  })

  it('splits multiple entries in one sentence', () => {
    const result = parseQuickEntries('一碗羊肉米线22元，给妈妈500，微信超市23+18+9', context)

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value).toHaveLength(3)
    expect(result.value.map((entry) => entry.draft.item)).toEqual(['羊肉米线', '给妈妈', '超市'])
    expect(result.value.map((entry) => entry.draft.amount)).toEqual([22, 500, 50])
    expect(result.value[2]?.draft.accountId).toBe('acc_wechat')
  })

  it('shares explicit date account and tags across complex multi-entry input', () => {
    const result = parseQuickEntries('昨天晚上8点用微信超市牛奶12.5、面包8、鸡蛋18 #家庭', context)

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value).toHaveLength(3)
    expect(result.value.map((entry) => entry.draft.amount)).toEqual([12.5, 8, 18])
    expect(result.value.every((entry) => entry.draft.date === '2026-05-27')).toBe(true)
    expect(result.value.every((entry) => entry.draft.time === '20:00')).toBe(true)
    expect(result.value.every((entry) => entry.draft.accountId === 'acc_wechat')).toBe(true)
    expect(result.value.every((entry) => entry.draft.tagIds.includes('tag_family'))).toBe(true)
  })

  it('accepts fenced AI JSON responses', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({
      ok: true,
      json: async () => ({
        choices: [
          {
            message: {
              content: '```json\n{"entries":[{"type":"expense","item":"烤肉","amount":300,"categoryName":"餐饮","accountName":"","tagNames":[],"note":""}]}\n```',
            },
          },
        ],
      }),
    })))

    const result = await parseQuickEntryWithAi('吃烤肉三百出头', context, { apiKey: 'sk-test' })

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value).toHaveLength(1)
    expect(result.value[0]?.draft.item).toBe('烤肉')
    expect(result.value[0]?.draft.accountId).toBe('acc_bank')
  })
})
