import React from 'react';
import type { AtlasNodeId, AtlasProjectNodeId } from '../atlas-spike/atlasTypes';
import { MOCKUP_NODES } from './mockupData';

interface StaticAtlasPreviewProps {
  selectedNode: AtlasNodeId;
  onSelectNode: (id: AtlasNodeId) => void;
  compact?: boolean;
}

const NODE_COORDS: Record<AtlasProjectNodeId, { cx: number; cy: number; labelX: number; labelY: number }> = {
  cityflow: { cx: 145, cy: 205, labelX: 145, labelY: 252 },
  optitriage: { cx: 360, cy: 185, labelX: 360, labelY: 232 },
  'smart-classroom': { cx: 250, cy: 84, labelX: 250, labelY: 50 },
};

/**
 * Lightweight architectural SVG blueprint preview used on Tablet (<1024px),
 * Mobile, and Reduced-Motion views — zero WebGL or Three.js fetch.
 */
export const StaticAtlasPreview: React.FC<StaticAtlasPreviewProps> = ({
  selectedNode,
  onSelectNode,
  compact = false,
}) => {
  const active = MOCKUP_NODES[selectedNode];

  return (
    <div
      className={`relative w-full border border-[#222428] bg-[#07080B] overflow-hidden ${
        compact ? 'p-4' : 'p-5 md:p-6'
      }`}
      style={{
        backgroundImage:
          'linear-gradient(to right, rgba(34,36,40,0.32) 1px, transparent 1px), linear-gradient(to bottom, rgba(34,36,40,0.32) 1px, transparent 1px)',
        backgroundSize: '32px 32px',
      }}
    >
      {/* Top status bar */}
      <div className="flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#8e909f] mb-3">
        <span className="inline-flex items-center gap-2 text-[#F4F5F8]">
          <span
            aria-hidden="true"
            className="w-1.5 h-1.5"
            style={{ backgroundColor: active.accentHex }}
          />
          <span>ATLAS BLUEPRINT // {active.shortLabel}</span>
        </span>
        <span>STATIC TOPOLOGY</span>
      </div>

      {/* Architectural orbital topology diagram */}
      <svg
        viewBox="0 0 500 280"
        role="img"
        aria-label="Engineering Atlas architectural topology showing CityFlow Command, OptiTriage, and Smart Classroom orbiting the central core"
        className="w-full h-auto block"
      >
        {/* Concentric orbital blueprint rings */}
        <circle cx="250" cy="155" r="42" fill="none" stroke="#222428" strokeWidth="1" />
        <circle cx="250" cy="155" r="92" fill="none" stroke="#222428" strokeWidth="1" strokeDasharray="3 4" />
        <circle cx="250" cy="155" r="134" fill="none" stroke="#1A1D25" strokeWidth="1" />

        {/* Conduits from central core to each system */}
        {(['cityflow', 'optitriage', 'smart-classroom'] as const).map((id) => {
          const pt = NODE_COORDS[id];
          const meta = MOCKUP_NODES[id];
          const isSelected = selectedNode === id;
          return (
            <line
              key={`line-${id}`}
              x1="250"
              y1="155"
              x2={pt.cx}
              y2={pt.cy}
              stroke={isSelected ? meta.accentHex : '#2A303D'}
              strokeWidth={isSelected ? 1.6 : 1}
              strokeOpacity={isSelected ? 0.9 : 0.7}
            />
          );
        })}

        {/* Central Core Monolith */}
        <g>
          <polygon
            points="250,136 268,146 268,164 250,174 232,164 232,146"
            fill="#0E1015"
            stroke="#6C8CFF"
            strokeWidth="1.2"
          />
          <circle cx="250" cy="155" r="4" fill="#6C8CFF" />
        </g>

        {/* Three Distinct Architectural Project Nodes */}
        {/* 01 CityFlow — Isometric Grid Block */}
        <g
          role="button"
          tabIndex={0}
          aria-label="Select CityFlow Command"
          onClick={() => onSelectNode('cityflow')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onSelectNode('cityflow');
            }
          }}
          className="cursor-pointer focus:outline-none"
        >
          <rect
            x="119"
            y="179"
            width="52"
            height="52"
            fill="#0E1015"
            stroke="#00E5FF"
            strokeWidth={selectedNode === 'cityflow' ? 2 : 1.1}
          />
          <line x1="136" y1="179" x2="136" y2="231" stroke="#00E5FF" strokeOpacity="0.45" strokeWidth="0.8" />
          <line x1="154" y1="179" x2="154" y2="231" stroke="#00E5FF" strokeOpacity="0.45" strokeWidth="0.8" />
          <line x1="119" y1="196" x2="171" y2="196" stroke="#00E5FF" strokeOpacity="0.45" strokeWidth="0.8" />
          <line x1="119" y1="214" x2="171" y2="214" stroke="#00E5FF" strokeOpacity="0.45" strokeWidth="0.8" />
          <circle cx="145" cy="205" r="7" fill="none" stroke="#00E5FF" strokeWidth="1.2" />
          <text
            x="145"
            y="251"
            textAnchor="middle"
            fill={selectedNode === 'cityflow' ? '#00E5FF' : '#A1A8B8'}
            fontSize="10"
            fontFamily="monospace"
            letterSpacing="1.4"
          >
            01 CITYFLOW
          </text>
        </g>

        {/* 02 OptiTriage — Concentric Signal Rings + Waveform */}
        <g
          role="button"
          tabIndex={0}
          aria-label="Select OptiTriage"
          onClick={() => onSelectNode('optitriage')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onSelectNode('optitriage');
            }
          }}
          className="cursor-pointer focus:outline-none"
        >
          <circle
            cx="360"
            cy="185"
            r="28"
            fill="#0E1015"
            stroke="#34D399"
            strokeWidth={selectedNode === 'optitriage' ? 2 : 1.1}
          />
          <circle cx="360" cy="185" r="17" fill="none" stroke="#34D399" strokeOpacity="0.55" strokeWidth="1" />
          <polyline
            points="336,185 349,185 354,173 360,196 366,181 371,185 384,185"
            fill="none"
            stroke="#34D399"
            strokeWidth="1.4"
          />
          <text
            x="360"
            y="232"
            textAnchor="middle"
            fill={selectedNode === 'optitriage' ? '#34D399' : '#A1A8B8'}
            fontSize="10"
            fontFamily="monospace"
            letterSpacing="1.4"
          >
            02 OPTITRIAGE
          </text>
        </g>

        {/* 03 Smart Classroom — Sensor Lattice + Controller */}
        <g
          role="button"
          tabIndex={0}
          aria-label="Select Smart Classroom"
          onClick={() => onSelectNode('smart-classroom')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onSelectNode('smart-classroom');
            }
          }}
          className="cursor-pointer focus:outline-none"
        >
          <rect
            x="222"
            y="60"
            width="56"
            height="42"
            fill="#0E1015"
            stroke="#F59E0B"
            strokeWidth={selectedNode === 'smart-classroom' ? 2 : 1.1}
          />
          <rect x="243" y="75" width="14" height="12" fill="#151923" stroke="#F59E0B" strokeWidth="1" />
          <circle cx="230" cy="68" r="2.2" fill="#F59E0B" />
          <circle cx="270" cy="68" r="2.2" fill="#F59E0B" />
          <circle cx="230" cy="94" r="2.2" fill="#F59E0B" />
          <circle cx="270" cy="94" r="2.2" fill="#F59E0B" />
          <text
            x="250"
            y="48"
            textAnchor="middle"
            fill={selectedNode === 'smart-classroom' ? '#F59E0B' : '#A1A8B8'}
            fontSize="10"
            fontFamily="monospace"
            letterSpacing="1.4"
          >
            03 SMART CLASSROOM
          </text>
        </g>
      </svg>
    </div>
  );
};
