import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3000); // 3s timeout

    const response = await fetch('http://127.0.0.1:11434/api/tags', {
      method: 'GET',
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (response.ok) {
      const data = await response.json();
      const models = data.models || [];

      // Look for MedGemma model — exact match first, then generic
      const medgemmaModel = models.find((m: any) =>
        m.name?.includes('dcarrascosa/medgemma')
      ) || models.find((m: any) =>
        m.name?.toLowerCase().includes('medgemma')
      );

      if (medgemmaModel) {
        return NextResponse.json({
          status: 'online',
          model: 'MedGemma 1.5 4B-IT',
          modelFullName: medgemmaModel.name,
          details: 'Ollama local activo',
          meta: {
            size: medgemmaModel.details?.parameter_size || '4.3B',
            quantization: medgemmaModel.details?.quantization_level || 'Q8_0',
            family: medgemmaModel.details?.family || 'gemma3',
          }
        });
      }

      // Ollama is online but MedGemma not found — report first available model
      const firstModel = models[0];
      return NextResponse.json({
        status: 'online',
        model: firstModel?.name || 'Modelo desconocido',
        modelFullName: firstModel?.name || null,
        details: 'Ollama activo — MedGemma no encontrado',
        meta: firstModel?.details ? {
          size: firstModel.details.parameter_size,
          quantization: firstModel.details.quantization_level,
          family: firstModel.details.family,
        } : null
      });
    }
    
    return NextResponse.json({
      status: 'offline',
      model: 'Simulación Médica',
      modelFullName: null,
      details: 'Ollama inactivo',
      meta: null
    });
  } catch {
    return NextResponse.json({
      status: 'offline',
      model: 'Simulación Médica',
      modelFullName: null,
      details: 'Usando IA Simulada',
      meta: null
    });
  }
}

