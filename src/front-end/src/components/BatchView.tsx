import React, { useState } from 'react';
import { Mail, User, Building, ArrowRight, Send, CheckCircle, Clipboard, Edit3, Save, ChevronLeft, ChevronRight, RefreshCw, Loader2 } from 'lucide-react';
import { GeneratedEmail } from '../types';
import { StatusIndicator } from './StatusIndicator';

interface BatchViewProps {
  emails: GeneratedEmail[];
  onSendAll?: () => void;
  showSendButton?: boolean;
  onUpdateEmail?: (index: number, updated: GeneratedEmail) => void;
  // New: variant navigation per prospect
  selectedVariantIndex?: number[];
  keptVariantIndex?: number[];
  onPrevVariant?: (index: number) => void;
  onNextVariant?: (index: number) => void;
  onRefreshVariants?: (index: number) => void;
  totalVariants?: number[];
  // Optional: explicit select action (for UX clarity)
  onSelectVariant?: (index: number) => void;
  // New: sending state and result summary
  isSendingAll?: boolean;
  sendResult?: { sent: number; failed: number };
}

export const BatchView: React.FC<BatchViewProps> = ({ emails, onSendAll, showSendButton = false, onUpdateEmail, selectedVariantIndex, keptVariantIndex, onPrevVariant, onNextVariant, onRefreshVariants, totalVariants, onSelectVariant, isSendingAll = false, sendResult }) => {
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [draftSubject, setDraftSubject] = useState<string>('');
  const [draftContent, setDraftContent] = useState<string>('');
  const [showHtmlPreview, setShowHtmlPreview] = useState<boolean>(true);

  const startEdit = (idx: number) => {
    setEditingIndex(idx);
    setDraftSubject(emails[idx].subject);
    setDraftContent(emails[idx].content);
  };

  const saveEdit = (idx: number) => {
    if (onUpdateEmail) {
      onUpdateEmail(idx, { ...emails[idx], subject: draftSubject, content: draftContent });
    }
    setEditingIndex(null);
  };

  const copyToClipboard = async (idx: number) => {
    const e = emails[idx];
    const full = `Subject: ${e.subject}\n\n${e.content}`;
    try {
      await navigator.clipboard.writeText(full);
    } catch {}
  };
  if (emails.length === 0) {
    return null;
  }

  const getStatusSummary = () => {
    const statusCounts = emails.reduce((acc, email) => {
      const status = email.status || 'generated';
      acc[status] = (acc[status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return statusCounts;
  };

  const statusSummary = getStatusSummary();

  return (
    <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm border border-gray-200 dark:border-gray-800 p-6">
      {/* Status Summary */}
      {emails.length > 0 && (
        <div className="mb-6 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
          <h4 className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-2">Status Summary</h4>
          <div className="flex flex-wrap gap-3">
            {Object.entries(statusSummary).map(([status, count]) => (
              <div key={status} className="flex items-center space-x-2">
                <StatusIndicator status={status as any} size="sm" showText={false} />
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  {status.charAt(0).toUpperCase() + status.slice(1)}: {count}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <div className="flex items-center justify-center w-10 h-10 bg-indigo-100 dark:bg-indigo-900/40 rounded-lg">
            <Mail className="w-5 h-5 text-indigo-600" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Generated Emails</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">{emails.length} email{emails.length !== 1 ? 's' : ''} ready</p>
          </div>
        </div>
        
        {showSendButton && (
          <button
            onClick={onSendAll}
            disabled={isSendingAll}
            className="flex items-center space-x-2 px-6 py-3 bg-green-600 text-white font-medium rounded-lg hover:bg-green-700 transition-colors disabled:opacity-60"
          >
            {isSendingAll ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            <span>{isSendingAll ? 'Sending...' : 'Send All Emails'}</span>
          </button>
        )}
      </div>

      <div className="flex items-center justify-between mb-4">
        <div className="text-sm text-gray-600 dark:text-gray-300">Preview mode:</div>
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setShowHtmlPreview(false)}
            className={`px-3 py-1 rounded border text-sm ${!showHtmlPreview ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-gray-700 border-gray-300 dark:bg-gray-900 dark:text-gray-200 dark:border-gray-700'}`}
          >Text</button>
          <button
            onClick={() => setShowHtmlPreview(true)}
            className={`px-3 py-1 rounded border text-sm ${showHtmlPreview ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-gray-700 border-gray-300 dark:bg-gray-900 dark:text-gray-200 dark:border-gray-700'}`}
          >HTML</button>
        </div>
      </div>

      <div className="space-y-6">
        {emails.map((email, index) => (
          <div key={email.prospectId} className="border border-gray-200 dark:border-gray-800 rounded-lg overflow-hidden">
            <div className="bg-gray-50 dark:bg-gray-800 px-6 py-4 border-b border-gray-200 dark:border-gray-800">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className="flex items-center space-x-2">
                    <User className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                    <span className="font-medium text-gray-900 dark:text-gray-100">{email.prospect.name}</span>
                  </div>
                  <ArrowRight className="w-4 h-4 text-gray-400 dark:text-gray-500" />
                  <div className="flex items-center space-x-2">
                    <Mail className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                    <span className="text-gray-600 dark:text-gray-300">{email.prospect.email}</span>
                  </div>
                  {email.prospect.company && (
                    <>
                      <ArrowRight className="w-4 h-4 text-gray-400 dark:text-gray-500" />
                      <div className="flex items-center space-x-2">
                        <Building className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                        <span className="text-gray-600 dark:text-gray-300">{email.prospect.company}</span>
                      </div>
                    </>
                  )}
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => copyToClipboard(index)}
                    className="inline-flex items-center space-x-1 px-3 py-2 text-sm bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200 rounded-md hover:bg-gray-200 dark:hover:bg-gray-700"
                    title="Copy"
                  >
                    <Clipboard className="w-4 h-4" />
                    <span>Copy</span>
                  </button>
                  {editingIndex === index ? (
                    <button
                      onClick={() => saveEdit(index)}
                      className="inline-flex items-center space-x-1 px-3 py-2 text-sm bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
                      title="Save"
                    >
                      <Save className="w-4 h-4" />
                      <span>Save</span>
                    </button>
                  ) : (
                    <button
                      onClick={() => startEdit(index)}
                      className="inline-flex items-center space-x-1 px-3 py-2 text-sm bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-200 rounded-md hover:bg-gray-50 dark:hover:bg-gray-800"
                      title="Edit"
                    >
                      <Edit3 className="w-4 h-4" />
                      <span>Edit</span>
                    </button>
                  )}
                  <StatusIndicator 
                    status={email.status || 'generated'} 
                    size="sm"
                  />
                </div>
              </div>
            </div>
            
            <div className="p-6">
              <div className="mb-4">
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">Subject Line</label>
                {editingIndex === index ? (
                  <input
                    className="w-full px-3 py-2 bg-white dark:bg-gray-900 rounded-lg border border-gray-300 dark:border-gray-700 text-gray-900 dark:text-gray-100"
                    value={draftSubject}
                    onChange={(e) => setDraftSubject(e.target.value)}
                  />
                ) : (
                  <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
                    <p className="text-gray-900 dark:text-gray-100 font-medium">{email.subject}</p>
                  </div>
                )}
              </div>
              
              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">Email Content</label>
                {editingIndex === index ? (
                  <textarea
                    className="w-full p-3 bg-white dark:bg-gray-900 rounded-lg border border-gray-300 dark:border-gray-700 text-gray-900 dark:text-gray-100 h-64"
                    value={draftContent}
                    onChange={(e) => setDraftContent(e.target.value)}
                  />
                ) : (
                  <div
                    className="relative group"
                    tabIndex={-1}
                    role="region"
                    aria-label={`Email content for ${email.prospect.name}`}
                    onKeyDown={(e) => {
                      if (e.key === 'ArrowLeft') {
                        onPrevVariant && onPrevVariant(index);
                      } else if (e.key === 'ArrowRight') {
                        onNextVariant && onNextVariant(index);
                      }
                    }}
                  >
                    <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 max-h-[70vh] overflow-y-auto">
                      {showHtmlPreview && email.html ? (
                        <div className="prose prose-neutral dark:prose-invert max-w-none" dangerouslySetInnerHTML={{ __html: email.html }} />
                      ) : (
                        <div className="whitespace-pre-wrap text-gray-900 dark:text-gray-100 leading-relaxed">{email.content}</div>
                      )}
                    </div>
                    {onPrevVariant && onNextVariant && (
                      <div>
                        <div className="absolute z-10 top-1 left-1 sm:top-2 sm:left-2 flex items-center space-x-2 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                          <button
                            onClick={() => onPrevVariant(index)}
                            title="Previous variant"
                            className="inline-flex items-center justify-center w-8 h-8 rounded-md bg-white/90 dark:bg-gray-900/90 border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-200 shadow hover:bg-white dark:hover:bg-gray-800 disabled:opacity-50"
                            tabIndex={0}
                            disabled={!totalVariants || !selectedVariantIndex || (selectedVariantIndex[index] ?? 0) <= 0}
                          >
                            <ChevronLeft className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => onNextVariant(index)}
                            title="Next variant"
                            className="inline-flex items-center justify-center w-8 h-8 rounded-md bg-white/90 dark:bg-gray-900/90 border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-200 shadow hover:bg-white dark:hover:bg-gray-800 disabled:opacity-50"
                            tabIndex={0}
                            disabled={!totalVariants || !selectedVariantIndex || (selectedVariantIndex[index] ?? 0) >= ((totalVariants[index] ?? 1) - 1)}
                          >
                            <ChevronRight className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => onRefreshVariants && onRefreshVariants(index)}
                            title="Refresh variants"
                            className="inline-flex items-center justify-center w-8 h-8 rounded-md bg-white/90 dark:bg-gray-900/90 border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-200 shadow hover:bg-white dark:hover:bg-gray-800 disabled:opacity-50"
                            tabIndex={0}
                          >
                            <RefreshCw className="w-4 h-4" />
                          </button>
                          <div className="text-xs text-gray-700 dark:text-gray-200 bg-white/90 dark:bg-gray-900/90 border border-gray-300 dark:border-gray-700 rounded px-2 py-0.5">
                            {(selectedVariantIndex?.[index] ?? 0) + 1}{totalVariants ? ` / ${totalVariants[index] ?? 1}` : ''}
                          </div>
                        </div>
                        <div className="absolute bottom-2 right-2 flex items-center space-x-2">
                          <button
                            onClick={() => onSelectVariant && onSelectVariant(index)}
                            className={`inline-flex items-center px-2.5 py-1.5 rounded-md text-xs font-medium border shadow ${onSelectVariant ? 'bg-white/90 hover:bg-white dark:bg-gray-900/90 dark:hover:bg-gray-800' : 'bg-white/60 dark:bg-gray-900/60'} border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-200 disabled:opacity-50`}
                            title="Keep this variant"
                            disabled={keptVariantIndex && selectedVariantIndex && (keptVariantIndex[index] === selectedVariantIndex[index])}
                            tabIndex={0}
                          >
                            <CheckCircle className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                            <span>Keep this</span>
                          </button>
                          {keptVariantIndex && selectedVariantIndex && keptVariantIndex[index] === selectedVariantIndex[index] && (
                            <span className="text-xs text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/30 border border-emerald-200 dark:border-emerald-800 rounded px-2 py-0.5">Selected</span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {emails.length > 1 && (
        <div className="mt-6 space-y-3">
          <div className="p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
            <div className="flex items-center space-x-3">
              <CheckCircle className="w-5 h-5 text-blue-600" />
              <div>
                <p className="text-sm font-medium text-blue-800 dark:text-blue-300">All emails generated successfully</p>
                <p className="text-xs text-blue-600 dark:text-blue-400">Review each email before sending to ensure quality and personalization</p>
              </div>
            </div>
          </div>
          {sendResult && (() => { const r = sendResult; return (
            <div className={`p-4 rounded-lg border ${r.failed === 0 ? 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800' : 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800'}`}>
              <div className="flex items-center space-x-3">
                <CheckCircle className={`w-5 h-5 ${r.failed === 0 ? 'text-emerald-600' : 'text-amber-600'}`} />
                <div>
                  <p className="text-sm font-medium">Sent: {r.sent} • Failed: {r.failed}</p>
                  {r.failed > 0 && (
                    <p className="text-xs opacity-80">Some emails may not have been delivered. Check provider logs.</p>
                  )}
                </div>
              </div>
            </div>
          );})()}
        </div>
      )}
    </div>
  );
}