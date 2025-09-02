import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';

export interface VariantItem {
  subject: string;
  body: string;
}

interface VariantPickerProps {
  variants: VariantItem[];
  selectedIndex: number | null;
  onSelect: (index: number) => void;
  onRefresh: () => void;
  // Optional: append signature and provide HTML builder for dark-mode friendly preview
  signature?: string;
  toHtml?: (textWithSignature: string) => string;
  // Optional: enable editing of current variant
  editable?: boolean;
  onUpdate?: (index: number, updated: VariantItem) => void;
}

export const VariantPicker: React.FC<VariantPickerProps> = ({ variants, selectedIndex, onSelect, onRefresh, signature = '', toHtml, editable = false, onUpdate }) => {
  const idx = selectedIndex ?? (variants.length ? 0 : null);
  const hasPrev = idx !== null && idx > 0;
  const hasNext = idx !== null && idx < variants.length - 1;
  const [showHtmlPreview, setShowHtmlPreview] = useState<boolean>(true);
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [draftSubject, setDraftSubject] = useState<string>('');
  const [draftBody, setDraftBody] = useState<string>('');

  const goPrev = () => {
    if (idx === null) return;
    if (idx > 0) onSelect(idx - 1);
  };
  const goNext = () => {
    if (idx === null) return;
    if (idx < variants.length - 1) onSelect(idx + 1);
  };

  const current = idx !== null ? variants[idx] : null;

  return (
    <div className="border border-gray-200 dark:border-gray-800 rounded-lg p-4 bg-white dark:bg-gray-900">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-200">Browse variants</h3>
        <button onClick={onRefresh} className="inline-flex items-center space-x-2 px-3 py-1 text-sm border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-200">
          <RefreshCw className="w-4 h-4" />
          <span>Refresh</span>
        </button>
      </div>

      {current ? (
        <div>
          <div className="flex items-center justify-between mb-2">
            <button onClick={goPrev} disabled={!hasPrev} className="p-2 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-40 text-gray-700 dark:text-gray-200">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div className="text-sm text-gray-500 dark:text-gray-400">Variant {idx! + 1} of {variants.length}</div>
            <button onClick={goNext} disabled={!hasNext} className="p-2 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-40 text-gray-700 dark:text-gray-200">
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
          <div className="mb-3 flex items-start justify-between gap-2">
            {isEditing ? (
              <input
                className="flex-1 px-3 py-2 bg-white dark:bg-gray-900 rounded border border-gray-300 dark:border-gray-700 text-gray-900 dark:text-gray-100"
                value={draftSubject}
                onChange={(e) => setDraftSubject(e.target.value)}
              />
            ) : (
              <div className="font-medium text-gray-900 dark:text-gray-100 flex-1">{(isEditing ? draftSubject : current.subject) || 'Subject'}</div>
            )}
            {editable && (
              <div className="shrink-0 space-x-2">
                {isEditing ? (
                  <>
                    <button
                      className="px-3 py-1 text-sm rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800"
                      onClick={() => {
                        setIsEditing(false);
                        setDraftSubject('');
                        setDraftBody('');
                      }}
                    >Cancel</button>
                    <button
                      className="px-3 py-1 text-sm rounded bg-indigo-600 text-white border border-indigo-600 hover:bg-indigo-700"
                      onClick={() => {
                        if (idx === null) return;
                        const updated = { subject: draftSubject, body: draftBody };
                        onUpdate && onUpdate(idx, updated);
                        setIsEditing(false);
                      }}
                    >Save</button>
                  </>
                ) : (
                  <button
                    className="px-3 py-1 text-sm rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800"
                    onClick={() => {
                      if (current) {
                        setDraftSubject(current.subject || '');
                        setDraftBody(current.body || '');
                        setIsEditing(true);
                      }
                    }}
                  >Edit</button>
                )}
              </div>
            )}
          </div>
          <div className="flex items-center justify-between mb-2">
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
          <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-700 max-h-[70vh] overflow-y-auto text-sm">
            {isEditing ? (
              <textarea
                className="w-full h-40 p-2 bg-white dark:bg-gray-900 rounded border border-gray-300 dark:border-gray-700 text-gray-900 dark:text-gray-100"
                value={draftBody}
                onChange={(e) => setDraftBody(e.target.value)}
              />
            ) : showHtmlPreview && toHtml ? (
              <div className="prose prose-neutral dark:prose-invert max-w-none" dangerouslySetInnerHTML={{ __html: toHtml(`${(isEditing ? draftBody : current.body) || ''}${signature}`) }} />
            ) : (
              <div className="whitespace-pre-wrap text-gray-900 dark:text-gray-100">{`${(isEditing ? draftBody : current.body) || ''}${signature}`}</div>
            )}
          </div>
        </div>
      ) : (
        <div className="text-sm text-gray-500 dark:text-gray-400">No variants yet. Click Generate variants.</div>
      )}
    </div>
  );
};
