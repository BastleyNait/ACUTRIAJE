import type { Metadata } from "next";
import "./globals.css";
import Sidebar from "@/components/ui/Sidebar";
import { ThemeProvider } from "@/components/ui/ThemeProvider";

export const metadata: Metadata = {
  title: "Acutriaje — Sistema Médico Inteligente",
  description: "Plataforma de apoyo diagnóstico y derivación de pacientes asistida por IA con MedGemma 1.5 4b",
  keywords: ["diagnóstico médico", "IA médica", "MedGemma", "radiografías", "derivación médica"],
  openGraph: {
    title: "Acutriaje — Sistema Médico Inteligente",
    description: "Plataforma de apoyo diagnóstico impulsada por MedGemma 1.5 4b",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body>
        <ThemeProvider>
          <div className="app-layout">
            <Sidebar />
            <main className="main-content">
              {children}
            </main>
          </div>
        </ThemeProvider>
      </body>
    </html>
  );
}
