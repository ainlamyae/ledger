// One chat call for every AI feature, sent to whichever provider AI_PROVIDER names.
// Each provider's key and models live in Settings, never in the code:
// <PROVIDER>_MODELS is JSON, e.g. {"text": "openai/gpt-oss-120b"}.
const AI_PROVIDERS = {
  groq: {
    name: 'Groq',
    url: 'https://api.groq.com/openai/v1/chat/completions',
    keySetting: 'GROQ_API_KEY',
    modelsSetting: 'GROQ_MODELS',
  },
  openrouter: {
    name: 'OpenRouter',
    url: 'https://openrouter.ai/api/v1/chat/completions',
    keySetting: 'OPENROUTER_API_KEY',
    modelsSetting: 'OPENROUTER_MODELS',
    // Optional attribution OpenRouter shows on its dashboard.
    headers: () => ({ 'HTTP-Referer': location.origin, 'X-Title': 'Ledger' }),
  },
};

function aiProvider() {
  const id = getSettingString('AI_PROVIDER', 'groq').trim().toLowerCase();
  const provider = AI_PROVIDERS[id];
  if (!provider) throw new Error(`AI_PROVIDER must be ${Object.keys(AI_PROVIDERS).join(' or ')}, not "${id}".`);
  return provider;
}

// `role` is a key of the provider's models JSON: "text".
function aiModel(provider, role) {
  const raw = getSettingString(provider.modelsSetting, null);
  const example = `{"text": "<model id>"}`;
  if (!raw) throw new Error(`Add your ${provider.name} model in Settings → AI & Keys first.`);
  let models;
  try { models = JSON.parse(raw); } catch { throw new Error(`${provider.modelsSetting} isn't valid JSON, e.g. ${example}.`); }
  if (!models?.[role]) throw new Error(`${provider.modelsSetting} has no "${role}" model: add it in Settings → AI & Keys.`);
  return models[role];
}

// POSTs one chat completion and returns { content, provider }.
async function aiChat(role, body) {
  const provider = aiProvider();
  const apiKey = getSettingString(provider.keySetting, null);
  if (!apiKey) throw new Error(`Add your ${provider.name} API key in Settings → AI & Keys first.`);
  const model = aiModel(provider, role);

  const res = await fetch(provider.url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      ...(provider.headers ? provider.headers() : {}),
    },
    body: JSON.stringify({
      model,
      ...body,
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error?.message || `${provider.name} API error ${res.status}`);
  }

  const data = await res.json();
  const content = data.choices?.[0]?.message?.content;
  if (typeof content !== 'string') throw new Error(`${provider.name} returned no message.`);
  return { content, provider };
}

function aiTextMessages(systemPrompt, userMessage) {
  return [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userMessage },
  ];
}

// The free-text chat call every Insight mode makes. Returns the raw text.
async function aiChatText(systemPrompt, userMessage, temperature = 0.4) {
  const { content } = await aiChat('text', { temperature, messages: aiTextMessages(systemPrompt, userMessage) });
  return content;
}
