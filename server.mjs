import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { askGemini, defaultModel, validTurn } from './local-web/gemini.js';

const assets = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/interview.js', ['interview.js', 'text/javascript; charset=utf-8']],
  ['/gemini.js', ['gemini.js', 'text/javascript; charset=utf-8']],
]);
function json(response, status, data) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  response.end(JSON.stringify(data));
}

async function getPayload(request) {
  const parts = [];
  let bytes = 0;
  for await (const chunk of request) {
    bytes += chunk.length;
    if (bytes > 60000) return null;
    parts.push(chunk);
  }
  try {
    const body = JSON.parse(Buffer.concat(parts).toString('utf8'));
    return validTurn(body?.stage, body?.messages) ? body : null;
  } catch {
    return null;
  }
}

export function createInterviewServer({ apiKey, model = defaultModel, fetchModel = fetch } = {}) {
  return createServer(async (request, response) => {
    if (request.method === 'GET' && request.url === '/api/status') {
      json(response, 200, { configured: Boolean(apiKey) });
      return;
    }
    const asset = assets.get(request.url);
    if (request.method === 'GET' && asset) {
      const [file, type] = asset;
      response.writeHead(200, { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff' });
      response.end(await readFile(new URL("local-web/" + file, import.meta.url)));
      return;
    }
    if (request.method !== 'POST' || request.url !== '/api/interview') {
      json(response, 404, { error: 'Page not found.' });
      return;
    }
    const body = await getPayload(request);
    if (!body) {
      json(response, 400, { error: 'The interview response format is invalid.' });
      return;
    }
    if (!apiKey) {
      json(response, 503, { error: 'The interview model is unavailable. The server needs a Gemini API key.' });
      return;
    }
    try {
      const text = await askGemini({ ...body, apiKey, model, fetchModel });
      json(response, 200, { text });
    } catch (error) {
      const message = error.message?.startsWith('Gemini') || error.message?.startsWith('The configured')
        ? error.message
        : 'Gemini could not reply. Your answer is still in the form so you can retry.';
      json(response, 502, { error: message });
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  createInterviewServer({ apiKey: process.env.GEMINI_API_KEY, model: process.env.GEMINI_MODEL })
    .listen(Number(process.env.PORT ?? 8780), process.env.BIND_ADDRESS ?? '127.0.0.1',
      () => console.log('Interview server started.'));
}
