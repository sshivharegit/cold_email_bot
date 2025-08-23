import React from 'react';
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
}

export const VariantPicker: React.FC<VariantPickerProps> = ({ variants, selectedIndex, onSelect, onRefresh }) => {
  const idx = selectedIndex ?? (variants.length ? 0 : null);
  const hasPrev = idx !== null && idx > 0;
  const hasNext = idx !== null && idx < variants.length - 1;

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
    <div className="border rounded-lg p-4 bg-white">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-gray-700">Browse variants</h3>
        <button onClick={onRefresh} className="inline-flex items-center space-x-2 px-3 py-1 text-sm border rounded-lg hover:bg-gray-50">
          <RefreshCw className="w-4 h-4" />
          <span>Refresh</span>
        </button>
      </div>

      {current ? (
        <div>
          <div className="flex items-center justify-between mb-2">
            <button onClick={goPrev} disabled={!hasPrev} className="p-2 rounded border hover:bg-gray-50 disabled:opacity-40">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div className="text-sm text-gray-500">Variant {idx! + 1} of {variants.length}</div>
            <button onClick={goNext} disabled={!hasNext} className="p-2 rounded border hover:bg-gray-50 disabled:opacity-40">
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
          <div className="mb-2">
            <div className="font-medium text-gray-900">{current.subject || 'Subject'}</div>
          </div>
          <div className="p-3 bg-gray-50 rounded border whitespace-pre-wrap max-h-64 overflow-y-auto text-sm text-gray-800">
            {current.body}
          </div>
        </div>
      ) : (
        <div className="text-sm text-gray-500">No variants yet. Click Generate variants.</div>
      )}
    </div>
  );
};
