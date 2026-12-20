export type {
  VisualizationId,
  SimulationState,
  ProjectVisualizationConfig,
  ArchitectureNode,
  ProjectCaseStudy,
  ProjectEntry,
} from './project';

export interface ProjectMeta {
  id: string;
  slug: string;
  number: string;
  title: string;
  subtitle: string;
  tagline?: string;
  category: string;
  shortDescription: string;
  fullDescription: string;
  image?: string;
  tags: string[];
  systemPipeline: string[];
  keyTechnologies: string[];
  metricsDisclaimer?: string;
  simulationStates: {
    id: number;
    name: string;
    description: string;
    badge?: string;
    details: string;
  }[];
}

export interface CaseStudyData {
  id: string;
  slug: string;
  number: string;
  title: string;
  subtitle: string;
  category: string;
  timeline: string;
  role: string;
  overview: {
    summary: string;
    context: string;
    scope: string;
  };
  theProblem: {
    headline: string;
    challenges: {
      title: string;
      description: string;
    }[];
  };
  systemArchitecture: {
    headline: string;
    description: string;
    pipeline: {
      step: string;
      label: string;
      description: string;
    }[];
    specifications: {
      label: string;
      value: string;
    }[];
  };
  technicalApproach: {
    headline: string;
    points: {
      title: string;
      detail: string;
    }[];
  };
  implementation: {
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
  engineeringChallenges: {
    headline: string;
    challenges: {
      title: string;
      impact: string;
      solution: string;
    }[];
  };
  limitations: string[];
  futureDirections: string[];
  keyLearnings: string[];
}

export interface SystemNode {
  id: string;
  label: string;
  category: 'core' | 'primary' | 'sub' | 'project';
  x: number;
  y: number;
  connections: string[];
  description: string;
  technologies: string[];
  projectSlug?: string;
}
