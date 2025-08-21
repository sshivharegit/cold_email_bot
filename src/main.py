from __future__ import annotations
import argparse
import asyncio
from typing import List

from models import ClientProfile, GenerationRequest
from agents.pipeline import generate_emails


def parse_args() -> argparse.Namespace:
    p = argparse.ArgumentParser(description="Cold Email Bot CLI")
    p.add_argument("--name", type=str, default=None)
    p.add_argument("--role", type=str, default=None)
    p.add_argument("--company", type=str, default=None)
    p.add_argument("--industry", type=str, default=None)
    p.add_argument("--value_proposition", type=str, default=None)
    p.add_argument("--pain_points", type=str, default=None, help="Comma-separated")
    p.add_argument("--links", type=str, default="", help="Comma-separated URLs")
    p.add_argument("--tone", type=str, default=None)
    p.add_argument("--length", type=str, default=None)
    p.add_argument("--call_to_action", type=str, default=None)
    p.add_argument("--num_variants", type=int, default=3)
    p.add_argument("--no_critic", action="store_true")
    return p.parse_args()


async def _run() -> None:
    args = parse_args()
    profile = ClientProfile(
        name=args.name,
        role=args.role,
        company=args.company,
        industry=args.industry,
        value_proposition=args.value_proposition,
        pain_points=[s.strip() for s in (args.pain_points or "").split(",") if s.strip()] or None,
    )
    links: List[str] = [s.strip() for s in args.links.split(",") if s.strip()]

    req = GenerationRequest(
        profile=profile,
        links=links,
        tone=args.tone,
        length=args.length,
        call_to_action=args.call_to_action,
        num_variants=args.num_variants,
        include_critic=not args.no_critic,
    )

    resp = await generate_emails(req)
    print("\n=== RESEARCH SUMMARY ===\n")
    print(resp.research_summary)
    for i, v in enumerate(resp.variants, 1):
        print(f"\n=== VARIANT {i} ({v.framework or 'N/A'}) ===")
        print(f"Subject: {v.subject}")
        print("Body:\n" + v.body)
        if v.critique:
            print("\nCritique:\n" + v.critique)


if __name__ == "__main__":
    asyncio.run(_run())
