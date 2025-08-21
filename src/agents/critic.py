from __future__ import annotations
from ..models import EmailVariant, ClientProfile
from ..utils.llm import llm_chat, llm_chat_with_fallback


CRITIC_SYSTEM = (
    """You are a cold email quality specialist evaluating against Josh Braun's 15 proven principles:
    
    EVALUATE FOR:
    - Superpowers vs Swords: Are they selling outcomes or just features? (1-10)
    - Problem Focus: Do they solve expensive, intense, frequent problems? (1-10)
    - Personalization: Is it genuinely personal to this recipient? (1-10)
    - Language: Do they use the prospect's words, not jargon? (1-10)
    - Specificity: Are details vivid and paint a picture? (1-10)
    - Before/After: Is the transformation clear and compelling? (1-10)
    - CTA: Is it low-friction and yes/no focused? (1-10)
    - Tone: Do they sound confident, not needy? (1-10)
    - Spam Risk: Any red flags like excessive punctuation, ALL CAPS? (1-10, lower=better)
    
    Provide specific feedback on how to improve each area."""
)


def build_critic_prompt(profile: ClientProfile, research_summary: str, variant: EmailVariant) -> str:
    who = f"{profile.name or ''} ({profile.role or ''}) at {profile.company or ''}".strip()
    return f"""
Target: {who}
Industry: {profile.industry or ''}
Research summary: {research_summary}

Email to critique:
Subject: {variant.subject}
Body:
{variant.body}

Evaluate and rate (1-10, 10=best):
- Spam Risk: (lower is better)
- Naturalness: (sounds human-written)
- Personalization: (specific to recipient)
- Value: (clear benefit offered)
- Professional Tone: (appropriate for business)

Provide:
1. Specific issues found
2. Concrete improvement suggestions
3. Overall assessment
4. Optional improved version if needed

Focus on making it sound like a real person wrote it."""


async def run_critic_agent(profile: ClientProfile, research_summary: str, variant: EmailVariant) -> str:
    prompt = build_critic_prompt(profile, research_summary, variant)
    return await llm_chat_with_fallback(CRITIC_SYSTEM, prompt, temperature=0.4)
