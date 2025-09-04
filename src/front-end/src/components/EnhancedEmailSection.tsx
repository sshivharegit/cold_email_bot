import React, { useState } from 'react';
import { UserDetails, Prospect } from '../types';

interface EnhancedEmailSectionProps {
  userDetails: UserDetails;
  setMode: (mode: string) => void;
}

interface EnhancedGenerationRequest {
  profile: {
    email?: string;
    name?: string;
    role?: string;
    company?: string;
    industry?: string;
    context?: string;
    value_proposition?: string;
    pain_points?: string[];
  };
  links: string[];
  tone?: string;
  length?: string;
  call_to_action?: string;
  num_variants: number;
  include_critic: boolean;
  enable_enhanced_research: boolean;
  enable_performance_prediction: boolean;
  track_performance: boolean;
  campaign_id?: string;
}

const EnhancedEmailSection: React.FC<EnhancedEmailSectionProps> = ({ userDetails, setMode }) => {
  const [prospect, setProspect] = useState<Prospect>({
    id: '',
    name: '',
    email: '',
    company: '',
    role: '',
    industry: ''
  });
  
  const [researchLinks, setResearchLinks] = useState('');
  const [enhancedFeatures, setEnhancedFeatures] = useState({
    enableEnhancedResearch: false,
    enablePerformancePrediction: false,
    trackPerformance: false,
    includeAnalytics: false
  });
  
  const [generatedEmails, setGeneratedEmails] = useState<any[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [campaignName, setCampaignName] = useState('');

  const handleProspectChange = (field: keyof Prospect, value: string) => {
    setProspect(prev => ({ ...prev, [field]: value }));
  };

  const handleFeatureToggle = (feature: keyof typeof enhancedFeatures) => {
    setEnhancedFeatures(prev => ({ ...prev, [feature]: !prev[feature] }));
  };

  const generateEmails = async () => {
    if (!prospect.name || !prospect.email || !prospect.company) {
      setError('Please fill in prospect name, email, and company');
      return;
    }

    setIsGenerating(true);
    setError(null);

    try {
      const links = researchLinks.split('\n').filter(link => link.trim());
      
      const request: EnhancedGenerationRequest = {
        profile: {
          email: prospect.email,
          name: prospect.name,
          role: prospect.role,
          company: prospect.company,
          industry: prospect.industry,
          value_proposition: userDetails.callToAction
        },
        links,
        tone: userDetails.tone || 'professional',
        call_to_action: userDetails.callToAction,
        num_variants: 3,
        include_critic: true,
        enable_enhanced_research: enhancedFeatures.enableEnhancedResearch,
        enable_performance_prediction: enhancedFeatures.enablePerformancePrediction,
        track_performance: enhancedFeatures.trackPerformance
      };

      const response = await fetch('/generate_email_enhanced', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(request),
      });

      if (!response.ok) {
        throw new Error('Failed to generate emails');
      }

      const result = await response.json();
      setGeneratedEmails(result.variants || []);
      
      if (result.campaign_id) {
        setCampaignName(`Campaign ${new Date().toLocaleDateString()}`);
      }

    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Enhanced Email Generation</h1>
        <button
          onClick={() => setMode('analytics')}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          View Analytics
        </button>
      </div>

      {/* Prospect Information */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Prospect Information</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Name *</label>
            <input
              type="text"
              value={prospect.name}
              onChange={(e) => handleProspectChange('name', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="John Doe"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
            <input
              type="email"
              value={prospect.email}
              onChange={(e) => handleProspectChange('email', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="john@company.com"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Company *</label>
            <input
              type="text"
              value={prospect.company}
              onChange={(e) => handleProspectChange('company', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Acme Corp"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
            <input
              type="text"
              value={prospect.role}
              onChange={(e) => handleProspectChange('role', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="CEO"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Industry</label>
            <input
              type="text"
              value={prospect.industry}
              onChange={(e) => handleProspectChange('industry', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Technology"
            />
          </div>
        </div>
      </div>

      {/* Research Links */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Research Links</h2>
        <textarea
          value={researchLinks}
          onChange={(e) => setResearchLinks(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          rows={4}
          placeholder="Enter research links (one per line)&#10;https://company.com&#10;https://linkedin.com/in/prospect"
        />
      </div>

      {/* Enhanced Features */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">🚀 Enhanced Features</h2>
        <div className="space-y-4">
          <div className="flex items-center">
            <input
              type="checkbox"
              id="enhanced-research"
              checked={enhancedFeatures.enableEnhancedResearch}
              onChange={() => handleFeatureToggle('enableEnhancedResearch')}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
            />
            <label htmlFor="enhanced-research" className="ml-2 text-sm text-gray-700">
              <span className="font-medium">Enhanced Research</span> - Social media intelligence and company insights
            </label>
          </div>
          
          <div className="flex items-center">
            <input
              type="checkbox"
              id="performance-prediction"
              checked={enhancedFeatures.enablePerformancePrediction}
              onChange={() => handleFeatureToggle('enablePerformancePrediction')}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
            />
            <label htmlFor="performance-prediction" className="ml-2 text-sm text-gray-700">
              <span className="font-medium">Performance Prediction</span> - AI-powered email effectiveness scoring
            </label>
          </div>
          
          <div className="flex items-center">
            <input
              type="checkbox"
              id="track-performance"
              checked={enhancedFeatures.trackPerformance}
              onChange={() => handleFeatureToggle('trackPerformance')}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
            />
            <label htmlFor="track-performance" className="ml-2 text-sm text-gray-700">
              <span className="font-medium">Email Tracking</span> - Track opens, clicks, and replies
            </label>
          </div>
          
          <div className="flex items-center">
            <input
              type="checkbox"
              id="include-analytics"
              checked={enhancedFeatures.includeAnalytics}
              onChange={() => handleFeatureToggle('includeAnalytics')}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
            />
            <label htmlFor="include-analytics" className="ml-2 text-sm text-gray-700">
              <span className="font-medium">Campaign Analytics</span> - Detailed performance dashboards
            </label>
          </div>
        </div>
      </div>

      {/* Generate Button */}
      <div className="text-center">
        <button
          onClick={generateEmails}
          disabled={isGenerating}
          className="px-8 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white font-medium rounded-lg hover:from-blue-700 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
        >
          {isGenerating ? (
            <span className="flex items-center">
              <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Generating Enhanced Emails...
            </span>
          ) : (
            '🚀 Generate Enhanced Emails'
          )}
        </button>
      </div>

      {/* Error Display */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-600">{error}</p>
        </div>
      )}

      {/* Generated Emails */}
      {generatedEmails.length > 0 && (
        <div className="space-y-6">
          <h2 className="text-xl font-semibold text-gray-900">Generated Emails</h2>
          {campaignName && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <p className="text-blue-800">
                📊 Campaign created: <span className="font-medium">{campaignName}</span>
              </p>
            </div>
          )}
          
          {generatedEmails.map((email, index) => (
            <div key={index} className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="flex justify-between items-start mb-4">
                <h3 className="text-lg font-medium text-gray-900">
                  Variant {index + 1} {email.framework && `(${email.framework})`}
                </h3>
                {email.tracking_id && (
                  <span className="px-2 py-1 bg-green-100 text-green-800 text-xs font-medium rounded">
                    📊 Tracked
                  </span>
                )}
              </div>
              
              {/* Performance Score */}
              {email.performance_score && (
                <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                  <h4 className="font-medium text-gray-700 mb-2">Performance Prediction</h4>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <span className="text-gray-600">Overall:</span>
                      <span className="ml-1 font-medium">{email.performance_score.overall_score}/100</span>
                    </div>
                    <div>
                      <span className="text-gray-600">Deliverability:</span>
                      <span className="ml-1 font-medium">{email.performance_score.deliverability_score}/100</span>
                    </div>
                    <div>
                      <span className="text-gray-600">Engagement:</span>
                      <span className="ml-1 font-medium">{email.performance_score.engagement_score}/100</span>
                    </div>
                    <div>
                      <span className="text-gray-600">Personalization:</span>
                      <span className="ml-1 font-medium">{email.performance_score.personalization_score}/100</span>
                    </div>
                  </div>
                </div>
              )}
              
              {/* Personalization Elements */}
              {email.personalization_elements && email.personalization_elements.length > 0 && (
                <div className="mb-4 p-3 bg-blue-50 rounded-lg">
                  <h4 className="font-medium text-blue-700 mb-2">🎯 Personalization Opportunities</h4>
                  <ul className="text-sm text-blue-600 space-y-1">
                    {email.personalization_elements.map((element: string, i: number) => (
                      <li key={i}>• {element}</li>
                    ))}
                  </ul>
                </div>
              )}
              
              {/* Email Content */}
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Subject</label>
                  <div className="p-3 bg-gray-50 rounded border">{email.subject}</div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Body</label>
                  <div className="p-3 bg-gray-50 rounded border whitespace-pre-wrap">{email.body}</div>
                </div>
              </div>
              
              {/* Critique */}
              {email.critique && (
                <div className="mt-4 p-3 bg-yellow-50 rounded-lg">
                  <h4 className="font-medium text-yellow-700 mb-2">🔍 AI Critique</h4>
                  <p className="text-sm text-yellow-600 whitespace-pre-wrap">{email.critique}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default EnhancedEmailSection;
