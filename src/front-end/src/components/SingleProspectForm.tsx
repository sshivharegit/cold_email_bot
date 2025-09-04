import React, { useState } from 'react';
import { Prospect } from '../types';

interface SingleProspectFormProps {
  value: Prospect;
  onChange: (p: Prospect) => void;
}

export const SingleProspectForm: React.FC<SingleProspectFormProps> = ({ value, onChange }) => {
  const [local, setLocal] = useState<Prospect>(value);

  const update = (k: keyof Prospect, v: any) => {
    const next = { ...local, [k]: v } as Prospect;
    setLocal(next);
    onChange(next);
  };

  return (
    <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm border border-gray-200 dark:border-gray-800 p-6">
      <div className="mb-6">
        <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">Prospect Information</h3>
        <p className="text-gray-600 dark:text-gray-400">Enter details about your prospect to personalize the email</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Name</label>
          <input 
            className="w-full px-4 py-3 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-colors bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100" 
            value={local.name || ''} 
            onChange={(e)=>update('name', e.target.value)}
            placeholder="John Doe"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Email</label>
          <input 
            className="w-full px-4 py-3 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-colors bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100" 
            value={local.email || ''} 
            onChange={(e)=>update('email', e.target.value)}
            placeholder="john@company.com"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Company</label>
          <input 
            className="w-full px-4 py-3 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-colors bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100" 
            value={local.company || ''} 
            onChange={(e)=>update('company', e.target.value)}
            placeholder="Acme Corp"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Position</label>
          <input 
            className="w-full px-4 py-3 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-colors bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100" 
            value={local.position || ''} 
            onChange={(e)=>update('position', e.target.value)}
            placeholder="CEO"
          />
        </div>
      </div>
      <div className="mt-6">
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Context (optional)</label>
        <textarea
          rows={4}
          className="w-full px-4 py-3 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-colors resize-none bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100"
          placeholder="Any notes, personalization details, pain points, or references to use in the email..."
          value={(local as any).context || ''}
          onChange={(e)=>update('context' as any, e.target.value)}
        />
      </div>
    </div>
  );
};
