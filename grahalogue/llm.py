"""Optional LLM layer. The app works without a key; the LLM only improves wording."""
import os

import requests

URL = "https://api.anthropic.com/v1/messages"


def complete(system: str, prompt: str, max_tokens: int = 500) -> str | None:
    """Return model text, or None if there is no key or the call fails."""
    key = os.getenv("ANTHROPIC_API_KEY")
    if not key:
        return None
    try:
        r = requests.post(
            URL,
            headers={"x-api-key": key, "anthropic-version": "2023-06-01"},
            json={
                "model": os.getenv("LLM_MODEL", "claude-haiku-5-5"),
                "max_tokens": max_tokens,
                "system": system,
                "messages": [{"role": "user", "content": prompt}],
            },
            timeout=30,
        )
        r.raise_for_status()
        return "".join(b.get("text", "") for b in r.json()["content"]).strip() or None
    except (requests.RequestException, KeyError, ValueError):
        return None
