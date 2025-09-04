from typing import List, Optional
from pydantic import BaseModel, Field, HttpUrl


class ClientProfile(BaseModel):
    email: Optional[str] = Field(None, description="Target person's email")
    name: Optional[str] = Field(None, description="Target person's name")
    role: Optional[str] = Field(None, description="Target person's role/title")
    company: Optional[str] = Field(None, description="Target company name")
    industry: Optional[str] = None
    context: Optional[str] = Field(None, description="Extra context from CSV to guide the LLM")
    value_proposition: Optional[str] = Field(
        None, description="Your offering's value proposition for this target"
    )
    pain_points: Optional[List[str]] = None
    social_links: Optional[List[HttpUrl]] = None


class GenerationRequest(BaseModel):
    profile: ClientProfile
    links: List[HttpUrl] = Field(
        default_factory=list, description="Links about the company/person to research"
    )
    tone: Optional[str] = Field(
        None, description="Tone preference: friendly, professional, witty, etc."
    )
    length: Optional[str] = Field(
        None, description="Short, medium, long, or specific word count"
    )
    call_to_action: Optional[str] = Field(
        None, description="Desired CTA, e.g., '15-min intro call'"
    )
    num_variants: int = Field(3, ge=1, le=6)
    include_critic: bool = Field(False)


class EmailVariant(BaseModel):
    subject: str
    body: str
    framework: Optional[str] = None
    critique: Optional[str] = None


class GenerationResponse(BaseModel):
    research_summary: str
    variants: List[EmailVariant]


class BatchEmailRequest(BaseModel):
    profiles: List[ClientProfile]
    links: List[HttpUrl] = Field(default_factory=list)
    tone: Optional[str] = None
    length: Optional[str] = None
    call_to_action: Optional[str] = None
    num_variants: int = Field(1, ge=1, le=3)
    include_critic: bool = Field(False)
    delay_seconds: int = Field(2, ge=1, le=10, description="Delay between API calls")
    max_concurrency: int = Field(3, ge=1, le=10, description="Max parallel generations")


class BatchEmailResponse(BaseModel):
    results: List[GenerationResponse]
    total_processed: int
    errors: List[str]


# Email Provider Configuration
class EmailProviderConfig(BaseModel):
    # Common From overrides
    from_email: Optional[str] = None
    from_name: Optional[str] = None
    # SMTP
    smtp_host: Optional[str] = None
    smtp_port: Optional[int] = None
    smtp_username: Optional[str] = None
    smtp_password: Optional[str] = None
    # SendGrid
    sendgrid_api_key: Optional[str] = None
    # Mailgun
    mailgun_api_key: Optional[str] = None
    mailgun_domain: Optional[str] = None


class SendEmailRequest(BaseModel):
    to_email: str = Field(..., description="Recipient email address")
    subject: str = Field(..., description="Email subject")
    body: str = Field(..., description="Email body")
    provider: Optional[str] = Field("auto", description="Email provider: sendgrid, mailgun, smtp, or auto")
    html_body: Optional[str] = Field(None, description="Optional HTML body; if provided, email will be sent as multipart/alternative")
    provider_config: Optional[EmailProviderConfig] = Field(
        default=None,
        description="Optional email provider configuration overrides for this request"
    )


class SendEmailResponse(BaseModel):
    success: bool
    message: str
    provider_used: Optional[str] = None


class SendBatchEmailsRequest(BaseModel):
    emails: List[SendEmailRequest]
    delay_seconds: int = Field(2, ge=1, le=10, description="Delay between sends")


class SendBatchEmailsResponse(BaseModel):
    total_sent: int
    total_failed: int
    results: List[SendEmailResponse]


class BulkAutomationRequest(BaseModel):
    company_name: Optional[str] = Field(None, description="Your company name")
    your_role: Optional[str] = Field(None, description="Your role/title")
    your_name: Optional[str] = Field(None, description="Your full name for signature")
    your_contact: Optional[str] = Field(None, description="Your contact info for signature")
    value_proposition: Optional[str] = Field(None, description="What you help companies achieve")
    pain_points: Optional[List[str]] = Field(default=None, description="Target pain points")
    prospects: List[ClientProfile] = Field(..., description="List of prospects to email")
    tone: Optional[str] = Field("professional", description="Email tone")
    call_to_action: Optional[str] = Field("15-min call", description="Desired CTA")
    research_links: Optional[List[HttpUrl]] = Field(default_factory=list)
    include_critic: bool = Field(False, description="Include quality analysis")
    auto_send: bool = Field(False, description="Automatically send emails after generation")
    email_provider: Optional[str] = Field("auto", description="sendgrid, mailgun, smtp, or auto")
    delay_seconds: int = Field(2, ge=1, le=10, description="Delay between sends")
    max_concurrency: int = Field(3, ge=1, le=10, description="Max parallel generations")


class BulkAutomationResponse(BaseModel):
    total_prospects: int
    emails_generated: int
    emails_sent: int
    success_rate: float
    results: List[GenerationResponse]
    send_results: Optional[dict] = None


# Authentication Models
class UserRegister(BaseModel):
    email: str = Field(..., description="User email address")
    password: str = Field(..., min_length=6, description="User password (min 6 characters)")
    full_name: str = Field(..., description="User's full name")


class UserLogin(BaseModel):
    email: str = Field(..., description="User email address")
    password: str = Field(..., description="User password")


class AuthResponse(BaseModel):
    success: bool
    message: str
    user: Optional[dict] = None


class EmailAccount(BaseModel):
    id: str
    name: str
    email: str
    provider: str  # 'smtp', 'sendgrid', 'mailgun'
    is_active: bool = True
    created_at: str


class EmailAccountCreate(BaseModel):
    name: str = Field(..., description="Account display name")
    email: str = Field(..., description="Email address")
    provider: str = Field(..., description="Email provider")
    config: dict = Field(..., description="Provider-specific configuration")

# Email Review Models
class ReceivedEmail(BaseModel):
    id: str
    from_email: str
    from_name: str
    subject: str
    received_at: str
    body: str
    is_read: bool
    critique: Optional[str] = None

class EmailCritiqueRequest(BaseModel):
    email_id: str

class EmailCritiqueResponse(BaseModel):
    email_id: str
    critique: str
    success: bool
