-- Habilitar la extensión pgvector
CREATE EXTENSION IF NOT EXISTS vector;

-- 1. Crear tabla para el RAG 1 (Base de Conocimiento Global: Guías y CIE-10)
CREATE TABLE IF NOT EXISTS knowledge_base (
  id uuid primary key default gen_random_uuid(),
  contenido text not null,
  categoria text,
  embedding vector(768) -- Ajustado a 768 para el modelo nomic-embed-text
);

-- Habilitar Row Level Security (opcional pero recomendado)
ALTER TABLE knowledge_base ENABLE ROW LEVEL SECURITY;

-- Crear política para permitir lectura pública o autenticada
CREATE POLICY "Permitir lectura a todos" ON knowledge_base FOR SELECT USING (true);

-- 2. Crear tabla para el RAG 2 (Historial Longitudinal del Paciente)
CREATE TABLE IF NOT EXISTS pacientes_vectores (
  id_registro uuid primary key default gen_random_uuid(),
  paciente_id uuid not null,
  fecha date not null,
  contenido_clinico text not null,
  embedding vector(768) -- Ajustado a 768
);

-- Habilitar Row Level Security
ALTER TABLE pacientes_vectores ENABLE ROW LEVEL SECURITY;

-- Política de lectura (en producción deberías restringir esto solo al paciente o médico correspondiente)
CREATE POLICY "Permitir lectura del historial" ON pacientes_vectores FOR SELECT USING (true);

-- 3. Crear índices HNSW para búsqueda rápida (Opcional pero recomendado para escalabilidad)
-- (Si los datasets son muy chicos, la búsqueda exhaustiva también funciona bien)
CREATE INDEX ON knowledge_base USING hnsw (embedding vector_cosine_ops);
CREATE INDEX ON pacientes_vectores USING hnsw (embedding vector_cosine_ops);

-- 4. Función RPC para búsqueda en la Base de Conocimiento Global
CREATE OR REPLACE FUNCTION match_knowledge (
  query_embedding vector(768),
  match_threshold float,
  match_count int
)
RETURNS TABLE (
  id uuid,
  contenido text,
  categoria text,
  similarity float
)
LANGUAGE sql STABLE
AS $$
  SELECT
    knowledge_base.id,
    knowledge_base.contenido,
    knowledge_base.categoria,
    1 - (knowledge_base.embedding <=> query_embedding) AS similarity
  FROM knowledge_base
  WHERE 1 - (knowledge_base.embedding <=> query_embedding) > match_threshold
  ORDER BY similarity DESC
  LIMIT match_count;
$$;

-- 5. Función RPC para búsqueda en el Historial del Paciente
CREATE OR REPLACE FUNCTION match_patient_history (
  query_embedding vector(768),
  p_paciente_id uuid,
  match_threshold float,
  match_count int
)
RETURNS TABLE (
  id_registro uuid,
  fecha date,
  contenido_clinico text,
  similarity float
)
LANGUAGE sql STABLE
AS $$
  SELECT
    pacientes_vectores.id_registro,
    pacientes_vectores.fecha,
    pacientes_vectores.contenido_clinico,
    1 - (pacientes_vectores.embedding <=> query_embedding) AS similarity
  FROM pacientes_vectores
  WHERE pacientes_vectores.paciente_id = p_paciente_id
    AND 1 - (pacientes_vectores.embedding <=> query_embedding) > match_threshold
  ORDER BY similarity DESC
  LIMIT match_count;
$$;
