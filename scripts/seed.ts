import fs from 'fs';
import path from 'path';
import { createClient } from '@supabase/supabase-js';

// Cargar variables de entorno desde .env.local (si es necesario podés usar dotenv)
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

if (!supabaseUrl || !supabaseKey) {
  console.error("Faltan las credenciales de Supabase en .env.local");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

const OLLAMA_URL = 'http://127.0.0.1:11434';
const EMBEDDING_MODEL = 'nomic-embed-text';

// Función para obtener embeddings de Ollama
async function getEmbedding(text: string): Promise<number[] | null> {
  try {
    const response = await fetch(`${OLLAMA_URL}/api/embeddings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: EMBEDDING_MODEL,
        prompt: text
      })
    });
    
    if (!response.ok) throw new Error('Error al obtener embedding');
    
    const data = await response.json();
    return data.embedding;
  } catch (error) {
    console.error('Error generando embedding:', error);
    return null;
  }
}

async function seedDatabase() {
  const dataPath = path.join(process.cwd(), 'groundtruth.json');
  console.log(`Leyendo dataset desde ${dataPath}...`);
  
  const rawData = fs.readFileSync(dataPath, 'utf-8');
  const dataset = JSON.parse(rawData);
  
  // 1. Extraer conocimiento global único (B1)
  const uniqueKnowledge = new Set<string>();
  
  // 2. Extraer historiales por paciente
  const patientHistories = new Map<string, string>();

  dataset.forEach((record: any) => {
    if (record.contexto_B1 && record.contexto_B1.trim() !== '') {
      uniqueKnowledge.add(record.contexto_B1);
    }
    if (record.id_paciente && record.contexto_PCL_RAG && record.contexto_PCL_RAG.trim() !== '') {
      // Tomamos el contexto directamente como si fuera su historial unificado
      patientHistories.set(record.id_paciente, record.contexto_PCL_RAG);
    }
  });

  console.log(`Encontrados ${uniqueKnowledge.size} fragmentos de conocimiento global (Guías/CIE-10).`);
  console.log(`Encontrados ${patientHistories.size} historiales de pacientes únicos.`);

  // Llenar Knowledge Base
  console.log('\n--- POBLANDO RAG 1 (Knowledge Base) ---');
  let kCount = 0;
  for (const text of Array.from(uniqueKnowledge)) {
    const embedding = await getEmbedding(text);
    if (embedding) {
      const { error } = await supabase.from('knowledge_base').insert({
        contenido: text,
        categoria: 'Guías/CIE-10 (Extraído del dataset)',
        embedding: embedding
      });
      if (error) console.error('Error insertando en knowledge_base:', error.message);
      else kCount++;
    }
  }
  console.log(`✅ Insertados ${kCount} registros en knowledge_base.`);

  // Llenar Pacientes Vectores
  console.log('\n--- POBLANDO RAG 2 (Historial de Pacientes) ---');
  let pCount = 0;
  const historyEntries = Array.from(patientHistories.entries());
  for (const [patientId, historyText] of historyEntries) {
    const embedding = await getEmbedding(historyText);
    if (embedding) {
      const { error } = await supabase.from('pacientes_vectores').insert({
        paciente_id: patientId,
        fecha: new Date().toISOString().split('T')[0], // Usamos fecha de hoy para la inserción en lote
        contenido_clinico: historyText,
        embedding: embedding
      });
      if (error) console.error(`Error insertando historial para paciente ${patientId}:`, error.message);
      else pCount++;
    }
  }
  console.log(`✅ Insertados ${pCount} historiales en pacientes_vectores.`);
  console.log('\n¡Población de la base de datos completada exitosamente!');
}

seedDatabase().catch(console.error);
