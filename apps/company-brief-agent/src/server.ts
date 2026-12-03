import { fileURLToPath } from 'node:url'
import { A2A_PROTOCOL_VERSION, AGENT_CARD_PATH, type AgentCard, Role, TaskState } from '@a2a-js/sdk'
import { TaskNotCancelableError, UnsupportedOperationError } from '@a2a-js/sdk/errors'
import { AgentEvent, type AgentExecutor, DefaultRequestHandler, InMemoryTaskStore } from '@a2a-js/sdk/server'
import { agentCardHandler, jsonRpcHandler, UserBuilder } from '@a2a-js/sdk/server/express'
import { dataPart, textPart } from '@workspace/shared/a2a'
import { createOpenAIObjectGenerator } from '@workspace/shared/ai'
import express from 'express'
import { buildCompanyBrief } from './company-brief.js'
import { type CompanyProfile, getCompanyProfilesBySymbols } from './company-data.js'
import { extractCompanySymbols } from './company-symbols.js'

const generateObject = createOpenAIObjectGenerator({
  apiKey: process.env.OPENAI_API_KEY,
  model: process.env.OPENAI_MODEL || 'gpt-6-luna',
})
if (!generateObject) {
  throw new Error('Set OPENAI_API_KEY before starting the agent.')
}

const host = '127.0.0.1'
const port = Number(process.env.A2A_PORT || 4100)
if (!Number.isInteger(port) || port < 1 || port > 65_535) {
  throw new Error('A2A_PORT must be between 1 and 65535.')
}
const localOrigin = `http://${host}:${port}`
const deploymentHost =
  (process.env.VERCEL_ENV === 'production' && process.env.VERCEL_PROJECT_PRODUCTION_URL) || process.env.VERCEL_URL
const origin = deploymentHost ? `https://${deploymentHost}` : localOrigin
const taskStore = new InMemoryTaskStore()
type BriefSection = 'financials' | 'news'
type StepState = 'running' | 'completed' | 'waiting' | 'empty' | 'unavailable'

const card: AgentCard = {
  name: 'S&P 500 Company Brief',
  description: 'Get briefs with annual financials and recent news for one or more companies by name or ticker.',
  version: '0.1.0',
  supportedInterfaces: [
    { url: `${origin}/a2a`, protocolBinding: 'JSONRPC', protocolVersion: A2A_PROTOCOL_VERSION, tenant: '' },
  ],
  provider: undefined,
  capabilities: { streaming: true, extensions: [] },
  securitySchemes: {},
  securityRequirements: [],
  defaultInputModes: ['text/plain'],
  defaultOutputModes: ['text/plain', 'application/json'],
  skills: [
    {
      id: 'company-info',
      name: 'Company brief',
      description: 'Ask in English or Chinese for briefs on one or more companies by name or ticker.',
      tags: ['company', 'financials', 'news'],
      examples: ['Give me separate briefs on Apple and Microsoft.', 'Show me a brief on Apple.', 'XOM'],
      inputModes: [],
      outputModes: [],
      securityRequirements: [],
    },
  ],
  signatures: [],
}

const executor: AgentExecutor = {
  async execute({ taskId, contextId, userMessage, task }, eventBus) {
    const input = userMessage.parts.find(part => part.content?.$case === 'text')?.content
    const text = input?.$case === 'text' ? input.value.trim() : ''
    const scope = { taskId, contextId, metadata: undefined }
    const progress: Partial<Record<'company' | BriefSection, StepState>> = {}
    eventBus.publish(
      AgentEvent.task({
        ...task,
        id: taskId,
        contextId,
        history: task?.history ?? [],
        artifacts: task?.artifacts ?? [],
        metadata: task?.metadata,
        status: { state: TaskState.TASK_STATE_SUBMITTED, timestamp: new Date().toISOString(), message: undefined },
      }),
    )

    function publishStatus(state: TaskState, message: string) {
      eventBus.publish(
        AgentEvent.statusUpdate({
          ...scope,
          status: {
            state,
            timestamp: new Date().toISOString(),
            message: {
              ...scope,
              messageId: crypto.randomUUID(),
              role: Role.ROLE_AGENT,
              parts: [textPart(message), dataPart({ progress: { ...progress } })],
              extensions: [],
              referenceTaskIds: [],
            },
          },
        }),
      )
    }

    if (!text) {
      progress.company = 'waiting'
      publishStatus(TaskState.TASK_STATE_INPUT_REQUIRED, 'Send a company name or ticker.')
      return
    }

    progress.company = 'running'
    publishStatus(TaskState.TASK_STATE_WORKING, 'Identifying companies.')
    let companies: CompanyProfile[]
    let names: string[]
    try {
      const identified = await extractCompanySymbols(text, generateObject)
      names = identified.names
      companies = await getCompanyProfilesBySymbols(identified.symbols)
    } catch (error) {
      console.error(`Company identification failed for task ${taskId}:`, error instanceof Error ? error.name : error)
      progress.company = 'unavailable'
      publishStatus(
        TaskState.TASK_STATE_INPUT_REQUIRED,
        'Company identification is temporarily unavailable. Please send your message again to retry.',
      )
      return
    }
    if (companies.length === 0) {
      progress.company = 'empty'
      const ticker = names.length === 1 && /^[A-Z][A-Z0-9.-]{0,9}$/i.test(names[0]) ? names[0] : undefined
      const message = ticker ? `No company matched “${ticker}”.` : 'No matching company found.'
      publishStatus(
        TaskState.TASK_STATE_INPUT_REQUIRED,
        `${message} Please reply with the company name or a corrected ticker.`,
      )
      return
    }

    progress.company = 'completed'
    progress.financials = 'running'
    progress.news = 'running'
    const multipleCompanies = companies.length > 1
    const companyList = companies.map(company => company.symbol).join(', ')
    publishStatus(TaskState.TASK_STATE_WORKING, `Fetching annual financials and recent news for ${companyList}.`)

    const sectionResults: Record<BriefSection, StepState[]> = { financials: [], news: [] }
    const briefs = await Promise.all(
      companies.map(company =>
        buildCompanyBrief(company, (section, status) => {
          const results = sectionResults[section]
          results.push(status === 'available' ? 'completed' : status)
          if (results.length === companies.length) {
            progress[section] = results.includes('completed')
              ? 'completed'
              : results.includes('unavailable')
                ? 'unavailable'
                : 'empty'
          }
          publishStatus(TaskState.TASK_STATE_WORKING, `Preparing the company brief for ${company.symbol}.`)
        }),
      ),
    )
    for (const brief of briefs) {
      const { symbol } = brief.data
      eventBus.publish(
        AgentEvent.artifactUpdate({
          ...scope,
          append: false,
          lastChunk: true,
          artifact: {
            artifactId: multipleCompanies ? `company-info-${symbol}` : 'company-info',
            name: multipleCompanies ? `Company brief for ${symbol}` : 'Company brief',
            description: 'Company profile, annual financials and latest available news from the S&P 500 database.',
            parts: [dataPart(brief.data), textPart(brief.text)],
            metadata: undefined,
            extensions: [],
          },
        }),
      )
    }
    publishStatus(
      TaskState.TASK_STATE_COMPLETED,
      `Company ${multipleCompanies ? 'briefs' : 'brief'} ready for ${companyList}.`,
    )
  },
  async cancelTask(taskId) {
    throw new TaskNotCancelableError(`Cancellation is not supported for task ${taskId}.`)
  },
}

class CompanyRequestHandler extends DefaultRequestHandler {
  private readonly resuming = new Set<string>()

  override async sendMessage(...args: Parameters<DefaultRequestHandler['sendMessage']>) {
    const [{ message }, context] = args
    const taskId = message?.taskId
    if (!taskId) {
      return super.sendMessage(...args)
    }

    const busy = () => new UnsupportedOperationError(`Task ${taskId} is already processing a message.`)
    if (this.resuming.has(taskId)) {
      throw busy()
    }
    this.resuming.add(taskId)
    try {
      const task = await taskStore.load(taskId, context)
      const state = task?.status?.state
      if (state === TaskState.TASK_STATE_SUBMITTED || state === TaskState.TASK_STATE_WORKING) {
        throw busy()
      }
      return await super.sendMessage(...args)
    } finally {
      this.resuming.delete(taskId)
    }
  }
}

const requestHandler = new CompanyRequestHandler(card, taskStore, executor)
const app = express()

app.use(`/${AGENT_CARD_PATH}`, agentCardHandler({ agentCardProvider: requestHandler }))
app.use('/a2a', jsonRpcHandler({ requestHandler, userBuilder: UserBuilder.noAuthentication }))
app.use(express.static(fileURLToPath(new URL('../public/', import.meta.url))))

if (!process.env.VERCEL) {
  app.listen(port, host, error => {
    if (error) {
      throw error
    }
    const agentCardUrl = `${localOrigin}/${AGENT_CARD_PATH}`
    console.log(`Agent Card: ${agentCardUrl}`)
    process.send?.(agentCardUrl)
  })
}

export default app
