import { useState } from 'react';
import { useAuth } from '../../../hooks/useAuth';
import { useTheme } from '../../../contexts/ThemeContext';

const AI = () => {
  const { profile } = useAuth();
  const { actualTheme } = useTheme();
  const [query, setQuery] = useState('');
  const [response, setResponse] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    // Simulate AI response
    setTimeout(() => {
      setResponse(
        `Based on your query about "${query}", here's a detailed analysis considering the patient's medical history, current symptoms, and potential drug interactions. Always verify with clinical judgment.`
      );
      setIsLoading(false);
    }, 1500);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className={`text-3xl font-bold mb-2 ${actualTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
          AI Assistant -{' '}
          {profile?.role?.charAt(0).toUpperCase() + profile?.role?.slice(1)}
        </h1>
        <p className={actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>
          AI-powered diagnosis and drug interaction analysis
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <div className={`p-6 rounded-lg shadow-md mb-6 ${
            actualTheme === 'dark' 
              ? 'bg-gradient-to-br from-blue-900/30 to-cyan-900/30 border border-blue-700' 
              : 'bg-gradient-to-br from-blue-50 to-cyan-50 border border-blue-200'
          }`}>
            <h3 className={`text-lg font-semibold mb-4 ${
              actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
            }`}>
              💡 Ask the AI Assistant
            </h3>
            <form onSubmit={handleSubmit}>
              <div className="mb-4">
                <label
                  htmlFor="query"
                  className={`block text-sm font-medium mb-2 ${
                    actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                  }`}
                >
                  Your medical query
                </label>
                <textarea
                  id="query"
                  rows={4}
                  className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    actualTheme === 'dark'
                      ? 'border-gray-600 bg-gray-700 text-white placeholder-gray-400'
                      : 'border-gray-300 bg-white text-gray-900 placeholder-gray-500'
                  }`}
                  placeholder="E.g., Differential diagnosis for abdominal pain in a 45-year-old male with diabetes..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  required
                />
              </div>
              <button
                type="submit"
                className="bg-gradient-to-r from-blue-600 to-purple-600 text-white py-3 px-6 rounded-xl hover:shadow-lg transform hover:scale-[1.02] transition-all duration-200 font-medium disabled:opacity-50"
                disabled={isLoading}
              >
                {isLoading ? 'Analyzing...' : 'Get AI Analysis'}
              </button>
            </form>
          </div>

          {response && (
            <div className={`p-6 rounded-lg shadow-md ${
              actualTheme === 'dark' 
                ? 'bg-gradient-to-br from-green-900/20 to-emerald-900/20 border border-green-700' 
                : 'bg-gradient-to-br from-green-50 to-emerald-50 border border-green-200'
            }`}>
              <h3 className={`text-lg font-semibold mb-4 ${
                actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>
                🧠 AI Response
              </h3>
              <div className="prose max-w-none">
                <p className={actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'}>{response}</p>
                <div className={`mt-4 p-3 border-l-4 ${
                  actualTheme === 'dark' 
                    ? 'bg-yellow-900/30 border-yellow-600 text-yellow-200' 
                    : 'bg-yellow-50 border-yellow-400 text-yellow-700'
                }`}>
                  <p className="text-sm">
                    <strong>Note:</strong> This AI-generated content should be
                    reviewed by a qualified healthcare professional before
                    clinical application.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className={`p-6 rounded-lg shadow-md ${
          actualTheme === 'dark' 
            ? 'bg-gradient-to-br from-purple-900/20 to-indigo-900/20 border border-purple-700' 
            : 'bg-gradient-to-br from-purple-50 to-indigo-50 border border-purple-200'
        }`}>
          <h3 className={`text-lg font-semibold mb-4 ${
            actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
          }`}>
            🛠️ AI Tools
          </h3>
          <div className="space-y-4">
            <div className={`p-4 border rounded-lg cursor-pointer transition-all ${
              actualTheme === 'dark' 
                ? 'border-gray-600 hover:bg-gray-700/50' 
                : 'border-gray-200 hover:bg-gray-50'
            }`}>
              <h4 className={`font-medium ${
                actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>
                Drug Interaction Checker
              </h4>
              <p className={`text-sm ${
                actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'
              }`}>
                Check for potential drug interactions
              </p>
            </div>
            <div className={`p-4 border rounded-lg cursor-pointer transition-all ${
              actualTheme === 'dark' 
                ? 'border-gray-600 hover:bg-gray-700/50' 
                : 'border-gray-200 hover:bg-gray-50'
            }`}>
              <h4 className={`font-medium ${
                actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>
                Differential Diagnosis
              </h4>
              <p className={`text-sm ${
                actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'
              }`}>
                Generate possible diagnoses
              </p>
            </div>
            <div className={`p-4 border rounded-lg cursor-pointer transition-all ${
              actualTheme === 'dark' 
                ? 'border-gray-600 hover:bg-gray-700/50' 
                : 'border-gray-200 hover:bg-gray-50'
            }`}>
              <h4 className={`font-medium ${
                actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>Treatment Planner</h4>
              <p className={`text-sm ${
                actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'
              }`}>
                Suggest evidence-based treatments
              </p>
            </div>
            <div className={`p-4 border rounded-lg cursor-pointer transition-all ${
              actualTheme === 'dark' 
                ? 'border-gray-600 hover:bg-gray-700/50' 
                : 'border-gray-200 hover:bg-gray-50'
            }`}>
              <h4 className={`font-medium ${
                actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>Clinical Guidelines</h4>
              <p className={`text-sm ${
                actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'
              }`}>
                Access latest medical guidelines
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AI;
