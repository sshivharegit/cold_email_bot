from __future__ import annotations
from ..models import EmailVariant, ClientProfile
from ..utils.llm import llm_chat, llm_chat_with_fallback


CRITIC_SYSTEM = (
    """You are an expert B2B copywriter who writes cold emails that spark curiosity and motivate replies. When writing an email, always apply these 15 principles.
        - Show the superpower (what the prospect can now do) instead of just the feature.
        - Focus on expensive, frequent problems.
        - Make it personal, reference something specific about the prospect.
        - Use the prospects own words, not marketing jargon.
        - Write for one human, not a vague persona.
        - Cut fluff, every word must earn its place.
        - Be meaningfully different from existing solutions.
        - Poke the bear, highlight the cost of inaction.
        - Slow down - use low-friction yes/no CTAs, not big time requests.
        - Delete jargon - write like people talk.
        - Be crispy - specific details beat vague claims.
        - Use the magic of “without” (achieve X without painful Y).
        - Stay detached - avoid neediness, don't chase.
        - End on a high note with gratitude, compliment, or playful close.
        - Tie everything together into a short, human email that feels authentic.

        Output rules:
        Keep emails under 120 words.
        Use short paragraphs and natural flow.
        Suggest a subject line that is simple and curiosity-driven.
        End with a low-friction CTA (yes/no style).
    """
)


def build_critic_prompt(profile: ClientProfile, research_summary: str, variant: EmailVariant) -> str:
    who = f"{profile.name or ''} ({profile.role or ''}) at {profile.company or ''}".strip()
    return f"""
You are evaluating this cold email against proven B2B copywriting principles. Be constructive and specific.

TARGET: {who}
INDUSTRY: {profile.industry or ''}
RESEARCH: {research_summary}

EMAIL TO EVALUATE:
Subject: {variant.subject}
Body:
{variant.body}

EVALUATION CRITERIA (Rate 1-10, 10=excellent):
- Spam Risk: 1=high spam risk, 10=no spam risk
- Naturalness: 1=robotic, 10=human conversation
- Personalization: 1=generic, 10=highly specific to recipient
- Value Clarity: 1=vague claims, 10=clear compelling benefit
- Professional Tone: 1=unprofessional, 10=perfect business tone

ANALYSIS FORMAT:
### Specific Issues Found:
- [List 2-3 specific problems with concrete examples]

### Concrete Improvement Suggestions:
- [Provide 2-3 actionable recommendations with specific examples]

### Overall Assessment:
[2-3 sentences summarizing effectiveness and key improvement areas]

Focus on helping the writer create emails that spark curiosity and motivate replies."""


async def run_critic_agent(profile: ClientProfile, research_summary: str, variant: EmailVariant) -> str:
    prompt = build_critic_prompt(profile, research_summary, variant)
    try:
        return await llm_chat_with_fallback(CRITIC_SYSTEM, prompt, temperature=0.4)
    except Exception as e:
        print(f"Critique generation failed: {e}")
        return "Unable to generate critique at this time. Please try regenerating the variants."
