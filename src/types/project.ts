export type VisualizationId = 'cityflow' | 'optitriage' | 'smart-classroom';

export interface SimulationState {
  id: number;
  name: string;
  description: string;
  badge?: string;
  details: string;
}

export interface ProjectVisualizationConfig {
  id?: VisualizationId;
  simulationStates?: SimulationState[];
  fallbackImage?: string;
  fallbackAlt?: string;
  fallbackCaption?: string;
}

export interface ArchitectureNode {
  id: string;
  step: string;
  label: string;
  layer: string;
  summary: string;
  responsibility: string;
  inputs: string[];
  outputs: string[];
  connectsTo: string[];
  decision: string;
}

export interface ProjectCaseStudy {
  overview?: {
    summary: string;
    context?: string;
    scope?: string;
  };
  problem?: {
    headline: string;
    challenges: {
      title: string;
      description: string;
    }[];
  };
  goals?: {
    headline?: string;
    items: string[];
  };
  architecture?: {
    headline: string;
    description: string;
    nodes?: ArchitectureNode[];
    pipeline?: {
      step: string;
      label: string;
      description: string;
    }[];
    specifications?: {
      label: string;
      value: string;
    }[];
  };
  technicalApproach?: {
    headline: string;
    points: {
      title: string;
      detail: string;
    }[];
  };
  implementation?: {
    headline: string;
    modules: {
      name: string;
      technology: string;
      details: string;
    }[];
    codeSnippet?: {
      language: string;
      filename: string;
      code: string;
    };
  };
  keyFeatures?: {
    headline?: string;
    items: {
      title: string;
      description: string;
    }[];
  };
  challenges?: {
    headline: string;
    items: {
      title: string;
      impact: string;
      solution: string;
    }[];
  };
  results?: {
    headline?: string;
    metrics?: {
      label: string;
      value: string;
      note?: string;
    }[];
    outcomes?: string[];
  };
  limitations?: string[];
  futureImprovements?: string[];
  keyLearnings?: string[];
}

export interface ProjectEntry {
  id: string;
  slug: string;
  number?: string;
  title: string;
  subtitle: string;
  tagline?: string;
  category: string;
  year: string;
  role?: string;
  timeline?: string;
  featured: boolean;
  displayOrder: number;
  accentColor?: string;
  ambientWash?: string;
  shortDescription: string;
  fullDescription: string;
  thumbnailImage?: string;
  heroImage?: string;
  githubUrl?: string;
  liveDemoUrl?: string;
  tags: string[];
  keyTechnologies: string[];
  systemPipeline?: string[];
  metricsDisclaimer?: string;
  visualization?: ProjectVisualizationConfig;
  simulationStates: SimulationState[];
  caseStudy?: ProjectCaseStudy;
}
