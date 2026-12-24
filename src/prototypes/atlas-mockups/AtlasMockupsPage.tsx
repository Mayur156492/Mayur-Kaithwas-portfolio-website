import React, { useMemo, useState } from 'react';
import type { AtlasNodeId } from '../atlas-spike/atlasTypes';
import { MockupAEditorialAtlas } from './MockupAEditorialAtlas';
import { MockupBImmersiveAtlas } from './MockupBImmersiveAtlas';
import { MockupCInteractiveAtlas } from './MockupCInteractiveAtlas';
import styles from './interactiveAtlas.module.css';

interface AtlasMockupsPageProps {
  onNavigate: (path: string, hash?: string) => void;
}

type MockupVariant = 'a' | 'b' | 'c';

const VALID_NODES: AtlasNodeId[] = ['overview', 'cityflow', 'optitriage', 'smart-classroom'];
const VARIANTS: Record<MockupVariant, string> = {
  a: 'A: Editorial + Atlas',
  b: 'B: Immersive Atlas',
  c: 'C: Interactive Atlas',
};

export const AtlasMockupsPage: React.FC<AtlasMockupsPageProps> = ({ onNavigate }) => {
  const initial = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    const requested = params.get('variant');
    const variant = requested === 'b' || requested === 'c' ? requested : 'a';
    const n = params.get('node') as AtlasNodeId | null;
    const clean = params.get('clean') === '1';
    return {
      variant,
      node: (n && VALID_NODES.includes(n) ? n : variant === 'c' ? 'overview' : 'cityflow') as AtlasNodeId,
      clean,
    };
  }, []);

  const [variant, setVariant] = useState<MockupVariant>(initial.variant);
  const [selectedNode, setSelectedNode] = useState<AtlasNodeId>(initial.node);

  return (
    <main id="main-content" className="w-full min-h-screen bg-[#07080B]">
      {/* Dev-only comparison controls, hidden in clean captures. */}
      {!initial.clean && (
        <nav
          aria-label="Mockup variant switcher"
          className={styles.comparison}
        >
          <span>Compare mockups</span>
          {(Object.keys(VARIANTS) as MockupVariant[]).map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={variant === id}
              onClick={() => {
                if (variant !== id && id === 'c') setSelectedNode('overview');
                setVariant(id);
              }}
              className={styles.comparisonButton}
            >
              {VARIANTS[id]}
            </button>
          ))}
        </nav>
      )}

      {variant === 'a' ? (
        <MockupAEditorialAtlas
          selectedNode={selectedNode}
          onSelectNode={setSelectedNode}
          onNavigate={onNavigate}
          showAnnotation={!initial.clean}
        />
      ) : variant === 'b' ? (
        <MockupBImmersiveAtlas
          selectedNode={selectedNode}
          onSelectNode={setSelectedNode}
          onNavigate={onNavigate}
        />
      ) : (
        <MockupCInteractiveAtlas
          selectedNode={selectedNode}
          onSelectNode={setSelectedNode}
          onNavigate={onNavigate}
        />
      )}
    </main>
  );
};

export default AtlasMockupsPage;
