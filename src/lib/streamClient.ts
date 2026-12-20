import type { AgentId, EndpointConfig } from '../types';

export interface ParsedAgentOutput {
  summary: string;
  displayText: string;
  files: { filename: string; content: string }[];
  activeStreamingFile?: string;
}

/**
 * Incrementally parses agent output containing:
 * RINGKASAN: ...
 * <<<FILE:name.ext>>>
 * ...content...
 * <<<END_FILE>>>
 */
export function parseAgentOutput(raw: string): ParsedAgentOutput {
  let working = raw;
  let summary = '';

  const summaryMatch = working.match(/^\s*(?:\*\*)?RINGKASAN:(?:\*\*)?\s*(.+?)(?:\r?\n|$)/i);
  if (summaryMatch) {
    summary = summaryMatch[1].trim();
    working = working.slice(summaryMatch[0].length);
  }

  const files: { filename: string; content: string }[] = [];
  let activeStreamingFile: string | undefined;

  const fileBlockRegex = /<<<FILE:([^>\n]+)>>>\r?\n([\s\S]*?)<<<END_FILE>>>/g;
  const cleanedParts: string[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = fileBlockRegex.exec(working)) !== null) {
    cleanedParts.push(working.slice(lastIndex, match.index));
    const filename = match[1].trim().replace(/^['"`]|['"`]$/g, '');
    let content = match[2].replace(/\r\n/g, '\n');
    // Strip accidental outer triple backticks if the model wrapped the file content
    const fencedMatch = content.match(/^\s*```[\w-]*\n([\s\S]*?)\n```\s*$/);
    if (fencedMatch) {
      content = fencedMatch[1];
    }
    if (filename && content.trim().length > 0) {
      files.push({ filename, content: content.trimEnd() + '\n' });
      cleanedParts.push(`\n*File tersimpan ke explorer: \`${filename}\`*\n`);
    }
    lastIndex = match.index + match[0].length;
  }

  const tail = working.slice(lastIndex);
  const partialFileMatch = tail.match(/<<<FILE:([^>\n]+)>>>(?:\r?\n([\s\S]*))?$/);
  if (partialFileMatch) {
    cleanedParts.push(tail.slice(0, partialFileMatch.index));
    const partialName = partialFileMatch[1].trim().replace(/^['"`]|['"`]$/g, '');
    activeStreamingFile = partialName || 'file';
    cleanedParts.push(`\n*Menulis \`${activeStreamingFile}\` ke Live File Explorer...*\n`);
  } else {
    cleanedParts.push(tail);
  }

  const displayText = cleanedParts.join('').replace(/\n{3,}/g, '\n\n').trim();

  return {
    summary,
    displayText,
    files,
    activeStreamingFile,
  };
}

export function normalizeLocalBaseUrl(input: string): string {
  const trimmed = input.trim().replace(/\/+$/, '');
  if (!trimmed) return 'http://localhost:11434/v1';
  return trimmed;
}

export function isValidHttpUrl(input: string): boolean {
  try {
    const parsed = new URL(input);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export interface StreamAgentParams {
  agentId: AgentId;
  systemInstruction: string;
  prompt: string;
  endpoint: EndpointConfig;
  signal: AbortSignal;
  onDelta: (fullText: string) => void;
}

export async function streamAgentResponse(params: StreamAgentParams): Promise<string> {
  const { agentId, systemInstruction, prompt, endpoint, signal, onDelta } = params;

  if (endpoint.provider === 'local') {
    const baseUrl = normalizeLocalBaseUrl(endpoint.localBaseUrl);
    if (!isValidHttpUrl(baseUrl)) {
      throw new Error(
        'URL Endpoint Lokal tidak valid. Gunakan awalan http:// atau https:// (contoh: http://localhost:11434/v1).'
      );
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (endpoint.localApiKey.trim()) {
      headers.Authorization = `Bearer ${endpoint.localApiKey.trim()}`;
    }

    const chatUrl = baseUrl.endsWith('/chat/completions')
      ? baseUrl
      : `${baseUrl}/chat/completions`;

    let response: Response;
    try {
      response = await fetch(chatUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          model: endpoint.localModel.trim() || 'qwen2.5-coder:7b',
          messages: [
            { role: 'system', content: systemInstruction },
            { role: 'user', content: prompt },
          ],
          stream: true,
        }),
        signal,
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        throw err;
      }
      throw new Error(
        `Tidak dapat terhubung ke Endpoint Lokal (${chatUrl}). Pastikan Ollama / llama-server berjalan dan mengizinkan CORS dari browser (mis. OLLAMA_ORIGINS="*" ollama serve).`
      );
    }

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      throw new Error(
        `Endpoint Lokal merespons HTTP ${response.status}: ${errText.slice(0, 240) || response.statusText}`
      );
    }

    return readOpenAiStream(response, onDelta);
  }

  // Gemini API via server-side Express proxy
  const response = await fetch('/api/agent/stream', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      agentId,
      systemInstruction,
      prompt,
    }),
    signal,
  });

  if (!response.ok) {
    let errMsg = `Server mengembalikan HTTP ${response.status}.`;
    try {
      const json = (await response.json()) as { error?: string };
      if (json.error) errMsg = json.error;
    } catch {
      // ignore non-json error body
    }
    throw new Error(errMsg);
  }

  const reader = response.body?.getReader();
  if (!reader) {
    throw new Error('Browser tidak mendukung pembacaan streaming SSE.');
  }

  const decoder = new TextDecoder();
  let buffer = '';
  let fullText = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith('data:')) continue;
      const jsonPart = trimmed.slice(5).trim();
      if (!jsonPart) continue;
      try {
        const evt = JSON.parse(jsonPart) as {
          type?: string;
          text?: string;
          error?: string;
        };
        if (evt.type === 'delta' && typeof evt.text === 'string') {
          fullText += evt.text;
          onDelta(fullText);
        } else if (evt.type === 'error') {
          throw new Error(evt.error || 'Terjadi error dari Gemini API.');
        }
      } catch (e) {
        if (e instanceof Error && !e.message.includes('JSON')) {
          throw e;
        }
      }
    }
  }

  return fullText;
}

async function readOpenAiStream(
  response: Response,
  onDelta: (fullText: string) => void
): Promise<string> {
  const reader = response.body?.getReader();
  if (!reader) {
    const json = (await response.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const text = json.choices?.[0]?.message?.content ?? '';
    onDelta(text);
    return text;
  }

  const decoder = new TextDecoder();
  let buffer = '';
  let fullText = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith('data:')) continue;
      const payload = trimmed.slice(5).trim();
      if (!payload || payload === '[DONE]') continue;
      try {
        const parsed = JSON.parse(payload) as {
          choices?: { delta?: { content?: string }; message?: { content?: string } }[];
        };
        const delta =
          parsed.choices?.[0]?.delta?.content ??
          parsed.choices?.[0]?.message?.content ??
          '';
        if (delta) {
          fullText += delta;
          onDelta(fullText);
        }
      } catch {
        // Ignore partial chunk JSON parse warnings
      }
    }
  }

  return fullText;
}

export async function testLocalEndpoint(endpoint: EndpointConfig): Promise<{
  ok: boolean;
  message: string;
  models: string[];
}> {
  const baseUrl = normalizeLocalBaseUrl(endpoint.localBaseUrl);
  if (!isValidHttpUrl(baseUrl)) {
    return {
      ok: false,
      message: 'URL harus dimulai dengan http:// atau https://',
      models: [],
    };
  }

  const headers: Record<string, string> = {};
  if (endpoint.localApiKey.trim()) {
    headers.Authorization = `Bearer ${endpoint.localApiKey.trim()}`;
  }

  const modelsUrl = `${baseUrl}/models`;
  try {
    const res = await fetch(modelsUrl, { headers, signal: AbortSignal.timeout(5000) });
    if (!res.ok) {
      return {
        ok: false,
        message: `Endpoint merespons HTTP ${res.status} pada ${modelsUrl}.`,
        models: [],
      };
    }
    const data = (await res.json()) as { data?: { id?: string }[] };
    const models = (data.data ?? [])
      .map((item) => item.id)
      .filter((id): id is string => typeof id === 'string');
    return {
      ok: true,
      message:
        models.length > 0
          ? `Terhubung! Ditemukan ${models.length} model lokal.`
          : 'Terhubung ke endpoint lokal.',
      models,
    };
  } catch {
    return {
      ok: false,
      message: `Gagal terhubung ke ${modelsUrl}. Pastikan server lokal aktif dan CORS diizinkan.`,
      models: [],
    };
  }
}
