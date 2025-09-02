from __future__ import annotations
from typing import List

from ..utils.web import fetch_and_extract
from ..utils.llm import llm_chat, llm_chat_with_fallback
from ..models import ClientProfile


RESEARCH_SYSTEM = (
    "You are a research analyst. Read provided texts and summarize key insights about the "
    "company/person: product, ICP, recent news, hiring, tech stack, pains, metrics. "
    "Keep it factual and concise in 8-12 bullet points."
)


def build_research_prompt(profile: ClientProfile, page_texts: List[str]) -> str:
    profile_lines: List[str] = []
    if profile.company:
        profile_lines.append(f"Company: {profile.company}")
    if profile.name:
        profile_lines.append(f"Person: {profile.name}")
    if profile.role:
        profile_lines.append(f"Role: {profile.role}")
    if profile.industry:
        profile_lines.append(f"Industry: {profile.industry}")
    if profile.value_proposition:
        profile_lines.append(f"Our value prop: {profile.value_proposition}")
    if profile.pain_points:
        profile_lines.append(f"Our target pains: {', '.join(profile.pain_points)}")

    joined = "\n".join(profile_lines)
    corpus = "\n---\n".join([t[:4000] for t in page_texts if t])[:12000]

    return f"""
Profile:
{joined}

Corpus from provided links (truncated):
{corpus}

Task: Produce 8-12 bullet points, each 1-2 lines, with sources referenced by index if clear.
"""


async def run_research_agent(profile: ClientProfile, links: List[str]) -> str:
    # Fast path: if no links, synthesize a short summary from profile only, no LLM call
    if not links:
        bits = []
        if profile.company:
            bits.append(f"Company: {profile.company}")
        if profile.industry:
            bits.append(f"Industry: {profile.industry}")
        if profile.name or profile.role:
            bits.append("Contact: " + " ".join([s for s in [profile.name, f"({profile.role})" if profile.role else None] if s]))
        if profile.value_proposition:
            bits.append(f"Your value proposition: {profile.value_proposition}")
        if profile.pain_points:
            bits.append("Target pains: " + ", ".join(profile.pain_points))
        # Surface extra context so the writer can weave it into the email
        extra_ctx = getattr(profile, "context", None)
        if extra_ctx:
            bits.append(f"Extra context: {extra_ctx}")
        return "\n".join(bits) or "No research links provided."

    texts = await fetch_and_extract([str(u) for u in links])
    prompt = build_research_prompt(profile, texts)
    return await llm_chat_with_fallback(RESEARCH_SYSTEM, prompt, temperature=0.2)
