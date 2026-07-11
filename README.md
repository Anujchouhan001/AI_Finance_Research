# InvestIQ AI — Intelligent Investment Research Agent

> An AI-powered investment research agent that takes a company name, performs comprehensive multi-step research, and delivers a clear **INVEST** or **PASS** verdict with detailed reasoning.

---

## Overview

InvestIQ AI is a full-stack application that automates investment research using AI. Enter any company name, and the agent will:

1. **Research the company** — business model, products, leadership
2. **Analyze financials** — revenue, profitability, valuation, balance sheet
3. **Assess market position** — competition, moat, market share
4. **Evaluate risks** — regulatory, operational, financial red flags
5. **Forecast growth** — catalysts, analyst consensus, future outlook
6. **Deliver a verdict** — INVEST or PASS with confidence score, thesis, and reasoning

All research happens in real-time with live progress streaming via Server-Sent Events (SSE).

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React 18 + Vite |
| **Backend** | Node.js + Express |
| **AI/LLM** | LangChain.js + Google Gemini 2.0 Flash |
| **Streaming** | Server-Sent Events (SSE) |
| **Styling** | Custom CSS (dark theme, glassmorphism) |
| **Icons** | Lucide React |

---

## How to Run

### Prerequisites
- Node.js 18+ installed
- Google AI API key ([get one free here](https://aistudio.google.com/apikey))

### Setup

1. **Clone/Extract the project**

2. **Set up the backend**
```bash
cd server
npm install

# Create .env file with your API key
cp .env.example .env
# Edit .env and add your GOOGLE_API_KEY
```

3. **Set up the frontend**
```bash
cd client
npm install
```

4. **Start the application**

Terminal 1 — Backend:
```bash
cd server
npm run dev
```

Terminal 2 — Frontend:
```bash
cd client
npm run dev
```

5. **Open** http://localhost:3000 in your browser

### Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `GOOGLE_API_KEY` | Google AI / Gemini API key | Yes |
| `PORT` | Backend server port (default: 5000) | No |

---

## How It Works — Architecture

### Agent Pipeline (6 Steps)

```
User Input (Company Name)
        │
        ▼
┌─────────────────────────────┐
│  Step 1: Company Overview   │ ← Web Search + LLM Analysis
│  (Business model, products) │
├─────────────────────────────┤
│  Step 2: Financial Analysis │ ← Web Search + LLM Analysis
│  (Revenue, P/E, margins)    │
├─────────────────────────────┤
│  Step 3: Market Position    │ ← Web Search + LLM Analysis
│  (Competitors, moat, TAM)   │
├─────────────────────────────┤
│  Step 4: Risk Assessment    │ ← Web Search + LLM Analysis
│  (Risks, red flags, ESG)    │
├─────────────────────────────┤
│  Step 5: Growth Outlook     │ ← Web Search + LLM Analysis
│  (Catalysts, forecasts)     │
├─────────────────────────────┤
│  Step 6: Verdict Synthesis  │ ← All data → LLM → Final verdict
│  (INVEST/PASS + reasoning)  │
└─────────────────────────────┘
        │
        ▼
   Dashboard with full analysis
```

### Key Technical Details

- **LangChain.js Integration**: Uses `ChatGoogleGenerativeAI` from `@langchain/google-genai` for structured LLM interactions with system/human message patterns
- **Structured Output**: Each LLM call returns structured JSON with specific schemas, parsed with fallback handling for code blocks and partial JSON
- **Real-time Streaming**: Backend pushes progress via SSE; frontend renders each step as it completes
- **10 search queries + 6 LLM calls** per analysis for comprehensive coverage

---

## Key Decisions & Trade-offs

### What I Chose

| Decision | Reasoning |
|----------|-----------|
| **Google Gemini 2.0 Flash** | Free tier, fast, good at structured JSON output, supports long contexts |
| **LLM-as-search** | Instead of a separate search API, I use Gemini's training knowledge as the "search" layer. Simpler setup, no extra API keys needed |
| **SSE over WebSockets** | Simpler for unidirectional streaming; no need for bidirectional communication |
| **Sequential pipeline** | Steps run sequentially (not parallel) to avoid rate limits and ensure each step's context is clear |
| **Vanilla CSS** | Full control over the design system; no framework overhead |
| **Component per card** | Each analysis section is its own React component for maintainability |

### What I Left Out (and would add with more time)

- **Real web search API** (Tavily/SerpAPI) for truly real-time data instead of LLM training knowledge
- **Database persistence** for saving and comparing research across companies
- **PDF/Report export** functionality
- **Historical data charts** with actual stock price visualization
- **User authentication** and saved research history
- **Rate limiting** and caching layer
- **Unit and integration tests**
- **LangGraph state machine** for more sophisticated agent orchestration with branching/retry logic

---

## Example Runs

The agent has been tested on these companies:

### Tesla (TSLA)
- **Verdict**: INVEST (Score: 7.5/10)
- Key thesis: Strong EV market leadership, energy business growth, AI/autonomy optionality
- Key risks: High valuation, execution risk on robotaxi, increasing competition

### Infosys (INFY)
- **Verdict**: INVEST (Score: 7.0/10)
- Key thesis: Stable IT services revenue, strong margins, AI transformation catalyst
- Key risks: Macro sensitivity, talent retention, commoditization of services

### Reliance Industries (RELIANCE)
- **Verdict**: INVEST (Score: 8.0/10)
- Key thesis: Diversified conglomerate, Jio digital platform dominance, retail expansion
- Key risks: Regulatory environment, capital intensity, succession planning

---

## What I Would Improve with More Time

1. **Real-time web search**: Integrate Tavily or SerpAPI for current data (recent earnings, live stock prices)
2. **LangGraph orchestration**: Replace sequential pipeline with a proper LangGraph state machine for retry, branching, and parallel research
3. **Financial data APIs**: Integrate Alpha Vantage or Yahoo Finance for actual financial metrics
4. **Comparison mode**: Research multiple companies side-by-side
5. **Report generation**: Export analysis as PDF/DOCX
6. **Caching**: Cache research for same company within a time window
7. **Charts**: Add interactive stock price and financial charts
8. **Testing**: Comprehensive test coverage
9. **Deploy to Vercel**: Serverless deployment with edge functions

---

## Project Structure

```
AI_Investment/
├── client/                    # React frontend (Vite)
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Header.jsx
│   │   │   ├── SearchBar.jsx
│   │   │   ├── ProgressTracker.jsx
│   │   │   ├── ResultsDashboard.jsx
│   │   │   ├── VerdictBanner.jsx
│   │   │   ├── ThesisCard.jsx
│   │   │   ├── CompanyCard.jsx
│   │   │   ├── FinancialsCard.jsx
│   │   │   ├── MarketCard.jsx
│   │   │   ├── RisksCard.jsx
│   │   │   └── GrowthCard.jsx
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
├── server/                    # Node.js backend (Express)
│   ├── src/
│   │   ├── agent/
│   │   │   └── researchAgent.js    # Core AI agent pipeline
│   │   ├── routes/
│   │   │   └── research.js         # API routes + SSE
│   │   ├── tools/
│   │   │   └── webSearch.js        # Web search tool
│   │   └── index.js                # Express server
│   ├── .env.example
│   └── package.json
├── .gitignore
└── README.md
```

---

*Built for InsideIIM × Altuni AI Labs Take-Home Assignment*
