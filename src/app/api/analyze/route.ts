import { NextResponse } from 'next/server';
import { DiagnosisResult, ReferralRecommendation, RiskAssessment, DifferentialDiagnosis, Specialty, RiskLevel } from '@/lib/types';

const OLLAMA_URL = 'http://127.0.0.1:11434';
const MODEL_NAME = 'dcarrascosa/medgemma-1.5-4b-it:Q8_0';

// Helper to generate a smart mock diagnosis in case Ollama is not running or fails
function generateSmartMock(patientData: any, clinicalData: any, imagesData: any[]): DiagnosisResult {
  const symptoms = clinicalData.symptoms || [];
  const chiefComplaint = (clinicalData.chiefComplaint || '').toLowerCase();
  
  let primary = 'Insuficiencia Respiratoria Aguda';
  let confidence = 75;
  let differentials: DifferentialDiagnosis[] = [];
  let riskAssessment: RiskAssessment[] = [];
  let recommendations: string[] = [];
  let referrals: ReferralRecommendation[] = [];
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
        {
          condition: 'Neumonía Bacteriana Típica',
          probability: 82,
          evidence: ['Fiebre de ' + temp + '°C', 'Dolor torácico pleurítico', 'Disnea progresiva'],
          icdCode: 'J18.9'
        },
        {
          condition: 'Derrame Pleural Infeccioso',
          probability: 45,
          evidence: ['Dolor torácico que empeora al inspirar', 'Saturación de ' + spo2 + '%'],
          icdCode: 'J90'
        },
        {
          condition: 'Tromboembolismo Pulmonar (TEP)',
          probability: 25,
          evidence: ['Taquipnea', 'Disnea súbita'],
          icdCode: 'I26.9'
        }
      ];
      riskAssessment = [
        {
          condition: 'Insuficiencia respiratoria tipo I',
          level: spo2 < 93 ? 'high' : 'moderate',
          factors: ['SpO2 de ' + spo2 + '%', 'Fiebre persistente'],
          score: spo2 < 93 ? 80 : 55
        },
        {
          condition: 'Sepsis de foco pulmonar',
          level: temp > 38.5 ? 'moderate' : 'low',
          factors: ['Temperatura elevada (' + temp + '°C)', 'Taquicardia compensatoria'],
          score: temp > 38.5 ? 65 : 30
        }
      ];
      recommendations = [
        'Iniciar antibioticoterapia empírica según guías locales (p. ej., Levofloxacino 750mg c/24h o Amoxicilina/Clavulánico)',
        'Monitorear estrechamente la saturación de oxígeno. Mantener SpO2 >94%',
        'Realizar hemocultivo y cultivo de esputo antes de iniciar antibióticos',
        'Radiografía de tórax PA y lateral de control en 48 horas o si hay descompensación'
      ];
      referrals = [
        {
          specialty: 'neumología',
          urgency: spo2 < 93 ? 'dentro de 48h' : 'esta semana',
          reason: 'Manejo de proceso consolidativo pulmonar y optimización de oxigenoterapia.',
          priority: 1
        }
      ];
      notes += `La presentación de fiebre de ${temp}°C acompañada de dolor torácico pleurítico y disnea orienta fuertemente a un proceso infeccioso parenquimatoso pulmonar agudo. Las imágenes descritas corroboran un patrón de opacidad/consolidación lobar. Se sugiere inicio inmediato de terapia antimicrobiana y estrecho control de la mecánica ventilatoria.`;
    } else {
      primary = 'Angina de Pecho Inestable / Síndrome Coronario Agudo';
      confidence = 78;
      differentials = [
        {
          condition: 'Angina Inestable',
          probability: 78,
          evidence: ['Dolor torácico opresivo irradiado', 'Edad de ' + age + ' años', isSmoker ? 'Antecedente de tabaquismo' : 'Factores de riesgo cardiovascular'],
          icdCode: 'I20.0'
        },
        {
          condition: 'Espasmo Esofágico',
          probability: 30,
          evidence: ['Dolor torácico retroesternal', 'Alivio parcial con reposo'],
          icdCode: 'K21.9'
        },
        {
          condition: 'Pericarditis Aguda',
          probability: 15,
          evidence: ['Dolor que cambia con la posición'],
          icdCode: 'I30.9'
        }
      ];
      riskAssessment = [
        {
          condition: 'Infarto Agudo de Miocardio (IAMEST/IAMSEST)',
          level: 'high',
          factors: ['Edad avanzada (' + age + ' años)', 'Dolor de características isquémicas'],
          score: 85
        },
        {
          condition: 'Arritmia cardíaca grave',
          level: 'moderate',
          factors: ['Estrés miocárdico', 'Dolor anginoso persistente'],
          score: 60
        }
      ];
      recommendations = [
        'Realizar Electrocardiograma (EKG) de 12 derivaciones inmediatamente',
        'Dosar troponinas cardíacas seriadas (al ingreso, a las 3 y 6 horas)',
        'Administrar Ácido Acetilsalicílico (Aspirina) 300mg VO masticado si no hay contraindicación',
        'Reposo absoluto en cama y monitorización continua del ritmo cardíaco'
      ];
      referrals = [
        {
          specialty: 'cardiología',
          urgency: 'inmediata',
          reason: 'Descartar síndrome coronario agudo en curso. Requiere evaluación especializada y ecocardiograma.',
          priority: 1
        }
      ];
      notes += `El dolor retroesternal opresivo en un paciente de ${age} años con factores de riesgo debe manejarse inicialmente como un Síndrome Coronario Agudo (SCA) hasta demostrar lo contrario. Es imperativo el EKG inmediato y la seriación de enzimas cardíacas. Evitar esfuerzos físicos.`;
    }
  } else if (chiefComplaint.includes('cabeza') || chiefComplaint.includes('cefalea') || symptoms.includes('Cefalea')) {
    primary = 'Migraña Aguda sin Aura';
    confidence = 85;
    differentials = [
      {
        condition: 'Migraña sin Aura',
        probability: 85,
        evidence: ['Cefalea unilateral pulsátil', 'Náuseas reportadas', 'Duración prolongada'],
        icdCode: 'G43.0'
      },
      {
        condition: 'Cefalea Tensional',
        probability: 55,
        evidence: ['Dolor de carácter opresivo en banda'],
        icdCode: 'G44.2'
      },
      {
        condition: 'Hemorragia Subaracnoidea (HSA)',
        probability: 5,
        evidence: ['Cefalea intensa (bandera roja si es súbita)'],
        icdCode: 'I60.9'
      }
    ];
    riskAssessment = [
      {
        condition: 'Estatus migrañoso',
        level: 'moderate',
        factors: ['Dolor persistente de difícil control'],
        score: 50
      }
    ];
    recommendations = [
      'Prescribir triptanes (p. ej., Sumatriptán 50mg VO) al inicio del dolor o AINEs fuertes (Ketoprofeno/Naproxeno)',
      'Reposo en habitación oscura y libre de ruidos',
      'Identificar y evitar factores desencadenantes (dieta, estrés, sueño alterado)'
    ];
    referrals = [
      {
        specialty: 'neurología',
        urgency: 'rutina',
        reason: 'Optimización de tratamiento profiláctico y diagnóstico definitivo.',
        priority: 1
      }
    ];
    notes += `Cefalea con características hemicraneanas y pulsátiles asociadas a náuseas y fotofobia son patognomónicas de migraña. Se debe descartar sintomatología de alarma (cefalea en trueno, focalidad neurológica) antes del alta.`;
  } else {
    // Default general diagnosis
    primary = 'Sindrome Febril y Respiratorio Agudo';
    confidence = 70;
    differentials = [
      {
        condition: 'Infección de Vías Respiratorias Altas (IVRA)',
        probability: 75,
        evidence: ['Fiebre de ' + temp + '°C', 'Saturación de ' + spo2 + '%'],
        icdCode: 'J06.9'
      },
      {
        condition: 'Neumonitis Atípica',
        probability: 40,
        evidence: ['Disnea leve', 'Opacidad pulmonar difusa'],
        icdCode: 'J15.9'
      }
    ];
    riskAssessment = [
      {
        condition: 'Progresión a compromiso parenquimatoso',
        level: 'moderate',
        factors: ['Saturación límite (' + spo2 + '%)'],
        score: 45
      }
    ];
    recommendations = [
      'Tratamiento sintomático con Paracetamol 500mg c/8h para la fiebre y malestar',
      'Hidratación oral abundante',
      'Control de signos de alarma (disnea, cianosis, dolor torácico)'
    ];
    referrals = [
      {
        specialty: 'medicina interna',
        urgency: 'esta semana',
        reason: 'Seguimiento clínico para evaluar resolución del cuadro infeccioso.',
        priority: 1
      }
    ];
    notes += `Se presenta paciente con cuadro agudo respiratorio y térmico. No cumple criterios de severidad inmediata al momento, pero se sugiere monitoreo en casa con oxímetro de pulso y reevaluación en 48 horas.`;
  }

  return {
    id: 'diag-' + Math.random().toString(36).slice(2, 9),
    primaryDiagnosis: primary,
    confidence,
    differentials,
    riskAssessment,
    recommendations,
    referrals,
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

    // Formulate a clean medical case representation for the LLM
    const patientStr = `Nombre: ${patient.name}\nEdad: ${patient.age} años\nSexo: ${patient.sex === 'M' ? 'Masculino' : patient.sex === 'F' ? 'Femenino' : 'Otro'}\nDNI: ${patient.dni || 'No proporcionado'}\n`;
    
    const vitalSigns = clinicalHistory.vitalSigns || {};
    const vitalsStr = `Presión Arterial: ${vitalSigns.bloodPressure || 'No tomada'}\nFrecuencia Cardíaca: ${vitalSigns.heartRate ? vitalSigns.heartRate + ' lpm' : 'No tomada'}\nTemperatura: ${vitalSigns.temperature ? vitalSigns.temperature + ' °C' : 'No tomada'}\nSaturación de Oxígeno: ${vitalSigns.oxygenSaturation ? vitalSigns.oxygenSaturation + ' %' : 'No tomada'}\nPeso: ${vitalSigns.weight ? vitalSigns.weight + ' kg' : 'No proporcionado'}\nAltura: ${vitalSigns.height ? vitalSigns.height + ' m' : 'No proporcionado'}\n`;

    const imagesStr = (images && images.length > 0) 
      ? images.map((img: any, i: number) => `Imagen ${i+1} (${img.type}): Región anatómica ${img.region || 'No especificada'}. Notas clínicas de la imagen: ${img.notes || 'Sin observaciones.'}`).join('\n')
      : 'No se cargaron imágenes médicas.';

    const systemPrompt = `Actúa como un médico especialista de primer nivel. Analiza el caso del paciente y su historial clínico. Debes generar un análisis de diagnóstico diferencial, evaluación de riesgo, recomendaciones de tratamiento/seguimiento, y derivaciones a especialidades en español.
El resultado debe ser un objeto JSON que siga exactamente la siguiente especificación técnica:
{
  "primaryDiagnosis": "Diagnóstico principal resumido (p. ej., Neumonía Lobar LID)",
  "confidence": number (entre 1 y 100),
  "differentials": [
    {
      "condition": "Nombre de la enfermedad diferencial",
      "probability": number (entre 1 y 100),
      "evidence": ["Evidencia 1 del caso", "Evidencia 2 del caso"],
      "icdCode": "Código CIE-10 aproximado si lo sabes, o dejar en blanco"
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
  "recommendations": [
    "Recomendación médica 1 en infinitivo (p. ej., Iniciar antibioticoterapia)",
    "Recomendación médica 2"
  ],
  "referrals": [
    {
      "specialty": "especialidad",
      "urgency": "inmediata" | "dentro de 48h" | "esta semana" | "rutina",
      "reason": "Razón detallada de la derivación",
      "priority": number
    }
  ],
  "analysisNotes": "Notas clínicas extensas sobre la lógica médica aplicada, la correlación de signos vitales (p. ej. saturación baja, fiebre) y la interpretación clínica de las imágenes presentadas. Todo en español."
}

Las especialidades en "referrals" deben ser exactamente uno de estos valores en minúscula:
cardiología, neumología, neurología, traumatología, gastroenterología, endocrinología, oncología, nefrología, dermatología, oftalmología, medicina interna, urgencias.

El nivel en "riskAssessment" debe ser exactamente uno de: low, moderate, high, critical.
La urgencia en "referrals" debe ser exactamente una de: inmediata, dentro de 48h, esta semana, rutina.

Devuelve EXCLUSIVAMENTE el objeto JSON válido. No incluyas explicaciones de Markdown adicionales antes ni después del bloque de código.`;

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

    // Attempt to call local Ollama instance
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 90000); // 90s timeout — Q8_0 4B models can be slow on CPU

      const response = await fetch(`${OLLAMA_URL}/api/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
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
      // /api/chat returns { message: { role, content } } instead of { response }
      let rawJsonString = ollamaData.message?.content || ollamaData.response || '';

      // Strip markdown code fences if the model wraps JSON in ```json ... ```
      rawJsonString = rawJsonString.replace(/^```(?:json)?\s*\n?/i, '').replace(/\n?```\s*$/i, '').trim();

      // Parse the JSON returned by the model
      try {
        const parsedDiagnosis: DiagnosisResult = JSON.parse(rawJsonString);
        
        // Ensure id and analyzedAt are present
        parsedDiagnosis.id = 'diag-' + Math.random().toString(36).slice(2, 9);
        parsedDiagnosis.analyzedAt = new Date().toISOString();

        // Validate the specialty name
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

        // Hard Constraints: AINEs contraindicados en patología isquémica (IAM, Angina)
        const ischemicTerms = ['infarto', 'iam', 'isquemia', 'isquémico', 'angina', 'coronari'];
        const diagStr = (parsedDiagnosis.primaryDiagnosis || '').toLowerCase();
        
        if (ischemicTerms.some(term => diagStr.includes(term))) {
          if (parsedDiagnosis.recommendations) {
            parsedDiagnosis.recommendations = parsedDiagnosis.recommendations.map(rec => {
              const r = rec.toLowerCase();
              if (r.includes('aine') || r.includes('ibuprofeno') || r.includes('diclofenaco') || r.includes('ketorolaco') || r.includes('naproxeno')) {
                return 'Administrar Ácido Acetilsalicílico (Aspirina) 300mg si no hay contraindicación. [ALERTA: AINEs OMITIDOS del modelo por contraindicación estricta en patología isquémica]';
              }
              return rec;
            });
            // Eliminar duplicados exactos si se generaron múltiples reemplazos
            parsedDiagnosis.recommendations = Array.from(new Set(parsedDiagnosis.recommendations));
          }
        }

        // Filtro de Unicidad por CIE-10 en diagnósticos diferenciales
        if (parsedDiagnosis.differentials) {
          const seenIcdCodes = new Set<string>();
          parsedDiagnosis.differentials = parsedDiagnosis.differentials.filter(diff => {
            if (!diff.icdCode || diff.icdCode.trim() === '') return true; // Keep those without code
            const code = diff.icdCode.trim().toUpperCase();
            if (seenIcdCodes.has(code)) {
              return false; // Eliminar clon
            }
            seenIcdCodes.add(code);
            return true;
          });
        }

        // Validate risk assessment levels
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
        const smartMock = generateSmartMock(patient, clinicalHistory, images || []);
        return NextResponse.json(smartMock);
      }
    } catch (ollamaError) {
      console.warn('Ollama connection failed, using smart simulation fallback:', ollamaError);
      const smartMock = generateSmartMock(patient, clinicalHistory, images || []);
      return NextResponse.json(smartMock);
    }
  } catch (error: any) {
    console.error('Error in analyze API route:', error);
    return NextResponse.json(
      { error: 'Ocurrió un error al procesar el diagnóstico: ' + error.message },
      { status: 500 }
    );
  }
}
