# LLM Cost Chat

A chatbot that shows the exact cost of every message. Pick a model from OpenAI, Anthropic, Google Gemini or xAI Grok, chat, and each reply shows its input, cached, output and reasoning tokens with what each cost, plus a running total for the conversation.

Costs come from the token counts the provider actually billed (the `usage` object at the end of each stream), not from estimates.

**The main idea it shows:** every request re-sends the whole conversation, so input cost grows with each turn even when the questions stay short. The per-turn chart makes that visible.

![Chat with per-reply cost breakdown and per-turn cost chart](docs/screenshots/app-dark.png)

| Light mode | Cost states in Storybook |
| --- | --- |
| ![Light mode](docs/screenshots/app-light.png) | ![CostLine long-context story in Storybook](docs/screenshots/storybook.png) |

## Quick start

```bash
npm install
npm run dev
```

Story tests (in the terminal and in Storybook's test panel) need Playwright's browser once:

```bash
npx playwright install chromium
```

Open http://localhost:3000, click **API keys**, paste a key for any provider, and chat. No database is needed: prices come from the bundled snapshot and conversations stay in your browser. A demo conversation with sample costs loads on first visit.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Next.js dev server |
| `npm run storybook` | Storybook on port 6006 |
| `npm test` | Unit tests: cost engine, usage adapters, pricing import |
| `npm run test:stories` | Every story as a browser test with accessibility checks, in light and dark mode |
| `npm run test:all` | Type check, lint, unit tests, story tests and production build |
| `npm run typecheck` / `npm run lint` | TypeScript and ESLint |
| `npm run pricing:snapshot` | Refresh `src/lib/pricing/snapshot.json` from LiteLLM |
| `npm run db:push` | Create the tables in your database (needs `DATABASE_URL`) |
| `npm run db:sync` | Seed providers and models, then sync prices from LiteLLM |

## Adding the database (optional)

1. Create a free project on [Neon](https://neon.com) and copy the pooled connection string.
2. `cp .env.example .env` and set `DATABASE_URL`.
3. `npm run db:push`, then `npm run db:sync`.

From then on, every reply is saved with its usage and a cost snapshot, and billing uses the current row of the `pricing` table. Add `DATABASE_URL` as a GitHub secret so `.github/workflows/sync-pricing.yml` refreshes prices daily.

## How costs are calculated

`src/lib/cost/engine.ts` is a pure function. Prices are stored per 1M tokens as decimal strings and all math uses `decimal.js`, so tiny amounts never drift.

```
cost = uncached × input + cached × cache_read + cache_write × cache_write_price
     + output × output + reasoning × (reasoning price, or output)
```

When the prompt is above a model's long-context threshold (for example 272k tokens), the tier rates apply to the whole request.

## How usage is normalized

Each provider reports usage differently. `src/lib/providers/normalize.ts` turns every report into one shape where no field includes another:

| Provider | Quirk handled |
| --- | --- |
| OpenAI | `prompt_tokens` includes cached tokens; `completion_tokens` includes reasoning |
| xAI | OpenAI format, but reasoning may sit outside `completion_tokens`; `total_tokens` decides |
| Anthropic | `input_tokens` excludes cache reads and writes; thinking is inside `output_tokens` (split out via `output_tokens_details.thinking_tokens`) |
| Gemini | `promptTokenCount` includes cached content; `thoughtsTokenCount` is separate from output |

### Capturing fixtures

The provider fixtures in `src/lib/fixtures/provider-usage.ts` were written from the SDK type definitions. Once you have keys, replace them with real final-chunk usage objects from each provider and re-run `npm test`, then compare a few conversations against each provider's usage dashboard.

## Project layout

```
src/app/api/chat/route.ts     streaming endpoint (NDJSON events: text, done, error)
src/lib/providers/            one adapter per provider + usage normalization
src/lib/cost/                 cost engine, types, formatting
src/lib/pricing/              LiteLLM import, bundled snapshot, current-price lookup
src/lib/catalog/models.ts     the models in the picker (edit here)
src/lib/fixtures/             sample usage and conversations for stories and tests
src/components/cost/          CostLine, CostBreakdown, CostPanel, TurnChart, ContextMeter
src/components/chat/          ChatApp, ModelPicker, KeySettings, MessageBubble
src/db/                       Drizzle schema and client
scripts/                      pricing snapshot and database sync
```

## Security

API keys are kept in the browser's localStorage and sent in a header with each request. The server uses the key for that one call and never logs or stores it. Provider errors are mapped to short messages so key fragments are never echoed back.

## Deploying (free)

Import the repo into Vercel (Hobby plan) and, if you use a database, add `DATABASE_URL`. Build Storybook with `npm run build-storybook` and host the `storybook-static` folder on GitHub Pages or Chromatic.
