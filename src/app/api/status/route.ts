import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 1500); // 1.5s timeout for fast UI response

    const response = await fetch('http://localhost:11434/api/tags', {
      method: 'GET',
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (response.ok) {
      const data = await response.json();
      const hasMedGemma = data.models?.some((m: any) => m.name.includes('MedGemma') || m.name.includes('medgemma'));
      return NextResponse.json({
        status: 'online',
        model: hasMedGemma ? 'MedGemma 1.5 4b' : (data.models?.[0]?.name || 'MedGemma 1.5 4b'),
        details: 'Ollama local activo'
      });
    }
    
    return NextResponse.json({
      status: 'offline',
      model: 'Simulación Médica',
      details: 'Ollama inactivo'
    });
  } catch (err) {
    return NextResponse.json({
      status: 'offline',
      model: 'Simulación Médica',
      details: 'Usando IA Simulada'
    });
  }
}
