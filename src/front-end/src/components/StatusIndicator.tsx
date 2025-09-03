import React from 'react';
import { Loader2, CheckCircle, AlertCircle, Clock, Send } from 'lucide-react';

interface StatusIndicatorProps {
  status: 'generating' | 'generated' | 'sending' | 'sent' | 'failed';
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  className?: string;
}

export const StatusIndicator: React.FC<StatusIndicatorProps> = ({ 
  status, 
  size = 'md', 
  showText = true,
  className = '' 
}) => {
  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-6 h-6'
  };

  const textSizeClasses = {
    sm: 'text-xs',
    md: 'text-sm',
    lg: 'text-base'
  };

  const getStatusConfig = () => {
    switch (status) {
      case 'generating':
        return {
          icon: <Loader2 className={`${sizeClasses[size]} animate-spin`} />,
          text: 'Generating...',
          color: 'text-blue-600',
          bgColor: 'bg-blue-50 dark:bg-blue-900/20',
          borderColor: 'border-blue-200 dark:border-blue-800'
        };
      case 'generated':
        return {
          icon: <CheckCircle className={sizeClasses[size]} />,
          text: 'Generated',
          color: 'text-green-600',
          bgColor: 'bg-green-50 dark:bg-green-900/20',
          borderColor: 'border-green-200 dark:border-green-800'
        };
      case 'sending':
        return {
          icon: <Send className={`${sizeClasses[size]} animate-pulse`} />,
          text: 'Sending...',
          color: 'text-orange-600',
          bgColor: 'bg-orange-50 dark:bg-orange-900/20',
          borderColor: 'border-orange-200 dark:border-orange-800'
        };
      case 'sent':
        return {
          icon: <CheckCircle className={sizeClasses[size]} />,
          text: 'Sent',
          color: 'text-green-600',
          bgColor: 'bg-green-50 dark:bg-green-900/20',
          borderColor: 'border-green-200 dark:border-green-800'
        };
      case 'failed':
        return {
          icon: <AlertCircle className={sizeClasses[size]} />,
          text: 'Failed',
          color: 'text-red-600',
          bgColor: 'bg-red-50 dark:bg-red-900/20',
          borderColor: 'border-red-200 dark:border-red-800'
        };
      default:
        return {
          icon: <Clock className={sizeClasses[size]} />,
          text: 'Pending',
          color: 'text-gray-600',
          bgColor: 'bg-gray-50 dark:bg-gray-900/20',
          borderColor: 'border-gray-200 dark:border-gray-800'
        };
    }
  };

  const config = getStatusConfig();

  if (!showText) {
    return (
      <div className={`${config.color} ${className}`}>
        {config.icon}
      </div>
    );
  }

  return (
    <div className={`inline-flex items-center space-x-2 px-3 py-1 rounded-full border ${config.bgColor} ${config.borderColor} ${config.color} ${textSizeClasses[size]} font-medium ${className}`}>
      {config.icon}
      <span>{config.text}</span>
    </div>
  );
};
