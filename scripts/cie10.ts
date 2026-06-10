import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import fs from 'fs';
import csv from 'csv-parser';

dotenv.config({ path: '.env.local' });

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
const OLLAMA_URL = 'http://127.0.0.1:11434';
const EMBEDDING_MODEL = 'nomic-embed-text';

// 1. Definir dónde está tu archivo CSV del CIE-10
const CSV_FILE_PATH = './cie-10.csv'; 

async function vectorizarEInsertar(registro: any) {
  // 2. LA MAGIA: Extraer usando los nombres de cabecera reales de tu CSV
  const codigo = registro['code']; 
  const descripcion = registro['description']; 
  
  if (!codigo || !descripcion) return;

  const textoSemantico = `El código CIE-10 ${codigo} corresponde al diagnóstico o síntoma clínico de: ${descripcion}.`;

  console.log(`Vectorizando: ${codigo} - ${descripcion}`);

  try {
    // 3. Generar el Embedding local
    const response = await fetch(`${OLLAMA_URL}/api/embeddings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: EMBEDDING_MODEL, prompt: textoSemantico })
    });
    
    if (!response.ok) {
        throw new Error(`Ollama HTTP Error: ${response.status}`);
    }

    const { embedding } = await response.json();

    // 4. Guardar en Supabase RAG 1 (Knowledge Base)
    await supabase.from('knowledge_base').insert({
      contenido: textoSemantico,
      categoria: 'CIE-10 Diccionario',
      embedding: embedding
    });

  } catch (error) {
    console.error(`Error con ${codigo}:`, error);
  }
}

async function run() {
  console.log("🚀 Iniciando inyección del CIE-10 al RAG 1...");
  const records: any[] = [];

  // Leer primero todo el CSV a memoria
  await new Promise((resolve, reject) => {
    fs.createReadStream(CSV_FILE_PATH)
      .pipe(csv()) // Sin 'headers: false' porque este CSV sí tiene cabeceras
      .on('data', (row) => records.push(row))
      .on('end', resolve)
      .on('error', reject);
  });

  console.log(`📚 Se encontraron ${records.length} registros. Procesando secuencialmente para no reventar Ollama...`);

  // Procesar de a uno por vez (o podés armar lotes, pero así es más seguro para tu máquina local)
  for (const record of records) {
    await vectorizarEInsertar(record);
  }

  console.log("✅ ¡Proceso finalizado! Base de datos vectorial alimentada.");
}

run();