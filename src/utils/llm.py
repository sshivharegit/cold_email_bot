from __future__ import annotations
from typing import Optional, List
from litellm import completion
from ..config import MODEL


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
