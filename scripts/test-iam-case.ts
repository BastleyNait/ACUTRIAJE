const payload = {
  patient: {
    name: "Carlos Benavidez",
    age: 68,
    sex: "M",
    dni: "11223344"
  },
  clinicalHistory: {
    chiefComplaint: "Paciente varón de 68 años es traído de emergencia por familiares tras presentar de forma súbita pérdida de fuerza marcada en el brazo y pierna derechos, incapacidad para emitir palabras comprensibles (afasia/disartria) y evidente desviación de la comisura labial hacia la izquierda. El cuadro inició hace exactamente 1 hora mientras desayunaba.",
    symptoms: ["Confusión", "Mareos", "Cefalea"], // Usando los tags nativos de tu UI
    symptomDuration: "1 hora",
    currentMedications: "Enalapril 20mg (1 al día), Atorvastatina 40mg (1 al día)",
    allergies: "Ninguna",
    pastConditions: "Hipertensión Arterial, Fibrilación Auricular (FA)",
    familyHistory: "Madre falleció por Accidente Cerebrovascular",
    smoker: false,
    vitalSigns: {
      bloodPressure: "180/105", // Hipertensión severa reactiva
      heartRate: 102,          // Taquicardia leve (asociada a su FA)
      temperature: 36.4,
      oxygenSaturation: 96
    }
  },
  images: [],
  useRag1: true,
  useRag2: true
};

async function runTest() {
  console.log('Iniciando prueba automatizada para el caso ACV Isquémico Agudo...');
  console.log('Enviando payload a http://localhost:3000/api/analyze...');
  
  try {
    const response = await fetch('http://localhost:3000/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      console.error('Error HTTP:', response.status);
      const text = await response.text();
      console.error(text);
      return;
    }

    const data = await response.json();
    console.log('\n✅ RESULTADO DEL MODELO:');
    console.log('=============================================');
    console.log(JSON.stringify(data, null, 2));
    console.log('=============================================');
    
  } catch (error) {
    console.error('Error durante la ejecución de la prueba:', error);
  }
}

runTest();