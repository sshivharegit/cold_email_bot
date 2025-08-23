from __future__ import annotations
from typing import List, Optional
import asyncio

from ..models import ClientProfile, EmailVariant
from ..utils.llm import llm_chat, llm_chat_with_fallback


WRITER_SYSTEM = (
    "You are a world-class cold email copywriter. Write concise, personalized emails that "
    "feel hand-crafted, credible, and valuable. Avoid spammy phrasing."
)

FRAMEWORKS = [
    ("AIDA", "Attention-Interest-Desire-Action"),
    ("PAS", "Problem-Agitate-Solution"),
    ("BAB", "Before-After-Bridge"),
]


def build_writer_prompt(
    profile: ClientProfile,
    research_summary: str,
    framework_name: str,
    tone: Optional[str],
    length: Optional[str],
    call_to_action: Optional[str],
) -> str:
    tone_str = f"Tone: {tone}." if tone else ""
    len_str = f"Length: {length}." if length else ""
    cta_str = f"CTA: {call_to_action}." if call_to_action else ""
    who = f"{profile.name or ''} ({profile.role or ''}) at {profile.company or ''}".strip()
    vp = profile.value_proposition or ""
    pains = ", ".join(profile.pain_points or [])

    return f"""
Context:
- Target: {who}
- Industry: {profile.industry or ''}
- Our value proposition: {vp}
- Our target pains: {pains}
- Research summary: {research_summary}
 - Extra context: {getattr(profile, 'context', '') or ''}

Write a cold email following Josh Braun's 15 proven principles:

1. SUBJECT LINE (5-7 words):
   - Intriguing but not clickbait
   - Reference something specific from research
   - Avoid spam triggers

2. BODY STRUCTURE:
   - Opening: Personal observation about their business (from research)
   - Value: What they can achieve without the current pain (superpowers, not swords)
   - Ask: Low-friction yes/no question (slow down)

3. WRITING STYLE:
   - Use vivid, specific details that paint a picture (be crispy)
   - Show before vs after transformation (be meaningfully different)
   - Use their actual words and phrases (avoid jargon)
   - Highlight cost of inaction (poke the bear)
   - End with genuine appreciation or curiosity (end on high note)
   - Sound confident, not needy (detach)

Tone: {tone_str} {len_str} {cta_str}

Return as:
Subject: <subject>
Body:
<email body>
"""


async def write_variant(
    profile: ClientProfile,
    research_summary: str,
    framework: str,
    tone: Optional[str],
    length: Optional[str],
    cta: Optional[str],
) -> EmailVariant:
    prompt = build_writer_prompt(profile, research_summary, framework, tone, length, cta)
    output = await llm_chat_with_fallback(WRITER_SYSTEM, prompt, temperature=0.7)
    subject = ""
    body = output
    if "Subject:" in output:
        parts = output.split("Subject:", 1)[1].strip().split("\n", 1)
        subject = parts[0].strip()
        body = parts[1].replace("Body:", "", 1).strip() if len(parts) > 1 else ""
    return EmailVariant(subject=subject, body=body, framework=framework)


async def run_writer_agent(
    profile: ClientProfile,
    research_summary: str,
    num_variants: int,
    tone: Optional[str],
    length: Optional[str],
    cta: Optional[str],
) -> List[EmailVariant]:
    variants: List[EmailVariant] = []
    used_frameworks = [fw[0] for fw in FRAMEWORKS][: max(1, min(num_variants, len(FRAMEWORKS)))]
    while len(used_frameworks) < num_variants:
        used_frameworks.append(FRAMEWORKS[len(used_frameworks) % len(FRAMEWORKS)][0])

    tasks = [
        write_variant(profile, research_summary, fw, tone, length, cta)
        for fw in used_frameworks[:num_variants]
    ]
    variants = await asyncio.gather(*tasks)
    return list(variants)
