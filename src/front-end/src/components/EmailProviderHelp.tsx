import React, { useState } from 'react';
import { HelpCircle, X, ExternalLink, Copy, CheckCircle } from 'lucide-react';

interface EmailProviderHelpProps {
  provider: 'smtp' | 'sendgrid' | 'mailgun';
}

const PROVIDER_INSTRUCTIONS = {
  smtp: {
    title: 'How to set up SMTP with Gmail',
    bullets: [
      'Go to your Google Account → Security',
      'Enable 2-Step Verification if it\'s not already on',
      'Under "App Passwords", generate a new password',
      'App: choose Mail',
      'Device: choose your device (or "Other" → name it)',
      'Copy the generated 16-character password',
      'This is your SMTP Password',
      'Your SMTP Username is simply your Gmail address'
    ],
    tip: 'If you don\'t want to use SMTP, you can send emails using the API key option instead.',
    links: [
      { text: 'Google Account Security', url: 'https://myaccount.google.com/security' },
      { text: 'App Passwords', url: 'https://myaccount.google.com/apppasswords' }
    ]
  },
  sendgrid: {
    title: 'How to set up SendGrid',
    bullets: [
      'Sign up for a free SendGrid account',
      'Verify your email address',
      'Complete sender identity verification',
      'Go to Settings → API Keys',
      'Create a new API Key with "Full Access" permissions',
      'Copy the API key (starts with SG.)',
      'Use your verified email as the "From Email"'
    ],
    tip: 'SendGrid offers 100 free emails per day. Perfect for testing and small campaigns.',
    links: [
      { text: 'Sign up for SendGrid', url: 'https://signup.sendgrid.com/' },
      { text: 'Create API Key', url: 'https://app.sendgrid.com/settings/api_keys' }
    ]
  },
  mailgun: {
    title: 'How to set up Mailgun',
    bullets: [
      'Sign up for a Mailgun account (free tier available)',
      'Add your domain or use sandbox domain for testing',
      'Complete domain verification (add DNS records)',
      'Go to Settings → API Keys',
      'Copy your Private API key (starts with key-)',
      'Note your domain name for configuration',
      'Use your domain email as "From Email"'
    ],
    tip: 'Mailgun sandbox domain works great for testing. You can send to authorized recipients.',
    links: [
      { text: 'Sign up for Mailgun', url: 'https://signup.mailgun.com/' },
      { text: 'API Keys', url: 'https://app.mailgun.com/app/account/security/api_keys' }
    ]
  }
};

export const EmailProviderHelp: React.FC<EmailProviderHelpProps> = ({ provider }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [copiedText, setCopiedText] = useState<string | null>(null);

  const instructions = PROVIDER_INSTRUCTIONS[provider];

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedText(text);
      setTimeout(() => setCopiedText(null), 2000);
    } catch (err) {
      console.error('Failed to copy text:', err);
    }
  };

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="p-1 text-gray-400 hover:text-blue-600 transition-colors"
        title={`Setup instructions for ${instructions.title}`}
      >
        <HelpCircle className="w-5 h-5" />
      </button>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center p-4 z-50">
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl max-w-4xl w-full max-h-[85vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-8 border-b border-gray-100 dark:border-gray-800">
          <h2 className="text-2xl font-normal text-gray-900 dark:text-gray-100">
            {instructions.title}
          </h2>
          <button
            onClick={() => setIsOpen(false)}
            className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="p-8">
          {/* Bullet Points */}
          <div className="space-y-3 mb-8">
            {instructions.bullets.map((bullet, index) => (
              <div key={index} className="flex items-start space-x-3">
                <div className="flex-shrink-0 w-2 h-2 bg-blue-500 rounded-full mt-2"></div>
                <p className="text-base text-gray-700 dark:text-gray-300 leading-relaxed">
                  {bullet}
                </p>
              </div>
            ))}
          </div>

          {/* Tip */}
          {instructions.tip && (
            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-6 mb-8">
              <div className="flex items-start space-x-3">
                <span className="text-xl">⚡</span>
                <div>
                  <h4 className="text-base font-medium text-blue-900 dark:text-blue-100 mb-1">Tip:</h4>
                  <p className="text-base text-blue-800 dark:text-blue-200">
                    {instructions.tip}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Links */}
          {instructions.links && instructions.links.length > 0 && (
            <div className="space-y-3">
              <h4 className="text-base font-medium text-gray-900 dark:text-gray-100 mb-4">
                Helpful Links:
              </h4>
              {instructions.links.map((link, index) => (
                <a
                  key={index}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center space-x-2 text-blue-600 hover:text-blue-700 text-base mb-2 block"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>{link.text}</span>
                </a>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-8 border-t border-gray-100 dark:border-gray-800">
          <div className="flex justify-end">
            <button
              onClick={() => setIsOpen(false)}
              className="px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors text-base font-normal"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
