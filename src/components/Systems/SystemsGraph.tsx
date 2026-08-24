import React, { useState } from 'react';
import { SYSTEM_NODES } from '../../data/projectsData';
import { SystemNode } from '../../types/index';
import { Cpu, Network, Layers, Sparkles, Terminal, Activity } from 'lucide-react';

interface SystemsGraphProps {
  onSelectProject?: (slug: string) => void;
}

export const SystemsGraph: React.FC<SystemsGraphProps> = ({ onSelectProject }) => {
  const [selectedNode, setSelectedNode] = useState<SystemNode>(
    SYSTEM_NODES.find((n) => n.id === 'mayur') || SYSTEM_NODES[0]
  );
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);

  const activeNode = hoveredNode
    ? SYSTEM_NODES.find((n) => n.id === hoveredNode) || selectedNode
    : selectedNode;

  return (
    <section
      id="systems"
      className="py-24 md:py-36 px-6 md:px-16 border-b border-[#222428] bg-[#0c0e10] relative overflow-hidden"
    >
      <div className="max-w-[1440px] w-full mx-auto relative z-10">
        {/* Section Header */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 mb-12">
          <div className="md:col-span-3">
            <span className="font-mono text-xs text-[#8e909f] uppercase tracking-widest block mb-2">
              02 // SYSTEMS &amp; EXPERTISE
            </span>
            <div className="w-8 h-[1px] bg-[#6C8CFF] mt-2 mb-4"></div>
          </div>
          <div className="md:col-span-9">
            <h3 className="font-display text-2xl md:text-3xl font-semibold text-white mb-4 leading-[1.1]">
              Interconnected Systems Architecture
            </h3>
            <p className="font-sans text-base md:text-[18px] text-[#8e909f] max-w-2xl leading-[1.65] font-normal">
              Engineering across boundaries. Select or hover over nodes in the topological graph to inspect competencies, signal pathways, and production architectures.
            </p>
          </div>
        </div>

        {/* Graph Canvas Container & Live Telemetry Inspector */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Interactive SVG Graph */}
          <div className="lg:col-span-8 border border-[#222428] bg-[#08090A] relative p-4 md:p-6 min-h-[460px] md:min-h-[560px] flex flex-col justify-between">
            {/* Top Toolbar */}
            <div className="flex justify-between items-center pb-4 border-b border-[#1a1c1e] text-[#8e909f] font-mono text-[10px] uppercase tracking-widest">
              <div className="flex items-center gap-2">
                <Network className="w-3.5 h-3.5 text-[#6C8CFF]" />
                <span>TOPOLOGY: MULTI-DISCIPLINARY GRAPH</span>
              </div>
              <div className="flex items-center gap-4">
                <span className="hidden sm:inline text-[#444653]">INTERACTIVE NODES</span>
                <span className="text-[#6C8CFF]">11 ACTIVE NODES</span>
              </div>
            </div>

            {/* SVG Graph Visualization */}
            <div className="relative w-full h-[360px] md:h-[440px] my-2">
              <svg
                viewBox="0 0 1000 600"
                className="w-full h-full select-none"
                preserveAspectRatio="xMidYMid meet"
              >
                <defs>
                  <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
                    <feGaussianBlur stdDeviation="4" result="blur" />
                    <feComposite in="SourceGraphic" in2="blur" operator="over" />
                  </filter>
                  <linearGradient id="line-grad-active" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#6C8CFF" stopOpacity="0.8" />
                    <stop offset="100%" stopColor="#6C8CFF" stopOpacity="0.2" />
                  </linearGradient>
                </defs>

                {/* Connection Lines */}
                <g className="fill-none">
                  {SYSTEM_NODES.map((node) =>
                    node.connections.map((targetId) => {
                      const target = SYSTEM_NODES.find((n) => n.id === targetId);
                      if (!target) return null;

                      const isConnectedToActive =
                        activeNode.id === node.id ||
                        activeNode.id === target.id ||
                        activeNode.connections.includes(node.id) ||
                        activeNode.connections.includes(target.id);

                      return (
                        <g key={`${node.id}-${target.id}`}>
                          <line
                            x1={node.x}
                            y1={node.y}
                            x2={target.x}
                            y2={target.y}
                            stroke={isConnectedToActive ? '#6C8CFF' : '#222428'}
                            strokeWidth={isConnectedToActive ? 1.5 : 1}
                            strokeOpacity={isConnectedToActive ? 0.9 : 0.4}
                            strokeDasharray={node.category === 'project' || target.category === 'project' ? '4,4' : undefined}
                            className="transition-all duration-300"
                          />
                          {isConnectedToActive && (
                            <circle
                              r="2"
                              fill="#6C8CFF"
                              className="animate-ping"
                            >
                              <animateMotion
                                path={`M${node.x},${node.y} L${target.x},${target.y}`}
                                dur="3s"
                                repeatCount="indefinite"
                              />
                            </circle>
                          )}
                        </g>
                      );
                    })
                  )}
                </g>

                {/* Nodes */}
                {SYSTEM_NODES.map((node) => {
                  const isSelected = activeNode.id === node.id;
                  const isCore = node.category === 'core';
                  const isProject = node.category === 'project';
                  const isPrimary = node.category === 'primary';

                  return (
                    <g
                      key={node.id}
                      transform={`translate(${node.x}, ${node.y})`}
                      className="cursor-pointer group"
                      onClick={() => {
                        setSelectedNode(node);
                        if (isProject && onSelectProject) {
                          if (node.id === 'cityflow_node') onSelectProject('cityflow-command');
                          if (node.id === 'optitriage_node') onSelectProject('optitriage');
                          if (node.id === 'smart_classroom_node') onSelectProject('smart-classroom');
                        }
                      }}
                      onMouseEnter={() => setHoveredNode(node.id)}
                      onMouseLeave={() => setHoveredNode(null)}
                    >
                      {/* Node Halo / Pulse for Core or Selected */}
                      {isCore && (
                        <circle
                          r="38"
                          fill="rgba(108, 140, 255, 0.05)"
                          stroke="#6C8CFF"
                          strokeWidth="0.5"
                          strokeDasharray="2,2"
                        />
                      )}

                      {/* Main Node Shape */}
                      <circle
                        r={isCore ? 6 : isPrimary ? 5 : isProject ? 4.5 : 3.5}
                        fill={isSelected ? '#6C8CFF' : '#08090A'}
                        stroke={isSelected ? '#ffffff' : isProject ? '#6C8CFF' : '#444653'}
                        strokeWidth={isSelected ? 2 : 1}
                        className="transition-all duration-200 group-hover:scale-125"
                      />

                      {/* Node Label */}
                      <text
                        y={isCore ? -14 : node.y > 300 ? 18 : -12}
                        textAnchor="middle"
                        className={`font-mono text-[10px] font-medium tracking-wider transition-all duration-200 ${
                          isSelected
                            ? 'fill-[#ffffff] font-bold'
                            : isProject
                            ? 'fill-[#6C8CFF]'
                            : 'fill-[#8e909f] group-hover:fill-[#e2e2e5]'
                        }`}
                      >
                        {node.label}
                      </text>

                      {isCore && (
                        <text
                          y={20}
                          textAnchor="middle"
                          className="font-mono text-[8px] fill-[#6C8CFF] tracking-widest"
                        >
                          CORE ARCHITECT
                        </text>
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Bottom Legend */}
            <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-[#1a1c1e] font-mono text-[10px] text-[#8e909f]">
              <div className="flex items-center gap-6">
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full border border-[#ffffff] bg-[#6C8CFF]"></span>
                  <span>CORE</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full border border-[#444653] bg-[#08090A]"></span>
                  <span>DISCIPLINES</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full border border-[#6C8CFF] bg-[#08090A]"></span>
                  <span>PROJECT ARTIFACTS</span>
                </span>
              </div>
              <span className="text-[#444653] text-[9px] uppercase tracking-wider">
                CLICK TO INSPECT DOMAIN
              </span>
            </div>
          </div>

          {/* Right Column: Node Detail Telemetry HUD */}
          <div className="lg:col-span-4 border border-[#222428] bg-[#121416] p-6 relative">
            <div className="flex items-center justify-between pb-4 border-b border-[#222428] mb-6">
              <div className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-[#6C8CFF]" />
                <span className="font-mono text-xs text-[#e2e2e5] font-semibold uppercase tracking-wider">
                  NODE TELEMETRY
                </span>
              </div>
              <span className="font-mono text-[10px] text-[#6C8CFF] px-2 py-0.5 border border-[#222428] bg-[#08090A]">
                {activeNode.category.toUpperCase()}
              </span>
            </div>

            <div className="mb-6">
              <h4 className="font-display text-xl font-bold text-white mb-2">
                {activeNode.label}
              </h4>
              <p className="font-sans text-sm text-[#8e909f] leading-relaxed">
                {activeNode.description}
              </p>
            </div>

            {/* Technologies */}
            <div className="mb-6">
              <div className="font-mono text-[10px] text-[#8e909f] uppercase tracking-widest mb-3 flex items-center gap-2">
                <Layers className="w-3 h-3 text-[#6C8CFF]" />
                <span>APPLIED TECHNOLOGIES &amp; METHODS</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {activeNode.technologies.map((tech, idx) => (
                  <span key={idx} className="chip text-[10px]">
                    {tech}
                  </span>
                ))}
              </div>
            </div>

            {/* Connected Pathways */}
            <div className="pt-4 border-t border-[#222428]">
              <div className="font-mono text-[10px] text-[#8e909f] uppercase tracking-widest mb-2 flex items-center gap-2">
                <Activity className="w-3 h-3 text-[#6C8CFF]" />
                <span>SIGNAL ROUTING PATHWAYS</span>
              </div>
              <div className="space-y-1">
                {activeNode.connections.length > 0 ? (
                  activeNode.connections.map((cId) => {
                    const conn = SYSTEM_NODES.find((n) => n.id === cId);
                    return (
                      <div
                        key={cId}
                        className="font-mono text-xs text-[#e2e2e5] flex items-center justify-between py-1 px-2 bg-[#08090A] border border-[#1a1c1e]"
                      >
                        <span className="text-[#8e909f]">→ {conn?.label || cId}</span>
                        <span className="text-[#6C8CFF] text-[9px]">LINKED</span>
                      </div>
                    );
                  })
                ) : (
                  <div className="font-mono text-xs text-[#444653] italic py-1">
                    Leaf node / terminal subsystem
                  </div>
                )}
              </div>
            </div>

            {activeNode.category === 'project' && (
              <div className="mt-6 pt-4 border-t border-[#222428]">
                <button
                  onClick={() => {
                    if (onSelectProject) {
                      if (activeNode.id === 'cityflow_node') onSelectProject('cityflow-command');
                      if (activeNode.id === 'optitriage_node') onSelectProject('optitriage');
                      if (activeNode.id === 'smart_classroom_node') onSelectProject('smart-classroom');
                    }
                  }}
                  className="w-full button-outline font-mono text-xs py-3 text-center uppercase tracking-widest text-[#6C8CFF] hover:bg-[#6C8CFF]/10 block"
                >
                  VIEW CASE STUDY ↗
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
