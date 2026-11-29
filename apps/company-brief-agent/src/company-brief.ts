import { asLine } from '@workspace/shared/utils'
import {
  type CompanyProfile,
  type Financials,
  getCompanyFinancialsBySymbol,
  getCompanyNewsBySymbol,
  type NewsItem,
} from './company-data.js'

const amountFormatter = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 2 })

type Section<T> = { status: 'available'; data: T } | { status: 'empty' | 'unavailable' }
type OnSectionReady = (section: 'financials' | 'news', status: Section<unknown>['status']) => void

async function loadSection<T>(
  name: 'financials' | 'news',
  symbol: string,
  read: (symbol: string) => Promise<T | null>,
): Promise<Section<T>> {
  try {
    const data = await read(symbol)
    return data === null ? { status: 'empty' } : { status: 'available', data }
  } catch (error) {
    console.error(`Could not load ${name} for ${symbol}:`, error)
    return { status: 'unavailable' }
  }
}

function financialLines(section: Section<Financials>) {
  if (section.status === 'unavailable') {
    return ['Annual financials', 'Financial data is temporarily unavailable.']
  }
  if (section.status !== 'available') {
    return ['Annual financials', 'No financial data returned.']
  }

  const { period, revenue, netIncome } = section.data
  const amount = (value: number | null) => (value === null ? 'Unavailable' : amountFormatter.format(value))
  return [
    `Annual financials (period ended ${period})`,
    `Revenue: ${amount(revenue)} · Net income: ${amount(netIncome)} (reported currency)`,
  ]
}

function newsLines(section: Section<NewsItem[]>) {
  if (section.status === 'unavailable') {
    return ['News is temporarily unavailable.']
  }
  if (section.status !== 'available' || !section.data.length) {
    return ['No news returned.']
  }

  return section.data.map(({ title, pubDate, provider }) => {
    const date = pubDate?.match(/^\d{4}-\d{2}-\d{2}/)?.[0]
    return `- ${[date, provider, title].filter(Boolean).join(' · ')}`
  })
}

export async function buildCompanyBrief(company: CompanyProfile, onSectionReady: OnSectionReady) {
  const { symbol } = company
  const [financials, latestNews] = await Promise.all([
    loadSection('financials', symbol, getCompanyFinancialsBySymbol).then(section => {
      onSectionReady('financials', section.status)
      return section
    }),
    loadSection('news', symbol, getCompanyNewsBySymbol).then(section => {
      onSectionReady('news', section.status === 'available' && !section.data.length ? 'empty' : section.status)
      return section
    }),
  ])

  const name = asLine(company.longName) ?? asLine(company.displayName) ?? asLine(company.shortName)
  const title = name ? `${name} (${symbol})` : symbol
  const text = [
    `${title} — Company brief`,
    `Sector: ${asLine(company.sector) ?? 'Unavailable'} · Industry: ${asLine(company.industry) ?? 'Unavailable'}`,
    '',
    ...financialLines(financials),
    '',
    'Latest available news',
    ...newsLines(latestNews),
  ].join('\n')

  return { text, data: { ...company, financials, latestNews } }
}
