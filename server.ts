import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-helium';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const ALLOWED_AGENT_IDS = new Set([
  'agen1',
  'agen2',
  'agen3',
  'agen4',
  'agen5',
]);

interface AgentStreamBody {
  agentId?: string;
  systemInstruction?: string;
  prompt?: string;
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw =
    err instanceof Error
      ? err.message
      : typeof err === 'string'
        ? err
        : 'Terjadi kesalahan saat menghubungi Gemini API.';

  const statusCode =
    typeof err === 'object' &&
    err !== null &&
    'status' in err &&
    typeof (err as { status?: unknown }).status === 'number'
      ? (err as { status: number }).status
      : 500;

  if (
    raw.includes('API_KEY_INVALID') ||
    raw.includes('PERMISSION_DENIED') ||
    statusCode === 403
  ) {
    return {
      status: 403,
      message:
        'Akses Gemini API ditolak. Periksa pengaturan kunci API Anda di panel Settings > Secrets, atau beralih sementara ke Endpoint Lokal (Ollama / llama-server).',
    };
  }

  if (raw.includes('RESOURCE_EXHAUSTED') || statusCode === 429) {
    return {
      status: 429,
      message:
        'Kuota Gemini API sedang penuh (429). Tunggu beberapa saat, periksa kuota di Settings > Secrets, atau gunakan Endpoint Lokal (Ollama / llama-server).',
    };
  }

  if (raw.includes('NOT_FOUND') || statusCode === 404) {
    return {
      status: 404,
      message: `Model "${GEMINI_MODEL}" tidak ditemukan di endpoint Gemini API.`,
    };
  }

  return {
    status: statusCode >= 400 && statusCode < 600 ? statusCode : 500,
    message: raw,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      hasGeminiKey: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 0),
      model: GEMINI_MODEL,
    });
  });

  app.post('/api/agent/stream', async (req, res) => {
    if (!process.env.GEMINI_API_KEY || !process.env.GEMINI_API_KEY.trim()) {
      res.status(503).json({
        error:
          'Kunci GEMINI_API_KEY belum tersedia di server. Periksa panel Settings > Secrets atau aktifkan mode Endpoint Lokal (Ollama / llama-server).',
      });
      return;
    }

    const body = (req.body ?? {}) as AgentStreamBody;
    const agentId = typeof body.agentId === 'string' ? body.agentId : '';
    const systemInstruction =
      typeof body.systemInstruction === 'string' ? body.systemInstruction.trim() : '';
    const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';

    if (!ALLOWED_AGENT_IDS.has(agentId)) {
      res.status(400).json({ error: 'ID agen tidak valid.' });
      return;
    }

    if (!systemInstruction || systemInstruction.length > 16000) {
      res.status(400).json({ error: 'Instruksi sistem agen tidak valid.' });
      return;
    }

    if (!prompt || prompt.length > 60000) {
      res.status(400).json({ error: 'Prompt tidak boleh kosong atau melebihi batas.' });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders();

    let clientClosed = false;
    req.on('close', () => {
      clientClosed = true;
    });

    const writeEvent = (payload: Record<string, unknown>) => {
      if (!clientClosed && !res.writableEnded) {
        res.write(`data: ${JSON.stringify(payload)}\n\n`);
      }
    };

    try {
      const stream = await ai.interactions.create({
        model: GEMINI_MODEL,
        input: prompt,
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: 'low',
        },
        stream: true,
        store: false,
      });

      for await (const event of stream) {
        if (clientClosed) {
          break;
        }
        if (event.event_type === 'step.delta' && event.delta.type === 'text') {
          if (event.delta.text) {
            writeEvent({ type: 'delta', text: event.delta.text });
          }
        }
      }

      writeEvent({ type: 'done' });
    } catch (err) {
      const formatted = formatGeminiError(err);
      writeEvent({
        type: 'error',
        status: formatted.status,
        error: formatted.message,
      });
    } finally {
      if (!res.writableEnded) {
        res.end();
      }
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  const distPath = path.resolve(__dirname, 'dist');

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distPath)) {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`GGUFForge server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
