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
  provider_config?: EmailProviderConfig;
}

export interface SendBatchEmailsRequest {
  emails: SendEmailRequest[];
  delay_seconds: number;
}

export interface EmailProviderConfig {
  // Common From overrides
  from_email?: string;
  from_name?: string;
  // SMTP
  smtp_host?: string;
  smtp_port?: number;
  smtp_username?: string;
  smtp_password?: string;
  // SendGrid
  sendgrid_api_key?: string;
  // Mailgun
  mailgun_api_key?: string;
  mailgun_domain?: string;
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

// ----- Settings: Environment Variables -----
export interface EnvVarItem { key: string; value: string }
export interface EnvVarsResponse { vars: EnvVarItem[] }

export async function getEnvVars(): Promise<EnvVarsResponse> {
  const res = await fetch(`${BASE}/env_vars`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function saveEnvVars(updates: Record<string, string>): Promise<{ saved: string[]; env_path: string }> {
  const res = await fetch(`${BASE}/env_vars`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ updates }),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
