from __future__ import annotations
from typing import List
import httpx
from bs4 import BeautifulSoup


_URL_CACHE: dict[str, str] = {}


async def fetch_text(url: str, timeout: int = 10) -> str:
    try:
        # Return from cache if available
        if url in _URL_CACHE:
            return _URL_CACHE[url]

        async with httpx.AsyncClient(timeout=timeout, follow_redirects=True) as client:
            resp = await client.get(url, headers={"User-Agent": "ColdEmailBot/0.1"})
            resp.raise_for_status()
            html = resp.text
            # Cache successful responses
            _URL_CACHE[url] = html
            return html
    except Exception:
        return ""


def extract_visible_text(html: str) -> str:
    if not html:
        return ""
    soup = BeautifulSoup(html, "html.parser")
    for el in soup(["script", "style", "noscript"]):
        el.decompose()
    text = " ".join(soup.get_text(separator=" ").split())
    return text[:20000]


async def fetch_and_extract(urls: List[str]) -> List[str]:
    texts: List[str] = []
    for url in urls:
        html = await fetch_text(url)
        texts.append(extract_visible_text(html))
    return texts
