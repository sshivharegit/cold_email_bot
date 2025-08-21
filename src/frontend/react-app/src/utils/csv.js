export function parseSimpleCSV(text) {
  // Supports header names like: name, email, company, role/title, context/notes
  // Delimiters: comma, semicolon, or tab.
  const lines = text.trim().split(/\r?\n/)
  if (lines.length === 0) return []

  // auto-detect delimiter from header line
  const headerLine = lines[0]
  const delim = headerLine.includes('\t') ? '\t' : (headerLine.includes(';') ? ';' : ',')
  const split = (line) => line.split(delim).map(s => s.replace(/^\"|\"$/g, '').trim())

  const header = split(headerLine).map(h => h.toLowerCase())

  // map flexible header aliases
  const aliasIndex = (aliases) => aliases.map(a => header.indexOf(a)).find(i => i >= 0)
  let idx = {
    name: aliasIndex(['name', "recipient's name", 'recipient name', 'full name']),
    email: aliasIndex(['email', 'email address', 'work email']),
    company: aliasIndex(['company', 'company name', 'org', 'organization']),
    role: aliasIndex(['role', 'title', 'job title', 'position']),
    industry: aliasIndex(['company type', 'industry', 'sector', 'company category']),
    context: aliasIndex(['context', 'notes', 'extra context', 'prompt context'])
  }

  // Detect headerless CSV: if none of the main fields were found by header aliases
  // and the first line looks like data (contains an email-like token), assume default order:
  // email, name, company, role, company type, context
  const looksLikeEmail = (s) => /[^\s@]+@[^\s@]+\.[^\s@]+/.test(s || '')
  let startIndex = 1
  if ((idx.name ?? -1) < 0 && (idx.email ?? -1) < 0 && (idx.company ?? -1) < 0 && (idx.role ?? -1) < 0) {
    const firstCols = split(headerLine)
    if (firstCols.length >= 2 && looksLikeEmail(firstCols[0])) {
      idx = { email: 0, name: 1, company: 2, role: 3, industry: 4, context: 5 }
      startIndex = 0
    }
  }

  const rows = []
  for (let i = startIndex; i < lines.length; i++) {
    const line = lines[i]
    if (!line || line.trim() === '') continue
    const cols = split(line)
    if (!cols.length || cols.every(c => c.trim() === '')) continue
    rows.push({
      name: idx.name >= 0 ? (cols[idx.name] || '').trim() : '',
      email: idx.email >= 0 ? (cols[idx.email] || '').trim() : '',
      company: idx.company >= 0 ? (cols[idx.company] || '').trim() : '',
      role: idx.role >= 0 ? (cols[idx.role] || '').trim() : '',
      industry: idx.industry >= 0 ? (cols[idx.industry] || '').trim() : '',
      context: idx.context >= 0 ? (cols[idx.context] || '').trim() : ''
    })
  }
  return rows
}
