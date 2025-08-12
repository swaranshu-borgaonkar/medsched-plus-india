import React, { useState } from 'react';
import { aiService } from '../../services/aiService';
import type { DrugInteractionAnalysis } from '../../services/aiService';

interface DrugInteractionCheckerProps {
  patientId: string;
  className?: string;
}

interface Medication {
  name: string;
  dosage: string;
  frequency: string;
  route: string;
  start_date: string;
  end_date?: string;
}

const DrugInteractionChecker: React.FC<DrugInteractionCheckerProps> = ({
  patientId,
  className = ''
}) => {
  const [medications, setMedications] = useState<Medication[]>([]);
  const [analysis, setAnalysis] = useState<DrugInteractionAnalysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Form state for adding new medication
  const [newMedication, setNewMedication] = useState<Medication>({
    name: '',
    dosage: '',
    frequency: '',
    route: 'oral',
    start_date: new Date().toISOString().split('T')[0],
    end_date: ''
  });

  const addMedication = () => {
    if (!newMedication.name.trim() || !newMedication.dosage.trim() || !newMedication.frequency.trim()) {
      setError('Please fill in all required medication fields');
      return;
    }

    setMedications(prev => [...prev, { ...newMedication }]);
    setNewMedication({
      name: '',
      dosage: '',
      frequency: '',
      route: 'oral',
      start_date: new Date().toISOString().split('T')[0],
      end_date: ''
    });
    setError(null);
  };

  const removeMedication = (index: number) => {
    setMedications(prev => prev.filter((_, i) => i !== index));
  };

  const handleAnalysis = async () => {
    if (medications.length < 2) {
      setError('Please add at least 2 medications to check for interactions');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await aiService.analyzeDrugInteractions(patientId, medications);
      setAnalysis(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to analyze drug interactions');
    } finally {
      setLoading(false);
    }
  };

  const getInteractionSeverityColor = (severity: string) => {
    const colors = {
      'contraindicated': 'bg-red-100 text-red-800 border-red-200',
      'serious': 'bg-orange-100 text-orange-800 border-orange-200',
      'monitor_closely': 'bg-yellow-100 text-yellow-800 border-yellow-200',
      'consider_therapy_modification': 'bg-blue-100 text-blue-800 border-blue-200'
    };
    return colors[severity as keyof typeof colors] || 'bg-gray-100 text-gray-800 border-gray-200';
  };

  const getInteractionTypeIcon = (type: string) => {
    const icons = {
      'major': '🔴',
      'moderate': '🟡',
      'minor': '🟢'
    };
    return icons[type as keyof typeof icons] || '⚪';
  };

  const getContraindicationTypeColor = (type: string) => {
    const colors = {
      'absolute': 'bg-red-100 text-red-800 border-red-200',
      'relative': 'bg-orange-100 text-orange-800 border-orange-200'
    };
    return colors[type as keyof typeof colors] || 'bg-gray-100 text-gray-800 border-gray-200';
  };

  const getEvidenceQualityIcon = (quality: string) => {
    const icons = {
      'excellent': '⭐⭐⭐⭐',
      'good': '⭐⭐⭐',
      'fair': '⭐⭐',
      'poor': '⭐'
    };
    return icons[quality as keyof typeof icons] || '';
  };

  const commonMedications = [
    'Aspirin', 'Metformin', 'Lisinopril', 'Atorvastatin', 'Amlodipine',
    'Warfarin', 'Insulin', 'Metoprolol', 'Omeprazole', 'Simvastatin',
    'Gabapentin', 'Hydrochlorothiazide', 'Losartan', 'Furosemide', 'Prednisone'
  ];

  const dosageUnits = ['mg', 'g', 'mcg', 'mL', 'units', 'tablets', 'capsules'];
  const frequencies = ['Once daily', 'Twice daily', 'Three times daily', 'Four times daily', 'Every 4 hours', 'Every 6 hours', 'Every 8 hours', 'Every 12 hours', 'As needed'];
  const routes = ['oral', 'IV', 'IM', 'subcutaneous', 'topical', 'inhaled', 'nasal', 'rectal'];

  return (
    <div className={`space-y-6 ${className}`}>
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-6">
          AI-Powered Drug Interaction Checker
        </h2>

        {/* Add New Medication */}
        <div className="mb-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Add Medication</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Medication Name *
              </label>
              <input
                type="text"
                value={newMedication.name}
                onChange={(e) => setNewMedication(prev => ({ ...prev, name: e.target.value }))}
                placeholder="e.g., Aspirin"
                list="common-medications"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <datalist id="common-medications">
                {commonMedications.map(med => (
                  <option key={med} value={med} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Dosage *
              </label>
              <div className="flex">
                <input
                  type="text"
                  value={newMedication.dosage}
                  onChange={(e) => setNewMedication(prev => ({ ...prev, dosage: e.target.value }))}
                  placeholder="100"
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-l-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <select
                  onChange={(e) => {
                    const unit = e.target.value;
                    setNewMedication(prev => ({
                      ...prev,
                      dosage: prev.dosage.replace(/\s*(mg|g|mcg|mL|units|tablets|capsules)$/, '') + ' ' + unit
                    }));
                  }}
                  className="px-2 py-2 border-l-0 border border-gray-300 rounded-r-md bg-gray-50 text-sm"
                >
                  {dosageUnits.map(unit => (
                    <option key={unit} value={unit}>{unit}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Frequency *
              </label>
              <select
                value={newMedication.frequency}
                onChange={(e) => setNewMedication(prev => ({ ...prev, frequency: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Select frequency</option>
                {frequencies.map(freq => (
                  <option key={freq} value={freq}>{freq}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Route
              </label>
              <select
                value={newMedication.route}
                onChange={(e) => setNewMedication(prev => ({ ...prev, route: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {routes.map(route => (
                  <option key={route} value={route}>{route.charAt(0).toUpperCase() + route.slice(1)}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Start Date *
              </label>
              <input
                type="date"
                value={newMedication.start_date}
                onChange={(e) => setNewMedication(prev => ({ ...prev, start_date: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                End Date (Optional)
              </label>
              <input
                type="date"
                value={newMedication.end_date}
                onChange={(e) => setNewMedication(prev => ({ ...prev, end_date: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <button
            onClick={addMedication}
            className="px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            Add Medication
          </button>
        </div>

        {/* Current Medications List */}
        {medications.length > 0 && (
          <div className="mb-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              Current Medications ({medications.length})
            </h3>
            <div className="space-y-3">
              {medications.map((medication, index) => (
                <div key={index} className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                  <div className="flex items-start justify-between">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 flex-1">
                      <div>
                        <span className="text-sm font-medium text-gray-700">Name:</span>
                        <div className="font-medium text-gray-900">{medication.name}</div>
                      </div>
                      <div>
                        <span className="text-sm font-medium text-gray-700">Dosage:</span>
                        <div className="text-gray-900">{medication.dosage}</div>
                      </div>
                      <div>
                        <span className="text-sm font-medium text-gray-700">Frequency:</span>
                        <div className="text-gray-900">{medication.frequency}</div>
                      </div>
                      <div>
                        <span className="text-sm font-medium text-gray-700">Route:</span>
                        <div className="text-gray-900 capitalize">{medication.route}</div>
                      </div>
                    </div>
                    <button
                      onClick={() => removeMedication(index)}
                      className="ml-4 text-red-600 hover:text-red-800 focus:outline-none"
                    >
                      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                      </svg>
                    </button>
                  </div>
                  <div className="mt-2 text-sm text-gray-500">
                    <span>Started: {new Date(medication.start_date).toLocaleDateString()}</span>
                    {medication.end_date && (
                      <span className="ml-4">Ends: {new Date(medication.end_date).toLocaleDateString()}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Analyze Button */}
        <button
          onClick={handleAnalysis}
          disabled={loading || medications.length < 2}
          className="w-full bg-red-600 text-white py-3 px-4 rounded-lg hover:bg-red-700 disabled:bg-gray-400 disabled:cursor-not-allowed font-medium"
        >
          {loading ? (
            <span className="flex items-center justify-center">
              <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Analyzing Interactions...
            </span>
          ) : (
            'Check Drug Interactions'
          )}
        </button>

        {error && (
          <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-md">
            <p className="text-red-800 text-sm">{error}</p>
          </div>
        )}
      </div>

      {/* Analysis Results */}
      {analysis && (
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-gray-900">Drug Interaction Analysis Results</h3>
            <div className="flex items-center gap-4">
              <span className="text-sm text-gray-500">
                AI Confidence: {(analysis.ai_confidence * 100).toFixed(1)}%
              </span>
              {analysis.clinical_review_required && (
                <span className="px-2 py-1 bg-red-100 text-red-800 rounded text-sm font-medium">
                  Clinical Review Required
                </span>
              )}
            </div>
          </div>

          {/* Drug Interactions */}
          {analysis.interactions.length > 0 ? (
            <div className="mb-6">
              <h4 className="text-md font-medium text-gray-900 mb-4">
                🚨 Drug-Drug Interactions Found ({analysis.interactions.length})
              </h4>
              <div className="space-y-4">
                {analysis.interactions.map((interaction, index) => (
                  <div
                    key={index}
                    className={`border rounded-lg p-4 ${getInteractionSeverityColor(interaction.severity)}`}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <span className="text-2xl">{getInteractionTypeIcon(interaction.interaction_type)}</span>
                        <div>
                          <h5 className="font-medium text-gray-900">
                            {interaction.drug_a} ↔ {interaction.drug_b}
                          </h5>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-sm font-medium capitalize">
                              {interaction.interaction_type} Interaction
                            </span>
                            <span className="text-xs text-gray-600">•</span>
                            <span className="text-sm capitalize">
                              {interaction.severity.replace('_', ' ')}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-medium text-gray-700">Evidence Quality</div>
                        <div className="text-xs text-gray-600">
                          {getEvidenceQualityIcon(interaction.evidence_quality)} {interaction.evidence_quality}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-3">
                      <div>
                        <h6 className="text-sm font-medium text-gray-700 mb-2">Mechanism:</h6>
                        <p className="text-sm text-gray-600">{interaction.mechanism}</p>
                      </div>
                      <div>
                        <h6 className="text-sm font-medium text-gray-700 mb-2">Clinical Effects:</h6>
                        <ul className="text-sm text-gray-600 list-disc list-inside">
                          {interaction.clinical_effects.map((effect, i) => (
                            <li key={i}>{effect}</li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="mb-3">
                      <h6 className="text-sm font-medium text-gray-700 mb-2">Management Recommendations:</h6>
                      <ul className="text-sm text-gray-600 list-disc list-inside">
                        {interaction.management_recommendations.map((rec, i) => (
                          <li key={i}>{rec}</li>
                        ))}
                      </ul>
                    </div>

                    {interaction.literature_references.length > 0 && (
                      <div>
                        <h6 className="text-sm font-medium text-gray-700 mb-2">References:</h6>
                        <div className="text-xs text-gray-500">
                          {interaction.literature_references.join(', ')}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="mb-6">
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <div className="flex items-center">
                  <span className="text-2xl mr-3">✅</span>
                  <div>
                    <h4 className="text-lg font-medium text-green-800">No Major Interactions Found</h4>
                    <p className="text-green-700">The current medication combination appears to be safe based on AI analysis.</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Contraindications */}
          {analysis.contraindications.length > 0 && (
            <div className="mb-6">
              <h4 className="text-md font-medium text-gray-900 mb-4">
                ⛔ Contraindications ({analysis.contraindications.length})
              </h4>
              <div className="space-y-3">
                {analysis.contraindications.map((contraindication, index) => (
                  <div
                    key={index}
                    className={`border rounded-lg p-4 ${getContraindicationTypeColor(contraindication.contraindication_type)}`}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <h5 className="font-medium text-gray-900">{contraindication.medication}</h5>
                        <span className="text-sm capitalize font-medium">
                          {contraindication.contraindication_type} Contraindication
                        </span>
                      </div>
                    </div>
                    <div className="mb-2">
                      <span className="text-sm font-medium text-gray-700">Condition:</span>
                      <span className="ml-2 text-sm text-gray-900">{contraindication.condition}</span>
                    </div>
                    <div className="mb-3">
                      <span className="text-sm font-medium text-gray-700">Reason:</span>
                      <p className="text-sm text-gray-600 mt-1">{contraindication.reason}</p>
                    </div>
                    {contraindication.alternative_suggestions.length > 0 && (
                      <div>
                        <span className="text-sm font-medium text-gray-700">Alternative Suggestions:</span>
                        <ul className="text-sm text-gray-600 list-disc list-inside mt-1">
                          {contraindication.alternative_suggestions.map((alt, i) => (
                            <li key={i}>{alt}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Dosage Adjustments */}
          {analysis.dosage_adjustments.length > 0 && (
            <div className="mb-6">
              <h4 className="text-md font-medium text-gray-900 mb-4">
                📊 Recommended Dosage Adjustments ({analysis.dosage_adjustments.length})
              </h4>
              <div className="space-y-3">
                {analysis.dosage_adjustments.map((adjustment, index) => (
                  <div key={index} className="border border-blue-200 rounded-lg p-4 bg-blue-50">
                    <div className="mb-2">
                      <h5 className="font-medium text-blue-900">{adjustment.medication}</h5>
                    </div>
                    <div className="mb-2">
                      <span className="text-sm font-medium text-blue-700">Reason:</span>
                      <span className="ml-2 text-sm text-blue-800">{adjustment.adjustment_reason}</span>
                    </div>
                    <div className="mb-3">
                      <span className="text-sm font-medium text-blue-700">Recommended Adjustment:</span>
                      <p className="text-sm text-blue-800 mt-1 font-medium">{adjustment.recommended_adjustment}</p>
                    </div>
                    <div>
                      <span className="text-sm font-medium text-blue-700">Monitoring Parameters:</span>
                      <ul className="text-sm text-blue-700 list-disc list-inside mt-1">
                        {adjustment.monitoring_parameters.map((param, i) => (
                          <li key={i}>{param}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Analysis Info */}
          <div className="text-xs text-gray-500 pt-4 border-t border-gray-200">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <strong>Analysis ID:</strong> {analysis.analysis_id}
              </div>
              <div>
                <strong>Patient ID:</strong> {analysis.patient_id}
              </div>
              <div>
                <strong>Medications Analyzed:</strong> {analysis.medications.length}
              </div>
            </div>
            <p className="mt-2 text-yellow-600 font-medium">
              ⚠️ AI-generated interaction analysis requires verification by a pharmacist or physician
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default DrugInteractionChecker;