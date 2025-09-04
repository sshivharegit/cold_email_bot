from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field, HttpUrl
from datetime import datetime
import uuid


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


# === ANALYTICS & TRACKING MODELS ===

class EmailEvent(BaseModel):
    event_type: str  # 'sent', 'delivered', 'opened', 'clicked', 'replied', 'bounced', 'unsubscribed'
    timestamp: datetime
    metadata: Optional[Dict[str, Any]] = None

class EmailTracking(BaseModel):
    tracking_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    campaign_id: Optional[str] = None
    prospect_email: str
    subject: str
    sent_at: datetime
    events: List[EmailEvent] = Field(default_factory=list)
    open_count: int = 0
    click_count: int = 0
    replied: bool = False
    bounced: bool = False

class CampaignAnalytics(BaseModel):
    campaign_id: str
    name: str
    created_at: datetime
    total_sent: int = 0
    total_delivered: int = 0
    total_opened: int = 0
    total_clicked: int = 0
    total_replied: int = 0
    total_bounced: int = 0
    open_rate: float = 0.0
    click_rate: float = 0.0
    reply_rate: float = 0.0
    bounce_rate: float = 0.0

class AnalyticsDashboard(BaseModel):
    total_campaigns: int
    total_emails_sent: int
    overall_open_rate: float
    overall_reply_rate: float
    recent_campaigns: List[CampaignAnalytics]
    top_performing_subjects: List[Dict[str, Any]]
    engagement_trends: List[Dict[str, Any]]

# === ENHANCED RESEARCH MODELS ===

class SocialIntelligence(BaseModel):
    linkedin_profile: Optional[str] = None
    recent_posts: List[str] = Field(default_factory=list)
    shared_connections: List[str] = Field(default_factory=list)
    recent_job_changes: Optional[Dict[str, Any]] = None
    social_activity_summary: Optional[str] = None

class CompanyIntelligence(BaseModel):
    recent_news: List[str] = Field(default_factory=list)
    funding_info: Optional[Dict[str, Any]] = None
    tech_stack: List[str] = Field(default_factory=list)
    hiring_patterns: List[str] = Field(default_factory=list)
    competitor_analysis: Optional[str] = None
    growth_signals: List[str] = Field(default_factory=list)

class EnhancedResearchResult(BaseModel):
    basic_research: str
    social_intelligence: Optional[SocialIntelligence] = None
    company_intelligence: Optional[CompanyIntelligence] = None
    research_confidence_score: float = 0.0
    key_insights: List[str] = Field(default_factory=list)
    personalization_opportunities: List[str] = Field(default_factory=list)

# === ENHANCED GENERATION MODELS ===

class EnhancedGenerationRequest(BaseModel):
    profile: ClientProfile
    links: List[HttpUrl] = Field(default_factory=list)
    tone: Optional[str] = None
    length: Optional[str] = None
    call_to_action: Optional[str] = None
    num_variants: int = Field(3, ge=1, le=6)
    include_critic: bool = Field(False)
    
    # NEW OPTIONAL FEATURES
    enable_enhanced_research: bool = Field(False, description="Enable social/company intelligence gathering")
    enable_performance_prediction: bool = Field(False, description="Predict email performance scores")
    campaign_id: Optional[str] = None
    track_performance: bool = Field(False, description="Enable email tracking and analytics")

class PerformanceScore(BaseModel):
    overall_score: float = Field(ge=0, le=100)
    deliverability_score: float = Field(ge=0, le=100)
    engagement_score: float = Field(ge=0, le=100)
    personalization_score: float = Field(ge=0, le=100)
    factors: List[str] = Field(default_factory=list)

class EnhancedEmailVariant(BaseModel):
    subject: str
    body: str
    framework: Optional[str] = None
    critique: Optional[str] = None
    
    # NEW OPTIONAL FIELDS
    performance_score: Optional[PerformanceScore] = None
    tracking_id: Optional[str] = None
    personalization_elements: List[str] = Field(default_factory=list)

class EnhancedGenerationResponse(BaseModel):
    research_summary: str
    variants: List[EnhancedEmailVariant]
    
    # NEW OPTIONAL FIELDS
    enhanced_research: Optional[EnhancedResearchResult] = None
    campaign_id: Optional[str] = None
    generation_metadata: Dict[str, Any] = Field(default_factory=dict)

# === API REQUEST/RESPONSE MODELS ===

class TrackEmailEventRequest(BaseModel):
    tracking_id: str
    event_type: str
    metadata: Optional[Dict[str, Any]] = None

class AnalyticsQueryRequest(BaseModel):
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    campaign_ids: Optional[List[str]] = None
    prospect_emails: Optional[List[str]] = None

class AnalyticsResponse(BaseModel):
    success: bool
    data: Dict[str, Any]
    message: Optional[str] = None
