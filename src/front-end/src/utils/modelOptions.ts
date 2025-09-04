// Model options for different providers
export interface ModelOption {
  value: string;
  label: string;
  description?: string;
}

export interface ProviderModels {
  [key: string]: ModelOption[];
}

export const MODEL_OPTIONS: ProviderModels = {
  openai: [
    { value: "gpt-4o", label: "GPT-4o", description: "Most capable model, best for complex tasks" },
    { value: "gpt-4o-mini", label: "GPT-4o Mini", description: "Fast and cost-effective" },
    { value: "gpt-4", label: "GPT-4", description: "Previous generation flagship model" },
    { value: "gpt-4-turbo", label: "GPT-4 Turbo", description: "Enhanced version of GPT-4" },
    { value: "gpt-3.5-turbo", label: "GPT-3.5 Turbo", description: "Fast and affordable" }
  ],
  
  openrouter: [
    { value: "openrouter/openai/gpt-4o", label: "GPT-4o (via OpenRouter)", description: "Most capable model" },
    { value: "openrouter/openai/gpt-4o-mini", label: "GPT-4o Mini (via OpenRouter)", description: "Fast and cost-effective" },
    { value: "openrouter/anthropic/claude-3.5-sonnet", label: "Claude 3.5 Sonnet", description: "Excellent for writing and analysis" },
    { value: "openrouter/anthropic/claude-3-haiku", label: "Claude 3 Haiku", description: "Fast and affordable" },
    { value: "openrouter/google/gemini-pro", label: "Gemini Pro", description: "Google's flagship model" },
    { value: "openrouter/meta-llama/llama-3.1-8b-instruct:free", label: "Llama 3.1 8B (Free)", description: "Free open-source model" },
    { value: "openrouter/meta-llama/llama-3.1-70b-instruct", label: "Llama 3.1 70B", description: "Powerful open-source model" },
    { value: "openrouter/google/gemma-2-9b-it:free", label: "Gemma 2 9B (Free)", description: "Free Google model" }
  ],
  
  anthropic: [
    { value: "claude-3-5-sonnet-20241022", label: "Claude 3.5 Sonnet", description: "Best for writing and complex reasoning" },
    { value: "claude-3-haiku-20240307", label: "Claude 3 Haiku", description: "Fast and cost-effective" },
    { value: "claude-3-opus-20240229", label: "Claude 3 Opus", description: "Most powerful Claude model" }
  ],
  
  groq: [
    { value: "groq/llama3-8b-8192", label: "Llama 3 8B", description: "Fast inference, good for most tasks" },
    { value: "groq/llama3-70b-8192", label: "Llama 3 70B", description: "More capable, slightly slower" },
    { value: "groq/mixtral-8x7b-32768", label: "Mixtral 8x7B", description: "Mixture of experts model" },
    { value: "groq/gemma-7b-it", label: "Gemma 7B", description: "Google's open model" }
  ],
  
  google: [
    { value: "gemini/gemini-1.5-pro", label: "Gemini 1.5 Pro", description: "Most capable Gemini model" },
    { value: "gemini/gemini-1.5-flash", label: "Gemini 1.5 Flash", description: "Faster, more cost-effective" },
    { value: "gemini/gemini-pro", label: "Gemini Pro", description: "Previous generation model" }
  ]
};

export function detectProviderFromApiKey(apiKey: string): string {
  if (!apiKey) return 'unknown';
  
  // OpenAI API keys
  if (apiKey.startsWith('sk-') && !apiKey.includes('or-v1')) {
    return 'openai';
  }
  
  // OpenRouter API keys
  if (apiKey.startsWith('sk-or-v1-')) {
    return 'openrouter';
  }
  
  // Anthropic API keys
  if (apiKey.startsWith('sk-ant-')) {
    return 'anthropic';
  }
  
  // Groq API keys
  if (apiKey.startsWith('gsk_')) {
    return 'groq';
  }
  
  // Google/Gemini API keys (various formats)
  if (apiKey.startsWith('AIza') || apiKey.length === 39) {
    return 'google';
  }
  
  return 'unknown';
}

export function getModelsForProvider(provider: string): ModelOption[] {
  return MODEL_OPTIONS[provider] || [];
}

export function getProviderDisplayName(provider: string): string {
  const names: Record<string, string> = {
    openai: 'OpenAI',
    openrouter: 'OpenRouter',
    anthropic: 'Anthropic (Claude)',
    groq: 'Groq',
    google: 'Google (Gemini)',
    unknown: 'Unknown Provider'
  };
  
  return names[provider] || 'Unknown Provider';
}
