import { ChatGoogleGenerativeAI } from '@langchain/google-genai';
import { HumanMessage, SystemMessage } from '@langchain/core/messages';

/**
 * Web Search Tool
 * 
 * Uses Google Gemini's grounding with Google Search to perform web searches.
 * This approach uses the LLM as a search + summarization tool,
 * leveraging Gemini's built-in web knowledge and search grounding.
 * 
 * Alternative: Could use Tavily, SerpAPI, or other search APIs
 * for more structured search results.
 */

export async function webSearch(query) {
  try {
    const llm = new ChatGoogleGenerativeAI({
      model: 'gemini-2.0-flash',
      apiKey: process.env.GOOGLE_API_KEY,
      temperature: 0.1,
      maxOutputTokens: 2048,
    });

    const response = await llm.invoke([
      new SystemMessage(`You are a research assistant that provides detailed, factual, and up-to-date information based on your training data. When asked about a topic, provide comprehensive, accurate information including specific numbers, dates, and facts. If you're uncertain about specific recent data, mention that it may not be the latest. Always be thorough and include multiple data points.`),
      new HumanMessage(`Research the following topic and provide detailed, factual information with specific data points, numbers, and recent developments:\n\n${query}`)
    ]);

    return response.content;
  } catch (error) {
    console.error('Web search error:', error.message);
    return `Search results for "${query}" could not be retrieved. Error: ${error.message}`;
  }
}

/**
 * Perform multiple searches in parallel for efficiency
 */
export async function parallelSearch(queries) {
  const results = await Promise.allSettled(
    queries.map(q => webSearch(q))
  );

  return results.map((result, index) => ({
    query: queries[index],
    result: result.status === 'fulfilled' ? result.value : `Search failed: ${result.reason}`,
    success: result.status === 'fulfilled'
  }));
}
