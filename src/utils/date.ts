import dayjs from 'dayjs'

export function today(): string {
  return dayjs().format('YYYY-MM-DD')
}

export function currentMonth(): string {
  return dayjs(today()).format('YYYY-MM')
}

export function currentTime(): string {
  return dayjs().format('HH:mm')
}

export function monthRange(month: string): { startDate: string; endDate: string } {
  const date = dayjs(`${month}-01`)
  return {
    startDate: date.startOf('month').format('YYYY-MM-DD'),
    endDate: date.endOf('month').format('YYYY-MM-DD'),
  }
}

export function yearRange(year: number): { startDate: string; endDate: string } {
  return {
    startDate: `${year}-01-01`,
    endDate: `${year}-12-31`,
  }
}

export function formatDateLabel(value: string): string {
  return dayjs(value).format('M月D日')
}

export function previousMonthRange(): { startDate: string; endDate: string } {
  const date = dayjs(today()).subtract(1, 'month')
  return monthRange(date.format('YYYY-MM'))
}

export function recentDaysRange(days: number): { startDate: string; endDate: string } {
  return {
    startDate: dayjs(today()).subtract(days - 1, 'day').format('YYYY-MM-DD'),
    endDate: today(),
  }
}
