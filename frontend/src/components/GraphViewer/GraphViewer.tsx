import { useEffect, useRef, useCallback } from 'react';
import cytoscape from 'cytoscape';
import type { CytoscapeGraph } from '../../types';

interface Props {
  data: CytoscapeGraph;
  onNodeClick: (nodeId: string) => void;
  onNodeDoubleClick: (nodeId: string) => void;
  selectedNode: string | null;
}

const STYLE: cytoscape.Stylesheet[] = [
  {
    selector: 'node',
    style: {
      'label': '',
      'border-width': 1.5,
      'overlay-opacity': 0,
      'transition-property': 'background-color, border-color, border-width, opacity, width, height',
      'transition-duration': 300,
    } as any,
  },
  {
    selector: 'node[node_type="client"]',
    style: {
      'background-color': '#10b981',
      'width': 'mapData(degree, 1, 10, 14, 45)',
      'height': 'mapData(degree, 1, 10, 14, 45)',
      'border-color': '#059669',
      'background-opacity': 0.9,
      'shadow-blur': 8,
      'shadow-color': 'rgba(16,185,129,0.15)',
      'shadow-opacity': 0.5,
    },
  },
  {
    selector: 'node[node_type="card"]',
    style: {
      'background-color': '#3b82f6',
      'width': 'mapData(degree, 1, 10, 16, 50)',
      'height': 'mapData(degree, 1, 10, 16, 50)',
      'border-color': '#2563eb',
      'shape': 'diamond',
      'background-opacity': 0.9,
      'shadow-blur': 8,
      'shadow-color': 'rgba(59,130,246,0.15)',
      'shadow-opacity': 0.5,
    },
  },
  {
    selector: 'node[dark_web_exposure]',
    style: {
      'background-color': '#ef4444',
      'border-color': '#dc2626',
      'border-width': 2.5,
      'shadow-blur': 20,
      'shadow-color': 'rgba(239,68,68,0.5)',
      'shadow-opacity': 0.8,
    },
  },
  {
    selector: 'node[?degree_centrality][degree_centrality > 0.01]',
    style: {
      'border-color': '#f59e0b',
      'border-width': 2,
      'shadow-blur': 12,
      'shadow-color': 'rgba(245,158,11,0.3)',
      'shadow-opacity': 0.6,
    },
  },
  {
    selector: 'node:selected',
    style: {
      'border-width': 3,
      'border-color': '#f59e0b',
      'shadow-blur': 25,
      'shadow-color': 'rgba(245,158,11,0.6)',
      'shadow-opacity': 1,
      'background-opacity': 1,
    },
  },
  {
    selector: 'node.highlighted',
    style: {
      'border-width': 2,
      'border-color': '#06b6d4',
      'background-opacity': 1,
      'shadow-blur': 12,
      'shadow-color': 'rgba(6,182,212,0.3)',
      'shadow-opacity': 0.7,
    },
  },
  {
    selector: 'edge',
    style: {
      'width': 1,
      'line-color': '#1e3050',
      'curve-style': 'bezier',
      'opacity': 0.4,
      'transition-property': 'line-color, opacity, width',
      'transition-duration': 300,
    } as any,
  },
  {
    selector: 'edge:selected',
    style: {
      'line-color': '#f59e0b',
      'width': 2.5,
      'opacity': 1,
    },
  },
  {
    selector: 'edge.highlighted',
    style: {
      'line-color': '#06b6d4',
      'width': 2,
      'opacity': 0.85,
    },
  },
  {
    selector: 'node.faded',
    style: { 'opacity': 0.08 },
  },
  {
    selector: 'edge.faded',
    style: { 'opacity': 0.04 },
  },
];

export default function GraphViewer({ data, onNodeClick, onNodeDoubleClick, selectedNode }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const cyRef = useRef<cytoscape.Core | null>(null);

  const initGraph = useCallback(() => {
    if (!containerRef.current || !data) return;
    if (cyRef.current) cyRef.current.destroy();

    const elements = [
      ...data.nodes.map(n => ({ group: 'nodes' as const, data: n.data })),
      ...data.edges.map(e => ({ group: 'edges' as const, data: e.data })),
    ];

    const cy = cytoscape({
      container: containerRef.current,
      elements,
      style: STYLE,
      layout: {
        name: 'cose',
        animate: true,
        animationDuration: 800,
        animationEasing: 'ease-out',
        nodeDimensionsIncludeLabels: true,
        idealEdgeLength: () => 100,
        nodeRepulsion: () => 10000,
        gravity: 0.2,
      } as cytoscape.LayoutOptions,
      minZoom: 0.05,
      maxZoom: 8,
    });

    cy.on('tap', 'node', (evt) => {
      const id = evt.target.id();
      onNodeClick(id);

      cy.elements().removeClass('highlighted faded');
      const node = evt.target;
      const neighborhood = node.neighborhood().add(node);
      neighborhood.addClass('highlighted');
      cy.elements().not(neighborhood).addClass('faded');
    });

    cy.on('dbltap', 'node', (evt) => onNodeDoubleClick(evt.target.id()));

    cy.on('tap', (evt) => {
      if (evt.target === cy) {
        cy.elements().removeClass('highlighted faded');
      }
    });

    cy.on('mouseover', 'node', (evt) => {
      evt.target.style({
        'border-width': 3,
        'shadow-blur': 20,
        'shadow-opacity': 0.8,
      });
      containerRef.current!.style.cursor = 'pointer';
    });

    cy.on('mouseout', 'node', (evt) => {
      evt.target.removeStyle('border-width shadow-blur shadow-opacity');
      containerRef.current!.style.cursor = 'default';
    });

    cyRef.current = cy;
  }, [data, onNodeClick, onNodeDoubleClick]);

  useEffect(() => {
    initGraph();
    return () => { cyRef.current?.destroy(); };
  }, [initGraph]);

  useEffect(() => {
    if (cyRef.current && selectedNode) {
      const node = cyRef.current.getElementById(selectedNode);
      if (node.length > 0) {
        cyRef.current.nodes().unselect();
        node.select();
      }
    }
  }, [selectedNode]);

  return <div ref={containerRef} className="w-full h-full bg-[#060910]" />;
}
