import React from 'react';
import { Eye, EyeOff, Play, Loader2 } from 'lucide-react';
import { ActionType } from '../types';

interface ActionButtonsProps {
  onAction: (action: ActionType) => void;
  hasProspects: boolean;
  isProcessing: boolean;
  processingAction?: ActionType;
}

export const ActionButtons: React.FC<ActionButtonsProps> = ({ 
  onAction, 
  hasProspects, 
  isProcessing,
  processingAction 
}) => {
  const actions = [
    {
      type: 'preview' as ActionType,
      label: 'Preview Email',
      description: 'Generate and preview email for first prospect',
      icon: Eye,
      color: 'bg-blue-600 hover:bg-blue-700',
    },
    {
      type: 'preview-all' as ActionType,
      label: 'Preview All Emails',
      description: 'Generate emails for all prospects',
      icon: EyeOff,
      color: 'bg-purple-600 hover:bg-purple-700',
    },
    {
      type: 'start-automation' as ActionType,
      label: 'Start Automation',
      description: 'Generate and prepare all emails for sending',
      icon: Play,
      color: 'bg-green-600 hover:bg-green-700',
    },
  ];

  return (
    <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm border border-gray-200 dark:border-gray-800 p-6">
      <div className="flex items-center space-x-3 mb-6">
        <div className="flex items-center justify-center w-10 h-10 bg-orange-100 dark:bg-orange-900/40 rounded-lg">
          <Play className="w-5 h-5 text-orange-600" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Choose Action</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">Select what you'd like to do with your prospects</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {actions.map((action) => {
          const Icon = action.icon;
          const isCurrentlyProcessing = isProcessing && processingAction === action.type;
          
          return (
            <button
              key={action.type}
              onClick={() => onAction(action.type)}
              disabled={!hasProspects || isProcessing}
              className={`p-6 rounded-xl text-left transition-all duration-200 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none ${
                hasProspects && !isProcessing
                  ? `${action.color} text-white shadow-lg hover:shadow-xl`
                  : 'bg-gray-100 dark:bg-gray-800 text-gray-400 dark:text-gray-500 border-2 border-dashed border-gray-300 dark:border-gray-700'
              }`}
            >
              <div className="flex items-center space-x-3 mb-3">
                {isCurrentlyProcessing ? (
                  <Loader2 className="w-6 h-6 animate-spin" />
                ) : (
                  <Icon className="w-6 h-6" />
                )}
                <h3 className="font-semibold">{action.label}</h3>
              </div>
              <p className={`text-sm ${
                hasProspects && !isProcessing ? 'text-white/90' : 'text-gray-500 dark:text-gray-400'
              }`}>
                {isCurrentlyProcessing ? 'Processing...' : action.description}
              </p>
            </button>
          );
        })}
      </div>

      {!hasProspects && (
        <div className="mt-4 p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg">
          <p className="text-sm text-amber-800 dark:text-amber-400">
            Please upload a CSV file with prospects before choosing an action.
          </p>
        </div>
      )}
    </div>
  );
};