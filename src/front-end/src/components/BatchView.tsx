import React, { useState } from 'react';
import { Mail, User, Building, ArrowRight, Send, Clock, CheckCircle, Clipboard, Edit3, Save, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';
import { GeneratedEmail } from '../types';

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
}

export const BatchView: React.FC<BatchViewProps> = ({ emails, onSendAll, showSendButton = false, onUpdateEmail, selectedVariantIndex, keptVariantIndex, onPrevVariant, onNextVariant, onRefreshVariants, totalVariants, onSelectVariant }) => {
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

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <div className="flex items-center justify-center w-10 h-10 bg-indigo-100 rounded-lg">
            <Mail className="w-5 h-5 text-indigo-600" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Generated Emails</h2>
            <p className="text-sm text-gray-500">{emails.length} email{emails.length !== 1 ? 's' : ''} ready</p>
          </div>
        </div>
        
        {showSendButton && (
          <button
            onClick={onSendAll}
            className="flex items-center space-x-2 px-6 py-3 bg-green-600 text-white font-medium rounded-lg hover:bg-green-700 transition-colors"
          >
            <Send className="w-4 h-4" />
            <span>Send All Emails</span>
          </button>
        )}
      </div>

      <div className="flex items-center justify-between mb-4">
        <div className="text-sm text-gray-600">Preview mode:</div>
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setShowHtmlPreview(false)}
            className={`px-3 py-1 rounded border text-sm ${!showHtmlPreview ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-gray-700 border-gray-300'}`}
          >Text</button>
          <button
            onClick={() => setShowHtmlPreview(true)}
            className={`px-3 py-1 rounded border text-sm ${showHtmlPreview ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-gray-700 border-gray-300'}`}
          >HTML</button>
        </div>
      </div>

      <div className="space-y-6">
        {emails.map((email, index) => (
          <div key={email.prospectId} className="border border-gray-200 rounded-lg overflow-hidden">
            <div className="bg-gray-50 px-6 py-4 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className="flex items-center space-x-2">
                    <User className="w-4 h-4 text-gray-500" />
                    <span className="font-medium text-gray-900">{email.prospect.name}</span>
                  </div>
                  <ArrowRight className="w-4 h-4 text-gray-400" />
                  <div className="flex items-center space-x-2">
                    <Mail className="w-4 h-4 text-gray-500" />
                    <span className="text-gray-600">{email.prospect.email}</span>
                  </div>
                  {email.prospect.company && (
                    <>
                      <ArrowRight className="w-4 h-4 text-gray-400" />
                      <div className="flex items-center space-x-2">
                        <Building className="w-4 h-4 text-gray-500" />
                        <span className="text-gray-600">{email.prospect.company}</span>
                      </div>
                    </>
                  )}
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => copyToClipboard(index)}
                    className="inline-flex items-center space-x-1 px-3 py-2 text-sm bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200"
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
                      className="inline-flex items-center space-x-1 px-3 py-2 text-sm bg-white border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50"
                      title="Edit"
                    >
                      <Edit3 className="w-4 h-4" />
                      <span>Edit</span>
                    </button>
                  )}
                  <Clock className="w-4 h-4 text-gray-400 ml-2" />
                  <span className="text-sm text-gray-500">Ready to send</span>
                </div>
              </div>
            </div>
            
            <div className="p-6">
              <div className="mb-4">
                <label className="text-sm font-medium text-gray-700 mb-2 block">Subject Line</label>
                {editingIndex === index ? (
                  <input
                    className="w-full px-3 py-2 bg-white rounded-lg border"
                    value={draftSubject}
                    onChange={(e) => setDraftSubject(e.target.value)}
                  />
                ) : (
                  <div className="p-3 bg-gray-50 rounded-lg border">
                    <p className="text-gray-900 font-medium">{email.subject}</p>
                  </div>
                )}
              </div>
              
              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">Email Content</label>
                {editingIndex === index ? (
                  <textarea
                    className="w-full p-3 bg-white rounded-lg border h-64"
                    value={draftContent}
                    onChange={(e) => setDraftContent(e.target.value)}
                  />
                ) : (
                  <div
                    className="relative group"
                    tabIndex={0}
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
                    <div className="p-4 bg-gray-50 rounded-lg border max-h-96 overflow-y-auto">
                      {showHtmlPreview && email.html ? (
                        <div className="prose max-w-none" dangerouslySetInnerHTML={{ __html: email.html }} />
                      ) : (
                        <div className="whitespace-pre-wrap text-gray-900 leading-relaxed">{email.content}</div>
                      )}
                    </div>
                    {onPrevVariant && onNextVariant && (
                      <>
                        <button
                          onClick={() => onPrevVariant(index)}
                          title="Previous variant"
                          className="absolute top-1/2 -translate-y-1/2 left-2 inline-flex items-center justify-center w-10 h-10 md:w-9 md:h-9 rounded-full bg-white/85 border border-gray-300 text-gray-700 shadow hover:bg-white/95 disabled:opacity-50 ring-1 ring-black/5 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
                          disabled={!totalVariants || !selectedVariantIndex || (selectedVariantIndex[index] ?? 0) <= 0}
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => onNextVariant(index)}
                          title="Next variant"
                          className="absolute top-1/2 -translate-y-1/2 right-2 inline-flex items-center justify-center w-10 h-10 md:w-9 md:h-9 rounded-full bg-white/85 border border-gray-300 text-gray-700 shadow hover:bg-white/95 disabled:opacity-50 ring-1 ring-black/5 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
                          disabled={!totalVariants || !selectedVariantIndex || (selectedVariantIndex[index] ?? 0) >= ((totalVariants[index] ?? 1) - 1)}
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => onRefreshVariants && onRefreshVariants(index)}
                          title="Refresh variants"
                          className="absolute top-2 right-2 inline-flex items-center justify-center px-2.5 py-1.5 rounded-md bg-white/85 border border-gray-300 text-gray-700 shadow hover:bg-white/95 disabled:opacity-50 ring-1 ring-black/5 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
                        >
                          <RefreshCw className="w-4 h-4" />
                        </button>
                        <div className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 px-2.5 py-1 rounded-full bg-black/70 text-white text-xs tracking-wide backdrop-blur-sm shadow">
                          Variant {(selectedVariantIndex?.[index] ?? 0) + 1}{totalVariants ? ` / ${totalVariants[index] ?? 1}` : ''}
                        </div>
                        <div className="absolute bottom-2 right-2 flex items-center space-x-2">
                          <button
                            onClick={() => onSelectVariant && onSelectVariant(index)}
                            className={`inline-flex items-center px-2.5 py-1.5 rounded-md text-xs font-medium border shadow ${onSelectVariant ? 'bg-white/90 hover:bg-white' : 'bg-white/60'} border-gray-300 text-gray-700 disabled:opacity-50`}
                            title="Keep this variant"
                            disabled={keptVariantIndex && selectedVariantIndex && (keptVariantIndex[index] === selectedVariantIndex[index])}
                          >
                            <CheckCircle className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                            <span>Keep this</span>
                          </button>
                          {keptVariantIndex && selectedVariantIndex && keptVariantIndex[index] === selectedVariantIndex[index] && (
                            <span className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded px-2 py-0.5">Selected</span>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {emails.length > 1 && (
        <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <div className="flex items-center space-x-3">
            <CheckCircle className="w-5 h-5 text-blue-600" />
            <div>
              <p className="text-sm font-medium text-blue-800">
                All emails generated successfully
              </p>
              <p className="text-xs text-blue-600">
                Review each email before sending to ensure quality and personalization
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};