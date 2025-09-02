import { useEffect, useState } from 'react';
import { Loader2, CheckCircle } from 'lucide-react';
import { Header } from './components/Header';
import { UserDetailsForm } from './components/UserDetailsForm';
import { CSVUpload } from './components/CSVUpload';
import { ActionButtons } from './components/ActionButtons';
import { BatchView } from './components/BatchView';
import { Sidebar } from './components/Sidebar';
import { SettingsPanel } from './components/SettingsPanel';
import { SingleProspectForm } from './components/SingleProspectForm';
import { VariantPicker } from './components/VariantPicker';
import { UserDetails, Prospect, GeneratedEmail, ActionType } from './types';
import { generateEmailAPI, batchGenerateEmailsAPI, sendBatchEmailsAPI } from './api';

function App() {
  const [userDetails, setUserDetails] = useState<UserDetails>({
    name: '',
    company: '',
    position: '',
    email: '',
    phone: '',
    tone: '',
    callToAction: '',
  });

  const [prospects, setProspects] = useState<Prospect[]>([]);
  const [generatedEmails, setGeneratedEmails] = useState<GeneratedEmail[]>([]);
  // Batch mode variants and selection per prospect
  const [batchVariants, setBatchVariants] = useState<{ subject: string; body: string }[][]>([]);
  const [batchSelectedIdx, setBatchSelectedIdx] = useState<number[]>([]);
  // Optional UX: explicitly kept/confirmed variant per prospect (-1 means none yet)
  const [batchKeptIdx, setBatchKeptIdx] = useState<number[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingAction, setProcessingAction] = useState<ActionType>();
  const [mode, setMode] = useState<'home'|'single'|'batch'|'settings'>('home');
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  // Theme: 'light' | 'dark' | 'system' with persistence
  const [theme, setTheme] = useState<'light' | 'dark' | 'system'>('system');
  // Background: 'none' | 'grid' | 'gradient' | 'img1' | 'img2'
  const [background, setBackground] = useState<string>('none');
  // Sending state for batch
  const [isSending, setIsSending] = useState<boolean>(false);
  const [lastSendResult, setLastSendResult] = useState<{ sent: number; failed: number } | null>(null);

  // Email sending settings (provider + optional config)
  const [emailProvider, setEmailProvider] = useState<'auto' | 'smtp' | 'sendgrid' | 'mailgun'>('auto');
  const [emailProviderConfig, setEmailProviderConfig] = useState<{[k: string]: any}>({});

  // Single mode state
  const [singleProspect, setSingleProspect] = useState<Prospect>({ id: 'single-1', name: '', email: '', company: '', position: '' });
  const [singleVariants, setSingleVariants] = useState<{subject: string; body: string;}[]>([]);
  const [singleSelected, setSingleSelected] = useState<number | null>(null);
  const [isSendingSingle, setIsSendingSingle] = useState<boolean>(false);
  const [singleSent, setSingleSent] = useState<boolean>(false);

  const isFormValid = Boolean(
    userDetails.name && userDetails.company && userDetails.position &&
    userDetails.email && userDetails.phone && userDetails.tone
  );

  // Persist user details to localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem('icebreaker_user_details');
      if (saved) {
        setUserDetails(JSON.parse(saved));
      }
      const prov = localStorage.getItem('icebreaker_email_provider');
      if (prov === 'auto' || prov === 'smtp' || prov === 'sendgrid' || prov === 'mailgun') {
        setEmailProvider(prov);
      }
      const pCfg = localStorage.getItem('icebreaker_email_provider_config');
      if (pCfg) {
        setEmailProviderConfig(JSON.parse(pCfg));
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('icebreaker_user_details', JSON.stringify(userDetails));
    } catch {
      // ignore
    }
  }, [userDetails]);

  // Persist email settings
  useEffect(() => {
    try { localStorage.setItem('icebreaker_email_provider', emailProvider); } catch {}
  }, [emailProvider]);
  useEffect(() => {
    try { localStorage.setItem('icebreaker_email_provider_config', JSON.stringify(emailProviderConfig || {})); } catch {}
  }, [emailProviderConfig]);

  // Init theme from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem('icebreaker_theme');
      if (saved === 'light' || saved === 'dark' || saved === 'system') {
        setTheme(saved);
      }
    } catch {}
  }, []);

  // Init background from localStorage
  useEffect(() => {
    try {
      const bg = localStorage.getItem('icebreaker_background');
      if (bg) setBackground(bg);
    } catch {}
  }, []);

  // Apply theme and listen to system changes when in 'system'
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = (isDark: boolean) => {
      document.documentElement.classList.toggle('dark', isDark);
    };
    const compute = () => theme === 'dark' || (theme === 'system' && mq.matches);
    apply(compute());
    try { localStorage.setItem('icebreaker_theme', theme); } catch {}
    const onChange = (e: MediaQueryListEvent) => {
      if (theme === 'system') apply(e.matches);
    };
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, [theme]);

  // Persist background selection
  useEffect(() => {
    try { localStorage.setItem('icebreaker_background', background); } catch {}
  }, [background]);

  const getBackgroundStyle = (): React.CSSProperties | undefined => {
    switch (background) {
      case 'grid':
        return {
          backgroundImage:
            'linear-gradient(0deg,transparent 24%,rgba(0,0,0,0.04) 25%,rgba(0,0,0,0.04) 26%,transparent 27%,transparent 74%,rgba(0,0,0,0.04) 75%,rgba(0,0,0,0.04) 76%,transparent 77%),linear-gradient(90deg,transparent 24%,rgba(0,0,0,0.04) 25%,rgba(0,0,0,0.04) 26%,transparent 27%,transparent 74%,rgba(0,0,0,0.04) 75%,rgba(0,0,0,0.04) 76%,transparent 77%)',
          backgroundSize: '20px 20px',
          backgroundColor: 'var(--tw-prose-bg, white)'
        };
      case 'gradient':
        return { background: 'linear-gradient(135deg,#dbeafe,#f5f3ff)' };
      case 'img1':
        return { backgroundImage: 'url(https://images.unsplash.com/photo-1501785888041-af3ef285b470?q=80&w=1600&auto=format&fit=crop)', backgroundSize: 'cover', backgroundPosition: 'center' };
      case 'img2':
        return { backgroundImage: 'url(https://images.unsplash.com/photo-1526318472351-c75fcf070305?q=80&w=1600&auto=format&fit=crop)', backgroundSize: 'cover', backgroundPosition: 'center' };
      default:
        return undefined;
    }
  };

  // Update a single variant in-place when user edits in VariantPicker
  const handleUpdateSingleVariant = (index: number, updated: { subject: string; body: string }) => {
    setSingleVariants(prev => prev.map((v, i) => (i === index ? { subject: updated.subject, body: updated.body } : v)));
  };

  const buildSignature = (u: UserDetails) => {
    const lines = [
      'Best regards,',
      u.name || '',
      [u.position, u.company].filter(Boolean).join(', '),
      [u.email, u.phone].filter(Boolean).join(' | '),
    ].filter(Boolean);
    return `\n\n${lines.join('\n')}`;
  };

  // Explicitly keep the currently viewed variant (mostly for UX clarity)
  const handleSelectVariant = (index: number) => {
    // Mark the currently viewed variant as explicitly kept
    setBatchKeptIdx(prev => {
      const next = [...prev];
      const sel = batchSelectedIdx[index] ?? 0;
      next[index] = sel;
      return next;
    });
  };

  const buildContextFromProspect = (p: Prospect) => {
    const ignore = new Set(['id', 'name', 'email', 'company', 'position', 'context']);
    const parts: string[] = [];
    Object.keys(p || {}).forEach((k) => {
      if (ignore.has(k)) return;
      const v = (p as any)[k];
      if (v === undefined || v === null || String(v).trim() === '') return;
      parts.push(`${k}: ${String(v)}`);
    });
    return parts.join(' | ');
  };

  const sanitizeLLMSignature = (body: string) => {
    if (!body) return body;
    const lines = body.split(/\r?\n/);
    const placeholderTokens = new Set([
      '[Your Name]',
      '[Your Company]',
      '[Your Contact Information]',
      '[Your Position]',
      "[Recipient's Name]",
      '[Company Name]',
    ]);
    // Remove trailing block that contains placeholder tokens (and preceding "Best" line)
    let i = lines.length - 1;
    let cutAt: number | null = null;
    let foundPlaceholder = false;
    while (i >= 0) {
      const l = lines[i].trim();
      if (l.length === 0) { i--; continue; }
      if ([...placeholderTokens].some(t => l.includes(t))) {
        foundPlaceholder = true;
        i--;
        continue;
      }
      if (foundPlaceholder && /^best[\s,]*$/i.test(l) || /^best regards[\s,]*$/i.test(l)) {
        cutAt = i; // cut from here to end
        break;
      }
      if (foundPlaceholder) {
        // If placeholders found but no explicit Best line, cut at next non-empty
        cutAt = i + 1;
        break;
      }
      break;
    }
    if (cutAt !== null) {
      return lines.slice(0, cutAt).join('\n').trimEnd();
    }
    return body;
  };

  const escapeHtml = (s: string) =>
    s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');

  const buildHtmlSignature = (u: UserDetails) => {
    const name = escapeHtml(u.name || '');
    const roleCompany = escapeHtml([u.position, u.company].filter(Boolean).join(', '));
    const contact = escapeHtml([u.email, u.phone].filter(Boolean).join(' | '));
    const companyUrl = u.companyUrl ? escapeHtml(u.companyUrl) : '';
    const logoUrl = u.logoUrl ? escapeHtml(u.logoUrl) : '';
    const companyLink = companyUrl ? `<div style="margin-top:4px"><a href="${companyUrl}" style="text-decoration:underline; color:inherit">${companyUrl}</a></div>` : '';
    const logoImg = logoUrl ? `<img src="${logoUrl}" alt="${escapeHtml(u.company || 'Logo')}" style="max-height:40px; display:block;" />` : '';
    return `
      <table cellpadding="0" cellspacing="0" role="presentation" style="margin-top:16px">
        <tr>
          ${logoImg ? `<td style="padding-right:12px; vertical-align:top">${logoImg}</td>` : ''}
          <td style="font-family:Arial,Helvetica,sans-serif; font-size:14px; color:inherit">
            <div style="margin-top:8px; color:inherit">Best regards,</div>
            <div style="font-weight:600; margin-top:6px; color:inherit">${name}</div>
            ${roleCompany ? `<div style="color:inherit">${roleCompany}</div>` : ''}
            ${contact ? `<div style="color:inherit">${contact}</div>` : ''}
            ${companyLink}
          </td>
        </tr>
      </table>
    `;
  };

  const stripTextSignature = (u: UserDetails, text: string) => {
    const sig = buildSignature(u);
    if (text.endsWith(sig)) {
      return text.slice(0, -sig.length).trimEnd();
    }
    return text;
  };

  const buildHtmlEmail = (bodyText: string, u: UserDetails) => {
    const safeBody = escapeHtml(bodyText).replace(/\n/g, '<br>');
    return `<div style="font-family:Arial,Helvetica,sans-serif; font-size:14px; color:inherit; line-height:1.5">${safeBody}${buildHtmlSignature(u)}</div>`;
  };

  const generateSingleVariants = async () => {
    if (!singleProspect.email || !singleProspect.name) return;
    setIsProcessing(true);
    try {
      const resp = await generateEmailAPI({
        profile: {
          email: singleProspect.email,
          name: singleProspect.name,
          role: singleProspect.position,
          company: singleProspect.company,
          context: (singleProspect as any).context || buildContextFromProspect(singleProspect),
        },
        links: [],
        tone: userDetails.tone,
        num_variants: 3,
        include_critic: false,
      } as any);
      const vars = (resp.variants || []).map(v => ({ subject: v.subject, body: sanitizeLLMSignature(v.body) }));
      setSingleVariants(vars);
      setSingleSelected(vars.length ? 0 : null);
    } catch (e) {
      console.error('single variant gen failed', e);
    } finally {
      setIsProcessing(false);
    }
  };

  const sendSingleSelected = async () => {
    if (singleSelected === null) return;
    const v = singleVariants[singleSelected];
    if (!v) return;
    const content = `${v.body}${buildSignature(userDetails)}`;
    const html = buildHtmlEmail(stripTextSignature(userDetails, content), userDetails);
    setIsSendingSingle(true);
    setSingleSent(false);
    try {
      await sendBatchEmailsAPI({
        emails: [{
          to_email: singleProspect.email,
          subject: v.subject || 'Subject',
          body: content,
          provider: emailProvider,
          html_body: html,
          provider_config: emailProvider === 'auto' ? (emailProviderConfig || undefined) : (emailProviderConfig || undefined),
        }],
        delay_seconds: 1,
      });
      setSingleSent(true);
    } catch (e) {
      console.error(e);
      setSingleSent(false);
    }
    finally {
      setIsSendingSingle(false);
    }
  };

  const handleAction = async (action: ActionType) => {
    if (!isFormValid || prospects.length === 0) return;

    setIsProcessing(true);
    setProcessingAction(action);

    try {
      switch (action) {
        case 'preview':
          // Map Prospect + UserDetails to API request
          {
            const p = prospects[0];
            const resp = await generateEmailAPI({
              profile: {
                email: p.email,
                name: p.name,
                role: p.position,
                company: p.company,
                context: buildContextFromProspect(p),
                value_proposition: undefined,
              },
              links: [],
              tone: userDetails.tone,
              length: undefined,
              call_to_action: userDetails.callToAction,
              num_variants: 1,
              include_critic: false,
            });
            const v = resp.variants[0];
            const textBody = sanitizeLLMSignature(v?.body || '') + buildSignature(userDetails);
            const singleEmail: GeneratedEmail = {
              prospectId: p.id,
              subject: v?.subject || 'Subject',
              content: textBody,
              html: buildHtmlEmail(stripTextSignature(userDetails, textBody), userDetails),
              prospect: p,
            };
            setGeneratedEmails([singleEmail]);
          }
          break;
        case 'preview-all':
          {
            const resp = await batchGenerateEmailsAPI({
              profiles: prospects.map((p: Prospect) => ({
                email: p.email,
                name: p.name,
                role: p.position,
                company: p.company,
                context: buildContextFromProspect(p),
              })),
              links: [],
              tone: userDetails.tone,
              call_to_action: userDetails.callToAction,
              num_variants: 3,
              include_critic: false,
              delay_seconds: 1,
              max_concurrency: 10,
            });
            // Store all variants and initialize selection to 0
            const allVars = resp.results.map(r => (r.variants || []).map(v => ({ subject: v.subject, body: sanitizeLLMSignature(v.body) })));
            setBatchVariants(allVars);
            setBatchSelectedIdx(allVars.map(() => 0));
            setBatchKeptIdx(allVars.map(() => -1));
            // Reflect selected (0) into generatedEmails
            const allEmails: GeneratedEmail[] = allVars.map((vars, idx) => {
              const sel = vars[0];
              const tb = (sel?.body || '') + buildSignature(userDetails);
              return {
                prospectId: prospects[idx].id,
                subject: sel?.subject || 'Subject',
                content: tb,
                html: buildHtmlEmail(stripTextSignature(userDetails, tb), userDetails),
                prospect: prospects[idx],
              };
            });
            setGeneratedEmails(allEmails);
          }
          break;
        case 'start-automation':
          {
            // For now, generate all via API; sending can be added to call /bulk_automation later
            const resp = await batchGenerateEmailsAPI({
              profiles: prospects.map((p: Prospect) => ({
                email: p.email,
                name: p.name,
                role: p.position,
                company: p.company,
                context: buildContextFromProspect(p),
              })),
              links: [],
              tone: userDetails.tone,
              call_to_action: userDetails.callToAction,
              num_variants: 3,
              include_critic: false,
              delay_seconds: 1,
              max_concurrency: 10,
            });
            // Same as preview-all, but logically for automation step: keep variants and selection
            const allVars = resp.results.map(r => (r.variants || []).map(v => ({ subject: v.subject, body: sanitizeLLMSignature(v.body) })));
            setBatchVariants(allVars);
            setBatchSelectedIdx(allVars.map(() => 0));
            const automationEmails: GeneratedEmail[] = allVars.map((vars, idx) => {
              const sel = vars[0];
              const tb = (sel?.body || '') + buildSignature(userDetails);
              return {
                prospectId: prospects[idx].id,
                subject: sel?.subject || 'Subject',
                content: tb,
                html: buildHtmlEmail(stripTextSignature(userDetails, tb), userDetails),
                prospect: prospects[idx],
              };
            });
            setGeneratedEmails(automationEmails);
          }
          break;
      }
    } catch (error) {
      console.error('Error generating emails:', error);
    } finally {
      setIsProcessing(false);
      setProcessingAction(undefined);
    }
  };

  const handleSendAll = async () => {
    setIsSending(true);
    setLastSendResult(null);
    try {
      const payload = {
        emails: generatedEmails
          .filter(e => e.prospect.email)
          .map(e => ({
            to_email: e.prospect.email,
            subject: e.subject,
            body: e.content,
            provider: emailProvider,
            html_body: e.html || buildHtmlEmail(stripTextSignature(userDetails, e.content), userDetails),
            provider_config: (emailProviderConfig || undefined),
          })),
        delay_seconds: 1,
      };
      const res = await sendBatchEmailsAPI(payload);
      setLastSendResult({ sent: res.total_sent, failed: res.total_failed });
    } catch (err) {
      console.error('Error sending emails:', err);
      setLastSendResult({ sent: 0, failed: generatedEmails.length });
    }
    finally {
      setIsSending(false);
    }
  };

  const handleUpdateEmail = (index: number, updated: GeneratedEmail) => {
    const withHtml: GeneratedEmail = {
      ...updated,
      html: buildHtmlEmail(stripTextSignature(userDetails, updated.content), userDetails),
    };
    setGeneratedEmails(prev => prev.map((e, i) => (i === index ? withHtml : e)));
  };

  // Variant navigation handlers for batch mode
  const handlePrevVariant = (index: number) => {
    setBatchSelectedIdx(prev => {
      const curr = prev[index] ?? 0;
      if (curr <= 0) return prev;
      const nextArr = [...prev];
      nextArr[index] = curr - 1;
      // reflect into generatedEmails
      const v = batchVariants[index]?.[curr - 1];
      if (v) {
        const tb = v.body + buildSignature(userDetails);
        setGeneratedEmails(ge => ge.map((e, i) => i === index ? {
          ...e,
          subject: v.subject || e.subject,
          content: tb,
          html: buildHtmlEmail(stripTextSignature(userDetails, tb), userDetails),
        } : e));
      }
      return nextArr;
    });
  };

  const handleNextVariant = (index: number) => {
    setBatchSelectedIdx(prev => {
      const total = batchVariants[index]?.length ?? 0;
      const curr = prev[index] ?? 0;
      if (curr >= total - 1) return prev;
      const nextArr = [...prev];
      nextArr[index] = curr + 1;
      const v = batchVariants[index]?.[curr + 1];
      if (v) {
        const tb = v.body + buildSignature(userDetails);
        setGeneratedEmails(ge => ge.map((e, i) => i === index ? {
          ...e,
          subject: v.subject || e.subject,
          content: tb,
          html: buildHtmlEmail(stripTextSignature(userDetails, tb), userDetails),
        } : e));
      }
      return nextArr;
    });
  };

  const handleRefreshVariants = async (index: number) => {
    const p = prospects[index];
    if (!p) return;
    try {
      setIsProcessing(true);
      const resp = await generateEmailAPI({
        profile: {
          email: p.email,
          name: p.name,
          role: p.position,
          company: p.company,
          context: buildContextFromProspect(p),
        },
        links: [],
        tone: userDetails.tone,
        num_variants: 3,
        include_critic: false,
      } as any);
      const vars = (resp.variants || []).map(v => ({ subject: v.subject, body: sanitizeLLMSignature(v.body) }));
      setBatchVariants(prev => prev.map((arr, i) => i === index ? vars : arr));
      setBatchSelectedIdx(prev => prev.map((v, i) => i === index ? 0 : v));
      setBatchKeptIdx(prev => prev.map((v, i) => i === index ? -1 : v));
      const sel = vars[0];
      if (sel) {
        const tb = sel.body + buildSignature(userDetails);
        setGeneratedEmails(ge => ge.map((e, i) => i === index ? {
          ...e,
          subject: sel.subject || e.subject,
          content: tb,
          html: buildHtmlEmail(stripTextSignature(userDetails, tb), userDetails),
        } : e));
      }
    } catch (e) {
      console.error('refresh variants failed', e);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900" style={getBackgroundStyle()}>
      <Header
        theme={theme}
        onChangeTheme={setTheme}
        background={background}
        onChangeBackground={setBackground}
      />
      <div className="w-full px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex">
          <Sidebar 
            mode={mode} 
            onChange={setMode} 
            collapsed={sidebarCollapsed} 
            onToggleCollapse={() => setSidebarCollapsed(v => !v)}
          />
          <main className="flex-1 pl-6">
            <div className="space-y-8">
              <div className="flex items-center justify-between">
                <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">{mode === 'home' ? 'Home' : mode === 'single' ? 'Single' : mode === 'batch' ? 'Batch' : 'Settings'}</h1>
              </div>

              {mode === 'home' && (
                <UserDetailsForm 
                  userDetails={userDetails} 
                  onChange={setUserDetails} 
                />
              )}

              {(mode === 'single' || mode === 'batch') && (
                <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm border border-gray-200 dark:border-gray-800 p-4">
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Your profile details are managed on <span className="font-medium">Home</span>. Email sending settings are managed in <span className="font-medium">Settings</span>.
                  </p>
                </div>
              )}

              {mode === 'single' && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Receiver details</h2>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Fill in the recipient's name, email, company, and position to generate emails.</p>
                  </div>
                  <SingleProspectForm value={singleProspect} onChange={setSingleProspect} />
                  <div className="flex items-center space-x-3">
                    <button onClick={generateSingleVariants} disabled={isProcessing || !isFormValid || !singleProspect.email || !singleProspect.name} className="px-4 py-2 bg-blue-600 text-white rounded-lg disabled:opacity-50">{singleVariants.length? 'Refresh variants' : 'Generate variants'}</button>
                    {singleSelected !== null && (
                      <button onClick={sendSingleSelected} disabled={isSendingSingle} className="inline-flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-lg disabled:opacity-50">
                        {isSendingSingle ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Sending...</span>
                          </>
                        ) : (
                          <>
                            {singleSent ? <CheckCircle className="w-4 h-4 text-white" /> : null}
                            <span>{singleSent ? 'Sent!' : 'Send selected'}</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                  {singleVariants.length > 0 && (
                    <VariantPicker 
                      variants={singleVariants}
                      selectedIndex={singleSelected}
                      onSelect={setSingleSelected}
                      onRefresh={generateSingleVariants}
                      signature={buildSignature(userDetails)}
                      toHtml={(text: string) => buildHtmlEmail(stripTextSignature(userDetails, text), userDetails)}
                      editable
                      onUpdate={handleUpdateSingleVariant}
                    />
                  )}
                </div>
              )}

              {mode === 'batch' && (
                <>
                  <CSVUpload onProspectsLoaded={setProspects} prospects={prospects} />
                  <ActionButtons 
                    onAction={handleAction}
                    hasProspects={prospects.length > 0 && isFormValid}
                    isProcessing={isProcessing}
                    processingAction={processingAction}
                  />
                  {generatedEmails.length > 0 && (
                    <BatchView 
                      emails={generatedEmails}
                      onSendAll={handleSendAll}
                      showSendButton={true}
                      onUpdateEmail={handleUpdateEmail}
                      selectedVariantIndex={batchSelectedIdx}
                      keptVariantIndex={batchKeptIdx}
                      onPrevVariant={handlePrevVariant}
                      onNextVariant={handleNextVariant}
                      onRefreshVariants={handleRefreshVariants}
                      totalVariants={batchVariants.map(v => v.length)}
                      onSelectVariant={handleSelectVariant}
                      isSendingAll={isSending}
                      sendResult={lastSendResult || undefined}
                    />
                  )}
                </>
              )}

              {mode === 'home' && (
                <div className="text-gray-700 dark:text-gray-300">
                  <p>Select "Single" to generate and choose among variants for one prospect, or "Batch" to upload a CSV and generate at scale.</p>
                </div>
              )}

              {mode === 'settings' && (
                <SettingsPanel />
              )}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}

export default App;