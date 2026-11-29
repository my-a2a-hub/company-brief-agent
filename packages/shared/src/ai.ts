import { createOpenAI } from '@ai-sdk/openai'
import { type FlexibleSchema, generateText, Output } from 'ai'

type OpenAIConfig = {
  apiKey?: string
  model: string
}

type GenerateObjectOptions<T> = {
  schema: FlexibleSchema<T>
  prompt: string
  system?: string
  maxOutputTokens?: number
  maxRetries?: number
  timeout?: number
}

export function createOpenAIObjectGenerator({ apiKey, model }: OpenAIConfig) {
  const key = apiKey?.trim()
  if (!key) {
    return undefined
  }

  const languageModel = createOpenAI({ apiKey: key }).responses(model)

  return async function generateObject<T>({ schema, ...options }: GenerateObjectOptions<T>): Promise<T> {
    const { output } = await generateText({
      ...options,
      model: languageModel,
      output: Output.object({ schema }),
      providerOptions: { openai: { store: false } },
    })
    return output
  }
}
