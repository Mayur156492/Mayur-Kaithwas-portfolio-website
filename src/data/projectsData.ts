import { CaseStudyData, ProjectMeta } from '../types/index';
import { PROJECT_REGISTRY, SYSTEM_NODES } from './projects';

export { SYSTEM_NODES };

export const PROJECTS: ProjectMeta[] = PROJECT_REGISTRY.map((p, idx) => ({
  id: p.id,
  slug: p.slug,
  number: p.number || String(idx + 1).padStart(2, '0'),
  title: p.title,
  subtitle: p.subtitle,
  tagline: p.tagline,
  category: p.category,
  shortDescription: p.shortDescription,
  fullDescription: p.fullDescription,
  image: p.thumbnailImage || p.heroImage,
  tags: p.tags,
  systemPipeline: p.systemPipeline || [],
  keyTechnologies: p.keyTechnologies,
  metricsDisclaimer: p.metricsDisclaimer,
  simulationStates: p.simulationStates,
}));

export const CASE_STUDIES: Record<string, CaseStudyData> = Object.fromEntries(
  PROJECT_REGISTRY.filter((p) => p.caseStudy).map((p, idx) => {
    const cs = p.caseStudy!;
    const data: CaseStudyData = {
      id: p.id,
      slug: p.slug,
      number: p.number || String(idx + 1).padStart(2, '0'),
      title: p.title,
      subtitle: p.subtitle,
      category: p.category,
      timeline: p.timeline || p.year,
      role: p.role || 'Systems Engineer',
      overview: {
        summary: cs.overview?.summary || p.fullDescription,
        context: cs.overview?.context || '',
        scope: cs.overview?.scope || '',
      },
      theProblem: {
        headline: cs.problem?.headline || 'Problem Statement',
        challenges: cs.problem?.challenges || [],
      },
      systemArchitecture: {
        headline: cs.architecture?.headline || 'System Architecture',
        description: cs.architecture?.description || '',
        pipeline: cs.architecture?.pipeline || [],
        specifications: cs.architecture?.specifications || [],
      },
      technicalApproach: {
        headline: cs.technicalApproach?.headline || 'Technical Approach',
        points: cs.technicalApproach?.points || [],
      },
      implementation: {
        headline: cs.implementation?.headline || 'Implementation',
        modules: cs.implementation?.modules || [],
        codeSnippet: cs.implementation?.codeSnippet,
      },
      engineeringChallenges: {
        headline: cs.challenges?.headline || 'Engineering Challenges',
        challenges: cs.challenges?.items || [],
      },
      limitations: cs.limitations || [],
      futureDirections: cs.futureImprovements || [],
      keyLearnings: cs.keyLearnings || [],
    };
    return [p.slug, data];
  })
);
