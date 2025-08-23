export interface ClientProfile {
  email?: string;
  name?: string;
  role?: string;
  company?: string;
  industry?: string;
  context?: string;
  value_proposition?: string;
  pain_points?: string[];
  social_links?: string[];
}

export interface GenerationRequest {
  profile: ClientProfile;
  links: string[];
  tone?: string;
  length?: string;
  call_to_action?: string;
  num_variants: number;
  include_critic: boolean;
}

export interface EmailVariant {
  subject: string;
  body: string;
  framework?: string;
  critique?: string;
}

export interface GenerationResponse {
  research_summary: string;
  variants: EmailVariant[];
}

export interface BatchEmailRequest {
  profiles: ClientProfile[];
  links: string[];
  tone?: string;
  length?: string;
  call_to_action?: string;
  num_variants: number;
  include_critic: boolean;
  delay_seconds: number;
  max_concurrency?: number;
}

export interface BatchEmailResponse {
  results: GenerationResponse[];
  total_processed: number;
  errors: string[];
}

const BASE = ''; // relative to same origin; works in production when served by FastAPI

export async function generateEmailAPI(req: GenerationRequest): Promise<GenerationResponse> {
  const res = await fetch(`${BASE}/generate_email`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(req),
  });
  if (!res.ok) {
    const msg = await res.text();
    throw new Error(msg || 'Failed to generate email');
  }
  return res.json();
}

export async function batchGenerateEmailsAPI(req: BatchEmailRequest): Promise<BatchEmailResponse> {
  const res = await fetch(`${BASE}/batch_generate_emails`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(req),
  });
  if (!res.ok) {
    const msg = await res.text();
    throw new Error(msg || 'Failed to batch generate emails');
  }
  return res.json();
}

export interface SendEmailRequest {
  to_email: string;
  subject: string;
  body: string;
  provider?: string; // 'auto' | 'sendgrid' | 'mailgun' | 'smtp'
  html_body?: string;
}

export interface SendBatchEmailsRequest {
  emails: SendEmailRequest[];
  delay_seconds: number;
}

export interface SendEmailResponse {
  success: boolean;
  message: string;
  provider_used?: string | null;
}

export interface SendBatchEmailsResponse {
  total_sent: number;
  total_failed: number;
  results: SendEmailResponse[];
}

export async function sendBatchEmailsAPI(req: SendBatchEmailsRequest): Promise<SendBatchEmailsResponse> {
  const res = await fetch(`${BASE}/send_batch_emails`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(req),
  });
  if (!res.ok) {
    const msg = await res.text();
    throw new Error(msg || 'Failed to send batch emails');
  }
  return res.json();
}
