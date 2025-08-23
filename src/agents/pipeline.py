from __future__ import annotations
from typing import List

from ..models import GenerationRequest, GenerationResponse, EmailVariant
import asyncio
from .research import run_research_agent
from .writer import run_writer_agent
from .critic import run_critic_agent


async def generate_emails(request: GenerationRequest) -> GenerationResponse:
    research_summary = await run_research_agent(request.profile, [str(u) for u in request.links])
    variants: List[EmailVariant] = await run_writer_agent(
        request.profile,
        research_summary,
        request.num_variants,
        request.tone,
        request.length,
        request.call_to_action,
    )

    if request.include_critic:
        critiques = await asyncio.gather(
            *[run_critic_agent(request.profile, research_summary, v) for v in variants]
        )
        for i, v in enumerate(variants):
            variants[i] = EmailVariant(
                subject=v.subject,
                body=v.body,
                framework=v.framework,
                critique=critiques[i],
            )

    return GenerationResponse(research_summary=research_summary, variants=variants)
