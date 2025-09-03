from __future__ import annotations
from typing import Optional, List
from litellm import completion
import litellm
from ..config import MODEL, LLM_API_KEY
import os

# Enable verbose logging for debugging
litellm.set_verbose = True


def _setup_llm_api_key(model: str) -> None:
    """Setup the appropriate API key environment variable based on model provider"""
    if not LLM_API_KEY:
        print(f"WARNING: No LLM_API_KEY found in config")
        return
    
    print(f"Setting up API key for model: {model}")
    print(f"LLM_API_KEY present: {bool(LLM_API_KEY)}")
    
    # Map model prefixes to their required environment variables
    if model.startswith("openrouter/"):
        os.environ["OPENROUTER_API_KEY"] = LLM_API_KEY
        # OpenRouter also uses OPENAI_API_KEY for some models
        os.environ["OPENAI_API_KEY"] = LLM_API_KEY
        print(f"Set OPENROUTER_API_KEY and OPENAI_API_KEY for OpenRouter model")
    elif model.startswith("gpt-") or model.startswith("openai/"):
        os.environ["OPENAI_API_KEY"] = LLM_API_KEY
        print(f"Set OPENAI_API_KEY for OpenAI model")
    elif model.startswith("claude-") or model.startswith("anthropic/"):
        os.environ["ANTHROPIC_API_KEY"] = LLM_API_KEY
        print(f"Set ANTHROPIC_API_KEY for Anthropic model")
    elif model.startswith("gemini/") or model.startswith("google/"):
        os.environ["GEMINI_API_KEY"] = LLM_API_KEY
        print(f"Set GEMINI_API_KEY for Google model")
    elif model.startswith("groq/"):
        os.environ["GROQ_API_KEY"] = LLM_API_KEY
        print(f"Set GROQ_API_KEY for Groq model")
    else:
        # Default: set all common keys for unknown providers
        os.environ["OPENAI_API_KEY"] = LLM_API_KEY
        os.environ["OPENROUTER_API_KEY"] = LLM_API_KEY
        os.environ["ANTHROPIC_API_KEY"] = LLM_API_KEY
        os.environ["GEMINI_API_KEY"] = LLM_API_KEY
        os.environ["GROQ_API_KEY"] = LLM_API_KEY
        print(f"Set all provider API keys for unknown model type")

async def llm_chat(
    system_prompt: str,
    user_prompt: str,
    model: Optional[str] = None,
    temperature: float = 0.7,
) -> str:
    used_model = model or MODEL
    
    # Setup the appropriate API key for the model
    _setup_llm_api_key(used_model)
    
    messages = [
        {"role": "system", "content": system_prompt},
        {"role": "user", "content": user_prompt},
    ]
    resp = completion(
        model=used_model,
        messages=messages,
        temperature=temperature,
    )
    try:
        return resp["choices"][0]["message"]["content"].strip()
    except Exception:
        return str(resp)


async def llm_chat_with_fallback(
    system_prompt: str,
    user_prompt: str,
    primary_model: Optional[str] = None,
    fallback_models: Optional[List[str]] = None,
    temperature: float = 0.7,
) -> str:
    """Try primary model, fallback to others if rate limited/quota exceeded."""
    if fallback_models is None:
        # Static, sensible defaults; actual availability depends on env keys.
        fallback_models = [
            "groq/llama3-8b-8192",
            "gpt-4o-mini",
            "claude-3-5-sonnet-20241022",
            "gemini/gemini-1.5-flash",
        ]

    models_to_try = [primary_model or MODEL] + fallback_models
    
    for model in models_to_try:
        if not model:
            continue
        try:
            return await llm_chat(system_prompt, user_prompt, model, temperature)
        except Exception as e:
            error_str = str(e).lower()
            if any(x in error_str for x in ["rate", "quota", "limit", "429"]):
                print(f"Rate limited on {model}, trying next...")
                continue
            else:
                raise e
    
    raise Exception("All models exhausted due to rate limits/quota")
