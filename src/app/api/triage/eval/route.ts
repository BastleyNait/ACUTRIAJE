import { NextResponse } from 'next/server';

const OLLAMA_URL = 'http://127.0.0.1:11434';
const GENERATION_MODEL = 'dcarrascosa/medgemma-1.5-4b-it:Q8_0';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    // Se reciben los contextos precalculados directamente desde el script evaluador
    const { queja_actual, contexto_B1, contexto_PCL_RAG, useRag1, useRag2 } = body;

    if (!queja_actual) {
      return NextResponse.json({ error: 'La queja actual es obligatoria' }, { status: 400 });
    }

    // Construcción lógica y determinista del contexto
    let promptContext = '';
    
    if (useRag1 && !useRag2) {
      // Condición B1: RAG de Conocimiento General (Extenso)
      promptContext = `Utiliza la siguiente información de contexto para fundamentar tu diagnóstico:\n\n=== GUÍAS CLÍNICAS Y BASE DE CONOCIMIENTO ===\n${contexto_B1}\n\n`;
    } else if (useRag1 && useRag2) {
      // Condición PCL-RAG: Historial Longitudinal del Paciente
      promptContext = `Utiliza la siguiente información de contexto para fundamentar tu diagnóstico:\n\n=== HISTORIAL DEL PACIENTE (ENCUENTROS PREVIOS) ===\n${contexto_PCL_RAG}\n\n`;
    }

    const prompt = `Eres un asistente médico experto en triaje. Se te presenta el caso de un paciente.
${promptContext}
CASO ACTUAL:
Queja principal y signos vitales: "${queja_actual}"

Por favor, realiza una evaluación de triaje.

REGLAS ESTRICTAS DE PRIORIDAD:
- 1: Resucitación (Riesgo vital inminente, shock, ACV agudo, IAM, insuficiencia respiratoria severa).
- 2: Emergencia (Situación de alto riesgo, muy inestable, dolor severo, sangrado activo, descompensación grave).
- 3: Urgencia (Estable hemodinámicamente pero requiere atención médica rápida, dolor moderado a severo).
- 4: Urgencia Menor (Condición aguda que no pone en riesgo la vida, ej. infecciones leves, dolor controlable).
- 5: No urgencia (Consulta ambulatoria, dolores crónicos, seguimiento).

Responde únicamente con un objeto JSON válido con la siguiente estructura:
{
  "diagnostico_presuntivo": "string",
  "codigo_cie10": "string (si aplica)",
  "prioridad": "Número entero del 1 al 5 basado en las reglas de arriba",
  "razonamiento": "Breve justificación médica de la prioridad y diagnóstico",
  "especialidad_derivacion": "Especialidad a derivar"
}`;

    // Inferencia con MedGemma
    const generateResponse = await fetch(`${OLLAMA_URL}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: GENERATION_MODEL,
        prompt: prompt,
        stream: false,
        format: 'json',
        options: {
          temperature: 0.0, // ESTRICTO: 0.0 para reproducibilidad científica
          repeat_penalty: 1.3,
          repeat_last_n: 64,
          top_p: 0.9
        }
      })
    });

    if (!generateResponse.ok) {
      throw new Error('Fallo al generar respuesta de Ollama');
    }

    const generateData = await generateResponse.json();
    let resultJSON;
    
    try {
      resultJSON = JSON.parse(generateData.response);
    } catch (e) {
      resultJSON = { 
        diagnostico_presuntivo: "Error al parsear LLM", 
        raw_response: generateData.response 
      };
    }

    return NextResponse.json({
      success: true,
      data: resultJSON,
      metadata: {
        condition: (!useRag1 && !useRag2) ? "B0" : (useRag1 && !useRag2) ? "B1" : "PCL-RAG"
      }
    });

  } catch (error: any) {
    console.error('Error en triage/eval:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}