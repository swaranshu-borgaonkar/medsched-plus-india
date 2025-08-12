import React, { useState, useRef } from 'react';
import { aiService } from '../../services/aiService';
import type { MedicalNLPAnalysis, MedicalEntity } from '../../services/aiService';

interface MedicalTextAnalyzerProps {
  className?: string;
}

const MedicalTextAnalyzer: React.FC<MedicalTextAnalyzerProps> = ({ className = '' }) => {
  const [text, setText] = useState('');
  const [textType, setTextType] = useState<MedicalNLPAnalysis['text_type']>('clinical_note');
  const [analysis, setAnalysis] = useState<MedicalNLPAnalysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleAnalyze = async () => {
    if (!text.trim()) {
      setError('Please enter text to analyze');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await aiService.analyzeMedicalText(text, textType);
      setAnalysis(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to analyze medical text');
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      setText(content);
    };
    reader.readAsText(file);
  };

  const getEntityTypeColor = (label: string) => {
    const colors: Record<string, string> = {
      'MEDICATION': 'bg-blue-100 text-blue-800 border-blue-200',
      'CONDITION': 'bg-red-100 text-red-800 border-red-200',
      'PROCEDURE': 'bg-green-100 text-green-800 border-green-200',
      'ANATOMY': 'bg-purple-100 text-purple-800 border-purple-200',
      'SYMPTOM': 'bg-yellow-100 text-yellow-800 border-yellow-200',
      'LAB_VALUE': 'bg-indigo-100 text-indigo-800 border-indigo-200'
    };
    return colors[label] || 'bg-gray-100 text-gray-800 border-gray-200';
  };

  const getSeverityColor = (severity: MedicalNLPAnalysis['clinical_insights']['severity_assessment']) => {
    const colors = {
      'mild': 'bg-green-100 text-green-800',
      'moderate': 'bg-yellow-100 text-yellow-800',
      'severe': 'bg-orange-100 text-orange-800',
      'critical': 'bg-red-100 text-red-800'
    };
    return colors[severity];
  };

  const getUrgencyColor = (urgency: MedicalNLPAnalysis['clinical_insights']['urgency_level']) => {
    const colors = {
      'routine': 'bg-gray-100 text-gray-800',
      'urgent': 'bg-yellow-100 text-yellow-800',
      'emergent': 'bg-orange-100 text-orange-800',
      'immediate': 'bg-red-100 text-red-800'
    };
    return colors[urgency];
  };

  const highlightEntities = (text: string, entities: MedicalEntity[]) => {
    if (!entities.length) return text;

    // Sort entities by start position in descending order to avoid index shifting
    const sortedEntities = [...entities].sort((a, b) => b.start_position - a.start_position);
    
    let highlightedText = text;
    sortedEntities.forEach(entity => {
      const before = highlightedText.substring(0, entity.start_position);
      const entityText = highlightedText.substring(entity.start_position, entity.end_position);
      const after = highlightedText.substring(entity.end_position);
      
      const colorClass = getEntityTypeColor(entity.label);
      highlightedText = before + 
        `<span class="inline-block px-2 py-1 rounded-md text-sm font-medium ${colorClass}" title="${entity.label} - ${(entity.confidence * 100).toFixed(1)}% confidence">${entityText}</span>` + 
        after;
    });

    return highlightedText;
  };

  const getConfidenceIcon = (confidence: number) => {
    if (confidence >= 0.9) return '🟢';
    if (confidence >= 0.7) return '🟡';
    return '🔴';
  };

  return (
    <div className={`space-y-6 ${className}`}>
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-6">
          Medical Text Analysis with AI NLP
        </h2>

        {/* Text Type Selection */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Document Type
          </label>
          <select
            value={textType}
            onChange={(e) => setTextType(e.target.value as MedicalNLPAnalysis['text_type'])}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="clinical_note">Clinical Note</option>
            <option value="radiology_report">Radiology Report</option>
            <option value="pathology_report">Pathology Report</option>
            <option value="discharge_summary">Discharge Summary</option>
            <option value="consultation_note">Consultation Note</option>
          </select>
        </div>

        {/* File Upload */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Upload Document (Optional)
          </label>
          <input
            ref={fileInputRef}
            type="file"
            accept=".txt,.doc,.docx"
            onChange={handleFileUpload}
            className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
          />
        </div>

        {/* Text Input */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Medical Text to Analyze
          </label>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={`Enter your ${textType.replace('_', ' ')} text here...

Example: Patient presents with chest pain, shortness of breath, and fatigue. History of hypertension and diabetes mellitus. Current medications include metformin 500mg BID and lisinopril 10mg daily. Vital signs: BP 140/90, HR 88, RR 16, O2 sat 96%. Physical examination reveals...`}
            className="w-full h-64 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <div className="mt-2 text-sm text-gray-500">
            Characters: {text.length} | Words: {text.trim().split(/\s+/).filter(word => word.length > 0).length}
          </div>
        </div>

        {/* Analyze Button */}
        <button
          onClick={handleAnalyze}
          disabled={loading || !text.trim()}
          className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed font-medium"
        >
          {loading ? (
            <span className="flex items-center justify-center">
              <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Analyzing Text...
            </span>
          ) : (
            'Analyze Medical Text'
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
            <h3 className="text-lg font-semibold text-gray-900">Analysis Results</h3>
            <div className="flex items-center gap-4">
              <span className="text-sm text-gray-500">
                Quality Score: {(analysis.quality_score * 100).toFixed(1)}%
              </span>
              <span className="text-sm text-gray-500">
                Confidence: {(analysis.processing_metadata.confidence_score * 100).toFixed(1)}%
              </span>
            </div>
          </div>

          {/* Clinical Insights */}
          <div className="mb-6">
            <h4 className="text-md font-medium text-gray-900 mb-3">🩺 Clinical Insights</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-gray-700">Severity:</span>
                <span className={`px-2 py-1 rounded text-sm font-medium ${getSeverityColor(analysis.clinical_insights.severity_assessment)}`}>
                  {analysis.clinical_insights.severity_assessment.toUpperCase()}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-gray-700">Urgency:</span>
                <span className={`px-2 py-1 rounded text-sm font-medium ${getUrgencyColor(analysis.clinical_insights.urgency_level)}`}>
                  {analysis.clinical_insights.urgency_level.toUpperCase()}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h5 className="font-medium text-blue-800 mb-2">Key Findings</h5>
                <ul className="list-disc list-inside text-sm text-blue-700">
                  {analysis.clinical_insights.key_findings.map((finding, index) => (
                    <li key={index}>{finding}</li>
                  ))}
                </ul>
              </div>

              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <h5 className="font-medium text-yellow-800 mb-2">Risk Indicators</h5>
                <ul className="list-disc list-inside text-sm text-yellow-700">
                  {analysis.clinical_insights.risk_indicators.map((risk, index) => (
                    <li key={index}>{risk}</li>
                  ))}
                </ul>
              </div>

              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <h5 className="font-medium text-green-800 mb-2">Follow-up Recommendations</h5>
                <ul className="list-disc list-inside text-sm text-green-700">
                  {analysis.clinical_insights.follow_up_recommendations.map((rec, index) => (
                    <li key={index}>{rec}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Extracted Entities */}
          <div className="mb-6">
            <h4 className="text-md font-medium text-gray-900 mb-3">🏷️ Extracted Medical Entities</h4>
            
            {Object.entries(analysis.extracted_entities).map(([entityType, entities]) => (
              entities.length > 0 && (
                <div key={entityType} className="mb-4">
                  <h5 className="text-sm font-medium text-gray-700 mb-2 capitalize">
                    {entityType.replace('_', ' ')} ({entities.length})
                  </h5>
                  <div className="flex flex-wrap gap-2">
                    {entities.map((entity, index) => (
                      <span
                        key={index}
                        className={`inline-flex items-center px-3 py-1 rounded-md text-sm font-medium border ${getEntityTypeColor(entity.label)}`}
                        title={`Confidence: ${(entity.confidence * 100).toFixed(1)}% | Position: ${entity.start_position}-${entity.end_position}`}
                      >
                        {getConfidenceIcon(entity.confidence)} {entity.text}
                        {entity.normalized_form && entity.normalized_form !== entity.text && (
                          <span className="ml-1 text-xs opacity-75">
                            ({entity.normalized_form})
                          </span>
                        )}
                      </span>
                    ))}
                  </div>
                </div>
              )
            ))}
          </div>

          {/* Highlighted Text */}
          <div className="mb-6">
            <h4 className="text-md font-medium text-gray-900 mb-3">📝 Highlighted Text Analysis</h4>
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 max-h-64 overflow-y-auto">
              <div 
                className="text-sm leading-relaxed"
                dangerouslySetInnerHTML={{
                  __html: highlightEntities(
                    analysis.input_text,
                    Object.values(analysis.extracted_entities).flat()
                  )
                }}
              />
            </div>
            <div className="mt-2 text-xs text-gray-500">
              Entities are highlighted with colors corresponding to their types. Hover for confidence scores.
            </div>
          </div>

          {/* Medical Coding */}
          <div className="mb-6">
            <h4 className="text-md font-medium text-gray-900 mb-3">🏥 Medical Coding</h4>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Entity
                    </th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Type
                    </th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      ICD-10
                    </th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      SNOMED
                    </th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      RxNorm
                    </th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Confidence
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {Object.values(analysis.extracted_entities).flat()
                    .filter(entity => entity.medical_codes && (entity.medical_codes.icd10 || entity.medical_codes.snomed || entity.medical_codes.rxnorm))
                    .map((entity, index) => (
                    <tr key={index}>
                      <td className="px-4 py-2 text-sm font-medium text-gray-900">
                        {entity.text}
                      </td>
                      <td className="px-4 py-2 text-sm text-gray-500">
                        <span className={`inline-flex px-2 py-1 rounded text-xs font-medium ${getEntityTypeColor(entity.label)}`}>
                          {entity.label}
                        </span>
                      </td>
                      <td className="px-4 py-2 text-sm text-gray-500">
                        {entity.medical_codes?.icd10 || '-'}
                      </td>
                      <td className="px-4 py-2 text-sm text-gray-500">
                        {entity.medical_codes?.snomed || '-'}
                      </td>
                      <td className="px-4 py-2 text-sm text-gray-500">
                        {entity.medical_codes?.rxnorm || '-'}
                      </td>
                      <td className="px-4 py-2 text-sm text-gray-500">
                        <div className="flex items-center">
                          {getConfidenceIcon(entity.confidence)}
                          <span className="ml-1">{(entity.confidence * 100).toFixed(1)}%</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Structured Data */}
          <div className="mb-6">
            <h4 className="text-md font-medium text-gray-900 mb-3">📊 Structured Data Summary</h4>
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <span className="text-sm font-medium text-gray-700">Total Entities:</span>
                  <span className="ml-2 text-sm text-gray-900">{analysis.structured_data.entity_count}</span>
                </div>
                <div>
                  <span className="text-sm font-medium text-gray-700">Primary Conditions:</span>
                  <span className="ml-2 text-sm text-gray-900">
                    {analysis.structured_data.primary_conditions?.join(', ') || 'None identified'}
                  </span>
                </div>
                <div>
                  <span className="text-sm font-medium text-gray-700">Medications Mentioned:</span>
                  <span className="ml-2 text-sm text-gray-900">
                    {analysis.structured_data.medications_mentioned?.join(', ') || 'None identified'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Processing Metadata */}
          <div className="text-xs text-gray-500 pt-4 border-t border-gray-200">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <strong>Model:</strong> {analysis.processing_metadata.model_used}
              </div>
              <div>
                <strong>Processing Time:</strong> {analysis.processing_metadata.processing_time_ms}ms
              </div>
              <div>
                <strong>Language:</strong> {analysis.processing_metadata.language_detected.toUpperCase()}
              </div>
              <div>
                <strong>Analysis ID:</strong> {analysis.analysis_id}
              </div>
            </div>
            <p className="mt-2 text-yellow-600 font-medium">
              ⚠️ AI analysis results should be reviewed by qualified medical professionals
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default MedicalTextAnalyzer;