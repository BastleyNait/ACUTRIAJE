import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// Inicializar cliente de Supabase
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
const supabase = createClient(supabaseUrl, supabaseKey);

const OLLAMA_URL = 'http://127.0.0.1:11434';
const EMBEDDING_MODEL = 'nomic-embed-text';
const GENERATION_MODEL = 'dcarrascosa/medgemma-1.5-4b-it:Q8_0';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { id_paciente, queja_actual, useRag1, useRag2 } = body;

    if (!queja_actual) {
      return NextResponse.json({ error: 'La queja actual es obligatoria' }, { status: 400 });
    }

    // 1. Obtener Embedding de la queja actual
    const embeddingResponse = await fetch(`${OLLAMA_URL}/api/embeddings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: EMBEDDING_MODEL,
        prompt: queja_actual
      })
    });

    if (!embeddingResponse.ok) {
      throw new Error('Fallo al obtener embedding de Ollama');
    }

    const embeddingData = await embeddingResponse.json();
    const embedding = embeddingData.embedding;

    let contextoGlobal = '';
    let contextoHistorial = '';

    // 2. RAG 1: Base de Conocimiento Global (Guías y CIE-10)
    if (useRag1) {
      const { data: conocimientos, error: errorRag1 } = await supabase.rpc('match_knowledge', {
        query_embedding: embedding,
        match_threshold: 0.5, // Ajustable
        match_count: 3
      });

      if (errorRag1) {
        console.error('Error en RAG 1:', errorRag1);
      } else if (conocimientos && conocimientos.length > 0) {
        contextoGlobal = conocimientos
          .map((k: any) => `[Categoría: ${k.categoria || 'Guía/CIE-10'}] ${k.contenido}`)
          .join('\n\n');
      }
    }

    // 3. RAG 2: Historial Longitudinal del Paciente
    if (useRag2 && id_paciente) {
      const { data: historial, error: errorRag2 } = await supabase.rpc('match_patient_history', {
        query_embedding: embedding,
        p_paciente_id: id_paciente, // O patient_id, dependiendo de cómo se defina en SQL
        match_threshold: 0.5, // Ajustable
        match_count: 5
      });

      if (errorRag2) {
        console.error('Error en RAG 2:', errorRag2);
      } else if (historial && historial.length > 0) {
        contextoHistorial = historial
          .map((h: any) => `[Fecha: ${h.fecha}] ${h.contenido_clinico}`)
          .join('\n\n');
      }
    }

    // 4. Construir el Prompt Dinámico
    let promptContext = '';
    
    if (contextoGlobal || contextoHistorial) {
      promptContext += `Utiliza la siguiente información de contexto para fundamentar tu diagnóstico:\n\n`;
      
      if (contextoGlobal) {
        promptContext += `=== GUÍAS CLÍNICAS Y BASE DE CONOCIMIENTO ===\n${contextoGlobal}\n\n`;
      }
      
      if (contextoHistorial) {
        promptContext += `=== HISTORIAL DEL PACIENTE (ENCUENTROS PREVIOS) ===\n${contextoHistorial}\n\n`;
      }
    }

    const prompt = `
Eres un asistente médico experto en triaje. Se te presenta el caso de un paciente.
${promptContext}

CASO ACTUAL:
Queja principal: "${queja_actual}"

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
  "especialidad_derivacion": "Especialidad a derivar (Ej: Medicina Interna, Cirugía General, Endocrinología, Neumología, Cardiología, Neurología, Urología, Gastroenterología, Traumatología, Reumatología, etc.)"
}
`;

    // 5. Inferencia con MedGemma
    const generateResponse = await fetch(`${OLLAMA_URL}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: GENERATION_MODEL,
        prompt: prompt,
        stream: false,
        format: 'json',
        options: {
          temperature: 0.15,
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
      // Intento de fallback si el LLM no retorna JSON estricto
      resultJSON = { 
        diagnostico_presuntivo: "Error al parsear LLM", 
        raw_response: generateData.response 
      };
    }

    return NextResponse.json({
      success: true,
      data: resultJSON,
      metadata: {
        used_rag1: useRag1,
        used_rag2: useRag2,
        context_sources: {
          global_items_retrieved: contextoGlobal ? contextoGlobal.split('\n\n').length : 0,
          history_items_retrieved: contextoHistorial ? contextoHistorial.split('\n\n').length : 0
        }
      }
    });

  } catch (error: any) {
    console.error('Error en triage/eval:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
