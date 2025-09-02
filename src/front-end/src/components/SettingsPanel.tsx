import React, { useEffect, useState } from 'react';
import { getEnvVars, saveEnvVars } from '../api';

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

      // LLM: prefer an existing single key if present, else any provider key
      const llmExisting = read('LLM_API_KEY')
        || read('OPENAI_API_KEY')
        || read('ANTHROPIC_API_KEY')
        || read('GEMINI_API_KEY')
        || read('GROQ_API_KEY')
        || read('OPENROUTER_API_KEY')
        || read('LITELLM_API_KEY');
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

      // LLM: keep only a single canonical key
      updates['LLM_API_KEY'] = llmKey || '';
      // Ensure any legacy provider-specific keys are cleared
      updates['OPENAI_API_KEY'] = '';
      updates['ANTHROPIC_API_KEY'] = '';
      updates['GEMINI_API_KEY'] = '';
      updates['GROQ_API_KEY'] = '';
      updates['OPENROUTER_API_KEY'] = '';
      updates['LITELLM_API_KEY'] = '';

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
            <label className="block text-sm font-medium mb-2">Email Provider</label>
            <div className="flex gap-2">
              <select value={provider} onChange={e=>setProvider(e.target.value as EmailProvider)} className="px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm text-gray-900 dark:text-gray-100">
                <option value="smtp">SMTP</option>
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
              <input type="password" value={llmKey} onChange={e=>setLlmKey(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500" placeholder="key for OpenAI/Anthropic/Gemini/etc." />
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Used for any supported provider via LiteLLM. We'll map it to all provider keys.</p>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Model</label>
              <input type="text" value={model} onChange={e=>setModel(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500" placeholder="gpt-4o-mini or groq/llama3-8b-8192" />
            </div>
          </div>
        </div>
      )}
      <p className="text-xs text-gray-500 dark:text-gray-400 mt-4">Values are saved to the server's .env file.</p>
    </div>
  );
};
