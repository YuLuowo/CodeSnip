# CodeSnip

**A modern code snippet & AI developer resource sharing platform with semantic search, Cross-Encoder reranking, an AI Resource Assistant, and Discord Bot integration.**

Live Demo: [https://code-snip.imagineyuluo.com](https://code-snip.imagineyuluo.com)

---

## Why CodeSnip?

In modern AI-assisted software development, developers face three recurring challenges:
1. **Scattered snippets & AI configs**: Reusable code snippets and AI workflow files (`AGENTS.md`, `CLAUDE.md`, `SKILLS.md`, prompt templates) live across chat logs, notes, and local folders.
2. **Keyword search limitations**: Exact keyword matching misses semantically related code and fails to distinguish between similar-looking AI configuration files.
3. **High sharing friction**: Pasting code directly into chat apps breaks formatting, while creating full GitHub repos is overkill for small reusable snippets.

---

## Core Features

- **Snippet Management**: Create, edit, organize, favorite, and comment on code snippets with Monaco Editor, multi-language syntax highlighting, tags, and public/private visibility.
- **Semantic Search & Reranking**: Two-stage retrieval combining MongoDB Atlas `$vectorSearch` (`sentence-transformers/all-MiniLM-L6-v2` with an in-memory 200-entry / 10-minute embedding cache) and a fine-tuned Cross-Encoder reranking service (`CodeSnip-ML`, `cross-encoder/ms-marco-MiniLM-L6-v2`).
- **AI Resources Hub (`/ai-resources`)**: Dedicated browsing and filtering for `AI Context`, `Prompt Template`, and other AI developer Markdown files.
- **AI Resource Assistant (`/assistant`)**: Natural-language RAG assistant powered by Gemini API with streaming SSE stage updates (`embedding` → `searching` → `generating`), returning curated snippets, tailored recommendation reasons, and follow-up search suggestions. Supports **rate-limited guest preview** on public AI docs (and full access including private docs when signed in).
- **Discord Bot (`apps/bot`)**: Built with `discord.js` v14. Supports `/my-snippets`, `/snippet <id>`, `/search <keyword>`, and `/profile [username]` directly inside Discord servers.
- **Bilingual & Theme Support**: Full `zh-TW` / `en` localization (`next-intl`) and light/dark mode (`next-themes`).

---

## Monorepo Architecture

Managed with **Turborepo** and **pnpm** workspaces:

```text
.
├── apps/
│   ├── web/        # Next.js 15 (Turbopack) + React 19 + TypeScript + Tailwind CSS v4 + API Routes
│   └── bot/        # Discord Bot (@codesnip/bot) using discord.js v14
├── packages/
│   └── db/         # Shared MongoDB connection (connectDB) and Mongoose models
│                   # (User, UserProfile, Snippet, SnippetQuery, Comment, Follow)
├── turbo.json      # Turborepo task pipeline
└── pnpm-workspace.yaml
```

### Automated ML Training Pipeline (`CodeSnip-ML`)

1. **Synthetic Query Generation**: Weekly Vercel Cron (`/api/internal/snippet-query-worker`) invokes Gemini API to generate realistic search queries for newly created snippets (`SnippetQuery`).
2. **Dataset & Hard Negative Mining**: `CodeSnip-ML` queries MongoDB Atlas Vector Search (Top 20) to mine hard negatives and builds `train.jsonl`.
3. **CI Training & Evaluation**: GitHub Actions (`train-benchmark.yml`) performs a snippet-level 80/20 split, fine-tunes `cross-encoder/ms-marco-MiniLM-L6-v2`, evaluates `MRR@10`, `NDCG@10`, and `MAP@10` against baseline Vector Search and the pretrained Cross-Encoder, and uploads model/evaluation artifacts.
4. **Online Inference**: FastAPI rerank service deployed on Railway via Docker.

---

## Getting Started

### Prerequisites
- Node.js `>= 20`
- `pnpm` (`12.x`)
- MongoDB Atlas cluster with a vector search index (`snippet_embedding_index`)

### Installation

```bash
pnpm install
```

### Environment Variables

Copy the example environment files and populate your own values (never commit `.env` files):

```bash
cp apps/web/.env.example apps/web/.env
cp apps/bot/.env.example apps/bot/.env
```

### Development & Build

```bash
pnpm dev     # Start apps in development mode
pnpm build   # Build all workspace packages and apps
pnpm lint    # Run lint across workspaces
pnpm start   # Start production servers
```

---

## Engineering Workflow & AI-Assisted Development

- **Version Control**: Conventional Commits (`feat`, `fix`, `refactor`, `perf`, `docs`, `chore`), feature branches, and Pull Requests linked to GitHub Issues.
- **CI/CD**: Automated deployments on Vercel (`apps/web`), Dockerized FastAPI deployment on Railway (`CodeSnip-ML`), and GitHub Actions for reproducible ML benchmarking.
- **Human-in-the-Loop AI Verification**: AI tools are used to accelerate boilerplate, refactoring, deployment planning, and synthetic query generation. All generated outputs undergo manual review, type-checking (`tsc --noEmit`), production builds (`next build`), and quantitative benchmark verification (e.g., catching and fixing evaluation query deduplication bias before trusting ranking metrics).

---

## License

This project is licensed under the [MIT License](./LICENSE).
