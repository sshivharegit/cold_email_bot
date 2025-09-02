from __future__ import annotations
from typing import List, Optional
import asyncio

from ..models import ClientProfile, EmailVariant
from ..utils.llm import llm_chat, llm_chat_with_fallback


WRITER_SYSTEM = (
    "You are a world-class cold email copywriter. Write concise, personalized emails that "
    "feel hand-crafted, credible, and valuable. Avoid spammy phrasing. Write like a human: "
    "use contractions, vary sentence lengths, and keep a natural cadence. Be specific—" 
    "weave in concrete details from the provided context and research. Do not over-formalize, "
    "avoid buzzwords, and never mention AI or that you used AI."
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
Context you MUST use:
- Target: {who}
- Industry: {profile.industry or ''}
- Our value proposition: {vp}
- Our target pains: {pains}
- Research summary (facts you can reference): {research_summary}
- Extra context (details to weave in): {getattr(profile, 'context', '') or ''}

Instructions:
- Subject line: 5–7 words, reference one specific detail from research or extra context. Avoid spam triggers.
- Opening: Start with a personal observation grounded in research or extra context (not generic praise).
- Value: Describe the after-state in specific, concrete terms that map to pains/value prop.
- Ask: End with a low-friction, yes/no style question. Keep it easy to answer.

Human style guidelines:
- Use contractions and a natural cadence. Vary sentence lengths. Keep it simple.
- Prefer crisp, specific phrasing over jargon/buzzwords. No fluff.
- Do not mention research, AI, models, or that you "read" anything; just use the info.
- Incorporate at least 2 concrete details from Research summary and at least 1 from Extra context when available.

Tone + length:
- {tone_str} {len_str} {cta_str}

Output format exactly:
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
    output = await llm_chat_with_fallback(WRITER_SYSTEM, prompt, temperature=0.85)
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
