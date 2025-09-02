from __future__ import annotations
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from typing import List, Optional
import httpx
from ..config import (
    SENDGRID_API_KEY, MAILGUN_API_KEY, MAILGUN_DOMAIN,
    SMTP_HOST, SMTP_PORT, SMTP_USERNAME, SMTP_PASSWORD,
    FROM_EMAIL, FROM_NAME
)


class EmailSender:
    def __init__(self):
        self.from_email = FROM_EMAIL
        self.from_name = FROM_NAME

    async def send_email_sendgrid(self, to_email: str, subject: str, body: str, html_body: Optional[str] = None, provider_config: Optional[dict] = None) -> bool:
        """Send email via SendGrid API"""
        try:
            api_key = (provider_config or {}).get("sendgrid_api_key") or SENDGRID_API_KEY
            if not api_key:
                raise Exception("SendGrid API key not configured")
            url = "https://api.sendgrid.com/v3/mail/send"
            headers = {
                "Authorization": f"Bearer {api_key}",
                "Content-Type": "application/json"
            }
            from_email = (provider_config or {}).get("from_email") or self.from_email
            from_name = (provider_config or {}).get("from_name") or self.from_name
            data = {
                "personalizations": [{"to": [{"email": to_email}]}],
                "from": {"email": from_email, "name": from_name},
                "subject": subject,
                "content": (
                    [{"type": "text/plain", "value": body}] if not html_body else
                    [
                        {"type": "text/plain", "value": body},
                        {"type": "text/html", "value": html_body}
                    ]
                )
            }
            
            async with httpx.AsyncClient() as client:
                resp = await client.post(url, json=data, headers=headers)
                resp.raise_for_status()
                return True
        except Exception as e:
            print(f"SendGrid error: {e}")
            return False

    async def send_email_mailgun(self, to_email: str, subject: str, body: str, html_body: Optional[str] = None, provider_config: Optional[dict] = None) -> bool:
        """Send email via Mailgun API"""
        try:
            api_key = (provider_config or {}).get("mailgun_api_key") or MAILGUN_API_KEY
            domain = (provider_config or {}).get("mailgun_domain") or MAILGUN_DOMAIN
            if not api_key or not domain:
                raise Exception("Mailgun API key or domain not configured")
            url = f"https://api.mailgun.net/v3/{domain}/messages"
            from_email = (provider_config or {}).get("from_email") or self.from_email
            from_name = (provider_config or {}).get("from_name") or self.from_name
            data = {
                "from": f"{from_name} <{from_email}>",
                "to": to_email,
                "subject": subject,
                "text": body,
                **({"html": html_body} if html_body else {})
            }
            
            async with httpx.AsyncClient() as client:
                resp = await client.post(
                    url, 
                    data=data, 
                    auth=("api", api_key)
                )
                resp.raise_for_status()
                return True
        except Exception as e:
            print(f"Mailgun error: {e}")
            return False

    async def send_email_smtp(self, to_email: str, subject: str, body: str, html_body: Optional[str] = None, provider_config: Optional[dict] = None) -> bool:
        """Send email via SMTP"""
        cfg = provider_config or {}
        host = cfg.get("smtp_host") or SMTP_HOST
        port = cfg.get("smtp_port") or SMTP_PORT
        username = cfg.get("smtp_username") or SMTP_USERNAME
        password = cfg.get("smtp_password") or SMTP_PASSWORD
        from_email = cfg.get("from_email") or self.from_email
        from_name = cfg.get("from_name") or self.from_name

        if not all([host, username, password]):
            raise Exception("SMTP configuration incomplete")
        
        try:
            # Use multipart/alternative when html_body is provided
            msg = MIMEMultipart("alternative") if html_body else MIMEMultipart()
            msg["From"] = f"{from_name} <{from_email}>"
            msg["To"] = to_email
            msg["Subject"] = subject
            
            msg.attach(MIMEText(body, "plain"))
            if html_body:
                msg.attach(MIMEText(html_body, "html"))
            
            with smtplib.SMTP(host, port) as server:
                server.starttls()
                server.login(username, password)
                server.send_message(msg)
            
            return True
        except Exception as e:
            print(f"SMTP error: {e}")
            return False

    async def send_email(self, to_email: str, subject: str, body: str, provider: str = "auto", html_body: Optional[str] = None, provider_config: Optional[dict] = None) -> bool:
        """Send email using specified provider or auto-detect"""
        providers = {
            "smtp": self.send_email_smtp,
            "gmail": self.send_email_smtp,  # alias for SMTP using Gmail
            "sendgrid": self.send_email_sendgrid,
            "mailgun": self.send_email_mailgun,
        }

        if provider == "auto":
            # Prefer SMTP/Gmail for simple setup, then SendGrid, then Mailgun
            try_order = ["smtp", "sendgrid", "mailgun"]
            for name in try_order:
                func = providers[name]
                try:
                    ok = await func(to_email, subject, body, html_body, provider_config)
                    if ok:
                        print(f"Email sent successfully via {name}")
                        return True
                except Exception as e:
                    print(f"Provider {name} failed: {e}")
                    continue
            raise Exception("All email providers failed")
        else:
            if provider not in providers:
                raise Exception(f"Unknown email provider: {provider}")
            return await providers[provider](to_email, subject, body, html_body, provider_config)


# Global instance
email_sender = EmailSender()
