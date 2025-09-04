import React from 'react';
import { SingleProspectForm } from './SingleProspectForm';
import { VariantPicker } from './VariantPicker';
import { UserDetailsForm } from './UserDetailsForm';
import { UserDetails, Prospect } from '../types';

interface SingleEmailSectionProps {
  userDetails: UserDetails;
  setUserDetails: (details: UserDetails) => void;
  singleProspect: Prospect;
  setSingleProspect: (prospect: Prospect) => void;
  singleVariants: {subject: string; body: string;}[];
  setSingleVariants: (variants: {subject: string; body: string;}[]) => void;
  isProcessing: boolean;
  onGenerateSingle: () => void;
  genSuccess: string;
}

export const SingleEmailSection: React.FC<SingleEmailSectionProps> = ({
  userDetails,
  setUserDetails,
  singleProspect,
  setSingleProspect,
  singleVariants,
  setSingleVariants,
  isProcessing,
  onGenerateSingle,
  genSuccess
}) => {
  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-2">
          Generate Single Email
        </h2>
        <p className="text-gray-600 dark:text-gray-400">
          Create personalized cold emails for individual prospects
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column */}
        <div className="space-y-6">
          <UserDetailsForm userDetails={userDetails} onChange={setUserDetails} />
          <SingleProspectForm value={singleProspect} onChange={setSingleProspect} />
        </div>

        {/* Right Column */}
        <div className="space-y-6">
          <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm border border-gray-200 dark:border-gray-800 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Email Variants</h3>
              <button
                onClick={onGenerateSingle}
                disabled={isProcessing}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
              >
                {isProcessing ? 'Generating...' : 'Generate Variants'}
              </button>
            </div>
            
            {genSuccess && (
              <div className="mb-4 p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
                <p className="text-green-800 dark:text-green-200 text-sm">{genSuccess}</p>
              </div>
            )}
            
            {singleVariants.length > 0 ? (
              <VariantPicker
                variants={singleVariants}
                selectedIndex={0}
                onSelect={() => {}}
                onRefresh={onGenerateSingle}
              />
            ) : (
              <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                <p>Click "Generate Variants" to create email options</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
