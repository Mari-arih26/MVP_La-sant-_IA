"""
Componente visual interactivo para Organigramas de La Santé.
Genera un canvas interactivo con paneo, zoom, búsqueda y detalle de ocupantes.
Funciona 100% de manera autónoma sin requerir dependencias externas de CDN.
"""
import json
from typing import List, Dict, Any, Optional
from config import NIVEL_LS_COLORS

def render_organigrama_interactivo(arbol_data: List[Dict[str, Any]], filtro_busqueda: str = "", height: int = 680) -> str:
    """
    Genera el HTML + JS + CSS embebido para renderizar el organigrama interactivo.
    """
    json_data = json.dumps(arbol_data, ensure_ascii=False)
    colores_json = json.dumps(NIVEL_LS_COLORS, ensure_ascii=False)

    html_code = f"""
    <!DOCTYPE html>
    <html lang="es">
    <head>
    <meta charset="UTF-8">
    <style>
        * {{
            box-sizing: border-box;
            margin: 0;
            padding: 0;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
        }}
        body {{
            background: #F8FAFC;
            overflow: hidden;
            width: 100vw;
            height: 100vh;
            user-select: none;
        }}
        #container {{
            position: relative;
            width: 100%;
            height: 100%;
            overflow: hidden;
            cursor: grab;
            background: radial-gradient(#CBD5E1 1px, transparent 1px);
            background-size: 24px 24px;
        }}
        #container:active {{
            cursor: grabbing;
        }}
        #viewport {{
            position: absolute;
            transform-origin: 0 0;
            transition: transform 0.08s ease-out;
        }}
        
        /* Controles flotantes */
        .controls {{
            position: absolute;
            top: 16px;
            right: 16px;
            display: flex;
            flex-direction: column;
            gap: 8px;
            z-index: 100;
        }}
        .btn-ctrl {{
            width: 38px;
            height: 38px;
            border-radius: 8px;
            background: white;
            border: 1px solid #E2E8F0;
            box-shadow: 0 2px 4px rgba(0,0,0,0.06);
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 18px;
            font-weight: bold;
            color: #0F172A;
            transition: all 0.15s ease;
        }}
        .btn-ctrl:hover {{
            background: #004B87;
            color: white;
            border-color: #004B87;
        }}
        
        /* Tarjeta de Cargo */
        .node-card {{
            position: absolute;
            width: 250px;
            min-height: 120px;
            background: white;
            border-radius: 10px;
            border: 1.5px solid #E2E8F0;
            box-shadow: 0 4px 12px rgba(15, 23, 42, 0.08);
            padding: 12px 14px;
            cursor: pointer;
            transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
            display: flex;
            flex-direction: column;
            justify-content: space-between;
        }}
        .node-card:hover {{
            transform: translateY(-3px);
            box-shadow: 0 10px 20px rgba(0, 75, 135, 0.18);
            border-color: #004B87;
        }}
        .node-card.highlighted {{
            border-color: #00A3E0 !important;
            box-shadow: 0 0 0 3px rgba(0, 163, 224, 0.35) !important;
        }}
        .card-top {{
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 6px;
        }}
        .badge-nivel {{
            font-size: 9.5px;
            font-weight: 700;
            text-transform: uppercase;
            padding: 3px 7px;
            border-radius: 4px;
            letter-spacing: 0.3px;
        }}
        .badge-headcount {{
            font-size: 10px;
            font-weight: 600;
            padding: 2px 6px;
            border-radius: 10px;
            background: #F1F5F9;
            color: #475569;
            display: flex;
            align-items: center;
            gap: 3px;
        }}
        .badge-headcount.vacant {{
            background: #FEE2E2;
            color: #991B1B;
        }}
        .card-title {{
            font-size: 13px;
            font-weight: 700;
            color: #0F172A;
            line-height: 1.3;
            margin-bottom: 4px;
        }}
        .card-area {{
            font-size: 11px;
            color: #64748B;
            font-weight: 500;
        }}
        .card-occupants-summary {{
            margin-top: 8px;
            padding-top: 6px;
            border-top: 1px dashed #E2E8F0;
            font-size: 10.5px;
            color: #334155;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
        }}
        
        /* Conectores SVG */
        .svg-canvas {{
            position: absolute;
            top: 0;
            left: 0;
            pointer-events: none;
            overflow: visible;
        }}
        .tree-link {{
            fill: none;
            stroke: #94A3B8;
            stroke-width: 2px;
            stroke-linecap: round;
        }}
        
        /* Modal Lateral de Detalle del Cargo */
        #detail-drawer {{
            position: fixed;
            top: 0;
            right: -420px;
            width: 400px;
            height: 100vh;
            background: white;
            box-shadow: -4px 0 24px rgba(0,0,0,0.15);
            transition: right 0.25s cubic-bezier(0.16, 1, 0.3, 1);
            z-index: 1000;
            padding: 24px;
            overflow-y: auto;
            border-left: 2px solid #004B87;
        }}
        #detail-drawer.open {{
            right: 0;
        }}
        .drawer-header {{
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            margin-bottom: 16px;
            padding-bottom: 12px;
            border-bottom: 1px solid #E2E8F0;
        }}
        .drawer-close {{
            background: #F1F5F9;
            border: none;
            width: 32px;
            height: 32px;
            border-radius: 6px;
            cursor: pointer;
            font-size: 16px;
            display: flex;
            align-items: center;
            justify-content: center;
            color: #475569;
        }}
        .drawer-close:hover {{
            background: #E2E8F0;
            color: #0F172A;
        }}
        .occupant-item {{
            background: #F8FAFC;
            border: 1px solid #E2E8F0;
            border-radius: 8px;
            padding: 10px 12px;
            margin-bottom: 10px;
        }}
        .occupant-name {{
            font-weight: 700;
            font-size: 13px;
            color: #0F172A;
        }}
        .occupant-meta {{
            font-size: 11px;
            color: #64748B;
            margin-top: 3px;
            display: flex;
            justify-content: space-between;
        }}
        .tenure-pill {{
            background: #E0F2FE;
            color: #0369A1;
            padding: 1px 6px;
            border-radius: 4px;
            font-weight: 600;
        }}
        .section-tag {{
            font-size: 11px;
            font-weight: 700;
            text-transform: uppercase;
            color: #64748B;
            margin: 16px 0 8px 0;
            letter-spacing: 0.5px;
        }}
        .mision-box {{
            background: #F8FAFC;
            border-left: 3px solid #00A3E0;
            padding: 10px 12px;
            font-size: 12px;
            color: #334155;
            line-height: 1.45;
            border-radius: 0 6px 6px 0;
        }}
    </style>
    </head>
    <body>

    <div id="container">
        <div class="controls">
            <button class="btn-ctrl" onclick="zoomIn()" title="Acercar">+</button>
            <button class="btn-ctrl" onclick="zoomOut()" title="Alejar">−</button>
            <button class="btn-ctrl" onclick="resetView()" title="Centrar">⟲</button>
        </div>

        <div id="viewport">
            <svg class="svg-canvas" id="svg-canvas"></svg>
            <div id="nodes-container"></div>
        </div>
    </div>

    <!-- Panel Lateral de Información del Cargo -->
    <div id="detail-drawer">
        <div class="drawer-header">
            <div>
                <span id="drawer-nivel" class="badge-nivel">Nivel LS</span>
                <h3 id="drawer-title" style="margin-top: 6px; color:#004B87; font-size:16px;">Título del Cargo</h3>
                <p id="drawer-area" style="font-size:12px; color:#64748B;">Área</p>
            </div>
            <button class="drawer-close" onclick="closeDrawer()">✕</button>
        </div>

        <div class="section-tag">👥 Ocupantes del Cargo (<span id="drawer-count">0</span>)</div>
        <div id="drawer-occupants"></div>

        <div class="section-tag">🎯 Misión y Requisitos</div>
        <div id="drawer-mision" class="mision-box">No hay misión registrada.</div>
        
        <div id="drawer-reqs" style="margin-top:12px; font-size:12px; color:#475569; line-height:1.4;"></div>
    </div>

    <script>
        const arbolRaw = {json_data};
        const coloresLS = {colores_json};
        const searchFilter = "{filtro_busqueda}".toLowerCase().trim();

        const CARD_WIDTH = 250;
        const CARD_HEIGHT = 125;
        const HORIZONTAL_GAP = 30;
        const VERTICAL_GAP = 80;

        let scale = 0.85;
        let panX = 100;
        let panY = 50;
        let isDragging = false;
        let startX, startY;

        const container = document.getElementById('container');
        const viewport = document.getElementById('viewport');
        const nodesContainer = document.getElementById('nodes-container');
        const svgCanvas = document.getElementById('svg-canvas');

        // Mapeo plano para búsqueda rápida
        const nodesMap = new Map();

        // 1. Algoritmo de Distribución Jerárquica
        function layoutTree(roots) {{
            let currentX = 0;
            const positionedNodes = [];
            const links = [];

            function calculateSubtreeWidth(node) {{
                if (!node.children || node.children.length === 0) {{
                    node._subtreeWidth = CARD_WIDTH + HORIZONTAL_GAP;
                    return node._subtreeWidth;
                }}
                let total = 0;
                node.children.forEach(c => {{
                    total += calculateSubtreeWidth(c);
                }});
                node._subtreeWidth = Math.max(CARD_WIDTH + HORIZONTAL_GAP, total);
                return node._subtreeWidth;
            }}

            function positionNode(node, xOffset, depth) {{
                const y = depth * (CARD_HEIGHT + VERTICAL_GAP);
                let x = xOffset;

                if (!node.children || node.children.length === 0) {{
                    x = xOffset + (CARD_WIDTH + HORIZONTAL_GAP - CARD_WIDTH) / 2;
                }} else {{
                    let childOffset = xOffset;
                    node.children.forEach(child => {{
                        positionNode(child, childOffset, depth + 1);
                        childOffset += child._subtreeWidth;
                    }});
                    const firstChild = node.children[0];
                    const lastChild = node.children[node.children.length - 1];
                    x = (firstChild._x + lastChild._x) / 2;
                }}

                node._x = x;
                node._y = y;
                positionedNodes.push(node);
                nodesMap.set(node.id, node);

                // Crear enlaces hacia los hijos
                if (node.children) {{
                    node.children.forEach(child => {{
                        links.push({{
                            source: {{ x: node._x + CARD_WIDTH / 2, y: node._y + CARD_HEIGHT }},
                            target: {{ x: child._x + CARD_WIDTH / 2, y: child._y }}
                        }});
                    }});
                }}
            }}

            roots.forEach(r => {{
                calculateSubtreeWidth(r);
                positionNode(r, currentX, 0);
                currentX += r._subtreeWidth + HORIZONTAL_GAP * 2;
            }});

            return {{ nodes: positionedNodes, links }};
        }}

        // 2. Renderizado
        function render() {{
            nodesContainer.innerHTML = '';
            svgCanvas.innerHTML = '';

            const {{ nodes, links }} = layoutTree(arbolRaw);

            // Dibujar Conectores SVG (curvas de Bézier cúbicas elegantes)
            links.forEach(l => {{
                const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
                const midY = (l.source.y + l.target.y) / 2;
                const d = `M ${{l.source.x}} ${{l.source.y}} C ${{l.source.x}} ${{midY}}, ${{l.target.x}} ${{midY}}, ${{l.target.x}} ${{l.target.y}}`;
                path.setAttribute('d', d);
                path.setAttribute('class', 'tree-link');
                svgCanvas.appendChild(path);
            }});

            // Dibujar Tarjetas HTML
            nodes.forEach(node => {{
                const card = document.createElement('div');
                card.className = 'node-card';
                card.style.left = `${{node._x}}px`;
                card.style.top = `${{node._y}}px`;

                const nivelInfo = coloresLS[node.nivel_ls] || {{ badge: '#E2E8F0', badge_text: '#0F172A', border: '#CBD5E1' }};
                const totalOc = node.total_ocupantes || 0;
                const ocClass = totalOc === 0 ? 'badge-headcount vacant' : 'badge-headcount';
                const ocText = totalOc === 0 ? '⚠️ Vacante' : `👥 ${{totalOc}} ${{totalOc === 1 ? 'ocupante' : 'ocupantes'}}`;

                let matchesSearch = false;
                if (searchFilter) {{
                    const inTitle = (node.name || '').toLowerCase().includes(searchFilter);
                    const inArea = (node.area || '').toLowerCase().includes(searchFilter);
                    const inOccupants = (node.ocupantes || []).some(o => 
                        (o.nombre_completo || '').toLowerCase().includes(searchFilter) ||
                        (o.documento || '').includes(searchFilter)
                    );
                    matchesSearch = inTitle || inArea || inOccupants;
                    if (matchesSearch) card.classList.add('highlighted');
                }}

                // Resumen de primer ocupante
                let resumenOcupante = "Sin colaboradores asignados";
                if (node.ocupantes && node.ocupantes.length > 0) {{
                    resumenOcupante = `👤 ${{node.ocupantes[0].nombre_completo}}`;
                    if (node.ocupantes.length > 1) {{
                        resumenOcupante += ` (+${{node.ocupantes.length - 1}} más)`;
                    }}
                }}

                card.innerHTML = `
                    <div>
                        <div class="card-top">
                            <span class="badge-nivel" style="background:${{nivelInfo.badge}}; color:${{nivelInfo.badge_text}};">${{node.nivel_ls}}</span>
                            <span class="${{ocClass}}">${{ocText}}</span>
                        </div>
                        <div class="card-title">${{node.name}}</div>
                        <div class="card-area">${{node.area}}</div>
                    </div>
                    <div class="card-occupants-summary">
                        ${{resumenOcupante}}
                    </div>
                `;

                card.onclick = (e) => {{
                    e.stopPropagation();
                    openDrawer(node);
                }};

                nodesContainer.appendChild(card);
            }});

            updateTransform();
        }}

        // 3. Paneo y Zoom
        function updateTransform() {{
            viewport.style.transform = `translate(${{panX}}px, ${{panY}}px) scale(${{scale}})`;
        }}

        function zoomIn() {{
            scale = Math.min(scale * 1.2, 2.5);
            updateTransform();
        }}

        function zoomOut() {{
            scale = Math.max(scale / 1.2, 0.35);
            updateTransform();
        }}

        function resetView() {{
            scale = 0.85;
            panX = 100;
            panY = 50;
            updateTransform();
        }}

        container.addEventListener('mousedown', (e) => {{
            if (e.target.closest('#detail-drawer') || e.target.closest('.controls')) return;
            isDragging = true;
            startX = e.clientX - panX;
            startY = e.clientY - panY;
        }});

        window.addEventListener('mousemove', (e) => {{
            if (!isDragging) return;
            panX = e.clientX - startX;
            panY = e.clientY - startY;
            updateTransform();
        }});

        window.addEventListener('mouseup', () => {{
            isDragging = false;
        }});

        container.addEventListener('wheel', (e) => {{
            e.preventDefault();
            const delta = e.deltaY > 0 ? 0.9 : 1.1;
            const newScale = Math.min(Math.max(scale * delta, 0.35), 2.5);
            
            // Zoom centrado hacia el cursor
            const mouseX = e.clientX;
            const mouseY = e.clientY;
            panX = mouseX - (mouseX - panX) * (newScale / scale);
            panY = mouseY - (mouseY - panY) * (newScale / scale);
            scale = newScale;
            updateTransform();
        }}, {{ passive: false }});

        // 4. Detalle Lateral
        function openDrawer(node) {{
            const nivelInfo = coloresLS[node.nivel_ls] || {{ badge: '#E2E8F0', badge_text: '#0F172A' }};
            const badgeNivel = document.getElementById('drawer-nivel');
            badgeNivel.textContent = node.nivel_ls;
            badgeNivel.style.background = nivelInfo.badge;
            badgeNivel.style.color = nivelInfo.badge_text;

            document.getElementById('drawer-title').textContent = node.name;
            document.getElementById('drawer-area').textContent = `${{node.area}} | Reporta a: ${{node.reporta_a || 'Máxima Autoridad'}}`;
            
            const ocList = node.ocupantes || [];
            document.getElementById('drawer-count').textContent = ocList.length;

            const ocContainer = document.getElementById('drawer-occupants');
            ocContainer.innerHTML = '';

            if (ocList.length === 0) {{
                ocContainer.innerHTML = `
                    <div style="background:#FEF2F2; border:1px solid #FCA5A5; color:#991B1B; padding:10px; border-radius:6px; font-size:12px;">
                        ⚠️ Esta posición se encuentra actualmente <strong>VACANTE</strong>.
                    </div>
                `;
            }} else {{
                ocList.forEach(oc => {{
                    const item = document.createElement('div');
                    item.className = 'occupant-item';
                    const antiguedad = oc.antiguedad ? oc.antiguedad.texto : 'N/D';
                    item.innerHTML = `
                        <div class="occupant-name">${{oc.nombre_completo}}</div>
                        <div class="occupant-meta">
                            <span>Doc: ${{oc.documento}}</span>
                            <span class="tenure-pill">⏳ ${{antiguedad}}</span>
                        </div>
                        <div class="occupant-meta" style="margin-top:2px;">
                            <span>📅 Ingreso: ${{oc.fecha_ingreso}}</span>
                            <span>📍 ${{oc.sede || 'Bogotá'}}</span>
                        </div>
                        ${{oc.correo ? `<div style="font-size:11px; color:#0369A1; margin-top:3px;">✉️ ${{oc.correo}}</div>` : ''}}
                    `;
                    ocContainer.appendChild(item);
                }});
            }}

            document.getElementById('detail-drawer').classList.add('open');
        }}

        function closeDrawer() {{
            document.getElementById('detail-drawer').classList.remove('open');
        }}

        // Inicializar
        render();
    </script>
    </body>
    </html>
    """
    return html_code
