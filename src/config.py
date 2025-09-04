import os
from typing import Optional
from dotenv import load_dotenv


load_dotenv()


def get_env(name: str, default: Optional[str] = None, required: bool = False) -> Optional[str]:
    value = os.getenv(name, default)
    if required and not value:
        raise RuntimeError(f"Missing required environment variable: {name}")
    return value


# Core AI config
MODEL = get_env("MODEL", "groq/llama3-8b-8192")
# Single LLM key managed via environment (Settings UI writes LLM_API_KEY and may also mirror to provider-specific keys)
LLM_API_KEY = get_env("LLM_API_KEY")

# App
APP_PORT = int(get_env("PORT", "8000"))
ENV = get_env("ENV", "production")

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

# Authentication Configuration
USER_EMAIL = get_env("USER_EMAIL")
USER_PASSWORD = get_env("USER_PASSWORD")
USER_FULL_NAME = get_env("USER_FULL_NAME")

# Gmail Configuration
GMAIL_CLIENT_ID = get_env("GMAIL_CLIENT_ID", "")
GMAIL_CLIENT_SECRET = get_env("GMAIL_CLIENT_SECRET", "")



