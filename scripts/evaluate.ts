import fs from 'fs';
import path from 'path';

// Interfaz para la salida esperada del LLM
interface LLMResponse {
  diagnostico_presuntivo: string;
  codigo_cie10: string;
  prioridad: string;
  razonamiento: string;
  especialidad_derivacion?: string;
}

// Configuración
const API_URL = 'http://localhost:3000/api/triage/eval';
const INPUT_FILE = path.join(process.cwd(), 'groundtruth.json');
const OUTPUT_FILE = path.join(process.cwd(), 'metrics.json');
const REPORT_FILE = path.join(process.cwd(), 'public', 'report.html');
const MAX_SAMPLES = 10;

// Helper para calcular métricas de clasificación multiclase (Macro)
function calculateMetrics(yTrue: string[], yPred: string[]) {
  const classes = Array.from(new Set([...yTrue, ...yPred]));
  let macroPrecision = 0;
  let macroRecall = 0;
  let macroF1 = 0;

  for (const cls of classes) {
    let tp = 0, fp = 0, fn = 0;
    for (let i = 0; i < yTrue.length; i++) {
      if (yTrue[i] === cls && yPred[i] === cls) tp++;
      if (yTrue[i] !== cls && yPred[i] === cls) fp++;
      if (yTrue[i] === cls && yPred[i] !== cls) fn++;
    }
    const precision = tp + fp === 0 ? 0 : tp / (tp + fp);
    const recall = tp + fn === 0 ? 0 : tp / (tp + fn);
    const f1 = precision + recall === 0 ? 0 : 2 * (precision * recall) / (precision + recall);
    
    macroPrecision += precision;
    macroRecall += recall;
    macroF1 += f1;
  }
  
  const numClasses = classes.length || 1;
  const accuracy = yTrue.filter((y, i) => y === yPred[i]).length / (yTrue.length || 1);
  
  return {
    precision: macroPrecision / numClasses,
    recall: macroRecall / numClasses,
    f1: macroF1 / numClasses,
    accuracy: accuracy
  };
}

async function runEvaluation() {
  console.log(`Cargando dataset desde ${INPUT_FILE}...`);
  const rawData = fs.readFileSync(INPUT_FILE, 'utf-8');
  let dataset = JSON.parse(rawData);
  
  if (dataset.length > MAX_SAMPLES) {
    dataset = dataset.slice(0, MAX_SAMPLES);
  }

  const results = {
    totalEvaluated: dataset.length,
    conditions: {
      B0: { tiempos: [] as number[], detalles: [] as any[], trueEspec: [] as string[], predEspec: [] as string[], truePrio: [] as string[], predPrio: [] as string[] },
      B1: { tiempos: [] as number[], detalles: [] as any[], trueEspec: [] as string[], predEspec: [] as string[], truePrio: [] as string[], predPrio: [] as string[] },
      PCL_RAG: { tiempos: [] as number[], detalles: [] as any[], trueEspec: [] as string[], predEspec: [] as string[], truePrio: [] as string[], predPrio: [] as string[] }
    }
  };

  for (let i = 0; i < dataset.length; i++) {
    const record = dataset[i];
    console.log(`Evaluando paciente ${i + 1}/${dataset.length} (${record.id_paciente})...`);

    const tests = [
      { name: 'B0', useRag1: false, useRag2: false },
      { name: 'B1', useRag1: true, useRag2: false },
      { name: 'PCL_RAG', useRag1: true, useRag2: true }
    ];

    // Formatear el input como un string unificado para simular lo que mandaría el usuario
    const inputString = `Motivo: ${record.input.motivo_consulta}. Síntomas: ${record.input.sintomas_presentes.join(', ')}. SV: PA ${record.input.signos_vitales.PA}, FC ${record.input.signos_vitales.FC}. Antecedentes: ${record.input.antecedentes_personales}.`;

    for (const test of tests) {
      const start = Date.now();
      let isFormatError = false;
      let parsedData: LLMResponse | null = null;

      try {
        const res = await fetch(API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id_paciente: record.id_paciente,
            queja_actual: inputString, // El endpoint recibía queja_actual
            useRag1: test.useRag1,
            useRag2: test.useRag2
          })
        });

        const json = await res.json();
        
        // Verificamos si devolvió correctamente el json estructurado
        if (!json.success || !json.data.diagnostico_presuntivo) {
          isFormatError = true;
        } else {
          parsedData = json.data;
        }
      } catch (e) {
        isFormatError = true;
      }

      const end = Date.now();
      const timeMs = end - start;

      const conditionResults = results.conditions[test.name as keyof typeof results.conditions];
      conditionResults.tiempos.push(timeMs);
      
      const expectedEspecialidad = record.ground_truth.especialidad_derivacion || "Desconocida";
      const expectedPrioridad = record.ground_truth.prioridad || "0";
      
      let predEspecialidad = "ErrorFormato";
      let predPrioridad = "ErrorFormato";

      if (!isFormatError && parsedData) {
        // Normalizamos strings para que "Cardiología" sea igual a "cardiología"
        predEspecialidad = parsedData.especialidad_derivacion || "FaltaCampo";
        predPrioridad = parsedData.prioridad || "FaltaCampo";
      }

      conditionResults.trueEspec.push(expectedEspecialidad.toLowerCase().trim());
      conditionResults.predEspec.push(predEspecialidad.toLowerCase().trim());
      conditionResults.truePrio.push(expectedPrioridad.toString().trim());
      conditionResults.predPrio.push(predPrioridad.toString().trim());

      const isCorrect = (expectedEspecialidad.toLowerCase().trim() === predEspecialidad.toLowerCase().trim());

      conditionResults.detalles.push({
        id_paciente: record.id_paciente,
        ground_truth: record.ground_truth,
        llm_response: parsedData,
        isCorrect,
        isFormatError,
        timeMs
      });
    }
  }

  // Calcular métricas finales y estructurarlas
  const finalMetrics = {
    totalSamples: results.totalEvaluated,
    metrics: Object.keys(results.conditions).map((condKey) => {
      const cond = results.conditions[condKey as keyof typeof results.conditions];
      const avgTime = cond.tiempos.reduce((a, b) => a + b, 0) / (cond.tiempos.length || 1);
      
      const metricsEspecialidad = calculateMetrics(cond.trueEspec, cond.predEspec);
      const metricsPrioridad = calculateMetrics(cond.truePrio, cond.predPrio);

      // Aproximación RAGAS: Como no tenemos otro LLM evaluando la fe en el contexto (Faithfulness) 
      // ni la precisión del contexto recuperado, hacemos un proxy: 
      // (F1 Especialidad + F1 Prioridad + Tasa de éxito de formato) / 3
      const formatSuccessRate = 1 - (cond.predEspec.filter(e => e === "errorformato").length / results.totalEvaluated);
      const ragasScoreApprox = (metricsEspecialidad.f1 + metricsPrioridad.f1 + formatSuccessRate) / 3;

      return {
        condition: condKey,
        accuracy_especialidad: metricsEspecialidad.accuracy,
        precision_especialidad: metricsEspecialidad.precision,
        recall_especialidad: metricsEspecialidad.recall,
        f1_especialidad: metricsEspecialidad.f1,
        accuracy_prioridad: metricsPrioridad.accuracy,
        f1_prioridad: metricsPrioridad.f1,
        ragas_approx_score: ragasScoreApprox, 
        hallucination_rate: (1 - formatSuccessRate) * 100,
        average_time_ms: avgTime
      };
    })
  };

  fs.writeFileSync(OUTPUT_FILE, JSON.stringify({ summary: finalMetrics, raw: results }, null, 2));
  console.log(`Evaluación completa. Métricas guardadas en ${OUTPUT_FILE}`);
  
  // Generar un HTML con gráficas usando Chart.js
  generarHTML(finalMetrics.metrics);
  console.log(`¡Gráficas dinámicas generadas en ${REPORT_FILE}! Ábrelo en tu navegador.`);
}

function generarHTML(metrics: any[]) {
  const labels = metrics.map(m => m.condition);
  const precisions = metrics.map(m => (m.precision_especialidad * 100).toFixed(2));
  const recalls = metrics.map(m => (m.recall_especialidad * 100).toFixed(2));
  const f1s = metrics.map(m => (m.f1_especialidad * 100).toFixed(2));
  const ragas = metrics.map(m => (m.ragas_approx_score * 100).toFixed(2));

  const html = `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Métricas de Evaluación de Triaje</title>
  <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
  <style>
    body { font-family: 'Inter', system-ui, sans-serif; background: #0f172a; color: #f8fafc; padding: 2rem; margin: 0; }
    h1 { text-align: center; color: #38bdf8; font-weight: 800; letter-spacing: -0.025em; }
    p.subtitle { text-align: center; color: #94a3b8; max-width: 600px; margin: 0 auto 2rem auto; }
    .charts-container { display: flex; flex-wrap: wrap; justify-content: center; gap: 2rem; }
    .chart-box { background: #1e293b; padding: 1.5rem; border-radius: 16px; box-shadow: 0 10px 15px -3px rgba(0,0,0,0.3); width: 100%; max-width: 600px; border: 1px solid #334155; }
  </style>
</head>
<body>
  <h1>Resultados de Evaluación del Modelo</h1>
  <p class="subtitle">Análisis de Precision, Recall, F1 y score aproximado RAGAS (Macro) para la predicción de la especialidad de derivación clínica.</p>
  
  <div class="charts-container">
    <div class="chart-box">
      <canvas id="chartEspecialidad"></canvas>
    </div>
    <div class="chart-box">
      <canvas id="chartRagas"></canvas>
    </div>
  </div>

  <script>
    Chart.defaults.color = '#cbd5e1';
    Chart.defaults.font.family = 'Inter';
    
    const labels = ${JSON.stringify(labels)};
    
    // Gráfica de Precision, Recall, F1
    new Chart(document.getElementById('chartEspecialidad'), {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [
          { label: 'Precision (%)', data: ${JSON.stringify(precisions)}, backgroundColor: '#38bdf8', borderRadius: 4 },
          { label: 'Recall (%)', data: ${JSON.stringify(recalls)}, backgroundColor: '#a78bfa', borderRadius: 4 },
          { label: 'F1-Score (%)', data: ${JSON.stringify(f1s)}, backgroundColor: '#34d399', borderRadius: 4 }
        ]
      },
      options: { 
        responsive: true, 
        plugins: { 
          title: { display: true, text: 'Métricas de Especialidad Médica', color: '#f8fafc', font: { size: 16 } }, 
          legend: { position: 'bottom' } 
        }, 
        scales: { 
          y: { beginAtZero: true, max: 100, grid: { color: '#334155' } }, 
          x: { grid: { display: false } } 
        } 
      }
    });

    // Gráfica de RAGAS aproximado
    new Chart(document.getElementById('chartRagas'), {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [
          { label: 'RAGAS Score Approx (%)', data: ${JSON.stringify(ragas)}, backgroundColor: '#fbbf24', borderRadius: 4 }
        ]
      },
      options: { 
        responsive: true, 
        plugins: { 
          title: { display: true, text: 'RAGAS Approx (Proxy)', color: '#f8fafc', font: { size: 16 } }, 
          legend: { position: 'bottom' } 
        }, 
        scales: { 
          y: { beginAtZero: true, max: 100, grid: { color: '#334155' } }, 
          x: { grid: { display: false } } 
        } 
      }
    });
  </script>
</body>
</html>`;

  const publicDir = path.join(process.cwd(), 'public');
  if (!fs.existsSync(publicDir)) {
    fs.mkdirSync(publicDir);
  }
  const reportPath = path.join(publicDir, 'report.html');
  fs.writeFileSync(reportPath, html);
}

runEvaluation().catch(console.error);
