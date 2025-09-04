import React from 'react';
import { User, Building, Briefcase, Mail, Phone, MessageSquare, Target, Link as LinkIcon, Image } from 'lucide-react';
import { UserDetails } from '../types';

interface UserDetailsFormProps {
  userDetails: UserDetails;
  onChange: (details: UserDetails) => void;
}

export const UserDetailsForm: React.FC<UserDetailsFormProps> = ({ userDetails, onChange }) => {
  const handleChange = (field: keyof UserDetails, value: string) => {
    onChange({ ...userDetails, [field]: value });
  };

  const toneOptions = [
    'Professional',
    'Friendly',
    'Casual',
    'Formal',
    'Enthusiastic',
    'Direct'
  ];

  return (
    <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm border border-gray-200 dark:border-gray-800 p-6">
      <div className="flex items-center space-x-3 mb-6">
        <div className="flex items-center justify-center w-10 h-10 bg-blue-100 dark:bg-blue-900/40 rounded-lg">
          <User className="w-5 h-5 text-blue-600" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Your Details</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">Fill in your information for personalized emails</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Row 1: Name | Email */}
        <div>
          <label className="flex items-center space-x-2 text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            <User className="w-4 h-4" />
            <span>Your Name</span>
          </label>
          <input
            type="text"
            value={userDetails.name}
            onChange={(e) => handleChange('name', e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100"
            placeholder="John Doe"
          />
        </div>
        <div>
          <label className="flex items-center space-x-2 text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            <Mail className="w-4 h-4" />
            <span>Your Email</span>
          </label>
          <input
            type="email"
            value={userDetails.email}
            onChange={(e) => handleChange('email', e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100"
            placeholder="john@acme.com"
          />
        </div>

        {/* Row 2: Company | Phone */}
        <div>
          <label className="flex items-center space-x-2 text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            <Building className="w-4 h-4" />
            <span>Your Company</span>
          </label>
          <input
            type="text"
            value={userDetails.company}
            onChange={(e) => handleChange('company', e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100"
            placeholder="Acme Corp"
          />
        </div>
        <div>
          <label className="flex items-center space-x-2 text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            <Phone className="w-4 h-4" />
            <span>Your Phone</span>
          </label>
          <input
            type="tel"
            value={userDetails.phone}
            onChange={(e) => handleChange('phone', e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100"
            placeholder="+1 (555) 123-4567"
          />
        </div>

        {/* Row 3: Company Website | Logo URL/Upload */}
        <div>
          <label className="flex items-center space-x-2 text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            <LinkIcon className="w-4 h-4" />
            <span>Company Website (optional)</span>
          </label>
          <input
            type="url"
            value={userDetails.companyUrl || ''}
            onChange={(e) => handleChange('companyUrl', e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100"
            placeholder="https://acme.com"
          />
        </div>
        <div>
          <label className="flex items-center space-x-2 text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            <Image className="w-4 h-4" />
            <span>Logo URL (optional)</span>
          </label>
          <input
            type="url"
            value={userDetails.logoUrl || ''}
            onChange={(e) => handleChange('logoUrl', e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100"
            placeholder="https://acme.com/logo.png"
          />
          <div className="mt-3 flex items-center space-x-3">
            <input
              type="file"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => {
                  const dataUrl = reader.result as string;
                  handleChange('logoUrl', dataUrl);
                };
                reader.readAsDataURL(file);
              }}
              className="text-sm text-gray-900 dark:text-gray-100 bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 rounded px-3 py-2
                         file:mr-3 file:rounded file:border-0 file:bg-blue-600 dark:file:bg-blue-900 file:text-white file:px-3 file:py-1.5"
            />
            {userDetails.logoUrl && (
              <img src={userDetails.logoUrl} alt="Logo preview" className="h-10 rounded border border-gray-300 dark:border-gray-700" />
            )}
          </div>
        </div>

        {/* Row 4: Position | Tone */}
        <div>
          <label className="flex items-center space-x-2 text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            <Briefcase className="w-4 h-4" />
            <span>Your Position</span>
          </label>
          <input
            type="text"
            value={userDetails.position}
            onChange={(e) => handleChange('position', e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100"
            placeholder="Sales Manager"
          />
        </div>
        <div>
          <label className="flex items-center space-x-2 text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            <MessageSquare className="w-4 h-4" />
            <span>Tone</span>
          </label>
          <select
            value={userDetails.tone}
            onChange={(e) => handleChange('tone', e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100"
          >
            <option value="">Select tone</option>
            {toneOptions.map((tone) => (
              <option key={tone} value={tone}>
                {tone}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-6">
        <label className="flex items-center space-x-2 text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          <Target className="w-4 h-4" />
          <span>Call To Action</span>
        </label>
        <textarea
          value={userDetails.callToAction}
          onChange={(e) => handleChange('callToAction', e.target.value)}
          rows={3}
          className="w-full px-4 py-3 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors resize-none bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100"
          placeholder="Schedule a 15-minute call to discuss how we can help your business grow..."
        />
      </div>
    </div>
  );
};