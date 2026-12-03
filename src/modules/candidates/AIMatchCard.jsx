import React, { useState, useEffect, useMemo } from 'react';
import { StatusBadge } from '../../components/shared/DataTable';
import {
  DEFAULT_SCORING_WEIGHTS,
  SCORING_CRITERIA_CONFIG,
  buildCriteriaSupportingEvidence,
  calculateWeightedAIScore,
  calculateExperienceGap,
  deriveCriteriaScoresForTarget,
  getJobRequiredExperience,
  getJobScoringWeights,
  parseExperienceYears,
  resetJobScoringWeights,
  setJobScoringWeights,
  validateScoringWeights,
} from './candidateData';

/**
 * AIMatchCard
 * Right-column AI Match scorecard modeled after the M3 Candidate Profile layout:
 * - Circular SVG progress ring + overall score & classification
 * - Matched & Missing skills pills
 * - Supporting evidence citations (mock/manual profile excerpts, never fabricated PDF extraction)
 * - Key match reasons
 * - 5-criteria weighted score breakdown with horizontal bars & editable per-job weights
 * - Experience gap analysis, strengths/focus areas, and demo disclaimer
 */
export default function AIMatchCard({
  candidate,
  canEditWeights = true,
  onScoreChange,
}) {
  const [isExpanded, setIsExpanded] = useState(true);
  const [isEditingWeights, setIsEditingWeights] = useState(false);

  const jobTitle = candidate?.appliedPosition || 'Default Role';

  const [activeWeights, setActiveWeights] = useState(() =>
    getJobScoringWeights(jobTitle)
  );
  const [draftWeights, setDraftWeights] = useState(() =>
    getJobScoringWeights(jobTitle)
  );
  const [weightFeedback, setWeightFeedback] = useState(null);

  useEffect(() => {
    const currentJobWeights = getJobScoringWeights(jobTitle);
    setActiveWeights(currentJobWeights);
    setDraftWeights(currentJobWeights);
    setIsEditingWeights(false);
    setWeightFeedback(null);
  }, [candidate?.id, jobTitle]);

  const criteriaScores = useMemo(() => {
    if (!candidate?.aiEvaluation) return null;
    if (candidate.aiEvaluation.criteriaScores) {
      return candidate.aiEvaluation.criteriaScores;
    }
    const fallbackTarget =
      candidate.aiEvaluation.overallScore ?? candidate.aiScore ?? 85;
    return deriveCriteriaScoresForTarget(fallbackTarget);
  }, [candidate]);

  const weightedEvaluation = useMemo(() => {
    if (!criteriaScores) return null;
    return calculateWeightedAIScore(criteriaScores, activeWeights);
  }, [criteriaScores, activeWeights]);

  useEffect(() => {
    if (weightedEvaluation && onScoreChange) {
      onScoreChange(
        weightedEvaluation.overallScore,
        weightedEvaluation.classification
      );
    }
  }, [weightedEvaluation, onScoreChange]);

  if (!candidate || !candidate.aiEvaluation || !weightedEvaluation) return null;

  const {
    matchedSkills = [],
    missingSkills = [],
    matchReasons = [],
    strengths = [],
    improvementAreas = [],
    requiredExperienceYears,
  } = candidate.aiEvaluation;

  const { overallScore, exactScore, classification, breakdown } =
    weightedEvaluation;

  const criteriaEvidence = buildCriteriaSupportingEvidence(candidate, breakdown);
  const availableEvidenceCount = criteriaEvidence.filter((e) => e.available).length;

  const candidateYears =
    candidate.experienceYears !== undefined
      ? candidate.experienceYears
      : parseExperienceYears(candidate.experience);
  const requiredYears =
    requiredExperienceYears !== undefined
      ? requiredExperienceYears
      : getJobRequiredExperience(jobTitle);

  const experienceGap = calculateExperienceGap(candidateYears, requiredYears);

  const draftValidation = validateScoringWeights(draftWeights);
  const isCustomWeights = SCORING_CRITERIA_CONFIG.some(
    ({ key }) => Number(activeWeights[key]) !== DEFAULT_SCORING_WEIGHTS[key]
  );

  const isTopPick = classification === 'Top Pick' || overallScore >= 90;
  const isQualified =
    classification === 'Qualified' || (overallScore >= 75 && overallScore < 90);

  const themeConfig = isTopPick
    ? {
        badgeVariant: 'success',
        barColor: 'bg-emerald-500',
        ringStroke: '#2563EB',
        icon: 'bi-stars',
      }
    : isQualified
    ? {
        badgeVariant: 'primary',
        barColor: 'bg-[#2563EB]',
        ringStroke: '#2563EB',
        icon: 'bi-check2-circle',
      }
    : {
        badgeVariant: 'danger',
        barColor: 'bg-rose-500',
        ringStroke: '#F59E0B',
        icon: 'bi-exclamation-triangle',
      };

  // SVG Donut Ring geometry
  const radius = 32;
  const circumference = 2 * Math.PI * radius;
  const dashOffset =
    circumference - (Math.min(100, Math.max(0, overallScore)) / 100) * circumference;

  const handleOpenWeightEditor = () => {
    if (!canEditWeights) return;
    setDraftWeights({ ...activeWeights });
    setWeightFeedback(null);
    setIsEditingWeights((prev) => !prev);
  };

  const handleWeightInputChange = (key, rawValue) => {
    setDraftWeights((prev) => ({
      ...prev,
      [key]: rawValue === '' ? '' : Number(rawValue),
    }));
    setWeightFeedback(null);
  };

  const handleSaveWeights = (e) => {
    e.preventDefault();
    if (!canEditWeights) return;

    const result = setJobScoringWeights(jobTitle, draftWeights);
    if (!result.valid) {
      setWeightFeedback({ type: 'error', message: result.error });
      return;
    }

    setActiveWeights(result.weights);
    setDraftWeights(result.weights);
    setIsEditingWeights(false);
    setWeightFeedback({
      type: 'success',
      message: `Updated scoring weights for ${jobTitle}.`,
    });
  };

  const handleResetDefaultWeights = () => {
    if (!canEditWeights) return;
    const defaults = resetJobScoringWeights(jobTitle);
    setActiveWeights(defaults);
    setDraftWeights(defaults);
    setWeightFeedback({
      type: 'success',
      message: `Reset weights for ${jobTitle} to defaults (40/25/15/10/10).`,
    });
  };

  return (
    <div
      id="ai-screening-match-card"
      className="bg-white rounded-2xl border border-[#E2E8F0] shadow-crm-sm overflow-hidden font-sans"
    >
      {/* Top Ring & Summary Header */}
      <div className="p-5 sm:p-6 border-b border-[#F1F5F9] flex items-start justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          {/* Circular Score Ring */}
          <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
            <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80" aria-hidden="true">
              <circle
                cx="40"
                cy="40"
                r={radius}
                fill="none"
                stroke="#E2E8F0"
                strokeWidth="7"
              />
              <circle
                cx="40"
                cy="40"
                r={radius}
                fill="none"
                stroke={themeConfig.ringStroke}
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-all duration-500"
              />
            </svg>
            <span
              className="absolute text-lg font-extrabold text-[#1E293B]"
              data-testid="ai-overall-score"
            >
              {overallScore}%
            </span>
          </div>

          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-bold text-[#1E293B]">
                AI Screening Match Card
              </h3>
              <StatusBadge
                status={classification}
                variant={themeConfig.badgeVariant}
                icon={themeConfig.icon}
                size="sm"
              />
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#64748B] leading-relaxed">
              <span className="font-medium text-[#1E293B]">
                {isTopPick
                  ? 'Top Tier Candidate'
                  : isQualified
                  ? 'Strong Competency'
                  : 'Action Required'}
              </span>
              <span>&bull;</span>
              <span>Cutoff 60%</span>
              <span>&bull;</span>
              <span className="font-medium text-[#475569]">
                Mock / manual demo score
              </span>
            </div>
            <p className="text-[11px] text-[#64748B] truncate">
              Role: <span className="font-semibold text-[#1E293B]">{candidate.appliedPosition}</span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsExpanded((prev) => !prev)}
          className="p-2 rounded-lg text-[#64748B] hover:text-[#1E293B] hover:bg-[#F8FAFC] border border-[#E2E8F0] transition-colors shrink-0"
          title={isExpanded ? 'Collapse Analysis' : 'Expand Analysis'}
          aria-expanded={isExpanded}
        >
          <i
            className={`bi ${
              isExpanded ? 'bi-chevron-up' : 'bi-chevron-down'
            } text-sm`}
          ></i>
        </button>
      </div>

      {isExpanded && (
        <div className="p-5 sm:p-6 space-y-5">
          {/* Matched Skills */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                Matched Target Skills ({matchedSkills.length})
              </span>
              <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                Verified
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {matchedSkills.map((skill) => (
                <span
                  key={skill}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200"
                >
                  <i className="bi bi-check2 text-xs text-emerald-600"></i>
                  {skill}
                </span>
              ))}
            </div>
          </div>

          {/* Missing Skills */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                Missing / Recommended Skills ({missingSkills.length})
              </span>
              <span className="text-[10px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                Gaps
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {missingSkills.map((skill) => (
                <span
                  key={skill}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg bg-amber-50 text-amber-800 border border-amber-200"
                >
                  <i className="bi bi-dash text-xs text-amber-600"></i>
                  {skill}
                </span>
              ))}
            </div>
          </div>

          {/* Key Match Reasons */}
          <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-2">
            <h4 className="text-[11px] font-bold text-[#1E293B] uppercase tracking-wider flex items-center gap-1.5">
              <i className="bi bi-lightbulb text-[#2563EB]"></i>
              Key Match Reasons (Why this candidate is suitable)
            </h4>
            <ul className="space-y-1.5 text-xs text-[#1E293B]">
              {matchReasons.map((reason, idx) => (
                <li key={idx} className="flex items-start gap-2 leading-relaxed">
                  <span className="w-4 h-4 rounded-full bg-[#2563EB]/10 text-[#2563EB] font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <span>{reason}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Weighted 5-Criteria Score Breakdown (Horizontal Progress Bars) */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <h4 className="text-[11px] font-bold text-[#1E293B] uppercase tracking-wider flex items-center gap-1.5">
                  <i className="bi bi-bar-chart-steps text-[#2563EB]"></i>
                  AI Scoring Breakdown
                </h4>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#EFF6FF] text-[#2563EB] border border-blue-200">
                  {isCustomWeights ? 'Custom Job Weights' : 'Standard Weights (100%)'}
                </span>
              </div>

              {canEditWeights ? (
                <button
                  type="button"
                  onClick={handleOpenWeightEditor}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-[#1E293B] hover:border-[#2563EB] hover:text-[#2563EB] transition-colors"
                >
                  <i className="bi bi-sliders text-[#2563EB]"></i>
                  {isEditingWeights ? 'Close Weight Config' : 'Configure Job Weights'}
                </button>
              ) : (
                <span
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-medium rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]"
                  title="Only authorized Recruiting Leads or Hiring Managers can edit job scoring weights"
                >
                  <i className="bi bi-lock"></i>
                  Read-Only Weights (Auth Required)
                </span>
              )}
            </div>

            {/* Weight Feedback Banner */}
            {weightFeedback && (
              <div
                role="status"
                className={`px-3 py-2 rounded-lg border text-xs font-medium flex items-center justify-between gap-2 ${
                  weightFeedback.type === 'error'
                    ? 'bg-rose-50 border-rose-200 text-rose-700'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                }`}
              >
                <span className="flex items-center gap-1.5">
                  <i
                    className={`bi ${
                      weightFeedback.type === 'error'
                        ? 'bi-exclamation-circle-fill'
                        : 'bi-check-circle-fill'
                    }`}
                  ></i>
                  {weightFeedback.message}
                </span>
                <button
                  type="button"
                  onClick={() => setWeightFeedback(null)}
                  className="text-current opacity-70 hover:opacity-100"
                  aria-label="Dismiss weight message"
                >
                  <i className="bi bi-x"></i>
                </button>
              </div>
            )}

            {/* Editable Per-Job Scoring Weights Form */}
            {isEditingWeights && canEditWeights && (
              <form
                onSubmit={handleSaveWeights}
                className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#2563EB]/30 space-y-3"
                data-testid="job-weights-editor"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E2E8F0]">
                  <span className="text-xs font-bold text-[#1E293B]">
                    Weights for {jobTitle}
                  </span>
                  <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${
                      draftValidation.valid
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-rose-50 text-rose-700 border-rose-200'
                    }`}
                    data-testid="weights-total-badge"
                  >
                    Total: {draftValidation.total}% / 100%
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {SCORING_CRITERIA_CONFIG.map((criterion) => (
                    <div key={criterion.key} className="space-y-1">
                      <label
                        htmlFor={`weight-input-${criterion.key}`}
                        className="block text-[11px] font-semibold text-[#1E293B] truncate"
                        title={criterion.label}
                      >
                        {criterion.label} (%)
                      </label>
                      <input
                        id={`weight-input-${criterion.key}`}
                        type="number"
                        min="0"
                        max="100"
                        step="1"
                        value={draftWeights[criterion.key]}
                        onChange={(e) =>
                          handleWeightInputChange(criterion.key, e.target.value)
                        }
                        className="w-full px-2.5 py-1.5 text-xs font-semibold text-[#1E293B] bg-white border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
                      />
                    </div>
                  ))}
                </div>

                {!draftValidation.valid && (
                  <p
                    className="text-xs font-medium text-rose-600 flex items-center gap-1.5"
                    role="alert"
                  >
                    <i className="bi bi-exclamation-triangle-fill"></i>
                    {draftValidation.error}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleResetDefaultWeights}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-[#64748B] hover:text-[#1E293B] bg-white border border-[#E2E8F0] rounded-lg"
                  >
                    <i className="bi bi-arrow-counterclockwise"></i>
                    Reset Defaults (40/25/15/10/10)
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setDraftWeights({ ...activeWeights });
                        setIsEditingWeights(false);
                      }}
                      className="px-2.5 py-1.5 text-[11px] font-semibold text-[#64748B] hover:text-[#1E293B] bg-white border border-[#E2E8F0] rounded-lg"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={!draftValidation.valid}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-[11px] font-semibold text-white bg-[#2563EB] hover:bg-[#1E40AF] disabled:bg-slate-300 disabled:cursor-not-allowed rounded-lg"
                    >
                      Save Weights
                    </button>
                  </div>
                </div>
              </form>
            )}

            {/* 5 Criteria Bars */}
            <div className="space-y-2.5">
              {breakdown.map((item) => (
                <div
                  key={item.key}
                  data-testid={`criterion-card-${item.key}`}
                  className="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#1E293B] flex items-center gap-1.5 min-w-0">
                      <i className={`bi ${item.icon} text-[#2563EB] shrink-0`}></i>
                      <span className="truncate">{item.label}</span>
                      <span className="text-[10px] font-bold text-[#2563EB] bg-blue-50 border border-blue-200 px-1.5 py-0.2 rounded shrink-0">
                        {item.weight}%
                      </span>
                    </span>
                    <span className="font-bold text-[#1E293B] shrink-0 whitespace-nowrap">
                      {item.score}/100{' '}
                      <span className="text-[11px] font-semibold text-[#64748B]">
                        (+{item.contribution.toFixed(1)} pts)
                      </span>
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-[#E2E8F0] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#2563EB] rounded-full transition-all duration-300"
                      style={{ width: `${item.score}%` }}
                    ></div>
                  </div>
                </div>
              ))}
            </div>

            {/* Formula Transparency */}
            <div
              className="px-3 py-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#64748B]"
              data-testid="weighted-formula-summary"
            >
              <span className="truncate">
                Weighted:{' '}
                {breakdown
                  .map((b) => `(${b.score}×${(b.weight / 100).toFixed(2)})`)
                  .join(' + ')}
              </span>
              <span className="font-bold text-[#1E293B] shrink-0">
                = {exactScore.toFixed(1)} → {overallScore}% Overall Match
              </span>
            </div>
          </div>

          {/* Supporting Evidence Callout */}
          <div
            className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-2.5"
            data-testid="supporting-evidence-section"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-[11px] font-bold text-[#1E293B] uppercase tracking-wider flex items-center gap-1.5">
                <i className="bi bi-shield-check text-[#2563EB]"></i>
                Supporting Evidence Citations
              </h4>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white text-[#1E293B] border border-[#E2E8F0]">
                {availableEvidenceCount}/5 Criteria Verified
              </span>
            </div>
            <p className="text-[11px] text-[#64748B]">
              Quoted from stored mock/manual profile records (not parsed from an uploaded resume PDF).
            </p>

            <div className="space-y-2">
              {criteriaEvidence.map((item) => (
                <div
                  key={item.key}
                  data-testid={`evidence-card-${item.key}`}
                  className={`p-3 rounded-xl border space-y-1.5 text-xs ${
                    item.available
                      ? 'bg-white border-[#E2E8F0]'
                      : 'bg-white/60 border-dashed border-[#CBD5E1]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-bold text-[#1E293B]">
                        {item.criterion}
                      </span>
                      <span className="text-[10px] font-semibold text-[#2563EB]">
                        Source: {item.source}
                      </span>
                    </div>
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${
                        !item.available
                          ? 'bg-slate-100 text-[#64748B] border-[#E2E8F0]'
                          : item.originLabel === 'Mock Demonstration Data'
                          ? 'bg-blue-50 text-[#2563EB] border-blue-200'
                          : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      }`}
                    >
                      {item.originLabel}
                    </span>
                  </div>

                  {item.available ? (
                    <p className="text-[11px] text-[#1E293B] leading-relaxed bg-[#F8FAFC] rounded-lg px-2.5 py-1.5 border border-[#F1F5F9]">
                      {item.excerpt}
                    </p>
                  ) : (
                    <p className="text-[11px] font-medium text-[#64748B] italic">
                      Evidence not available
                    </p>
                  )}

                  <p className="text-[11px] text-[#64748B] leading-snug">
                    {item.matchRationale}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Experience Gap Section */}
          <div
            className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-2.5"
            data-testid="experience-gap-section"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-[11px] font-bold text-[#1E293B] uppercase tracking-wider flex items-center gap-1.5">
                <i className="bi bi-hourglass-split text-[#2563EB]"></i>
                Experience Gap Analysis
              </h4>
              <StatusBadge
                status={experienceGap.statusLabel}
                variant={experienceGap.meetsRequirement ? 'success' : 'danger'}
                size="sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="p-2.5 rounded-lg bg-white border border-[#E2E8F0]">
                <span className="text-[10px] font-semibold text-[#64748B] block">
                  Required Experience
                </span>
                <span className="text-xs font-bold text-[#1E293B]">
                  {experienceGap.requiredExperience.toFixed(1)} yrs
                </span>
              </div>
              <div className="p-2.5 rounded-lg bg-white border border-[#E2E8F0]">
                <span className="text-[10px] font-semibold text-[#64748B] block">
                  Candidate Experience
                </span>
                <span className="text-xs font-bold text-[#1E293B]">
                  {experienceGap.candidateExperience.toFixed(1)} yrs
                </span>
              </div>
              <div className="p-2.5 rounded-lg bg-white border border-[#E2E8F0]">
                <span className="text-[10px] font-semibold text-[#64748B] block">
                  Experience Gap
                </span>
                <span
                  className={`text-xs font-bold ${
                    experienceGap.meetsRequirement
                      ? 'text-emerald-700'
                      : 'text-rose-700'
                  }`}
                >
                  {experienceGap.gapLabel}
                </span>
              </div>
              <div className="p-2.5 rounded-lg bg-white border border-[#E2E8F0]">
                <span className="text-[10px] font-semibold text-[#64748B] block">
                  Requirement Status
                </span>
                <span
                  className={`text-xs font-bold ${
                    experienceGap.meetsRequirement
                      ? 'text-emerald-700'
                      : 'text-rose-700'
                  }`}
                >
                  {experienceGap.statusLabel}
                </span>
              </div>
            </div>
          </div>

          {/* Strengths & Improvement Areas */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-1.5">
              <h4 className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider">
                Candidate Key Strengths
              </h4>
              <ul className="space-y-1 text-[11px] text-[#1E293B]">
                {strengths.map((str, idx) => (
                  <li key={idx} className="flex items-start gap-1.5">
                    <i className="bi bi-check2 text-emerald-600 font-bold shrink-0 mt-0.5"></i>
                    <span>{str}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-1.5">
              <h4 className="text-[11px] font-bold text-amber-800 uppercase tracking-wider">
                Recommended Growth / Focus Areas
              </h4>
              <ul className="space-y-1 text-[11px] text-[#1E293B]">
                {improvementAreas.map((area, idx) => (
                  <li key={idx} className="flex items-start gap-1.5">
                    <i className="bi bi-arrow-right text-amber-600 font-bold shrink-0 mt-0.5"></i>
                    <span>{area}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Mock Data Notice */}
          <div className="text-[11px] text-[#64748B] bg-[#F8FAFC] px-3 py-2 rounded-lg border border-[#E2E8F0] flex items-start gap-2">
            <i className="bi bi-info-circle text-[#2563EB] mt-0.5 shrink-0"></i>
            <span>
              Mock evaluation data for demonstration purposes. Scores, reasons, and evidence reflect stored demo or manually entered profile records — not live AI inference or resume-PDF parsing.
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
