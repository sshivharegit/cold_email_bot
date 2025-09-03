export interface UserDetails {
  name: string;
  company: string;
  position: string;
  email: string;
  phone: string;
  tone: string;
  callToAction: string;
  companyUrl?: string;
  logoUrl?: string;
}

export interface Prospect {
  id: string;
  name: string;
  email: string;
  company: string;
  position?: string;
  [key: string]: any;
}

export interface GeneratedEmail {
  prospectId: string;
  subject: string;
  content: string;
  prospect: Prospect;
  html?: string;
  status?: 'generating' | 'generated' | 'sending' | 'sent' | 'failed';
  generatedAt?: string;
  sentAt?: string;
}

export type ActionType = 'preview' | 'preview-all' | 'start-automation';