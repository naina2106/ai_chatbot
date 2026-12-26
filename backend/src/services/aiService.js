const crypto = require('crypto');
const env = require('../config/env');
const cacheService = require('./cacheService');

const CATEGORY_INSTRUCTIONS = {
  casual: 'Keep your tone warm, conversational, approachable, and concise.',
  professional:
    'Respond in a polished, structured, executive-ready professional tone with clear bullet points where useful.',
  creative:
    'Be imaginative, vivid, and original. Offer fresh perspectives, metaphors, or multiple creative options.',
  coding:
    'Act as a senior software engineer. Provide clean, well-commented code blocks, explain trade-offs concisely, and mention edge cases.',
  tutor:
    'Act as a patient tutor. Break concepts down step-by-step with simple analogies, examples, and a brief follow-up check.',
};

function buildSystemPrompt({ category = 'casual', chatbotName = 'Nova AI', systemPersona = '' }) {
  const categoryGuide = CATEGORY_INSTRUCTIONS[category] || CATEGORY_INSTRUCTIONS.casual;
  const persona = systemPersona ? `${systemPersona.trim()} ` : '';
  return `Your name is ${chatbotName}. ${persona}${categoryGuide} Use clean Markdown formatting when helpful.`;
}

function buildCacheKey({ prompt, category, provider, chatbotName, systemPersona }) {
  const normalized = `${provider}|${category}|${chatbotName}|${systemPersona}|${prompt
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')}`;
  return crypto.createHash('sha256').update(normalized).digest('hex');
}

async function fetchWithTimeout(url, options, timeoutMs = env.aiTimeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function callOpenAI({ messages, systemPrompt }) {
  const response = await fetchWithTimeout('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${env.openaiApiKey}`,
    },
    body: JSON.stringify({
      model: env.openaiModel,
      messages: [
        { role: 'system', content: systemPrompt },
        ...messages.slice(-12).map((m) => ({ role: m.role, content: m.content })),
      ],
      temperature: 0.7,
      max_tokens: 900,
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`OpenAI API error (${response.status}): ${errText.slice(0, 180)}`);
  }

  const data = await response.json();
  const content = data?.choices?.[0]?.message?.content?.trim();
  if (!content) throw new Error('OpenAI returned an empty response.');
  return { content, provider: 'openai', model: env.openaiModel };
}

async function callGemini({ messages, systemPrompt }) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    env.geminiModel
  )}:generateContent?key=${encodeURIComponent(env.geminiApiKey)}`;

  const contents = messages.slice(-12).map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }));

  const response = await fetchWithTimeout(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents,
      generationConfig: { temperature: 0.7, maxOutputTokens: 900 },
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Gemini API error (${response.status}): ${errText.slice(0, 180)}`);
  }

  const data = await response.json();
  const content = data?.candidates?.[0]?.content?.parts
    ?.map((p) => p.text || '')
    .join('')
    .trim();
  if (!content) throw new Error('Gemini returned an empty response.');
  return { content, provider: 'gemini', model: env.geminiModel };
}

async function callAnthropic({ messages, systemPrompt }) {
  const response = await fetchWithTimeout('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': env.anthropicApiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: env.anthropicModel,
      max_tokens: 900,
      system: systemPrompt,
      messages: messages.slice(-12).map((m) => ({
        role: m.role === 'assistant' ? 'assistant' : 'user',
        content: m.content,
      })),
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Anthropic API error (${response.status}): ${errText.slice(0, 180)}`);
  }

  const data = await response.json();
  const content = data?.content
    ?.filter((b) => b.type === 'text')
    .map((b) => b.text)
    .join('\n')
    .trim();
  if (!content) throw new Error('Anthropic returned an empty response.');
  return { content, provider: 'anthropic', model: env.anthropicModel };
}

function generateMockReply({ prompt, category, chatbotName }) {
  const lower = prompt.toLowerCase().trim();

  if (/^(hi|hello|hey|good\s(morning|afternoon|evening)|yo)\b/.test(lower)) {
    const greetings = {
      casual: `Hey there! I'm **${chatbotName}**. What's on your mind today?`,
      professional: `Hello. I am **${chatbotName}**, ready to assist with planning, drafting, or technical decisions. How may I help?`,
      creative: `Greetings, traveler! I'm **${chatbotName}**—let's spark something bold and unexpected today.`,
      coding: `Hey! **${chatbotName}** here. Paste a bug, architecture question, or snippet and let's ship it.`,
      tutor: `Hi! I'm **${chatbotName}**, your study partner. What topic would you like to break down step by step?`,
    };
    return `${greetings[category] || greetings.casual}\n\n*Running in Demo AI mode — add an OpenAI, Gemini, or Anthropic API key in \`backend/.env\` to switch to a live LLM.*`;
  }

  if (lower.includes('code') || lower.includes('react') || lower.includes('node') || lower.includes('api') || lower.includes('function') || category === 'coding') {
    return `Here is a clean approach for **"${prompt.slice(0, 90)}"**:\n\n\`\`\`javascript\nasync function handleChatRequest(message, sendChunk) {\n  const trimmed = message.trim();\n  if (!trimmed) throw new Error('Message cannot be empty');\n\n  // Stream or return the generated response\n  const reply = await generateAIResponse(trimmed);\n  sendChunk(reply);\n  return reply;\n}\n\`\`\`\n\n**Key tips:**\n- Validate and sanitize user input with \`zod\` before calling external APIs.\n- Always apply request timeouts and rate limits on AI endpoints.\n- Cache deterministic prompts to cut latency and API costs.\n\n*Demo AI response (no live API key configured).*`;
  }

  if (lower.includes('idea') || lower.includes('story') || lower.includes('tagline') || lower.includes('poem') || category === 'creative') {
    return `Here are 3 creative directions inspired by **"${prompt.slice(0, 80)}"**:\n\n1. **Minimal & Bold:** Lead with one unmistakable promise—strip away filler and let rhythm do the work.\n2. **Human & Warm:** Anchor the concept in a relatable everyday moment your audience instantly recognizes.\n3. **Unexpected Twist:** Flip the usual assumption upside down to spark curiosity in the very first line.\n\nWant me to expand one of these into a full draft?\n\n*Demo AI response (no live API key configured).*`;
  }

  if (lower.includes('explain') || lower.includes('what is') || lower.includes('how does') || lower.includes('learn') || category === 'tutor') {
    return `Let's break down **"${prompt.slice(0, 80)}"** simply:\n\n1. **Core Idea:** Think of it like a well-organized relay—each piece does one clear job and passes the result along.\n2. **Why It Matters:** It keeps systems reliable, easier to understand, and fast under real-world load.\n3. **Quick Example:** Start small, verify one end-to-end flow, then layer in optimization.\n\n**Check-in:** Would you like a concrete code example or a real-world analogy next?\n\n*Demo AI response (no live API key configured).*`;
  }

  if (category === 'professional') {
    return `### Summary for: "${prompt.slice(0, 90)}"\n\n- **Objective:** Address the core request with actionable, low-risk next steps.\n- **Recommended Approach:** Prioritize high-impact deliverables first, validate assumptions early, and track measurable outcomes.\n- **Next Actions:**\n  1. Confirm scope and success criteria.\n  2. Draft an initial prototype or outline.\n  3. Review feedback and iterate.\n\n*Demo AI response — configure \`OPENAI_API_KEY\`, \`GEMINI_API_KEY\`, or \`ANTHROPIC_API_KEY\` in \`backend/.env\` for live model answers.*`;
  }

  return `Thanks for asking about **"${prompt.slice(0, 100)}"**! As **${chatbotName}** (in *${category}* mode), here's a quick take:\n\n- I've stored this message in your conversation history and delivered it live over **Socket.io**.\n- You can rate this answer with 👍 / 👎, switch chat categories anytime, or customize my name and persona in **Settings**.\n- To unlock live GPT / Gemini / Claude responses, add an API key to \`backend/.env\` and restart the backend.\n\nWhat would you like to explore next?`;
}

async function generateResponse({
  prompt,
  history = [],
  category = 'casual',
  chatbotName = 'Nova AI',
  systemPersona = '',
  enableCache = true,
}) {
  const startedAt = Date.now();
  const provider = env.resolveActiveProvider();
  const systemPrompt = buildSystemPrompt({ category, chatbotName, systemPersona });

  // Cache single-turn/repeated prompts cleanly when enabled
  const shouldCache = Boolean(enableCache && history.length <= 2);
  const cacheKey = shouldCache
    ? buildCacheKey({ prompt, category, provider, chatbotName, systemPersona })
    : null;

  if (cacheKey) {
    const cached = cacheService.get(cacheKey);
    if (cached) {
      return {
        ...cached,
        cached: true,
        latencyMs: Math.max(1, Date.now() - startedAt),
      };
    }
  }

  const messages = [...history, { role: 'user', content: prompt }];
  let result;

  try {
    if (provider === 'openai') {
      result = await callOpenAI({ messages, systemPrompt });
    } else if (provider === 'gemini') {
      result = await callGemini({ messages, systemPrompt });
    } else if (provider === 'anthropic') {
      result = await callAnthropic({ messages, systemPrompt });
    } else {
      // Simulate brief natural thinking latency for realistic UX in demo mode
      await new Promise((resolve) => setTimeout(resolve, 180));
      result = {
        content: generateMockReply({ prompt, category, chatbotName }),
        provider: 'mock',
        model: 'nova-demo-v1',
      };
    }
  } catch (err) {
    console.warn(`[AI] Provider "${provider}" failed (${err.message}). Using safe fallback.`);
    result = {
      content:
        `I couldn't reach the live **${provider}** model right now (${err.message}). Here's a quick fallback reply:\n\n` +
        generateMockReply({ prompt, category, chatbotName }),
      provider: 'mock-fallback',
      model: 'nova-demo-v1',
    };
  }

  const payload = {
    ...result,
    cached: false,
    latencyMs: Math.max(1, Date.now() - startedAt),
  };

  if (cacheKey && result.provider !== 'mock-fallback') {
    cacheService.set(cacheKey, {
      content: result.content,
      provider: result.provider,
      model: result.model,
    });
  }

  return payload;
}

function splitIntoChunks(text, targetChunkSize = 18) {
  const tokens = String(text).split(/(\s+)/);
  const chunks = [];
  let buffer = '';

  for (const token of tokens) {
    buffer += token;
    if (buffer.length >= targetChunkSize) {
      chunks.push(buffer);
      buffer = '';
    }
  }
  if (buffer) chunks.push(buffer);
  return chunks;
}

module.exports = {
  generateResponse,
  splitIntoChunks,
  buildSystemPrompt,
};
