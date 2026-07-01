import { SalesforceData } from '../models/SalesforceData';
import { generateText } from './llmService';

interface NewsArticle {
  heading: string;
  content: string;
}

const cache = new Map<string, string>();

async function fetchNews(companyId: string): Promise<NewsArticle> {
  const res = await fetch(`https://news-api.jona-581.workers.dev/?id=${companyId}`);
  if (!res.ok) throw new Error(`News API error: ${res.status}`);
  return res.json() as Promise<NewsArticle>;
}

function buildSystemPrompt(
  companyName: string,
  dbData: SalesforceData[],
  news: NewsArticle,
  reportType: string
): string {
  const financials = [...dbData]
    .sort((a, b) => a.year - b.year)
    .map((d) => `  - ${d.year}: Sales $${d.sales}M, Profit $${d.profit}M`)
    .join('\n');

  const reportInstructions =
    reportType === 'high-level'
      ? 'Write a single short sentence with a final investment recommendation. End with one of: **Invest**, **Don\'t Invest**, or **Defer**. No other sections or headings.'
      : `Write a detailed Markdown investment report with exactly these sections:
## Executive Summary
## Sales & Profit Snapshot
## News Analysis
## Investment Recommendation
End the recommendation section with one of: **Invest**, **Don't Invest**, or **Defer**.`;

  return `You are a senior investment analyst. Based on the data below, generate an investment report for **${companyName}**.

### Financial Data (last 3 years)
${financials}

### Latest News
**${news.heading}**
${news.content}

### Instructions
${reportInstructions}

Return only the Markdown report. No preamble, no explanation outside the report.`;
}

export const generateReportMarkdown = async (
  companyName: string,
  companyId: string,
  reportType: string,
  userNote: string
): Promise<string> => {
  const [dbData, news] = await Promise.all([
    SalesforceData.findAll({ where: { companyId } }),
    fetchNews(companyId),
  ]);

  const cacheKey = `${companyId}::${news.heading}::${reportType}`;
  const cached = cache.get(cacheKey);
  if (cached) {
    console.log(`Cache hit: ${cacheKey}`);
    return cached;
  }

  const systemPrompt = buildSystemPrompt(companyName, dbData, news, reportType);
  const userMessage = userNote.trim() || 'Generate the investment report now.';
  const markdown = await generateText(systemPrompt, userMessage);

  cache.set(cacheKey, markdown);
  return markdown;
};
