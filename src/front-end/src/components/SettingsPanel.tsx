import React, { useEffect, useState } from 'react';
import { getEnvVars, saveEnvVars } from '../api';
import { EmailProviderHelp } from './EmailProviderHelp';
import { detectProviderFromApiKey, getModelsForProvider, getProviderDisplayName } from '../utils/modelOptions';

type EmailProvider = 'smtp' | 'sendgrid' | 'mailgun';

export const SettingsPanel: React.FC = () => {
  const [envItems, setEnvItems] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // UI State derived from env
  const [provider, setProvider] = useState<EmailProvider>('smtp');
  const [fromEmail, setFromEmail] = useState('');
  const [fromName, setFromName] = useState('');

  // SMTP
  const [smtpHost, setSmtpHost] = useState('');
  const [smtpPort, setSmtpPort] = useState('587');
  const [smtpUser, setSmtpUser] = useState('');
  const [smtpPass, setSmtpPass] = useState('');

  // SendGrid
  const [sendgridKey, setSendgridKey] = useState('');

  // Mailgun
  const [mailgunKey, setMailgunKey] = useState('');
  const [mailgunDomain, setMailgunDomain] = useState('');

  // LLM
  const [llmKey, setLlmKey] = useState('');
  const [model, setModel] = useState('');
  
  // Detect provider from API key
  const detectedProvider = detectProviderFromApiKey(llmKey);
  const availableModels = getModelsForProvider(detectedProvider);
  const providerDisplayName = getProviderDisplayName(detectedProvider);

  const read = (k: string) => envItems[k] ?? '';

  const refresh = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getEnvVars();
      const dict: Record<string, string> = {};
      for (const v of (res.vars || [])) dict[v.key] = v.value ?? '';
      setEnvItems(dict);

      // Infer provider based on present keys
      const hasSendgrid = !!dict['SENDGRID_API_KEY'];
      const hasMailgun = !!dict['MAILGUN_API_KEY'] || !!dict['MAILGUN_DOMAIN'];
      const detected: EmailProvider = hasSendgrid ? 'sendgrid' : hasMailgun ? 'mailgun' : 'smtp';
      setProvider(detected);

      // Populate UI fields
      setFromEmail(read('FROM_EMAIL'));
      setFromName(read('FROM_NAME'));

      setSmtpHost(read('SMTP_HOST') || 'smtp.gmail.com');
      setSmtpPort(read('SMTP_PORT') || '587');
      setSmtpUser(read('SMTP_USERNAME'));
      setSmtpPass(read('SMTP_PASSWORD'));

      setSendgridKey(read('SENDGRID_API_KEY'));

      setMailgunKey(read('MAILGUN_API_KEY'));
      setMailgunDomain(read('MAILGUN_DOMAIN'));

      // LLM: use single LLM_API_KEY for all providers
      const llmExisting = read('LLM_API_KEY');
      setLlmKey(llmExisting);
      setModel(read('MODEL'));
    } catch (e: any) {
      setError(e?.message || 'Failed to load env vars');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { refresh(); }, []);

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      const updates: Record<string, string> = {};

      // Common sender identity
      updates['FROM_EMAIL'] = fromEmail;
      updates['FROM_NAME'] = fromName;

      // Reset all provider-specific keys first to avoid leakage
      updates['SENDGRID_API_KEY'] = '';
      updates['MAILGUN_API_KEY'] = '';
      updates['MAILGUN_DOMAIN'] = '';
      updates['SMTP_HOST'] = '';
      updates['SMTP_PORT'] = '';
      updates['SMTP_USERNAME'] = '';
      updates['SMTP_PASSWORD'] = '';

      if (provider === 'sendgrid') {
        updates['SENDGRID_API_KEY'] = sendgridKey;
      } else if (provider === 'mailgun') {
        updates['MAILGUN_API_KEY'] = mailgunKey;
        updates['MAILGUN_DOMAIN'] = mailgunDomain;
      } else {
        updates['SMTP_HOST'] = smtpHost;
        updates['SMTP_PORT'] = smtpPort || '587';
        updates['SMTP_USERNAME'] = smtpUser;
        updates['SMTP_PASSWORD'] = smtpPass;
      }

      // LLM: use single LLM_API_KEY for all providers
      updates['LLM_API_KEY'] = llmKey || '';

      // Model
      updates['MODEL'] = model || 'groq/llama3-8b-8192';

      const res = await saveEnvVars(updates);
      await refresh();
      alert(`Saved: ${res.saved.join(', ')}`);
    } catch (e: any) {
      setError(e?.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const ProviderFields = () => {
    if (provider === 'sendgrid') {
      return (
        <div className="grid grid-cols-1 gap-3">
          <div>
            <label className="block text-sm font-medium mb-1">SendGrid API Key</label>
            <input type="password" value={sendgridKey} onChange={e=>setSendgridKey(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500" placeholder="SG.xxxx" />
          </div>
        </div>
      );
    }
    if (provider === 'mailgun') {
      return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium mb-1">Mailgun API Key</label>
            <input type="password" value={mailgunKey} onChange={e=>setMailgunKey(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500" placeholder="key-xxxx" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Mailgun Domain</label>
            <input type="text" value={mailgunDomain} onChange={e=>setMailgunDomain(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500" placeholder="sandbox123.mailgun.org" />
          </div>
        </div>
      );
    }
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium mb-1">SMTP Host</label>
          <input type="text" value={smtpHost} onChange={e=>setSmtpHost(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500" placeholder="smtp.gmail.com" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">SMTP Port</label>
          <input type="number" value={smtpPort} onChange={e=>setSmtpPort(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500" placeholder="587" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">SMTP Username</label>
          <input type="text" value={smtpUser} onChange={e=>setSmtpUser(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500" placeholder="you@gmail.com" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">SMTP Password</label>
          <input type="password" value={smtpPass} onChange={e=>setSmtpPass(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500" placeholder="App Password" />
        </div>
      </div>
    );
  };

  return (
    <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm border border-gray-200 dark:border-gray-800 p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Settings</h2>
        <div className="flex items-center gap-2">
          <button onClick={refresh} disabled={loading} className="px-3 py-2 text-sm rounded-lg border">Refresh</button>
          <button onClick={save} disabled={saving} className="px-3 py-2 text-sm rounded-lg bg-blue-600 text-white">Save</button>
        </div>
      </div>
      {error && <div className="text-red-600 text-sm mb-3">{error}</div>}
      {loading ? (
        <div className="text-sm text-gray-500">Loading...</div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium mb-1">From Email</label>
              <input type="email" value={fromEmail} onChange={e=>setFromEmail(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500" placeholder="noreply@yourdomain.com" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">From Name</label>
              <input type="text" value={fromName} onChange={e=>setFromName(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500" placeholder="Your Company" />
            </div>
          </div>

          <div>
            <div className="flex items-center space-x-2 mb-2">
              <label className="block text-sm font-medium">Email Provider</label>
              <EmailProviderHelp provider={provider} />
            </div>
            <div className="flex gap-2">
              <select value={provider} onChange={e=>setProvider(e.target.value as EmailProvider)} className="px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm text-gray-900 dark:text-gray-100">
                <option value="smtp">SMTP / Gmail</option>
                <option value="sendgrid">SendGrid</option>
                <option value="mailgun">Mailgun</option>
              </select>
            </div>
            <div className="mt-3">
              {ProviderFields()}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium mb-1">LLM API Key</label>
              <input type="password" value={llmKey} onChange={e=>setLlmKey(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500" placeholder="Enter your API key" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">
                Model
                {detectedProvider !== 'unknown' && (
                  <span className="ml-2 text-xs text-gray-500 dark:text-gray-400">
                    ({providerDisplayName})
                  </span>
                )}
              </label>
              {availableModels.length > 0 ? (
                <select 
                  value={model} 
                  onChange={e => setModel(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm text-gray-900 dark:text-gray-100"
                >
                  <option value="">Select a model...</option>
                  {availableModels.map((modelOption) => (
                    <option key={modelOption.value} value={modelOption.value}>
                      {modelOption.label}
                      {modelOption.description && ` - ${modelOption.description}`}
                    </option>
                  ))}
                </select>
              ) : (
                <div className="space-y-2">
                  <input 
                    type="text" 
                    value={model} 
                    onChange={e => setModel(e.target.value)} 
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500" 
                    placeholder="Enter model name manually"
                  />
                  {detectedProvider === 'unknown' && llmKey && (
                    <p className="text-xs text-amber-600 dark:text-amber-400">
                      ⚠️ API key format not recognized. Please enter the model name manually.
                    </p>
                  )}
                  {!llmKey && (
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      Enter your API key above to see available models.
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
