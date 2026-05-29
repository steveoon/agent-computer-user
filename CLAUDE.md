# CLAUDE.md

@AGENTS.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

**Environment:** Node.js 20.9+, pnpm 8+ recommended

## Development Commands

### Essential Commands

- `pnpm dev` - Start development server on port 3000 with Turbopack
- `pnpm build` - Build production bundle
- `pnpm lint` - Run ESLint checks
- `pnpm start` - Start production server
- `pnpm test` - Run unit tests with Vitest (watch mode)
- `pnpm test:run` - Run unit tests once
- `pnpm test:coverage` - Generate test coverage report
- `pnpm format` - Format code with Prettier
- `pnpm format:check` - Check formatting without changes
- `npx tsc --noEmit` - Run TypeScript type checking
- `pnpm test -- path/to/test.spec.ts` - Run a specific test file

### Database Commands (Drizzle ORM)

- `pnpm db:generate` - Generate migration files from schema changes
- `pnpm db:migrate` - Run pending migrations
- `pnpm db:push` - Push schema changes directly (dev only)
- `pnpm db:studio` - Open Drizzle Studio for database inspection
- `pnpm db:init` - Initialize brand data seed

### Docker Commands

- `./scripts/deploy.sh` - Build and push to GitHub Container Registry
- `docker compose -f docker-compose.local.yml up -d` - Local macOS (ARM64)
- `docker compose -f docker-compose.prod.yml up -d` - VPS production

### Multi-Agent Commands

Manage multiple Agent instances with isolated browser sessions. See [MULTI_AGENT_GUIDE.md](docs/guides/MULTI_AGENT_GUIDE.md) for details.

- `pnpm agent:add zhipin --count 3` - Add Agents with isolated browser profiles
- `pnpm agent:list` - List all Agents with status
- `pnpm agent:start` / `pnpm agent:stop` - Start/stop Agents
- `pnpm agent:restart` - Restart running Agents
- `pnpm agent:status` - Check agent and web stack health
- `pnpm agent:logs <name>` - View agent logs (append `chrome` for browser logs)
- `pnpm agent:update` - Auto-update: pull + build + restart running Agents
- `pnpm agent:remove <name>` - Remove an Agent
- `./scripts/multi-agent.sh help` - See all commands

### Monitoring Commands

- `pnpm monitor:start` - Start unread message monitor
- `pnpm monitor:start:auto` - Start monitor with auto-submit enabled

## Architecture Overview

### Core Application Structure

Next.js 16 AI recruitment assistant platform with AI SDK v6:

**Multi-Provider AI Integration:**
- Primary: Anthropic Claude Sonnet for computer use
- Smart Reply: Delegated to `@roll-agent/smart-reply-agent` npm package (supports OpenAI, Anthropic, Qwen, Google, DeepSeek, MoonshotAI)
- Supports OpenAI, Google AI, OpenRouter (v2, native AI SDK v6 support) via AI SDK
- Provider management: `lib/model-registry/`
- Custom OpenRouter provider: `lib/model-registry/providers/openrouter-custom.ts` (Kimi K2 stream fix only)

**Configuration Management:**
- Unified Config Service (`lib/services/config.service.ts`) using LocalForage
- Three-tier structure: Brand data, System prompts, Reply prompts
- Admin interface: `/admin/settings`
- Zustand stores for state management

**Smart Reply System:**
- Core logic delegated to `@roll-agent/smart-reply-agent/pipeline` npm package
- Local adapter in `lib/agents/smart-reply-agent.ts` adds `classification` compat field and model config normalization (openrouter downgrade, host defaults)
- Pipeline: Turn planning (planTurn) → Needs-driven context → Policy-driven reply → FactGate/ReplyGate validation
- Entry point: `generateSmartReply()` in `lib/agents/smart-reply-agent.ts`
- `lib/loaders/zhipin-data.loader.ts` only handles data loading and brand resolution (context building moved to npm package)

### Core Design Patterns

**Singleton Pattern:** Core services (`configService`, `mcpClientManager`) use singleton for resource efficiency.

**Zod Schema-First Architecture:**
```typescript
const schema = z.object({...})
type SchemaType = z.infer<typeof schema>
```
- Runtime validation at external boundaries
- All data structures derive from Zod schemas

**Zod v4 Migration (Important):**
```typescript
// ❌ Deprecated: message, invalid_type_error, required_error
z.string().min(5, { message: "Too short" })

// ✅ Use error parameter instead
z.string().min(5, { error: "Too short" })
z.string({ error: issue => issue.input === undefined ? "Required" : "Invalid" })
```
- Use `z.partialRecord()` instead of `z.record()` when not requiring exhaustive keys

**Dynamic CSS Selector Pattern:**
- `lib/tools/yupao/dynamic-selector-utils.ts` for CSS modules with changing hashes
- Multi-strategy fallback: CSS pattern → DOM structure → content-based

### File Organization

- **Components**: `components/` with domain subdirectories
- **API Routes**: `app/api/*/route.ts` (Next.js 16 App Router)
- **Server Actions**: `actions/` for Next.js Server Actions
- **Tools**: `lib/tools/` with tool-specific subdirectories
- **Stores**: `lib/stores/` (Zustand)
- **Services**: `lib/services/` (singletons)
- **Errors**: `lib/errors/` (structured error handling - AppError, error codes, factories)
- **Types**: `types/` for shared TypeScript definitions
- **Database**: `db/` for connection helpers, `drizzle/` for schema and migrations
- **Scripts**: `scripts/` for automation (multi-agent, deploy, release)
- **Hooks**: `hooks/` for custom React hooks

## Available AI Tools

### Communication Tools
- **wechat** - Send messages to WeChat groups (requires WECHAT_BOT_ACCESS_TOKEN)
- **feishu** - Send messages to Feishu groups (requires FEISHU_BOT_WEBHOOK)

### Automation Tools
- **bash** - Propose local commands through the HITL confirmation flow
- **screenshot** - Screenshot tool via Playwright MCP
- **analyze_screenshot** - AI-powered screenshot analysis

### Business-Specific Tools
- **job_posting_generator** - Generate formatted job vacancy messages for WeChat
- **duliday** tools - HR system integration (`duliday_job_list`, `duliday_job_details`, `duliday_interview_booking`)
- **yupao** tools - Yupao recruitment platform (`get_unread_messages`, `exchange_wechat`)
- **zhipin** tools - BOSS直聘 recruitment automation
- **reply_policy** tools - LLM-guided strategy configuration (`reply_policy_read`, `reply_policy_ask` HITL, `reply_policy_save`)

## Testing

### Strategy
- Vitest with 80% coverage thresholds
- React Testing Library for components
- Test files in `__tests__` directories or colocated `*.test.ts(x)` files
- AI SDK test utilities: `lib/__tests__/test-utils/ai-mocks.ts`
- Visual debugging: `pnpm test:ui` for Vitest UI interface

### Endpoints
- `/test-llm-reply` - Web interface for LLM smart reply testing
- `/api/health` - Health check endpoint

### TypeScript Config
- `tsconfig.json` - Main config for all files
- `tsconfig.test.json` - Test-specific with test type definitions

## Chinese Language Support

- Primary language for recruitment scenarios
- UTF-8 encoding throughout
- Local automation: Playwright/MCP browser flows plus HITL command execution
- Reference `docs/CHINESE_INPUT_GUIDE.md` for input issues

## Authentication & Security

- Supabase integration (optional) - app works standalone
- Middleware: `lib/utils/supabase/middleware.ts`
- Tool registry: `lib/tools/tool-registry.ts` for conditional availability
- Production has additional safety restrictions

## Environment Variables

```bash
# AI Providers (at least one required)
ANTHROPIC_API_KEY=your_key
DASHSCOPE_API_KEY=your_key  # Qwen models

# Optional
DEEPSEEK_API_KEY, OPENROUTER_API_KEY, GEMINI_API_KEY
NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY
FEISHU_BOT_WEBHOOK, WECHAT_BOT_WEBHOOK, WECHAT_BOT_ACCESS_TOKEN
DULIDAY_TOKEN, EXA_API_KEY
```

## Advanced Features

### Local Automation
- `lib/tools/tool-registry.ts` maps prompt types to enabled tools.
- `lib/tools/bash-tool.ts` defines the local HITL command tool contract.
- Playwright/MCP-backed tools handle browser and platform automation.

### MCP Integration
- Singleton manager for client lifecycle (`lib/mcp/client-manager.ts`)
- **Playwright MCP** for browser automation
- Shared utilities: `lib/tools/shared/playwright-utils.ts` (tab management, script execution)
- Multiple servers: Playwright, Google Maps, Exa
- Test connection: `pnpm test:mcp-connection`
- Run before shipping MCP protocol changes

### Screenshot Tool Pattern
- `screenshot.tool.ts` uses Playwright MCP backend
- Uses `displayData` field for UI display without sending to LLM context
- `toModelOutput` returns text-only (URL reference) to avoid context bloat
- UI component reads `displayData` for image rendering

### AI SDK v6 Message Handling
- Uses `message.parts` array (not `message.content` array)
- Tool invocations in `part.toolInvocation` (not `part.toolCall`)
- See `docs/guides/ai-sdk/AI_SDK_MESSAGE_MIGRATION.md`
- Full v6 migration guide: `docs/guides/ai-sdk/AI_SDK_V6_MIGRATION.md`
- v6 features reference: `docs/guides/ai-sdk/AI_SDK_V6_FEATURES.md`

### Tool Component Architecture
- Registry pattern in `components/tool-messages/`
- Each tool has component with theme configuration
- Registry maps tool names to render components
- Lazy loading via `components/tool-messages/lazy-registry.ts` for code splitting

### HITL (Human-in-the-Loop) Tool Pattern
Tools without `execute` function automatically pause the AI stream (`state: "input-available"`):
```typescript
// Tool definition (no execute = HITL mode)
export const myHitlTool = () => tool({
  inputSchema: z.object({ question: z.string() }),
  outputSchema: z.object({ answer: z.string() }),
  // no execute → stream pauses, waits for frontend
});

// Frontend component handles user interaction
if (state === "input-available") {
  await addToolOutput({ toolCallId, tool: "my_tool", output: { answer } });
  sendMessage(); // resumes the stream
}
```
- Reference implementation: `lib/tools/reply-policy/reply-policy-ask-tool.ts` + `components/tool-messages/reply-policy-ask-tool.tsx`
- `addToolOutput` output type is `unknown` (not just `string`) to support structured patches
- **HITL body loss pitfall**: `sendMessage()` from HITL flow must carry full request body. Use `useRef` + function body on `DefaultChatTransport`:
  ```typescript
  const chatBodyRef = useRef<Record<string, unknown>>({});
  useEffect(() => { chatBodyRef.current = { ...allFields }; }, [deps]);
  const [transport] = useState(() => new DefaultChatTransport({
    body: () => chatBodyRef.current, // function form reads latest ref
  }));
  ```

### Reply Policy Draft Context (Server-Side)
- `lib/tools/reply-policy/reply-policy-draft-context.ts` rebuilds draft state from message history on each request
- `setValueAtPath()` for safe nested property writes with array index support
- Revision tracking for optimistic UI updates
- `toModelOutput` on read tool returns full JSON only on first call, cached summary thereafter

## Development Guidelines

### Code Quality Standards

- **Zero `any` types** - Use `unknown` with type narrowing
- **Strict TypeScript** - Enable strict null checks
- **Explicit prop types** - All components need interface definitions
- **Error handling** - All async operations must handle errors
- **Explicit return types** for all functions
- **Prefer `readonly`** for immutability
- **Check `types/` folder first** - Avoid duplicate type definitions

### TypeScript Patterns (Eliminate if-else)

**Handler/Strategy Pattern:**
```typescript
// ❌ if (type === "a") { doA(); } else if (type === "b") { doB(); }
// ✅
const HANDLERS: Record<TypeKey, Handler> = {
  a: { execute: doA }, b: { execute: doB },
};
HANDLERS[type].execute();
```

**Type Predicates:**
```typescript
// ❌ arr.filter(x => isValid(x)) as ValidType[]
// ✅ arr.filter((x): x is ValidType => isValid(x))
```

**Record Mapping:**
```typescript
// ❌ switch (key) { case "a": return "A"; }
// ✅ const MAP: Record<Key, string> = { a: "A" }; return MAP[key];
```

### API Development

- Validate all inputs with Zod schemas
- Return consistent `{ success: boolean; data?: T; error?: string }` responses
- Use proper HTTP status codes

### Database Operations

- Use transactions for multi-step operations
- Add type checks in WHERE clauses
- Prefer soft deletes with `isActive` flag
- Record audit logs: INSERT stores `newData`, UPDATE/DELETE stores both `oldData` and `newData`

## Error Handling & Debugging

### Structured Error System (Required for Open API)

All `app/api/v1/*` endpoints MUST use `lib/errors/` to preserve error chains:

```typescript
import { wrapError, extractErrorContext, logError, ErrorCode } from "@/lib/errors";

catch (error) {
  const appError = wrapError(error, ErrorCode.LLM_GENERATION_FAILED);
  logError("Context", appError);
  return { error: appError.userMessage, errorContext: extractErrorContext(appError) };
}
```

**Key APIs:** `wrapError()` auto-detects AI SDK/network errors, `extractErrorContext()` returns `{ errorCode, category, originalError }`

**Categories:** `LLM`, `CONFIG`, `AUTH`, `NETWORK`, `VALIDATION`, `BUSINESS`, `SYSTEM`

**Common Codes:** `LLM_UNAUTHORIZED`, `LLM_MODEL_NOT_FOUND`, `CONFIG_MISSING_FIELD`, `NETWORK_TIMEOUT`

❌ `return { error: "硬编码错误信息" }` → ✅ `return { error: appError.userMessage }`

### Common Issues

**Configuration:** Check DevTools > Application > IndexedDB, or clear to re-initialize

**Tool Component Not Rendering:**
- Verify `message.parts` exists
- Check `components/tool-messages/index.ts` registry

**CSS Module Selectors:**
- Use dynamic selectors from `lib/tools/yupao/dynamic-selector-utils.ts`
- Update constants in `lib/tools/yupao/constants.ts` if needed

**Type Errors:** Run `npx tsc --noEmit`, use `unknown` instead of `any`

**Electron Pack 后样式不一致:** Tailwind v4 的 PostCSS 优化导致 dev/production 样式差异。解决方案：在 `postcss.config.mjs` 中设置 `optimize: false`。详见 [ELECTRON_TAILWIND_FIX.md](docs/guides/ELECTRON_TAILWIND_FIX.md)

## Key Data Flows

1. **Config**: 企微智能bot平台通过 `/api/v1/chat` context 传入 → Components (本地开发: `ConfigInitializer` → `configService.getConfig()`)
2. **Smart Reply**: Message → `@roll-agent/smart-reply-agent/pipeline` (turn planning → context → reply → gate validation) → adapter adds classification compat
3. **Local Automation**: Action → Tool Registry → Local Tool/MCP → Result
4. **Brand Management**: Database → Server Actions → Zustand → Admin UI
5. **LLM-Guided Config**: User chat → `reply_policy_read` → `reply_policy_ask` (HITL loop) → `reply_policy_save` → client-side IndexedDB write

## Important Notes

- Check configuration state before accessing brand/prompt data
- Follow two-phase AI pattern for intelligent features
- Test Playwright/MCP behavior when modifying browser automation
- Run `npx tsc --noEmit` before committing
- When tests fail, analyze business logic first (don't just modify tests to pass)
- **`configService` is client-only** (LocalForage/IndexedDB) — never call from server-side tool `execute`. Use tool message components' `useEffect` for client-side persistence
- **ESLint `no-assign-module-variable`**: Next.js reserves `module` as a variable name. Use alternatives like `configModule`
- **Cross-page config sync**: After IndexedDB updates (e.g., "一键使用"), other pages (admin/settings) require manual refresh. BroadcastChannel not yet implemented

### Known Peer Dependency Warnings

- `qwen-ai-provider@0.1.0` requires `zod@^3` but project uses zod v4 — awaiting upstream update
- `@tremor/react@3.x` requires `react@^18` but project uses React 19 — awaiting upstream update
- These warnings do not affect runtime behavior

### Commit Convention

Use conventional commits: `feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`

### Claude Code Skills

项目配置了 Vercel AI SDK v6 Skill (`.claude/skills/vercel-ai-sdk-v6.skill/`)，处理以下场景时**应主动使用**：

- `generateText` / `streamText` API 使用和配置
- Tool calling、structured output、streaming endpoints
- Next.js Route Handlers (App Router) 中的 AI 端点
- AI SDK v6 错误处理和类型问题
- v6 的 ProviderV3 接口和 provider 集成

**使用方式**: 当遇到上述场景时，使用 Skill tool 调用 `vercel-ai-sdk-v6.skill`
