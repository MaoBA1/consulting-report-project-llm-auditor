import { GoogleGenAI } from '@google/genai';
import OpenAI from 'openai';

const gemini = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

const ollama = new OpenAI({
  baseURL: 'http://localhost:11434/v1',
  apiKey: 'ollama',
});

async function callGemini(systemPrompt: string, userMessage: string): Promise<string> {
  const response = await gemini.models.generateContent({
    model: 'gemini-2.0-flash',
    contents: userMessage,
    config: {
      systemInstruction: systemPrompt,
      thinkingConfig: { thinkingBudget: 0 },
    },
  });
  return response.text ?? '';
}

async function callOllama(systemPrompt: string, userMessage: string): Promise<string> {
  const response = await ollama.chat.completions.create({
    model: 'llama3.2',
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userMessage },
    ],
  });
  return response.choices[0]?.message?.content ?? '';
}

export async function generateText(systemPrompt: string, userMessage: string): Promise<string> {
  try {
    return await callGemini(systemPrompt, userMessage);
  } catch (err) {
    console.warn('Gemini failed, falling back to Ollama:', (err as Error).message);
    return await callOllama(systemPrompt, userMessage);
  }
}
