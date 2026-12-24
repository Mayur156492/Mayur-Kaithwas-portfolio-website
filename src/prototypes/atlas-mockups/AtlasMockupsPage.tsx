import React, { useMemo, useState } from 'react';
import type { AtlasNodeId } from '../atlas-spike/atlasTypes';
import { MockupAEditorialAtlas } from './MockupAEditorialAtlas';
import { MockupBImmersiveAtlas } from './MockupBImmersiveAtlas';

interface AtlasMockupsPageProps {
  onNavigate: (path: string, hash?: string) => void;
}

type MockupVariant = 'a' | 'b';

const VALID_NODES: AtlasNodeId[] = ['overview', 'cityflow', 'optitriage', 'smart-classroom'];

export const AtlasMockupsPage: React.FC<AtlasMockupsPageProps> = ({ onNavigate }) => {
  const initial = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    const v = params.get('variant');
    const n = params.get('node') as AtlasNodeId | null;
    const clean = params.get('clean') === '1';
    return {
      variant: (v === 'b' ? 'b' : 'a') as MockupVariant,
      node: (n && VALID_NODES.includes(n) ? n : 'cityflow') as AtlasNodeId,
      clean,
    };
  }, []);

  const [variant, setVariant] = useState<MockupVariant>(initial.variant);
  const [selectedNode, setSelectedNode] = useState<AtlasNodeId>(initial.node);

  return (
    <main id="main-content" className="w-full min-h-screen bg-[#07080B]">
      {/* Floating Dev-Only Variant Switcher (hidden when ?clean=1 for screenshots) */}
      {!initial.clean && (
        <div
          aria-label="Mockup variant switcher"
          className="fixed bottom-4 right-4 z-50 flex items-center gap-1.5 border border-[#2A303D] bg-[#0B0D12]/95 px-2.5 py-2 shadow-2xl font-mono text-[10px] uppercase tracking-[0.12em]"
        >
          <span className="text-[#8e909f] px-1">MOCKUP:</span>
          <button
            type="button"
            aria-pressed={variant === 'a'}
            onClick={() => setVariant('a')}
            className={`px-2.5 py-1 border transition-colors ${
              variant === 'a'
                ? 'border-[#6C8CFF] bg-[#141824] text-[#F4F5F8]'
                : 'border-[#222428] text-[#8e909f] hover:text-[#F4F5F8]'
            }`}
          >
            A: Editorial + Atlas
          </button>
          <button
            type="button"
            aria-pressed={variant === 'b'}
            onClick={() => setVariant('b')}
            className={`px-2.5 py-1 border transition-colors ${
              variant === 'b'
                ? 'border-[#6C8CFF] bg-[#141824] text-[#F4F5F8]'
                : 'border-[#222428] text-[#8e909f] hover:text-[#F4F5F8]'
            }`}
          >
            B: Immersive Atlas
          </button>
        </div>
      )}

      {variant === 'a' ? (
        <MockupAEditorialAtlas
          selectedNode={selectedNode}
          onSelectNode={setSelectedNode}
          onNavigate={onNavigate}
          showAnnotation={!initial.clean}
        />
      ) : (
        <MockupBImmersiveAtlas
          selectedNode={selectedNode}
          onSelectNode={setSelectedNode}
          onNavigate={onNavigate}
        />
      )}
    </main>
  );
};

export default AtlasMockupsPage;
