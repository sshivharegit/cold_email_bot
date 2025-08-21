import os
from typing import Optional
from dotenv import load_dotenv


load_dotenv()


def get_env(name: str, default: Optional[str] = None, required: bool = False) -> Optional[str]:
    value = os.getenv(name, default)
    if required and not value:
        raise RuntimeError(f"Missing required environment variable: {name}")
    return value


MODEL = get_env("MODEL", "groq/llama3-8b-8192")
LITELLM_API_KEY = get_env("LITELLM_API_KEY")
OPENAI_API_KEY = get_env("OPENAI_API_KEY")
ANTHROPIC_API_KEY = get_env("ANTHROPIC_API_KEY")
GEMINI_API_KEY = get_env("GEMINI_API_KEY")
GROQ_API_KEY = get_env("GROQ_API_KEY")
OPENROUTER_API_KEY = get_env("OPENROUTER_API_KEY")

APP_PORT = int(get_env("PORT", "8000"))
ENV = get_env("ENV", "development")

SLACK_BOT_TOKEN = get_env("SLACK_BOT_TOKEN")
SLACK_SIGNING_SECRET = get_env("SLACK_SIGNING_SECRET")

# Email Configuration
SENDGRID_API_KEY = get_env("SENDGRID_API_KEY")
MAILGUN_API_KEY = get_env("MAILGUN_API_KEY")
MAILGUN_DOMAIN = get_env("MAILGUN_DOMAIN")
SMTP_HOST = get_env("SMTP_HOST")
SMTP_PORT = int(get_env("SMTP_PORT", "587"))
SMTP_USERNAME = get_env("SMTP_USERNAME")
SMTP_PASSWORD = get_env("SMTP_PASSWORD")
FROM_EMAIL = get_env("FROM_EMAIL", "noreply@yourdomain.com")
FROM_NAME = get_env("FROM_NAME", "Your Company")
