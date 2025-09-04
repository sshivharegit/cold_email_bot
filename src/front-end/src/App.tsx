import { useEffect, useState } from 'react';
import { Loader2, CheckCircle, Mail, Users, MessageSquare, UserCheck } from 'lucide-react';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { SettingsPanel } from './components/SettingsPanel';
import { AuthPage } from './components/AuthPage';
// Removed ManageEmailAccounts import - no longer needed
// Removed TabbedInterface import - no longer needed
import { SingleEmailSection } from './components/SingleEmailSection';
import { BatchEmailSection } from './components/BatchEmailSection';
import { ReviewEmailsSection } from './components/ReviewEmailsSection';
import { UserDetailsForm } from './components/UserDetailsForm';
import { UserDetails, Prospect, GeneratedEmail, ActionType } from './types';
import { generateEmailAPI, batchGenerateEmailsAPI, sendBatchEmailsAPI, checkAuthStatus } from './api';

function App() {
  // Authentication state
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authUser, setAuthUser] = useState<{ email: string; full_name: string } | null>(null);
  const [hasRegisteredUser, setHasRegisteredUser] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  // Removed showManageAccounts state - no longer needed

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
  const [mode, setMode] = useState<'home'|'single'|'batch'|'settings'|'review'>('home');
  
  // Add navigation history for back button functionality
  const [navigationHistory, setNavigationHistory] = useState<string[]>(['home']);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  // Theme: 'light' | 'dark' | 'system' with persistence
  const [theme, setTheme] = useState<'light' | 'dark' | 'system'>('system');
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
  const [singleGenSuccess, setSingleGenSuccess] = useState<string>('');
  
  // Batch mode additional state
  const [sendAllLoading, setSendAllLoading] = useState<boolean>(false);
  const [sendAllSuccess, setSendAllSuccess] = useState<string>('');
  const [currentAction, setCurrentAction] = useState<ActionType | null>(null);
  
  // Removed activeTab state - no longer needed for tabs

  const isFormValid = Boolean(
    userDetails.name && userDetails.company && userDetails.position &&
    userDetails.email && userDetails.phone && userDetails.tone
  );

  // Check authentication status on app load
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const authStatus = await checkAuthStatus();
        setHasRegisteredUser(authStatus.has_registered_user);
        // If there's a registered user but no current auth, show login
        setAuthLoading(false);
      } catch (error) {
        console.error('Failed to check auth status:', error);
        setAuthLoading(false);
      }
    };
    checkAuth();
  }, []);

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
    setSingleVariants([]); // Clear previous variants
    setSingleSelected(null);
    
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
        include_critic: true,
      } as any);
      const vars = (resp.variants || []).map(v => ({ 
        subject: v.subject, 
        body: sanitizeLLMSignature(v.body),
        critique: v.critique || undefined
      }));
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
            // Initialize emails with generating status
            const generatingEmails: GeneratedEmail[] = prospects.map((p) => ({
              prospectId: p.id,
              subject: 'Generating...',
              content: 'Generating email content...',
              prospect: p,
              status: 'generating'
            }));
            setGeneratedEmails(generatingEmails);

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
                status: 'generated',
                generatedAt: new Date().toISOString(),
              };
            });
            setGeneratedEmails(allEmails);
          }
          break;
        case 'start-automation':
          {
            // Initialize emails with generating status
            const generatingEmails: GeneratedEmail[] = prospects.map((p) => ({
              prospectId: p.id,
              subject: 'Generating...',
              content: 'Generating email content...',
              prospect: p,
              status: 'generating'
            }));
            setGeneratedEmails(generatingEmails);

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
                status: 'generated',
                generatedAt: new Date().toISOString(),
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
    
    // Update all emails to sending status
    setGeneratedEmails(prev => prev.map(email => ({
      ...email,
      status: 'sending' as const
    })));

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
      
      // Update status based on results
      setGeneratedEmails(prev => prev.map((email, index) => {
        if (index < res.total_sent) {
          return {
            ...email,
            status: 'sent' as const,
            sentAt: new Date().toISOString()
          };
        } else {
          return {
            ...email,
            status: 'failed' as const
          };
        }
      }));
    } catch (err) {
      console.error('Error sending emails:', err);
      setLastSendResult({ sent: 0, failed: generatedEmails.length });
      
      // Mark all as failed
      setGeneratedEmails(prev => prev.map(email => ({
        ...email,
        status: 'failed' as const
      })));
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

  // Authentication handlers
  const handleAuthSuccess = (user: { email: string; full_name: string }) => {
    setAuthUser(user);
    setIsAuthenticated(true);
    setMode('home'); // Go directly to main dashboard
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setAuthUser(null);
    setMode('home');
  };

  // Navigation functions for direct mode switching
  const handleNavigateToSingle = () => {
    setMode('single');
    setNavigationHistory(prev => [...prev, 'single']);
  };

  const handleNavigateToBatch = () => {
    setMode('batch');
    setNavigationHistory(prev => [...prev, 'batch']);
  };

  const handleNavigateToSettings = () => {
    setMode('settings');
    setNavigationHistory(prev => [...prev, 'settings']);
  };

  // Back navigation function
  const handleGoBack = () => {
    if (navigationHistory.length > 1) {
      const newHistory = [...navigationHistory];
      newHistory.pop(); // Remove current
      const previousPage = newHistory[newHistory.length - 1];
      setNavigationHistory(newHistory);
      
      setMode(previousPage as 'home'|'single'|'batch'|'settings'|'review');
    }
  };

  // Show loading screen while checking auth
  if (authLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Loading...</p>
        </div>
      </div>
    );
  }

  // Show auth page if not authenticated
  if (!isAuthenticated) {
    return (
      <AuthPage 
        onAuthSuccess={handleAuthSuccess}
        hasRegisteredUser={hasRegisteredUser}
      />
    );
  }

  // No more Email Account Management page - go directly to main app

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <Header
        theme={theme}
        onChangeTheme={setTheme}
        user={authUser}
        onLogout={handleLogout}
        onGoBack={handleGoBack}
        showBackButton={navigationHistory.length > 1}
      />
      <div className="w-full px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex min-h-[calc(100vh-140px)]">
          <Sidebar 
            mode={mode} 
            onChange={(newMode) => {
              setMode(newMode);
              // Add to navigation history
              setNavigationHistory(prev => [...prev, newMode]);
            }} 
            collapsed={sidebarCollapsed} 
            onToggleCollapse={() => setSidebarCollapsed(v => !v)}
          />
          <main className="flex-1 pl-6">
            <div className="w-full max-w-none">
              {mode === 'settings' ? (
                <div className="space-y-8">
                  <div className="flex items-center justify-between">
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Settings</h1>
                  </div>
                  <SettingsPanel />
                </div>
              ) : mode === 'single' ? (
                <SingleEmailSection
                  userDetails={userDetails}
                  singleProspect={singleProspect}
                  setSingleProspect={setSingleProspect}
                  singleVariants={singleVariants}
                  setSingleVariants={setSingleVariants}
                  isProcessing={isProcessing}
                  onGenerateSingle={generateSingleVariants}
                  genSuccess={singleGenSuccess}
                />
              ) : mode === 'batch' ? (
                <BatchEmailSection
                  userDetails={userDetails}
                  prospects={prospects}
                  setProspects={setProspects}
                  generatedEmails={generatedEmails}
                  setGeneratedEmails={setGeneratedEmails}
                  currentAction={currentAction}
                  setCurrentAction={setCurrentAction}
                  onAction={handleAction}
                  sendAllLoading={sendAllLoading}
                  sendAllSuccess={sendAllSuccess}
                />
              ) : mode === 'home' ? (
                <div className="space-y-6">
                  <div className="text-center">
                    <h2 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-4">
                      Welcome to IceBreaker AI
                    </h2>
                    <p className="text-lg text-gray-600 dark:text-gray-400 mb-8">
                      Configure your details and choose an option to get started
                    </p>
                  </div>

                  {/* User Details Section - Only in Home */}
                  <div className="w-full">
                    <UserDetailsForm userDetails={userDetails} onChange={setUserDetails} />
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm border border-gray-200 dark:border-gray-800 p-6 text-center">
                      <UserCheck className="w-12 h-12 text-blue-600 mx-auto mb-4" />
                      <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">Single Email</h3>
                      <p className="text-gray-600 dark:text-gray-400 mb-4">Generate personalized emails for individual prospects</p>
                      <button
                        onClick={() => setMode('single')}
                        className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors"
                      >
                        Get Started
                      </button>
                    </div>
                    
                    <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm border border-gray-200 dark:border-gray-800 p-6 text-center">
                      <Users className="w-12 h-12 text-green-600 mx-auto mb-4" />
                      <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">Batch Campaign</h3>
                      <p className="text-gray-600 dark:text-gray-400 mb-4">Upload CSV and generate emails at scale</p>
                      <button
                        onClick={() => setMode('batch')}
                        className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg transition-colors"
                      >
                        Get Started
                      </button>
                    </div>
                    
                    <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm border border-gray-200 dark:border-gray-800 p-6 text-center">
                      <MessageSquare className="w-12 h-12 text-purple-600 mx-auto mb-4" />
                      <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">Review Emails</h3>
                      <p className="text-gray-600 dark:text-gray-400 mb-4">Analyze and critique received emails</p>
                      <button
                        onClick={() => setMode('review')}
                        className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg transition-colors"
                      >
                        Get Started
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <ReviewEmailsSection />
              )}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}

export default App;