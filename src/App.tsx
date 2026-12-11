import React, { useCallback, useEffect, useState } from 'react';
import { OrganigramaModule } from './components/OrganigramaModule.tsx';
import { GestionDatosModule } from './components/GestionDatosModule.tsx';
import { AprobacionesModule } from './components/AprobacionesModule.tsx';
import { DescripcionesModule } from './components/DescripcionesModule.tsx';
import { AnaliticaModule } from './components/AnaliticaModule.tsx';

type ModuloKey = 'organigrama' | 'gestion' | 'aprobaciones' | 'descripciones' | 'analitica';

interface SummaryData {
  total_cargos: number;
  total_colaboradores: number;
  vacantes_count: number;
  version_activa: string;
  areas: string[];
}

const MODULES: Array<{ key: ModuloKey; label: string }> = [
  { key: 'organigrama', label: '🌳 Organigrama Interactivo' },
  { key: 'gestion', label: '👥 Gestión y Carga de Datos (Excel)' },
  { key: 'aprobaciones', label: '✅ Aprobaciones Digitales (Cero Papel)' },
  { key: 'descripciones', label: '📄 Descripciones de Cargo & Asistente IA' },
  { key: 'analitica', label: '📊 Analítica de Estructura y Headcount' },
];

export default function App() {
  const [activeModule, setActiveModule] = useState<ModuloKey>('organigrama');
  const [refreshKey, setRefreshKey] = useState(0);
  const [summary, setSummary] = useState<SummaryData>({
    total_cargos: 0,
    total_colaboradores: 0,
    vacantes_count: 0,
    version_activa: 'v1.0',
    areas: [],
  });

  const loadSummary = useCallback(() => {
    fetch('/api/summary')
      .then((r) => r.json())
      .then((data: SummaryData) => setSummary(data))
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadSummary();
  }, [loadSummary, refreshKey]);

  const handleDataChanged = useCallback(() => {
    setRefreshKey((k) => k + 1);
  }, []);

  return (
    <div className="app-layout">
      {/* Barra Lateral de Navegación */}
      <aside className="sidebar">
        <div>
          <div className="sidebar-brand">
            <div className="sidebar-brand-title">LA SANTÉ</div>
            <div className="sidebar-brand-sub">Farmacéutica de Calidad</div>
          </div>

          <div className="sidebar-section-label">MÓDULOS DEL SISTEMA</div>
          <nav className="sidebar-nav">
            {MODULES.map((m) => (
              <button
                key={m.key}
                type="button"
                className={`sidebar-nav-btn ${activeModule === m.key ? 'active' : ''}`}
                onClick={() => setActiveModule(m.key)}
              >
                <span className="sidebar-radio-dot" />
                <span>{m.label}</span>
              </button>
            ))}
          </nav>

          <hr className="sidebar-divider" />

          <div className="sidebar-section-label">RESUMEN ORGANIZACIONAL</div>
          <div className="sidebar-stat">
            <strong>Posiciones / Cargos:</strong> <code>{summary.total_cargos}</code>
          </div>
          <div className="sidebar-stat">
            <strong>Colaboradores Activos:</strong> <code>{summary.total_colaboradores}</code>
          </div>
          <div className="sidebar-stat">
            <strong>Cargos Vacantes:</strong> <code>{summary.vacantes_count}</code>
          </div>
        </div>

        <div>
          <hr className="sidebar-divider" />
          <p className="sidebar-caption">
            🔒 Documento de Uso Confidencial Interno. Sistema de Gestión de Calidad La Santé
            (BPM/GMP/ISO).
          </p>
        </div>
      </aside>

      {/* Área Principal */}
      <main className="main-content">
        <div className="header-banner">
          <div>
            <div className="header-title">🏛️ LABORATORIOS LA SANTÉ</div>
            <div className="header-subtitle">
              Dirección de Talento Humano &amp; Compensación — Sistema de Estructura Organizacional
            </div>
          </div>
          <div className="header-badges">
            <span className="badge-oficial">
              📋 Versión Oficial Vigente: <b>{summary.version_activa}</b>
            </span>
            <span className="badge-oficial badge-online">● En Línea</span>
          </div>
        </div>

        {activeModule === 'organigrama' && (
          <OrganigramaModule areas={summary.areas} refreshKey={refreshKey} />
        )}
        {activeModule === 'gestion' && (
          <GestionDatosModule
            areas={summary.areas}
            refreshKey={refreshKey}
            onDataChanged={handleDataChanged}
          />
        )}
        {activeModule === 'aprobaciones' && (
          <AprobacionesModule refreshKey={refreshKey} onDataChanged={handleDataChanged} />
        )}
        {activeModule === 'descripciones' && (
          <DescripcionesModule
            areas={summary.areas}
            refreshKey={refreshKey}
            onDataChanged={handleDataChanged}
          />
        )}
        {activeModule === 'analitica' && <AnaliticaModule refreshKey={refreshKey} />}
      </main>
    </div>
  );
}
