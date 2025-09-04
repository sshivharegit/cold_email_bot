from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse
from starlette.responses import FileResponse
from pathlib import Path
import asyncio
import os
import hashlib
import httpx
from datetime import datetime
from typing import Dict, Any

# Import all models
from .models import (
    GenerationRequest, GenerationResponse, UserRegister, UserLogin, AuthResponse,
    EmailAccount, EmailAccountCreate, ReceivedEmail, EmailCritiqueRequest, EmailCritiqueResponse,
    BatchEmailRequest, BatchEmailResponse, SendEmailRequest, SendEmailResponse,
    SendBatchEmailsRequest, SendBatchEmailsResponse, BulkAutomationRequest, BulkAutomationResponse,
    # New analytics models
    EnhancedGenerationRequest, EnhancedGenerationResponse, TrackEmailEventRequest,
    AnalyticsQueryRequest, AnalyticsResponse, EmailTracking, CampaignAnalytics, AnalyticsDashboard
)

# Import other modules
from .agents.pipeline import generate_emails
from .mock_inbox_data import get_mock_emails, get_email_by_id, update_email_critique
from .utils.email_sender import email_sender
from .config import SENDGRID_API_KEY, MAILGUN_API_KEY, MAILGUN_DOMAIN, SMTP_HOST, SMTP_USERNAME, FROM_EMAIL

# Import new services
from .services.analytics_storage import analytics_storage
from .agents.enhanced_research import run_enhanced_research_agent

# Project paths
PROJECT_ROOT = Path(__file__).resolve().parent
FRONTEND_DIR = PROJECT_ROOT / "front-end"
DIST_DIR = FRONTEND_DIR / "dist"
ENV_FILE = PROJECT_ROOT.parent / ".env"
ENV_EXAMPLE_FILE = PROJECT_ROOT.parent / ".env.example"

app = FastAPI(title="IceBreaker AI", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
async def health() -> dict:
    return {"status": "ok"}


@app.post("/generate_email", response_model=GenerationResponse)
async def generate_email(request: GenerationRequest) -> JSONResponse:
    try:
        response = await generate_emails(request)
        return JSONResponse(content=response.model_dump())
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


# Serve frontend static files (prefer built assets in dist/ if available)
try:
    static_dir = DIST_DIR if DIST_DIR.exists() else FRONTEND_DIR
    app.mount("/static", StaticFiles(directory=str(static_dir)), name="static")
except Exception:
    pass


 


@app.get("/")
async def root_index():
    index_path = (DIST_DIR / "index.html") if DIST_DIR.exists() else (FRONTEND_DIR / "index.html")
    if index_path.exists():
        return FileResponse(str(index_path))
    return {"message": "Frontend not built. Use /docs to call the API."}




@app.post("/batch_generate_emails", response_model=BatchEmailResponse)
async def batch_generate_emails(request: BatchEmailRequest) -> BatchEmailResponse:
    results: list[GenerationResponse] = []
    errors: list[str] = []

    sem = asyncio.Semaphore(max(1, request.max_concurrency))

    async def worker(idx: int, profile):
        nonlocal results, errors
        async with sem:
            try:
                individual_req = GenerationRequest(
                    profile=profile,
                    links=request.links,
                    tone=request.tone,
                    length=request.length,
                    call_to_action=request.call_to_action,
                    num_variants=request.num_variants,
                    include_critic=request.include_critic,
                )
                res = await generate_emails(individual_req)
                return (idx, res, None)
            except Exception as e:
                return (idx, None, f"Profile {idx+1} ({getattr(profile, 'company', None) or getattr(profile, 'name', None) or 'Unknown'}): {str(e)}")

    tasks = [worker(i, p) for i, p in enumerate(request.profiles)]
    gathered = await asyncio.gather(*tasks)
    # preserve input order
    for idx, res, err in sorted(gathered, key=lambda x: x[0]):
        if res is not None:
            results.append(res)
        if err is not None:
            errors.append(err)

    return BatchEmailResponse(
        results=results,
        total_processed=len(results),
        errors=errors,
    )




@app.post("/send_email", response_model=SendEmailResponse)
async def send_email(request: SendEmailRequest) -> SendEmailResponse:
    try:
        success = await email_sender.send_email(
            request.to_email,
            request.subject,
            request.body,
            request.provider,
            request.html_body,
            (request.provider_config.model_dump() if getattr(request, "provider_config", None) else None),
        )
        return SendEmailResponse(
            success=success,
            message="Email sent successfully" if success else "Failed to send email",
            provider_used=request.provider if request.provider != "auto" else None
        )
    except Exception as e:
        return SendEmailResponse(
            success=False,
            message=str(e),
            provider_used=None
        )


@app.post("/send_batch_emails", response_model=SendBatchEmailsResponse)
async def send_batch_emails(request: SendBatchEmailsRequest) -> SendBatchEmailsResponse:
    results = []
    total_sent = 0
    total_failed = 0
    
    for i, email_req in enumerate(request.emails):
        try:
            # Add delay between sends
            if i > 0:
                await asyncio.sleep(request.delay_seconds)
            
            success = await email_sender.send_email(
                email_req.to_email,
                email_req.subject,
                email_req.body,
                email_req.provider,
                getattr(email_req, "html_body", None),
                (email_req.provider_config.model_dump() if getattr(email_req, "provider_config", None) else None),
            )
            
            if success:
                total_sent += 1
                results.append(SendEmailResponse(
                    success=True,
                    message="Email sent successfully",
                    provider_used=email_req.provider if email_req.provider != "auto" else None
                ))
            else:
                total_failed += 1
                results.append(SendEmailResponse(
                    success=False,
                    message="Failed to send email",
                    provider_used=None
                ))
                
        except Exception as e:
            total_failed += 1
            results.append(SendEmailResponse(
                success=False,
                message=str(e),
                provider_used=None
            ))
    
    return SendBatchEmailsResponse(
        total_sent=total_sent,
        total_failed=total_failed,
        results=results
    )




@app.post("/bulk_automation", response_model=BulkAutomationResponse)
async def bulk_automation(request: BulkAutomationRequest) -> BulkAutomationResponse:
    """Complete automation: generate emails for all prospects and optionally send them."""
    results = []
    total_generated = 0
    emails_prepared = []  # tuples of (to_email, subject, body)

    def fill_signature(text: str) -> str:
        if not text:
            return text
        out = text
        if request.your_name:
            out = out.replace("[Your Name]", request.your_name)
        if request.company_name:
            out = out.replace("[Your Company]", request.company_name)
        if request.your_role:
            out = out.replace("[Your Position]", request.your_role)
        if request.your_contact:
            out = out.replace("[Your Contact Information]", request.your_contact)
        return out

    def replace_recipient_placeholders(text: str, prospect) -> str:
        if not text:
            return text
        out = text
        name = getattr(prospect, "name", None) or ""
        company = getattr(prospect, "company", None) or ""
        for token in ["[Recipient's Name]", "[Recipient Name]", "<Recipient's Name>"]:
            out = out.replace(token, name)
        for token in ["[Company Name]", "[Company]", "<Company Name>"]:
            out = out.replace(token, company)
        return out

    # Step 1: Generate emails for all prospects (parallel with concurrency cap)
    sem = asyncio.Semaphore(max(1, request.max_concurrency))

    async def gen_worker(i: int, prospect):
        async with sem:
            try:
                individual_req = GenerationRequest(
                    profile=prospect,
                    links=request.research_links,
                    tone=request.tone,
                    call_to_action=request.call_to_action,
                    num_variants=1,
                    include_critic=request.include_critic,
                )
                result = await generate_emails(individual_req)
                return (i, result, None)
            except Exception as e:
                return (i, None, e)

    gen_tasks = [gen_worker(i, p) for i, p in enumerate(request.prospects)]
    gen_results = await asyncio.gather(*gen_tasks)

    for i, result, err in sorted(gen_results, key=lambda x: x[0]):
        if err is not None:
            print(f"Error generating email for prospect {i+1}: {err}")
            continue
        if result is None:
            continue
        results.append(result)
        total_generated += 1
        prospect = request.prospects[i]
        if result.variants:
            to_email = getattr(prospect, "email", None) or ""
            subject = replace_recipient_placeholders(result.variants[0].subject, prospect)
            body = replace_recipient_placeholders(fill_signature(result.variants[0].body), prospect)
            emails_prepared.append((to_email, subject, body))

    # Step 2: Send emails if requested
    send_results = None
    total_sent = 0

    if request.auto_send and emails_prepared:
        try:
            email_requests = [
                SendEmailRequest(
                    to_email=to,
                    subject=subj,
                    body=body,
                    provider=(request.email_provider or "auto"),
                )
                for (to, subj, body) in emails_prepared if to
            ]

            if email_requests:
                send_response = await send_batch_emails(
                    SendBatchEmailsRequest(
                        emails=email_requests,
                        delay_seconds=request.delay_seconds,
                    )
                )
                send_results = send_response.model_dump()
                total_sent = send_response.total_sent
        except Exception as e:
            print(f"Error sending emails: {e}")

    success_rate = (total_sent / total_generated * 100) if total_generated > 0 else 0

    return BulkAutomationResponse(
        total_prospects=len(request.prospects),
        emails_generated=total_generated,
        emails_sent=total_sent,
        success_rate=success_rate,
        results=results,
        send_results=send_results,
    )

# ----- Settings: Environment Variables -----

def _read_env_example_keys() -> list[str]:
    keys: list[str] = []
    try:
        if ENV_EXAMPLE_FILE.exists():
            for line in ENV_EXAMPLE_FILE.read_text().splitlines():
                line = line.strip()
                if not line or line.startswith('#'):
                    continue
                if '=' in line:
                    k = line.split('=', 1)[0].strip()
                    if k and k not in keys:
                        keys.append(k)
    except Exception:
        pass
    return keys

def _read_env_file() -> Dict[str, str]:
    data: Dict[str, str] = {}
    try:
        if ENV_FILE.exists():
            for raw in ENV_FILE.read_text().splitlines():
                line = raw.strip()
                if not line or line.startswith('#'):
                    continue
                if '=' in line:
                    k, v = line.split('=', 1)
                    data[k.strip()] = v.strip()
    except Exception:
        pass
    return data

@app.get("/env_vars")
async def get_env_vars() -> Dict[str, Any]:
    """Return env variables derived from .env.example and current .env values."""
    example_keys = _read_env_example_keys()
    current = _read_env_file()
    vars_out = []
    for k in example_keys:
        vars_out.append({
            "key": k,
            "value": current.get(k, ""),
        })
    # Include any extra keys present only in .env
    for k, v in current.items():
        if k not in example_keys:
            vars_out.append({"key": k, "value": v})
    return {"vars": vars_out}

@app.post("/env_vars")
async def save_env_vars(payload: Dict[str, Dict[str, str]]) -> Dict[str, Any]:
    """Save/merge provided env vars into .env. Payload: {"updates": {KEY: VALUE}}"""
    updates = payload.get("updates") or {}
    if not isinstance(updates, dict):
        raise HTTPException(status_code=400, detail="Invalid payload: 'updates' must be an object")

    existing = _read_env_file()
    # Merge updates
    for k, v in updates.items():
        existing[str(k)] = "" if v is None else str(v)

    # Write back. Keep example key order first, then remaining.
    ordered_keys = _read_env_example_keys()
    remaining = [k for k in existing.keys() if k not in ordered_keys]
    lines: list[str] = []
    if ENV_EXAMPLE_FILE.exists():
        # Preserve comments and blank lines for keys we know; write values where possible
        for raw in ENV_EXAMPLE_FILE.read_text().splitlines():
            if not raw.strip() or raw.strip().startswith('#'):
                lines.append(raw)
                continue
            if '=' in raw:
                k = raw.split('=', 1)[0].strip()
                if k in existing:
                    lines.append(f"{k}={existing.get(k, '')}")
                else:
                    lines.append(raw)
            else:
                lines.append(raw)
    else:
        for k in ordered_keys:
            lines.append(f"{k}={existing.get(k, '')}")

    if remaining:
        if lines and lines[-1].strip() != "":
            lines.append("")
        lines.append("# Additional variables")
        for k in remaining:
            lines.append(f"{k}={existing.get(k, '')}")

    try:
        ENV_FILE.write_text("\n".join(lines) + "\n")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to write .env: {e}")

    return {"saved": list(updates.keys()), "env_path": str(ENV_FILE)}


# ----- Authentication Endpoints -----
import hashlib
import secrets
from datetime import datetime
from .config import USER_EMAIL, USER_PASSWORD, USER_FULL_NAME

def hash_password(password: str) -> str:
    """Simple password hashing using SHA256 + salt"""
    salt = "icebreaker_salt_2024"  # In production, use proper random salts
    return hashlib.sha256((password + salt).encode()).hexdigest()

def verify_password(password: str, hashed: str) -> bool:
    """Verify password against hash"""
    return hash_password(password) == hashed

@app.post("/auth/register", response_model=AuthResponse)
async def register_user(user_data: UserRegister) -> AuthResponse:
    """Register a new user - stores credentials in .env"""
    try:
        # Check if user already exists
        if USER_EMAIL and USER_PASSWORD:
            return AuthResponse(
                success=False,
                message="User already registered. Please use login instead."
            )
        
        # Hash the password
        hashed_password = hash_password(user_data.password)
        
        # Store in .env file
        updates = {
            "USER_EMAIL": user_data.email,
            "USER_PASSWORD": hashed_password,
            "USER_FULL_NAME": user_data.full_name
        }
        
        # Read existing env and update
        existing = _read_env_file()
        existing.update(updates)
        
        # Write back to .env
        ordered_keys = _read_env_example_keys()
        remaining = [k for k in existing.keys() if k not in ordered_keys]
        lines: list[str] = []
        
        if ENV_EXAMPLE_FILE.exists():
            for raw in ENV_EXAMPLE_FILE.read_text().splitlines():
                if not raw.strip() or raw.strip().startswith('#'):
                    lines.append(raw)
                    continue
                if '=' in raw:
                    k = raw.split('=', 1)[0].strip()
                    if k in existing:
                        lines.append(f"{k}={existing.get(k, '')}")
                    else:
                        lines.append(raw)
                else:
                    lines.append(raw)
        
        # Add auth variables if not in example
        auth_keys = ["USER_EMAIL", "USER_PASSWORD", "USER_FULL_NAME"]
        for key in auth_keys:
            if key not in ordered_keys and key in existing:
                lines.append(f"{key}={existing[key]}")
        
        if remaining:
            for k in remaining:
                if k not in auth_keys:
                    lines.append(f"{k}={existing.get(k, '')}")
        
        ENV_FILE.write_text("\n".join(lines) + "\n")
        
        return AuthResponse(
            success=True,
            message="Registration successful! Please login to continue.",
            user={"email": user_data.email, "full_name": user_data.full_name}
        )
        
    except Exception as e:
        return AuthResponse(
            success=False,
            message=f"Registration failed: {str(e)}"
        )

@app.post("/auth/login", response_model=AuthResponse)
async def login_user(login_data: UserLogin) -> AuthResponse:
    """Login user with stored credentials"""
    try:
        # Check if user exists
        if not USER_EMAIL or not USER_PASSWORD:
            return AuthResponse(
                success=False,
                message="No user registered. Please register first."
            )
        
        # Verify email
        if login_data.email != USER_EMAIL:
            return AuthResponse(
                success=False,
                message="Invalid email or password."
            )
        
        # Verify password
        if not verify_password(login_data.password, USER_PASSWORD):
            return AuthResponse(
                success=False,
                message="Invalid email or password."
            )
        
        return AuthResponse(
            success=True,
            message="Login successful!",
            user={
                "email": USER_EMAIL,
                "full_name": USER_FULL_NAME or "User"
            }
        )
        
    except Exception as e:
        return AuthResponse(
            success=False,
            message=f"Login failed: {str(e)}"
        )

@app.get("/auth/check")
async def check_auth_status():
    """Check if user is registered"""
    has_user = bool(USER_EMAIL and USER_PASSWORD)
    return {
        "has_registered_user": has_user,
        "user_email": USER_EMAIL if has_user else None
    }



# ----- Email Account Management -----
@app.get("/email-accounts")
async def get_email_accounts():
    """Get configured email accounts"""
    accounts = []
    
    # SMTP Account
    if SMTP_HOST and SMTP_USERNAME:
        accounts.append({
            "id": "smtp-primary",
            "name": f"SMTP - {SMTP_USERNAME}",
            "email": FROM_EMAIL or SMTP_USERNAME,
            "provider": "smtp",
            "is_active": True,
            "created_at": datetime.now().isoformat()
        })
    
    # SendGrid Account
    if SENDGRID_API_KEY:
        accounts.append({
            "id": "sendgrid-primary", 
            "name": f"SendGrid - {FROM_EMAIL or 'Configured'}",
            "email": FROM_EMAIL or "Not specified",
            "provider": "sendgrid",
            "is_active": True,
            "created_at": datetime.now().isoformat()
        })
    
    # Mailgun Account
    if MAILGUN_API_KEY and MAILGUN_DOMAIN:
        accounts.append({
            "id": "mailgun-primary",
            "name": f"Mailgun - {MAILGUN_DOMAIN}",
            "email": FROM_EMAIL or f"noreply@{MAILGUN_DOMAIN}",
            "provider": "mailgun", 
            "is_active": True,
            "created_at": datetime.now().isoformat()
        })
    
    return {"accounts": accounts}

# Email Review Endpoints
@app.get("/inbox", response_model=list[ReceivedEmail])
async def get_inbox():
    """Get all received emails from mock data"""
    try:
        emails = get_mock_emails()
        return emails
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch emails: {str(e)}")

@app.get("/inbox/{email_id}", response_model=ReceivedEmail)
async def get_email(email_id: str):
    """Get a specific email by ID"""
    email = get_email_by_id(email_id)
    if not email:
        raise HTTPException(status_code=404, detail="Email not found")
    return email

@app.post("/inbox/{email_id}/critique", response_model=EmailCritiqueResponse)
async def critique_email(email_id: str, request: dict = None):
    """Generate AI critique for a specific email"""
    from .utils.llm import llm_chat
    
    try:
        # If request body is provided, use it (for Gmail emails)
        if request:
            subject = request.get('subject', 'No Subject')
            body = request.get('body', 'No content')
            from_email = request.get('from', 'Unknown')
            from_name = request.get('fromName', 'Unknown')
            
            user_prompt = f"""
Please provide a short, professional critique of this email. Focus on:
- Tone and professionalism
- Clarity and structure
- Grammar and writing quality
- Overall effectiveness

From: {from_name} <{from_email}>
Subject: {subject}
Email Body:
{body}

Provide a concise critique (2-3 sentences) with specific feedback and suggestions for improvement if needed.
"""
        else:
            # Get the email from mock data
            email = get_email_by_id(email_id)
            if not email:
                raise HTTPException(status_code=404, detail="Email not found")
            
            # Extract email content - handle both dict and object access
            subject = email.get('subject') if isinstance(email, dict) else getattr(email, 'subject', 'No Subject')
            body = email.get('body') if isinstance(email, dict) else getattr(email, 'body', 'No content')
            
            user_prompt = f"""
Please provide a short, professional critique of this email. Focus on:
- Tone and professionalism
- Clarity and structure
- Grammar and writing quality
- Overall effectiveness

Email Subject: {subject}
Email Body:
{body}

Provide a concise critique (2-3 sentences) with specific feedback and suggestions for improvement if needed.
"""
            
        # Generate critique using LLM
        system_prompt = "You are an expert email communication analyst. Provide professional, constructive feedback on business emails."
        critique = await llm_chat(system_prompt, user_prompt)
        
        # Update the email with the critique (only for mock data)
        if not request and isinstance(email, dict):
            update_email_critique(email_id, critique)
        
        return EmailCritiqueResponse(
            email_id=email_id,
            critique=critique,
            success=True
        )
        
    except Exception as e:
        print(f"Error in critique_email: {str(e)}")  # Add logging
        raise HTTPException(status_code=500, detail=f"Failed to generate critique: {str(e)}")

# Gmail OAuth2 Endpoints
@app.get("/gmail/auth")
async def gmail_auth():
    """Generate Gmail OAuth2 authorization URL"""
    try:
        from .services.gmail_simple import get_gmail_service
        
        gmail_service = get_gmail_service()
        
        # Simple OAuth2 flow - redirect to Google
        auth_url = f"https://accounts.google.com/o/oauth2/v2/auth?client_id={gmail_service.client_id}&redirect_uri=http://localhost:8000/gmail/callback&scope=https://www.googleapis.com/auth/gmail.readonly&response_type=code&access_type=offline"
        
        return {"auth_url": auth_url}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate auth URL: {str(e)}")

@app.get("/gmail/callback")
async def gmail_callback(code: str):
    """Handle Gmail OAuth2 callback"""
    try:
        from .services.gmail_simple import get_gmail_service
        
        gmail_service = get_gmail_service()
        
        # Exchange code for tokens
        token_url = "https://oauth2.googleapis.com/token"
        data = {
            'client_id': gmail_service.client_id,
            'client_secret': gmail_service.client_secret,
            'code': code,
            'grant_type': 'authorization_code',
            'redirect_uri': 'http://localhost:8000/gmail/callback'
        }
        
        async with httpx.AsyncClient() as client:
            response = await client.post(token_url, data=data)
            print(f"Token exchange response status: {response.status_code}")
            response.raise_for_status()
            tokens = response.json()
            
            print(f"Received tokens: access_token={bool(tokens.get('access_token'))}, refresh_token={bool(tokens.get('refresh_token'))}")
            
            # Set tokens in service
            gmail_service.set_tokens(
                tokens.get('access_token'),
                tokens.get('refresh_token')
            )
            
            return {
                "success": True,
                "message": "Gmail connected successfully",
                "access_token": tokens.get('access_token'),
                "refresh_token": tokens.get('refresh_token')
            }
            
    except Exception as e:
        print(f"OAuth callback error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"OAuth callback failed: {str(e)}")

@app.get("/gmail/status")
async def get_gmail_status():
    """Check Gmail connection status"""
    try:
        from .services.gmail_simple import get_gmail_service
        
        gmail_service = get_gmail_service()
        
        return {
            "connected": gmail_service.is_authenticated(),
            "has_access_token": bool(gmail_service.access_token),
            "has_refresh_token": bool(gmail_service.refresh_token)
        }
        
    except Exception as e:
        return {
            "connected": False,
            "error": str(e)
        }

@app.post("/gmail/disconnect")
async def disconnect_gmail():
    """Disconnect Gmail service"""
    try:
        from .services.gmail_simple import get_gmail_service
        
        gmail_service = get_gmail_service()
        gmail_service.disconnect()
        
        return {
            "success": True,
            "message": "Gmail disconnected successfully"
        }
        
    except Exception as e:
        return {
            "success": False,
            "error": str(e)
        }

@app.get("/gmail/inbox")
async def get_gmail_inbox():
    """Get emails from Gmail inbox"""
    try:
        from .services.gmail_simple import get_gmail_service
        
        gmail_service = get_gmail_service()
        
        if not gmail_service.is_authenticated():
            raise HTTPException(status_code=401, detail="Gmail not authenticated")
            
        emails = await gmail_service.get_inbox_emails(50)
        return emails
        
    except Exception as e:
        print(f"Error in get_gmail_inbox: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to fetch Gmail inbox: {str(e)}")

# === NEW ANALYTICS & ENHANCED FEATURES ENDPOINTS ===

@app.post("/generate_email_enhanced", response_model=EnhancedGenerationResponse)
async def generate_email_enhanced(request: EnhancedGenerationRequest) -> JSONResponse:
    """
    Enhanced email generation with optional analytics tracking and advanced research
    """
    try:
        # Create campaign if specified
        campaign_id = request.campaign_id
        if request.track_performance and not campaign_id:
            campaign_name = f"Campaign {datetime.now().strftime('%Y-%m-%d %H:%M')}"
            campaign_id = analytics_storage.create_campaign(campaign_name)
        
        # Choose research method based on request
        if request.enable_enhanced_research:
            # Use enhanced research
            enhanced_research = await run_enhanced_research_agent(request.profile, [str(u) for u in request.links])
            research_summary = enhanced_research.basic_research
        else:
            # Use basic research (existing functionality)
            from .agents.research import run_research_agent
            research_summary = await run_research_agent(request.profile, [str(u) for u in request.links])
            enhanced_research = None
        
        # Generate email variants (using existing writer agent)
        from .agents.writer import run_writer_agent
        from .agents.critic import run_critic_agent
        
        variants = await run_writer_agent(
            request.profile,
            research_summary,
            request.num_variants,
            request.tone,
            request.length,
            request.call_to_action,
        )
        
        # Add critic if requested
        if request.include_critic:
            critiques = await asyncio.gather(
                *[run_critic_agent(request.profile, research_summary, v) for v in variants]
            )
            for i, critique in enumerate(critiques):
                variants[i].critique = critique
        
        # Convert to enhanced variants with optional tracking
        enhanced_variants = []
        for variant in variants:
            enhanced_variant = {
                'subject': variant.subject,
                'body': variant.body,
                'framework': variant.framework,
                'critique': variant.critique,
                'personalization_elements': []
            }
            
            # Add tracking ID if requested
            if request.track_performance and request.profile.email:
                tracking_id = analytics_storage.create_email_tracking(
                    request.profile.email,
                    variant.subject,
                    campaign_id
                )
                enhanced_variant['tracking_id'] = tracking_id
            
            # Add personalization elements from enhanced research
            if enhanced_research and enhanced_research.personalization_opportunities:
                enhanced_variant['personalization_elements'] = enhanced_research.personalization_opportunities[:3]
            
            enhanced_variants.append(enhanced_variant)
        
        # Build response
        response_data = {
            'research_summary': research_summary,
            'variants': enhanced_variants,
            'campaign_id': campaign_id,
            'generation_metadata': {
                'enhanced_research_enabled': request.enable_enhanced_research,
                'tracking_enabled': request.track_performance,
                'generated_at': datetime.now().isoformat()
            }
        }
        
        # Add enhanced research if available
        if enhanced_research:
            response_data['enhanced_research'] = enhanced_research.model_dump()
        
        return JSONResponse(content=response_data)
        
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/analytics/track-event")
async def track_email_event(request: TrackEmailEventRequest) -> AnalyticsResponse:
    """Track email events (opens, clicks, replies, etc.)"""
    try:
        analytics_storage.add_email_event(
            request.tracking_id,
            request.event_type,
            request.metadata
        )
        
        # Update campaign stats if tracking belongs to a campaign
        tracking = analytics_storage.get_email_tracking(request.tracking_id)
        if tracking and tracking.campaign_id:
            analytics_storage.update_campaign_stats(tracking.campaign_id)
        
        return AnalyticsResponse(
            success=True,
            data={'event_recorded': True},
            message=f"Event '{request.event_type}' tracked successfully"
        )
    except Exception as e:
        return AnalyticsResponse(
            success=False,
            data={},
            message=f"Failed to track event: {str(e)}"
        )


@app.get("/analytics/dashboard")
async def get_analytics_dashboard(days: int = 30) -> AnalyticsResponse:
    """Get analytics dashboard data"""
    try:
        dashboard_data = analytics_storage.get_dashboard_data(days)
        return AnalyticsResponse(
            success=True,
            data=dashboard_data.model_dump(),
            message="Dashboard data retrieved successfully"
        )
    except Exception as e:
        return AnalyticsResponse(
            success=False,
            data={},
            message=f"Failed to get dashboard data: {str(e)}"
        )


@app.get("/analytics/campaign/{campaign_id}")
async def get_campaign_analytics(campaign_id: str) -> AnalyticsResponse:
    """Get analytics for a specific campaign"""
    try:
        campaign = analytics_storage.get_campaign(campaign_id)
        if not campaign:
            return AnalyticsResponse(
                success=False,
                data={},
                message="Campaign not found"
            )
        
        # Update stats before returning
        analytics_storage.update_campaign_stats(campaign_id)
        updated_campaign = analytics_storage.get_campaign(campaign_id)
        
        return AnalyticsResponse(
            success=True,
            data=updated_campaign.model_dump(),
            message="Campaign analytics retrieved successfully"
        )
    except Exception as e:
        return AnalyticsResponse(
            success=False,
            data={},
            message=f"Failed to get campaign analytics: {str(e)}"
        )


@app.get("/analytics/campaigns")
async def get_all_campaigns() -> AnalyticsResponse:
    """Get all campaigns"""
    try:
        campaigns = analytics_storage.get_all_campaigns()
        return AnalyticsResponse(
            success=True,
            data={'campaigns': [c.model_dump() for c in campaigns]},
            message="All campaigns retrieved successfully"
        )
    except Exception as e:
        return AnalyticsResponse(
            success=False,
            data={},
            message=f"Failed to get campaigns: {str(e)}"
        )


@app.get("/analytics/prospect/{prospect_email}")
async def get_prospect_analytics(prospect_email: str) -> AnalyticsResponse:
    """Get analytics for a specific prospect"""
    try:
        tracking_records = analytics_storage.get_tracking_by_prospect(prospect_email)
        return AnalyticsResponse(
            success=True,
            data={'tracking_records': [r.model_dump() for r in tracking_records]},
            message="Prospect analytics retrieved successfully"
        )
    except Exception as e:
        return AnalyticsResponse(
            success=False,
            data={},
            message=f"Failed to get prospect analytics: {str(e)}"
        )


@app.post("/analytics/cleanup")
async def cleanup_old_analytics(days: int = 90) -> AnalyticsResponse:
    """Clean up old analytics data"""
    try:
        analytics_storage.cleanup_old_data(days)
        return AnalyticsResponse(
            success=True,
            data={'cleaned_days': days},
            message=f"Analytics data older than {days} days cleaned up"
        )
    except Exception as e:
        return AnalyticsResponse(
            success=False,
            data={},
            message=f"Failed to cleanup analytics: {str(e)}"
        )


# === EMAIL TRACKING ENDPOINTS ===

@app.get("/track/click/{tracking_id}")
async def track_email_click(tracking_id: str, url: str):
    """
    Email click tracking endpoint.
    Logs the click event and redirects to the original URL.
    """
    try:
        # Log the click event
        analytics_storage.add_email_event(tracking_id, 'clicked', {'url': url})
        
        # Update campaign stats
        tracking = analytics_storage.get_email_tracking(tracking_id)
        if tracking and tracking.campaign_id:
            analytics_storage.update_campaign_stats(tracking.campaign_id)
        
        # Redirect to original URL
        from starlette.responses import RedirectResponse
        return RedirectResponse(url=url, status_code=302)
        
    except Exception as e:
        # If tracking fails, still redirect to the original URL
        from starlette.responses import RedirectResponse
        return RedirectResponse(url=url, status_code=302)


@app.get("/track/open/{tracking_id}")
async def track_email_open(tracking_id: str):
    """
    Email open tracking pixel endpoint.
    Returns a 1x1 transparent pixel and logs the open event.
    """
    try:
        # Log the open event
        analytics_storage.add_email_event(tracking_id, 'opened')
        
        # Update campaign stats
        tracking = analytics_storage.get_email_tracking(tracking_id)
        if tracking and tracking.campaign_id:
            analytics_storage.update_campaign_stats(tracking.campaign_id)
        
        # Return 1x1 transparent PNG pixel
        import base64
        pixel_data = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=')
        
        from starlette.responses import Response
        return Response(
            content=pixel_data,
            media_type="image/png",
            headers={
                "Cache-Control": "no-cache, no-store, must-revalidate",
                "Pragma": "no-cache",
                "Expires": "0"
            }
        )
    except Exception as e:
        # Return pixel even if tracking fails
        import base64
        pixel_data = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=')
        from starlette.responses import Response
        return Response(content=pixel_data, media_type="image/png")


# Mount static files for frontend
app.mount("/", StaticFiles(directory=DIST_DIR, html=True), name="static")
