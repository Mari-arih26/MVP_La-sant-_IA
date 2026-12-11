import React, { useEffect, useState } from 'react';
import type { Cargo, Colaborador } from '../shared/constants.ts';

interface AnaliticaModuleProps {
  refreshKey: number;
}

export const AnaliticaModule: React.FC<AnaliticaModuleProps> = ({ refreshKey }) => {
  const [colabs, setColabs] = useState<Colaborador[]>([]);
  const [cargos, setCargos] = useState<Cargo[]>([]);

  useEffect(() => {
    Promise.all([
      fetch('/api/colaboradores').then((r) => r.json()),
      fetch('/api/cargos').then((r) => r.json()),
    ]).then(([cList, carList]) => {
      setColabs(cList);
      setCargos(carList);
    });
  }, [refreshKey]);

  const vacantesCount = cargos.filter((c) => (c.total_ocupantes ?? 0) === 0).length;
  const tasaOcupacion =
    cargos.length > 0 ? ((cargos.length - vacantesCount) / cargos.length) * 100 : 0;
  const promedioAntiguedad =
    colabs.length > 0
      ? colabs.reduce((acc, c) => acc + (c.antiguedad?.anios ?? 0), 0) / colabs.length
      : 0;

  // Distribución por Nivel LS
  const nivelesCountMap = new Map<string, number>();
  const areasCountMap = new Map<string, number>();
  const areasColabsMap = new Map<string, Colaborador[]>();

  for (const col of colabs) {
    const nivel = col.nivel_ls || 'Sin Nivel';
    const area = col.area || 'Sin Área';
    nivelesCountMap.set(nivel, (nivelesCountMap.get(nivel) ?? 0) + 1);
    areasCountMap.set(area, (areasCountMap.get(area) ?? 0) + 1);
    const list = areasColabsMap.get(area) ?? [];
    list.push(col);
    areasColabsMap.set(area, list);
  }

  const nivelesEntries = Array.from(nivelesCountMap.entries()).sort((a, b) => b[1] - a[1]);
  const maxNivel = Math.max(1, ...nivelesEntries.map(([, v]) => v));

  const areasEntries = Array.from(areasCountMap.entries()).sort((a, b) => b[1] - a[1]);
  const maxArea = Math.max(1, ...areasEntries.map(([, v]) => v));

  const tablaResumen = Array.from(areasColabsMap.entries()).map(([area, list]) => {
    const pax = list.length;
    const aniosProm =
      pax > 0 ? list.reduce((acc, c) => acc + (c.antiguedad?.anios ?? 0), 0) / pax : 0;
    const antiguos = [...list]
      .sort((a, b) => a.fecha_ingreso.localeCompare(b.fecha_ingreso))
      .slice(0, 2)
      .map((c) => c.nombre_completo)
      .join(', ');
    return { area, pax, aniosProm, antiguos };
  });

  return (
    <div>
      <div className="module-header">
        <h2>📊 Analítica de Estructura Organizacional &amp; Compensación</h2>
        <p>
          Indicadores estratégicos de distribución de headcount, niveles LS y antigüedad en{' '}
          <b>Laboratorios La Santé</b>.
        </p>
      </div>

      {colabs.length === 0 ? (
        <div className="alert alert-info">
          No hay colaboradores registrados para generar análisis.
        </div>
      ) : (
        <>
          <div className="grid-4">
            <div className="metric-card">
              <div className="metric-label">Total Headcount Activo</div>
              <div className="metric-value">{colabs.length}</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Total Posiciones Definidas</div>
              <div className="metric-value">{cargos.length}</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Tasa de Ocupación</div>
              <div className="metric-value">{tasaOcupacion.toFixed(1)}%</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Antigüedad Promedio</div>
              <div className="metric-value">{promedioAntiguedad.toFixed(1)} años</div>
            </div>
          </div>

          <hr className="divider" />

          <div className="grid-2">
            <div className="bar-chart-card">
              <h4 style={{ marginBottom: 14, color: '#1E293B' }}>
                🏷️ Distribución de Colaboradores por Nivel LS
              </h4>
              {nivelesEntries.map(([nivel, count]) => (
                <div key={nivel} className="bar-row">
                  <div className="bar-row-label">
                    <span>{nivel}</span>
                    <span>{count}</span>
                  </div>
                  <div className="bar-track">
                    <div
                      className="bar-fill"
                      style={{
                        width: `${(count / maxNivel) * 100}%`,
                        backgroundColor: '#004B87',
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="bar-chart-card">
              <h4 style={{ marginBottom: 14, color: '#1E293B' }}>
                🏢 Headcount por Área Organizacional
              </h4>
              {areasEntries.map(([area, count]) => (
                <div key={area} className="bar-row">
                  <div className="bar-row-label">
                    <span>{area}</span>
                    <span>{count}</span>
                  </div>
                  <div className="bar-track">
                    <div
                      className="bar-fill"
                      style={{
                        width: `${(count / maxArea) * 100}%`,
                        backgroundColor: '#00A3E0',
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <hr className="divider" />
          <h4 style={{ marginBottom: 12, color: '#1E293B' }}>
            ⏳ Tabla de Antigüedad y Ocupación por Área
          </h4>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Área Organizacional</th>
                  <th>Colaboradores</th>
                  <th>Antigüedad Promedio (Años)</th>
                  <th>Ocupantes más antiguos</th>
                </tr>
              </thead>
              <tbody>
                {tablaResumen.map((row) => (
                  <tr key={row.area}>
                    <td>
                      <strong>{row.area}</strong>
                    </td>
                    <td>{row.pax}</td>
                    <td>{row.aniosProm.toFixed(1)} años</td>
                    <td>{row.antiguos}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
};
