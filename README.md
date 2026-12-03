# company-brief-agent

A standalone A2A 1.0 agent that reads S&P 500 data from Supabase to build short company briefs. It serves JSON-RPC over HTTP and supports streaming updates over SSE. Each brief includes a company profile, annual revenue and net income, and up to three recent headlines. The A2A artifact contains both readable text and structured data.

The repository uses pnpm workspaces and Turborepo. The Express agent lives in `apps/company-brief-agent`. Its tsdown build bundles the utility directly from `packages/shared/src/utils.ts`.

## Run locally

Use Node.js 24.11 or later in the Node 24 release line and the pnpm 12 version pinned in `package.json`.

```sh
pnpm install
```

Create a `.env` or `.env.local` in `apps/company-brief-agent` and set `SUPABASE_URL` and `SUPABASE_ANON_KEY` for the S&P 500 database. The key must have read access to `company_info`, `company_financials`, and `company_news_sentiment`. Then run `pnpm dev` from the repository root.

Set `OPENAI_API_KEY` in the app's `.env` before starting the agent. The model extracts stock symbols from each request. The agent looks up those symbols in the S&P 500 database and returns one brief per matching company in the same task, in the order requested. The default model is `gpt-6-luna`. Set `OPENAI_MODEL` to use another compatible model. Exported environment variables take precedence over `.env.local` and `.env`.

If local OpenAI requests need an HTTPS proxy, start the agent with Node's proxy support enabled. Use your proxy's address for `HTTPS_PROXY`.

```sh
NODE_USE_ENV_PROXY=1 HTTPS_PROXY=http://127.0.0.1:7890 pnpm dev
```

The same variables work with `pnpm start`. `HTTPS_PROXY` applies to eligible HTTPS requests from the process. Set `NO_PROXY` to a comma-separated list of hosts that should connect directly.

Open the agent’s root URL (`/`) to browse sample company briefs or copy the Agent Card address. The agent listens on `127.0.0.1:4100` by default. Set `A2A_PORT` to use a different local port, such as when running alongside the original agent.

```sh
curl http://127.0.0.1:4100/.well-known/agent-card.json
```

### Use A2A Inspector

If [A2A Inspector](https://github.com/a2aproject/a2a-inspector/releases/tag/v1.0.0-alpha.2) is on your `PATH`, `pnpm dev` starts it once on port 5174 with `--no-open`. Open the full URL printed in the terminal and leave **Stream** unchecked. Code changes restart only the agent. Use the new URL printed after restarting the whole development command.

Try these examples in Inspector. You can also ask in Chinese, including when requesting several companies in one message.

| Input                                             | Result                                                                   |
| ------------------------------------------------- | ------------------------------------------------------------------------ |
| `XOM`                                             | Generates an Exxon Mobil brief.                                          |
| `Apple`                                           | Resolves the company name to `AAPL` and looks it up in the database.     |
| `Show me a brief on Apple.`                       | Extracts the company name from the request and generates an Apple brief. |
| `Give me separate briefs on Apple and Microsoft.` | Returns separate briefs for Apple and Microsoft in the same task.        |
| `Aple`, then `AAPL`                               | Asks for a new company name or ticker, then completes the original task. |

### Build and start

```sh
pnpm type-check
pnpm build
pnpm start
```

`pnpm demo:server` builds and starts the server in one command.

## Code quality

Run `pnpm lint` for ESLint and Biome checks, `pnpm format` to apply formatting, and `pnpm format:check` to check formatting. Biome formats JS, TS, and JSON. Prettier formats Markdown and YAML.

`pnpm install` sets up Husky. The pre-commit hook runs lint-staged on staged files. The commit-msg hook checks Conventional Commits, such as `fix(agent): handle missing company`.

## Vercel Preview

Import this repository into Vercel and set **Root Directory** to `apps/company-brief-agent`. Use Node.js 24.x and enable **Include source files outside of the Root Directory** so Vercel can access the workspace lockfile and shared package.

The app's `vercel.json` selects Express, installs the pinned pnpm workspace with its lockfile, and builds the Agent through Turbo. Vercel uses the built Express entry point in `dist/server.js`. Set `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `OPENAI_API_KEY` in Vercel. Set `OPENAI_MODEL` to override the default model.

Enable Vercel system environment variables for Agent Card discovery. In production, the card uses `VERCEL_PROJECT_PRODUCTION_URL` when available. Preview deployments use `VERCEL_URL`, which also serves as the fallback deployment hostname. Locally, the card uses the loopback address and `A2A_PORT`.

The deployed Agent Card is served at `/.well-known/agent-card.json`, and JSON-RPC is served at `/a2a`. A separate host, such as the S&P 500 Playground, can point its `SP500_A2A_URL` at the deployment origin.

Tasks are stored in memory. Polling or continuing a task across server restarts or different instances requires shared task storage.
