import React, { useState, useEffect } from 'react';
import { aiService } from '../../services/aiService';
import type { ClinicalDecisionSupport, AIRecommendation } from '../../services/aiService';
import ClinicalDecisionService, { ClinicalAlert, DiagnosticSuggestion, TreatmentRecommendation } from '../../services/clinicalDecisionService';

interface ClinicalDecisionSupportProps {
  patientId: string;
  doctorId: string;
  className?: string;
}

interface PatientData {
  symptoms: string[];
  medical_history: string[];
  current_medications: string[];
  vital_signs: Record<string, number>;
  lab_results: Record<string, any>;
  imaging_reports: string[];
  patient_demographics: {
    age: number;
    gender: string;
    weight?: number;
    height?: number;
    allergies: string[];
  };
}

const ClinicalDecisionSupportComponent: React.FC<ClinicalDecisionSupportProps> = ({
  patientId,
  doctorId,
  className = ''
}) => {
  const [queryType, setQueryType] = useState<ClinicalDecisionSupport['query_type']>('diagnosis_assistance');
  const [patientData, setPatientData] = useState<PatientData>({
    symptoms: [],
    medical_history: [],
    current_medications: [],
    vital_signs: {},
    lab_results: {},
    imaging_reports: [],
    patient_demographics: {
      age: 0,
      gender: '',
      allergies: []
    }
  });
  const [recommendations, setRecommendations] = useState<ClinicalDecisionSupport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form states
  const [currentSymptom, setCurrentSymptom] = useState('');
  const [currentMedication, setCurrentMedication] = useState('');
  const [currentAllergy, setCurrentAllergy] = useState('');

  const addSymptom = () => {
    if (currentSymptom.trim()) {
      setPatientData(prev => ({
        ...prev,
        symptoms: [...prev.symptoms, currentSymptom.trim()]
      }));
      setCurrentSymptom('');
    }
  };

  const removeSymptom = (index: number) => {
    setPatientData(prev => ({
      ...prev,
      symptoms: prev.symptoms.filter((_, i) => i !== index)
    }));
  };

  const addMedication = () => {
    if (currentMedication.trim()) {
      setPatientData(prev => ({
        ...prev,
        current_medications: [...prev.current_medications, currentMedication.trim()]
      }));
      setCurrentMedication('');
    }
  };

  const removeMedication = (index: number) => {
    setPatientData(prev => ({
      ...prev,
      current_medications: prev.current_medications.filter((_, i) => i !== index)
    }));
  };

  const addAllergy = () => {
    if (currentAllergy.trim()) {
      setPatientData(prev => ({
        ...prev,
        patient_demographics: {
          ...prev.patient_demographics,
          allergies: [...prev.patient_demographics.allergies, currentAllergy.trim()]
        }
      }));
      setCurrentAllergy('');
    }
  };

  const removeAllergy = (index: number) => {
    setPatientData(prev => ({
      ...prev,
      patient_demographics: {
        ...prev.patient_demographics,
        allergies: prev.patient_demographics.allergies.filter((_, i) => i !== index)
      }
    }));
  };

  const handleAnalysis = async () => {
    if (!patientData.symptoms.length && queryType === 'diagnosis_assistance') {
      setError('Please add at least one symptom for diagnosis assistance');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await aiService.getClinicalDecisionSupport(
        patientId,
        doctorId,
        queryType,
        patientData
      );
      setRecommendations(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to get clinical recommendations');
    } finally {
      setLoading(false);
    }
  };

  const getRecommendationIcon = (type: AIRecommendation['type']) => {
    const icons = {
      diagnosis: '🔍',
      treatment: '💊',
      medication: '💉',
      investigation: '🧪',
      referral: '👨‍⚕️'
    };
    return icons[type] || '📋';
  };

  const getPriorityColor = (priority: AIRecommendation['priority']) => {
    const colors = {
      low: 'bg-green-100 text-green-800 border-green-200',
      medium: 'bg-yellow-100 text-yellow-800 border-yellow-200',
      high: 'bg-orange-100 text-orange-800 border-orange-200',
      urgent: 'bg-red-100 text-red-800 border-red-200'
    };
    return colors[priority];
  };

  const getEvidenceLevelColor = (level: ClinicalDecisionSupport['ai_recommendations']['evidence_level']) => {
    const colors = {
      'A': 'bg-green-500',
      'B': 'bg-blue-500',
      'C': 'bg-yellow-500',
      'D': 'bg-orange-500'
    };
    return colors[level] || 'bg-gray-500';
  };

  return (
    <div className={`space-y-6 ${className}`}>
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-6">
          AI-Powered Clinical Decision Support
        </h2>

        {/* Query Type Selection */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Analysis Type
          </label>
          <select
            value={queryType}
            onChange={(e) => setQueryType(e.target.value as ClinicalDecisionSupport['query_type'])}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="diagnosis_assistance">Diagnosis Assistance</option>
            <option value="treatment_recommendation">Treatment Recommendation</option>
            <option value="drug_interaction">Drug Interaction Check</option>
            <option value="symptom_analysis">Symptom Analysis</option>
            <option value="risk_assessment">Risk Assessment</option>
            <option value="clinical_guidelines">Clinical Guidelines</option>
          </select>
        </div>

        {/* Patient Demographics */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Age</label>
            <input
              type="number"
              value={patientData.patient_demographics.age}
              onChange={(e) => setPatientData(prev => ({
                ...prev,
                patient_demographics: {
                  ...prev.patient_demographics,
                  age: parseInt(e.target.value) || 0
                }
              }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Gender</label>
            <select
              value={patientData.patient_demographics.gender}
              onChange={(e) => setPatientData(prev => ({
                ...prev,
                patient_demographics: {
                  ...prev.patient_demographics,
                  gender: e.target.value
                }
              }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Select Gender</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Weight (kg)</label>
            <input
              type="number"
              value={patientData.patient_demographics.weight || ''}
              onChange={(e) => setPatientData(prev => ({
                ...prev,
                patient_demographics: {
                  ...prev.patient_demographics,
                  weight: parseFloat(e.target.value) || undefined
                }
              }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {/* Symptoms */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">Symptoms</label>
          <div className="flex gap-2 mb-2">
            <input
              type="text"
              value={currentSymptom}
              onChange={(e) => setCurrentSymptom(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && addSymptom()}
              placeholder="Enter symptom"
              className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              type="button"
              onClick={addSymptom}
              className="px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              Add
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {patientData.symptoms.map((symptom, index) => (
              <span
                key={index}
                className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-blue-100 text-blue-800"
              >
                {symptom}
                <button
                  type="button"
                  onClick={() => removeSymptom(index)}
                  className="ml-2 text-blue-600 hover:text-blue-800"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        </div>

        {/* Current Medications */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">Current Medications</label>
          <div className="flex gap-2 mb-2">
            <input
              type="text"
              value={currentMedication}
              onChange={(e) => setCurrentMedication(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && addMedication()}
              placeholder="Enter medication"
              className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              type="button"
              onClick={addMedication}
              className="px-4 py-2 bg-green-500 text-white rounded-md hover:bg-green-600 focus:outline-none focus:ring-2 focus:ring-green-500"
            >
              Add
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {patientData.current_medications.map((medication, index) => (
              <span
                key={index}
                className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-green-100 text-green-800"
              >
                {medication}
                <button
                  type="button"
                  onClick={() => removeMedication(index)}
                  className="ml-2 text-green-600 hover:text-green-800"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        </div>

        {/* Allergies */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">Known Allergies</label>
          <div className="flex gap-2 mb-2">
            <input
              type="text"
              value={currentAllergy}
              onChange={(e) => setCurrentAllergy(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && addAllergy()}
              placeholder="Enter allergy"
              className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              type="button"
              onClick={addAllergy}
              className="px-4 py-2 bg-red-500 text-white rounded-md hover:bg-red-600 focus:outline-none focus:ring-2 focus:ring-red-500"
            >
              Add
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {patientData.patient_demographics.allergies.map((allergy, index) => (
              <span
                key={index}
                className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-red-100 text-red-800"
              >
                {allergy}
                <button
                  type="button"
                  onClick={() => removeAllergy(index)}
                  className="ml-2 text-red-600 hover:text-red-800"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        </div>

        {/* Vital Signs */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">Vital Signs</label>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { key: 'temperature', label: 'Temperature (°C)', placeholder: '36.5' },
              { key: 'blood_pressure_systolic', label: 'BP Systolic', placeholder: '120' },
              { key: 'blood_pressure_diastolic', label: 'BP Diastolic', placeholder: '80' },
              { key: 'heart_rate', label: 'Heart Rate (bpm)', placeholder: '72' },
              { key: 'respiratory_rate', label: 'Respiratory Rate', placeholder: '16' },
              { key: 'oxygen_saturation', label: 'O2 Saturation (%)', placeholder: '98' },
            ].map((vital) => (
              <div key={vital.key}>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  {vital.label}
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={patientData.vital_signs[vital.key] || ''}
                  onChange={(e) => setPatientData(prev => ({
                    ...prev,
                    vital_signs: {
                      ...prev.vital_signs,
                      [vital.key]: parseFloat(e.target.value) || 0
                    }
                  }))}
                  placeholder={vital.placeholder}
                  className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Analysis Button */}
        <button
          onClick={handleAnalysis}
          disabled={loading}
          className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed font-medium"
        >
          {loading ? (
            <span className="flex items-center justify-center">
              <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Analyzing...
            </span>
          ) : (
            'Get AI Clinical Recommendations'
          )}
        </button>

        {error && (
          <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-md">
            <p className="text-red-800 text-sm">{error}</p>
          </div>
        )}
      </div>

      {/* Results */}
      {recommendations && (
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-gray-900">AI Clinical Recommendations</h3>
            <div className="flex items-center gap-4">
              <div className={`w-3 h-3 rounded-full ${getEvidenceLevelColor(recommendations.ai_recommendations.evidence_level)}`}></div>
              <span className="text-sm font-medium text-gray-600">
                Evidence Level: {recommendations.ai_recommendations.evidence_level}
              </span>
              <span className="text-sm text-gray-500">
                Confidence: {(recommendations.ai_recommendations.confidence_score * 100).toFixed(1)}%
              </span>
            </div>
          </div>

          {/* Primary Recommendations */}
          <div className="mb-6">
            <h4 className="text-md font-medium text-gray-900 mb-3">Primary Recommendations</h4>
            <div className="space-y-4">
              {recommendations.ai_recommendations.primary_suggestions.map((rec, index) => (
                <div
                  key={index}
                  className={`border rounded-lg p-4 ${getPriorityColor(rec.priority)}`}
                >
                  <div className="flex items-start gap-3">
                    <span className="text-2xl">{getRecommendationIcon(rec.type)}</span>
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-2">
                        <h5 className="font-medium text-gray-900">{rec.title}</h5>
                        <span className="px-2 py-1 rounded text-xs font-medium bg-white bg-opacity-50">
                          {rec.priority.toUpperCase()}
                        </span>
                      </div>
                      <p className="text-sm text-gray-700 mb-2">{rec.description}</p>
                      <div className="text-xs text-gray-600">
                        <div className="mb-1">
                          <strong>Confidence:</strong> {(rec.confidence * 100).toFixed(1)}%
                        </div>
                        <div className="mb-1">
                          <strong>Follow-up:</strong> {rec.follow_up_timeline}
                        </div>
                        {rec.monitoring_requirements.length > 0 && (
                          <div>
                            <strong>Monitoring:</strong> {rec.monitoring_requirements.join(', ')}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Warnings & Contraindications */}
          {(recommendations.ai_recommendations.warnings.length > 0 || recommendations.ai_recommendations.contraindications.length > 0) && (
            <div className="mb-6">
              <h4 className="text-md font-medium text-gray-900 mb-3">⚠️ Warnings & Contraindications</h4>
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                {recommendations.ai_recommendations.warnings.length > 0 && (
                  <div className="mb-3">
                    <h5 className="font-medium text-yellow-800 mb-2">Warnings:</h5>
                    <ul className="list-disc list-inside text-sm text-yellow-700">
                      {recommendations.ai_recommendations.warnings.map((warning, index) => (
                        <li key={index}>{warning}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {recommendations.ai_recommendations.contraindications.length > 0 && (
                  <div>
                    <h5 className="font-medium text-yellow-800 mb-2">Contraindications:</h5>
                    <ul className="list-disc list-inside text-sm text-yellow-700">
                      {recommendations.ai_recommendations.contraindications.map((contraindication, index) => (
                        <li key={index}>{contraindication}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Alternative Options */}
          {recommendations.ai_recommendations.alternative_options.length > 0 && (
            <div className="mb-6">
              <h4 className="text-md font-medium text-gray-900 mb-3">Alternative Options</h4>
              <div className="space-y-3">
                {recommendations.ai_recommendations.alternative_options.map((alt, index) => (
                  <div key={index} className="border border-gray-200 rounded-lg p-3 bg-gray-50">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-lg">{getRecommendationIcon(alt.type)}</span>
                      <h5 className="font-medium text-gray-900">{alt.title}</h5>
                      <span className="text-xs text-gray-500">
                        {(alt.confidence * 100).toFixed(1)}% confidence
                      </span>
                    </div>
                    <p className="text-sm text-gray-700">{alt.description}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Clinical Guidelines */}
          {recommendations.ai_recommendations.clinical_guidelines.length > 0 && (
            <div className="mb-6">
              <h4 className="text-md font-medium text-gray-900 mb-3">📚 Relevant Clinical Guidelines</h4>
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <ul className="list-disc list-inside text-sm text-blue-700">
                  {recommendations.ai_recommendations.clinical_guidelines.map((guideline, index) => (
                    <li key={index}>{guideline}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* Processing Info */}
          <div className="text-xs text-gray-500 pt-4 border-t border-gray-200">
            <p>
              Analysis completed in {recommendations.processing_time_ms}ms • 
              Query ID: {recommendations.query_id} • 
              Generated: {new Date(recommendations.timestamp).toLocaleString()}
            </p>
            <p className="mt-1 text-yellow-600 font-medium">
              ⚠️ AI recommendations require human review and clinical validation
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default ClinicalDecisionSupportComponent;