/**
 * Talent Pool Mock Data and Configuration for Module M3
 * Module M3 – Candidates and AI Screening -> Talent Pool Management
 */

export const PIPELINE_STAGES = [
  'New',
  'Contacted',
  'Engaged',
  'Interviewing',
  'Ready for Opportunity',
];

export const DEPARTMENTS = [
  'Engineering',
  'Data & AI',
  'Cloud & Infrastructure',
  'Product & Design',
  'Executive',
  'Security',
  'Operations',
];

export const initialTalentPools = [
  {
    id: 'POOL-001',
    name: 'Core Frontend & Web Performance',
    description: 'Elite React, TypeScript, and modern frontend architects with proven track record in micro-frontends and sub-second web vitals.',
    department: 'Engineering',
    createdDate: '2026-11-10',
    status: 'Active',
    members: [
      {
        candidateId: 'CAND-001',
        pipelineStage: 'Ready for Opportunity',
        addedDate: '2026-11-12',
        notes: 'Top tier React/GraphQL architect. Ideal for Lead Frontend openings.',
      },
      {
        candidateId: 'CAND-006',
        pipelineStage: 'Interviewing',
        addedDate: '2026-11-14',
        notes: '9+ yrs experience. Completed initial architectural deep dive.',
      },
    ],
  },
  {
    id: 'POOL-002',
    name: 'AI & Machine Learning Specialists',
    description: 'Specialized researchers and systems engineers with deep experience in LLM alignment, inference serving (vLLM/Triton), and GPU clusters.',
    department: 'Data & AI',
    createdDate: '2026-11-12',
    status: 'Active',
    members: [
      {
        candidateId: 'CAND-002',
        pipelineStage: 'Ready for Opportunity',
        addedDate: '2026-11-15',
        notes: 'Exceptional background in PyTorch & speculative decoding.',
      },
    ],
  },
  {
    id: 'POOL-003',
    name: 'Cloud Infrastructure & SRE Guild',
    description: 'Multi-cloud Kubernetes architects, Terraform specialists, and reliability engineers with experience in high-availability enterprise services.',
    department: 'Cloud & Infrastructure',
    createdDate: '2026-11-15',
    status: 'Active',
    members: [
      {
        candidateId: 'CAND-003',
        pipelineStage: 'Engaged',
        addedDate: '2026-11-16',
        notes: 'Experienced in GCP & Kubernetes cluster failover protocols.',
      },
      {
        candidateId: 'CAND-010',
        pipelineStage: 'Contacted',
        addedDate: '2026-11-18',
        notes: 'Confirmed interest in upcoming Staff SRE role.',
      },
    ],
  },
  {
    id: 'POOL-004',
    name: 'Executive & High-Growth Technical Leads',
    description: 'Pre-vetted technical leads, principal architects, and senior staff engineers ready for fast-track leadership opportunities.',
    department: 'Executive',
    createdDate: '2026-11-18',
    status: 'Active',
    members: [
      {
        candidateId: 'CAND-007',
        pipelineStage: 'Engaged',
        addedDate: '2026-11-19',
        notes: 'Mobile tech lead with experience scaling iOS engineering teams.',
      },
      {
        candidateId: 'CAND-008',
        pipelineStage: 'New',
        addedDate: '2026-11-20',
        notes: 'Principal security engineer. Passed preliminary background check.',
      },
    ],
  },
];

/**
 * Helper to return color/badge styling for pipeline stages
 */
export function getStageBadgeConfig(stage) {
  switch (stage) {
    case 'Ready for Opportunity':
      return {
        variant: 'success',
        bg: 'bg-emerald-50',
        text: 'text-emerald-700',
        border: 'border-emerald-200',
        dot: 'bg-emerald-500',
        icon: 'bi-check-circle-fill',
      };
    case 'Interviewing':
      return {
        variant: 'warning',
        bg: 'bg-amber-50',
        text: 'text-amber-700',
        border: 'border-amber-200',
        dot: 'bg-amber-500',
        icon: 'bi-camera-video-fill',
      };
    case 'Engaged':
      return {
        variant: 'primary',
        bg: 'bg-indigo-50',
        text: 'text-indigo-700',
        border: 'border-indigo-200',
        dot: 'bg-indigo-500',
        icon: 'bi-chat-dots-fill',
      };
    case 'Contacted':
      return {
        variant: 'info',
        bg: 'bg-sky-50',
        text: 'text-sky-700',
        border: 'border-sky-200',
        dot: 'bg-sky-500',
        icon: 'bi-envelope-check-fill',
      };
    case 'New':
    default:
      return {
        variant: 'neutral',
        bg: 'bg-slate-100',
        text: 'text-slate-700',
        border: 'border-slate-200',
        dot: 'bg-slate-400',
        icon: 'bi-stars',
      };
  }
}
