import { SalesforceData } from '../models/SalesforceData';
import { generateText } from './llmService';
import { auditText } from './auditorService';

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
  userNote: string,
  ip: string
): Promise<string> => {
  // 1. Audit user input before doing any work
  const inputAudit = await auditText(userNote, 'user', ip);
  if (!inputAudit.safe) {
    return `> **Request blocked by security auditor**\n>\n> ${inputAudit.reason}`;
  }

  // 2. Fetch DB data and news in parallel
  const [dbData, news] = await Promise.all([
    SalesforceData.findAll({ where: { companyId } }),
    fetchNews(companyId),
  ]);

  // 3. Check cache
  const cacheKey = `${companyId}::${news.heading}::${reportType}`;
  const cached = cache.get(cacheKey);
  if (cached) {
    console.log(`Cache hit: ${cacheKey}`);
    return cached;
  }

  // 4. Call the analyst LLM
  const systemPrompt = buildSystemPrompt(companyName, dbData, news, reportType);
  const userMessage = userNote.trim() || 'Generate the investment report now.';
  const markdown = await generateText(systemPrompt, userMessage);

  // 5. Audit LLM output before returning it
  const outputAudit = await auditText(markdown, 'llm', ip);
  if (!outputAudit.safe) {
    return `> **Response blocked by security auditor**\n>\n> ${outputAudit.reason}`;
  }

  // 6. Cache and return
  cache.set(cacheKey, markdown);
  return markdown;
};
