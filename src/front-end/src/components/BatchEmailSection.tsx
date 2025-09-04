import React from 'react';
import { CSVUpload } from './CSVUpload';
import { ActionButtons } from './ActionButtons';
import { BatchView } from './BatchView';
import { UserDetails, Prospect, GeneratedEmail, ActionType } from '../types';

interface BatchEmailSectionProps {
  userDetails: UserDetails;
  prospects: Prospect[];
  setProspects: (prospects: Prospect[]) => void;
  generatedEmails: GeneratedEmail[];
  setGeneratedEmails: (emails: GeneratedEmail[]) => void;
  currentAction: ActionType | null;
  setCurrentAction: (action: ActionType | null) => void;
  onAction: (action: ActionType) => void;
  sendAllLoading: boolean;
  sendAllSuccess: string;
}

export const BatchEmailSection: React.FC<BatchEmailSectionProps> = ({
  userDetails,
  prospects,
  setProspects,
  generatedEmails,
  setGeneratedEmails,
  currentAction,
  setCurrentAction,
  onAction,
  sendAllLoading,
  sendAllSuccess
}) => {
  // Add error boundary
  try {
    return (
      <div className="space-y-6">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-2">
            Batch Email Campaign
          </h2>
          <p className="text-gray-600 dark:text-gray-400">
            Upload a CSV file and generate personalized emails at scale
          </p>
        </div>

      {/* Top Section - CSV Upload & Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="w-full">
          <CSVUpload onProspectsLoaded={setProspects} prospects={prospects} />
        </div>
        <div className="w-full">
          <ActionButtons
            onAction={onAction}
            hasProspects={prospects.length > 0}
            isProcessing={sendAllLoading}
            processingAction={currentAction}
          />
        </div>
      </div>

      {/* Bottom Section - Batch View (Full Width) */}
      <div className="w-full">
        <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm border border-gray-200 dark:border-gray-800 p-6">
          <div className="mb-6">
            <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">Batch Email Results</h3>
            <p className="text-gray-600 dark:text-gray-400">Review and manage your generated emails</p>
          </div>
          <BatchView
            emails={generatedEmails}
            onUpdateEmail={(index, updated) => {
              const newEmails = [...generatedEmails];
              newEmails[index] = updated;
              setGeneratedEmails(newEmails);
            }}
            selectedVariantIndex={[]}
            keptVariantIndex={[]}
            totalVariants={[]}
          />
        </div>
      </div>
    </div>
    );
  } catch (error) {
    console.error('Error rendering BatchEmailSection:', error);
    return (
      <div className="p-6 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
        <h2 className="text-xl font-semibold text-red-800 dark:text-red-400 mb-2">
          Error Loading Batch Email Section
        </h2>
        <p className="text-red-600 dark:text-red-300">
          There was an error loading this section. Please try refreshing the page.
        </p>
        <pre className="mt-2 text-sm text-red-500 dark:text-red-400 bg-red-100 dark:bg-red-900/30 p-2 rounded">
          {error instanceof Error ? error.message : 'Unknown error'}
        </pre>
      </div>
    );
  }
};
