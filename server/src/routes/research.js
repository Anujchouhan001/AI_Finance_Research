import { Router } from 'express';
import { runResearchAgent } from '../agent/researchAgent.js';
import { fetchRealCompanyData } from '../agent/realDataFetcher.js';
import { v4 as uuidv4 } from 'uuid';
import prisma from '../db/prisma.js';

const router = Router();

// In-memory store for research sessions (SSE-based streaming)
const activeSessions = new Map();

/**
 * POST /api/research
 * Start a new investment research analysis for a company
 */
router.post('/research', async (req, res) => {
  const { companyName } = req.body;

  if (!companyName || typeof companyName !== 'string' || companyName.trim().length === 0) {
    return res.status(400).json({ error: 'Company name is required' });
  }

  const sessionId = uuidv4();

  // Initialize session in memory for real-time streaming
  activeSessions.set(sessionId, {
    status: 'pending',
    companyName: companyName.trim(),
    steps: [],
    result: null,
    error: null,
    startedAt: new Date().toISOString()
  });

  // Persist session to PostgreSQL
  try {
    await prisma.researchSession.create({
      data: {
        id: sessionId,
        companyName: companyName.trim(),
        status: 'pending',
      }
    });
  } catch (dbErr) {
    console.error('Failed to create session in Postgres:', dbErr.message);
  }

  // Start research in background
  runResearchInBackground(sessionId, companyName.trim());

  res.json({ sessionId, companyName: companyName.trim() });
});

/**
 * GET /api/research/history
 * Fetch all historical research sessions from the database
 */
router.get('/research/history', async (req, res) => {
  try {
    const history = await prisma.researchSession.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        companyName: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        error: true,
        result: true // we'll fetch the result so the frontend can display it immediately
      }
    });
    res.json(history);
  } catch (error) {
    console.error('Failed to fetch history:', error.message);
    res.status(500).json({ error: 'Failed to fetch research history' });
  }
});

/**
 * GET /api/research/:sessionId/stream
 * SSE endpoint for streaming research progress
 */
router.get('/research/:sessionId/stream', (req, res) => {
  const { sessionId } = req.params;
  const session = activeSessions.get(sessionId);

  if (!session) {
    return res.status(404).json({ error: 'Session not found' });
  }

  // Set SSE headers
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
    'Access-Control-Allow-Origin': '*'
  });

  // Send current state
  let lastStepIndex = 0;

  const interval = setInterval(() => {
    const currentSession = activeSessions.get(sessionId);
    if (!currentSession) {
      clearInterval(interval);
      res.end();
      return;
    }

    // Send new steps
    while (lastStepIndex < currentSession.steps.length) {
      const step = currentSession.steps[lastStepIndex];
      res.write(`data: ${JSON.stringify({ type: 'step', data: step })}\n\n`);
      lastStepIndex++;
    }

    // Check if complete
    if (currentSession.status === 'completed') {
      res.write(`data: ${JSON.stringify({ type: 'result', data: currentSession.result })}\n\n`);
      res.write(`data: ${JSON.stringify({ type: 'done' })}\n\n`);
      clearInterval(interval);
      res.end();
    } else if (currentSession.status === 'error') {
      res.write(`data: ${JSON.stringify({ type: 'error', data: currentSession.error })}\n\n`);
      clearInterval(interval);
      res.end();
    }
  }, 500);

  // Clean up on client disconnect
  req.on('close', () => {
    clearInterval(interval);
  });
});

/**
 * GET /api/research/:sessionId
 * Get the current state of a research session
 */
router.get('/research/:sessionId', (req, res) => {
  const { sessionId } = req.params;
  const session = activeSessions.get(sessionId);

  if (!session) {
    return res.status(404).json({ error: 'Session not found' });
  }

  res.json(session);
});

/**
 * Run research in background and update session state
 * Falls back to demo mode if API rate-limited (429)
 */
async function runResearchInBackground(sessionId, companyName) {
  const session = activeSessions.get(sessionId);
  session.status = 'running';

  try {
    const result = await runResearchAgent(companyName, (step) => {
      const currentSession = activeSessions.get(sessionId);
      if (currentSession) {
        currentSession.steps.push({
          ...step,
          timestamp: new Date().toISOString()
        });
      }
    });

    const currentSession = activeSessions.get(sessionId);
    if (currentSession) {
      currentSession.status = 'completed';
      currentSession.result = result;
      currentSession.completedAt = new Date().toISOString();
      
      // Persist to Postgres
      try {
        await prisma.researchSession.update({
          where: { id: sessionId },
          data: { status: 'completed', result: result }
        });
      } catch (dbErr) {
        console.error('Failed to update session in Postgres:', dbErr.message);
      }
    }
  } catch (error) {
    console.error('Research error:', error.message);

    // If rate-limited, automatically fall back to real data mode
    if (error.message.includes('429') || error.message.includes('quota')) {
      console.log(`⚡ Rate limited - falling back to real data mode for "${companyName}"`);
      await runRealDataResearch(sessionId, companyName);
    } else {
      const currentSession = activeSessions.get(sessionId);
      if (currentSession) {
        currentSession.status = 'error';
        currentSession.error = error.message || 'An unexpected error occurred';
        
        // Persist to Postgres
        try {
          await prisma.researchSession.update({
            where: { id: sessionId },
            data: { status: 'error', error: currentSession.error }
          });
        } catch (dbErr) {
          console.error('Failed to update session in Postgres:', dbErr.message);
        }
      }
    }
  }
}

/**
 * Real-data research fallback - fetches actual data from Yahoo Finance & Wikipedia
 * Used when AI API is rate-limited, provides real company-specific data
 */
async function runRealDataResearch(sessionId, companyName) {
  const stepDelay = (ms) => new Promise(resolve => setTimeout(resolve, ms));
  const addStep = (step) => {
    const currentSession = activeSessions.get(sessionId);
    if (currentSession) {
      currentSession.steps.push({ ...step, timestamp: new Date().toISOString() });
    }
  };

  const startTime = Date.now();
  addStep({ phase: 'init', status: 'starting', message: `Starting investment research for ${companyName}... (Real Data Mode - AI unavailable)` });

  // Fetch real data from Yahoo Finance & Wikipedia
  addStep({ phase: 'company_overview', status: 'searching', message: `Fetching real market data for ${companyName}...` });

  let realData;
  try {
    realData = await fetchRealCompanyData(companyName);
  } catch (err) {
    console.error('Real data fetch error:', err.message);
    realData = { ticker: companyName.toUpperCase().slice(0, 4), exchange: 'N/A', chartData: null, quoteData: null, wikiSummary: '', hasRealData: false };
  }

  const q = realData.quoteData || {};
  const c = realData.chartData || {};

  await stepDelay(100);

  const currencyCode = c.currency || 'USD';
  const currencyMap = { 'USD': '$', 'INR': '₹', 'EUR': '€', 'GBP': '£', 'JPY': '¥', 'AUD': 'A$', 'CAD': 'C$' };
  const sym = currencyMap[currencyCode] || `${currencyCode} `;

  // Step 1: Company Overview - Real Data
  const companyOverview = {
    companyName: companyName,
    ticker: realData.ticker || companyName.toUpperCase().slice(0, 4),
    sector: q.sector || 'N/A',
    industry: q.industry || 'N/A',
    headquarters: [q.city, q.state, q.country].filter(Boolean).join(', ') || 'N/A',
    employees: q.fullTimeEmployees ? q.fullTimeEmployees.toLocaleString() : 'N/A',
    website: q.website || 'N/A',
    description: q.description || realData.wikiSummary || `${companyName} is a publicly traded company listed on ${realData.exchange || 'a major exchange'}.`,
    marketCap: q.marketCap || 'N/A',
    exchange: c.exchange || realData.exchange || 'N/A',
    currentPrice: c.currentPrice ? `${sym}${c.currentPrice.toFixed(2)}` : 'N/A',
    yearReturn: c.ytdReturn || 'N/A',
    high52w: c.high52w ? `${sym}${c.high52w.toFixed(2)}` : 'N/A',
    low52w: c.low52w ? `${sym}${c.low52w.toFixed(2)}` : 'N/A',
  };
  addStep({ phase: 'company_overview', status: 'complete', message: 'Company overview complete (Real Data)', data: companyOverview });

  // Step 2: Financial Analysis - Real Data
  addStep({ phase: 'financial_analysis', status: 'searching', message: `Analyzing ${companyName} real financials...` });
  await stepDelay(100);

  // Calculate financial health score from real metrics
  let financialScore = 5; // start neutral
  const profitMarginPct = parseFloat(q.profitMargins?.replace('%', '')) || 0;
  const revenueGrowthPct = parseFloat(q.revenueGrowth?.replace('%', '')) || 0;
  const currentRatioVal = parseFloat(q.currentRatio) || 0;
  const debtToEquityVal = parseFloat(q.debtToEquity) || 0;
  const roeVal = parseFloat(q.returnOnEquity?.replace('%', '')) || 0;

  if (profitMarginPct > 20) financialScore += 2;
  else if (profitMarginPct > 10) financialScore += 1;
  else if (profitMarginPct < 0) financialScore -= 1;

  if (revenueGrowthPct > 20) financialScore += 1;
  else if (revenueGrowthPct < -5) financialScore -= 1;

  if (currentRatioVal > 1.5) financialScore += 1;
  else if (currentRatioVal < 1 && currentRatioVal > 0) financialScore -= 1;

  if (debtToEquityVal < 50) financialScore += 1;
  else if (debtToEquityVal > 200) financialScore -= 1;

  financialScore = Math.max(1, Math.min(10, financialScore));

  const balanceSheetHealth = debtToEquityVal < 50 ? 'Excellent' : debtToEquityVal < 100 ? 'Good' : debtToEquityVal < 200 ? 'Moderate' : 'Concerning';
  const cashFlowTrend = (q.freeCashFlow && q.freeCashFlow !== 'N/A' && !q.freeCashFlow.includes('-')) ? 'Positive' : 'Mixed';

  const financials = {
    revenue: { latest: q.totalRevenue || 'N/A', growth: q.revenueGrowth || 'N/A', trend: revenueGrowthPct > 10 ? 'Increasing' : revenueGrowthPct > 0 ? 'Stable' : 'Declining' },
    profitability: { profitMargin: q.profitMargins || 'N/A', operatingMargin: q.operatingMargins || 'N/A', grossMargin: q.grossMargins || 'N/A', returnOnEquity: q.returnOnEquity || 'N/A' },
    valuation: { peRatio: q.peRatio || 'N/A', forwardPE: q.forwardPE || 'N/A', pbRatio: q.priceToBook || 'N/A', evToRevenue: q.evToRevenue || 'N/A', evToEbitda: q.evToEbitda || 'N/A', pegRatio: q.pegRatio || 'N/A' },
    balanceSheet: { totalDebt: q.totalDebt || 'N/A', cashPosition: q.totalCash || 'N/A', debtToEquity: q.debtToEquity || 'N/A', currentRatio: q.currentRatio || 'N/A', health: balanceSheetHealth },
    cashFlow: { operatingCashFlow: q.operatingCashFlow || 'N/A', freeCashFlow: q.freeCashFlow || 'N/A', trend: cashFlowTrend },
    earnings: { earningsGrowth: q.earningsGrowth || 'N/A' },
    dividends: { yield: q.dividendYield || 'N/A', payoutRatio: q.payoutRatio || 'N/A' },
    financialScore,
    financialSummary: `${companyName} reports revenue of ${q.totalRevenue || 'N/A'} with ${q.revenueGrowth || 'N/A'} growth. Profit margin stands at ${q.profitMargins || 'N/A'} with operating margin of ${q.operatingMargins || 'N/A'}. Balance sheet health is ${balanceSheetHealth.toLowerCase()} with debt-to-equity of ${q.debtToEquity || 'N/A'}. Free cash flow is ${q.freeCashFlow || 'N/A'}.`
  };
  addStep({ phase: 'financial_analysis', status: 'complete', message: 'Financial analysis complete (Real Data)', data: financials });

  // Step 3: Market Position - Derived from real data
  addStep({ phase: 'market_analysis', status: 'searching', message: `Analyzing ${companyName} market position...` });
  await stepDelay(100);

  const mcapStr = q.marketCap || '';
  let marketPositionLabel = 'Market Participant';
  if (mcapStr.includes('T')) marketPositionLabel = 'Mega-Cap Industry Leader';
  else if (mcapStr.includes('B')) {
    const bVal = parseFloat(mcapStr.replace(/[$TB]/g, ''));
    if (bVal > 200) marketPositionLabel = 'Large-Cap Market Leader';
    else if (bVal > 50) marketPositionLabel = 'Large-Cap Competitor';
    else if (bVal > 10) marketPositionLabel = 'Mid-Cap Growth Player';
    else marketPositionLabel = 'Small-Cap Emerging Player';
  }

  // Competitive score based on market cap, margins, growth
  let competitiveScore = 5;
  if (mcapStr.includes('T')) competitiveScore += 3;
  else if (mcapStr.includes('B')) competitiveScore += 1;
  if (profitMarginPct > 20) competitiveScore += 1;
  if (revenueGrowthPct > 15) competitiveScore += 1;
  competitiveScore = Math.max(1, Math.min(10, competitiveScore));

  const moat = competitiveScore >= 8 ? 'Wide' : competitiveScore >= 6 ? 'Moderate' : competitiveScore >= 4 ? 'Narrow' : 'None';

  const marketPosition = {
    marketPosition: marketPositionLabel,
    marketCap: q.marketCap || 'N/A',
    sector: q.sector || 'N/A',
    industry: q.industry || 'N/A',
    beta: q.beta || 'N/A',
    competitiveAdvantages: [
      { advantage: 'Market Position', description: `${marketPositionLabel} in ${q.industry || 'its industry'} with market cap of ${q.marketCap || 'N/A'}`, durability: moat === 'Wide' ? 'Strong' : 'Moderate' },
      { advantage: 'Financial Strength', description: `${balanceSheetHealth} balance sheet with ${q.freeCashFlow || 'N/A'} free cash flow`, durability: financialScore >= 7 ? 'Strong' : 'Moderate' },
    ],
    industryTrends: [`${q.sector || 'Industry'} sector dynamics`, `${q.industry || 'Market'} competitive landscape`, 'Macro-economic factors'],
    moatRating: moat,
    competitiveScore,
    marketSummary: `${companyName} is positioned as a ${marketPositionLabel.toLowerCase()} in the ${q.industry || 'industry'} sector with a market cap of ${q.marketCap || 'N/A'}. The company has a beta of ${q.beta || 'N/A'}, indicating ${parseFloat(q.beta) > 1.2 ? 'higher' : parseFloat(q.beta) < 0.8 ? 'lower' : 'average'} volatility relative to the broader market.`
  };
  addStep({ phase: 'market_analysis', status: 'complete', message: 'Market analysis complete (Real Data)', data: marketPosition });

  // Step 4: Risk Assessment - From real metrics
  addStep({ phase: 'risk_assessment', status: 'searching', message: `Assessing ${companyName} risks from real data...` });
  await stepDelay(100);

  const riskItems = [];
  const redFlags = [];

  // Valuation risk
  const peVal = parseFloat(q.peRatio) || 0;
  if (peVal > 50) {
    riskItems.push({ category: 'Valuation', risk: `High P/E ratio of ${q.peRatio} suggests elevated expectations`, severity: 'High', likelihood: 'Possible', mitigation: 'Monitor earnings growth relative to valuation' });
    redFlags.push(`Elevated P/E ratio (${q.peRatio})`);
  } else if (peVal > 25) {
    riskItems.push({ category: 'Valuation', risk: `P/E ratio of ${q.peRatio} indicates premium valuation`, severity: 'Medium', likelihood: 'Possible', mitigation: 'Supported if growth continues' });
  } else if (peVal > 0) {
    riskItems.push({ category: 'Valuation', risk: `P/E ratio of ${q.peRatio} appears reasonable`, severity: 'Low', likelihood: 'Unlikely', mitigation: 'N/A' });
  }

  // Debt risk
  if (debtToEquityVal > 200) {
    riskItems.push({ category: 'Financial', risk: `High debt-to-equity of ${q.debtToEquity} raises leverage concerns`, severity: 'High', likelihood: 'Likely', mitigation: 'Monitor debt servicing and interest coverage' });
    redFlags.push(`High leverage (D/E: ${q.debtToEquity})`);
  } else if (debtToEquityVal > 100) {
    riskItems.push({ category: 'Financial', risk: `Moderate debt-to-equity of ${q.debtToEquity}`, severity: 'Medium', likelihood: 'Possible', mitigation: 'Track debt reduction plans' });
  }

  // Growth risk
  if (revenueGrowthPct < 0) {
    riskItems.push({ category: 'Growth', risk: `Revenue declining at ${q.revenueGrowth}`, severity: 'High', likelihood: 'Very Likely', mitigation: 'Evaluate turnaround strategy' });
    redFlags.push('Negative revenue growth');
  }

  // Volatility risk
  const betaVal = parseFloat(q.beta) || 1;
  if (betaVal > 1.5) {
    riskItems.push({ category: 'Volatility', risk: `High beta of ${q.beta} indicates significant price volatility`, severity: 'Medium', likelihood: 'Likely', mitigation: 'Consider position sizing and hedging' });
  }

  // Market risk (always present)
  riskItems.push({ category: 'Market', risk: 'General market and macroeconomic conditions may affect performance', severity: 'Medium', likelihood: 'Possible', mitigation: 'Diversification and long-term holding horizon' });

  // Short interest
  if (q.shortRatio && q.shortRatio !== 'N/A' && parseFloat(q.shortRatio) > 5) {
    redFlags.push(`Elevated short interest (ratio: ${q.shortRatio})`);
  }

  // Risk score
  let riskScore = 5;
  const highRisks = riskItems.filter(r => r.severity === 'High').length;
  const medRisks = riskItems.filter(r => r.severity === 'Medium').length;
  riskScore = Math.max(1, Math.min(10, 10 - (highRisks * 2) - (medRisks * 0.5)));
  riskScore = Math.round(riskScore);

  const overallRisk = riskScore >= 7 ? 'Low' : riskScore >= 4 ? 'Medium' : 'High';

  const risks = {
    risks: riskItems,
    redFlags: redFlags.length > 0 ? redFlags : ['No major red flags identified'],
    regulatoryEnvironment: 'Standard',
    overallRiskLevel: overallRisk,
    riskScore,
    riskSummary: `${companyName} has an overall ${overallRisk.toLowerCase()} risk profile. ${riskItems.length} risk factors were identified from real market data. ${redFlags.length > 0 ? 'Key concerns include: ' + redFlags.join(', ') + '.' : 'No critical red flags were found.'}`
  };
  addStep({ phase: 'risk_assessment', status: 'complete', message: 'Risk assessment complete (Real Data)', data: risks });

  // Step 5: Growth Outlook - From real analyst data
  addStep({ phase: 'growth_outlook', status: 'searching', message: `Analyzing ${companyName} growth prospects...` });
  await stepDelay(100);

  const hasAnalystData = q.targetMeanPrice && q.targetMeanPrice !== 'N/A';
  const currentPriceVal = c.currentPrice || 0;
  const targetPriceVal = parseFloat(q.targetMeanPrice) || 0;
  const upsidePct = currentPriceVal > 0 ? ((targetPriceVal - currentPriceVal) / currentPriceVal * 100).toFixed(1) : 'N/A';

  let growthScore = 5;
  if (revenueGrowthPct > 30) growthScore += 3;
  else if (revenueGrowthPct > 15) growthScore += 2;
  else if (revenueGrowthPct > 5) growthScore += 1;
  else if (revenueGrowthPct < 0) growthScore -= 2;

  const earningsGrowthPct = parseFloat(q.earningsGrowth?.replace('%', '')) || 0;
  if (earningsGrowthPct > 20) growthScore += 1;
  if (parseFloat(upsidePct) > 20) growthScore += 1;
  growthScore = Math.max(1, Math.min(10, growthScore));

  const recMap = { buy: 'Buy', strong_buy: 'Strong Buy', hold: 'Hold', sell: 'Sell', underperform: 'Underperform' };
  const analystRec = recMap[q.recommendationKey] || q.recommendationKey || 'N/A';

  const growthOutlook = {
    revenueGrowth: q.revenueGrowth || 'N/A',
    earningsGrowth: q.earningsGrowth || 'N/A',
    analystConsensus: `${analystRec}${q.numberOfAnalystOpinions !== 'N/A' ? ` (${q.numberOfAnalystOpinions} analysts)` : ''}`,
    priceTarget: hasAnalystData ? `${sym}${q.targetMeanPrice} (${upsidePct}% ${parseFloat(upsidePct) >= 0 ? 'upside' : 'downside'})` : 'N/A',
    targetHighPrice: q.targetHighPrice ? `${sym}${q.targetHighPrice}` : 'N/A',
    targetLowPrice: q.targetLowPrice ? `${sym}${q.targetLowPrice}` : 'N/A',
    growthCatalysts: [
      { catalyst: 'Revenue Momentum', description: `Revenue growth rate of ${q.revenueGrowth || 'N/A'}`, timeline: 'Near-term', impact: revenueGrowthPct > 15 ? 'High' : revenueGrowthPct > 5 ? 'Medium' : 'Low' },
      { catalyst: 'Earnings Trajectory', description: `Earnings growth of ${q.earningsGrowth || 'N/A'}`, timeline: 'Near-term', impact: earningsGrowthPct > 15 ? 'High' : earningsGrowthPct > 5 ? 'Medium' : 'Low' },
      { catalyst: 'Analyst Confidence', description: `${q.numberOfAnalystOpinions || 'Multiple'} analysts with consensus: ${analystRec}`, timeline: 'Medium-term', impact: analystRec.includes('Buy') ? 'High' : 'Medium' },
    ],
    pegRatio: q.pegRatio || 'N/A',
    nearTermOutlook: revenueGrowthPct > 15 ? 'Strong growth trajectory' : revenueGrowthPct > 5 ? 'Moderate growth expected' : revenueGrowthPct > 0 ? 'Stable but slow growth' : 'Declining - potential turnaround needed',
    longTermOutlook: competitiveScore >= 7 ? 'Well-positioned for long-term value creation' : 'Monitor competitive dynamics and strategy execution',
    growthScore,
    growthSummary: `${companyName} shows ${revenueGrowthPct > 15 ? 'strong' : revenueGrowthPct > 5 ? 'moderate' : 'limited'} growth with revenue growth of ${q.revenueGrowth || 'N/A'} and earnings growth of ${q.earningsGrowth || 'N/A'}. Analyst consensus is ${analystRec} with a mean price target of ${hasAnalystData ? sym + q.targetMeanPrice + ' (' + upsidePct + '% potential)' : 'N/A'}.`
  };
  addStep({ phase: 'growth_outlook', status: 'complete', message: 'Growth analysis complete (Real Data)', data: growthOutlook });

  // Step 6: Final Verdict - Computed from real scores
  addStep({ phase: 'verdict', status: 'analyzing', message: 'Synthesizing final investment verdict from real data...' });
  await stepDelay(100);

  const overallScore = parseFloat(((financialScore * 0.25 + growthScore * 0.25 + competitiveScore * 0.25 + riskScore * 0.25)).toFixed(1));

  let verdictLabel, recommendation, confidence;
  if (overallScore >= 7.5) {
    verdictLabel = 'INVEST'; recommendation = 'Strong Buy'; confidence = 'High';
  } else if (overallScore >= 6) {
    verdictLabel = 'INVEST'; recommendation = 'Buy'; confidence = 'Moderate';
  } else if (overallScore >= 4.5) {
    verdictLabel = 'HOLD'; recommendation = 'Hold'; confidence = 'Moderate';
  } else if (overallScore >= 3) {
    verdictLabel = 'CAUTION'; recommendation = 'Underperform'; confidence = 'Moderate';
  } else {
    verdictLabel = 'AVOID'; recommendation = 'Sell'; confidence = 'High';
  }

  const strengths = [];
  const weaknesses = [];

  if (financialScore >= 7) strengths.push(`Strong financials with ${q.profitMargins || 'healthy'} profit margins`);
  else if (financialScore <= 4) weaknesses.push(`Weak financial metrics (score: ${financialScore}/10)`);

  if (growthScore >= 7) strengths.push(`Strong growth trajectory (Revenue: ${q.revenueGrowth || 'N/A'})`);
  else if (growthScore <= 4) weaknesses.push(`Limited growth prospects`);

  if (competitiveScore >= 7) strengths.push(`${marketPositionLabel} with ${moat.toLowerCase()} moat`);
  else if (competitiveScore <= 4) weaknesses.push(`Weak competitive position`);

  if (riskScore >= 7) strengths.push(`Low risk profile with manageable concerns`);
  else if (riskScore <= 4) weaknesses.push(`Elevated risk factors (${highRisks} high-severity risks)`);

  if (hasAnalystData && parseFloat(upsidePct) > 10) strengths.push(`Analyst upside potential: ${upsidePct}%`);
  if (q.dividendYield && q.dividendYield !== 'N/A' && parseFloat(q.dividendYield) > 0) strengths.push(`Dividend yield of ${q.dividendYield}`);
  if (peVal > 50) weaknesses.push(`Expensive valuation (P/E: ${q.peRatio})`);
  if (redFlags.length > 0 && redFlags[0] !== 'No major red flags identified') weaknesses.push(redFlags[0]);

  // Ensure at least one of each
  if (strengths.length === 0) strengths.push(`Listed on ${c.exchange || 'major exchange'} with institutional coverage`);
  if (weaknesses.length === 0) weaknesses.push('Standard market and sector risks apply');

  const verdict = {
    verdict: verdictLabel,
    confidence,
    overallScore,
    recommendation,
    investmentThesis: `Based on analysis of real market data, ${companyName} (${realData.ticker}) receives an overall score of ${overallScore}/10. The ${recommendation} recommendation is based on financial health (${financialScore}/10), growth potential (${growthScore}/10), competitive position (${competitiveScore}/10), and risk profile (${riskScore}/10).`,
    keyStrengths: strengths,
    keyWeaknesses: weaknesses,
    scoreBreakdown: {
      financialHealth: financialScore,
      growthPotential: growthScore,
      competitivePosition: competitiveScore,
      riskProfile: riskScore,
    },
    suggestedAction: verdictLabel === 'INVEST' ? 'Consider building a position. Dollar-cost averaging recommended.' : verdictLabel === 'HOLD' ? 'Hold existing positions. Monitor for catalysts before adding.' : 'Exercise caution. Wait for improved fundamentals.',
    timeHorizon: '12-24 months',
    currentPrice: c.currentPrice ? `${sym}${c.currentPrice.toFixed(2)}` : 'N/A',
    analystTarget: hasAnalystData ? `${sym}${q.targetMeanPrice}` : 'N/A',
    summary: `${companyName} (${realData.ticker}) currently trades at ${c.currentPrice ? sym + c.currentPrice.toFixed(2) : 'N/A'} with a market cap of ${q.marketCap || 'N/A'}. The company operates in the ${q.industry || 'N/A'} sector. Financial analysis shows ${q.totalRevenue || 'N/A'} in revenue with ${q.revenueGrowth || 'N/A'} growth and ${q.profitMargins || 'N/A'} profit margins. ${hasAnalystData ? 'Analysts target ' + sym + q.targetMeanPrice + ' (' + upsidePct + '% potential).' : ''} Overall verdict: ${verdictLabel} (${recommendation}, ${confidence} confidence).`
  };
  addStep({ phase: 'verdict', status: 'complete', message: `Investment verdict ready — ${verdictLabel} (Real Data)`, data: verdict });

  const duration = ((Date.now() - startTime) / 1000).toFixed(1);

  const result = {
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
      dataSource: 'Yahoo Finance, Wikipedia',
      model: 'real-data-mode (AI unavailable - using live market data)',
      demoMode: false,
      realData: true,
      ticker: realData.ticker
    }
  };

  const currentSession = activeSessions.get(sessionId);
  if (currentSession) {
    currentSession.status = 'completed';
    currentSession.result = result;
    currentSession.completedAt = new Date().toISOString();
    
    // Persist to Postgres
    try {
      await prisma.researchSession.update({
        where: { id: sessionId },
        data: { status: 'completed', result: result }
      });
    } catch (dbErr) {
      console.error('Failed to update session in Postgres (Real Data Mode):', dbErr.message);
    }
  }
}

/**
 * GET /api/research/history
 * Fetch all historical research sessions from the database
 */
router.get('/research/history', async (req, res) => {
  try {
    const history = await prisma.researchSession.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        companyName: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        error: true,
        result: true // we'll fetch the result so the frontend can display it immediately
      }
    });
    res.json(history);
  } catch (error) {
    console.error('Failed to fetch history:', error.message);
    res.status(500).json({ error: 'Failed to fetch research history' });
  }
});

export { router as researchRouter };
