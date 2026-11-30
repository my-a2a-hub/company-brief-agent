import { asLine } from '@workspace/shared/utils'
import { queryTimeoutMs, supabase } from './supabase.js'

const companyFields =
  'symbol, shortName, longName, displayName, quoteType, address, city, zip, country, phone, website, irWebsite, sector, sectorKey, industry, industryKey, longBusinessSummary, fullTimeEmployees'
const revenueItem = 'Total Revenue'
const incomeItem = 'Net Income'
const newsLimit = 3

export type CompanyProfile = Record<string, unknown> & { symbol: string }
export type Financials = { period: string; revenue: number | null; netIncome: number | null }
export type NewsItem = { title: string; pubDate: string | null; provider: string | null; url: string | null }

export async function getCompanyBySymbol(symbol: string): Promise<CompanyProfile | null> {
  const { data, error } = await supabase
    .from('company_info')
    .select(companyFields)
    .eq('symbol', symbol)
    .abortSignal(AbortSignal.timeout(queryTimeoutMs))
    .maybeSingle()

  if (error) {
    throw error
  }
  return data
}

export async function getCompanyProfilesBySymbols(symbols: readonly string[]): Promise<CompanyProfile[]> {
  if (symbols.length === 0) {
    return []
  }
  if (symbols.length === 1) {
    const company = await getCompanyBySymbol(symbols[0])
    return company ? [company] : []
  }

  const { data, error } = await supabase
    .from('company_info')
    .select(companyFields)
    .in('symbol', symbols)
    .abortSignal(AbortSignal.timeout(queryTimeoutMs))

  if (error) {
    throw error
  }

  const profilesBySymbol = new Map<string, CompanyProfile>(data.map(company => [company.symbol, company]))
  return symbols.flatMap(symbol => {
    const profile = profilesBySymbol.get(symbol)
    return profile ? [profile] : []
  })
}

export async function getExistingCompanySymbols(symbols: Iterable<string>): Promise<string[]> {
  const candidates = [...new Set(symbols)]
  if (candidates.length === 0) {
    return []
  }

  const { data, error } = await supabase
    .from('company_info')
    .select('symbol')
    .in('symbol', candidates)
    .abortSignal(AbortSignal.timeout(queryTimeoutMs))

  if (error) {
    throw error
  }

  const existingSymbols = new Set(data.map(company => company.symbol))
  return candidates.filter(symbol => existingSymbols.has(symbol))
}

export async function getCompanyFinancialsBySymbol(symbol: string): Promise<Financials | null> {
  const { data, error } = await supabase
    .from('company_financials')
    .select('item, period, value')
    .eq('symbol', symbol)
    .in('item', [revenueItem, incomeItem])
    .order('period', { ascending: false })
    .limit(500)
    .abortSignal(AbortSignal.timeout(queryTimeoutMs))

  if (error) {
    throw error
  }

  let period: string | undefined
  const values = new Map<string, number>()
  for (const row of data) {
    const value = typeof row.value === 'string' && row.value.trim() ? Number(row.value) : row.value
    if (typeof row.period !== 'string' || !row.period || typeof value !== 'number' || !Number.isFinite(value)) {
      continue
    }
    period ??= row.period
    if (row.period !== period) {
      break
    }
    values.set(row.item, value)
  }

  return period ? { period, revenue: values.get(revenueItem) ?? null, netIncome: values.get(incomeItem) ?? null } : null
}

export async function getCompanyNewsBySymbol(symbol: string): Promise<NewsItem[] | null> {
  const { data, error } = await supabase
    .from('company_news_sentiment')
    .select('title, pubDate, provider, url')
    .eq('symbol', symbol)
    .order('pubDate', { ascending: false })
    .limit(newsLimit)
    .abortSignal(AbortSignal.timeout(queryTimeoutMs))

  if (error) {
    throw error
  }
  if (!data.length) {
    return null
  }

  return data.flatMap(item => {
    const title = asLine(item.title)
    if (!title) {
      return []
    }
    return [{ title, pubDate: asLine(item.pubDate), provider: asLine(item.provider), url: asLine(item.url) }]
  })
}
