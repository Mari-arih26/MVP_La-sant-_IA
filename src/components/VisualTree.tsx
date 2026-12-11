import React, { useMemo, useRef, useState } from 'react';
import { NIVEL_LS_COLORS, type TreeNode } from '../shared/constants.ts';

interface VisualTreeProps {
  arbolData: TreeNode[];
  filtroBusqueda: string;
}

interface PositionedNode {
  node: TreeNode;
  x: number;
  y: number;
}

interface TreeLink {
  sourceX: number;
  sourceY: number;
  targetX: number;
  targetY: number;
}

const CARD_WIDTH = 250;
const CARD_HEIGHT = 125;
const HORIZONTAL_GAP = 30;
const VERTICAL_GAP = 80;

export const VisualTree: React.FC<VisualTreeProps> = ({ arbolData, filtroBusqueda }) => {
  const [scale, setScale] = useState(0.85);
  const [panX, setPanX] = useState(100);
  const [panY, setPanY] = useState(50);
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);
  const [selectedNode, setSelectedNode] = useState<TreeNode | null>(null);

  const searchFilter = filtroBusqueda.toLowerCase().trim();

  const { nodes, links } = useMemo(() => {
    const positionedNodes: PositionedNode[] = [];
    const treeLinks: TreeLink[] = [];
    const widthMap = new Map<string, number>();
    const posMap = new Map<string, { x: number; y: number }>();

    function calculateSubtreeWidth(node: TreeNode): number {
      if (!node.children || node.children.length === 0) {
        const w = CARD_WIDTH + HORIZONTAL_GAP;
        widthMap.set(node.id, w);
        return w;
      }
      let total = 0;
      for (const c of node.children) {
        total += calculateSubtreeWidth(c);
      }
      const w = Math.max(CARD_WIDTH + HORIZONTAL_GAP, total);
      widthMap.set(node.id, w);
      return w;
    }

    function positionNode(node: TreeNode, xOffset: number, depth: number) {
      const y = depth * (CARD_HEIGHT + VERTICAL_GAP);
      let x = xOffset;

      if (!node.children || node.children.length === 0) {
        x = xOffset + (CARD_WIDTH + HORIZONTAL_GAP - CARD_WIDTH) / 2;
      } else {
        let childOffset = xOffset;
        for (const child of node.children) {
          positionNode(child, childOffset, depth + 1);
          childOffset += widthMap.get(child.id) ?? CARD_WIDTH + HORIZONTAL_GAP;
        }
        const firstChild = posMap.get(node.children[0].id)!;
        const lastChild = posMap.get(node.children[node.children.length - 1].id)!;
        x = (firstChild.x + lastChild.x) / 2;
      }

      posMap.set(node.id, { x, y });
      positionedNodes.push({ node, x, y });

      if (node.children) {
        for (const child of node.children) {
          const childPos = posMap.get(child.id)!;
          treeLinks.push({
            sourceX: x + CARD_WIDTH / 2,
            sourceY: y + CARD_HEIGHT,
            targetX: childPos.x + CARD_WIDTH / 2,
            targetY: childPos.y,
          });
        }
      }
    }

    let currentX = 0;
    for (const root of arbolData) {
      const subW = calculateSubtreeWidth(root);
      positionNode(root, currentX, 0);
      currentX += subW + HORIZONTAL_GAP * 2;
    }

    return { nodes: positionedNodes, links: treeLinks };
  }, [arbolData]);

  const zoomIn = () => setScale((s) => Math.min(s * 1.2, 2.5));
  const zoomOut = () => setScale((s) => Math.max(s / 1.2, 0.35));
  const resetView = () => {
    setScale(0.85);
    setPanX(100);
    setPanY(50);
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('.org-detail-drawer') || target.closest('.org-controls') || target.closest('.org-node-card')) {
      return;
    }
    setIsDragging(true);
    dragStartRef.current = { x: e.clientX - panX, y: e.clientY - panY };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    setPanX(e.clientX - dragStartRef.current.x);
    setPanY(e.clientY - dragStartRef.current.y);
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    const newScale = Math.min(Math.max(scale * delta, 0.35), 2.5);
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    setPanX(mouseX - (mouseX - panX) * (newScale / scale));
    setPanY(mouseY - (mouseY - panY) * (newScale / scale));
    setScale(newScale);
  };

  const selectedNivelInfo = selectedNode
    ? NIVEL_LS_COLORS[selectedNode.nivel_ls] ?? { badge: '#E2E8F0', badge_text: '#0F172A' }
    : { badge: '#E2E8F0', badge_text: '#0F172A' };

  return (
    <div className="org-canvas-wrapper">
      <div
        ref={containerRef}
        className="org-container"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
      >
        <div className="org-controls">
          <button type="button" className="org-btn-ctrl" onClick={zoomIn} title="Acercar">
            +
          </button>
          <button type="button" className="org-btn-ctrl" onClick={zoomOut} title="Alejar">
            −
          </button>
          <button type="button" className="org-btn-ctrl" onClick={resetView} title="Centrar">
            ⟲
          </button>
        </div>

        <div
          className="org-viewport"
          style={{ transform: `translate(${panX}px, ${panY}px) scale(${scale})` }}
        >
          <svg className="org-svg-canvas" width="4000" height="2000">
            {links.map((l, idx) => {
              const midY = (l.sourceY + l.targetY) / 2;
              const d = `M ${l.sourceX} ${l.sourceY} C ${l.sourceX} ${midY}, ${l.targetX} ${midY}, ${l.targetX} ${l.targetY}`;
              return <path key={idx} d={d} className="org-tree-link" />;
            })}
          </svg>

          <div>
            {nodes.map(({ node, x, y }) => {
              const nivelInfo = NIVEL_LS_COLORS[node.nivel_ls] ?? {
                badge: '#E2E8F0',
                badge_text: '#0F172A',
              };
              const totalOc = node.total_ocupantes || 0;
              const ocText =
                totalOc === 0
                  ? '⚠️ Vacante'
                  : `👥 ${totalOc} ${totalOc === 1 ? 'ocupante' : 'ocupantes'}`;

              let matchesSearch = false;
              if (searchFilter) {
                const inTitle = node.name.toLowerCase().includes(searchFilter);
                const inArea = node.area.toLowerCase().includes(searchFilter);
                const inOccupants = node.ocupantes.some(
                  (o) =>
                    o.nombre_completo.toLowerCase().includes(searchFilter) ||
                    o.documento.includes(searchFilter)
                );
                matchesSearch = inTitle || inArea || inOccupants;
              }

              let resumenOcupante = 'Sin colaboradores asignados';
              if (node.ocupantes.length > 0) {
                resumenOcupante = `👤 ${node.ocupantes[0].nombre_completo}`;
                if (node.ocupantes.length > 1) {
                  resumenOcupante += ` (+${node.ocupantes.length - 1} más)`;
                }
              }

              return (
                <div
                  key={node.id}
                  className={`org-node-card ${matchesSearch ? 'highlighted' : ''}`}
                  style={{ left: `${x}px`, top: `${y}px` }}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedNode(node);
                  }}
                >
                  <div>
                    <div className="org-card-top">
                      <span
                        className="org-badge-nivel"
                        style={{ background: nivelInfo.badge, color: nivelInfo.badge_text }}
                      >
                        {node.nivel_ls}
                      </span>
                      <span className={`org-badge-headcount ${totalOc === 0 ? 'vacant' : ''}`}>
                        {ocText}
                      </span>
                    </div>
                    <div className="org-card-title">{node.name}</div>
                    <div className="org-card-area">{node.area}</div>
                  </div>
                  <div className="org-card-occupants-summary">{resumenOcupante}</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Panel Lateral de Información del Cargo */}
        <div className={`org-detail-drawer ${selectedNode ? 'open' : ''}`}>
          {selectedNode && (
            <>
              <div className="drawer-header">
                <div>
                  <span
                    className="org-badge-nivel"
                    style={{
                      background: selectedNivelInfo.badge,
                      color: selectedNivelInfo.badge_text,
                    }}
                  >
                    {selectedNode.nivel_ls}
                  </span>
                  <h3 style={{ marginTop: 6, color: '#004B87', fontSize: 16 }}>
                    {selectedNode.name}
                  </h3>
                  <p style={{ fontSize: 12, color: '#64748B' }}>
                    {selectedNode.area} | Reporta a: {selectedNode.reporta_a || 'Máxima Autoridad'}
                  </p>
                </div>
                <button
                  type="button"
                  className="drawer-close"
                  onClick={() => setSelectedNode(null)}
                >
                  ✕
                </button>
              </div>

              <div className="section-tag">
                👥 Ocupantes del Cargo ({selectedNode.ocupantes.length})
              </div>
              <div>
                {selectedNode.ocupantes.length === 0 ? (
                  <div
                    style={{
                      background: '#FEF2F2',
                      border: '1px solid #FCA5A5',
                      color: '#991B1B',
                      padding: 10,
                      borderRadius: 6,
                      fontSize: 12,
                    }}
                  >
                    ⚠️ Esta posición se encuentra actualmente <strong>VACANTE</strong>.
                  </div>
                ) : (
                  selectedNode.ocupantes.map((oc) => (
                    <div key={oc.documento} className="occupant-item">
                      <div className="occupant-name">{oc.nombre_completo}</div>
                      <div className="occupant-meta">
                        <span>Doc: {oc.documento}</span>
                        <span className="tenure-pill">⏳ {oc.antiguedad?.texto ?? 'N/D'}</span>
                      </div>
                      <div className="occupant-meta" style={{ marginTop: 2 }}>
                        <span>📅 Ingreso: {oc.fecha_ingreso}</span>
                        <span>📍 {oc.sede || 'Bogotá'}</span>
                      </div>
                      {oc.correo && (
                        <div style={{ fontSize: 11, color: '#0369A1', marginTop: 3 }}>
                          ✉️ {oc.correo}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>

              <div className="section-tag">🎯 Misión y Requisitos</div>
              <div className="mision-box">
                {selectedNode.mision || 'No hay misión registrada.'}
              </div>
              {(selectedNode.requisitos_educacion || selectedNode.experiencia_minima) && (
                <div style={{ marginTop: 12, fontSize: 12, color: '#475569', lineHeight: 1.45 }}>
                  {selectedNode.requisitos_educacion && (
                    <p style={{ marginBottom: 6 }}>
                      <strong>Formación:</strong> {selectedNode.requisitos_educacion}
                    </p>
                  )}
                  {selectedNode.experiencia_minima && (
                    <p>
                      <strong>Experiencia:</strong> {selectedNode.experiencia_minima}
                    </p>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
