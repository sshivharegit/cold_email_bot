from __future__ import annotations
from typing import Optional, List
from litellm import completion
from ..config import (
    MODEL,
    OPENROUTER_API_KEY,
    GROQ_API_KEY,
    OPENAI_API_KEY,
    ANTHROPIC_API_KEY,
    GEMINI_API_KEY,
)


async def llm_chat(
    system_prompt: str,
    user_prompt: str,
    model: Optional[str] = None,
    temperature: float = 0.7,
) -> str:
    used_model = model or MODEL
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
        # Build a smart fallback list based on which providers are configured
        fallback_models = []
        # Prefer staying within the same family as the selected model
        # Then add other configured providers.
        try:
            selected = (primary_model or MODEL).lower()
        except Exception:
            selected = ""

        # OpenRouter (supports many backends via one key)
        if OPENROUTER_API_KEY:
            # Choose a broadly available OpenRouter route model
            # You may change this to your preferred OpenRouter route.
            fallback_models.append("openrouter/anthropic/claude-3.5-sonnet")
            fallback_models.append("openrouter/openai/gpt-4o-mini")

        # GROQ
        if GROQ_API_KEY:
            fallback_models.append("groq/llama3-8b-8192")
            fallback_models.append("groq/llama3-70b-8192")

        # OpenAI
        if OPENAI_API_KEY:
            fallback_models.append("gpt-4o-mini")

        # Anthropic
        if ANTHROPIC_API_KEY:
            fallback_models.append("claude-3-5-sonnet-20241022")

        # Gemini
        if GEMINI_API_KEY:
            fallback_models.append("gemini/gemini-1.5-flash")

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
