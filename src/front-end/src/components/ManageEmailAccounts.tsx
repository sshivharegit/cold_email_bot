import React, { useState, useEffect } from 'react';
import { Mail, Shield, CheckCircle, AlertCircle, Settings, Plus, LogOut, ArrowRight } from 'lucide-react';
import { getEmailAccounts, EmailAccount } from '../api';

interface ManageEmailAccountsProps {
  user: { email: string; full_name: string };
  onLogout: () => void;
  onContinueToApp: () => void;
}

export const ManageEmailAccounts: React.FC<ManageEmailAccountsProps> = ({ 
  user, 
  onLogout, 
  onContinueToApp 
}) => {
  const [accounts, setAccounts] = useState<EmailAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadEmailAccounts();
  }, []);

  const loadEmailAccounts = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await getEmailAccounts();
      setAccounts(response.accounts);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load email accounts');
    } finally {
      setLoading(false);
    }
  };

  const getProviderIcon = (provider: string) => {
    switch (provider) {
      case 'smtp':
        return <Mail className="w-5 h-5" />;
      case 'sendgrid':
        return <Shield className="w-5 h-5" />;
      case 'mailgun':
        return <Shield className="w-5 h-5" />;
      default:
        return <Mail className="w-5 h-5" />;
    }
  };

  const getProviderColor = (provider: string) => {
    switch (provider) {
      case 'smtp':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400';
      case 'sendgrid':
        return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400';
      case 'mailgun':
        return 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <header className="bg-white dark:bg-gray-900 shadow-sm border-b border-gray-200 dark:border-gray-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-3">
              <div className="flex items-center justify-center w-10 h-10 bg-blue-600 rounded-lg">
                <Mail className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100">IceBreaker AI</h1>
                <p className="text-sm text-gray-500 dark:text-gray-400">Email Account Management</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <div className="text-right">
                <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{user.full_name}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">{user.email}</p>
              </div>
              <button
                onClick={onLogout}
                className="flex items-center space-x-2 px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="space-y-6">
          {/* Welcome Section */}
          <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm border border-gray-200 dark:border-gray-800 p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  Welcome, {user.full_name}!
                </h2>
                <p className="text-gray-600 dark:text-gray-400 mt-2">
                  Manage your email accounts and start creating powerful cold email campaigns.
                </p>
              </div>
              <button
                onClick={onContinueToApp}
                className="flex items-center space-x-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors"
              >
                <span>Continue to App</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Email Accounts Section */}
          <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm border border-gray-200 dark:border-gray-800 p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                  Email Accounts
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Configure your email providers for sending campaigns
                </p>
              </div>
              <button className="flex items-center space-x-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-sm font-medium rounded-lg transition-colors">
                <Plus className="w-4 h-4" />
                <span>Add Account</span>
              </button>
            </div>

            {/* Loading State */}
            {loading && (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                <span className="ml-3 text-gray-600 dark:text-gray-400">Loading accounts...</span>
              </div>
            )}

            {/* Error State */}
            {error && (
              <div className="flex items-center space-x-3 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                <AlertCircle className="w-5 h-5 text-red-600" />
                <p className="text-sm text-red-800 dark:text-red-400">{error}</p>
              </div>
            )}

            {/* Accounts List */}
            {!loading && !error && (
              <div className="space-y-4">
                {accounts.length === 0 ? (
                  <div className="text-center py-8">
                    <Mail className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <h4 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
                      No Email Accounts Configured
                    </h4>
                    <p className="text-gray-600 dark:text-gray-400 mb-4">
                      Add an email account to start sending campaigns. You can configure SMTP, SendGrid, or Mailgun.
                    </p>
                    <button
                      onClick={onContinueToApp}
                      className="text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 font-medium"
                    >
                      Go to Settings to configure email providers →
                    </button>
                  </div>
                ) : (
                  accounts.map((account) => (
                    <div
                      key={account.id}
                      className="flex items-center justify-between p-4 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
                    >
                      <div className="flex items-center space-x-4">
                        <div className={`p-2 rounded-lg ${getProviderColor(account.provider)}`}>
                          {getProviderIcon(account.provider)}
                        </div>
                        <div>
                          <h4 className="font-medium text-gray-900 dark:text-gray-100">
                            {account.name}
                          </h4>
                          <p className="text-sm text-gray-600 dark:text-gray-400">
                            {account.email}
                          </p>
                          <p className="text-xs text-gray-500 dark:text-gray-500 capitalize">
                            {account.provider} • Created {new Date(account.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-3">
                        {account.is_active ? (
                          <div className="flex items-center space-x-1 text-green-600">
                            <CheckCircle className="w-4 h-4" />
                            <span className="text-sm font-medium">Active</span>
                          </div>
                        ) : (
                          <div className="flex items-center space-x-1 text-gray-400">
                            <AlertCircle className="w-4 h-4" />
                            <span className="text-sm">Inactive</span>
                          </div>
                        )}
                        
                        <button className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
                          <Settings className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Quick Actions */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm border border-gray-200 dark:border-gray-800 p-6">
              <h4 className="font-semibold text-gray-900 dark:text-gray-100 mb-2">
                Email Generation
              </h4>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                Create personalized cold emails using AI
              </p>
              <button
                onClick={onContinueToApp}
                className="text-blue-600 hover:text-blue-700 dark:text-blue-400 text-sm font-medium"
              >
                Start generating →
              </button>
            </div>

            <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm border border-gray-200 dark:border-gray-800 p-6">
              <h4 className="font-semibold text-gray-900 dark:text-gray-100 mb-2">
                Batch Campaigns
              </h4>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                Upload CSV and generate emails at scale
              </p>
              <button
                onClick={onContinueToApp}
                className="text-blue-600 hover:text-blue-700 dark:text-blue-400 text-sm font-medium"
              >
                Upload prospects →
              </button>
            </div>

            <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm border border-gray-200 dark:border-gray-800 p-6">
              <h4 className="font-semibold text-gray-900 dark:text-gray-100 mb-2">
                Settings
              </h4>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                Configure AI models and email providers
              </p>
              <button
                onClick={onContinueToApp}
                className="text-blue-600 hover:text-blue-700 dark:text-blue-400 text-sm font-medium"
              >
                Manage settings →
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
