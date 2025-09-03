from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from starlette.responses import FileResponse
from fastapi.responses import JSONResponse

from .models import GenerationRequest, GenerationResponse, UserRegister, UserLogin, AuthResponse, EmailAccount, EmailAccountCreate
from .agents.pipeline import generate_emails


from pathlib import Path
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


from .models import BatchEmailRequest, BatchEmailResponse
import asyncio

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


from .models import SendEmailRequest, SendEmailResponse, SendBatchEmailsRequest, SendBatchEmailsResponse
from .utils.email_sender import email_sender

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


from .models import BulkAutomationRequest, BulkAutomationResponse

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
from typing import Dict, Any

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

from .config import SENDGRID_API_KEY, MAILGUN_API_KEY, MAILGUN_DOMAIN, SMTP_HOST, SMTP_USERNAME, FROM_EMAIL
