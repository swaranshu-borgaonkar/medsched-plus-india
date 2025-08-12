import React, { useState } from 'react';
import { useRealTimeData } from '../../../hooks/useRealTimeData';
import { supabase } from '../../../lib/supabase';
import { useAuth } from '../../../hooks/useAuth';
import { useTheme } from '../../../contexts/ThemeContext';
import type { ComplianceLog } from '../../../types/database';
import Spinner from '../../common/Spinner';

/**
 * ComplianceLogs component
 * Admins can view and record compliance actions for regulations.
 */
const ComplianceLogs: React.FC = () => {
  const { profile } = useAuth();
  const { actualTheme } = useTheme();
  const { data: logs, loading, refetch } = useRealTimeData<ComplianceLog>('compliance_logs');
  const [newLog, setNewLog] = useState({
    user_id: profile?.user_id || '',
    action: '',
    description: '',
    compliance_type: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleCreateLog = async () => {
    try {
      if (!newLog.action || !newLog.compliance_type) {
        throw new Error('Action and compliance type are required');
      }
      const insertData = { ...newLog };
      const { error } = await supabase.from('compliance_logs').insert([insertData]);
      if (error) throw error;
      setSuccess('Log recorded');
      setError(null);
      setNewLog({ user_id: profile?.user_id || '', action: '', description: '', compliance_type: '' });
      refetch();
    } catch (err: any) {
      setError(err.message);
      setSuccess(null);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <Spinner />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className={`text-2xl font-bold mb-6 ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>Compliance Logs</h1>
      {success && <div className={`mb-4 p-3 ${actualTheme === 'dark' ? 'bg-green-800 text-green-200' : 'bg-green-100 text-green-700'} rounded-md`}>{success}</div>}
      {error && <div className={`mb-4 p-3 ${actualTheme === 'dark' ? 'bg-red-800 text-red-200' : 'bg-red-100 text-red-700'} rounded-md`}>{error}</div>}
      {profile?.role === 'admin' && (
        <div className={`${actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'} p-4 rounded-lg shadow-md mb-8`}>
          <h2 className={`text-lg font-semibold mb-4 ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>Record Compliance Action</h2>
          <div className="space-y-4">
            <input
              className="input-field"
              placeholder="Action"
              value={newLog.action}
              onChange={(e) => setNewLog({ ...newLog, action: e.target.value })}
            />
            <input
              className="input-field"
              placeholder="Compliance Type (e.g. DPDP, IT Act)"
              value={newLog.compliance_type}
              onChange={(e) => setNewLog({ ...newLog, compliance_type: e.target.value })}
            />
            <textarea
              className="input-field"
              placeholder="Description"
              value={newLog.description}
              onChange={(e) => setNewLog({ ...newLog, description: e.target.value })}
            />
            <button onClick={handleCreateLog} className="btn-primary">
              Record Log
            </button>
          </div>
        </div>
      )}
      {/* Logs List */}
      <div className={`${actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'} p-4 rounded-lg shadow-md`}>
        <h2 className={`text-lg font-semibold mb-4 ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>Existing Logs</h2>
        <div className="overflow-x-auto">
          <table className={`min-w-full divide-y ${actualTheme === 'dark' ? 'divide-gray-600' : 'divide-gray-200'}`}>
            <thead className={`${actualTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'}`}>
              <tr>
                <th className={`px-3 py-2 text-left text-xs font-medium ${actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'} uppercase`}>ID</th>
                <th className={`px-3 py-2 text-left text-xs font-medium ${actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'} uppercase`}>User</th>
                <th className={`px-3 py-2 text-left text-xs font-medium ${actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'} uppercase`}>Action</th>
                <th className={`px-3 py-2 text-left text-xs font-medium ${actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'} uppercase`}>Type</th>
                <th className={`px-3 py-2 text-left text-xs font-medium ${actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'} uppercase`}>Timestamp</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${actualTheme === 'dark' ? 'divide-gray-600' : 'divide-gray-200'}`}>
              {logs?.map((log) => (
                <tr key={log.id}>
                  <td className={`px-3 py-2 text-sm ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>{log.id}</td>
                  <td className={`px-3 py-2 text-sm ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>{log.user_id}</td>
                  <td className={`px-3 py-2 text-sm ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>{log.action}</td>
                  <td className={`px-3 py-2 text-sm ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>{log.compliance_type}</td>
                  <td className={`px-3 py-2 text-sm ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>{log.timestamp}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default ComplianceLogs;