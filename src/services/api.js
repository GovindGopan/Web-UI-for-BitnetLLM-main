// ─── Default generation parameters (mirrors llama.cpp defaults) ─────────────
export const DEFAULT_PARAMS = {
  n_predict: 800,
  temperature: 0.7,
  top_k: 40,
  top_p: 0.95,
  min_p: 0.05,
  repeat_penalty: 1.1,
  stop: ['</s>', '<|im_end|>', '<|eot_id|>'],
};

// ─── Fetch model info from /props ─────────────────────────────────────────────
export async function fetchModelInfo(apiUrl = 'http://localhost:8080') {
  const base = apiUrl.replace(/\/+$/, '');
  const resp = await fetch(`${base}/props`);
  if (!resp.ok) throw new Error(`/props returned ${resp.status}`);
  const data = await resp.json();
  return data?.default_generation_settings ?? data;
}

// ─── Build a flat prompt string from a messages array ─────────────────────────
// Uses a simple ChatML-style format compatible with most llama.cpp models.
export function buildPrompt(messages, systemPrompt = '') {
  let prompt = '';
  if (systemPrompt.trim()) {
    prompt += `<|im_start|>system\n${systemPrompt.trim()}<|im_end|>\n`;
  }
  for (const msg of messages) {
    const role = msg.role === 'assistant' ? 'assistant' : 'user';
    prompt += `<|im_start|>${role}\n${msg.content}<|im_end|>\n`;
  }
  prompt += '<|im_start|>assistant\n';
  return prompt;
}

// ─── Streaming completion generator ───────────────────────────────────────────
// Yields { content, stop, timings } chunks as they arrive via SSE.
// Pass `controller` (AbortController) to allow cancellation.
export async function* streamCompletion(messages, params = {}, config = {}) {
  const apiUrl = (config.apiUrl ?? 'http://localhost:8080').replace(/\/+$/, '');
  const systemPrompt = config.systemPrompt ?? '';
  const controller = config.controller ?? new AbortController();

  const prompt = buildPrompt(messages, systemPrompt);
  const body = {
    ...DEFAULT_PARAMS,
    ...params,
    prompt,
    stream: true,
  };

  let response;
  try {
    response = await fetch(`${apiUrl}/completion`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'text/event-stream',
        'Connection': 'keep-alive',
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (networkErr) {
    if (networkErr.name === 'AbortError') throw networkErr;
    throw new Error(`Network error – is the server running at ${apiUrl}? (${networkErr.message})`);
  }

  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw new Error(`Server returned HTTP ${response.status}: ${detail || response.statusText}`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let leftover = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const text = leftover + decoder.decode(value, { stream: true });
      const endsWithNewline = text.endsWith('\n');
      const lines = text.split('\n');

      if (!endsWithNewline) {
        leftover = lines.pop();
      } else {
        leftover = '';
      }

      for (const line of lines) {
        const match = /^(\S+):\s(.*)$/.exec(line);
        if (!match) continue;

        const [, key, raw] = match;

        if (key === 'error') {
          let err;
          try { err = JSON.parse(raw); } catch { err = { message: raw }; }
          if (err?.message?.includes('slot unavailable')) {
            throw new Error('All inference slots are busy – please wait and try again.');
          }
          console.error('llama.cpp error:', err);
          continue;
        }

        if (key === 'data') {
          let data;
          try { data = JSON.parse(raw); } catch { continue; }

          yield {
            content: data.content ?? '',
            stop: data.stop ?? false,
            timings: data.timings ?? null,
            generation_settings: data.generation_settings ?? null,
            slot_id: data.slot_id ?? data.id_slot,
          };

          if (data.stop) return;
        }
      }
    }
  } catch (e) {
    if (e.name !== 'AbortError') throw e;
  } finally {
    controller.abort();
  }
}
