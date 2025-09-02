import React, { useCallback, useState } from 'react';
import { Upload, FileText, X, CheckCircle, AlertCircle } from 'lucide-react';
import { Prospect } from '../types';

interface CSVUploadProps {
  onProspectsLoaded: (prospects: Prospect[]) => void;
  prospects: Prospect[];
}

export const CSVUpload: React.FC<CSVUploadProps> = ({ onProspectsLoaded, prospects }) => {
  const [isDragOver, setIsDragOver] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const parseCSV = (csvText: string): Prospect[] => {
    const lines = csvText.trim().split('\n');
    if (lines.length < 2) {
      throw new Error('CSV must have at least a header row and one data row');
    }

    const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
    const prospects: Prospect[] = [];

    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map(v => v.trim().replace(/"/g, ''));
      if (values.length !== headers.length) continue;

      const prospect: any = { id: `prospect-${i}` };
      headers.forEach((header, index) => {
        prospect[header.toLowerCase()] = values[index];
      });

      // Ensure required fields
      if (prospect.name && prospect.email) {
        prospects.push(prospect as Prospect);
      }
    }

    return prospects;
  };

  const handleFile = useCallback(async (file: File) => {
    if (!file.name.endsWith('.csv')) {
      setError('Please upload a CSV file');
      return;
    }

    setIsProcessing(true);
    setError(null);

    try {
      const text = await file.text();
      const parsedProspects = parseCSV(text);
      
      if (parsedProspects.length === 0) {
        throw new Error('No valid prospects found. Ensure your CSV has name and email columns.');
      }

      onProspectsLoaded(parsedProspects);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to parse CSV file');
    } finally {
      setIsProcessing(false);
    }
  }, [onProspectsLoaded]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      handleFile(files[0]);
    }
  }, [handleFile]);

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFile(files[0]);
    }
  };

  const clearProspects = () => {
    onProspectsLoaded([]);
    setError(null);
  };

  return (
    <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm border border-gray-200 dark:border-gray-800 p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <div className="flex items-center justify-center w-10 h-10 bg-green-100 dark:bg-green-900/40 rounded-lg">
            <Upload className="w-5 h-5 text-green-600" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Upload Prospects</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">Upload a CSV file with your prospect data</p>
          </div>
        </div>
        {prospects.length > 0 && (
          <button
            onClick={clearProspects}
            className="flex items-center space-x-2 px-3 py-2 text-sm text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
          >
            <X className="w-4 h-4" />
            <span>Clear</span>
          </button>
        )}
      </div>

      {prospects.length === 0 ? (
        <div
          onDrop={handleDrop}
          onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
          onDragLeave={() => setIsDragOver(false)}
          className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors ${
            isDragOver 
              ? 'border-blue-400 bg-blue-50 dark:bg-blue-900/20' 
              : 'border-gray-300 dark:border-gray-700 hover:border-gray-400 dark:hover:border-gray-600'
          }`}
        >
          <div className="flex flex-col items-center space-y-4">
            <div className={`w-16 h-16 rounded-full flex items-center justify-center ${
              isDragOver ? 'bg-blue-100' : 'bg-gray-100'
            }`}>
              {isProcessing ? (
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              ) : (
                <FileText className={`w-8 h-8 ${isDragOver ? 'text-blue-600' : 'text-gray-400'}`} />
              )}
            </div>
            
            <div>
              <p className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-1">
                {isProcessing ? 'Processing...' : 'Drop your CSV file here'}
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                or click to browse your files
              </p>
              
              <input
                type="file"
                accept=".csv"
                onChange={handleFileInput}
                className="hidden"
                id="csv-upload"
                disabled={isProcessing}
              />
              <label
                htmlFor="csv-upload"
                className="inline-flex items-center px-4 py-2 bg-blue-600 dark:bg-blue-900 text-white text-sm font-medium rounded-lg hover:bg-blue-700 dark:hover:bg-blue-800 transition-colors cursor-pointer disabled:opacity-50"
              >
                <Upload className="w-4 h-4 mr-2" />
                Choose File
              </label>
            </div>

            <div className="text-xs text-gray-400 dark:text-gray-500 space-y-1">
              <p>Required columns: name, email</p>
              <p>Optional: company, position</p>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center space-x-3 p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
            <CheckCircle className="w-5 h-5 text-green-600" />
            <div>
              <p className="text-sm font-medium text-green-800 dark:text-green-500">
                {prospects.length} prospects loaded successfully
              </p>
              <p className="text-xs text-green-600 dark:text-green-400">
                Ready for email generation
              </p>
            </div>
          </div>

          <div className="max-h-64 overflow-y-auto border border-gray-200 dark:border-gray-800 rounded-lg">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 dark:bg-gray-900 sticky top-0">
                <tr>
                  <th className="px-4 py-3 text-left font-medium text-gray-900 dark:text-gray-100">Name</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-900 dark:text-gray-100">Email</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-900 dark:text-gray-100">Company</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                {prospects.slice(0, 10).map((prospect) => (
                  <tr key={prospect.id} className="hover:bg-gray-50 dark:hover:bg-gray-900/10">
                    <td className="px-4 py-3 text-gray-900 dark:text-gray-100">{prospect.name}</td>
                    <td className="px-4 py-3 text-gray-600 dark:text-gray-400">{prospect.email}</td>
                    <td className="px-4 py-3 text-gray-600 dark:text-gray-400">{prospect.company || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {prospects.length > 10 && (
              <div className="px-4 py-3 bg-gray-50 dark:bg-gray-900 text-center text-sm text-gray-500 dark:text-gray-400">
                ... and {prospects.length - 10} more prospects
              </div>
            )}
          </div>
        </div>
      )}

      {error && (
        <div className="mt-4 flex items-center space-x-3 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
          <AlertCircle className="w-5 h-5 text-red-600" />
          <p className="text-sm text-red-800 dark:text-red-500">{error}</p>
        </div>
      )}
    </div>
  );
};