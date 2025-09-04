import React, { useState, useEffect } from 'react';
import { Mail, ChevronDown, ChevronUp, MessageSquare, Clock, User, AlertCircle, Loader2, CheckCircle, Search, Filter, RefreshCw } from 'lucide-react';
import { critiqueEmail } from '../api';
import { GmailConnect } from './GmailConnect';

interface EmailForReview {
  id: string;
  from: string;
  fromName: string;
  subject: string;
  body: string;
  receivedAt: string;
  isRead: boolean;
  critique?: string;
}

export const ReviewEmailsSection: React.FC = () => {
  const [emails, setEmails] = useState<EmailForReview[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedEmails, setExpandedEmails] = useState<Set<string>>(new Set());
  const [critiquing, setCritiquing] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [filterUnread, setFilterUnread] = useState(false);
  const [isGmailConnected, setIsGmailConnected] = useState(false);

  useEffect(() => {
    // Always load mock emails
    loadEmails();
  }, []);

  const loadEmails = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Always try to load from Gmail first
      const response = await fetch('/gmail/inbox');
      if (response.ok) {
        const gmailEmails = await response.json();
        const processedEmails: EmailForReview[] = gmailEmails.map((email: any) => ({
          id: email.id,
          from: email.from,
          fromName: email.fromName,
          subject: email.subject,
          body: email.body,
          receivedAt: email.receivedAt,
          isRead: email.isRead,
          critique: email.critique,
        }));
        
        setEmails(processedEmails);
        setIsGmailConnected(true);
      } else {
        // Gmail not connected, show connection prompt
        setEmails([]);
        setIsGmailConnected(false);
        setError(null); // Clear error to show connection option
      }
    } catch (err) {
      setEmails([]);
      setIsGmailConnected(false);
      setError(null); // Clear error to show connection option
    } finally {
      setLoading(false);
    }
  };

  const toggleExpanded = (emailId: string) => {
    const newExpanded = new Set(expandedEmails);
    if (newExpanded.has(emailId)) {
      newExpanded.delete(emailId);
    } else {
      newExpanded.add(emailId);
    }
    setExpandedEmails(newExpanded);
  };

  const handleGmailConnected = () => {
    setIsGmailConnected(true);
    loadEmails(); // Load Gmail emails
  };



  const handleCritique = async (emailId: string) => {
    try {
      setCritiquing(prev => new Set([...prev, emailId]));
      
      // Get the email content for critique
      const email = emails.find(e => e.id === emailId);
      if (!email) return;
      
      // For Gmail emails, we need to send the content directly since the backend doesn't have access to Gmail data
      let result;
      if (isGmailConnected) {
        // Create a custom critique request with email content
        result = await fetch(`/inbox/${emailId}/critique`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            subject: email.subject,
            body: email.body,
            from: email.from,
            fromName: email.fromName
          })
        });
        
        if (!result.ok) {
          throw new Error(`Critique failed: ${result.statusText}`);
        }
        
        const critiqueData = await result.json();
        result = critiqueData;
      } else {
        // For mock data, use the existing API
        result = await critiqueEmail(emailId);
      }
      
      // Update the email with the critique
      setEmails(prev => prev.map(e => 
        e.id === emailId 
          ? { ...e, critique: result.critique }
          : e
      ));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate critique');
    } finally {
      setCritiquing(prev => {
        const newSet = new Set(prev);
        newSet.delete(emailId);
        return newSet;
      });
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);

    if (diffHours < 1) return 'Just now';
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  // Filter emails based on search and filters
  const filteredEmails = emails.filter(email => {
    const matchesSearch = searchQuery === '' || 
      email.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
      email.fromName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      email.from.toLowerCase().includes(searchQuery.toLowerCase()) ||
      email.body.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesFilter = !filterUnread || !email.isRead;
    
    return matchesSearch && matchesFilter;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        <span className="ml-3 text-gray-600 dark:text-gray-400">Loading emails...</span>
      </div>
    );
  }

  // Only show error screen for actual errors, not when Gmail is not connected
  if (error && isGmailConnected) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">
            Failed to Load Emails
          </h3>
          <p className="text-gray-600 dark:text-gray-400 mb-4">{error}</p>
          <button
            onClick={loadEmails}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }



    return (
    <div className="space-y-6">
      {/* Gmail Connection Section */}
      {!isGmailConnected && (
        <GmailConnect onConnected={handleGmailConnected} />
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <Mail className="w-6 h-6 text-blue-600" />
          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
            {isGmailConnected ? 'Gmail Inbox' : 'Email Review'} ({filteredEmails.length})
          </h2>
        </div>
        <button
          onClick={loadEmails}
          disabled={loading}
          className="px-4 py-2 text-sm bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-lg hover:bg-blue-200 dark:hover:bg-blue-900/50 transition-colors disabled:opacity-50 flex items-center space-x-2"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Loading...</span>
            </>
          ) : (
            <>
              <RefreshCw className="w-4 h-4" />
              <span>Refresh</span>
            </>
          )}
        </button>
      </div>

      {/* Search and Filter Controls */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search emails..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
        
        <div className="flex items-center space-x-2">
          <Filter className="w-4 h-4 text-gray-400" />
          <label className="flex items-center space-x-2 text-sm text-gray-600 dark:text-gray-400">
            <input
              type="checkbox"
              checked={filterUnread}
              onChange={(e) => setFilterUnread(e.target.checked)}
              className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
            />
            <span>Unread only</span>
          </label>
        </div>
      </div>

      {/* Email List */}
      {filteredEmails.length === 0 ? (
        <div className="text-center py-12">
          <Mail className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
            {emails.length === 0 ? 'No Emails Found' : 'No Emails Match Your Search'}
          </h3>
          <p className="text-gray-600 dark:text-gray-400">
            {emails.length === 0 
              ? 'Your inbox is empty. New emails will appear here.'
              : 'Try adjusting your search terms or filters.'
            }
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredEmails.map((email) => {
            const isExpanded = expandedEmails.has(email.id);
            const isCritiquing = critiquing.has(email.id);
            
            return (
              <div
                key={email.id}
                className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl shadow-sm overflow-hidden"
              >
                {/* Email Header */}
                <div
                  className="p-4 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
                  onClick={() => toggleExpanded(email.id)}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-3 mb-2">
                        <div className="flex items-center space-x-2">
                          <User className="w-4 h-4 text-gray-400" />
                          <span className="font-medium text-gray-900 dark:text-gray-100">
                            {email.fromName}
                          </span>
                          <span className="text-sm text-gray-500 dark:text-gray-400">
                            {email.from}
                          </span>
                        </div>
                        {!email.isRead && (
                          <span className="w-2 h-2 bg-blue-600 rounded-full"></span>
                        )}
                      </div>
                      
                      <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-1 truncate">
                        {email.subject}
                      </h3>
                      
                      <div className="flex items-center space-x-4 text-sm text-gray-500 dark:text-gray-400">
                        <div className="flex items-center space-x-1">
                          <Clock className="w-4 h-4" />
                          <span>{formatDate(email.receivedAt)}</span>
                        </div>
                        {email.critique && (
                          <div className="flex items-center space-x-1 text-green-600">
                            <CheckCircle className="w-4 h-4" />
                            <span>Reviewed</span>
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-2 ml-4">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCritique(email.id);
                        }}
                        disabled={isCritiquing || !!email.critique}
                        className="px-3 py-1 text-sm bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-lg hover:bg-blue-200 dark:hover:bg-blue-900/50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-1"
                      >
                        {isCritiquing ? (
                          <>
                            <Loader2 className="w-3 h-3 animate-spin" />
                            <span>Reviewing...</span>
                          </>
                        ) : email.critique ? (
                          <>
                            <CheckCircle className="w-3 h-3" />
                            <span>Reviewed</span>
                          </>
                        ) : (
                          <>
                            <MessageSquare className="w-3 h-3" />
                            <span>Review</span>
                          </>
                        )}
                      </button>
                      
                      {isExpanded ? (
                        <ChevronUp className="w-5 h-5 text-gray-400" />
                      ) : (
                        <ChevronDown className="w-5 h-5 text-gray-400" />
                      )}
                    </div>
                  </div>
                </div>

                {/* Expanded Email Content */}
                {isExpanded && (
                  <div className="border-t border-gray-200 dark:border-gray-800">
                    {/* Email Body */}
                    <div className="p-4 bg-gray-50 dark:bg-gray-800/50">
                      <div className="prose dark:prose-invert max-w-none">
                        <pre className="whitespace-pre-wrap font-sans text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
                          {email.body}
                        </pre>
                      </div>
                    </div>

                    {/* Critique Section */}
                    {email.critique && (
                      <div className="p-4 border-t border-gray-200 dark:border-gray-800">
                        <div className="flex items-start space-x-3">
                          <div className="flex-shrink-0 p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                            <MessageSquare className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                          </div>
                          <div className="flex-1">
                            <h4 className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-2">
                              AI Review & Critique
                            </h4>
                            <div className="prose dark:prose-invert max-w-none">
                              <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
                                {email.critique}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
