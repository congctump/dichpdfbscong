import type { IncomingMessage, ServerResponse } from 'node:http';

type VercelRequest = IncomingMessage & {
  body?: unknown;
  query?: Record<string, string | string[] | undefined>;
};

const ALLOWED_MULTIMODAL_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'text/html',
  'text/plain'
]);

const VALID_MODELS = new Set([
  'gemini-helium',
  'gemini-3.5-flash-lite'
]);

function getGeminiApiKey(): string {
  return (process.env['GEMINI_API_KEY'] || '')
    .trim()
    .replace(/^["']|["']$/g, '')
    .trim();
}

function resolveModel(requested?: unknown): string {
  const raw = typeof requested === 'string' ? requested.trim() : '';
  if (VALID_MODELS.has(raw)) {
    return raw;
  }
  switch (raw) {
    case 'gemini-flash-lite-latest':
      return 'gemini-3.5-flash-lite';
    case 'gemini-3.6-flash-high':
    case 'gemini-3.6-flash':
    case 'gemini-flash-latest':
    case 'gemini-pro-latest':
    case 'gemini-2.5-flash':
    case 'gemini-2.5-pro':
    default:
      return 'gemini-helium';
  }
}

function stripBase64Prefix(raw: string): string {
  const idx = raw.indexOf(',');
  return idx !== -1 && raw.slice(0, idx).includes(';base64') ? raw.slice(idx + 1) : raw;
}

function estimateTokens(data: string, mimeType: string): number {
  if (mimeType === 'text/html' || mimeType === 'text/plain') {
    return Math.max(1, Math.ceil(data.length / 3.5));
  }
  const rawBytes = (data.length * 3) / 4;
  return Math.max(1, Math.ceil(rawBytes / 4));
}

function isHtmlIncomplete(html: string): boolean {
  if (!html || html.length < 50) return false;
  const trimmed = html.trim();
  if (/<[a-z!/][^>]*$/i.test(trimmed)) {
    return true;
  }
  const hasHtmlOpen = /<html/i.test(trimmed) || /<!DOCTYPE/i.test(trimmed) || /<body/i.test(trimmed);
  const hasHtmlClose = /<\/html\s*>/i.test(trimmed) || /<\/body\s*>/i.test(trimmed);
  return hasHtmlOpen && !hasHtmlClose;
}

function mergeContinuationHtml(existingHtml: string, continuationChunk: string): string {
  if (!continuationChunk) return existingHtml;
  let chunk = continuationChunk.trim();

  const codeBlockMatch = chunk.match(/^```(?:html|xml)?\s*\n?([\s\S]*?)(?:\n?```)?$/i);
  if (codeBlockMatch?.[1]) {
    chunk = codeBlockMatch[1].trim();
  } else {
    const innerMatch = chunk.match(/```(?:html|xml)?\s*\n?([\s\S]*?)(?:\n?```|$)/i);
    if (innerMatch?.[1]) {
      chunk = innerMatch[1].trim();
    }
  }

  const bodyMatch = chunk.match(/<body[^>]*>([\s\S]*)/i);
  if (bodyMatch?.[1]) {
    chunk = bodyMatch[1].trim();
  }

  const base = existingHtml
    .replace(/<\/body\s*>[\s\S]*<\/html\s*>/gi, '')
    .replace(/<\/html\s*>/gi, '')
    .replace(/<\/body\s*>/gi, '')
    .trimEnd();

  return `${base}\n${chunk}`;
}

function extractErrorMessage(err: unknown, depth = 0): string {
  if (depth > 3 || err === null || err === undefined) return '';
  if (typeof err === 'string') {
    const trimmed = err.trim();
    return trimmed === '[object Object]' ? '' : trimmed;
  }
  if (err instanceof Error) {
    const msg = extractErrorMessage(err.message, depth + 1);
    const errWithMeta = err as Error & { status?: unknown; statusCode?: unknown; code?: unknown; error?: unknown; cause?: unknown };
    const meta = errWithMeta.status ?? errWithMeta.statusCode ?? errWithMeta.code;
    const nested = extractErrorMessage(errWithMeta.error, depth + 1) || extractErrorMessage(errWithMeta.cause, depth + 1);
    const core = msg || nested;
    if (core) {
      if (meta !== undefined && meta !== null && String(meta) && !core.includes(String(meta))) {
        return `[${String(meta)}] ${core}`;
      }
      return core;
    }
    return err.name || '';
  }
  if (typeof err === 'object') {
    const obj = err as Record<string, unknown>;
    const code = obj['code'] ?? obj['statusCode'] ?? obj['status'];
    const msg =
      extractErrorMessage(obj['message'], depth + 1) ||
      extractErrorMessage(obj['error'], depth + 1) ||
      extractErrorMessage(obj['detail'], depth + 1) ||
      extractErrorMessage(obj['statusText'], depth + 1);
    if (msg) {
      if (code !== undefined && code !== null && String(code) && !msg.includes(String(code))) {
        return `[${String(code)}] ${msg}`;
      }
      return msg;
    }
    try {
      const json = JSON.stringify(obj);
      if (json && json !== '{}') {
        return json.slice(0, 400);
      }
    } catch {
      return '';
    }
  }
  return String(err);
}

function getErrorStatusAndMessage(err: unknown): { status: number; message: string } {
  const rawMessage = extractErrorMessage(err) || 'Lỗi không xác định từ máy chủ Gemini.';
  if (/GEMINI_API_KEY|API_KEY_INVALID|API key not valid/i.test(rawMessage)) {
    return { status: 400, message: rawMessage };
  }
  if (/PERMISSION_DENIED|\b403\b/i.test(rawMessage)) {
    return { status: 403, message: rawMessage };
  }
  if (/RESOURCE_EXHAUSTED|\b429\b|quota|rate limit/i.test(rawMessage)) {
    return { status: 429, message: rawMessage };
  }
  if (/NOT_FOUND|\b404\b/i.test(rawMessage)) {
    return { status: 404, message: rawMessage };
  }
  return { status: 500, message: rawMessage };
}

function sendJson(res: ServerResponse, statusCode: number, payload: unknown): void {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end(JSON.stringify(payload));
}

function resolvePathname(req: VercelRequest): string {
  const parsedUrl = new URL(req.url || '/', 'http://localhost');
  if (parsedUrl.pathname.startsWith('/api/gemini/')) {
    return parsedUrl.pathname.replace(/\/+$/, '');
  }

  const routeParam = parsedUrl.searchParams.get('__route') ?? (typeof req.query?.['__route'] === 'string' ? req.query['__route'] : '');
  if (routeParam) {
    return `/api/${routeParam.replace(/^\/+/, '').replace(/\/+$/, '')}`;
  }

  const headerCandidates = [
    req.headers['x-vercel-original-url'],
    req.headers['x-forwarded-uri'],
    req.headers['x-invoke-path'],
    req.headers['x-matched-path']
  ];
  for (const h of headerCandidates) {
    const val = Array.isArray(h) ? h[0] : h;
    if (typeof val === 'string' && val.includes('/api/gemini/')) {
      return new URL(val, 'http://localhost').pathname.replace(/\/+$/, '');
    }
  }

  return parsedUrl.pathname.replace(/\/+$/, '');
}

async function readJsonBody(req: VercelRequest): Promise<Record<string, unknown>> {
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
      return req.body as Record<string, unknown>;
    }
    const str = Buffer.isBuffer(req.body) ? req.body.toString('utf-8') : String(req.body);
    if (!str.trim()) return {};
    return JSON.parse(str) as Record<string, unknown>;
  }

  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const raw = Buffer.concat(chunks).toString('utf-8').trim();
  if (!raw) return {};
  return JSON.parse(raw) as Record<string, unknown>;
}

interface IncomingInputPart {
  type?: string;
  text?: string;
  data?: string;
  mimeType?: string;
  mime_type?: string;
}

interface GenAiClientLike {
  interactions: {
    create: (payload: Record<string, unknown>) => Promise<{ output_text?: string; steps?: unknown[] }>;
  };
  models: {
    countTokens: (payload: Record<string, unknown>) => Promise<{ totalTokens?: number }>;
  };
}

type GenAiConstructor = new (opts: { apiKey: string; httpOptions?: { headers?: Record<string, string> } }) => GenAiClientLike;

async function createAiClient(): Promise<GenAiClientLike> {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    throw new Error('Máy chủ Vercel chưa được cấu hình GEMINI_API_KEY. Hãy thêm vào Settings > Environment Variables rồi Redeploy.');
  }
  const mod = (await import('@google/genai')) as unknown as {
    GoogleGenAI?: GenAiConstructor;
    default?: {
      GoogleGenAI?: GenAiConstructor;
    };
  };
  const GoogleGenAICtor = mod.GoogleGenAI ?? mod.default?.GoogleGenAI;
  if (typeof GoogleGenAICtor !== 'function') {
    throw new Error('Không khởi tạo được thư viện @google/genai trên Vercel.');
  }
  return new GoogleGenAICtor({
    apiKey,
    httpOptions: {
      headers: { 'User-Agent': 'aistudio-build' }
    }
  });
}

export default async function handler(req: VercelRequest, res: ServerResponse): Promise<void> {
  try {
    const method = (req.method || 'GET').toUpperCase();
    const pathname = resolvePathname(req);

    if (method === 'OPTIONS') {
      res.statusCode = 204;
      res.end();
      return;
    }

    if (pathname === '/api/gemini/status' && method === 'GET') {
      sendJson(res, 200, {
        configured: Boolean(getGeminiApiKey()),
        authRequired: false
      });
      return;
    }

    if (pathname === '/api/gemini/test' && method === 'POST') {
      const startTime = Date.now();
      try {
        const ai = await createAiClient();
        const interaction = await ai.interactions.create({
          model: 'gemini-3.5-flash-lite',
          input: 'Reply with OK.',
          store: false
        });
        const elapsed = ((Date.now() - startTime) / 1000).toFixed(2);
        const reply = (interaction.output_text || 'OK').trim().slice(0, 40);
        sendJson(res, 200, {
          success: true,
          message: `Kết nối thành công tới Google Gemini API (${elapsed}s)! Phản hồi: "${reply}"`
        });
      } catch (err) {
        const { message } = getErrorStatusAndMessage(err);
        sendJson(res, 200, {
          success: false,
          error: message,
          message: `Lỗi kết nối Google Gemini API: ${message}`
        });
      }
      return;
    }

    if (pathname === '/api/gemini/count-tokens' && method === 'POST') {
      const body = await readJsonBody(req);
      const rawData = typeof body['data'] === 'string' ? body['data'] : '';
      const mimeType = typeof body['mimeType'] === 'string' ? body['mimeType'] : 'text/plain';

      if (!rawData) {
        sendJson(res, 400, { error: 'Thiếu dữ liệu cần đếm token.' });
        return;
      }

      const safeMime = ALLOWED_MULTIMODAL_MIME_TYPES.has(mimeType) ? mimeType : 'text/plain';

      try {
        const ai = await createAiClient();
        const cleanData = safeMime === 'text/html' || safeMime === 'text/plain'
          ? rawData
          : stripBase64Prefix(rawData);
        const contentParts = safeMime === 'text/html' || safeMime === 'text/plain'
          ? [{ text: cleanData }]
          : [{ inlineData: { data: cleanData, mimeType: safeMime } }];
        const result = await ai.models.countTokens({
          model: 'gemini-2.5-flash',
          contents: [{ parts: contentParts }]
        });
        sendJson(res, 200, { totalTokens: result.totalTokens || estimateTokens(rawData, safeMime) });
      } catch {
        sendJson(res, 200, { totalTokens: estimateTokens(rawData, safeMime) });
      }
      return;
    }

    if (pathname === '/api/gemini/generate' && method === 'POST') {
      const body = await readJsonBody(req);
      if (!body || typeof body !== 'object') {
        sendJson(res, 400, { error: 'Yêu cầu không hợp lệ.' });
        return;
      }

      const rawParts = Array.isArray(body['parts']) ? (body['parts'] as IncomingInputPart[]) : [];
      if (rawParts.length === 0) {
        sendJson(res, 400, { error: 'Thiếu nội dung đầu vào (parts).' });
        return;
      }

      const model = resolveModel(body['model']);
      const systemInstruction = typeof body['systemInstruction'] === 'string' && body['systemInstruction'].trim()
        ? body['systemInstruction']
        : undefined;
      const useGoogleSearch = Boolean(body['useGoogleSearch']);
      const checkIncompleteHtml = Boolean(body['checkIncompleteHtml']);
      const maxRoundsRaw = typeof body['maxRounds'] === 'number' && Number.isFinite(body['maxRounds'])
        ? Math.floor(body['maxRounds'])
        : 1;
      const maxRounds = Math.max(1, Math.min(8, maxRoundsRaw));
      const continuationInstruction = typeof body['continuationInstruction'] === 'string'
        ? body['continuationInstruction']
        : 'Hãy viết tiếp chính xác từ vị trí bị dừng cho đến hết toàn bộ tài liệu gốc. KHÔNG lặp lại phần đã viết.';

      const responseFormat = body['responseFormat'] && typeof body['responseFormat'] === 'object'
        ? (body['responseFormat'] as Record<string, unknown>)
        : undefined;

      const ai = await createAiClient();

      const contentBlocks: Record<string, unknown>[] = [];
      for (const part of rawParts) {
        if (!part || typeof part !== 'object') continue;
        if (part.type === 'text' && typeof part.text === 'string') {
          contentBlocks.push({ type: 'text', text: part.text });
        } else if ((part.type === 'image' || part.type === 'document' || part.type === 'inlineData') && typeof part.data === 'string') {
          const mime = (part.mime_type || part.mimeType || '').trim();
          if (!ALLOWED_MULTIMODAL_MIME_TYPES.has(mime)) {
            sendJson(res, 400, { error: `Định dạng tệp không được hỗ trợ: ${mime || 'unknown'}` });
            return;
          }
          const cleanData = stripBase64Prefix(part.data);
          if (mime === 'text/html' || mime === 'text/plain') {
            let decodedText = cleanData;
            try {
              decodedText = Buffer.from(cleanData, 'base64').toString('utf-8');
            } catch {
              decodedText = cleanData;
            }
            contentBlocks.push({ type: 'text', text: decodedText });
          } else if (mime.startsWith('image/')) {
            contentBlocks.push({ type: 'image', mime_type: mime, data: cleanData });
          } else {
            contentBlocks.push({ type: 'document', mime_type: mime, data: cleanData });
          }
        }
      }

      if (contentBlocks.length === 0) {
        sendJson(res, 400, { error: 'Không có khối nội dung hợp lệ để gửi tới Gemini.' });
        return;
      }

      let accumulatedText = '';
      let conversationInput: unknown = contentBlocks;

      for (let round = 1; round <= maxRounds; round++) {
        const requestPayload: Record<string, unknown> = {
          model,
          input: conversationInput,
          store: false,
          stream: false
        };
        if (systemInstruction) {
          requestPayload['system_instruction'] = systemInstruction;
        }
        if (useGoogleSearch) {
          requestPayload['tools'] = [{ type: 'google_search' }];
        }
        if (responseFormat) {
          requestPayload['response_format'] = responseFormat;
        }

        const interaction = await ai.interactions.create(requestPayload);
        const chunkText = interaction.output_text || '';
        if (!chunkText && round === 1) {
          sendJson(res, 502, {
            error: 'Gemini không trả về kết quả (có thể do lỗi hệ thống hoặc bộ lọc). Vui lòng thử lại.'
          });
          return;
        }

        if (round === 1) {
          accumulatedText = chunkText;
        } else {
          accumulatedText = mergeContinuationHtml(accumulatedText, chunkText);
        }

        const shouldContinue =
          maxRounds > 1 &&
          round < maxRounds &&
          checkIncompleteHtml &&
          isHtmlIncomplete(accumulatedText);

        if (!shouldContinue) {
          break;
        }

        const priorTurns: Record<string, unknown>[] = Array.isArray(conversationInput) &&
          (conversationInput[0] as Record<string, unknown> | undefined)?.['type'] === 'user_input'
          ? [...(conversationInput as Record<string, unknown>[])]
          : [{ type: 'user_input', content: contentBlocks }];

        const prevSteps = Array.isArray(interaction.steps) ? (interaction.steps as unknown as Record<string, unknown>[]) : [];
        const snippetTail = chunkText.slice(-80).replace(/\n/g, ' ');
        priorTurns.push(...prevSteps);
        priorTurns.push({
          type: 'user_input',
          content: [{ type: 'text', text: `${continuationInstruction}\n(Vị trí dừng gần nhất: "...${snippetTail}...")` }]
        });
        conversationInput = priorTurns;
      }

      sendJson(res, 200, { text: accumulatedText });
      return;
    }

    sendJson(res, 404, {
      success: false,
      error: `Không tìm thấy API route: ${method} ${pathname}`,
      message: `Không tìm thấy API route: ${method} ${pathname}`
    });
  } catch (err) {
    const { status, message } = getErrorStatusAndMessage(err);
    sendJson(res, status, {
      success: false,
      error: message,
      message: `Lỗi kết nối Google Gemini API: ${message}`
    });
  }
}
