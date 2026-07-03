import { Request, Response } from 'express';
import { promises as fs } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const LOGS_PATH = path.join(__dirname, '../logs/audit-logs.json');

export const getLogs = async (_req: Request, res: Response): Promise<void> => {
  try {
    const raw = await fs.readFile(LOGS_PATH, 'utf-8');
    const logs = JSON.parse(raw);
    res.status(200).json(logs);
  } catch {
    res.status(200).json([]);
  }
};
