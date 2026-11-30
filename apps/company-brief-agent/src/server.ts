import { A2A_PROTOCOL_VERSION, AGENT_CARD_PATH, type AgentCard, Role, TaskState } from '@a2a-js/sdk'
import { TaskNotCancelableError, UnsupportedOperationError } from '@a2a-js/sdk/errors'
import { AgentEvent, type AgentExecutor, DefaultRequestHandler, InMemoryTaskStore } from '@a2a-js/sdk/server'
import { agentCardHandler, jsonRpcHandler, UserBuilder } from '@a2a-js/sdk/server/express'
import { dataPart, textPart } from '@workspace/shared/a2a'
import { createOpenAIObjectGenerator } from '@workspace/shared/ai'
import express from 'express'
import { buildCompanyBrief } from './company-brief.js'
import { type CompanyProfile, getCompanyBySymbol } from './company-data.js'
import { createCompanySymbolExtractor } from './company-symbols.js'

const generateObject = createOpenAIObjectGenerator({
  apiKey: process.env.OPENAI_API_KEY,
  model: process.env.OPENAI_MODEL || 'gpt-6-luna',
})
if (!generateObject) {
  throw new Error('Set OPENAI_API_KEY before starting the agent.')
}
const extractCompanySymbols = createCompanySymbolExtractor(generateObject)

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
const choicesByTask = new Map<string, CompanyChoice>()
type CompanyChoice = { prompt: string; symbols: string[] }
type StepState = 'running' | 'completed' | 'waiting' | 'empty' | 'unavailable'

const card: AgentCard = {
  name: 'S&P 500 Company Brief',
  description: 'Find a company by name or ticker and get a brief with annual financials and the latest available news.',
  version: '0.1.0',
  supportedInterfaces: [
    { url: `${origin}/a2a`, protocolBinding: 'JSONRPC', protocolVersion: A2A_PROTOCOL_VERSION, tenant: '' },
  ],
  provider: undefined,
  capabilities: { streaming: false, extensions: [] },
  securitySchemes: {},
  securityRequirements: [],
  defaultInputModes: ['text/plain'],
  defaultOutputModes: ['text/plain', 'application/json'],
  skills: [
    {
      id: 'company-info',
      name: 'Company brief',
      description:
        'Ask for a company brief or send a company name or ticker. Choose a ticker if multiple companies match.',
      tags: ['company', 'financials', 'news'],
      examples: ['苹果公司和微软的简报', '帮我看一下苹果公司的简报', 'XOM'],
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
    const progress: Partial<Record<'company' | 'financials' | 'news', StepState>> = {}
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

    function publishStatus(state: TaskState, message: string, data?: Record<string, unknown>) {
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
              parts: [textPart(message), dataPart({ ...data, progress: { ...progress } })],
              extensions: [],
              referenceTaskIds: [],
            },
          },
        }),
      )
    }

    function askForChoice(choice: CompanyChoice, prefix = '') {
      progress.company = 'waiting'
      const message = `${prefix}${choice.prompt}\nReply with a ticker from this list.`
      publishStatus(TaskState.TASK_STATE_INPUT_REQUIRED, message, { options: choice.symbols })
    }

    const pending = choicesByTask.get(taskId)
    const symbol = text.toUpperCase()
    if (pending && !pending.symbols.includes(symbol)) {
      askForChoice(pending, 'Please choose one of the listed companies.\n\n')
      return
    }
    if (!text) {
      progress.company = 'waiting'
      publishStatus(TaskState.TASK_STATE_INPUT_REQUIRED, 'Send a company name or ticker.')
      return
    }

    progress.company = 'running'
    publishStatus(TaskState.TASK_STATE_WORKING, 'Identifying the company.')
    let symbols: string[]
    try {
      symbols = pending ? [symbol] : await extractCompanySymbols(text)
    } catch (error) {
      console.error(`Company symbol extraction failed for task ${taskId}:`, error instanceof Error ? error.name : error)
      progress.company = 'unavailable'
      publishStatus(
        TaskState.TASK_STATE_INPUT_REQUIRED,
        'Company symbol extraction is temporarily unavailable. Please try again.',
      )
      return
    }

    let matches: CompanyProfile[]
    try {
      const profiles = await Promise.all(symbols.map(getCompanyBySymbol))
      matches = profiles.filter(profile => profile !== null)
    } catch (error) {
      console.error(`Company lookup failed for task ${taskId}:`, error)
      progress.company = 'unavailable'
      publishStatus(
        TaskState.TASK_STATE_INPUT_REQUIRED,
        `Company lookup is temporarily unavailable. Send ${pending ? 'your chosen ticker' : 'the company name or ticker'} again to retry.`,
      )
      return
    }
    if (symbols.length > 1 && matches.length > 0) {
      const options = matches.map(company => company.symbol)
      const choice = { prompt: `Matched companies: ${options.join(', ')}.`, symbols: options }
      choicesByTask.set(taskId, choice)
      askForChoice(choice)
      return
    }

    choicesByTask.delete(taskId)
    const [company] = matches
    if (!company) {
      progress.company = 'empty'
      publishStatus(
        TaskState.TASK_STATE_INPUT_REQUIRED,
        `No companies matched "${text}". Send another company name or ticker.`,
      )
      return
    }

    progress.company = 'completed'
    progress.financials = 'running'
    progress.news = 'running'
    publishStatus(TaskState.TASK_STATE_WORKING, `Fetching annual financials and recent news for ${company.symbol}.`)
    const brief = await buildCompanyBrief(company, (section, status) => {
      progress[section] = status === 'available' ? 'completed' : status
      publishStatus(TaskState.TASK_STATE_WORKING, `Preparing the company brief for ${company.symbol}.`)
    })
    eventBus.publish(
      AgentEvent.artifactUpdate({
        ...scope,
        append: false,
        lastChunk: true,
        artifact: {
          artifactId: 'company-info',
          name: 'Company brief',
          description: 'Company profile, annual financials and latest available news from the S&P 500 database.',
          parts: [dataPart(brief.data), textPart(brief.text)],
          metadata: undefined,
          extensions: [],
        },
      }),
    )
    publishStatus(TaskState.TASK_STATE_COMPLETED, `Company brief ready for ${company.symbol}.`)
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
