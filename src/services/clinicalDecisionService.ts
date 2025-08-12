import { supabase } from '../lib/supabase';

export interface ClinicalAlert {
  id: string;
  type: 'drug_interaction' | 'allergy_warning' | 'dosage_alert' | 'contraindication' | 'lab_alert' | 'vital_alert';
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  message: string;
  recommendation: string;
  evidence_level?: 'A' | 'B' | 'C' | 'D'; // Clinical evidence levels
  patient_id: string;
  triggered_by?: string; // What triggered this alert
  acknowledged?: boolean;
  acknowledged_by?: string;
  acknowledged_at?: string;
  created_at: string;
}

export interface ClinicalGuideline {
  id: string;
  condition: string;
  guideline_title: string;
  recommendation: string;
  evidence_level: 'A' | 'B' | 'C' | 'D';
  source: string;
  last_updated: string;
  applicable_age_range?: {
    min_age?: number;
    max_age?: number;
  };
  applicable_conditions?: string[];
}

export interface DiagnosticSuggestion {
  condition: string;
  probability: number; // 0-1
  supporting_symptoms: string[];
  required_tests: string[];
  differential_diagnoses: string[];
  urgency_level: 'routine' | 'urgent' | 'emergent';
}

export interface TreatmentRecommendation {
  medication?: {
    name: string;
    dosage: string;
    frequency: string;
    duration: string;
    route: string;
  };
  lifestyle_changes?: string[];
  follow_up_recommendations?: string[];
  monitoring_parameters?: string[];
  patient_education_points?: string[];
}

/**
 * AI-Powered Clinical Decision Support Service
 * Provides intelligent alerts, guidelines, and recommendations
 */
export class ClinicalDecisionService {
  /**
   * Check for drug interactions when prescribing
   */
  static async checkDrugInteractions(
    patientId: string,
    newMedications: string[],
    existingMedications?: string[]
  ): Promise<ClinicalAlert[]> {
    try {
      const alerts: ClinicalAlert[] = [];

      // Get patient's current medications if not provided
      let currentMeds = existingMedications;
      if (!currentMeds) {
        const { data: prescriptions } = await supabase
          .from('prescriptions')
          .select('medications')
          .eq('patient_id', patientId)
          .eq('status', 'active');

        currentMeds = prescriptions?.flatMap(p => 
          p.medications?.map((m: any) => m.medication_name || m.name) || []
        ) || [];
      }

      // Mock drug interaction database (in reality, this would use a medical API)
      const interactions = [
        {
          drug1: 'warfarin',
          drug2: 'aspirin',
          severity: 'high' as const,
          description: 'Increased risk of bleeding',
          recommendation: 'Monitor INR closely, consider alternative antiplatelet therapy'
        },
        {
          drug1: 'metformin',
          drug2: 'contrast_dye',
          severity: 'critical' as const,
          description: 'Risk of lactic acidosis',
          recommendation: 'Discontinue metformin 48h before contrast, resume after kidney function confirmed normal'
        },
        {
          drug1: 'digoxin',
          drug2: 'furosemide',
          severity: 'medium' as const,
          description: 'Increased digoxin toxicity risk due to electrolyte imbalance',
          recommendation: 'Monitor digoxin levels and electrolytes regularly'
        }
      ];

      // Check for interactions between new and existing medications
      for (const newMed of newMedications) {
        for (const currentMed of currentMeds) {
          const interaction = interactions.find(
            i => (i.drug1.toLowerCase().includes(newMed.toLowerCase()) && 
                 i.drug2.toLowerCase().includes(currentMed.toLowerCase())) ||
                (i.drug2.toLowerCase().includes(newMed.toLowerCase()) && 
                 i.drug1.toLowerCase().includes(currentMed.toLowerCase()))
          );

          if (interaction) {
            alerts.push({
              id: `interaction-${Date.now()}-${Math.random()}`,
              type: 'drug_interaction',
              severity: interaction.severity,
              title: `Drug Interaction Alert: ${newMed} + ${currentMed}`,
              message: interaction.description,
              recommendation: interaction.recommendation,
              evidence_level: 'A',
              patient_id: patientId,
              triggered_by: `${newMed} + ${currentMed}`,
              created_at: new Date().toISOString()
            });
          }
        }
      }

      return alerts;
    } catch (error) {
      console.error('Error checking drug interactions:', error);
      return [];
    }
  }

  /**
   * Check for allergy contraindications
   */
  static async checkAllergyContraindications(
    patientId: string,
    medications: string[]
  ): Promise<ClinicalAlert[]> {
    try {
      const alerts: ClinicalAlert[] = [];

      // Get patient allergies
      const { data: patient } = await supabase
        .from('patients')
        .select('allergies, medical_history')
        .eq('user_id', patientId)
        .single();

      if (!patient?.allergies) return alerts;

      const allergies = Array.isArray(patient.allergies) ? patient.allergies : [patient.allergies];

      // Mock allergy database
      const allergyMedMap = {
        'penicillin': ['amoxicillin', 'ampicillin', 'penicillin'],
        'sulfa': ['sulfamethoxazole', 'trimethoprim-sulfamethoxazole'],
        'aspirin': ['aspirin', 'acetylsalicylic acid'],
        'iodine': ['contrast dye', 'iodinated contrast']
      };

      for (const medication of medications) {
        for (const allergy of allergies) {
          const allergyKey = allergy.toLowerCase();
          if (allergyMedMap[allergyKey as keyof typeof allergyMedMap]) {
            const contraindicated = allergyMedMap[allergyKey as keyof typeof allergyMedMap];
            
            if (contraindicated.some(med => medication.toLowerCase().includes(med))) {
              alerts.push({
                id: `allergy-${Date.now()}-${Math.random()}`,
                type: 'allergy_warning',
                severity: 'critical',
                title: `Allergy Alert: ${medication}`,
                message: `Patient has documented allergy to ${allergy}. ${medication} may cause allergic reaction.`,
                recommendation: 'Consider alternative medication. If no alternative, proceed with caution and premedication.',
                evidence_level: 'A',
                patient_id: patientId,
                triggered_by: medication,
                created_at: new Date().toISOString()
              });
            }
          }
        }
      }

      return alerts;
    } catch (error) {
      console.error('Error checking allergies:', error);
      return [];
    }
  }

  /**
   * Get diagnostic suggestions based on symptoms
   */
  static async getDiagnosticSuggestions(
    symptoms: string[],
    patientAge?: number,
    patientGender?: string
  ): Promise<DiagnosticSuggestion[]> {
    // Mock diagnostic engine (in reality, this would use medical AI/ML models)
    const diagnosticRules = [
      {
        condition: 'Acute Myocardial Infarction',
        requiredSymptoms: ['chest pain', 'shortness of breath'],
        supportingSymptoms: ['nausea', 'sweating', 'arm pain'],
        baseProb: 0.15,
        ageMultiplier: patientAge && patientAge > 50 ? 1.5 : 0.8,
        requiredTests: ['ECG', 'Troponin', 'Chest X-ray'],
        urgency: 'emergent' as const
      },
      {
        condition: 'Pneumonia',
        requiredSymptoms: ['cough', 'fever'],
        supportingSymptoms: ['shortness of breath', 'chest pain', 'sputum production'],
        baseProb: 0.25,
        ageMultiplier: 1.0,
        requiredTests: ['Chest X-ray', 'CBC', 'Blood Culture'],
        urgency: 'urgent' as const
      },
      {
        condition: 'Gastroesophageal Reflux Disease',
        requiredSymptoms: ['heartburn'],
        supportingSymptoms: ['chest pain', 'regurgitation', 'difficulty swallowing'],
        baseProb: 0.4,
        ageMultiplier: 1.0,
        requiredTests: ['Upper Endoscopy (if severe)'],
        urgency: 'routine' as const
      }
    ];

    const suggestions: DiagnosticSuggestion[] = [];

    for (const rule of diagnosticRules) {
      const hasRequired = rule.requiredSymptoms.every(symptom => 
        symptoms.some(s => s.toLowerCase().includes(symptom.toLowerCase()))
      );

      if (hasRequired) {
        const supportingCount = rule.supportingSymptoms.filter(symptom =>
          symptoms.some(s => s.toLowerCase().includes(symptom.toLowerCase()))
        ).length;

        const supportingMultiplier = 1 + (supportingCount * 0.1);
        const probability = Math.min(
          rule.baseProb * (rule.ageMultiplier || 1) * supportingMultiplier,
          0.95
        );

        suggestions.push({
          condition: rule.condition,
          probability,
          supporting_symptoms: symptoms.filter(s => 
            rule.supportingSymptoms.some(rs => s.toLowerCase().includes(rs.toLowerCase()))
          ),
          required_tests: rule.requiredTests,
          differential_diagnoses: [], // Would be populated by AI
          urgency_level: rule.urgency
        });
      }
    }

    return suggestions.sort((a, b) => b.probability - a.probability);
  }

  /**
   * Get treatment recommendations for a condition
   */
  static async getTreatmentRecommendations(
    condition: string,
    patientId: string,
    patientAge?: number,
    comorbidities?: string[]
  ): Promise<TreatmentRecommendation[]> {
    // Mock treatment guidelines (in reality, this would use clinical databases)
    const treatmentGuidelines = {
      'hypertension': {
        medication: {
          name: 'Lisinopril',
          dosage: '10mg',
          frequency: 'once daily',
          duration: 'ongoing',
          route: 'oral'
        },
        lifestyle_changes: [
          'Reduce sodium intake to <2g/day',
          'Regular aerobic exercise 30 min/day',
          'Maintain healthy weight (BMI 18.5-24.9)',
          'Limit alcohol consumption',
          'Quit smoking'
        ],
        follow_up_recommendations: [
          'Recheck blood pressure in 2-4 weeks',
          'Monitor kidney function and electrolytes in 1-2 weeks',
          'Consider cardiology referral if target not met'
        ],
        monitoring_parameters: [
          'Blood pressure',
          'Serum creatinine',
          'Serum potassium'
        ]
      },
      'diabetes type 2': {
        medication: {
          name: 'Metformin',
          dosage: '500mg',
          frequency: 'twice daily with meals',
          duration: 'ongoing',
          route: 'oral'
        },
        lifestyle_changes: [
          'Carbohydrate counting and portion control',
          'Regular physical activity',
          'Weight management',
          'Regular blood glucose monitoring'
        ],
        follow_up_recommendations: [
          'HbA1c every 3 months until target achieved',
          'Annual diabetic eye exam',
          'Annual foot exam',
          'Lipid panel annually'
        ],
        monitoring_parameters: [
          'Blood glucose',
          'HbA1c',
          'Kidney function',
          'Lipid profile'
        ]
      }
    };

    const conditionKey = condition.toLowerCase();
    const guideline = treatmentGuidelines[conditionKey as keyof typeof treatmentGuidelines];

    if (!guideline) {
      return [{
        patient_education_points: [
          'Follow up with your healthcare provider for specific treatment recommendations',
          'Monitor symptoms and report any changes',
          'Take medications as prescribed'
        ]
      }];
    }

    // Adjust recommendations based on patient factors
    const recommendations = [guideline];

    // Add age-specific modifications
    if (patientAge && patientAge > 65) {
      recommendations.push({
        ...guideline,
        follow_up_recommendations: [
          ...guideline.follow_up_recommendations,
          'More frequent monitoring due to age >65'
        ]
      });
    }

    return recommendations;
  }

  /**
   * Check lab values against normal ranges
   */
  static async checkLabValues(
    patientId: string,
    labResults: { test_name: string; value: number; unit: string }[]
  ): Promise<ClinicalAlert[]> {
    const alerts: ClinicalAlert[] = [];

    // Mock lab reference ranges
    const referenceRanges = {
      'hemoglobin': { min: 12, max: 16, unit: 'g/dL', criticalLow: 7, criticalHigh: 20 },
      'glucose': { min: 70, max: 100, unit: 'mg/dL', criticalLow: 40, criticalHigh: 400 },
      'creatinine': { min: 0.6, max: 1.2, unit: 'mg/dL', criticalLow: 0.3, criticalHigh: 5.0 },
      'potassium': { min: 3.5, max: 5.0, unit: 'mEq/L', criticalLow: 2.5, criticalHigh: 6.5 }
    };

    for (const result of labResults) {
      const testKey = result.test_name.toLowerCase();
      const range = referenceRanges[testKey as keyof typeof referenceRanges];

      if (range) {
        let severity: 'low' | 'medium' | 'high' | 'critical' = 'low';
        let alertType = '';
        let recommendation = '';

        if (result.value <= range.criticalLow || result.value >= range.criticalHigh) {
          severity = 'critical';
          alertType = 'CRITICAL';
          recommendation = 'Immediate medical attention required';
        } else if (result.value < range.min || result.value > range.max) {
          severity = result.value < range.min ? 'medium' : 'high';
          alertType = result.value < range.min ? 'LOW' : 'HIGH';
          recommendation = 'Consider repeating test and clinical correlation';
        }

        if (alertType) {
          alerts.push({
            id: `lab-${Date.now()}-${Math.random()}`,
            type: 'lab_alert',
            severity,
            title: `${alertType} ${result.test_name}`,
            message: `${result.test_name}: ${result.value} ${result.unit} (Normal: ${range.min}-${range.max} ${range.unit})`,
            recommendation,
            evidence_level: 'A',
            patient_id: patientId,
            triggered_by: `${result.test_name}: ${result.value}`,
            created_at: new Date().toISOString()
          });
        }
      }
    }

    return alerts;
  }

  /**
   * Get clinical guidelines for a condition
   */
  static async getClinicalGuidelines(condition: string): Promise<ClinicalGuideline[]> {
    // Mock guidelines database
    const guidelines: ClinicalGuideline[] = [
      {
        id: 'htg-001',
        condition: 'hypertension',
        guideline_title: '2023 AHA/ACC Hypertension Guidelines',
        recommendation: 'Target BP <130/80 mmHg for most adults',
        evidence_level: 'A',
        source: 'American Heart Association',
        last_updated: '2023-01-01'
      },
      {
        id: 'dm-001',
        condition: 'diabetes',
        guideline_title: 'ADA Standards of Care 2023',
        recommendation: 'HbA1c target <7% for most adults',
        evidence_level: 'A',
        source: 'American Diabetes Association',
        last_updated: '2023-01-01'
      }
    ];

    return guidelines.filter(g => 
      g.condition.toLowerCase().includes(condition.toLowerCase())
    );
  }

  /**
   * Store clinical alert in database
   */
  static async storeAlert(alert: ClinicalAlert): Promise<void> {
    try {
      await supabase
        .from('clinical_alerts')
        .insert([alert]);
    } catch (error) {
      console.error('Failed to store clinical alert:', error);
    }
  }

  /**
   * Acknowledge clinical alert
   */
  static async acknowledgeAlert(
    alertId: string,
    acknowledgedBy: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await supabase
        .from('clinical_alerts')
        .update({
          acknowledged: true,
          acknowledged_by: acknowledgedBy,
          acknowledged_at: new Date().toISOString()
        })
        .eq('id', alertId);

      if (error) throw error;

      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }
}

export default ClinicalDecisionService;