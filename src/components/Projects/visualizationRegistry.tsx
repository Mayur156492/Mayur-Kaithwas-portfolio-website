import React from 'react';
import { ProjectEntry, VisualizationId } from '../../types/index';
import { CityFlowVisualization } from './CityFlowVisualization';
import { OptiTriageVisualization } from './OptiTriageVisualization';
import { SmartClassroomVisualization } from './SmartClassroomVisualization';

export interface ProjectVisualizationProps {
  project: ProjectEntry;
  scrollProgress?: number;
  activeStateIndex?: number;
  onStateChange?: (index: number) => void;
  onRequestStage?: (index: number) => void;
  interactive?: boolean;
  isReducedMotion?: boolean;
  /** When true (Homepage split layout), hides duplicate stage title/description in the right card footer. */
  compactFooter?: boolean;
}

export const VISUALIZATION_REGISTRY: Record<
  VisualizationId,
  React.ComponentType<ProjectVisualizationProps>
> = {
  cityflow: CityFlowVisualization,
  optitriage: OptiTriageVisualization,
  'smart-classroom': SmartClassroomVisualization,
};

export const ProjectVisualizationRenderer: React.FC<ProjectVisualizationProps> = (props) => {
  const { project } = props;
  const vizId = project.visualization?.id;
  const VisualizationComponent = vizId ? VISUALIZATION_REGISTRY[vizId] : undefined;

  if (VisualizationComponent && project.simulationStates.length > 0) {
    return <VisualizationComponent {...props} />;
  }

  const previewSrc =
    project.visualization?.fallbackImage || project.heroImage || project.thumbnailImage;
  const previewAlt =
    project.visualization?.fallbackAlt || `${project.title} architecture preview`;

  if (previewSrc) {
    return (
      <figure className="w-full h-full flex flex-col justify-between bg-[#08090A] border border-[#222428] overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#222428] bg-[#0c0e10] font-mono text-xs">
          <span className="text-[#e2e2e5] font-semibold uppercase tracking-wider">
            {project.title} // PREVIEW
          </span>
          <span className="text-[#858999] text-[10px] uppercase tracking-widest">
            {project.year}
          </span>
        </div>
        <div className="relative flex-1 min-h-[280px] bg-[#0c0e10] flex items-center justify-center overflow-hidden">
          <img
            src={previewSrc}
            alt={previewAlt}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover"
          />
        </div>
        {project.visualization?.fallbackCaption && (
          <figcaption className="px-4 py-3 border-t border-[#222428] bg-[#121416] font-mono text-[11px] text-[#8e909f]">
            {project.visualization.fallbackCaption}
          </figcaption>
        )}
      </figure>
    );
  }

  return (
    <div className="w-full h-full min-h-[320px] flex flex-col justify-between bg-[#08090A] border border-[#222428] p-6">
      <div className="flex items-center justify-between pb-4 border-b border-[#222428] font-mono text-xs">
        <span className="text-[#6C8CFF] font-semibold uppercase tracking-wider">
          {project.category}
        </span>
        <span className="text-[#858999]">{project.year}</span>
      </div>

      <div className="my-auto py-6">
        <div className="font-mono text-[10px] text-[#858999] uppercase tracking-widest mb-3">
          SYSTEM PIPELINE OVERVIEW
        </div>
        {project.systemPipeline && project.systemPipeline.length > 0 ? (
          <ol className="space-y-2 font-mono text-xs">
            {project.systemPipeline.map((step, idx) => (
              <li
                key={idx}
                className="flex items-center gap-3 p-2.5 border border-[#222428] bg-[#0c0e10] text-[#e2e2e5]"
              >
                <span className="text-[#6C8CFF] font-bold">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="font-sans text-sm text-[#8e909f] leading-relaxed">
            {project.fullDescription}
          </p>
        )}
      </div>

      <div className="pt-4 border-t border-[#222428] flex flex-wrap gap-1.5">
        {project.keyTechnologies.slice(0, 6).map((tech, idx) => (
          <span key={idx} className="chip text-[10px]">
            {tech}
          </span>
        ))}
      </div>
    </div>
  );
};
