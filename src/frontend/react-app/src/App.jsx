import React, { useEffect, useRef, useState } from 'react'
import { useLocalStorage } from './hooks/useLocalStorage'
import { parseSimpleCSV } from './utils/csv'

export default function App() {
  const [status, setStatus] = useState('')
  // current input values (no auto-fill from localStorage)
  const [yourName, setYourName] = useState('')
  const [companyName, setCompanyName] = useState('')
  const [yourEmail, setYourEmail] = useState('')
  const [yourPhone, setYourPhone] = useState('')
  const [yourRole, setYourRole] = useState('')
  const [tone, setTone] = useState('professional')
  const [cta, setCta] = useState('')
  const [prospects, setProspects] = useState([])
  // histories for suggestions
  const [nameHistory, setNameHistory] = useLocalStorage('your_name_history', [])
  const [companyHistory, setCompanyHistory] = useLocalStorage('company_name_history', [])
  const [emailHistory, setEmailHistory] = useLocalStorage('your_email_history', [])
  const [phoneHistory, setPhoneHistory] = useLocalStorage('your_phone_history', [])
  const [roleHistory, setRoleHistory] = useLocalStorage('your_role_history', [])
  const [ctaHistory, setCtaHistory] = useLocalStorage('call_to_action_history', [])
  const [csvError, setCsvError] = useState('')
  const [dragOver, setDragOver] = useState(false)
  const fileInputRef = useRef(null)
  const [csvFileName, setCsvFileName] = useState('')
  const mainRef = useRef(null)

  // preview + automation state
  const [previewLoading, setPreviewLoading] = useState(false)
  const [previewError, setPreviewError] = useState('')
  const [preview, setPreview] = useState(null) // { research_summary, variants: [{subject, body, framework}] }
  const [autoLoading, setAutoLoading] = useState(false)
  const [autoStatus, setAutoStatus] = useState('')
  const [batchLoading, setBatchLoading] = useState(false)
  const [batchError, setBatchError] = useState('')
  const [batchServerErrors, setBatchServerErrors] = useState([])
  const [batchPreviews, setBatchPreviews] = useState([]) // [{subject, body, to_email, name, company, role}]
  const [sendStatuses, setSendStatuses] = useState([])   // [{status: 'idle'|'sending'|'sent'|'error', message?: string}]
  const [editModes, setEditModes] = useState([])         // [bool]
  const [originalPreviews, setOriginalPreviews] = useState([]) // snapshot to detect edits
  const previewRef = useRef(null)
  const batchRef = useRef(null)
  // advanced options
  const [researchLinks, setResearchLinks] = useState('')
  const [includeCritic, setIncludeCritic] = useState(false)
  const [numVariants, setNumVariants] = useState(1)
  const [emailProvider, setEmailProvider] = useState('auto')
  const [delaySeconds, setDelaySeconds] = useState(1)
  // simple hash router
  const getRoute = () => {
    try {
      const h = (window.location.hash || '#').slice(1)
      return h || 'home'
    } catch { return 'home' }
  }

  function isEdited(index) {
    const cur = batchPreviews?.[index]
    const orig = originalPreviews?.[index]
    if (!cur || !orig) return false
    return (cur.subject !== orig.subject) || (cur.body !== orig.body)
  }

  function toggleEdit(index, value) {
    setEditModes(prev => {
      const arr = Array.isArray(prev) ? [...prev] : []
      arr[index] = value !== undefined ? !!value : !arr[index]
      return arr
    })
  }

  function updatePreviewField(index, field, value) {
    setBatchPreviews(prev => {
      const arr = [...prev]
      if (!arr[index]) return prev
      arr[index] = { ...arr[index], [field]: value }
      return arr
    })
  }

  async function sendOne(index, provider = 'auto') {
    const item = batchPreviews[index]
    if (!item || !item.to_email || !item.subject || !item.body) return
    setSendStatuses(prev => {
      const arr = [...prev]
      arr[index] = { status: 'sending' }
      return arr
    })
    try {
      const res = await fetch('/send_email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to_email: item.to_email, subject: item.subject, body: item.body, provider }),
      })
      const data = await res.json().catch(() => null)
      const ok = res.ok && data?.success
      setSendStatuses(prev => {
        const arr = [...prev]
        arr[index] = { status: ok ? 'sent' : 'error', message: (data?.message || (!res.ok ? String(res.status) : 'Unknown error')) }
        return arr
      })
    } catch (e) {
      setSendStatuses(prev => {
        const arr = [...prev]
        arr[index] = { status: 'error', message: String(e?.message || e) }
        return arr
      })
    }
  }

  async function sendAll(provider = 'auto') {
    if (!batchPreviews?.length) return
    // prepare payload
    const emails = batchPreviews
      .filter(it => it.to_email && it.subject && it.body)
      .map(it => ({ to_email: it.to_email, subject: it.subject, body: it.body, provider }))
    if (!emails.length) return
    // optimistic set sending
    setSendStatuses(batchPreviews.map(() => ({ status: 'sending' })))
    try {
      const res = await fetch('/send_batch_emails', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ emails, delay_seconds: 1 }),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok || !data) throw new Error('Batch send failed')
      const results = Array.isArray(data.results) ? data.results : []
      setSendStatuses(batchPreviews.map((_, i) => {
        const r = results[i]
        if (r?.success) return { status: 'sent', message: r?.message || 'Sent' }
        return { status: 'error', message: r?.message || 'Failed' }
      }))
    } catch (e) {
      setSendStatuses(batchPreviews.map(() => ({ status: 'error', message: String(e?.message || e) })))
    }
  }
  const [route, setRoute] = useState(getRoute())

  function addToHistory(val, setHistory) {
    const v = (val || '').trim()
    if (!v) return
    setHistory((prev) => {
      const arr = Array.isArray(prev) ? prev : []
      const next = [v, ...arr.filter(x => x !== v)]
      return next.slice(0, 10)
    })
  }

  useEffect(() => {
    // one-time cleanup: remove legacy keys that used to auto-fill inputs/prospects
    try {
      ['prospects', 'your_name', 'company_name', 'your_contact', 'your_role', 'tone', 'call_to_action']
        .forEach(k => localStorage.removeItem(k))
    } catch {}
    const onHash = () => setRoute(getRoute())
    window.addEventListener('hashchange', onHash)
    fetch('/health')
      .then(r => r.ok ? r.json() : Promise.reject())
      .then(j => setStatus(j.status || 'ok'))
      .catch(() => setStatus('unavailable'))
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  function onPickCSVClick() {
    fileInputRef.current?.click()
  }

  function handleExploreUI() {
    // Ensure on home and scroll to main form area
    setRoute('home')
    try { window.location.hash = '#' } catch {}
    setTimeout(() => {
      mainRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 60)
  }

  function handleGetStarted() {
    // Navigate to home (so the hidden input exists), then open the file dialog reliably
    const tryClick = (attempt = 0) => {
      const input = fileInputRef.current
      if (input) {
        input.click()
      } else if (attempt < 12) {
        setTimeout(() => tryClick(attempt + 1), 50)
      }
    }
    if (getRoute() !== 'home') {
      setRoute('home')
      try { window.location.hash = '#' } catch {}
      setTimeout(() => tryClick(0), 100)
    } else {
      tryClick(0)
    }
  }

  async function onPreviewAll() {
    if (!prospects?.length) return
    addToHistory(yourName, setNameHistory)
    addToHistory(companyName, setCompanyHistory)
    addToHistory(yourEmail, setEmailHistory)
    addToHistory(yourPhone, setPhoneHistory)
    addToHistory(yourRole, setRoleHistory)
    addToHistory(cta, setCtaHistory)
    setBatchError('')
    setBatchPreviews([])
    setBatchLoading(true)
    try {
      const body = {
        profiles: prospects,
        links: (researchLinks || '')
          .split(/\n|,|\s+/)
          .map(s => s.trim())
          .filter(Boolean),
        tone,
        length: null,
        call_to_action: cta,
        num_variants: Number(numVariants) || 1,
        include_critic: !!includeCritic,
        delay_seconds: Number(delaySeconds) || 1,
      }
      const res = await fetch('/batch_generate_emails', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!res.ok) throw new Error(await res.text())
      const data = await res.json()
      // data.results: array of GenerationResponse aligned to profiles
      const rawResults = Array.isArray(data?.results) ? data.results : []
      if (rawResults.length === 0) {
        throw new Error('No results returned from server')
      }
      setBatchServerErrors(Array.isArray(data?.errors) ? data.errors : [])
      const items = rawResults.map((gr, i) => {
        const p = prospects[i] || {}
        const v = (gr?.variants && gr.variants[0]) || { subject: '', body: '' }
        return {
          to_email: p.email || '',
          name: p.name || '',
          company: p.company || '',
          role: p.role || '',
          subject: replaceRecipient(v.subject, p),
          body: replaceRecipient(fillSignature(v.body), p),
        }
      })
      setBatchPreviews(items)
      setOriginalPreviews(items)
      setSendStatuses(items.map(() => ({ status: 'idle' })))
      setEditModes(items.map(() => false))
      // navigate to batch page and scroll
      setRoute('batch')
      try { window.location.hash = '#batch' } catch {}
      setTimeout(() => batchRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 0)
    } catch (e) {
      setBatchError(typeof e?.message === 'string' ? e.message : 'Failed to preview all emails')
    } finally {
      setBatchLoading(false)
    }
  }

  function handleCSVFile(file) {
    setCsvError('')
    setCsvFileName(file?.name || '')
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const text = String(reader.result || '')
        const rows = parseSimpleCSV(text)
        if (!rows.length) throw new Error('No rows found')
        setProspects(rows)
      } catch (e) {
        setCsvError(e?.message || 'Failed to parse CSV')
      }
    }
    reader.onerror = () => setCsvError('Failed to read file')
    reader.readAsText(file)
  }

  function onDrop(e) {
    e.preventDefault()
    setDragOver(false)
    const f = e.dataTransfer.files?.[0]
    if (f) handleCSVFile(f)
  }

  function onChangeFile(e) {
    const f = e.target.files?.[0]
    if (f) handleCSVFile(f)
    e.target.value = ''
  }

  function fillSignature(text) {
    if (!text) return text
    let out = text || ''
    const tokens = {
      name: ['[Your Name]'],
      company: ['[Your Company]'],
      role: ['[Your Position]'],
      email: ['[Your Email]', '[Your Contact Information]'],
      phone: ['[Your Phone]'],
    }
    // Replace placeholders if present
    if (yourName) tokens.name.forEach(tok => out = out.replaceAll(tok, yourName))
    if (companyName) tokens.company.forEach(tok => out = out.replaceAll(tok, companyName))
    if (yourRole) tokens.role.forEach(tok => out = out.replaceAll(tok, yourRole))
    if (yourEmail) tokens.email.forEach(tok => out = out.replaceAll(tok, yourEmail))
    if (yourPhone) tokens.phone.forEach(tok => out = out.replaceAll(tok, yourPhone))

    // Strip any existing signature block starting with common sign-offs near the end
    const signatureRegex = /(\n|\r|\r\n){1,2}(best|thanks|regards)[^\n]*[\s\S]*$/i
    out = out.replace(signatureRegex, '')

    // Build and append normalized signature
    const lines = ['Best,']
    if (yourName) lines.push(yourName)
    if (yourRole) lines.push(yourRole)
    if (companyName) lines.push(companyName)
    if (yourEmail) lines.push(yourEmail)
    if (yourPhone) lines.push(yourPhone)
    const signatureBlock = lines.join('\n')
    out = out.trimEnd() + '\n\n' + signatureBlock
    return out
  }

  function replaceRecipient(text, p) {
    if (!text) return text
    let out = text
    const name = p?.name || ''
    const company = p?.company || ''
    ;["[Recipient's Name]", '[Recipient Name]', "<Recipient's Name>"].forEach(tok => out = out.replaceAll(tok, name))
    ;['[Company Name]', '[Company]', '<Company Name>'].forEach(tok => out = out.replaceAll(tok, company))
    return out
  }

  async function onPreviewEmails() {
    if (!prospects?.length) return
    // save current inputs into history for future suggestions
    addToHistory(yourName, setNameHistory)
    addToHistory(companyName, setCompanyHistory)
    addToHistory(yourContact, setContactHistory)
    addToHistory(yourRole, setRoleHistory)
    addToHistory(cta, setCtaHistory)
    setPreview(null)
    setPreviewError('')
    setPreviewLoading(true)
    try {
      const body = {
        profile: prospects[0],
        links: (researchLinks || '')
          .split(/\n|,|\s+/)
          .map(s => s.trim())
          .filter(Boolean),
        tone,
        call_to_action: cta,
        num_variants: Number(numVariants) || 1,
        include_critic: !!includeCritic,
      }
      const res = await fetch('/generate_email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!res.ok) throw new Error(await res.text())
      const data = await res.json()
      // apply signature locally for display
      if (data?.variants?.length) {
        data.variants = data.variants.map(v => ({
          ...v,
          body: replaceRecipient(fillSignature(v.body), prospects[0]),
        }))
      }
      setPreview(data)
      // Synthesize a one-item batch list and navigate to the batch page for a unified previews page
      const first = prospects[0]
      const v0 = (data?.variants && data.variants[0]) || { subject: '', body: '' }
      const newItems = [{ 
        to_email: first?.email || '',
        name: first?.name || '',
        company: first?.company || '',
        role: first?.role || '',
        subject: replaceRecipient(v0.subject, first),
        body: replaceRecipient(fillSignature(v0.body), first),
      }]
      setBatchPreviews(newItems)
      setOriginalPreviews(newItems)
      setSendStatuses(newItems.map(() => ({ status: 'idle' })))
      setEditModes(newItems.map(() => false))
      setRoute('batch')
      try { window.location.hash = '#batch' } catch {}
    } catch (e) {
      setPreviewError(typeof e?.message === 'string' ? e.message : 'Failed to generate preview')
    } finally {
      setPreviewLoading(false)
    }
  }

  async function onStartAutomation() {
    if (!prospects?.length) return
    addToHistory(yourName, setNameHistory)
    addToHistory(companyName, setCompanyHistory)
    addToHistory(yourContact, setContactHistory)
    addToHistory(yourRole, setRoleHistory)
    addToHistory(cta, setCtaHistory)
    setAutoStatus('')
    setAutoLoading(true)
    try {
      const body = {
        prospects,
        research_links: (researchLinks || '')
          .split(/\n|,|\s+/)
          .map(s => s.trim())
          .filter(Boolean),
        tone,
        call_to_action: cta,
        include_critic: !!includeCritic,
        auto_send: false,
        email_provider: emailProvider || 'auto',
        delay_seconds: Number(delaySeconds) || 1,
        your_name: yourName || undefined,
        company_name: companyName || undefined,
        your_contact: [yourEmail, yourPhone].filter(Boolean).join(' | ') || undefined,
        your_role: yourRole || undefined,
      }
      const res = await fetch('/bulk_automation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!res.ok) throw new Error(await res.text())
      const data = await res.json()
      setAutoStatus(`Generated ${data?.emails_generated || 0} emails${data?.emails_sent ? `, sent ${data.emails_sent}` : ''}.`)
    } catch (e) {
      setAutoStatus(typeof e?.message === 'string' ? e.message : 'Automation failed')
    } finally {
      setAutoLoading(false)
    }
  }

  return (
    <>
      <div className="header">
        <div className="eyebrow">Outreach, automated</div>
        <h1>🚀 Cold Email Bot</h1>
        <p className="hero-sub">Generate, edit, and send personalized cold emails at scale. Upload a CSV of prospects, preview emails, tweak inline, and send individually or in batch — all from one sleek interface.</p>
        {/* CTA buttons removed as requested */}
        <div className="feature-grid">
          <div className="feature-card"><strong>Batch Preview</strong><div>Review all generated emails at once</div></div>
          <div className="feature-card"><strong>Inline Editing</strong><div>Toggle edit mode per email</div></div>
          <div className="feature-card"><strong>One-Click Send</strong><div>Send single or batch with status</div></div>
          <div className="feature-card"><strong>Smart Signature</strong><div>Auto-fills your details</div></div>
        </div>
        <p style={{marginTop:12, opacity:0.85}}>FastAPI health: <strong>{status || '...'}</strong></p>
      </div>

      <div className="container">
        <div className="main-content" ref={mainRef}>
        <div className="layout">
          <div className="automation-section">
            <h2>🎯 One-Click Email Automation</h2>
            <p>Provide your prospect list and details; React will handle the rest.</p>

            {route !== 'home' && (
              <div style={{marginBottom: 12}}>
                <button className="btn btn-secondary" onClick={() => { setRoute('home'); try { window.location.hash = '#' } catch {} }}>← Back</button>
              </div>
            )}

            {route === 'home' && (
            <div className="form-grid">
              <div className="form-group">
                <label>Your Name</label>
                <input autoComplete="off" list="nameHistoryList" value={yourName} onChange={e => setYourName(e.target.value)} onBlur={() => addToHistory(yourName, setNameHistory)} placeholder="Jane Doe" />
              </div>

            {/* suggestion lists */}
            <datalist id="nameHistoryList">
              {(nameHistory || []).map((v, i) => (<option key={i} value={v} />))}
            </datalist>
            <datalist id="companyHistoryList">
              {(companyHistory || []).map((v, i) => (<option key={i} value={v} />))}
            </datalist>
            <datalist id="roleHistoryList">
              {(roleHistory || []).map((v, i) => (<option key={i} value={v} />))}
            </datalist>
            <datalist id="emailHistoryList">
              {(emailHistory || []).map((v, i) => (<option key={i} value={v} />))}
            </datalist>
            <datalist id="phoneHistoryList">
              {(phoneHistory || []).map((v, i) => (<option key={i} value={v} />))}
            </datalist>
            <datalist id="ctaHistoryList">
              {(ctaHistory || []).map((v, i) => (<option key={i} value={v} />))}
            </datalist>
              <div className="form-group">
                <label>Your Company</label>
                <input autoComplete="off" list="companyHistoryList" value={companyName} onChange={e => setCompanyName(e.target.value)} onBlur={() => addToHistory(companyName, setCompanyHistory)} placeholder="Acme Inc" />
              </div>
              <div className="form-group">
                <label>Your Position</label>
                <input autoComplete="off" list="roleHistoryList" value={yourRole} onChange={e => setYourRole(e.target.value)} onBlur={() => addToHistory(yourRole, setRoleHistory)} placeholder="Head of Growth" />
              </div>
              <div className="form-group">
                <label>Your Email</label>
                <input autoComplete="off" type="email" list="emailHistoryList" value={yourEmail} onChange={e => setYourEmail(e.target.value)} onBlur={() => addToHistory(yourEmail, setEmailHistory)} placeholder="jane@acme.com" />
              </div>
              <div className="form-group">
                <label>Your Phone</label>
                <input autoComplete="off" type="tel" list="phoneHistoryList" value={yourPhone} onChange={e => setYourPhone(e.target.value)} onBlur={() => addToHistory(yourPhone, setPhoneHistory)} placeholder="+1 234 567 890" />
              </div>
              <div className="form-group">
                <label>Tone</label>
                <select value={tone} onChange={e => setTone(e.target.value)}>
                  <option value="professional">Professional</option>
                  <option value="friendly">Friendly</option>
                  <option value="concise">Concise</option>
                </select>
              </div>
              <div className="form-group full-width">
                <label>Call To Action</label>
                <input autoComplete="off" list="ctaHistoryList" value={cta} onChange={e => setCta(e.target.value)} onBlur={() => addToHistory(cta, setCtaHistory)} placeholder="Are you open to a quick 15-min chat?" />
              </div>
            </div>
            )}

            {route === 'home' && (
            <div className={`dropzone ${dragOver ? 'dragover' : ''}`}
                 onDragOver={e => { e.preventDefault(); setDragOver(true) }}
                 onDragLeave={() => setDragOver(false)}
                 onDrop={onDrop}>
              <p>Drag & drop CSV here or</p>
              <button type="button" className="btn" onClick={onPickCSVClick}>Pick CSV</button>
              <input ref={fileInputRef} type="file" accept=".csv" style={{display:'none'}} onChange={onChangeFile} />
            </div>
            )}
            {route === 'home' && csvError && <div className="status error">{csvError}</div>}

            {route === 'home' && csvFileName && (
              <div style={{marginTop: 10}}>
                <div className="status info">File attached: <strong>{csvFileName}</strong></div>
                <div style={{marginTop: 6}}>
                  <button type="button" className="btn btn-secondary" onClick={() => { setCsvFileName(''); setProspects([]) }}>Remove file</button>
                </div>
                {prospects?.length > 0 && (
                  <div style={{marginTop: 8}}>
                    <small style={{color:'#555'}}>First few rows:</small>
                    {prospects.slice(0, 3).map((p, i) => (
                      <div key={i} className="email-card" style={{padding:12}}>
                        <div className="subject" style={{fontSize: '0.95em'}}>{p.name || '(no name)'} • {p.company || '(no company)'} • {p.role || '(no role)'}</div>
                        <div className="body" style={{fontSize: '0.9em'}}>{p.email || '(no email)'}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {route === 'batch' && batchError && <div className="status error" style={{marginTop: 12}}>{batchError}</div>}
            {route === 'batch' && batchServerErrors?.length > 0 && (
              <div className="status error" style={{marginTop: 8}}>
                <div><strong>Server reported issues:</strong></div>
                <ul>
                  {batchServerErrors.map((e, i) => (<li key={i}>{String(e)}</li>))}
                </ul>
              </div>
            )}
            {route === 'batch' && batchPreviews?.length > 0 && (
              <div className="results" ref={batchRef}>
                <div style={{display:'flex', alignItems:'center', justifyContent:'space-between'}}>
                  <h3>All Email Previews ({batchPreviews.length})</h3>
                  <div>
                    <button className="btn" onClick={() => sendAll('auto')}>Send All</button>
                  </div>
                </div>
                {batchPreviews.map((it, i) => (
                  <div key={i} className="email-card">
                    <h4 style={{display:'flex', justifyContent:'space-between', alignItems:'center', gap:8}}>
                      <span>
                        {it.name || '(No name)'} @ {it.company || '(No company)'} {it.role ? `• ${it.role}` : ''}
                        {!editModes[i] && isEdited(i) && (
                          <span style={{marginLeft:8, fontSize:12, background:'#fff3cd', color:'#8a6d3b', padding:'2px 6px', borderRadius:12, border:'1px solid #f1d89b'}}>Edited</span>
                        )}
                      </span>
                      <div style={{display:'inline-flex', gap:8}}>
                        {/* Copy icon button */}
                        <button
                          title="Copy"
                          onClick={() => navigator.clipboard.writeText(`${it.subject}\n\n${it.body}`)}
                          style={{
                            width: 32, height: 32, borderRadius: '50%',
                            border: '1px solid #ddd', background: '#f7f7f7', cursor: 'pointer',
                            display: 'inline-flex', alignItems: 'center', justifyContent: 'center'
                          }}
                          aria-label="Copy"
                        >
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                            <rect x="9" y="9" width="10" height="10" rx="2" stroke="#333" strokeWidth="2" fill="none"/>
                            <rect x="5" y="5" width="10" height="10" rx="2" stroke="#333" strokeWidth="2" fill="none"/>
                          </svg>
                        </button>
                        {/* Edit / Done icon button */}
                        {!editModes[i] ? (
                          <button
                            title="Edit"
                            onClick={() => toggleEdit(i, true)}
                            style={{
                              width: 32, height: 32, borderRadius: '50%',
                              border: '1px solid #ddd', background: '#f7f7f7', cursor: 'pointer',
                              display: 'inline-flex', alignItems: 'center', justifyContent: 'center'
                            }}
                            aria-label="Edit"
                          >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                              <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25z" fill="#333"/>
                              <path d="M20.71 7.04a1.003 1.003 0 000-1.42l-2.34-2.34a1.003 1.003 0 00-1.42 0l-1.83 1.83 3.75 3.75 1.84-1.82z" fill="#333"/>
                            </svg>
                          </button>
                        ) : (
                          <button
                            title="Done"
                            onClick={() => toggleEdit(i, false)}
                            style={{
                              width: 32, height: 32, borderRadius: '50%',
                              border: '1px solid #ddd', background: '#f7f7f7', cursor: 'pointer',
                              display: 'inline-flex', alignItems: 'center', justifyContent: 'center'
                            }}
                            aria-label="Done"
                          >
                            {/* Circular check mark icon */}
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                              <circle cx="12" cy="12" r="10" stroke="#2e7d32" strokeWidth="2" fill="none"/>
                              <path d="M7 12.5l3 3 7-7" stroke="#2e7d32" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
                            </svg>
                          </button>
                        )}
                      </div>
                    </h4>
                    {!editModes[i] ? (
                      <>
                        <div className="subject" style={{fontWeight:600}}>{it.subject || '(No subject)'}</div>
                        <div className="body" style={{whiteSpace:'pre-wrap'}}>{it.body || '(No body)'}</div>
                      </>
                    ) : (
                      <>
                        <div className="form-group">
                          <label>Subject</label>
                          <input value={it.subject} onChange={e => updatePreviewField(i, 'subject', e.target.value)} placeholder="Subject" />
                        </div>
                        <div className="form-group">
                          <label>Body</label>
                          <textarea rows={8} value={it.body} onChange={e => updatePreviewField(i, 'body', e.target.value)} placeholder="Email body" />
                        </div>
                      </>
                    )}
                    <div style={{display:'flex', gap:8, alignItems:'center', marginTop:8}}>
                      <button className="btn" onClick={() => sendOne(i, 'auto')} disabled={sendStatuses[i]?.status === 'sending'}>
                        {sendStatuses[i]?.status === 'sent' ? 'Sent' : (sendStatuses[i]?.status === 'sending' ? 'Sending...' : 'Send')}
                      </button>
                      {sendStatuses[i]?.message && (
                        <small className={`status ${sendStatuses[i]?.status === 'error' ? 'error' : 'info'}`}>{sendStatuses[i]?.message}</small>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Removed duplicate CSV preview block to avoid confusion */}

            {route === 'home' && (
              <div style={{marginTop: 16}}>
                <button className={`btn ${previewLoading ? 'loading' : ''}`} disabled={!prospects?.length || previewLoading} onClick={onPreviewEmails}>
                  {previewLoading ? 'Generating...' : 'Preview Emails'}
                </button>
                <button className={`btn ${batchLoading ? 'loading' : ''}`} disabled={!prospects?.length || batchLoading} onClick={onPreviewAll}>
                  {batchLoading ? 'Generating All...' : 'Preview All Emails'}
                </button>
                <button className={`btn btn-secondary ${autoLoading ? 'loading' : ''}`} disabled={!prospects?.length || autoLoading} onClick={onStartAutomation}>
                  {autoLoading ? 'Working...' : 'Start Automation'}
                </button>
              </div>
            )}

            {route === 'preview' && previewError && <div className="status error" style={{marginTop: 12}}>{previewError}</div>}
            {route === 'preview' && preview && (
              <div className="results" ref={previewRef}>
                <h3>Preview Result</h3>
                {preview.research_summary && (
                  <div className="email-card">
                    <div className="subject">Research Summary</div>
                    <div className="body">{preview.research_summary}</div>
                  </div>
                )}
                {preview.variants?.map((v, i) => (
                  <div key={i} className="email-card">
                    <div className="subject">{v.subject}</div>
                    <div className="body">{v.body}</div>
                  </div>
                ))}
              </div>
            )}

            {route === 'home' && autoStatus && <div className="status info" style={{marginTop: 12}}>{autoStatus}</div>}
          </div>

          <div className="automation-section">
            <h2>⚙️ Advanced Options</h2>
            <div className="form-grid">
              <div className="form-group full-width">
                <label>Research Links (comma, space, or newline separated)</label>
                <textarea rows={3}
                  placeholder="https://company.com, https://linkedin.com/in/xyz"
                  value={researchLinks}
                  onChange={e => setResearchLinks(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label>Include Critic</label>
                <div style={{display:'flex', alignItems:'center', gap:10}}>
                  <input type="checkbox" id="includeCritic"
                    checked={includeCritic}
                    onChange={e => setIncludeCritic(e.target.checked)}
                  />
                  <label htmlFor="includeCritic" style={{margin:0, fontWeight:400}}>Enable a second-pass critique to refine outputs</label>
                </div>
              </div>

              <div className="form-group">
                <label>Variants</label>
                <input type="number" min={1} max={5}
                  value={numVariants}
                  onChange={e => setNumVariants(Math.max(1, Math.min(5, Number(e.target.value)||1)))}
                />
              </div>

              <div className="form-group">
                <label>Email Provider</label>
                <select value={emailProvider} onChange={e => setEmailProvider(e.target.value)}>
                  <option value="auto">Auto</option>
                  <option value="gmail">Gmail</option>
                  <option value="outlook">Outlook</option>
                  <option value="smtp">SMTP</option>
                </select>
              </div>

              <div className="form-group">
                <label>Delay Between Sends (seconds)</label>
                <input type="number" min={0} max={300}
                  value={delaySeconds}
                  onChange={e => setDelaySeconds(Math.max(0, Math.min(300, Number(e.target.value)||0)))}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
      </div>
      <div className="footer">
        <div><strong>Cold Email Bot</strong> — Save hours on outreach. Generate, preview, edit, and send emails with confidence.</div>
        <div style={{marginTop:6}}>Tips: Prepare a CSV with columns name, company, role, email. Use the Preview buttons to navigate to the batch page.</div>
      </div>
    </>
  )
}
