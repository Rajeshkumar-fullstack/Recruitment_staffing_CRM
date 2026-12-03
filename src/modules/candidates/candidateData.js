/**
 * Candidate Mock Dataset and Helper Services for Module M3
 * Contains rich profiles with Education, Work Experience, Dynamic Activity Timeline,
 * and Detailed Candidate-Specific AI Match Evaluations with Weighted Criteria Scoring.
 */

export const SCREENING_STATUS_OPTIONS = ['Shortlisted', 'Under Review', 'Not Qualified'];

/**
 * Automated AI Screening Status Rules:
 * - 60% and above: Shortlisted
 * - 40% to 59%: Under Review
 * - Below 40%: Not Qualified
 */
export function getAutoScreeningStatus(score) {
  const numericScore = Number(score);
  if (Number.isNaN(numericScore)) return 'Under Review';
  if (numericScore >= 60) return 'Shortlisted';
  if (numericScore >= 40) return 'Under Review';
  return 'Not Qualified';
}

export const DEFAULT_SCORING_WEIGHTS = {
  skills: 40,
  experience: 25,
  projects: 15,
  qualification: 10,
  otherRequirements: 10,
};

export const SCORING_CRITERIA_CONFIG = [
  {
    key: 'skills',
    label: 'Skills',
    icon: 'bi-code-slash',
    barColor: 'bg-[#2563EB]',
    defaultWeight: 40,
  },
  {
    key: 'experience',
    label: 'Experience',
    icon: 'bi-briefcase',
    barColor: 'bg-emerald-500',
    defaultWeight: 25,
  },
  {
    key: 'projects',
    label: 'Projects',
    icon: 'bi-kanban',
    barColor: 'bg-indigo-500',
    defaultWeight: 15,
  },
  {
    key: 'qualification',
    label: 'Qualification',
    icon: 'bi-mortarboard',
    barColor: 'bg-sky-500',
    defaultWeight: 10,
  },
  {
    key: 'otherRequirements',
    label: 'Other Job Requirements',
    icon: 'bi-list-check',
    barColor: 'bg-violet-500',
    defaultWeight: 10,
  },
];

export const JOB_EXPERIENCE_REQUIREMENTS = {
  'Senior Full Stack Engineer': 5.0,
  'Lead AI/ML Engineer': 6.0,
  'Cloud DevOps Architect': 6.0,
  'Senior Product Designer': 5.0,
  'Frontend Architect': 8.0,
  'VP of Product Management': 10.0,
  'Cybersecurity Lead': 6.0,
  'Data Analytics Manager': 5.0,
  'Full Stack Developer': 3.0,
};

export function getJobRequiredExperience(appliedPosition) {
  if (!appliedPosition) return 3.0;
  if (JOB_EXPERIENCE_REQUIREMENTS[appliedPosition] !== undefined) {
    return JOB_EXPERIENCE_REQUIREMENTS[appliedPosition];
  }
  const lower = appliedPosition.toLowerCase();
  if (lower.includes('vp') || lower.includes('director') || lower.includes('principal')) return 10.0;
  if (lower.includes('architect')) return 7.0;
  if (lower.includes('lead') || lower.includes('staff')) return 6.0;
  if (lower.includes('senior') || lower.includes('manager')) return 5.0;
  if (lower.includes('junior') || lower.includes('associate')) return 1.0;
  return 3.0;
}

export function parseExperienceYears(expVal) {
  if (typeof expVal === 'number' && !Number.isNaN(expVal)) return expVal;
  if (typeof expVal === 'string') {
    const match = expVal.match(/(\d+(?:\.\d+)?)/);
    if (match) return parseFloat(match[1]);
  }
  return 0;
}

export function calculateExperienceGap(candidateYears, requiredYears) {
  const cand = Number(parseFloat(candidateYears || 0).toFixed(1));
  const req = Number(parseFloat(requiredYears || 0).toFixed(1));
  const diff = Number((cand - req).toFixed(1));
  const meetsRequirement = diff >= 0;

  let gapLabel = '0.0 yrs';
  let gapDescription = 'Exact match with role requirement';
  if (diff > 0) {
    gapLabel = `+${diff.toFixed(1)} yrs`;
    gapDescription = `${diff.toFixed(1)} yrs above required experience`;
  } else if (diff < 0) {
    gapLabel = `${diff.toFixed(1)} yrs`;
    gapDescription = `${Math.abs(diff).toFixed(1)} yrs below required experience`;
  }

  return {
    requiredExperience: req,
    candidateExperience: cand,
    gapYears: diff,
    gapLabel,
    gapDescription,
    meetsRequirement,
    statusLabel: meetsRequirement ? 'Meets Requirement' : 'Does Not Meet',
  };
}

const jobScoringWeightsRegistry = new Map();

export function validateScoringWeights(weights) {
  if (!weights || typeof weights !== 'object') {
    return { valid: false, total: 0, error: 'Invalid scoring weights configuration.' };
  }
  let total = 0;
  for (const { key, label } of SCORING_CRITERIA_CONFIG) {
    const raw = weights[key];
    if (raw === '' || raw === null || raw === undefined) {
      return {
        valid: false,
        total: 0,
        error: `${label} weight is required (0% to 100%).`,
      };
    }
    const val = Number(raw);
    if (Number.isNaN(val) || val < 0 || val > 100) {
      return {
        valid: false,
        total: 0,
        error: `${label} weight must be a number between 0% and 100%.`,
      };
    }
    total += val;
  }
  const roundedTotal = Number(total.toFixed(2));
  if (Math.abs(roundedTotal - 100) > 0.001) {
    return {
      valid: false,
      total: roundedTotal,
      error: `Total weight must equal 100% (currently ${roundedTotal}%).`,
    };
  }
  return { valid: true, total: roundedTotal, error: null };
}

export function getJobScoringWeights(jobTitle) {
  if (jobTitle && jobScoringWeightsRegistry.has(jobTitle)) {
    return { ...jobScoringWeightsRegistry.get(jobTitle) };
  }
  return { ...DEFAULT_SCORING_WEIGHTS };
}

export function setJobScoringWeights(jobTitle, weights) {
  const validation = validateScoringWeights(weights);
  if (!validation.valid) {
    return { valid: false, error: validation.error, weights: getJobScoringWeights(jobTitle) };
  }
  const normalized = {};
  for (const { key } of SCORING_CRITERIA_CONFIG) {
    normalized[key] = Number(weights[key]);
  }
  if (jobTitle) {
    jobScoringWeightsRegistry.set(jobTitle, normalized);
  }
  return { valid: true, error: null, weights: normalized };
}

export function resetJobScoringWeights(jobTitle) {
  if (jobTitle) {
    jobScoringWeightsRegistry.delete(jobTitle);
  }
  return { ...DEFAULT_SCORING_WEIGHTS };
}

export function resetAllJobScoringWeights() {
  jobScoringWeightsRegistry.clear();
}

export function calculateWeightedAIScore(criteriaScores = {}, weights = DEFAULT_SCORING_WEIGHTS) {
  let rawSum = 0;
  const breakdown = SCORING_CRITERIA_CONFIG.map((item) => {
    const score = Math.min(100, Math.max(0, Number(criteriaScores[item.key] ?? 0)));
    const weight = Number(weights[item.key] ?? item.defaultWeight);
    const contribution = Number(((score * weight) / 100).toFixed(2));
    rawSum += (score * weight) / 100;
    return {
      ...item,
      score,
      weight,
      contribution,
    };
  });

  const exactScore = Number(rawSum.toFixed(1));
  const overallScore = Math.round(rawSum);
  const classification =
    overallScore >= 90 ? 'Top Pick' : overallScore >= 75 ? 'Qualified' : 'Low Match';

  return {
    overallScore,
    exactScore,
    classification,
    breakdown,
  };
}

export function deriveCriteriaScoresForTarget(targetScore = 85) {
  const clamped = Math.min(100, Math.max(0, Math.round(Number(targetScore) || 0)));
  if (clamped >= 5 && clamped <= 95) {
    return {
      skills: clamped + 2,
      experience: clamped - 2,
      projects: clamped,
      qualification: clamped + 1,
      otherRequirements: clamped - 4,
    };
  }
  return {
    skills: clamped,
    experience: clamped,
    projects: clamped,
    qualification: clamped,
    otherRequirements: clamped,
  };
}

/**
 * Builds deterministic, source-verified Supporting Evidence records for all 5 AI scoring criteria.
 * - Uses exact candidate profile / mock resume text when source data exists.
 * - Explicitly returns "Evidence not available" when source data is missing or unprovided.
 * - Clearly distinguishes mock demonstration records from live/provided profile excerpts.
 */
export function buildCriteriaSupportingEvidence(candidate, breakdown = []) {
  if (!candidate) return [];

  const isMockDemo = Boolean(
    candidate.isMockData ||
      (typeof candidate.id === 'string' &&
        /^CAND-0(0[1-9]|1[0-2])$/.test(candidate.id))
  );

  const presence = candidate._sourcePresence || {
    skills: Array.isArray(candidate.skills) && candidate.skills.length > 0,
    experience:
      Array.isArray(candidate.experienceHistory) &&
      candidate.experienceHistory.length > 0,
    projects:
      Array.isArray(candidate.projects) && candidate.projects.length > 0,
    qualification:
      Array.isArray(candidate.education) && candidate.education.length > 0,
    otherRequirements:
      (Array.isArray(candidate.otherRequirements) &&
        candidate.otherRequirements.length > 0) ||
      Boolean(
        typeof candidate.otherRequirements === 'string' &&
          candidate.otherRequirements.trim()
      ),
  };

  const breakdownMap = new Map(breakdown.map((b) => [b.key, b]));
  const jobRole = candidate.appliedPosition || 'target role';
  const matchedSkills = candidate.aiEvaluation?.matchedSkills || [];
  const originLabel = isMockDemo ? 'Mock Demonstration Data' : 'Candidate Profile Data';

  // 1. Skills
  const skillsMeta = breakdownMap.get('skills') || {
    score: 0,
    weight: 40,
    contribution: 0,
  };
  const hasSkills = presence.skills && Array.isArray(candidate.skills) && candidate.skills.length > 0;
  const skillsEvidence = {
    key: 'skills',
    criterion: 'Skills',
    source: 'Skills section',
    available: hasSkills,
    originLabel: hasSkills ? originLabel : 'Missing Source Data',
    score: skillsMeta.score,
    weight: skillsMeta.weight,
    contribution: skillsMeta.contribution,
    excerpt: hasSkills
      ? `Skills listed: ${candidate.skills.join(', ')}`
      : 'Evidence not available',
    matchRationale: hasSkills
      ? matchedSkills.length > 0
        ? `Supports ${skillsMeta.score}/100 (+${skillsMeta.contribution.toFixed(1)} pts): ${matchedSkills.length} listed skill(s) (${matchedSkills.slice(0, 4).join(', ')}) directly align with core technical requirements for ${jobRole}.`
        : `Supports ${skillsMeta.score}/100 (+${skillsMeta.contribution.toFixed(1)} pts): Evaluated listed technical competencies against required stack for ${jobRole}.`
      : `No skills listed in candidate profile to substantiate the ${skillsMeta.score}/100 Skills score for ${jobRole}.`,
  };

  // 2. Experience
  const expMeta = breakdownMap.get('experience') || {
    score: 0,
    weight: 25,
    contribution: 0,
  };
  const primaryExp =
    presence.experience &&
    Array.isArray(candidate.experienceHistory) &&
    candidate.experienceHistory.length > 0
      ? candidate.experienceHistory[0]
      : null;
  const hasExperience = Boolean(primaryExp);
  const expResp =
    primaryExp?.responsibilities && primaryExp.responsibilities.length > 0
      ? ` "${primaryExp.responsibilities[0]}"`
      : '';
  const expYears =
    candidate.experienceYears !== undefined
      ? candidate.experienceYears
      : parseExperienceYears(candidate.experience);
  const reqYears =
    candidate.aiEvaluation?.requiredExperienceYears ??
    getJobRequiredExperience(jobRole);

  const experienceEvidence = {
    key: 'experience',
    criterion: 'Experience',
    source: 'Work experience',
    available: hasExperience,
    originLabel: hasExperience ? originLabel : 'Missing Source Data',
    score: expMeta.score,
    weight: expMeta.weight,
    contribution: expMeta.contribution,
    excerpt: hasExperience
      ? `${primaryExp.designation} at ${primaryExp.company} (${primaryExp.period || primaryExp.duration}, ${primaryExp.duration}).${expResp}`
      : 'Evidence not available',
    matchRationale: hasExperience
      ? `Supports ${expMeta.score}/100 (+${expMeta.contribution.toFixed(1)} pts): ${expYears.toFixed(1)} yrs total tenure vs ${reqYears.toFixed(1)} yrs required for ${jobRole}; role duties demonstrate ${expYears >= reqYears ? 'direct seniority alignment' : 'partial tenure coverage'}.`
      : `Work experience entries were not provided to verify ${jobRole} seniority requirements (${reqYears.toFixed(1)} yrs baseline).`,
  };

  // 3. Projects
  const projMeta = breakdownMap.get('projects') || {
    score: 0,
    weight: 15,
    contribution: 0,
  };
  const primaryProj =
    presence.projects &&
    Array.isArray(candidate.projects) &&
    candidate.projects.length > 0
      ? candidate.projects[0]
      : null;
  const hasProjects = Boolean(primaryProj);
  const projExcerpt = hasProjects
    ? typeof primaryProj === 'string'
      ? primaryProj
      : `${primaryProj.title || primaryProj.name}: "${primaryProj.description || primaryProj.impact || ''}"`
    : 'Evidence not available';

  const projectsEvidence = {
    key: 'projects',
    criterion: 'Projects',
    source: 'Project details',
    available: hasProjects,
    originLabel: hasProjects ? originLabel : 'Missing Source Data',
    score: projMeta.score,
    weight: projMeta.weight,
    contribution: projMeta.contribution,
    excerpt: projExcerpt,
    matchRationale: hasProjects
      ? `Supports ${projMeta.score}/100 (+${projMeta.contribution.toFixed(1)} pts): Documented project delivery directly demonstrates hands-on execution complexity required for ${jobRole}.`
      : `Project details not provided in candidate profile; cannot cite specific project deliverables for ${jobRole}.`,
  };

  // 4. Qualification
  const qualMeta = breakdownMap.get('qualification') || {
    score: 0,
    weight: 10,
    contribution: 0,
  };
  const primaryEdu =
    presence.qualification &&
    Array.isArray(candidate.education) &&
    candidate.education.length > 0
      ? candidate.education[0]
      : null;
  const hasQualification = Boolean(primaryEdu);
  const qualHonors = primaryEdu?.honors ? ` — ${primaryEdu.honors}` : '';

  const qualificationEvidence = {
    key: 'qualification',
    criterion: 'Qualification',
    source: 'Education details',
    available: hasQualification,
    originLabel: hasQualification ? originLabel : 'Missing Source Data',
    score: qualMeta.score,
    weight: qualMeta.weight,
    contribution: qualMeta.contribution,
    excerpt: hasQualification
      ? `${primaryEdu.degree}, ${primaryEdu.institution}${primaryEdu.year ? ` (${primaryEdu.year})` : ''}${qualHonors}`
      : 'Evidence not available',
    matchRationale: hasQualification
      ? `Supports ${qualMeta.score}/100 (+${qualMeta.contribution.toFixed(1)} pts): Academic qualification satisfies formal educational criteria for ${jobRole}.`
      : `Education details were not provided in candidate profile to verify academic prerequisites for ${jobRole}.`,
  };

  // 5. Other Job Requirements
  const otherMeta = breakdownMap.get('otherRequirements') || {
    score: 0,
    weight: 10,
    contribution: 0,
  };
  const rawOther = presence.otherRequirements ? candidate.otherRequirements : null;
  const hasOther = Boolean(
    rawOther &&
      ((Array.isArray(rawOther) && rawOther.length > 0) ||
        (typeof rawOther === 'string' && rawOther.trim().length > 0))
  );
  const otherExcerpt = hasOther
    ? Array.isArray(rawOther)
      ? rawOther.join(' • ')
      : rawOther
    : 'Evidence not available';

  const otherEvidence = {
    key: 'otherRequirements',
    criterion: 'Other Job Requirements',
    source: 'Resume section',
    available: hasOther,
    originLabel: hasOther ? originLabel : 'Missing Source Data',
    score: otherMeta.score,
    weight: otherMeta.weight,
    contribution: otherMeta.contribution,
    excerpt: otherExcerpt,
    matchRationale: hasOther
      ? `Supports ${otherMeta.score}/100 (+${otherMeta.contribution.toFixed(1)} pts): Confirms non-technical role expectations (leadership, certifications, compliance, or collaboration) for ${jobRole}.`
      : `No additional resume section details (certifications, leadership, or authorization notes) available for ${jobRole}.`,
  };

  return [
    skillsEvidence,
    experienceEvidence,
    projectsEvidence,
    qualificationEvidence,
    otherEvidence,
  ];
}

/**
 * Downloads the candidate's actual resume file (from File/Blob or server URL).
 * Throws an explicit error with code 'NO_RESUME' if no resume exists,
 * or an error if fetching or initiating the browser download fails.
 */
export async function downloadCandidateResume(candidate) {
  const resumeFile = candidate?.resumeFile || null;
  const resumeUrl = candidate?.resume?.url || candidate?.resumeUrl || null;
  const defaultName = `${(candidate?.name || 'Candidate').replace(/\s+/g, '_')}_Resume.pdf`;
  const fileName =
    candidate?.resume?.fileName ||
    candidate?.resumeFileName ||
    resumeFile?.name ||
    defaultName;

  if (!resumeFile && !resumeUrl) {
    const err = new Error('Resume is not available for this candidate');
    err.code = 'NO_RESUME';
    throw err;
  }

  if (
    typeof document === 'undefined' ||
    typeof URL === 'undefined' ||
    typeof URL.createObjectURL !== 'function' ||
    typeof HTMLAnchorElement === 'undefined' ||
    !('download' in HTMLAnchorElement.prototype)
  ) {
    throw new Error('Browser file download is not supported in this environment.');
  }

  let blobToDownload = resumeFile;

  if (!blobToDownload && resumeUrl) {
    const response = await fetch(resumeUrl);
    if (!response || !response.ok) {
      throw new Error(
        `Unable to retrieve resume file (HTTP ${response?.status || 'Network Error'}).`
      );
    }

    const contentType = response.headers?.get?.('content-type') || '';
    if (contentType.toLowerCase().includes('text/html')) {
      throw new Error('Resume file was not found on the server.');
    }

    blobToDownload = await response.blob();
    if (!blobToDownload || blobToDownload.size === 0) {
      throw new Error('Downloaded resume file is empty.');
    }
  }

  const objectUrl = URL.createObjectURL(blobToDownload);
  if (!objectUrl || typeof objectUrl !== 'string') {
    throw new Error('Could not initialize browser download URL.');
  }

  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = fileName;
  anchor.rel = 'noopener noreferrer';
  anchor.style.display = 'none';

  document.body.appendChild(anchor);
  try {
    anchor.click();
  } finally {
    if (anchor.parentNode) {
      anchor.parentNode.removeChild(anchor);
    }
    setTimeout(() => {
      if (typeof URL.revokeObjectURL === 'function') {
        URL.revokeObjectURL(objectUrl);
      }
    }, 1500);
  }

  return { fileName, size: blobToDownload.size };
}

export const mockCandidates = [
  {
    id: 'CAND-001',
    name: 'Alexander Wright',
    email: 'a.wright@enterprise-cloud.io',
    phone: '+1 (555) 234-8901',
    location: 'San Francisco, CA',
    appliedPosition: 'Senior Full Stack Engineer',
    currentCompany: 'Apex Cloud Solutions',
    experience: '6.5 yrs',
    experienceYears: 6.5,
    aiScore: 94,
    status: 'Shortlisted',
    appliedDate: '2026-11-20',
    resume: {
      fileName: 'Alexander_Wright_Resume.pdf',
      url: '/resumes/Alexander_Wright_Resume.pdf',
      mimeType: 'application/pdf',
    },
    summary: 'Seasoned full-stack developer with 6+ years building distributed React/Node micro-frontends and cloud-native services. Proven track record leading frontend performance initiatives and architecting GraphQL APIs for 2M+ active enterprise users.',
    aiVerdict: 'Top 3% match for Senior Full Stack role. Strong architectural depth in TypeScript and distributed system boundaries.',
    skills: ['React', 'TypeScript', 'Node.js', 'AWS', 'GraphQL', 'PostgreSQL', 'Docker', 'Tailwind CSS'],
    projects: [
      {
        title: 'Unified Apollo GraphQL Federation',
        description: 'Migrated legacy REST APIs to unified Apollo GraphQL federation, reducing client latency by 38%.',
      },
      {
        title: 'Modular Micro-Frontend Enterprise Dashboard',
        description: 'Architected distributed React/TypeScript micro-frontend platform serving 120k daily active enterprise accounts.',
      },
    ],
    otherRequirements: 'Mentored 4 junior engineers on React best practices and Vitest unit test coverage; US work authorization verified.',
    education: [
      {
        degree: 'B.S. in Computer Science',
        institution: 'University of California, Berkeley',
        location: 'Berkeley, CA',
        year: '2019',
        honors: 'Magna Cum Laude (GPA 3.85/4.0)',
      },
    ],
    experienceHistory: [
      {
        company: 'Apex Cloud Solutions',
        designation: 'Senior Full Stack Engineer',
        duration: '2.5 yrs',
        period: 'Jun 2024 - Present',
        location: 'San Francisco, CA',
        responsibilities: [
          'Led architecture of modular micro-frontend dashboard serving 120k daily active enterprise accounts.',
          'Migrated legacy REST APIs to unified Apollo GraphQL federation, reducing client latency by 38%.',
          'Mentored 4 junior engineers on React best practices and comprehensive unit test coverage with Vitest.',
        ],
      },
      {
        company: 'Veloce Data Systems',
        designation: 'Software Engineer II',
        duration: '4.0 yrs',
        period: 'Aug 2020 - May 2024',
        location: 'San Jose, CA',
        responsibilities: [
          'Developed real-time financial reporting views using React, TypeScript, and WebSocket subscriptions.',
          'Optimized PostgreSQL query execution plans, resolving database locking bottlenecks during peak trading hours.',
          'Built CI/CD pipeline using GitHub Actions and AWS ECS for zero-downtime blue/green deployments.',
        ],
      },
    ],
    aiEvaluation: {
      overallScore: 94,
      classification: 'Top Pick',
      requiredExperienceYears: 5.0,
      criteriaScores: {
        skills: 95,
        experience: 92,
        projects: 96,
        qualification: 96,
        otherRequirements: 90,
      },
      matchedSkills: ['React', 'TypeScript', 'Node.js', 'GraphQL', 'AWS', 'PostgreSQL', 'Docker'],
      missingSkills: ['Next.js App Router', 'Kubernetes Helm'],
      matchReasons: [
        '6.5+ years of verified production experience in React, Node.js, and TypeScript architectures.',
        'Demonstrated leadership in micro-frontend federation and high-throughput GraphQL APIs.',
        'CS degree from UC Berkeley with Magna Cum Laude honors directly satisfies educational criteria.',
      ],
      evidence: [
        {
          source: 'Skills',
          detail: 'Proficiency confirmed across 7 of 9 target full-stack technologies with active production experience.',
        },
        {
          source: 'Work History',
          detail: 'Senior Full Stack Engineer at Apex Cloud Solutions, architecting micro-frontends and reducing API latency by 38%.',
        },
        {
          source: 'Education',
          detail: 'B.S. in Computer Science from UC Berkeley (GPA 3.85/4.0), surpassing technical academic benchmarks.',
        },
      ],
      strengths: [
        'Deep expertise in modern React component lifecycles and frontend architecture.',
        'Solid full-stack API capabilities using Node.js and Apollo GraphQL federation.',
        'Proven track record of mentoring junior engineers and promoting unit test coverage with Vitest.',
      ],
      improvementAreas: [
        'Could expand cloud infrastructure knowledge around Kubernetes cluster orchestration.',
        'Limited exposure to next-generation edge computing runtimes.',
      ],
    },
    timeline: [
      {
        id: 'EVT-101',
        type: 'STATUS_UPDATE',
        title: 'Status Updated to Shortlisted',
        date: 'Nov 27, 2026',
        time: '04:15 PM',
        author: 'Sarah Jenkins (Recruiting Lead)',
        description: 'Candidate passed the technical screening with distinction. Progressed to executive panel round.',
        badgeVariant: 'success',
        icon: 'bi-check2-circle',
      },
      {
        id: 'EVT-102',
        type: 'INTERVIEW',
        title: 'Technical Screen Completed',
        date: 'Nov 25, 2026',
        time: '02:00 PM',
        author: 'David Chen (Principal Architect)',
        description: 'Strong performance on live coding & system design. Clear modular separation of React components.',
        badgeVariant: 'primary',
        icon: 'bi-camera-video',
      },
      {
        id: 'EVT-103',
        type: 'AI_EVALUATION',
        title: 'AI Screening Evaluation',
        date: 'Nov 21, 2026',
        time: '11:30 AM',
        author: 'StaffAI Automated Screening Engine',
        description: 'Assigned 94% Match Score. High competency overlap in React, Node.js, and AWS infrastructure.',
        badgeVariant: 'info',
        icon: 'bi-cpu',
      },
      {
        id: 'EVT-104',
        type: 'RESUME_SCREENING',
        title: 'Resume Screening Passed',
        date: 'Nov 20, 2026',
        time: '03:45 PM',
        author: 'ATS Auto-Filter',
        description: 'Candidate verified for 6.5 years engineering experience and US work authorization.',
        badgeVariant: 'neutral',
        icon: 'bi-file-earmark-check',
      },
      {
        id: 'EVT-105',
        type: 'APPLICATION_SUBMITTED',
        title: 'Application Submitted',
        date: 'Nov 20, 2026',
        time: '09:12 AM',
        author: 'Candidate (LinkedIn Easy Apply)',
        description: 'Submitted application for Senior Full Stack Engineer with resume and portfolio link.',
        badgeVariant: 'neutral',
        icon: 'bi-send',
      },
    ],
  },
  {
    id: 'CAND-002',
    name: 'Sophia Patel',
    email: 'sophia.patel@datastream.net',
    phone: '+1 (555) 345-6712',
    location: 'Seattle, WA',
    appliedPosition: 'Lead AI/ML Engineer',
    currentCompany: 'NeuralCraft AI',
    experience: '8.0 yrs',
    experienceYears: 8.0,
    aiScore: 97,
    status: 'Shortlisted',
    appliedDate: '2026-11-18',
    resume: {
      fileName: 'Sophia_Patel_Resume.pdf',
      url: '/resumes/Sophia_Patel_Resume.pdf',
      mimeType: 'application/pdf',
    },
    summary: 'Senior machine learning engineer and researcher specialized in LLM alignment, speculative decoding, and scalable inference infrastructure. Authored 3 top-tier conference papers on parameter-efficient fine-tuning.',
    aiVerdict: 'Top 1% candidate for Lead AI/ML Engineer. Exceptional depth in PyTorch, Triton kernels, and multi-agent systems.',
    skills: ['Python', 'PyTorch', 'LLMs', 'FastAPI', 'MLOps', 'CUDA', 'vLLM', 'Ray', 'Transformers'],
    projects: [
      {
        title: '70B Open-Weights Reasoning Model (FP8)',
        description: 'Spearheaded development of 70B parameter open-weights reasoning model with FP8 quantizations and speculative drafting.',
      },
      {
        title: 'Distributed vLLM Inference Cluster',
        description: 'Built high-throughput distributed inference cluster serving 450 requests/sec with 42% lower latency.',
      },
    ],
    otherRequirements: 'Authored 3 top-tier conference papers on parameter-efficient fine-tuning; leads cross-functional AI research tracks.',
    education: [
      {
        degree: 'M.S. in Computer Science (AI Specialization)',
        institution: 'University of Washington',
        location: 'Seattle, WA',
        year: '2018',
        honors: 'Dean’s Honor List',
      },
      {
        degree: 'B.S. in Electrical & Computer Engineering',
        institution: 'Purdue University',
        location: 'West Lafayette, IN',
        year: '2016',
        honors: 'Summa Cum Laude',
      },
    ],
    experienceHistory: [
      {
        company: 'NeuralCraft AI',
        designation: 'Staff ML Engineer',
        duration: '3.5 yrs',
        period: 'Apr 2023 - Present',
        location: 'Seattle, WA',
        responsibilities: [
          'Spearheaded development of 70B parameter open-weights reasoning model with FP8 quantizations.',
          'Built high-throughput distributed inference cluster serving 450 requests/sec with vLLM and TensorRT-LLM.',
          'Reduced generation latency by 42% through speculative drafting and custom KV-cache eviction policies.',
        ],
      },
      {
        company: 'Cognitive Engine Corp',
        designation: 'Senior Deep Learning Engineer',
        duration: '4.5 yrs',
        period: 'Sep 2018 - Mar 2023',
        location: 'Redmond, WA',
        responsibilities: [
          'Engineered end-to-end multimodal transformer pipelines for structured document extraction.',
          'Managed GPU compute budget on AWS (p4d.24xlarge) and implemented automated Spot instance checkpoints.',
        ],
      },
    ],
    aiEvaluation: {
      overallScore: 97,
      classification: 'Top Pick',
      requiredExperienceYears: 6.0,
      criteriaScores: {
        skills: 98,
        experience: 96,
        projects: 98,
        qualification: 98,
        otherRequirements: 93,
      },
      matchedSkills: ['Python', 'PyTorch', 'LLMs', 'FastAPI', 'MLOps', 'CUDA', 'vLLM', 'Ray'],
      missingSkills: ['LangChain legacy abstractions'],
      matchReasons: [
        '8.0 years of specialized experience in deep learning, LLM alignment, and high-throughput inference.',
        'Published research in parameter-efficient fine-tuning and speculative decoding.',
        'Master’s degree in CS (AI Specialization) from University of Washington.',
      ],
      evidence: [
        {
          source: 'Skills',
          detail: 'Mastery in PyTorch, CUDA kernel optimizations, and scalable model serving with vLLM.',
        },
        {
          source: 'Work History',
          detail: 'Staff ML Engineer at NeuralCraft AI, building inference clusters serving 450 req/sec.',
        },
        {
          source: 'Education',
          detail: 'M.S. in Computer Science (AI Specialization) from University of Washington with Dean’s Honor List.',
        },
      ],
      strengths: [
        'Exceptional expertise in distributed GPU memory management and FP8 quantization.',
        'Proven ability to scale model serving while lowering inference latency by 42%.',
        'Strong technical leadership and high research publication velocity.',
      ],
      improvementAreas: [
        'Limited exposure to mobile edge inference optimization (CoreML / ONNX Mobile).',
      ],
    },
    timeline: [
      {
        id: 'EVT-201',
        type: 'STATUS_UPDATE',
        title: 'Status Updated to Shortlisted',
        date: 'Nov 26, 2026',
        time: '01:30 PM',
        author: 'Elena Vance (Talent Acquisition)',
        description: 'Candidate prioritized for final leadership conversation with CTO.',
        badgeVariant: 'success',
        icon: 'bi-check2-circle',
      },
      {
        id: 'EVT-202',
        type: 'INTERVIEW',
        title: 'Technical Deep-Dive on LLM Serving',
        date: 'Nov 24, 2026',
        time: '10:00 AM',
        author: 'Marcus Chen (VP of AI Research)',
        description: 'Scored 5/5 on distributed GPU architecture and kernel-level optimizations. Strong recommendation.',
        badgeVariant: 'primary',
        icon: 'bi-camera-video',
      },
      {
        id: 'EVT-203',
        type: 'AI_EVALUATION',
        title: 'AI Screening Evaluation',
        date: 'Nov 19, 2026',
        time: '02:15 PM',
        author: 'StaffAI Automated Screening Engine',
        description: 'Assigned 97% Match Score. Candidate has extensive track record in target domain.',
        badgeVariant: 'info',
        icon: 'bi-cpu',
      },
      {
        id: 'EVT-204',
        type: 'APPLICATION_SUBMITTED',
        title: 'Direct Referral Application',
        date: 'Nov 18, 2026',
        time: '11:00 AM',
        author: 'Referred by Dr. Robert Evans',
        description: 'Referred directly by Engineering Director with priority review flag.',
        badgeVariant: 'neutral',
        icon: 'bi-send',
      },
    ],
  },
  {
    id: 'CAND-003',
    name: 'Marcus Brody',
    email: 'marcus.brody@infraops.dev',
    phone: '+1 (555) 456-7823',
    location: 'Austin, TX',
    appliedPosition: 'Cloud DevOps Architect',
    currentCompany: 'ScaleOps Global',
    experience: '7.0 yrs',
    experienceYears: 7.0,
    aiScore: 82,
    status: 'Shortlisted',
    appliedDate: '2026-11-21',
    resume: {
      fileName: 'Marcus_Brody_Resume.pdf',
      url: '/resumes/Marcus_Brody_Resume.pdf',
      mimeType: 'application/pdf',
    },
    summary: 'Cloud infrastructure engineer with hands-on expertise building GitOps delivery pipelines, multi-region Kubernetes clusters, and automated security scanning in GCP and AWS environments.',
    aiVerdict: 'Qualified fit (82%). Solid infrastructure background; recommend validating DR failover experience.',
    skills: ['Kubernetes', 'Terraform', 'GCP', 'AWS', 'Docker', 'ArgoCD', 'Prometheus', 'Helm'],
    projects: [
      {
        title: 'Multi-Region GKE Infrastructure Automation',
        description: 'Built standardized Terraform modules for GCP VPCs and 45 production Kubernetes clusters supporting 99.99% SLA.',
      },
    ],
    otherRequirements: 'Active Cloud Armor security compliance and GitOps delivery governance across 3 cloud regions.',
    education: [
      {
        degree: 'B.S. in Information Systems',
        institution: 'University of Texas at Austin',
        location: 'Austin, TX',
        year: '2019',
        honors: 'Dean’s List',
      },
    ],
    experienceHistory: [
      {
        company: 'ScaleOps Global',
        designation: 'Senior DevOps Architect',
        duration: '3.0 yrs',
        period: 'Nov 2023 - Present',
        location: 'Austin, TX',
        responsibilities: [
          'Maintained 45 production Kubernetes clusters across 3 regions supporting 99.99% SLA.',
          'Wrote standardized Terraform modules for GCP cloud VPCs, GKE clusters, and Cloud Armor firewalls.',
        ],
      },
    ],
    aiEvaluation: {
      overallScore: 82,
      classification: 'Qualified',
      requiredExperienceYears: 6.0,
      criteriaScores: {
        skills: 85,
        experience: 80,
        projects: 80,
        qualification: 82,
        otherRequirements: 78,
      },
      matchedSkills: ['Kubernetes', 'Terraform', 'GCP', 'AWS', 'Docker', 'Prometheus'],
      missingSkills: ['Multi-region disaster recovery failover automation', 'Istio service mesh'],
      matchReasons: [
        '7.0 years in cloud infrastructure, GitOps, and multi-cluster Kubernetes deployments.',
        'Standardized Terraform infrastructure-as-code modules across GCP and AWS environments.',
      ],
      evidence: [
        {
          source: 'Skills',
          detail: 'Hands-on experience configuring GKE clusters and Prometheus monitoring.',
        },
        {
          source: 'Work History',
          detail: 'Senior DevOps Architect at ScaleOps Global, maintaining 45 production Kubernetes clusters.',
        },
        {
          source: 'Education',
          detail: 'B.S. in Information Systems from UT Austin.',
        },
      ],
      strengths: [
        'Solid containerization and CI/CD automation expertise using ArgoCD and Helm.',
        'Consistent adherence to infrastructure-as-code best practices.',
      ],
      improvementAreas: [
        'Needs deeper hands-on exposure to active-active multi-cloud failover strategies.',
        'Lacks certification in advanced cloud security engineering.',
      ],
    },
    timeline: [
      {
        id: 'EVT-301',
        type: 'STATUS_UPDATE',
        title: 'Status Updated to Under Review',
        date: 'Nov 23, 2026',
        time: '03:00 PM',
        author: 'Hiring Team',
        description: 'Resume under review by Cloud Architecture Committee.',
        badgeVariant: 'primary',
        icon: 'bi-clock-history',
      },
      {
        id: 'EVT-302',
        type: 'AI_EVALUATION',
        title: 'AI Screening Evaluation',
        date: 'Nov 21, 2026',
        time: '04:45 PM',
        author: 'StaffAI Automated Screening Engine',
        description: 'Assigned 82% Match Score. Strong in Kubernetes and Terraform; average in multi-cloud DR.',
        badgeVariant: 'info',
        icon: 'bi-cpu',
      },
      {
        id: 'EVT-303',
        type: 'APPLICATION_SUBMITTED',
        title: 'Application Received',
        date: 'Nov 21, 2026',
        time: '01:20 PM',
        author: 'Careers Portal',
        description: 'Application submitted for Cloud DevOps Architect.',
        badgeVariant: 'neutral',
        icon: 'bi-send',
      },
    ],
  },
  {
    id: 'CAND-004',
    name: 'Elena Rostova',
    email: 'elena.rostova@designcraft.org',
    phone: '+1 (555) 567-8934',
    location: 'New York, NY',
    appliedPosition: 'Senior Product Designer',
    currentCompany: 'Studio Hexagon',
    experience: '5.2 yrs',
    experienceYears: 5.2,
    aiScore: 89,
    status: 'Shortlisted',
    appliedDate: '2026-11-22',
    resume: {
      fileName: 'Elena_Rostova_Resume.pdf',
      url: '/resumes/Elena_Rostova_Resume.pdf',
      mimeType: 'application/pdf',
    },
    summary: 'Product designer focusing on enterprise workflows, design tokens, and user research. Passionate about turning complex multi-step data pipelines into effortless user interactions.',
    aiVerdict: 'Strong portfolio (89%). Demonstrates clear visual hierarchy and quantitative UX improvements.',
    skills: ['Figma', 'Design Systems', 'UX Research', 'Design Tokens', 'Prototyping', 'User Testing'],
    projects: [
      {
        title: 'Enterprise Design Token System',
        description: 'Architected unified design token library adopted by 18 engineering teams, saving ~400 dev hours per quarter.',
      },
    ],
    otherRequirements: 'Led quantitative UX activation initiatives improving 30-day onboarding completion from 64% to 79%.',
    education: [
      {
        degree: 'B.F.A. in Interaction Design',
        institution: 'Rhode Island School of Design (RISD)',
        location: 'Providence, RI',
        year: '2021',
        honors: 'Departmental Honors',
      },
    ],
    experienceHistory: [
      {
        company: 'Studio Hexagon',
        designation: 'Senior Product Designer',
        duration: '2.5 yrs',
        period: 'May 2024 - Present',
        location: 'New York, NY',
        responsibilities: [
          'Architected design system adopted by 18 engineering teams, saving ~400 dev hours per quarter.',
          'Redesigned core onboarding flow, increasing 30-day user activation from 64% to 79%.',
        ],
      },
    ],
    aiEvaluation: {
      overallScore: 89,
      classification: 'Qualified',
      requiredExperienceYears: 5.0,
      criteriaScores: {
        skills: 92,
        experience: 86,
        projects: 90,
        qualification: 90,
        otherRequirements: 82,
      },
      matchedSkills: ['Figma', 'Design Systems', 'UX Research', 'Design Tokens', 'Prototyping'],
      missingSkills: ['Framer advanced animations', 'HTML/CSS handoff coding'],
      matchReasons: [
        '5.2 years designing complex enterprise B2B SaaS workflows and multi-brand design systems.',
        'Degree in Interaction Design from Rhode Island School of Design (RISD).',
      ],
      evidence: [
        {
          source: 'Skills',
          detail: 'Advanced Figma component architecture with design tokens and auto-layout.',
        },
        {
          source: 'Work History',
          detail: 'Senior Product Designer at Studio Hexagon, increasing 30-day user activation from 64% to 79%.',
        },
        {
          source: 'Education',
          detail: 'B.F.A. in Interaction Design from RISD with departmental honors.',
        },
      ],
      strengths: [
        'Outstanding enterprise UX case studies and usability testing methodologies.',
        'Strong cross-functional alignment with engineering teams using standardized tokens.',
      ],
      improvementAreas: [
        'Could deepen quantitative A/B testing analytics integration in early wireframe stages.',
      ],
    },
    timeline: [
      {
        id: 'EVT-401',
        type: 'INTERVIEW',
        title: 'Portfolio Review Scheduled',
        date: 'Nov 28, 2026',
        time: '11:00 AM',
        author: 'Maya Lin (Design Director)',
        description: 'Scheduled 60-minute case study walk-through of enterprise CRM prototypes.',
        badgeVariant: 'primary',
        icon: 'bi-calendar-check',
      },
      {
        id: 'EVT-402',
        type: 'AI_EVALUATION',
        title: 'AI Screening Evaluation',
        date: 'Nov 22, 2026',
        time: '02:30 PM',
        author: 'StaffAI Automated Screening Engine',
        description: 'Assigned 89% Match Score. High score on enterprise design systems & cross-functional leadership.',
        badgeVariant: 'info',
        icon: 'bi-cpu',
      },
    ],
  },
  {
    id: 'CAND-005',
    name: 'Devon Miller',
    email: 'devon.miller@cybercore.com',
    phone: '+1 (555) 678-9045',
    location: 'Denver, CO',
    appliedPosition: 'Senior Full Stack Engineer',
    currentCompany: 'Legacy Corp',
    experience: '3.0 yrs',
    experienceYears: 3.0,
    aiScore: 58,
    status: 'Under Review',
    appliedDate: '2026-11-23',
    resume: {
      fileName: 'Devon_Miller_Resume.pdf',
      url: '/resumes/Devon_Miller_Resume.pdf',
      mimeType: 'application/pdf',
    },
    summary: 'Backend developer with experience in Java Spring Boot applications and relational database maintenance.',
    aiVerdict: 'Below target threshold (58%). Lacks required 5+ years seniority and modern React architecture experience.',
    skills: ['Java', 'Spring Boot', 'SQL', 'Legacy Migration', 'Maven'],
    education: [
      {
        degree: 'B.S. in Computer Science',
        institution: 'University of Colorado Boulder',
        location: 'Boulder, CO',
        year: '2023',
        honors: '',
      },
    ],
    experienceHistory: [
      {
        company: 'Legacy Corp',
        designation: 'Junior Backend Developer',
        duration: '3.0 yrs',
        period: 'Jun 2023 - Present',
        location: 'Denver, CO',
        responsibilities: [
          'Maintained internal enterprise SOAP and REST web services.',
          'Wrote SQL migration scripts for Oracle database schemas.',
        ],
      },
    ],
    aiEvaluation: {
      overallScore: 58,
      classification: 'Low Match',
      requiredExperienceYears: 5.0,
      criteriaScores: {
        skills: 52,
        experience: 60,
        projects: 58,
        qualification: 70,
        otherRequirements: 65,
      },
      matchedSkills: ['Java', 'SQL', 'Spring Boot'],
      missingSkills: ['React', 'TypeScript', 'Node.js', 'GraphQL', 'AWS cloud-native'],
      matchReasons: [
        'Candidate has 3 years experience primarily in Java Spring Boot legacy applications.',
        'Significant skill mismatch against modern React and TypeScript frontend stack.',
      ],
      evidence: [
        {
          source: 'Skills',
          detail: 'Lacks modern JavaScript/TypeScript and cloud-native architecture skills.',
        },
        {
          source: 'Work History',
          detail: 'Junior developer at Legacy Corp with experience limited to SOAP/REST maintenance.',
        },
        {
          source: 'Education',
          detail: 'B.S. in Computer Science from UC Boulder (recent graduate).',
        },
      ],
      strengths: [
        'Solid fundamentals in object-oriented programming and relational SQL databases.',
      ],
      improvementAreas: [
        'Requires significant upskilling in modern frontend frameworks (React, Next.js).',
        'Needs production experience in cloud infrastructure and distributed microservices.',
      ],
    },
    timeline: [
      {
        id: 'EVT-501',
        type: 'STATUS_UPDATE',
        title: 'Status Updated to Not Qualified',
        date: 'Nov 24, 2026',
        time: '09:00 AM',
        author: 'Recruiting Operations',
        description: 'Candidate did not meet minimum years of experience and React frontend requirements.',
        badgeVariant: 'danger',
        icon: 'bi-x-circle',
      },
      {
        id: 'EVT-502',
        type: 'AI_EVALUATION',
        title: 'AI Screening Evaluation',
        date: 'Nov 23, 2026',
        time: '10:15 AM',
        author: 'StaffAI Automated Screening Engine',
        description: 'Assigned 58% Match Score. Substantial skills gap against Senior Full Stack benchmark.',
        badgeVariant: 'danger',
        icon: 'bi-cpu',
      },
    ],
  },
  {
    id: 'CAND-006',
    name: 'Priya Sharma',
    email: 'priya.sharma@webscale.tech',
    phone: '+1 (555) 789-0156',
    location: 'Boston, MA',
    appliedPosition: 'Frontend Architect',
    currentCompany: 'WebScale Systems',
    experience: '9.0 yrs',
    experienceYears: 9.0,
    aiScore: 96,
    status: 'Shortlisted',
    appliedDate: '2026-11-15',
    resume: {
      fileName: 'Priya_Sharma_Resume.pdf',
      url: '/resumes/Priya_Sharma_Resume.pdf',
      mimeType: 'application/pdf',
    },
    summary: 'Frontend architect and web performance specialist with 9 years architecting client-side applications. Frequent speaker at React conferences and core contributor to open-source UI libraries.',
    aiVerdict: 'Top candidate (96%). Outstanding frontend craftsmanship and performance optimization credentials.',
    skills: ['React', 'Next.js', 'Tailwind CSS', 'Redux', 'Web Vitals', 'TypeScript', 'Web Workers', 'Micro-frontends'],
    projects: [
      {
        title: 'Enterprise React Framework & AST Linter',
        description: 'Standardized React architecture across 35 engineering teams achieving 99+ Lighthouse performance scores.',
      },
    ],
    otherRequirements: 'Frequent React conference speaker and core contributor to open-source UI libraries.',
    education: [
      {
        degree: 'M.S. in Software Engineering',
        institution: 'Carnegie Mellon University',
        location: 'Pittsburgh, PA',
        year: '2017',
        honors: 'Highest Distinction',
      },
    ],
    experienceHistory: [
      {
        company: 'WebScale Systems',
        designation: 'Staff Frontend Architect',
        duration: '4.5 yrs',
        period: 'May 2022 - Present',
        location: 'Boston, MA',
        responsibilities: [
          'Standardized global React frontend framework across 35 teams, achieving 99+ Lighthouse performance scores.',
          'Built custom AST-based linting rules to prevent client-side memory leaks and render cascades.',
        ],
      },
    ],
    aiEvaluation: {
      overallScore: 96,
      classification: 'Top Pick',
      requiredExperienceYears: 8.0,
      criteriaScores: {
        skills: 98,
        experience: 96,
        projects: 96,
        qualification: 96,
        otherRequirements: 88,
      },
      matchedSkills: ['React', 'TypeScript', 'Tailwind CSS', 'Next.js', 'Redux', 'Web Vitals'],
      missingSkills: ['Mobile React Native'],
      matchReasons: [
        '9.0 years leading web performance and building design systems.',
        'M.S. in Software Engineering from Carnegie Mellon University with Highest Distinction.',
      ],
      evidence: [
        {
          source: 'Skills',
          detail: '100/100 Lighthouse performance lead; core contributor to open-source UI libraries.',
        },
        {
          source: 'Work History',
          detail: 'Staff Frontend Architect at WebScale Systems standardizing React frameworks.',
        },
        {
          source: 'Education',
          detail: 'M.S. from Carnegie Mellon University.',
        },
      ],
      strengths: [
        'World-class React performance tuning and client-side profiling expertise.',
      ],
      improvementAreas: [
        'Limited backend Node.js microservice architecture exposure.',
      ],
    },
    timeline: [
      {
        id: 'EVT-601',
        type: 'STATUS_UPDATE',
        title: 'Status Updated to Shortlisted',
        date: 'Nov 20, 2026',
        time: '02:00 PM',
        author: 'Hiring Committee',
        description: 'Technical presentation unanimously approved. Recommended for immediate offer preparation.',
        badgeVariant: 'success',
        icon: 'bi-check2-circle',
      },
      {
        id: 'EVT-602',
        type: 'INTERVIEW',
        title: 'Architecture Panel Interview',
        date: 'Nov 18, 2026',
        time: '01:00 PM',
        author: 'Engineering Leadership Panel',
        description: 'Presented comprehensive design for micro-frontend state federation. Rated Outstanding.',
        badgeVariant: 'primary',
        icon: 'bi-camera-video',
      },
    ],
  },
  {
    id: 'CAND-007',
    name: 'Liam Gallagher',
    email: 'liam.g@mobilefrontier.io',
    phone: '+1 (555) 890-1267',
    location: 'Chicago, IL',
    appliedPosition: 'Lead AI/ML Engineer',
    currentCompany: 'MobileFrontier Apps',
    experience: '2.5 yrs',
    experienceYears: 2.5,
    aiScore: 42,
    status: 'Under Review',
    appliedDate: '2026-11-25',
    resume: null,
    summary: 'Junior mobile application developer specialized in Flutter cross-platform mobile experiences.',
    aiVerdict: 'Role mismatch (42%). Candidate applied for Lead AI role with purely mobile development credentials.',
    skills: ['Flutter', 'Dart', 'iOS Swift', 'REST APIs', 'Firebase'],
    education: [
      {
        degree: 'B.S. in Computer Science',
        institution: 'University of Illinois Urbana-Champaign',
        location: 'Champaign, IL',
        year: '2024',
        honors: '',
      },
    ],
    experienceHistory: [
      {
        company: 'MobileFrontier Apps',
        designation: 'Mobile Developer',
        duration: '2.5 yrs',
        period: 'Jun 2024 - Present',
        location: 'Chicago, IL',
        responsibilities: [
          'Developed consumer iOS and Android applications with Flutter.',
        ],
      },
    ],
    aiEvaluation: {
      overallScore: 42,
      classification: 'Low Match',
      requiredExperienceYears: 6.0,
      criteriaScores: {
        skills: 35,
        experience: 40,
        projects: 40,
        qualification: 65,
        otherRequirements: 55,
      },
      matchedSkills: ['REST APIs', 'Dart'],
      missingSkills: ['Python', 'PyTorch', 'LLMs', 'CUDA', 'Distributed Training', 'vLLM'],
      matchReasons: [
        'Candidate is a junior mobile engineer (2.5 yrs) who applied for Lead AI/ML position.',
        'Zero verified experience in machine learning, PyTorch, or GPU cluster orchestration.',
      ],
      evidence: [
        {
          source: 'Skills',
          detail: 'Mobile development (Flutter/Dart) without machine learning competencies.',
        },
        {
          source: 'Work History',
          detail: 'Mobile developer at MobileFrontier Apps with no AI project contributions.',
        },
        {
          source: 'Education',
          detail: 'Recent graduate from UIUC.',
        },
      ],
      strengths: [
        'Good mobile application development practices.',
      ],
      improvementAreas: [
        'Needs foundational training in deep learning and machine learning mathematics if pivoting to AI.',
      ],
    },
    timeline: [
      {
        id: 'EVT-701',
        type: 'STATUS_UPDATE',
        title: 'Marked Not Qualified',
        date: 'Nov 26, 2026',
        time: '10:00 AM',
        author: 'Talent Acquisition',
        description: 'Candidate profile archived due to technical mismatch with Lead AI role requirements.',
        badgeVariant: 'danger',
        icon: 'bi-x-circle',
      },
    ],
  },
  {
    id: 'CAND-008',
    name: 'Chloe Mitchell',
    email: 'chloe.mitchell@omnistream.com',
    phone: '+1 (555) 901-2378',
    location: 'San Francisco, CA',
    appliedPosition: 'VP of Product Management',
    currentCompany: 'OmniStream Media',
    experience: '11.0 yrs',
    experienceYears: 11.0,
    aiScore: 92,
    status: 'Shortlisted',
    appliedDate: '2026-11-10',
    resume: {
      fileName: 'Chloe_Mitchell_Resume.pdf',
      url: '/resumes/Chloe_Mitchell_Resume.pdf',
      mimeType: 'application/pdf',
    },
    summary: 'Executive product leader with over a decade of experience scaling enterprise SaaS product portfolios from early traction to $50M+ ARR. Recognized for data-driven roadmapping and organizational leadership.',
    aiVerdict: 'Strong executive alignment (92%). Demonstrated ability to scale product organizations and drive enterprise GTM.',
    skills: ['Roadmapping', 'GTM Strategy', 'Analytics', 'Agile', 'Enterprise SaaS', 'Team Leadership'],
    projects: [
      {
        title: 'Enterprise B2B CRM Expansion Initiative',
        description: 'Drove 145% YoY expansion revenue growth through targeted enterprise feature packaging across CRM and streaming analytics.',
      },
    ],
    otherRequirements: 'Executive leadership overseeing 6 product directors and 45 engineers across B2B SaaS product lines.',
    education: [
      {
        degree: 'M.B.A.',
        institution: 'Stanford Graduate School of Business',
        location: 'Stanford, CA',
        year: '2015',
        honors: 'Arjay Miller Scholar',
      },
    ],
    experienceHistory: [
      {
        company: 'OmniStream Media',
        designation: 'VP of Product Management',
        duration: '4.0 yrs',
        period: 'Oct 2022 - Present',
        location: 'San Francisco, CA',
        responsibilities: [
          'Oversee 6 product directors and 45 engineers across core B2B CRM and streaming analytics platforms.',
          'Drove expansion revenue growth of 145% YoY through targeted enterprise feature packaging.',
        ],
      },
    ],
    aiEvaluation: {
      overallScore: 92,
      classification: 'Top Pick',
      requiredExperienceYears: 10.0,
      criteriaScores: {
        skills: 94,
        experience: 94,
        projects: 90,
        qualification: 92,
        otherRequirements: 82,
      },
      matchedSkills: ['Roadmapping', 'GTM Strategy', 'Analytics', 'Agile', 'Enterprise SaaS'],
      missingSkills: ['Technical API documentation writing'],
      matchReasons: [
        '11.0 years scaling product management organizations from $5M to $40M ARR.',
        'MBA from Stanford Graduate School of Business.',
      ],
      evidence: [
        {
          source: 'Skills',
          detail: 'High proficiency in enterprise product strategy, executive roadmapping, and B2B pricing models.',
        },
        {
          source: 'Work History',
          detail: 'VP of Product at OmniStream Media driving 145% YoY expansion revenue.',
        },
        {
          source: 'Education',
          detail: 'Stanford GSB MBA with Arjay Miller Scholar distinction.',
        },
      ],
      strengths: [
        'Executive presence, strong data storytelling, and proven commercial acumen.',
      ],
      improvementAreas: [
        'Could delegate operational product backlog grooming to focus purely on high-level strategy.',
      ],
    },
    timeline: [
      {
        id: 'EVT-801',
        type: 'STATUS_UPDATE',
        title: 'Status Updated to Shortlisted',
        date: 'Nov 18, 2026',
        time: '04:30 PM',
        author: 'CEO & Executive Board',
        description: 'Candidate approved by CEO following second-round strategy session.',
        badgeVariant: 'success',
        icon: 'bi-check2-circle',
      },
    ],
  },
  {
    id: 'CAND-009',
    name: 'Karan Patel',
    email: 'karan.patel@shieldops.io',
    phone: '+1 (555) 012-3489',
    location: 'Dallas, TX',
    appliedPosition: 'Cybersecurity Lead',
    currentCompany: 'DefendShield Corp',
    experience: '6.2 yrs',
    experienceYears: 6.2,
    aiScore: 87,
    status: 'Shortlisted',
    appliedDate: '2026-11-22',
    resume: {
      fileName: 'Karan_Patel_Resume.pdf',
      url: '/resumes/Karan_Patel_Resume.pdf',
      mimeType: 'application/pdf',
    },
    summary: 'Security architect certified in CISSP and AWS Security Specialty. Specialized in zero-trust architectures, automated penetration testing, and achieving SOC 2 Type II compliance.',
    aiVerdict: 'Qualified security candidate (87%). Solid enterprise compliance credentials; active in review.',
    skills: ['Zero Trust', 'SOC 2', 'Penetration Testing', 'AWS IAM', 'SIEM', 'Threat Modeling'],
    projects: [
      {
        title: 'SOC 2 Type II & ISO 27001 Readiness Program',
        description: 'Led audit preparations securing SOC 2 Type II and ISO 27001 certifications with zero non-conformities.',
      },
    ],
    otherRequirements: 'Certified in CISSP and AWS Security Specialty.',
    education: [
      {
        degree: 'B.S. in Cybersecurity Engineering',
        institution: 'University of Texas at Dallas',
        location: 'Dallas, TX',
        year: '2020',
        honors: '',
      },
    ],
    experienceHistory: [
      {
        company: 'DefendShield Corp',
        designation: 'Cybersecurity Architect',
        duration: '3.2 yrs',
        period: 'Aug 2023 - Present',
        location: 'Dallas, TX',
        responsibilities: [
          'Led audit preparations securing SOC 2 Type II and ISO 27001 certifications with zero non-conformities.',
        ],
      },
    ],
    aiEvaluation: {
      overallScore: 87,
      classification: 'Qualified',
      requiredExperienceYears: 6.0,
      criteriaScores: {
        skills: 88,
        experience: 86,
        projects: 86,
        qualification: 88,
        otherRequirements: 86,
      },
      matchedSkills: ['Zero Trust', 'SOC 2', 'Penetration Testing', 'AWS IAM', 'SIEM'],
      missingSkills: ['GCP Security Command Center'],
      matchReasons: [
        'CISSP certified with 6+ years in zero-trust architecture and automated threat modeling.',
        'Led SOC 2 Type II compliance audit within 6 months.',
      ],
      evidence: [
        {
          source: 'Skills',
          detail: 'Demonstrated security posture automation and automated IAM permission boundary enforcement.',
        },
        {
          source: 'Work History',
          detail: 'Cybersecurity Architect at DefendShield Corp leading audits with zero non-conformities.',
        },
        {
          source: 'Education',
          detail: 'B.S. in Cybersecurity Engineering from UT Dallas.',
        },
      ],
      strengths: [
        'Deep compliance and regulatory knowledge paired with hands-on pen-testing skills.',
      ],
      improvementAreas: [
        'Could broaden multi-cloud coverage to include Google Cloud security posture.',
      ],
    },
    timeline: [
      {
        id: 'EVT-901',
        type: 'STATUS_UPDATE',
        title: 'Candidate Under Review',
        date: 'Nov 23, 2026',
        time: '11:00 AM',
        author: 'Chief Information Security Officer',
        description: 'Reviewing candidate pen-testing samples and compliance portfolio.',
        badgeVariant: 'primary',
        icon: 'bi-clock-history',
      },
    ],
  },
  {
    id: 'CAND-010',
    name: 'Amara Okafor',
    email: 'amara.okafor@dataquant.org',
    phone: '+1 (555) 123-4590',
    location: 'Atlanta, GA',
    appliedPosition: 'Data Analytics Manager',
    currentCompany: 'DataQuant Inc',
    experience: '4.5 yrs',
    experienceYears: 4.5,
    aiScore: 84,
    status: 'Shortlisted',
    appliedDate: '2026-11-20',
    resume: {
      fileName: 'Amara_Okafor_Resume.pdf',
      url: '/resumes/Amara_Okafor_Resume.pdf',
      mimeType: 'application/pdf',
    },
    summary: 'Data engineer and analytics leader bridging data engineering teams with executive decision makers. Experienced in dbt, BigQuery, and enterprise PowerBI / Tableau governance.',
    aiVerdict: 'Qualified fit (84%). Strong track record translating complex business KPIs into actionable automated dashboards.',
    skills: ['Python', 'Pandas', 'PostgreSQL', 'Tableau', 'Airflow', 'dbt', 'BigQuery'],
    projects: [
      {
        title: 'Centralized BigQuery Financial Data Marts',
        description: 'Engineered centralized data marts in BigQuery powering financial reporting for 12 corporate entities.',
      },
    ],
    education: [
      {
        degree: 'B.S. in Applied Statistics',
        institution: 'Georgia Institute of Technology',
        location: 'Atlanta, GA',
        year: '2022',
        honors: 'Dean’s List',
      },
    ],
    experienceHistory: [
      {
        company: 'DataQuant Inc',
        designation: 'Senior Analytics Engineer',
        duration: '2.5 yrs',
        period: 'Jul 2024 - Present',
        location: 'Atlanta, GA',
        responsibilities: [
          'Engineered centralized data marts in BigQuery powering financial reporting for 12 corporate entities.',
        ],
      },
    ],
    aiEvaluation: {
      overallScore: 84,
      classification: 'Qualified',
      requiredExperienceYears: 5.0,
      criteriaScores: {
        skills: 86,
        experience: 82,
        projects: 84,
        qualification: 85,
        otherRequirements: 80,
      },
      matchedSkills: ['Python', 'Pandas', 'PostgreSQL', 'Tableau', 'BigQuery', 'dbt'],
      missingSkills: ['Snowflake Snowpark', 'Kafka streaming'],
      matchReasons: [
        'Demonstrated analytics modeling experience in dbt and BigQuery for financial datasets.',
        'B.S. in Applied Statistics from Georgia Tech.',
      ],
      evidence: [
        {
          source: 'Skills',
          detail: 'Data modeling, automated Airflow DAG orchestration, and executive KPI dashboards.',
        },
        {
          source: 'Work History',
          detail: 'Built BigQuery centralized data marts for 12 corporate entities.',
        },
        {
          source: 'Education',
          detail: 'B.S. in Applied Statistics from Georgia Tech with Dean’s List honors.',
        },
      ],
      strengths: [
        'Translates technical metric definitions into executive visual dashboards.',
      ],
      improvementAreas: [
        'Real-time streaming analytics pipelines (Flink/Kafka).',
      ],
    },
    timeline: [
      {
        id: 'EVT-1001',
        type: 'STATUS_UPDATE',
        title: 'Technical Review In Progress',
        date: 'Nov 22, 2026',
        time: '03:15 PM',
        author: 'Head of Data Engineering',
        description: 'Analyzing take-home SQL and data modeling case study.',
        badgeVariant: 'primary',
        icon: 'bi-clock-history',
      },
    ],
  },
  {
    id: 'CAND-011',
    name: 'Jason Vance',
    email: 'jason.vance@solaris-labs.com',
    phone: '+1 (555) 234-5601',
    location: 'Miami, FL',
    appliedPosition: 'Cloud DevOps Architect',
    currentCompany: 'Solaris Systems',
    experience: '4.0 yrs',
    experienceYears: 4.0,
    aiScore: 38,
    status: 'Not Qualified',
    appliedDate: '2026-11-24',
    resume: null,
    summary: 'PHP and web developer maintaining legacy LAMP stacks and MySQL databases.',
    aiVerdict: 'Not qualified for Cloud DevOps Architect (38%). Missing Terraform, Kubernetes, and cloud networking skills.',
    skills: ['PHP', 'Laravel', 'MySQL', 'jQuery', 'Apache'],
    education: [
      {
        degree: 'A.S. in Computer Programming',
        institution: 'Miami Dade College',
        location: 'Miami, FL',
        year: '2022',
        honors: '',
      },
    ],
    experienceHistory: [
      {
        company: 'Solaris Systems',
        designation: 'Web Developer',
        duration: '4.0 yrs',
        period: 'Jan 2022 - Present',
        location: 'Miami, FL',
        responsibilities: [
          'Maintained internal CRM and ticketing web portal.',
        ],
      },
    ],
    aiEvaluation: {
      overallScore: 38,
      classification: 'Low Match',
      requiredExperienceYears: 6.0,
      criteriaScores: {
        skills: 32,
        experience: 44,
        projects: 32,
        qualification: 54,
        otherRequirements: 40,
      },
      matchedSkills: ['Apache', 'MySQL'],
      missingSkills: ['Kubernetes', 'Terraform', 'GCP', 'AWS', 'Docker', 'Prometheus', 'CI/CD'],
      matchReasons: [
        'Candidate experience is limited to PHP/MySQL web development without cloud infrastructure exposure.',
        'Missing mandatory Kubernetes and Infrastructure-as-Code competencies.',
      ],
      evidence: [
        {
          source: 'Skills',
          detail: 'Web developer maintaining legacy LAMP web servers; lacks modern cloud native stack.',
        },
        {
          source: 'Work History',
          detail: 'Web developer at Solaris Systems maintaining internal ticketing.',
        },
        {
          source: 'Education',
          detail: 'A.S. degree in Computer Programming.',
        },
      ],
      strengths: [
        'Relational database querying and web server configuration.',
      ],
      improvementAreas: [
        'Needs fundamental retraining in cloud platforms, Kubernetes, and container orchestration.',
      ],
    },
    timeline: [
      {
        id: 'EVT-1101',
        type: 'STATUS_UPDATE',
        title: 'Status Updated to Not Qualified',
        date: 'Nov 25, 2026',
        time: '09:30 AM',
        author: 'ATS Auto-Rule',
        description: 'Candidate disqualified due to missing mandatory Kubernetes and IaC requirements.',
        badgeVariant: 'danger',
        icon: 'bi-x-circle',
      },
    ],
  },
  {
    id: 'CAND-012',
    name: 'Hannah Abbott',
    email: 'hannah.abbott@talentai.io',
    phone: '+1 (555) 345-6710',
    location: 'Raleigh, NC',
    appliedPosition: 'Senior Full Stack Engineer',
    currentCompany: 'CloudSphere Solutions',
    experience: '5.8 yrs',
    experienceYears: 5.8,
    aiScore: 91,
    status: 'Shortlisted',
    appliedDate: '2026-11-16',
    resume: {
      fileName: 'Hannah_Abbott_Resume.pdf',
      url: '/resumes/Hannah_Abbott_Resume.pdf',
      mimeType: 'application/pdf',
    },
    summary: 'Full-stack software engineer with deep expertise in React, TypeScript, GraphQL Federation, and end-to-end test automation with Cypress. Strong advocate for accessible design and developer ergonomics.',
    aiVerdict: 'Top candidate (91%). Demonstrated high quality code during take-home assessment and solid full-stack grasp.',
    skills: ['React', 'TypeScript', 'GraphQL', 'Tailwind CSS', 'Cypress', 'Node.js', 'Next.js'],
    projects: [
      {
        title: 'Optimistic GraphQL Candidate Tracking Board',
        description: 'Engineered resilient GraphQL mutations with optimistic UI updates, offline cache persistence, and Cypress E2E coverage.',
      },
    ],
    otherRequirements: 'Strong advocate for accessible WCAG UI design and developer ergonomics.',
    education: [
      {
        degree: 'B.S. in Software Development',
        institution: 'North Carolina State University',
        location: 'Raleigh, NC',
        year: '2021',
        honors: 'Cum Laude',
      },
    ],
    experienceHistory: [
      {
        company: 'CloudSphere Solutions',
        designation: 'Full Stack Engineer',
        duration: '3.8 yrs',
        period: 'Mar 2023 - Present',
        location: 'Raleigh, NC',
        responsibilities: [
          'Developed interactive candidate tracking boards using React and Tailwind CSS.',
          'Engineered resilient GraphQL mutations with optimistic UI updates and offline cache persistence.',
        ],
      },
    ],
    aiEvaluation: {
      overallScore: 91,
      classification: 'Top Pick',
      requiredExperienceYears: 5.0,
      criteriaScores: {
        skills: 93,
        experience: 90,
        projects: 90,
        qualification: 91,
        otherRequirements: 87,
      },
      matchedSkills: ['React', 'TypeScript', 'GraphQL', 'Tailwind CSS', 'Cypress', 'Node.js'],
      missingSkills: ['Kubernetes cluster management'],
      matchReasons: [
        '5.8 years of production full-stack engineering with modern React and TypeScript.',
        'High test automation acumen demonstrated through Cypress and Vitest suites.',
      ],
      evidence: [
        {
          source: 'Skills',
          detail: 'React, TypeScript, GraphQL Federation, and responsive Tailwind styling.',
        },
        {
          source: 'Work History',
          detail: 'Full Stack Engineer at CloudSphere Solutions engineering GraphQL mutations.',
        },
        {
          source: 'Education',
          detail: 'B.S. in Software Development from NC State University with Cum Laude honors.',
        },
      ],
      strengths: [
        'Excellent testing mindset and clean code architecture.',
      ],
      improvementAreas: [
        'Cloud infrastructure and container orchestrations.',
      ],
    },
    timeline: [
      {
        id: 'EVT-1201',
        type: 'STATUS_UPDATE',
        title: 'Status Updated to Shortlisted',
        date: 'Nov 22, 2026',
        time: '05:00 PM',
        author: 'Sarah Jenkins (Recruiting Lead)',
        description: 'Candidate passed final technical panel. Advancing to offer stage.',
        badgeVariant: 'success',
        icon: 'bi-check2-circle',
      },
    ],
  },
];

const INITIAL_MOCK_SNAPSHOT = mockCandidates.map((c) => ({
  ...c,
  timeline: c.timeline ? [...c.timeline] : [],
}));

/**
 * Dynamic candidate registry for newly created candidates during runtime sessions.
 */
const dynamicCandidateRegistry = new Map();

/**
 * Resets mockCandidates and runtime registry to baseline state (for test isolation).
 */
export function resetMockCandidatesState() {
  dynamicCandidateRegistry.clear();
  mockCandidates.forEach((cand, idx) => {
    const snap = INITIAL_MOCK_SNAPSHOT[idx];
    if (snap) {
      cand.status = snap.status;
      cand.timeline = snap.timeline ? [...snap.timeline] : [];
    }
  });
}

/**
 * Registers a newly created candidate in the runtime registry and returns the enriched profile.
 */
export function registerCandidate(candidate) {
  if (!candidate || !candidate.id) return candidate;
  const enriched = enrichCandidateProfile(candidate);
  dynamicCandidateRegistry.set(candidate.id, enriched);
  return enriched;
}

/**
 * Enriches any candidate profile with guaranteed default structures for:
 * - Personal Information & Summary
 * - Technical Skills
 * - Work Experience History
 * - Academic Education Details
 * - Candidate Activity Timeline
 * - Complete AI Screening Evaluation (Score, Sub-metrics, Reasons, Evidence)
 */
export function enrichCandidateProfile(candidate) {
  if (!candidate) return null;

  // Record which resume/profile sections are genuinely populated before applying display defaults
  const sourcePresence = candidate._sourcePresence || {
    skills: Array.isArray(candidate.skills) && candidate.skills.length > 0,
    experience:
      Array.isArray(candidate.experienceHistory) &&
      candidate.experienceHistory.length > 0,
    projects:
      Array.isArray(candidate.projects) && candidate.projects.length > 0,
    qualification:
      Array.isArray(candidate.education) && candidate.education.length > 0,
    otherRequirements:
      (Array.isArray(candidate.otherRequirements) &&
        candidate.otherRequirements.length > 0) ||
      Boolean(
        typeof candidate.otherRequirements === 'string' &&
          candidate.otherRequirements.trim()
      ),
  };

  const score =
    candidate.aiScore !== undefined && candidate.aiScore !== null
      ? Number(candidate.aiScore)
      : 85;

  const classification =
    candidate.aiEvaluation?.classification ||
    (score >= 90 ? 'Top Pick' : score >= 75 ? 'Qualified' : 'Low Match');

  const defaultEducation = [
    {
      degree: 'B.S. in Computer Science & Engineering',
      institution: 'Technical University',
      location: candidate.location || 'United States',
      year: '2021',
      honors: 'Academic Honors (GPA 3.8/4.0)',
    },
  ];

  const defaultExperience = [
    {
      company: candidate.currentCompany || 'Apex Systems & Solutions',
      designation: candidate.appliedPosition || 'Software Engineer',
      duration: candidate.experience || '3.5 yrs',
      period: '2023 - Present',
      location: candidate.location || 'Remote',
      responsibilities: [
        `Engineered core business features using ${(candidate.skills && candidate.skills.length > 0 ? candidate.skills.slice(0, 3) : ['modern full-stack technologies']).join(', ')}.`,
        'Collaborated with cross-functional product, design, and engineering teams to ensure on-time release milestones.',
        'Actively participated in code reviews, technical architecture sessions, and automated unit test authoring.',
      ],
    },
  ];

  const defaultTimeline = [
    {
      id: `EVT-${candidate.id || 'NEW'}-1`,
      type: 'STATUS_UPDATE',
      title: `Status Updated to ${candidate.status || 'Under Review'}`,
      date: 'Recent',
      time: '10:00 AM',
      author: 'Recruiting Operations Lead',
      description: `Candidate profile initialized in CRM system with status "${candidate.status || 'Under Review'}".`,
      badgeVariant:
        candidate.status === 'Shortlisted'
          ? 'success'
          : candidate.status === 'Not Qualified'
          ? 'danger'
          : 'info',
      icon: 'bi-check2-circle',
    },
    {
      id: `EVT-${candidate.id || 'NEW'}-2`,
      type: 'AI_EVALUATION',
      title: 'AI Screening Evaluation',
      date: 'Recent',
      time: '11:15 AM',
      author: 'StaffAI Automated Screening Engine',
      description: `Assigned ${score}% Match Score based on evaluation against ${candidate.appliedPosition || 'the role'}.`,
      badgeVariant: 'primary',
      icon: 'bi-cpu',
    },
    {
      id: `EVT-${candidate.id || 'NEW'}-3`,
      type: 'RESUME_SCREENING',
      title: 'Resume Screening Passed',
      date: 'Recent',
      time: '02:30 PM',
      author: 'ATS Auto-Filter',
      description: `Profile verified for ${candidate.experience || 'experience requirements'} and work authorization.`,
      badgeVariant: 'neutral',
      icon: 'bi-file-earmark-check',
    },
    {
      id: `EVT-${candidate.id || 'NEW'}-4`,
      type: 'APPLICATION_SUBMITTED',
      title: 'Application Submitted',
      date: candidate.appliedDate || 'Recent',
      time: '09:00 AM',
      author: candidate.name || 'Candidate',
      description: `Submitted application for ${candidate.appliedPosition || 'Position'}.`,
      badgeVariant: 'neutral',
      icon: 'bi-send',
    },
  ];

  const defaultCriteriaScores = deriveCriteriaScoresForTarget(score);
  const requiredExperienceYears = getJobRequiredExperience(candidate.appliedPosition);

  const defaultAiEvaluation = {
    overallScore: score,
    classification,
    requiredExperienceYears,
    criteriaScores: defaultCriteriaScores,
    matchedSkills:
      candidate.skills && candidate.skills.length > 0
        ? candidate.skills.slice(0, 4)
        : ['Technical Domain Foundations'],
    missingSkills: ['Kubernetes Helm', 'Advanced Cloud Architecture'],
    matchReasons: [
      `Candidate demonstrates ${candidate.experience || '3+ years'} of relevant industry experience in target domain.`,
      `Core competencies in ${(candidate.skills && candidate.skills.length > 0 ? candidate.skills.slice(0, 3) : ['technical stack']).join(', ')} directly verify technical suitability.`,
      `Formal academic qualifications satisfy baseline criteria for ${candidate.appliedPosition || 'applied role'}.`,
    ],
    evidence: [
      {
        source: 'Skills',
        detail: `Proficiency confirmed in ${(candidate.skills && candidate.skills.length > 0 ? candidate.skills.slice(0, 4) : ['technical stack']).join(', ')}.`,
      },
      {
        source: 'Work History',
        detail: `${candidate.appliedPosition || 'Engineer'} with verified ${candidate.experience || 'industry experience'}.`,
      },
      {
        source: 'Education',
        detail: 'Academic credentials aligned with technical requisition standards.',
      },
    ],
    strengths: [
      'Strong foundational competencies in target technologies.',
      'Demonstrated professional experience matching core responsibilities.',
      'Solid collaboration and fast onboarding trajectory.',
    ],
    improvementAreas: [
      'Expand knowledge of enterprise-scale distributed system architectures.',
      'Recommended deep dive on advanced cloud orchestration patterns.',
    ],
  };

  const baseAiEval = candidate.aiEvaluation
    ? {
        ...candidate.aiEvaluation,
        requiredExperienceYears:
          candidate.aiEvaluation.requiredExperienceYears ?? requiredExperienceYears,
        criteriaScores:
          candidate.aiEvaluation.criteriaScores || defaultCriteriaScores,
      }
    : defaultAiEvaluation;

  const jobWeights = getJobScoringWeights(candidate.appliedPosition);
  const weightedResult = calculateWeightedAIScore(baseAiEval.criteriaScores, jobWeights);

  const resolvedAiEvaluation = {
    ...baseAiEval,
    overallScore: weightedResult.overallScore,
    classification: weightedResult.classification,
  };

  return {
    ...candidate,
    _sourcePresence: sourcePresence,
    status: candidate.status || getAutoScreeningStatus(weightedResult.overallScore),
    location: candidate.location || 'Remote',
    experience: candidate.experience || '3.0 yrs',
    experienceYears:
      candidate.experienceYears !== undefined
        ? candidate.experienceYears
        : parseExperienceYears(candidate.experience || '3.0 yrs'),
    skills: candidate.skills || [],
    resume: candidate.resume ?? null,
    appliedDate: candidate.appliedDate || new Date().toISOString().split('T')[0],
    summary:
      candidate.summary ||
      `Experienced professional in ${candidate.appliedPosition || 'software engineering'}. Proven background in technical execution, architecture, and team collaboration.`,
    aiVerdict:
      candidate.aiVerdict ||
      `${weightedResult.overallScore >= 90 ? 'Top tier match' : weightedResult.overallScore >= 75 ? 'Qualified match' : 'Moderate match'} (${weightedResult.overallScore}%). Automated initial screening completed. Ready for technical review.`,
    education:
      candidate.education && candidate.education.length > 0
        ? candidate.education
        : defaultEducation,
    experienceHistory:
      candidate.experienceHistory && candidate.experienceHistory.length > 0
        ? candidate.experienceHistory
        : defaultExperience,
    timeline:
      candidate.timeline && candidate.timeline.length > 0
        ? candidate.timeline
        : defaultTimeline,
    aiEvaluation: resolvedAiEvaluation,
  };
}

/**
 * Returns candidate by ID.
 * Dynamically searches:
 * 1. Provided candidate list (if available)
 * 2. Runtime dynamic candidate registry (for newly created candidates)
 * 3. Static mockCandidates baseline
 * Automatically enriches any candidate missing optional sub-properties.
 */
export function getCandidateById(id, candidateList) {
  if (!id) return null;

  // 1. Check custom candidate list if provided
  if (candidateList && Array.isArray(candidateList)) {
    const found = candidateList.find((c) => c.id === id);
    if (found) return enrichCandidateProfile(found);
  }

  // 2. Check dynamic runtime registry
  if (dynamicCandidateRegistry.has(id)) {
    return dynamicCandidateRegistry.get(id);
  }

  // 3. Check mockCandidates
  const candidate = mockCandidates.find((c) => c.id === id);
  if (candidate) {
    return enrichCandidateProfile(candidate);
  }

  return null;
}

/**
 * Derives the application source strictly from existing candidate data
 * (explicit source field or APPLICATION_SUBMITTED timeline event).
 */
export function getCandidateSource(candidate) {
  if (!candidate) return null;
  if (candidate.source && String(candidate.source).trim()) {
    return String(candidate.source).trim();
  }

  const appEvent = Array.isArray(candidate.timeline)
    ? candidate.timeline.find((e) => e.type === 'APPLICATION_SUBMITTED')
    : null;

  if (appEvent) {
    const author = String(appEvent.author || '').trim();
    const title = String(appEvent.title || '').trim();
    if (/linkedin/i.test(author) || /linkedin/i.test(title)) return 'LinkedIn Easy Apply';
    if (/refer/i.test(author) || /refer/i.test(title)) return 'Referral';
    if (/careers/i.test(author) || /careers/i.test(title)) return 'Careers Portal';
    if (author && author !== candidate.name) return author;
  }

  const isMock = /^CAND-0(0[1-9]|1[0-2])$/.test(String(candidate.id || ''));
  return isMock ? 'Demo Application' : 'Manual Entry';
}

/**
 * Extracts latest job / current company strictly from existing candidate data.
 */
export function getCandidateLatestJob(candidate) {
  if (!candidate) return null;
  const latestExp =
    Array.isArray(candidate.experienceHistory) && candidate.experienceHistory.length > 0
      ? candidate.experienceHistory[0]
      : null;

  const title = latestExp?.designation || null;
  const company = latestExp?.company || candidate.currentCompany || null;
  if (!title && !company) return null;

  return {
    title,
    company,
    label: title && company ? `${title} at ${company}` : title || company,
  };
}
