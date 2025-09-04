from __future__ import annotations
from typing import List, Optional
import asyncio

from ..models import ClientProfile, EmailVariant
from ..utils.llm import llm_chat, llm_chat_with_fallback


WRITER_SYSTEM = (
    "You are an expert B2B copywriter who writes cold emails that spark curiosity and motivate replies. "
    "Apply these proven principles: Show superpowers (what prospect can do) not features, focus on expensive "
    "frequent problems, make it personal with specific details, use prospect's words not jargon, write for one "
    "human not a persona, cut fluff, be meaningfully different, poke the bear (highlight cost of inaction), "
    "use low-friction yes/no CTAs, write like people talk, be crispy with specific details, use 'without' magic "
    "(achieve X without painful Y), stay detached and avoid neediness, end on a high note. Keep under 120 words, "
    "use short paragraphs, natural flow, and simple curiosity-driven subject lines."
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
TARGET: {who}
INDUSTRY: {profile.industry or ''}
VALUE PROPOSITION: {vp}
TARGET PAINS: {pains}
RESEARCH FACTS: {research_summary}
EXTRA CONTEXT: {getattr(profile, 'context', '') or ''}

WRITING REQUIREMENTS:
- Subject: 5-7 words, curiosity-driven, reference specific detail from research
- Opening: Personal observation from research/context, not generic praise
- Value: Show superpower (what they can achieve) not features, be specific
- Problem: Highlight expensive/frequent pain they face
- Solution: How they achieve X without painful Y
- CTA: Low-friction yes/no question, easy to answer

STYLE RULES:
- Under 120 words total
- Short paragraphs, natural flow
- Use contractions, vary sentence length
- Specific details over vague claims
- Write like people talk, not marketing speak
- Stay detached, avoid neediness
- End on high note (gratitude/compliment)

{tone_str} {len_str} {cta_str}

Output format:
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
