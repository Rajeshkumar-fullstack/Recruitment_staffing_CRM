import React, { useState, useEffect, useRef, useCallback } from 'react';
import { StatusBadge } from '../../components/shared/DataTable';
import CandidateTimeline from './CandidateTimeline';
import AIMatchCard from './AIMatchCard';
import {
  getCandidateById,
  enrichCandidateProfile,
  getAutoScreeningStatus,
  downloadCandidateResume,
  getCandidateSource,
  getCandidateLatestJob,
  getJobRequiredExperience,
} from './candidateData';

/**
 * CandidateProfilePage
 * Detailed candidate profile view modeled after the M3 Candidate Profile layout
 * inside the shared M1/M2 CRM visual shell:
 * - Hero card with avatar, personal/role details, status badge, and resume download
 * - 2-column body: Left = Candidate Activity Timeline + Background Details (Summary, Experience, Education, Metadata);
 *                  Right = AI Screening Match Card + Blue Summary Action Banner
 */
export default function CandidateProfilePage({
  candidateId,
  candidate: propCandidate,
  candidates,
  returnTab = 'database',
  onBack,
  onTimelineUpdate,
}) {
  const initialCandidate = propCandidate
    ? enrichCandidateProfile(propCandidate)
    : getCandidateById(candidateId, candidates);

  const [candidate, setCandidate] = useState(initialCandidate);
  const [liveAiScore, setLiveAiScore] = useState(
    initialCandidate?.aiEvaluation?.overallScore ?? initialCandidate?.aiScore
  );
  const [liveClassification, setLiveClassification] = useState(
    initialCandidate?.aiEvaluation?.classification || 'Qualified'
  );
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'timeline' | 'ai-match' | 'background'
  const [toast, setToast] = useState(null);
  const [isDownloadingResume, setIsDownloadingResume] = useState(false);
  const toastTimerRef = useRef(null);

  const handleScoreRecalculated = useCallback((newScore, newClass) => {
    setLiveAiScore((prevScore) => (prevScore === newScore ? prevScore : newScore));
    if (newClass) {
      setLiveClassification((prev) => (prev === newClass ? prev : newClass));
    }
    setCandidate((prevCand) => {
      if (!prevCand) return prevCand;
      const autoStatus = getAutoScreeningStatus(newScore);
      if (prevCand.status === autoStatus) return prevCand;
      return {
        ...prevCand,
        aiScore: newScore,
        status: autoStatus,
      };
    });
  }, []);

  useEffect(() => {
    const resolved = propCandidate
      ? enrichCandidateProfile(propCandidate)
      : getCandidateById(candidateId, candidates);
    if (resolved) {
      setCandidate(resolved);
      setLiveAiScore(resolved.aiEvaluation?.overallScore ?? resolved.aiScore);
      setLiveClassification(
        resolved.aiEvaluation?.classification || 'Qualified'
      );
    } else {
      setCandidate(null);
    }
  }, [candidateId, propCandidate, candidates]);

  const showToast = (msg, variant = 'success') => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToast({ message: msg, variant });
    toastTimerRef.current = setTimeout(() => setToast(null), 4000);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const handleDownloadResume = async () => {
    if (!candidate || isDownloadingResume) return;
    setIsDownloadingResume(true);
    try {
      const { fileName } = await downloadCandidateResume(candidate);
      showToast(`Resume downloaded: ${fileName}`, 'success');
    } catch (err) {
      if (err?.code === 'NO_RESUME') {
        showToast('Resume is not available for this candidate', 'error');
      } else {
        showToast(
          err?.message
            ? `Resume download failed: ${err.message}`
            : 'Resume download failed. Please try again.',
          'error'
        );
      }
    } finally {
      setIsDownloadingResume(false);
    }
  };

  if (!candidate) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] p-8 font-sans flex flex-col items-center justify-center">
        <div className="w-16 h-16 rounded-full bg-white border border-[#E2E8F0] flex items-center justify-center text-[#64748B] text-2xl mb-4 shadow-sm">
          <i className="bi bi-person-x"></i>
        </div>
        <h2 className="text-lg font-bold text-[#1E293B]">Candidate Not Found</h2>
        <p className="text-xs text-[#64748B] mt-1 mb-4">
          No profile found matching candidate ID:{' '}
          <code className="font-semibold">{candidateId}</code>
        </p>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1E40AF] rounded-lg transition-colors shadow-sm"
        >
          <i className="bi bi-arrow-left"></i>
          Back to Candidate Database
        </button>
      </div>
    );
  }

  const candidateSource = getCandidateSource(candidate);
  const latestJob = getCandidateLatestJob(candidate);
  const isMockDemo = /^CAND-0(0[1-9]|1[0-2])$/.test(String(candidate.id || ''));
  const requiredYears =
    candidate.aiEvaluation?.requiredExperienceYears ??
    getJobRequiredExperience(candidate.appliedPosition);
  const initials = (candidate.name || 'C')
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2);

  return (
    <div className="min-w-0">
      {/* Toast Notification */}
      {toast && (
        <div
          role={toast.variant === 'error' ? 'alert' : 'status'}
          className={`fixed bottom-6 right-6 z-50 text-white text-xs font-medium px-4 py-3 rounded-xl shadow-xl border flex items-center gap-2 ${
            toast.variant === 'error'
              ? 'bg-rose-950 border-rose-700'
              : 'bg-[#1E293B] border-[#334155]'
          }`}
        >
          <i
            className={`bi ${
              toast.variant === 'error'
                ? 'bi-exclamation-triangle-fill text-rose-400'
                : 'bi-check-circle-fill text-emerald-400'
            }`}
          ></i>
          <span>{toast.message}</span>
        </div>
      )}

      <div className="space-y-5 min-w-0">
        {/* Top Back Link */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] hover:text-[#1E40AF] transition-colors"
          >
            <i className="bi bi-arrow-left"></i>
            <span>Candidate Database</span>
            {returnTab === 'talent-pool' && (
              <span className="text-[11px] font-medium text-[#64748B]">
                (Talent Pool)
              </span>
            )}
          </button>

          <span className="text-[11px] text-[#64748B]">
            Application ID:{' '}
            <strong className="text-[#1E293B]">{candidate.id}</strong>
          </span>
        </div>

        {/* Hero Candidate Card */}
        <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-crm-sm p-5 sm:p-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            {/* Left: Avatar + Personal & Role Info */}
            <div className="flex items-start sm:items-center gap-4 min-w-0">
              <div className="w-16 h-16 rounded-full bg-[#EFF6FF] border border-blue-200 text-[#2563EB] font-bold text-xl flex items-center justify-center shrink-0">
                {initials}
              </div>

              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl sm:text-2xl font-bold text-[#1E293B] tracking-tight">
                    {candidate.name}
                  </h1>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#F8FAFC] text-[#64748B] border border-[#E2E8F0]">
                    {isMockDemo ? 'Mock Demo Profile' : 'Manual Entry'}
                  </span>
                </div>

                <p className="text-xs sm:text-sm text-[#475569]">
                  <span className="font-semibold text-[#2563EB]">
                    {candidate.appliedPosition}
                  </span>{' '}
                  &middot; {candidate.experience}
                  {latestJob ? ` • ${latestJob.label}` : ''}
                </p>

                {/* Contact Details */}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#64748B]">
                  <span className="inline-flex items-center gap-1.5">
                    <i className="bi bi-geo-alt text-[#2563EB]"></i>
                    <span>{candidate.location}</span>
                  </span>
                  <a
                    href={`mailto:${candidate.email}`}
                    className="inline-flex items-center gap-1.5 hover:text-[#2563EB] transition-colors"
                  >
                    <i className="bi bi-envelope text-[#2563EB]"></i>
                    <span>{candidate.email}</span>
                  </a>
                  <span className="inline-flex items-center gap-1.5">
                    <i className="bi bi-telephone text-[#2563EB]"></i>
                    <span>{candidate.phone}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <i className="bi bi-calendar3 text-[#2563EB]"></i>
                    <span>Applied {candidate.appliedDate}</span>
                  </span>
                </div>

                {/* Status & Source Pills */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <StatusBadge
                    status={candidate.status}
                    variant={
                      candidate.status === 'Shortlisted'
                        ? 'success'
                        : candidate.status === 'Not Qualified'
                        ? 'danger'
                        : 'warning'
                    }
                    icon={
                      candidate.status === 'Shortlisted'
                        ? 'bi-check2-circle'
                        : candidate.status === 'Not Qualified'
                        ? 'bi-x-circle'
                        : 'bi-clock-history'
                    }
                    size="sm"
                  />

                  {candidateSource && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-semibold rounded-full bg-[#EFF6FF] text-[#2563EB] border border-blue-200">
                      Source: {candidateSource}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Right: Hero Actions */}
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                disabled={isDownloadingResume}
                onClick={handleDownloadResume}
                className="h-9 inline-flex items-center gap-1.5 px-4 text-xs font-semibold rounded-lg bg-[#2563EB] hover:bg-[#1E40AF] text-white disabled:opacity-60 disabled:cursor-wait transition-colors shadow-sm"
              >
                <i
                  className={`bi ${
                    isDownloadingResume
                      ? 'bi-hourglass-split'
                      : 'bi-file-earmark-arrow-down'
                  }`}
                ></i>
                {isDownloadingResume ? 'Downloading...' : 'Download Resume'}
              </button>
            </div>
          </div>
        </div>

        {/* Section Filter Tabs */}
        <div
          className="flex items-center gap-1.5 overflow-x-auto pb-1 crm-scrollbar"
          role="tablist"
          aria-label="Profile sections"
        >
          {[
            { id: 'all', label: 'All Sections', icon: 'bi-grid' },
            { id: 'timeline', label: 'Recruitment Timeline', icon: 'bi-clock-history' },
            { id: 'ai-match', label: 'AI Match & Evidence', icon: 'bi-cpu' },
            { id: 'background', label: 'Summary & Experience', icon: 'bi-briefcase' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border whitespace-nowrap transition-colors ${
                activeTab === tab.id
                  ? 'bg-[#2563EB] text-white border-[#2563EB] shadow-2xs'
                  : 'bg-white text-[#64748B] border-[#E2E8F0] hover:text-[#1E293B]'
              }`}
            >
              <i className={`bi ${tab.icon}`}></i>
              {tab.label}
            </button>
          ))}
        </div>

        {/* Two-Column Profile Layout matching M3 Candidate Profile reference */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT COLUMN (7/12): Candidate Timeline + Available Profile Details */}
          {(activeTab === 'all' ||
            activeTab === 'timeline' ||
            activeTab === 'background') && (
            <div
              className={`${
                activeTab === 'timeline' || activeTab === 'background'
                  ? 'lg:col-span-12'
                  : 'lg:col-span-7'
              } space-y-6 min-w-0`}
            >
              {(activeTab === 'all' || activeTab === 'timeline') && (
                <CandidateTimeline
                  initialEvents={candidate.timeline}
                  candidateName={candidate.name}
                  onAddNote={(updatedTimeline) => {
                    setCandidate((prev) =>
                      prev ? { ...prev, timeline: updatedTimeline } : prev
                    );
                    onTimelineUpdate?.(candidate.id, updatedTimeline);
                  }}
                />
              )}

              {(activeTab === 'all' || activeTab === 'background') && (
                <div className="space-y-5">
                  {/* Professional Summary & Technical Skills */}
                  <section className="bg-white rounded-2xl border border-[#E2E8F0] shadow-crm-sm p-5 sm:p-6 space-y-3">
                    <h3 className="text-sm font-bold text-[#1E293B] uppercase tracking-wider flex items-center gap-2">
                      <i className="bi bi-card-text text-[#2563EB]"></i>
                      Professional Summary
                    </h3>
                    <p className="text-xs sm:text-sm text-[#1E293B] leading-relaxed">
                      {candidate.summary}
                    </p>

                    <div className="pt-2">
                      <span className="text-xs font-semibold text-[#64748B] block mb-2">
                        Technical Skills &amp; Competencies:
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {(candidate.skills || []).map((skill) => (
                          <span
                            key={skill}
                            className="px-2.5 py-1 text-xs font-medium bg-[#F8FAFC] text-[#1E293B] border border-[#E2E8F0] rounded-lg"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  </section>

                  {/* Work Experience History */}
                  <section className="bg-white rounded-2xl border border-[#E2E8F0] shadow-crm-sm p-5 sm:p-6 space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b border-[#F1F5F9]">
                      <h3 className="text-sm font-bold text-[#1E293B] uppercase tracking-wider flex items-center gap-2">
                        <i className="bi bi-briefcase text-[#2563EB]"></i>
                        Work Experience History
                      </h3>
                      <span className="text-xs font-semibold text-[#64748B]">
                        Total: {candidate.experience}
                      </span>
                    </div>

                    <div className="space-y-5">
                      {candidate.experienceHistory &&
                      candidate.experienceHistory.length > 0 ? (
                        candidate.experienceHistory.map((exp, idx) => (
                          <div
                            key={idx}
                            className="pb-4 last:pb-0 border-b last:border-b-0 border-[#F1F5F9] space-y-2"
                          >
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                              <div>
                                <h4 className="text-sm font-bold text-[#1E293B]">
                                  {exp.designation}
                                </h4>
                                <span className="text-xs font-semibold text-[#2563EB]">
                                  {exp.company}
                                </span>
                                <span className="text-xs text-[#64748B]">
                                  {' '}
                                  • {exp.location}
                                </span>
                              </div>
                              <span className="text-xs font-medium text-[#64748B] bg-[#F8FAFC] px-2.5 py-1 rounded-md border border-[#E2E8F0] self-start sm:self-auto">
                                {exp.period} ({exp.duration})
                              </span>
                            </div>

                            {exp.responsibilities &&
                              exp.responsibilities.length > 0 && (
                                <ul className="list-disc list-inside text-xs text-[#475569] space-y-1 pt-1 leading-relaxed pl-1">
                                  {exp.responsibilities.map((resp, rIdx) => (
                                    <li key={rIdx}>{resp}</li>
                                  ))}
                                </ul>
                              )}
                          </div>
                        ))
                      ) : (
                        <p className="text-xs text-[#64748B]">
                          No prior work experience listed.
                        </p>
                      )}
                    </div>
                  </section>

                  {/* Education & Credentials + Candidate Metadata */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <section className="bg-white rounded-2xl border border-[#E2E8F0] shadow-crm-sm p-5 space-y-3">
                      <h3 className="text-sm font-bold text-[#1E293B] uppercase tracking-wider flex items-center gap-2 pb-2.5 border-b border-[#F1F5F9]">
                        <i className="bi bi-mortarboard text-[#2563EB]"></i>
                        Education &amp; Credentials
                      </h3>

                      <div className="space-y-3">
                        {candidate.education && candidate.education.length > 0 ? (
                          candidate.education.map((edu, idx) => (
                            <div
                              key={idx}
                              className="flex items-start justify-between gap-3"
                            >
                              <div className="space-y-0.5">
                                <h4 className="text-xs sm:text-sm font-bold text-[#1E293B]">
                                  {edu.degree}
                                </h4>
                                <p className="text-xs font-medium text-[#64748B]">
                                  {edu.institution} • {edu.location}
                                </p>
                                {edu.honors && (
                                  <span className="inline-block text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 mt-1">
                                    {edu.honors}
                                  </span>
                                )}
                              </div>
                              <span className="text-[11px] font-semibold text-[#1E293B] bg-[#F8FAFC] px-2 py-1 rounded border border-[#E2E8F0] shrink-0">
                                Class of {edu.year}
                              </span>
                            </div>
                          ))
                        ) : (
                          <p className="text-xs text-[#64748B]">
                            No academic records provided.
                          </p>
                        )}
                      </div>
                    </section>

                    <section className="bg-white rounded-2xl border border-[#E2E8F0] shadow-crm-sm p-5 space-y-3">
                      <h4 className="text-sm font-bold text-[#1E293B] uppercase tracking-wider flex items-center gap-2 pb-2.5 border-b border-[#F1F5F9]">
                        <i className="bi bi-file-earmark-person text-[#2563EB]"></i>
                        Candidate Metadata
                      </h4>
                      <div className="space-y-2 text-xs">
                        <div className="flex justify-between gap-2 py-1 border-b border-[#F1F5F9]">
                          <span className="text-[#64748B]">Application ID</span>
                          <span className="font-semibold text-[#1E293B]">
                            {candidate.id}
                          </span>
                        </div>
                        <div className="flex justify-between gap-2 py-1 border-b border-[#F1F5F9]">
                          <span className="text-[#64748B]">Source</span>
                          <span className="font-semibold text-[#1E293B]">
                            {candidateSource || 'Not specified'}
                          </span>
                        </div>
                        <div className="flex justify-between gap-2 py-1 border-b border-[#F1F5F9]">
                          <span className="text-[#64748B]">Resume PDF</span>
                          <span
                            className="font-semibold text-[#1E293B] truncate max-w-[160px]"
                            title={candidate.resume?.fileName || 'No resume file'}
                          >
                            {candidate.resume?.fileName || 'Not available'}
                          </span>
                        </div>
                        <div className="flex justify-between gap-2 py-1 border-b border-[#F1F5F9]">
                          <span className="text-[#64748B]">Screening Mode</span>
                          <span className="font-semibold text-[#1E293B]">
                            Demo Auto-Rule
                          </span>
                        </div>
                        <div className="flex justify-between gap-2 py-1">
                          <span className="text-[#64748B]">Record Origin</span>
                          <span className="font-semibold text-[#2563EB]">
                            {isMockDemo ? 'Mock Demo Data' : 'Manually Entered'}
                          </span>
                        </div>
                      </div>
                    </section>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* RIGHT COLUMN (5/12): AI Match Card + Blue Summary Card */}
          {(activeTab === 'all' || activeTab === 'ai-match') && (
            <div
              className={`${
                activeTab === 'ai-match'
                  ? 'lg:col-span-12'
                  : 'lg:col-span-5 lg:sticky lg:top-6'
              } space-y-5 min-w-0`}
            >
              <AIMatchCard
                candidate={candidate}
                onScoreChange={handleScoreRecalculated}
              />

              {/* Bottom Blue Summary Banner Card */}
              <div className="bg-[#2563EB] rounded-2xl p-5 text-white shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <span className="text-[11px] font-medium text-blue-100 block">
                    AI Screening Match (Demo Summary)
                  </span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-extrabold">
                      {liveAiScore ?? candidate.aiScore}%
                    </span>
                    <span className="text-xs font-semibold text-blue-100">
                      &bull; {liveClassification}
                    </span>
                  </div>
                  <p className="text-[11px] text-blue-100">
                    Tenure: {candidate.experience} vs {requiredYears.toFixed(1)}{' '}
                    yrs baseline
                  </p>
                </div>

                <button
                  type="button"
                  disabled={isDownloadingResume}
                  onClick={handleDownloadResume}
                  className="px-4 py-2 rounded-xl bg-white text-[#1E293B] hover:bg-blue-50 text-xs font-semibold transition-colors shrink-0 shadow-sm disabled:opacity-70"
                >
                  {isDownloadingResume
                    ? 'Preparing...'
                    : candidate.resume?.fileName
                    ? 'Download PDF'
                    : 'Resume Unavailable'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

    </div>
  );
}
