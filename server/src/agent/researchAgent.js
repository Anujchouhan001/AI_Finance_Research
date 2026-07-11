import { GoogleGenerativeAI } from '@google/generative-ai';

/**
 * Research Agent with Google Search Grounding
 * 
 * Uses Gemini 2.0 Flash with Google Search tool enabled
 * This makes the LLM search the REAL web for up-to-date data
 * instead of relying on training data.
 */

const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

function getModel() {
  const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY);
  
  // Enable Google Search grounding - this is the key feature
  // that gives Gemini access to real-time web data
  return genAI.getGenerativeModel({
    model: 'gemini-2.0-flash',
    tools: [{ googleSearch: {} }],
  });
}

function getModelNoSearch() {
  const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY);
  return genAI.getGenerativeModel({
    model: 'gemini-2.0-flash',
  });
}

async function safeGenerate(model, prompt, retries = 3) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const result = await model.generateContent(prompt);
      const text = result.response.text();
      return text;
    } catch (err) {
      console.error(`LLM error (attempt ${attempt}/${retries}):`, err.message);
      if (err.message.includes('429')) {
        console.log(`Rate limited (429). Failing fast to use fallback...`);
        throw new Error(`AI model error (Rate Limited): ${err.message}`);
      }
      if (attempt === retries) {
        throw new Error(`AI model error: ${err.message}`);
      }
    }
  }
}

/** Step 1: Company Overview - uses Google Search for real data */
async function researchCompanyOverview(companyName, onStep) {
  onStep({ phase: 'company_overview', status: 'searching', message: `Searching the web for ${companyName} company info...` });

  const model = getModel();
  const text = await safeGenerate(model, `Search the web and provide a detailed, factual company overview for "${companyName}". 
Include: official company name, stock ticker symbol, sector, industry, year founded, headquarters location, current CEO, employee count, market capitalization, business model, key products/services, revenue streams, and target market.

You MUST use real, current data from the web. Do NOT make up any information.

Return ONLY valid JSON (no markdown, no code blocks, no extra text):
{
  "companyName": "Official company name",
  "ticker": "Stock ticker or Private",
  "sector": "Sector",
  "industry": "Industry",
  "founded": "Year",
  "headquarters": "Location",
  "ceo": "CEO name",
  "employees": "Employee count",
  "description": "2-3 sentence factual description",
  "businessModel": "How the company makes money",
  "keyProducts": ["Product 1", "Product 2", "Product 3"],
  "revenueStreams": ["Stream 1", "Stream 2"],
  "targetMarket": "Target customers",
  "marketCap": "Current market cap"
}`);

  const parsed = parseJSON(text);
  onStep({ phase: 'company_overview', status: 'complete', message: 'Company overview complete', data: parsed });
  return parsed;
}

/** Step 2: Financial Analysis - uses Google Search for real financials */
async function researchFinancials(companyName, onStep) {
  onStep({ phase: 'financial_analysis', status: 'searching', message: `Searching latest ${companyName} financial data...` });

  const model = getModel();
  const text = await safeGenerate(model, `Search the web for the latest financial data and performance metrics for "${companyName}". 
Look for: latest quarterly/annual revenue, net income, profit margins, P/E ratio, stock price, market cap, debt levels, cash position, free cash flow.

You MUST use real, current financial data from the web. Include actual numbers and figures.

Return ONLY valid JSON:
{
  "revenue": { "latest": "Latest revenue with period", "growth": "YoY growth %", "trend": "Increasing/Decreasing/Stable" },
  "profitability": { "netIncome": "Net income amount", "profitMargin": "Margin %", "operatingMargin": "Op margin %" },
  "valuation": { "peRatio": "Current P/E", "pbRatio": "P/B ratio", "evToRevenue": "EV/Revenue", "assessment": "Valuation assessment with reasoning" },
  "balanceSheet": { "totalDebt": "Total debt", "cashPosition": "Cash & equivalents", "debtToEquity": "D/E ratio", "health": "Strong/Moderate/Weak" },
  "cashFlow": { "operatingCashFlow": "OCF", "freeCashFlow": "FCF", "trend": "Positive/Negative trend" },
  "financialScore": 7,
  "financialSummary": "2-3 sentence summary with real numbers"
}`);

  const parsed = parseJSON(text);
  onStep({ phase: 'financial_analysis', status: 'complete', message: 'Financial analysis complete', data: parsed });
  return parsed;
}

/** Step 3: Market & Competition - uses Google Search */
async function researchMarketPosition(companyName, onStep) {
  onStep({ phase: 'market_analysis', status: 'searching', message: `Searching ${companyName} competitive landscape...` });

  const model = getModel();
  const text = await safeGenerate(model, `Search the web for "${companyName}" market position, competitors, market share, and competitive advantages.

You MUST use real data from web search. Name real competitors with real comparisons.

Return ONLY valid JSON:
{
  "marketPosition": "Market leader/Challenger/Niche player",
  "marketShare": "Real market share data or ranking",
  "competitiveAdvantages": [
    { "advantage": "Advantage name", "description": "Real description", "durability": "Strong/Moderate/Weak" }
  ],
  "competitors": [
    { "name": "Real competitor name", "threat": "High/Medium/Low", "comparison": "Real comparison" }
  ],
  "industryTrends": ["Real trend 1", "Real trend 2", "Real trend 3"],
  "tam": "Total addressable market size",
  "moatRating": "Wide/Narrow/None",
  "competitiveScore": 7,
  "marketSummary": "2-3 sentence summary with real data"
}`);

  const parsed = parseJSON(text);
  onStep({ phase: 'market_analysis', status: 'complete', message: 'Market analysis complete', data: parsed });
  return parsed;
}

/** Step 4: Risk Assessment - uses Google Search */
async function researchRisks(companyName, onStep) {
  onStep({ phase: 'risk_assessment', status: 'searching', message: `Searching ${companyName} risks & news...` });

  const model = getModel();
  const text = await safeGenerate(model, `Search the web for recent risks, challenges, controversies, lawsuits, and concerns about "${companyName}". Include recent news.

You MUST find real, current risks and news. Do NOT make up risks.

Return ONLY valid JSON:
{
  "risks": [
    { "category": "Regulatory/Operational/Financial/Market/Technology", "risk": "Specific real risk", "severity": "Critical/High/Medium/Low", "likelihood": "Very Likely/Likely/Possible/Unlikely", "mitigation": "How company addresses it" }
  ],
  "redFlags": ["Real red flag if any"],
  "controversies": ["Real recent controversy if any"],
  "regulatoryEnvironment": "Favorable/Neutral/Challenging",
  "esgConcerns": "Real ESG concerns",
  "overallRiskLevel": "High/Medium/Low",
  "riskScore": 6,
  "riskSummary": "2-3 sentence summary with real recent concerns"
}`);

  const parsed = parseJSON(text);
  onStep({ phase: 'risk_assessment', status: 'complete', message: 'Risk assessment complete', data: parsed });
  return parsed;
}

/** Step 5: Growth Outlook - uses Google Search */
async function researchGrowthOutlook(companyName, onStep) {
  onStep({ phase: 'growth_outlook', status: 'searching', message: `Searching ${companyName} growth outlook...` });

  const model = getModel();
  const text = await safeGenerate(model, `Search the web for "${companyName}" growth prospects, analyst forecasts, price targets, expansion plans, and future outlook.

You MUST use real analyst data and forecasts from the web. Include real price targets and growth estimates.

Return ONLY valid JSON:
{
  "growthCatalysts": [
    { "catalyst": "Real catalyst", "description": "Real description", "timeline": "Near-term/Medium-term/Long-term", "impact": "High/Medium/Low" }
  ],
  "expansionPlans": ["Real plan 1", "Real plan 2"],
  "innovationPipeline": "Real R&D and innovation efforts",
  "analystConsensus": "Real analyst consensus with source",
  "priceTarget": "Real average analyst price target",
  "growthRate": "Real expected growth rate",
  "nearTermOutlook": "Real 6-12 month outlook",
  "longTermOutlook": "Real 3-5 year outlook",
  "growthScore": 7,
  "growthSummary": "2-3 sentence summary with real projections"
}`);

  const parsed = parseJSON(text);
  onStep({ phase: 'growth_outlook', status: 'complete', message: 'Growth analysis complete', data: parsed });
  return parsed;
}

/** Step 6: Final Verdict - synthesizes all real data */
async function synthesizeVerdict(companyName, allResearch, onStep) {
  onStep({ phase: 'verdict', status: 'analyzing', message: 'Synthesizing final investment verdict...' });

  const model = getModelNoSearch(); // No search needed, just analysis
  const text = await safeGenerate(model, `You are a senior portfolio manager. Based on the following REAL research data about "${companyName}", provide your investment verdict.

COMPANY: ${JSON.stringify(allResearch.companyOverview)}
FINANCIALS: ${JSON.stringify(allResearch.financials)}
MARKET: ${JSON.stringify(allResearch.marketPosition)}
RISKS: ${JSON.stringify(allResearch.risks)}
GROWTH: ${JSON.stringify(allResearch.growthOutlook)}

Analyze all the data above and give a decisive verdict. Return ONLY valid JSON:
{
  "verdict": "INVEST or PASS",
  "confidence": "High/Medium/Low",
  "overallScore": 7.5,
  "recommendation": "Strong Buy/Buy/Hold/Sell/Strong Sell",
  "investmentThesis": "3-4 sentence thesis based on the real data above",
  "keyStrengths": ["Strength 1", "Strength 2", "Strength 3"],
  "keyWeaknesses": ["Weakness 1", "Weakness 2", "Weakness 3"],
  "scoreBreakdown": {
    "financialHealth": 7,
    "growthPotential": 8,
    "competitivePosition": 7,
    "riskProfile": 6,
    "valuationAttractiveness": 7
  },
  "suggestedAction": "Specific action",
  "timeHorizon": "Time horizon",
  "targetReturn": "Return potential",
  "summary": "4-5 sentence executive summary referencing real data"
}`);

  const parsed = parseJSON(text);
  onStep({ phase: 'verdict', status: 'complete', message: 'Investment verdict ready', data: parsed });
  return parsed;
}

/**
 * Main research agent - 6 calls, sequential with delays for rate limits
 */
export async function runResearchAgent(companyName, onStep) {
  const startTime = Date.now();
  onStep({ phase: 'init', status: 'starting', message: `Starting investment research for ${companyName}...` });

  const companyOverview = await researchCompanyOverview(companyName, onStep);
  await delay(4000);

  const financials = await researchFinancials(companyName, onStep);
  await delay(4000);

  const marketPosition = await researchMarketPosition(companyName, onStep);
  await delay(4000);

  const risks = await researchRisks(companyName, onStep);
  await delay(4000);

  const growthOutlook = await researchGrowthOutlook(companyName, onStep);
  await delay(4000);

  const allResearch = { companyOverview, financials, marketPosition, risks, growthOutlook };
  const verdict = await synthesizeVerdict(companyName, allResearch, onStep);

  const duration = ((Date.now() - startTime) / 1000).toFixed(1);

  return {
    companyName,
    companyOverview,
    financials,
    marketPosition,
    risks,
    growthOutlook,
    verdict,
    metadata: {
      researchDuration: `${duration}s`,
      timestamp: new Date().toISOString(),
      searchQueries: 5,
      llmCalls: 6,
      model: 'gemini-2.0-flash + Google Search'
    }
  };
}

/** Parse JSON from LLM response */
function parseJSON(text) {
  try { return JSON.parse(text); } catch {}
  const jsonMatch = text.match(/```(?:json)?\s*\n?([\s\S]*?)\n?\s*```/);
  if (jsonMatch) { try { return JSON.parse(jsonMatch[1]); } catch {} }
  const objectMatch = text.match(/\{[\s\S]*\}/);
  if (objectMatch) { try { return JSON.parse(objectMatch[0]); } catch {} }
  return { raw: text };
}
