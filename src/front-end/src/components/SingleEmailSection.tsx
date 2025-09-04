import React, { useState } from 'react';
import { SingleProspectForm } from './SingleProspectForm';
import { VariantPicker } from './VariantPicker';
import { UserDetails, Prospect } from '../types';

interface SingleEmailSectionProps {
  userDetails: UserDetails;
  singleProspect: Prospect;
  setSingleProspect: (prospect: Prospect) => void;
  singleVariants: {subject: string; body: string; critique?: string;}[];
  setSingleVariants: (variants: {subject: string; body: string; critique?: string;}[]) => void;
  isProcessing: boolean;
  onGenerateSingle: () => void;
  genSuccess: string;
}

export const SingleEmailSection: React.FC<SingleEmailSectionProps> = ({
  userDetails,
  singleProspect,
  setSingleProspect,
  singleVariants,
  setSingleVariants,
  isProcessing,
  onGenerateSingle,
  genSuccess
}) => {
  const [selectedVariantIndex, setSelectedVariantIndex] = useState<number>(0);
  const [isSending, setIsSending] = useState(false);
  const [sendStatus, setSendStatus] = useState<string>('');

  // Sanitize LLM-generated signatures (same as App.tsx)
  const sanitizeLLMSignature = (body: string) => {
    if (!body) return body;
    const lines = body.split(/\r?\n/);
    const placeholderTokens = new Set([
      '[Your Name]',
      '[Your Company]',
      '[Your Contact Information]',
      '[Your Position]',
      "[Recipient's Name]",
      '[Company Name]',
    ]);
    // Remove trailing block that contains placeholder tokens (and preceding "Best" line)
    let i = lines.length - 1;
    let cutAt: number | null = null;
    let foundPlaceholder = false;
    while (i >= 0) {
      const l = lines[i].trim();
      if (l.length === 0) { i--; continue; }
      if ([...placeholderTokens].some(t => l.includes(t))) {
        foundPlaceholder = true;
        i--;
        continue;
      }
      if (foundPlaceholder && (/^best[\s,]*$/i.test(l) || /^best regards[\s,]*$/i.test(l))) {
        cutAt = i; // cut from here to end
        break;
      }
      if (foundPlaceholder) {
        // If placeholders found but no explicit Best line, cut at next non-empty
        cutAt = i + 1;
        break;
      }
      break;
    }
    if (cutAt !== null) {
      return lines.slice(0, cutAt).join('\n').trimEnd();
    }
    return body;
  };

  // Build signature with logo support
  const buildSignature = (u: UserDetails) => {
    const lines = [
      '\n\nBest regards,',
      u.name || '',
      [u.position, u.company].filter(Boolean).join(', '),
      [u.email, u.phone].filter(Boolean).join(' | '),
      u.companyUrl ? `${u.companyUrl}` : '',
    ].filter(Boolean);
    
    // Add logo if available (for HTML emails, this would be handled differently)
    if (u.logoUrl) {
      lines.push(`\n[Company Logo: ${u.logoUrl}]`);
    }
    
    return lines.join('\n');
  };

  // Build HTML signature with actual logo
  const buildHtmlSignature = (u: UserDetails) => {
    const name = u.name || '';
    const position = u.position || '';
    const company = u.company || '';
    const email = u.email || '';
    const phone = u.phone || '';
    const website = u.companyUrl || '';
    
    let logoHtml = '';
    if (u.logoUrl) {
      logoHtml = `<img src="${u.logoUrl}" alt="${company} Logo" style="max-height: 60px; margin-bottom: 10px;" />`;
    }
    
    return `
      <div style="margin-top: 20px; font-family: Arial, sans-serif; font-size: 14px; color: #333;">
        ${logoHtml}
        <div style="margin-bottom: 5px;">Best regards,</div>
        <div style="font-weight: bold; margin-bottom: 5px;">${name}</div>
        <div style="margin-bottom: 5px;">${position}${position && company ? ', ' : ''}${company}</div>
        <div style="margin-bottom: 5px;">${email}${email && phone ? ' | ' : ''}${phone}</div>
        ${website ? `<div><a href="${website}" style="color: #007BFF;">${website}</a></div>` : ''}
      </div>
    `;
  };

  // Parse critique into structured sections
  const parseCritique = (critique: string) => {
    const lines = critique.split('\n').map(line => line.trim()).filter(Boolean);
    
    const result = {
      scores: {} as { [key: string]: number },
      issues: [] as string[],
      suggestions: [] as string[],
      assessment: '',
      improvedVersion: ''
    };
    
    let currentSection = '';
    
    lines.forEach(line => {
      // Extract scores
      const scoreMatch = line.match(/[-•]?\s*(Spam Risk|Naturalness|Personalization|Value|Professional Tone):\s*(\d+)/i);
      if (scoreMatch) {
        const category = scoreMatch[1];
        const score = parseInt(scoreMatch[2]);
        if (score >= 1 && score <= 10) {
          result.scores[category] = score;
        }
        return;
      }
      
      // Identify sections
      if (line.toLowerCase().includes('issues found') || line.toLowerCase().includes('specific issues')) {
        currentSection = 'issues';
        return;
      }
      if (line.toLowerCase().includes('improvement suggestions') || line.toLowerCase().includes('concrete improvement')) {
        currentSection = 'suggestions';
        return;
      }
      if (line.toLowerCase().includes('overall assessment')) {
        currentSection = 'assessment';
        return;
      }
      if (line.toLowerCase().includes('improved version')) {
        currentSection = 'improved';
        return;
      }
      
      // Clean markdown and add to appropriate section
      const cleanLine = line
        .replace(/^#+\s*/, '') // Remove headers
        .replace(/\*\*([^*]+)\*\*/g, '$1') // Remove bold
        .replace(/\*([^*]+)\*/g, '$1') // Remove italic
        .replace(/^\d+\.\s*/, '') // Remove numbers
        .replace(/^[-•]\s*/, ''); // Remove bullets
      
      if (cleanLine.length < 10) return; // Skip very short lines
      
      switch (currentSection) {
        case 'issues':
          result.issues.push(cleanLine);
          break;
        case 'suggestions':
          result.suggestions.push(cleanLine);
          break;
        case 'assessment':
          result.assessment += cleanLine + ' ';
          break;
        case 'improved':
          result.improvedVersion += cleanLine + '\n';
          break;
      }
    });
    
    return result;
  };

  const calculateTotalScore = (scores: { [key: string]: number }) => {
    const scoreValues = Object.values(scores);
    if (scoreValues.length === 0) return null;
    
    let adjustedTotal = 0;
    let count = 0;
    
    Object.entries(scores).forEach(([category, score]) => {
      if (category.toLowerCase().includes('spam')) {
        adjustedTotal += (11 - score); // Invert spam risk score
      } else {
        adjustedTotal += score;
      }
      count++;
    });
    
    return count > 0 ? Math.round(adjustedTotal / count) : null;
  };

  const getScoreColor = (score: number) => {
    if (score >= 8) return 'text-green-600 bg-green-100 dark:bg-green-900/30';
    if (score >= 6) return 'text-yellow-600 bg-yellow-100 dark:bg-yellow-900/30';
    return 'text-red-600 bg-red-100 dark:bg-red-900/30';
  };

  const getScoreIcon = (score: number) => {
    if (score >= 8) return '✅';
    if (score >= 6) return '⚠️';
    return '❌';
  };

  const handleSendEmail = async () => {
    if (!singleVariants.length || selectedVariantIndex >= singleVariants.length) {
      setSendStatus('No variant selected to send');
      return;
    }

    const variant = singleVariants[selectedVariantIndex];
    if (!singleProspect.email) {
      setSendStatus('Please enter prospect email address');
      return;
    }

    setIsSending(true);
    setSendStatus('');

    try {
      const cleanBody = sanitizeLLMSignature(variant.body);
      const emailBody = cleanBody + buildSignature(userDetails);
      
      // Build HTML version with logo if available
      const htmlBody = userDetails.logoUrl ? 
        `<div style="font-family: Arial, sans-serif; font-size: 14px; line-height: 1.6;">
          ${cleanBody.replace(/\n/g, '<br>')}
          ${buildHtmlSignature(userDetails)}
        </div>` : undefined;
      
      const response = await fetch('/send_email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to_email: singleProspect.email,
          subject: variant.subject,
          body: emailBody,
          html_body: htmlBody,
          provider: 'auto'
        })
      });

      if (response.ok) {
        setSendStatus('✅ Email sent successfully!');
      } else {
        const error = await response.text();
        setSendStatus(`❌ Failed to send: ${error}`);
      }
    } catch (error) {
      setSendStatus(`❌ Error: ${error}`);
    } finally {
      setIsSending(false);
    }
  };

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

      {/* Top Section - Prospect Form */}
      <div className="w-full">
        <SingleProspectForm value={singleProspect} onChange={setSingleProspect} />
      </div>

      {/* Bottom Section - Email Variants */}
      <div className="w-full">
        <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm border border-gray-200 dark:border-gray-800 p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Email Variants</h3>
            <button
              onClick={onGenerateSingle}
              disabled={isProcessing}
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors font-medium"
            >
              {isProcessing ? 'Generating...' : 'Generate Variants'}
            </button>
          </div>
          
          {genSuccess && (
            <div className="mb-6 p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
              <p className="text-green-800 dark:text-green-200">{genSuccess}</p>
            </div>
          )}
          
          {sendStatus && (
            <div className={`mb-4 p-3 rounded-lg ${sendStatus.includes('✅') ? 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800' : 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800'}`}>
              <p className={sendStatus.includes('✅') ? 'text-green-800 dark:text-green-200' : 'text-red-800 dark:text-red-200'}>{sendStatus}</p>
            </div>
          )}

          {singleVariants.length > 0 ? (
            <div className="space-y-4">
              <VariantPicker
                variants={singleVariants.map(v => ({
                  ...v,
                  body: sanitizeLLMSignature(v.body)
                }))}
                selectedIndex={selectedVariantIndex}
                onSelect={setSelectedVariantIndex}
                onRefresh={onGenerateSingle}
                editable={true}
                signature={buildSignature(userDetails)}
                onUpdate={(index, updated) => {
                  const newVariants = [...singleVariants];
                  newVariants[index] = updated;
                  setSingleVariants(newVariants);
                }}
              />
              
              {/* Send Email Section */}
              <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-medium text-gray-900 dark:text-gray-100">Ready to Send?</h4>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      Send this email to {singleProspect.email || 'prospect'}
                    </p>
                  </div>
                  <button
                    onClick={handleSendEmail}
                    disabled={isSending || !singleProspect.email}
                    className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
                  >
                    {isSending ? 'Sending...' : 'Send Email'}
                  </button>
                </div>
              </div>

              {/* Enhanced Critique Display */}
              {singleVariants[selectedVariantIndex]?.critique && (() => {
                const critiqueData = parseCritique(singleVariants[selectedVariantIndex].critique || '');
                const totalScore = calculateTotalScore(critiqueData.scores);
                
                return (
                  <div className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-xl p-6 border border-blue-200 dark:border-blue-800 shadow-sm">
                    {/* Header with Overall Score */}
                    <div className="flex items-center justify-between mb-6">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-blue-100 dark:bg-blue-800 rounded-lg flex items-center justify-center">
                          📊
                        </div>
                        <div>
                          <h4 className="font-semibold text-gray-900 dark:text-gray-100">Email Quality Analysis</h4>
                          <p className="text-sm text-gray-600 dark:text-gray-400">Variant {selectedVariantIndex + 1} Assessment</p>
                        </div>
                      </div>
                      {totalScore !== null && (
                        <div className="text-right">
                          <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">Overall Score</div>
                          <div className={`px-4 py-2 rounded-full text-white text-lg font-bold ${totalScore >= 8 ? 'bg-green-500' : totalScore >= 6 ? 'bg-yellow-500' : 'bg-red-500'}`}>
                            {totalScore}/10
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Individual Scores Grid */}
                    {Object.keys(critiqueData.scores).length > 0 && (
                      <div className="mb-6">
                        <h5 className="font-medium text-gray-900 dark:text-gray-100 mb-3">📈 Individual Scores</h5>
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                          {Object.entries(critiqueData.scores).map(([category, score]) => (
                            <div key={category} className={`p-3 rounded-lg border ${getScoreColor(score)}`}>
                              <div className="flex items-center justify-between">
                                <span className="text-sm font-medium">{category}</span>
                                <span className="text-lg">{getScoreIcon(score)}</span>
                              </div>
                              <div className="text-lg font-bold mt-1">{score}/10</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Issues Found */}
                    {critiqueData.issues.length > 0 && (
                      <div className="mb-6">
                        <h5 className="font-medium text-gray-900 dark:text-gray-100 mb-3 flex items-center gap-2">
                          🔍 Issues Identified
                          <span className="text-xs px-2 py-1 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 rounded-full">
                            {critiqueData.issues.length}
                          </span>
                        </h5>
                        <div className="space-y-2">
                          {critiqueData.issues.slice(0, 3).map((issue, index) => (
                            <div key={index} className="flex items-start gap-3 p-3 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800">
                              <div className="w-2 h-2 bg-red-500 rounded-full mt-2 flex-shrink-0"></div>
                              <p className="text-sm text-red-800 dark:text-red-200">{issue}</p>
                            </div>
                          ))}
                          {critiqueData.issues.length > 3 && (
                            <p className="text-xs text-gray-600 dark:text-gray-400 pl-5">
                              +{critiqueData.issues.length - 3} more issues...
                            </p>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Improvement Suggestions */}
                    {critiqueData.suggestions.length > 0 && (
                      <div className="mb-6">
                        <h5 className="font-medium text-gray-900 dark:text-gray-100 mb-3 flex items-center gap-2">
                          💡 Improvement Suggestions
                          <span className="text-xs px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 rounded-full">
                            {critiqueData.suggestions.length}
                          </span>
                        </h5>
                        <div className="space-y-2">
                          {critiqueData.suggestions.slice(0, 3).map((suggestion, index) => (
                            <div key={index} className="flex items-start gap-3 p-3 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
                              <div className="w-2 h-2 bg-green-500 rounded-full mt-2 flex-shrink-0"></div>
                              <p className="text-sm text-green-800 dark:text-green-200">{suggestion}</p>
                            </div>
                          ))}
                          {critiqueData.suggestions.length > 3 && (
                            <p className="text-xs text-gray-600 dark:text-gray-400 pl-5">
                              +{critiqueData.suggestions.length - 3} more suggestions...
                            </p>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Overall Assessment */}
                    {critiqueData.assessment.trim() && (
                      <div className="mb-4">
                        <h5 className="font-medium text-gray-900 dark:text-gray-100 mb-3">📋 Expert Assessment</h5>
                        <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                          <p className="text-sm text-blue-800 dark:text-blue-200 leading-relaxed">
                            {critiqueData.assessment.trim().slice(0, 300)}
                            {critiqueData.assessment.length > 300 && '...'}
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Quick Action Buttons */}
                    <div className="flex gap-2 pt-4 border-t border-blue-200 dark:border-blue-700">
                      <button
                        onClick={onGenerateSingle}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
                      >
                        🔄 Regenerate
                      </button>
                      <button
                        onClick={() => setSelectedVariantIndex((prev) => prev === 0 ? singleVariants.length - 1 : prev - 1)}
                        disabled={singleVariants.length <= 1}
                        className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors text-sm font-medium disabled:opacity-50"
                      >
                        ← Compare
                      </button>
                      <button
                        onClick={() => setSelectedVariantIndex((prev) => prev === singleVariants.length - 1 ? 0 : prev + 1)}
                        disabled={singleVariants.length <= 1}
                        className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors text-sm font-medium disabled:opacity-50"
                      >
                        Compare →
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>
          ) : (
            <div className="text-center py-12 text-gray-500 dark:text-gray-400">
              <div className="w-16 h-16 mx-auto mb-4 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
              </div>
              <p className="text-lg font-medium mb-2">Ready to Generate</p>
              <p>Click "Generate Variants" to create personalized email options</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
