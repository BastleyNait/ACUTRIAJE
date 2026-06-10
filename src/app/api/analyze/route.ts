import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { DiagnosisResult, ReferralRecommendation, RiskAssessment, DifferentialDiagnosis, Specialty, RiskLevel, TriageMetric } from '@/lib/types';

// Inicializar cliente de Supabase para RAG
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
const supabase = createClient(supabaseUrl, supabaseKey);

const OLLAMA_URL = 'http://127.0.0.1:11434';
const EMBEDDING_MODEL = 'nomic-embed-text';
const MODEL_NAME = 'dcarrascosa/medgemma-1.5-4b-it:Q8_0';

// Helper to generate a smart mock diagnosis in case Ollama is not running or fails
function generateSmartMock(patientData: any, clinicalData: any, imagesData: any[]): DiagnosisResult {
  const symptoms = clinicalData.symptoms || [];
  const chiefComplaint = (clinicalData.chiefComplaint || '').toLowerCase();
  
  let primary = 'Insuficiencia Respiratoria Aguda';
  let confidence = 75;
  let differentials: DifferentialDiagnosis[] = [];
  let riskAssessment: RiskAssessment[] = [];
  let referrals: ReferralRecommendation[] = [];
  let triage: TriageMetric = { level: 3, score: 50, notes: 'Evaluación inicial genérica' };
  let notes = 'Análisis clínico asistido por IA (Modo Simulación Inteligente). ';

  const age = Number(patientData.age) || 50;
  const isSmoker = clinicalData.smoker;
  const spo2 = Number(clinicalData.vitalSigns?.oxygenSaturation) || 96;
  const temp = Number(clinicalData.vitalSigns?.temperature) || 37;

  // Rule-based smart generator
  if (chiefComplaint.includes('pecho') || chiefComplaint.includes('torácico') || symptoms.includes('Dolor torácico')) {
    if (temp > 38 || symptoms.includes('Fiebre')) {
      primary = 'Neumonía Bacteriana Típica';
      confidence = 82;
      differentials = [
        { condition: 'Neumonía Bacteriana Típica', probability: 82, evidence: ['Fiebre de ' + temp + '°C', 'Dolor torácico pleurítico', 'Disnea progresiva'] },
        { condition: 'Derrame Pleural Infeccioso', probability: 45, evidence: ['Dolor torácico que empeora al inspirar', 'Saturación de ' + spo2 + '%'] },
        { condition: 'Tromboembolismo Pulmonar (TEP)', probability: 25, evidence: ['Taquipnea', 'Disnea súbita'] }
      ];
      riskAssessment = [
        { condition: 'Insuficiencia respiratoria tipo I', level: spo2 < 93 ? 'high' : 'moderate', factors: ['SpO2 de ' + spo2 + '%', 'Fiebre persistente'], score: spo2 < 93 ? 80 : 55 },
        { condition: 'Sepsis de foco pulmonar', level: temp > 38.5 ? 'moderate' : 'low', factors: ['Temperatura elevada (' + temp + '°C)', 'Taquicardia compensatoria'], score: temp > 38.5 ? 65 : 30 }
      ];
      referrals = [{ specialty: 'neumología', urgency: spo2 < 93 ? 'dentro de 48h' : 'esta semana', reason: 'Manejo de proceso consolidativo pulmonar y optimización de oxigenoterapia.', priority: 1 }];
      triage = { level: spo2 < 93 ? 2 : 3, score: spo2 < 93 ? 85 : 60, notes: 'Compromiso respiratorio infeccioso. La saturación define la urgencia.' };
      notes += `La presentación de fiebre de ${temp}°C acompañada de dolor torácico pleurítico y disnea orienta fuertemente a un proceso infeccioso parenquimatoso pulmonar agudo.`;
    } else {
      primary = 'Angina de Pecho Inestable / Síndrome Coronario Agudo';
      confidence = 78;
      differentials = [
        { condition: 'Angina Inestable', probability: 78, evidence: ['Dolor torácico opresivo irradiado', 'Edad de ' + age + ' años', isSmoker ? 'Antecedente de tabaquismo' : 'Factores de riesgo cardiovascular'] },
        { condition: 'Espasmo Esofágico', probability: 30, evidence: ['Dolor torácico retroesternal', 'Alivio parcial con reposo'] },
        { condition: 'Pericarditis Aguda', probability: 15, evidence: ['Dolor que cambia con la posición'] }
      ];
      riskAssessment = [
        { condition: 'Infarto Agudo de Miocardio (IAMEST/IAMSEST)', level: 'high', factors: ['Edad avanzada (' + age + ' años)', 'Dolor de características isquémicas'], score: 85 },
        { condition: 'Arritmia cardíaca grave', level: 'moderate', factors: ['Estrés miocárdico', 'Dolor anginoso persistente'], score: 60 }
      ];
      referrals = [{ specialty: 'cardiología', urgency: 'inmediata', reason: 'Descartar síndrome coronario agudo en curso. Requiere evaluación especializada y ecocardiograma.', priority: 1 }];
      triage = { level: 1, score: 95, notes: 'Dolor torácico isquémico en paciente con factores de riesgo constituye una emergencia cardiovascular.' };
      notes += `El dolor retroesternal opresivo en un paciente de ${age} años con factores de riesgo debe manejarse inicialmente como un Síndrome Coronario Agudo (SCA) hasta demostrar lo contrario. Es imperativo el EKG inmediato.`;
    }
  } else if (chiefComplaint.includes('cabeza') || chiefComplaint.includes('cefalea') || symptoms.includes('Cefalea')) {
    primary = 'Migraña Aguda sin Aura';
    confidence = 85;
    differentials = [
      { condition: 'Migraña sin Aura', probability: 85, evidence: ['Cefalea unilateral pulsátil', 'Náuseas reportadas', 'Duración prolongada'] },
      { condition: 'Cefalea Tensional', probability: 55, evidence: ['Dolor de carácter opresivo en banda'] },
      { condition: 'Hemorragia Subaracnoidea (HSA)', probability: 5, evidence: ['Cefalea intensa (bandera roja si es súbita)'] }
    ];
    riskAssessment = [{ condition: 'Estatus migrañoso', level: 'moderate', factors: ['Dolor persistente de difícil control'], score: 50 }];
    referrals = [{ specialty: 'neurología', urgency: 'rutina', reason: 'Optimización de tratamiento profiláctico y diagnóstico definitivo.', priority: 1 }];
    triage = { level: 4, score: 30, notes: 'Cefalea primaria sin signos de alarma neurológica.' };
    notes += `Cefalea con características hemicraneanas y pulsátiles asociadas a náuseas y fotofobia son patognomónicas de migraña.`;
  } else {
    // Default general diagnosis
    primary = 'Sindrome Febril y Respiratorio Agudo';
    confidence = 70;
    differentials = [
      { condition: 'Infección de Vías Respiratorias Altas (IVRA)', probability: 75, evidence: ['Fiebre de ' + temp + '°C', 'Saturación de ' + spo2 + '%'] },
      { condition: 'Neumonitis Atípica', probability: 40, evidence: ['Disnea leve', 'Opacidad pulmonar difusa'] }
    ];
    riskAssessment = [{ condition: 'Progresión a compromiso parenquimatoso', level: 'moderate', factors: ['Saturación límite (' + spo2 + '%)'], score: 45 }];
    referrals = [{ specialty: 'medicina interna', urgency: 'esta semana', reason: 'Seguimiento clínico para evaluar resolución del cuadro infeccioso.', priority: 1 }];
    triage = { level: 3, score: 45, notes: 'Cuadro agudo que requiere valoración temprana pero no inmediata.' };
    notes += `Se presenta paciente con cuadro agudo respiratorio y térmico. No cumple criterios de severidad inmediata al momento, pero se sugiere monitoreo en casa.`;
  }

  return {
    id: 'diag-' + Math.random().toString(36).slice(2, 9),
    primaryDiagnosis: primary,
    confidence,
    differentials,
    riskAssessment,
    referrals,
    triage,
    analysisNotes: notes,
    analyzedAt: new Date().toISOString()
  };
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { patient, clinicalHistory, images } = body;

    if (!patient || !clinicalHistory) {
      return NextResponse.json(
        { error: 'Información del paciente e historial clínico son obligatorios' },
        { status: 400 }
      );
    }

    // 1. RAG: Buscar en la base de conocimientos si hay un chief complaint
    let ragContext = '';
    const chiefComplaint = clinicalHistory.chiefComplaint || '';
    
    if (chiefComplaint) {
      try {
        const embeddingResponse = await fetch(`${OLLAMA_URL}/api/embeddings`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: EMBEDDING_MODEL,
            prompt: chiefComplaint
          })
        });

        if (embeddingResponse.ok) {
          const embeddingData = await embeddingResponse.json();
          const embedding = embeddingData.embedding;
          
          const { data: conocimientos, error } = await supabase.rpc('match_knowledge', {
            query_embedding: embedding,
            match_threshold: 0.4,
            match_count: 4
          });

          if (!error && conocimientos && conocimientos.length > 0) {
            ragContext = conocimientos
              .map((k: any) => `[Referencia Clínica - ${k.categoria || 'General'}] ${k.contenido}`)
              .join('\n\n');
          }
        }
      } catch (e) {
        console.warn('Advertencia: No se pudo conectar a Ollama para embeddings o Supabase para RAG.', e);
      }
    }

    // 2. Formular strings del paciente
    const patientStr = `Nombre: ${patient.name}\nEdad: ${patient.age} años\nSexo: ${patient.sex === 'M' ? 'Masculino' : patient.sex === 'F' ? 'Femenino' : 'Otro'}\nDNI: ${patient.dni || 'No proporcionado'}\n`;
    
    const vitalSigns = clinicalHistory.vitalSigns || {};
    const vitalsStr = `Presión Arterial: ${vitalSigns.bloodPressure || 'No tomada'}\nFrecuencia Cardíaca: ${vitalSigns.heartRate ? vitalSigns.heartRate + ' lpm' : 'No tomada'}\nTemperatura: ${vitalSigns.temperature ? vitalSigns.temperature + ' °C' : 'No tomada'}\nSaturación de Oxígeno: ${vitalSigns.oxygenSaturation ? vitalSigns.oxygenSaturation + ' %' : 'No tomada'}\nPeso: ${vitalSigns.weight ? vitalSigns.weight + ' kg' : 'No proporcionado'}\nAltura: ${vitalSigns.height ? vitalSigns.height + ' m' : 'No proporcionado'}\n`;

    const imagesStr = (images && images.length > 0) 
      ? images.map((img: any, i: number) => `Imagen ${i+1} (${img.type}): Región anatómica ${img.region || 'No especificada'}. Notas clínicas de la imagen: ${img.notes || 'Sin observaciones.'}`).join('\n')
      : 'No se cargaron imágenes médicas.';

    // 3. Prompting con RAG
    const systemPrompt = `Actúa como un médico especialista de primer nivel en triage y diagnóstico. Analiza el caso del paciente y su historial clínico. Debes generar un análisis de diagnóstico diferencial, evaluación de riesgo, derivaciones a especialidades y una categorización de triage en español.
${ragContext ? `\n=== CONOCIMIENTO CLÍNICO RECUPERADO (RAG) ===\nUtiliza la siguiente información de las guías clínicas como apoyo fundamental para tu diagnóstico y triage:\n${ragContext}\n==============================================\n` : ''}
El resultado debe ser un objeto JSON que siga exactamente la siguiente especificación técnica:
{
  "primaryDiagnosis": "Nombre técnico de la enfermedad principal (p. ej., Infarto Agudo de Miocardio)",
  "confidence": number (entre 1 y 100),
  "differentials": [
    {
      "condition": "Nombre de la enfermedad diferencial",
      "probability": number (entre 1 y 100),
      "evidence": ["Justificación clínica 1", "Justificación clínica 2"]
    }
  ],
  "riskAssessment": [
    {
      "condition": "Posible complicación o riesgo del paciente",
      "level": "low" | "moderate" | "high" | "critical",
      "factors": ["Factor de riesgo 1", "Factor de riesgo 2"],
      "score": number (entre 1 y 100)
    }
  ],
  "referrals": [
    {
      "specialty": "especialidad",
      "urgency": "inmediata" | "dentro de 48h" | "esta semana" | "rutina",
      "reason": "Razón detallada de la derivación",
      "priority": number
    }
  ],
  "triage": {
    "level": number (1 al 5, donde 1 es resucitación/crítico y 5 es no urgente),
    "score": number (0 a 100 indicando severidad de urgencia),
    "notes": "Justificación de este nivel basada en la urgencia y el riesgo del paciente"
  },
  "analysisNotes": "Notas clínicas extensas sobre la lógica médica..."
}

Las especialidades en "referrals" deben ser: cardiología, neumología, neurología, traumatología, gastroenterología, endocrinología, oncología, nefrología, dermatología, oftalmología, medicina interna, urgencias.

Devuelve EXCLUSIVAMENTE el objeto JSON válido sin bloques markdown ni texto extra.`;

    const userPrompt = `
[PACIENTE]
${patientStr}
[SÍNTOMAS Y MOTIVO DE CONSULTA]
Motivo: ${clinicalHistory.chiefComplaint}
Síntomas: ${clinicalHistory.symptoms?.join(', ') || 'No especificados'}
Duración: ${clinicalHistory.symptomDuration}
Medicamentos actuales: ${clinicalHistory.currentMedications || 'Ninguno'}
Alergias: ${clinicalHistory.allergies || 'Ninguna'}
Antecedentes personales: ${clinicalHistory.pastConditions || 'Ninguno'}
Antecedentes familiares: ${clinicalHistory.familyHistory || 'Ninguno'}
Hábitos: Fuma: ${clinicalHistory.smoker ? 'Sí' : 'No'} | Alcohol: ${clinicalHistory.alcoholUse || 'No'}

[SIGNOS VITALES]
${vitalsStr}
[ESTUDIOS DE IMAGEN]
${imagesStr}

Analiza este caso y devuélveme el JSON de diagnóstico.`;

    // 4. Llamada a Ollama (MedGemma)
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 90000);

      const response = await fetch(`${OLLAMA_URL}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: MODEL_NAME,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: `[CASO CLÍNICO DEL PACIENTE]\n${userPrompt}` }
          ],
          stream: false,
          format: 'json',
          options: {
            temperature: 0.15,
            repeat_penalty: 1.3,
            repeat_last_n: 64,
            top_p: 0.9,
            num_predict: 2048
          }
        }),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`Ollama responded with status ${response.status}`);
      }

      const ollamaData = await response.json();
      let rawJsonString = ollamaData.message?.content || ollamaData.response || '';

      rawJsonString = rawJsonString.replace(/^```(?:json)?\s*\n?/i, '').replace(/\n?```\s*$/i, '').trim();

      try {
        const parsedDiagnosis: DiagnosisResult = JSON.parse(rawJsonString);
        
        parsedDiagnosis.id = 'diag-' + Math.random().toString(36).slice(2, 9);
        parsedDiagnosis.analyzedAt = new Date().toISOString();

        // Validar Triage
        if (!parsedDiagnosis.triage) {
          parsedDiagnosis.triage = { level: 3, score: 50, notes: 'Nivel asignado por defecto debido a falta de respuesta del modelo.' };
        } else {
          // Asegurar que level está entre 1 y 5
          let l = Number(parsedDiagnosis.triage.level);
          if (isNaN(l) || l < 1) l = 1;
          if (l > 5) l = 5;
          parsedDiagnosis.triage.level = l as 1|2|3|4|5;
        }

        const validSpecialties: Specialty[] = [
          'cardiología', 'neumología', 'neurología', 'traumatología', 'gastroenterología',
          'endocrinología', 'oncología', 'nefrología', 'dermatología', 'oftalmología',
          'medicina interna', 'urgencias'
        ];

        if (parsedDiagnosis.referrals) {
          parsedDiagnosis.referrals = parsedDiagnosis.referrals.map(ref => {
            const lowSpecialty = (ref.specialty || '').toLowerCase() as Specialty;
            return {
              ...ref,
              specialty: validSpecialties.includes(lowSpecialty) ? lowSpecialty : 'medicina interna',
              urgency: ['inmediata', 'dentro de 48h', 'esta semana', 'rutina'].includes(ref.urgency) ? ref.urgency : 'esta semana'
            };
          });
        }

        // Filtro de Unicidad por condition
        if (parsedDiagnosis.differentials) {
          const seenConditions = new Set<string>();
          parsedDiagnosis.differentials = parsedDiagnosis.differentials.filter(diff => {
            if (!diff.condition) return false;
            const cond = diff.condition.trim().toUpperCase();
            if (seenConditions.has(cond)) return false;
            seenConditions.add(cond);
            return true;
          });
        }

        if (parsedDiagnosis.riskAssessment) {
          parsedDiagnosis.riskAssessment = parsedDiagnosis.riskAssessment.map(risk => {
            const level = (risk.level || 'low').toLowerCase() as RiskLevel;
            return {
              ...risk,
              level: ['low', 'moderate', 'high', 'critical'].includes(level) ? level : 'moderate'
            };
          });
        }

        return NextResponse.json(parsedDiagnosis);
      } catch (parseError) {
        console.error('Error parsing Ollama JSON response, falling back to smart mock:', parseError, rawJsonString);
        return NextResponse.json(generateSmartMock(patient, clinicalHistory, images || []));
      }
    } catch (ollamaError) {
      console.warn('Ollama connection failed, using smart simulation fallback:', ollamaError);
      return NextResponse.json(generateSmartMock(patient, clinicalHistory, images || []));
    }
  } catch (error: any) {
    console.error('Error in analyze API route:', error);
    return NextResponse.json(
      { error: 'Ocurrió un error al procesar el diagnóstico: ' + error.message },
      { status: 500 }
    );
  }
}
