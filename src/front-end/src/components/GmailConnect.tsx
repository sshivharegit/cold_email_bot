import React, { useState } from 'react';
import { Mail, ExternalLink, CheckCircle, AlertCircle } from 'lucide-react';

interface GmailConnectProps {
  onConnected: () => void;
}

export const GmailConnect: React.FC<GmailConnectProps> = ({ onConnected }) => {
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  const handleConnect = async () => {
    try {
      setIsConnecting(true);
      setError(null);

      // Get auth URL from backend
      const response = await fetch('/gmail/auth');
      if (!response.ok) {
        throw new Error('Failed to get auth URL');
      }

      const { auth_url } = await response.json();

      // Open Google OAuth in new window
      const authWindow = window.open(
        auth_url,
        'Gmail Auth',
        'width=500,height=600,scrollbars=yes,resizable=yes'
      );

      // Poll for callback completion
      const checkConnection = setInterval(async () => {
        try {
          const checkResponse = await fetch('/gmail/status');
          if (checkResponse.ok) {
            const status = await checkResponse.json();
            if (status.connected) {
              clearInterval(checkConnection);
              setIsConnected(true);
              setIsConnecting(false);
              onConnected();
              
              // Close auth window
              if (authWindow && !authWindow.closed) {
                authWindow.close();
              }
            }
          }
        } catch (e) {
          // Still connecting, continue polling
        }
      }, 2000);

      // Timeout after 5 minutes
      setTimeout(() => {
        clearInterval(checkConnection);
        if (authWindow && !authWindow.closed) {
          authWindow.close();
        }
        setIsConnecting(false);
        setError('Connection timed out. Please try again.');
      }, 300000);

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to connect to Gmail');
      setIsConnecting(false);
    }
  };

  if (isConnected) {
    return (
      <div className="flex items-center space-x-2 text-green-600 dark:text-green-400">
        <CheckCircle className="w-5 h-5" />
        <span className="font-medium">Gmail Connected</span>
      </div>
    );
  }

  return (
    <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
      <div className="text-center">
        <div className="flex items-center justify-center space-x-2 mb-3">
          <Mail className="w-6 h-6 text-blue-600" />
          <h3 className="text-lg font-semibold text-blue-900 dark:text-blue-100">
            Connect Gmail for Real Emails
          </h3>
        </div>
        
        <p className="text-blue-700 dark:text-blue-300 mb-4">
          Connect your Gmail account to review real emails from your inbox instead of mock data.
        </p>

        {error && (
          <div className="flex items-center space-x-2 text-red-600 dark:text-red-400 mb-4">
            <AlertCircle className="w-5 h-5" />
            <span>{error}</span>
          </div>
        )}

        <button
          onClick={handleConnect}
          disabled={isConnecting}
          className="inline-flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white px-4 py-2 rounded-lg font-medium transition-colors"
        >
          {isConnecting ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              <span>Connecting...</span>
            </>
          ) : (
            <>
              <ExternalLink className="w-4 h-4" />
              <span>Connect Gmail</span>
            </>
          )}
        </button>

        <div className="mt-3 text-xs text-blue-600 dark:text-blue-400">
          <p>• Only reads emails (no sending/modifying)</p>
          <p>• Secure OAuth2 authentication</p>
          <p>• You can disconnect anytime</p>
        </div>
      </div>
    </div>
  );
};
