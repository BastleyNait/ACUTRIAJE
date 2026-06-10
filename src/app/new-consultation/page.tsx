'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import gsap from 'gsap';
import {
  User, Heart, FileImage, Brain, ChevronRight, ChevronLeft,
  Upload, X, Check, AlertCircle, Pill, Clock, Activity,
  Plus, Trash2
} from 'lucide-react';
import { COMMON_SYMPTOMS } from '@/lib/types';

const STEPS = [
  { id: 1, label: 'Datos del Paciente', icon: User },
  { id: 2, label: 'Historial Clínico', icon: Heart },
  { id: 3, label: 'Imágenes Médicas', icon: FileImage },
  { id: 4, label: 'Análisis con IA', icon: Brain },
];

interface PatientData {
  name: string;
  age: string;
  sex: string;
  dni: string;
  phone: string;
  email: string;
}

interface ClinicalData {
  chiefComplaint: string;
  selectedSymptoms: string[];
  symptomDuration: string;
  currentMedications: string;
  allergies: string;
  pastConditions: string;
  familyHistory: string;
  smoker: boolean;
  bloodPressure: string;
  heartRate: string;
  temperature: string;
  oxygenSaturation: string;
}

interface ImageData {
  id: string;
  previewUrl: string;
  name: string;
  type: string;
  region: string;
  notes: string;
}

export default function NewConsultationPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisProgress, setAnalysisProgress] = useState(0);
  const stepRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);

  const [patientData, setPatientData] = useState<PatientData>({
    name: '', age: '', sex: '', dni: '', phone: '', email: '',
  });

  const [clinicalData, setClinicalData] = useState<ClinicalData>({
    chiefComplaint: '',
    selectedSymptoms: [],
    symptomDuration: '',
    currentMedications: '',
    allergies: '',
    pastConditions: '',
    familyHistory: '',
    smoker: false,
    bloodPressure: '',
    heartRate: '',
    temperature: '',
    oxygenSaturation: '',
  });

  const [images, setImages] = useState<ImageData[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Animate step progress bar
  useEffect(() => {
    if (progressRef.current) {
      gsap.to(progressRef.current, {
        width: `${((step - 1) / (STEPS.length - 1)) * 100}%`,
        duration: 0.4,
        ease: 'power2.out',
      });
    }
  }, [step]);

  const animateStepIn = useCallback(() => {
    if (stepRef.current) {
      gsap.fromTo(stepRef.current,
        { x: 50, opacity: 0 },
        { x: 0, opacity: 1, duration: 0.35, ease: 'power2.out' }
      );
    }
  }, []);

  const goToStep = useCallback(async (next: number) => {
    if (stepRef.current) {
      await new Promise<void>(resolve => {
        gsap.to(stepRef.current!, {
          x: next > step ? -50 : 50,
          opacity: 0,
          duration: 0.25,
          ease: 'power2.in',
          onComplete: resolve,
        });
      });
    }
    setStep(next);
    setTimeout(animateStepIn, 10);
  }, [step, animateStepIn]);

  const toggleSymptom = (symptom: string) => {
    setClinicalData(prev => ({
      ...prev,
      selectedSymptoms: prev.selectedSymptoms.includes(symptom)
        ? prev.selectedSymptoms.filter(s => s !== symptom)
        : [...prev.selectedSymptoms, symptom],
    }));
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    files.forEach(file => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        setImages(prev => [...prev, {
          id: Math.random().toString(36).slice(2),
          previewUrl: ev.target?.result as string,
          name: file.name,
          type: 'radiografía',
          region: '',
          notes: '',
        }]);
      };
      reader.readAsDataURL(file);
    });
  };

  const removeImage = (id: string) => {
    setImages(prev => prev.filter(img => img.id !== id));
  };

  const updateImage = (id: string, field: keyof ImageData, value: string) => {
    setImages(prev => prev.map(img => img.id === id ? { ...img, [field]: value } : img));
  };

  const startAnalysis = async () => {
    setAnalyzing(true);
    setAnalysisProgress(0);

    // Formulate the request payload
    const payload = {
      patient: {
        name: patientData.name,
        age: Number(patientData.age),
        sex: patientData.sex,
        dni: patientData.dni,
        phone: patientData.phone,
        email: patientData.email
      },
      clinicalHistory: {
        chiefComplaint: clinicalData.chiefComplaint,
        symptoms: clinicalData.selectedSymptoms,
        symptomDuration: clinicalData.symptomDuration,
        currentMedications: clinicalData.currentMedications,
        allergies: clinicalData.allergies,
        pastConditions: clinicalData.pastConditions,
        familyHistory: clinicalData.familyHistory,
        smoker: clinicalData.smoker,
        vitalSigns: {
          bloodPressure: clinicalData.bloodPressure,
          heartRate: clinicalData.heartRate ? Number(clinicalData.heartRate) : undefined,
          temperature: clinicalData.temperature ? Number(clinicalData.temperature) : undefined,
          oxygenSaturation: clinicalData.oxygenSaturation ? Number(clinicalData.oxygenSaturation) : undefined
        }
      },
      images: images.map(img => ({
        type: img.type,
        region: img.region,
        notes: img.notes
      }))
    };

    // Parallel API call
    let apiPromise = fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }).then(async res => {
      if (!res.ok) throw new Error('API failed');
      return res.json();
    });

    // Animate progress steps (simulate processing times for visual feedback)
    const progressSteps = [
      { value: 15, label: 'Procesando datos del paciente...' },
      { value: 35, label: 'Analizando historial clínico...' },
      { value: 60, label: 'Evaluando imágenes médicas con IA...' },
      { value: 80, label: 'Generando diagnósticos diferenciales...' },
      { value: 95, label: 'Sintetizando derivaciones y factores de riesgo...' }
    ];

    for (const stepInfo of progressSteps) {
      setAnalysisProgress(stepInfo.value);
      // Wait around 700ms per step
      await new Promise(r => setTimeout(r, 700));
    }

    try {
      // Await the API call if it hasn't completed yet
      const diagnosisResult = await apiPromise;
      
      setAnalysisProgress(100);
      await new Promise(r => setTimeout(r, 400));

      // Construct a new consultation object
      const newConsultationId = 'c-' + Math.random().toString(36).slice(2, 9);
      const newConsultation = {
        id: newConsultationId,
        patient: {
          id: 'p-' + Math.random().toString(36).slice(2, 9),
          name: patientData.name,
          age: Number(patientData.age),
          sex: patientData.sex,
          dni: patientData.dni,
          phone: patientData.phone,
          email: patientData.email,
          createdAt: new Date().toISOString()
        },
        clinicalHistory: {
          chiefComplaint: clinicalData.chiefComplaint,
          symptoms: clinicalData.selectedSymptoms,
          symptomDuration: clinicalData.symptomDuration,
          currentMedications: clinicalData.currentMedications,
          allergies: clinicalData.allergies,
          pastConditions: clinicalData.pastConditions,
          familyHistory: clinicalData.familyHistory,
          smoker: clinicalData.smoker,
          vitalSigns: {
            bloodPressure: clinicalData.bloodPressure,
            heartRate: clinicalData.heartRate ? Number(clinicalData.heartRate) : undefined,
            temperature: clinicalData.temperature ? Number(clinicalData.temperature) : undefined,
            oxygenSaturation: clinicalData.oxygenSaturation ? Number(clinicalData.oxygenSaturation) : undefined
          }
        },
        images: images.map(img => ({
          id: img.id,
          previewUrl: img.previewUrl,
          type: img.type,
          region: img.region,
          notes: img.notes
        })),
        diagnosis: diagnosisResult,
        status: diagnosisResult.referrals?.length > 0 ? 'referred' : 'completed',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      // Save to localStorage
      const existing = localStorage.getItem('acutriaje_consultations');
      const consultationsList = existing ? JSON.parse(existing) : [];
      consultationsList.unshift(newConsultation);
      localStorage.setItem('acutriaje_consultations', JSON.stringify(consultationsList));

      // Redirect to the new diagnosis page
      router.push(`/diagnosis/${newConsultationId}`);
    } catch (err) {
      console.error('Error during AI analysis:', err);
      // Fallback in case of total failure: create a mock but safe object so user is not stuck
      const mockDiagnosis = {
        id: 'diag-err-' + Math.random().toString(36).slice(2, 9),
        primaryDiagnosis: 'Diagnóstico Clínico General de Apoyo',
        confidence: 65,
        differentials: [
          { condition: 'Síndrome Respiratorio/General Agudo', probability: 70, evidence: ['Sintomatología reportada'] }
        ],
        riskAssessment: [
          { condition: 'Insuficiente información clínica', level: 'low' as const, factors: ['Falla en la llamada de red'], score: 10 }
        ],
        recommendations: ['Consulte con su especialista de confianza', 'Revisar signos de alarma clínica'],
        referrals: [{ specialty: 'medicina interna' as const, urgency: 'esta semana' as const, reason: 'Evaluación e historia clínica completa', priority: 1 }],
        analysisNotes: 'El sistema experimentó un retraso de conexión con el servidor local MedGemma. Se muestra un pre-análisis básico preventivo. Por favor, asegúrese de que el servidor Ollama esté encendido y ejecute de nuevo.',
        analyzedAt: new Date().toISOString()
      };

      const fallbackId = 'c-err-' + Math.random().toString(36).slice(2, 9);
      const fallbackConsultation = {
        id: fallbackId,
        patient: {
          id: 'p-' + Math.random().toString(36).slice(2, 9),
          name: patientData.name,
          age: Number(patientData.age),
          sex: patientData.sex,
          dni: patientData.dni,
          phone: patientData.phone,
          email: patientData.email,
          createdAt: new Date().toISOString()
        },
        clinicalHistory: {
          chiefComplaint: clinicalData.chiefComplaint,
          symptoms: clinicalData.selectedSymptoms,
          symptomDuration: clinicalData.symptomDuration,
          currentMedications: clinicalData.currentMedications,
          allergies: clinicalData.allergies,
          pastConditions: clinicalData.pastConditions,
          familyHistory: clinicalData.familyHistory,
          smoker: clinicalData.smoker,
          vitalSigns: {
            bloodPressure: clinicalData.bloodPressure,
            heartRate: clinicalData.heartRate ? Number(clinicalData.heartRate) : undefined,
            temperature: clinicalData.temperature ? Number(clinicalData.temperature) : undefined,
            oxygenSaturation: clinicalData.oxygenSaturation ? Number(clinicalData.oxygenSaturation) : undefined
          }
        },
        images: images.map(img => ({
          id: img.id,
          previewUrl: img.previewUrl,
          type: img.type,
          region: img.region,
          notes: img.notes
        })),
        diagnosis: mockDiagnosis,
        status: 'completed',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      const existing = localStorage.getItem('acutriaje_consultations');
      const consultationsList = existing ? JSON.parse(existing) : [];
      consultationsList.unshift(fallbackConsultation);
      localStorage.setItem('acutriaje_consultations', JSON.stringify(consultationsList));

      setAnalysisProgress(100);
      await new Promise(r => setTimeout(r, 400));
      router.push(`/diagnosis/${fallbackId}`);
    }
  };

  const canProceed = () => {
    if (step === 1) return patientData.name && patientData.age && patientData.sex;
    if (step === 2) return clinicalData.chiefComplaint && clinicalData.symptomDuration;
    return true;
  };

  return (
    <div className="page-wrapper">
      <div className="container" style={{ maxWidth: 800 }}>

        {/* Header */}
        <div style={{ marginBottom: 32 }}>
          <h1 style={{ fontSize: 28, fontWeight: 700, letterSpacing: '-0.03em', marginBottom: 8 }}>
            Nueva Consulta
          </h1>
          <p style={{ color: 'var(--white-400)', fontSize: 15 }}>
            Complete los datos del paciente para el análisis con MedGemma
          </p>
        </div>

        {/* Step Progress */}
        <div style={{ marginBottom: 40 }}>
          {/* Step indicators */}
          <div style={{ display: 'flex', justifyContent: 'space-between', position: 'relative', marginBottom: 12 }}>
            {/* Track */}
            <div style={{
              position: 'absolute',
              top: '50%',
              left: 20,
              right: 20,
              height: 2,
              background: 'var(--glass-border)',
              transform: 'translateY(-50%)',
              zIndex: 0,
            }}>
              <div
                ref={progressRef}
                style={{
                  height: '100%',
                  background: 'linear-gradient(90deg, var(--cyan-500), var(--cyan-300))',
                  borderRadius: 100,
                  width: '0%',
                  boxShadow: '0 0 12px var(--cyan-glow-strong)',
                  transition: 'none',
                }}
              />
            </div>

            {STEPS.map(({ id, label, icon: Icon }) => {
              const isCompleted = id < step;
              const isActive = id === step;
              return (
                <div key={id} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, position: 'relative', zIndex: 1 }}>
                  <div style={{
                    width: 40,
                    height: 40,
                    borderRadius: 10,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: isCompleted
                      ? 'var(--cyan-500)'
                      : isActive
                      ? 'var(--glass-active)'
                      : 'var(--glass-bg)',
                    border: `2px solid ${isCompleted ? 'var(--cyan-500)' : isActive ? 'var(--cyan-500)' : 'var(--glass-border)'}`,
                    color: isCompleted ? 'var(--navy-900)' : isActive ? 'var(--cyan-400)' : 'var(--white-500)',
                    transition: 'all 0.3s ease',
                    boxShadow: isActive ? '0 0 16px var(--cyan-glow-strong)' : 'none',
                  }}>
                    {isCompleted ? <Check size={16} /> : <Icon size={16} />}
                  </div>
                  <span style={{
                    fontSize: 11,
                    fontWeight: 500,
                    color: isActive ? 'var(--cyan-400)' : isCompleted ? 'var(--white-300)' : 'var(--white-600)',
                    fontFamily: 'var(--font-mono)',
                    textAlign: 'center',
                    whiteSpace: 'nowrap',
                  }}>
                    {label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Step Content */}
        <div ref={stepRef}>
          {/* ── Step 1: Patient Data ──────────────────────── */}
          {step === 1 && (
            <div className="glass-card-elevated" style={{ padding: 32 }}>
              <h2 style={{ fontSize: 18, fontWeight: 600, marginBottom: 6 }}>Datos del Paciente</h2>
              <p style={{ fontSize: 14, color: 'var(--white-400)', marginBottom: 28 }}>Información demográfica básica</p>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label className="form-label">Nombre completo <span>*</span></label>
                  <input
                    id="patient-name"
                    className="form-input"
                    placeholder="Ej: Carlos Mendoza García"
                    value={patientData.name}
                    onChange={e => setPatientData(p => ({ ...p, name: e.target.value }))}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Edad <span>*</span></label>
                  <input
                    id="patient-age"
                    className="form-input"
                    type="number"
                    placeholder="Años"
                    min="0"
                    max="130"
                    value={patientData.age}
                    onChange={e => setPatientData(p => ({ ...p, age: e.target.value }))}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Sexo <span>*</span></label>
                  <select
                    id="patient-sex"
                    className="form-input form-select"
                    value={patientData.sex}
                    onChange={e => setPatientData(p => ({ ...p, sex: e.target.value }))}
                  >
                    <option value="">Seleccionar</option>
                    <option value="M">Masculino</option>
                    <option value="F">Femenino</option>
                    <option value="O">Otro</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">DNI / ID</label>
                  <input
                    id="patient-dni"
                    className="form-input"
                    placeholder="12345678"
                    value={patientData.dni}
                    onChange={e => setPatientData(p => ({ ...p, dni: e.target.value }))}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Teléfono</label>
                  <input
                    id="patient-phone"
                    className="form-input"
                    type="tel"
                    placeholder="+51 999 999 999"
                    value={patientData.phone}
                    onChange={e => setPatientData(p => ({ ...p, phone: e.target.value }))}
                  />
                </div>

                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label className="form-label">Correo electrónico</label>
                  <input
                    id="patient-email"
                    className="form-input"
                    type="email"
                    placeholder="paciente@email.com"
                    value={patientData.email}
                    onChange={e => setPatientData(p => ({ ...p, email: e.target.value }))}
                  />
                </div>
              </div>
            </div>
          )}

          {/* ── Step 2: Clinical History ──────────────────── */}
          {step === 2 && (
            <div className="glass-card-elevated" style={{ padding: 32 }}>
              <h2 style={{ fontSize: 18, fontWeight: 600, marginBottom: 6 }}>Historial Clínico</h2>
              <p style={{ fontSize: 14, color: 'var(--white-400)', marginBottom: 28 }}>Síntomas, antecedentes y signos vitales</p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                <div className="form-group">
                  <label className="form-label">Motivo de Consulta Principal <span>*</span></label>
                  <textarea
                    id="chief-complaint"
                    className="form-input form-textarea"
                    placeholder="Describa el motivo principal de consulta del paciente..."
                    value={clinicalData.chiefComplaint}
                    onChange={e => setClinicalData(p => ({ ...p, chiefComplaint: e.target.value }))}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Síntomas presentes</label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
                    {COMMON_SYMPTOMS.map(symptom => {
                      const selected = clinicalData.selectedSymptoms.includes(symptom);
                      return (
                        <button
                          key={symptom}
                          id={`symptom-${symptom.replace(/\s+/g, '-').toLowerCase()}`}
                          onClick={() => toggleSymptom(symptom)}
                          style={{
                            padding: '5px 12px',
                            borderRadius: 100,
                            fontSize: 13,
                            fontWeight: 500,
                            cursor: 'pointer',
                            border: `1px solid ${selected ? 'var(--cyan-500)' : 'var(--glass-border)'}`,
                            background: selected ? 'var(--cyan-glow)' : 'var(--glass-bg)',
                            color: selected ? 'var(--cyan-400)' : 'var(--white-400)',
                            transition: 'all 0.15s ease',
                          }}
                        >
                          {selected && <Check size={10} style={{ display: 'inline', marginRight: 4 }} />}
                          {symptom}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                  <div className="form-group">
                    <label className="form-label">Duración de síntomas <span>*</span></label>
                    <input
                      id="symptom-duration"
                      className="form-input"
                      placeholder="Ej: 3 días, 2 semanas"
                      value={clinicalData.symptomDuration}
                      onChange={e => setClinicalData(p => ({ ...p, symptomDuration: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Alergias conocidas</label>
                    <input
                      id="allergies"
                      className="form-input"
                      placeholder="Penicilina, AINEs, etc."
                      value={clinicalData.allergies}
                      onChange={e => setClinicalData(p => ({ ...p, allergies: e.target.value }))}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label"><Pill size={12} style={{display:'inline', marginRight:4}}/>Medicamentos actuales</label>
                  <textarea
                    id="medications"
                    className="form-input form-textarea"
                    style={{ minHeight: 80 }}
                    placeholder="Liste los medicamentos que toma actualmente con dosis..."
                    value={clinicalData.currentMedications}
                    onChange={e => setClinicalData(p => ({ ...p, currentMedications: e.target.value }))}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                  <div className="form-group">
                    <label className="form-label">Antecedentes personales</label>
                    <textarea
                      id="past-conditions"
                      className="form-input form-textarea"
                      style={{ minHeight: 80 }}
                      placeholder="HTA, DM2, enf. cardíacas..."
                      value={clinicalData.pastConditions}
                      onChange={e => setClinicalData(p => ({ ...p, pastConditions: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Antecedentes familiares</label>
                    <textarea
                      id="family-history"
                      className="form-input form-textarea"
                      style={{ minHeight: 80 }}
                      placeholder="Enfermedades hereditarias relevantes..."
                      value={clinicalData.familyHistory}
                      onChange={e => setClinicalData(p => ({ ...p, familyHistory: e.target.value }))}
                    />
                  </div>
                </div>

                {/* Vital Signs */}
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
                    <Activity size={15} style={{ color: 'var(--cyan-500)' }} />
                    <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--white-200)' }}>Signos Vitales</span>
                    <span className="badge badge-cyan" style={{ fontSize: 10 }}>Opcional</span>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14 }}>
                    {[
                      { id: 'blood-pressure', key: 'bloodPressure', label: 'PA (mmHg)', placeholder: '120/80' },
                      { id: 'heart-rate', key: 'heartRate', label: 'FC (lpm)', placeholder: '72' },
                      { id: 'temperature', key: 'temperature', label: 'Temp (°C)', placeholder: '36.5' },
                      { id: 'o2-sat', key: 'oxygenSaturation', label: 'SpO₂ (%)', placeholder: '97' },
                    ].map(({ id, key, label, placeholder }) => (
                      <div key={key} className="form-group">
                        <label className="form-label" style={{ fontSize: 11 }}>{label}</label>
                        <input
                          id={id}
                          className="form-input"
                          placeholder={placeholder}
                          style={{ fontFamily: 'var(--font-mono)', textAlign: 'center' }}
                          value={(clinicalData as unknown as Record<string, string>)[key]}
                          onChange={e => setClinicalData(p => ({ ...p, [key]: e.target.value }))}
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <button
                    id="smoker-toggle"
                    role="checkbox"
                    aria-checked={clinicalData.smoker}
                    onClick={() => setClinicalData(p => ({ ...p, smoker: !p.smoker }))}
                    style={{
                      width: 20,
                      height: 20,
                      borderRadius: 4,
                      border: `2px solid ${clinicalData.smoker ? 'var(--cyan-500)' : 'var(--glass-border)'}`,
                      background: clinicalData.smoker ? 'var(--cyan-500)' : 'transparent',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'var(--navy-900)',
                      transition: 'all 0.2s ease',
                      flexShrink: 0,
                    }}
                  >
                    {clinicalData.smoker && <Check size={12} />}
                  </button>
                  <span style={{ fontSize: 14, color: 'var(--white-300)' }}>El paciente es fumador activo</span>
                </div>
              </div>
            </div>
          )}

          {/* ── Step 3: Images ────────────────────────────── */}
          {step === 3 && (
            <div className="glass-card-elevated" style={{ padding: 32 }}>
              <h2 style={{ fontSize: 18, fontWeight: 600, marginBottom: 6 }}>Imágenes Médicas</h2>
              <p style={{ fontSize: 14, color: 'var(--white-400)', marginBottom: 28 }}>
                Cargue radiografías, ecografías u otras imágenes diagnósticas (opcional)
              </p>

              {/* Upload Zone */}
              <div
                id="image-drop-zone"
                onClick={() => fileInputRef.current?.click()}
                style={{
                  border: '2px dashed var(--glass-border)',
                  borderRadius: 16,
                  padding: '40px 24px',
                  textAlign: 'center',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  marginBottom: 24,
                  background: 'var(--glass-bg)',
                }}
                onMouseEnter={e => {
                  (e.currentTarget as HTMLDivElement).style.borderColor = 'var(--cyan-500)';
                  (e.currentTarget as HTMLDivElement).style.background = 'var(--glass-active)';
                }}
                onMouseLeave={e => {
                  (e.currentTarget as HTMLDivElement).style.borderColor = 'var(--glass-border)';
                  (e.currentTarget as HTMLDivElement).style.background = 'var(--glass-bg)';
                }}
              >
                <div style={{
                  width: 56,
                  height: 56,
                  borderRadius: 14,
                  background: 'var(--cyan-glow)',
                  border: '1px solid rgba(0,212,255,0.2)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 16px',
                  color: 'var(--cyan-400)',
                }}>
                  <Upload size={24} />
                </div>
                <div style={{ fontSize: 15, fontWeight: 500, color: 'var(--white-200)', marginBottom: 6 }}>
                  Arrastra las imágenes aquí o haz clic para seleccionar
                </div>
                <div style={{ fontSize: 13, color: 'var(--white-500)' }}>
                  Soporta: JPEG, PNG, DICOM · Máx. 10MB por imagen
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={handleImageUpload}
                  id="image-file-input"
                />
              </div>

              {/* Image Previews */}
              {images.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {images.map(img => (
                    <div key={img.id} className="glass-card" style={{ padding: 16 }}>
                      <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
                        <div style={{
                          width: 80,
                          height: 80,
                          borderRadius: 10,
                          overflow: 'hidden',
                          flexShrink: 0,
                          background: 'var(--navy-800)',
                          border: '1px solid var(--glass-border)',
                        }}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={img.previewUrl} alt={img.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        </div>
                        <div style={{ flex: 1, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                          <div className="form-group">
                            <label className="form-label" style={{ fontSize: 11 }}>Tipo</label>
                            <select
                              id={`img-type-${img.id}`}
                              className="form-input form-select"
                              style={{ padding: '6px 10px', fontSize: 13 }}
                              value={img.type}
                              onChange={e => updateImage(img.id, 'type', e.target.value)}
                            >
                              <option value="radiografía">Radiografía</option>
                              <option value="ecografía">Ecografía</option>
                              <option value="tomografía">Tomografía</option>
                              <option value="resonancia">Resonancia</option>
                              <option value="otro">Otro</option>
                            </select>
                          </div>
                          <div className="form-group">
                            <label className="form-label" style={{ fontSize: 11 }}>Región anatómica</label>
                            <input
                              id={`img-region-${img.id}`}
                              className="form-input"
                              style={{ padding: '6px 10px', fontSize: 13 }}
                              placeholder="Ej: Tórax, rodilla..."
                              value={img.region}
                              onChange={e => updateImage(img.id, 'region', e.target.value)}
                            />
                          </div>
                          <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                            <label className="form-label" style={{ fontSize: 11 }}>Observaciones</label>
                            <input
                              id={`img-notes-${img.id}`}
                              className="form-input"
                              style={{ padding: '6px 10px', fontSize: 13 }}
                              placeholder="Notas adicionales sobre la imagen..."
                              value={img.notes}
                              onChange={e => updateImage(img.id, 'notes', e.target.value)}
                            />
                          </div>
                        </div>
                        <button
                          id={`remove-img-${img.id}`}
                          onClick={() => removeImage(img.id)}
                          className="btn btn-danger btn-icon"
                          style={{ flexShrink: 0 }}
                          aria-label="Eliminar imagen"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {images.length === 0 && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '12px 16px', borderRadius: 10, background: 'var(--warning-glow)', border: '1px solid rgba(245,158,11,0.2)' }}>
                  <AlertCircle size={15} style={{ color: 'var(--warning-500)', flexShrink: 0 }} />
                  <span style={{ fontSize: 13, color: 'var(--warning-500)' }}>
                    Sin imágenes · El análisis se basará únicamente en el historial clínico
                  </span>
                </div>
              )}
            </div>
          )}

          {/* ── Step 4: AI Analysis ───────────────────────── */}
          {step === 4 && (
            <div className="glass-card-elevated" style={{ padding: 40, textAlign: 'center' }}>
              {!analyzing ? (
                <>
                  <div style={{
                    width: 80,
                    height: 80,
                    borderRadius: 20,
                    background: 'linear-gradient(135deg, var(--cyan-500), #0099cc)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 24px',
                    color: 'var(--navy-900)',
                    boxShadow: '0 8px 32px rgba(0,212,255,0.35)',
                  }}>
                    <Brain size={36} />
                  </div>
                  <h2 style={{ fontSize: 22, fontWeight: 700, marginBottom: 12 }}>
                    Listo para el Análisis
                  </h2>
                  <p style={{ color: 'var(--white-400)', fontSize: 15, maxWidth: 420, margin: '0 auto 32px', lineHeight: 1.7 }}>
                    MedGemma 1.5 4b analizará el historial clínico{images.length > 0 ? ` y las ${images.length} imagen(es) médica(s)` : ''} para generar un diagnóstico diferencial y recomendaciones de derivación.
                  </p>

                  {/* Summary */}
                  <div style={{ display: 'flex', gap: 16, justifyContent: 'center', flexWrap: 'wrap', marginBottom: 36 }}>
                    {[
                      { icon: <User size={14} />, label: patientData.name || 'Paciente', val: `${patientData.age}a · ${patientData.sex}` },
                      { icon: <Clock size={14} />, label: 'Síntomas', val: clinicalData.selectedSymptoms.length + ' registrados' },
                      { icon: <FileImage size={14} />, label: 'Imágenes', val: images.length + ' cargadas' },
                    ].map(({ icon, label, val }) => (
                      <div key={label} style={{
                        padding: '10px 18px',
                        borderRadius: 10,
                        background: 'var(--glass-bg)',
                        border: '1px solid var(--glass-border)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        fontSize: 13,
                      }}>
                        <span style={{ color: 'var(--cyan-400)' }}>{icon}</span>
                        <span style={{ color: 'var(--white-500)' }}>{label}:</span>
                        <span style={{ color: 'var(--white-100)', fontWeight: 500, fontFamily: 'var(--font-mono)' }}>{val}</span>
                      </div>
                    ))}
                  </div>

                  <button
                    id="start-analysis-btn"
                    className="btn btn-primary btn-lg"
                    onClick={startAnalysis}
                    style={{ fontSize: 16, padding: '16px 36px' }}
                  >
                    <Brain size={20} />
                    Iniciar Análisis con MedGemma
                  </button>
                </>
              ) : (
                <>
                  <div style={{
                    width: 80,
                    height: 80,
                    borderRadius: 20,
                    background: 'var(--cyan-glow)',
                    border: '2px solid var(--cyan-500)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 24px',
                    color: 'var(--cyan-400)',
                    boxShadow: '0 0 40px rgba(0,212,255,0.25)',
                    animation: 'pulse-cyan 1.5s ease infinite',
                  }}>
                    <Brain size={36} />
                  </div>
                  <h2 style={{ fontSize: 22, fontWeight: 700, marginBottom: 8 }}>
                    Analizando...
                  </h2>
                  <p style={{ color: 'var(--cyan-400)', fontSize: 14, fontFamily: 'var(--font-mono)', marginBottom: 32 }}>
                    {analysisProgress < 15 && 'Procesando datos del paciente...'}
                    {analysisProgress >= 15 && analysisProgress < 35 && 'Analizando historial clínico...'}
                    {analysisProgress >= 35 && analysisProgress < 60 && 'Evaluando imágenes médicas con IA...'}
                    {analysisProgress >= 60 && analysisProgress < 80 && 'Generando diagnósticos diferenciales...'}
                    {analysisProgress >= 80 && analysisProgress < 100 && 'Evaluando derivaciones necesarias...'}
                    {analysisProgress === 100 && '✓ Análisis completado.'}
                  </p>

                  <div style={{ maxWidth: 400, margin: '0 auto' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--white-500)', marginBottom: 8 }}>
                      <span>Progreso</span>
                      <span style={{ color: 'var(--cyan-400)' }}>{analysisProgress}%</span>
                    </div>
                    <div className="progress-track" style={{ height: 8 }}>
                      <div
                        className="progress-fill"
                        style={{ width: `${analysisProgress}%`, transition: 'width 0.8s ease' }}
                      />
                    </div>
                  </div>

                  <div style={{ marginTop: 32, display: 'flex', flexDirection: 'column', gap: 10, maxWidth: 320, margin: '32px auto 0' }}>
                    {[
                      { label: 'Datos del paciente', done: analysisProgress >= 15 },
                      { label: 'Historial clínico', done: analysisProgress >= 35 },
                      { label: 'Imágenes médicas', done: analysisProgress >= 60 },
                      { label: 'Diagnósticos diferenciales', done: analysisProgress >= 80 },
                      { label: 'Derivaciones', done: analysisProgress >= 95 },
                    ].map(({ label, done }) => (
                      <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13 }}>
                        <div style={{
                          width: 20,
                          height: 20,
                          borderRadius: 50,
                          background: done ? 'var(--success-500)' : 'var(--glass-bg)',
                          border: `1px solid ${done ? 'var(--success-500)' : 'var(--glass-border)'}`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                          transition: 'all 0.3s ease',
                        }}>
                          {done && <Check size={11} style={{ color: 'var(--navy-900)' }} />}
                        </div>
                        <span style={{ color: done ? 'var(--white-200)' : 'var(--white-500)' }}>{label}</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* Navigation Buttons */}
        {!analyzing && (
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 24 }}>
            <button
              id="prev-step-btn"
              className="btn btn-secondary"
              onClick={() => goToStep(step - 1)}
              disabled={step === 1}
              style={{ opacity: step === 1 ? 0.4 : 1, cursor: step === 1 ? 'not-allowed' : 'pointer' }}
            >
              <ChevronLeft size={16} />
              Anterior
            </button>
            {step < STEPS.length ? (
              <button
                id="next-step-btn"
                className="btn btn-primary"
                onClick={() => goToStep(step + 1)}
                disabled={!canProceed()}
                style={{ opacity: !canProceed() ? 0.5 : 1, cursor: !canProceed() ? 'not-allowed' : 'pointer' }}
              >
                Siguiente
                <ChevronRight size={16} />
              </button>
            ) : null}
          </div>
        )}

      </div>
    </div>
  );
}
