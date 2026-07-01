import { GoogleGenAI } from '@google/genai';
import OpenAI from 'openai';

const gemini = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

const ollama = new OpenAI({
  baseURL: 'http://localhost:11434/v1',
  apiKey: 'ollama',
});

async function callGemini(prompt: string): Promise<string> {
  const response = await gemini.models.generateContent({
    model: 'gemini-2.0-flash',
    contents: prompt,
    config: {
      thinkingConfig: { thinkingBudget: 0 },
    },
  });
  return response.text ?? '';
}

async function callOllama(prompt: string): Promise<string> {
  const response = await ollama.chat.completions.create({
    model: 'llama3.2',
    messages: [{ role: 'user', content: prompt }],
  });
  return response.choices[0]?.message?.content ?? '';
}

export async function generateText(prompt: string): Promise<string> {
  try {
    return await callGemini(prompt);
  } catch (err) {
    console.warn('Gemini failed, falling back to Ollama:', (err as Error).message);
    return await callOllama(prompt);
  }
}
