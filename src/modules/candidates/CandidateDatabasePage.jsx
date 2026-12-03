import React, { useState, useMemo } from 'react';
import DataTable, { StatusBadge } from '../../components/shared/DataTable';
import CandidatesModuleHeader from './CandidatesModuleHeader';
import { initialTalentPools } from './talentPoolData';
import {
  mockCandidates,
  registerCandidate,
  getAutoScreeningStatus,
  getCandidateSource,
  getCandidateLatestJob,
} from './candidateData';
import {
  normalizeIndianMobile,
  sanitizeMobileInput,
  sanitizeNameInput,
  validateFullName,
  validateMobile,
} from '../../utils/validation';

/**
 * CandidateDatabasePage
 * M3 Candidate Database screen combining the M1/M2 CRM visual shell
 * with the M3 desktop table and mobile compact card layouts.
 */
export default function CandidateDatabasePage({
  onSelectCandidate,
  onNavigateTab,
  activeTab = 'database',
  candidates: propCandidates,
  onCandidatesChange,
  pools = initialTalentPools,
  poolsCount = initialTalentPools.length,
}) {
  const [localCandidates, setLocalCandidates] = useState(() =>
    mockCandidates.map((c) => ({
      ...c,
      timeline: c.timeline ? [...c.timeline] : [],
    }))
  );
  const candidates = propCandidates !== undefined ? propCandidates : localCandidates;
  const setCandidates = (updater) => {
    if (onCandidatesChange) {
      if (typeof updater === 'function') {
        onCandidatesChange((prev) => updater(prev !== undefined ? prev : candidates));
      } else {
        onCandidatesChange(updater);
      }
    } else {
      setLocalCandidates(updater);
    }
  };

  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [editingCandidate, setEditingCandidate] = useState(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [createAiScore, setCreateAiScore] = useState(88);
  const [createStatus, setCreateStatus] = useState(() => getAutoScreeningStatus(88));
  const [candidateToDelete, setCandidateToDelete] = useState(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [positionFilter, setPositionFilter] = useState('ALL');
  const [scoreFilter, setScoreFilter] = useState('ALL');
  const [experienceFilter, setExperienceFilter] = useState('ALL');
  const [sourceFilter, setSourceFilter] = useState('ALL');
  const [toastMessage, setToastMessage] = useState(null);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleViewCandidate = (row) => {
    if (onSelectCandidate) {
      onSelectCandidate(row.id);
    } else {
      setSelectedCandidate(row);
    }
  };

  const pooledCandidatesCount = useMemo(() => {
    const ids = new Set();
    (pools || []).forEach((p) =>
      (p.members || []).forEach((m) => ids.add(m.candidateId))
    );
    return ids.size;
  }, [pools]);

  const statusCounts = useMemo(
    () => ({
      shortlisted: candidates.filter((c) => c.status === 'Shortlisted').length,
      underReview: candidates.filter((c) => c.status === 'Under Review').length,
      notQualified: candidates.filter((c) => c.status === 'Not Qualified').length,
    }),
    [candidates]
  );

  // Multi-criteria Filter pipeline
  const filteredCandidates = useMemo(() => {
    return candidates.filter((c) => {
      if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
      if (positionFilter !== 'ALL' && c.appliedPosition !== positionFilter)
        return false;

      if (scoreFilter === 'TOP' && c.aiScore < 90) return false;
      if (scoreFilter === 'QUALIFIED' && (c.aiScore < 75 || c.aiScore >= 90))
        return false;
      if (scoreFilter === 'LOW' && c.aiScore >= 75) return false;

      const expYears = Number(c.experienceYears ?? 0);
      if (experienceFilter === 'JUNIOR' && expYears >= 3) return false;
      if (experienceFilter === 'MID' && (expYears < 3 || expYears >= 6))
        return false;
      if (experienceFilter === 'SENIOR' && expYears < 6) return false;

      if (sourceFilter !== 'ALL' && getCandidateSource(c) !== sourceFilter)
        return false;

      return true;
    });
  }, [
    candidates,
    statusFilter,
    positionFilter,
    scoreFilter,
    experienceFilter,
    sourceFilter,
  ]);

  const handleResetFilters = () => {
    setStatusFilter('ALL');
    setPositionFilter('ALL');
    setScoreFilter('ALL');
    setExperienceFilter('ALL');
    setSourceFilter('ALL');
  };

  const activeFilterCount =
    (statusFilter !== 'ALL' ? 1 : 0) +
    (positionFilter !== 'ALL' ? 1 : 0) +
    (scoreFilter !== 'ALL' ? 1 : 0) +
    (experienceFilter !== 'ALL' ? 1 : 0) +
    (sourceFilter !== 'ALL' ? 1 : 0);

  const hasActiveFilters = activeFilterCount > 0;

  // --- CRUD Handlers ---
  const handleSaveEdit = (e) => {
    e.preventDefault();
    if (!editingCandidate) return;

    const nameErr = validateFullName(editingCandidate.name);
    if (nameErr) {
      showToast(nameErr);
      return;
    }

    const updatedRecord = { ...editingCandidate, name: editingCandidate.name.trim() };

    setCandidates((prev) =>
      prev.map((c) => (c.id === updatedRecord.id ? updatedRecord : c))
    );
    showToast(`Candidate ${updatedRecord.name} updated successfully.`);
    setEditingCandidate(null);
  };

  const handleConfirmDelete = () => {
    if (!candidateToDelete) return;
    setCandidates((prev) => prev.filter((c) => c.id !== candidateToDelete.id));
    showToast(`Candidate ${candidateToDelete.name} has been removed.`);
    setCandidateToDelete(null);
  };

  const handleOpenCreateModal = () => {
    setCreateAiScore(88);
    setCreateStatus(getAutoScreeningStatus(88));
    setIsCreateModalOpen(true);
  };

  const handleCreateCandidate = (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const candidateName = String(formData.get('name') || '').trim();
    const candidatePhone = String(formData.get('phone') || '').trim();
    const nameErr = validateFullName(candidateName);
    if (nameErr) {
      showToast(nameErr);
      return;
    }
    const phoneErr = validateMobile(candidatePhone);
    if (phoneErr) {
      showToast(phoneErr);
      return;
    }
    const numericScore = Number(formData.get('aiScore')) || 85;
    const autoStatus = getAutoScreeningStatus(numericScore);

    const newCand = {
      id: `CAND-${String(candidates.length + 1).padStart(3, '0')}`,
      name: candidateName,
      email: formData.get('email'),
      phone: normalizeIndianMobile(candidatePhone),
      skills: formData
        .get('skills')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      experience: `${formData.get('experience')} yrs`,
      experienceYears: Number(formData.get('experience')),
      appliedPosition: formData.get('appliedPosition'),
      aiScore: numericScore,
      status: autoStatus,
      location: formData.get('location') || 'Remote',
      source: formData.get('source') || 'Manual Entry',
      summary:
        formData.get('summary') || 'Candidate profile created manually.',
      aiVerdict:
        'Manual / demo screening score recorded. Ready for recruiter review.',
    };

    const enrichedCand = registerCandidate(newCand);

    setCandidates([enrichedCand, ...candidates]);
    setIsCreateModalOpen(false);
    showToast(`New candidate ${newCand.name} added successfully.`);
  };

  // Export filtered CSV
  const handleExportCSV = () => {
    if (!filteredCandidates || filteredCandidates.length === 0) {
      showToast('No candidate records available to export.');
      return;
    }

    const headers = [
      'Candidate ID',
      'Name',
      'Email',
      'Phone',
      'Skills',
      'Experience',
      'Applied Position',
      'Source',
      'AI Match Score',
      'Status',
      'Location',
    ];

    const rows = filteredCandidates.map((c) => [
      `"${c.id}"`,
      `"${c.name}"`,
      `"${c.email}"`,
      `"${c.phone}"`,
      `"${(c.skills || []).join('; ')}"`,
      `"${c.experience}"`,
      `"${c.appliedPosition}"`,
      `"${getCandidateSource(c) || ''}"`,
      `"${c.aiScore}%"`,
      `"${c.status}"`,
      `"${c.location}"`,
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map((r) => r.join(',')),
    ].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const downloadLink = document.createElement('a');
    downloadLink.href = url;
    downloadLink.setAttribute(
      'download',
      `candidates_export_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(downloadLink);
    downloadLink.click();
    document.body.removeChild(downloadLink);
    URL.revokeObjectURL(url);

    showToast(
      `Successfully downloaded CSV with ${filteredCandidates.length} candidate(s).`
    );
  };

  const uniquePositions = useMemo(
    () => Array.from(new Set(candidates.map((c) => c.appliedPosition))),
    [candidates]
  );
  const uniqueSources = useMemo(
    () =>
      Array.from(
        new Set(candidates.map((c) => getCandidateSource(c)).filter(Boolean))
      ),
    [candidates]
  );

  // Desktop columns modeled cleanly after the M3 desktop candidate list layout
  const columns = [
    {
      key: 'name',
      label: 'Candidate',
      sortable: true,
      minWidth: '175px',
      render: (_, row) => {
        const initials = (row.name || 'C')
          .split(' ')
          .map((n) => n[0])
          .join('')
          .slice(0, 2);
        return (
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-[#EFF6FF] border border-blue-200 text-[#2563EB] font-bold text-xs flex items-center justify-center shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <button
                type="button"
                onClick={() => handleViewCandidate(row)}
                className="font-semibold text-[13px] text-[#1E293B] hover:text-[#2563EB] transition-colors text-left truncate block max-w-[145px]"
              >
                {row.name}
              </button>
              <span className="text-[11px] text-[#64748B] block truncate max-w-[145px]">
                {row.phone}
              </span>
            </div>
          </div>
        );
      },
    },
    {
      key: 'appliedPosition',
      label: 'Latest Job',
      sortable: true,
      minWidth: '170px',
      render: (pos, row) => {
        const latestJob = getCandidateLatestJob(row);
        return (
          <div className="min-w-0">
            <span
              className="text-[13px] font-medium text-[#1E293B] truncate block max-w-[170px]"
              title={pos}
            >
              {pos}
            </span>
            {latestJob && (
              <span
                className="text-[11px] text-[#64748B] truncate block max-w-[170px]"
                title={latestJob.label}
              >
                {latestJob.label}
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: 'experience',
      label: 'Experience',
      sortable: true,
      sortAccessor: (row) => row.experienceYears,
      minWidth: '85px',
      render: (exp) => (
        <span className="text-xs font-medium text-[#1E293B] whitespace-nowrap">
          {exp}
        </span>
      ),
    },
    {
      key: 'source',
      label: 'Source',
      sortable: true,
      sortAccessor: (row) => getCandidateSource(row) || '',
      minWidth: '110px',
      render: (_, row) => (
        <span className="text-xs text-[#475569] whitespace-nowrap">
          {getCandidateSource(row)}
        </span>
      ),
    },
    {
      key: 'aiScore',
      label: 'AI Match',
      sortable: true,
      minWidth: '85px',
      render: (score) => (
        <div className="inline-flex items-baseline gap-1.5 whitespace-nowrap">
          <span className="text-[13px] font-bold text-[#1E293B]">{score}%</span>
          <span
            className="text-[10px] font-medium text-[#64748B]"
            title="Mock or manually entered demonstration score"
          >
            Mock
          </span>
        </div>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      minWidth: '125px',
      render: (status) => {
        let variant = 'primary';
        if (status === 'Shortlisted') variant = 'success';
        else if (status === 'Not Qualified') variant = 'danger';
        else if (status === 'Under Review') variant = 'warning';

        return <StatusBadge status={status} variant={variant} size="sm" />;
      },
    },
    {
      key: 'actions',
      label: 'Updated / Actions',
      sortable: true,
      sortAccessor: (row) => row.appliedDate || '',
      align: 'right',
      minWidth: '135px',
      render: (_, row) => (
        <div
          className="inline-flex items-center justify-end gap-1.5"
          data-prevent-row-click
        >
          <span className="text-[11px] text-[#64748B] mr-1 hidden xl:inline whitespace-nowrap">
            {row.appliedDate}
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleViewCandidate(row);
            }}
            className="w-7 h-7 inline-flex items-center justify-center rounded-lg text-[#64748B] hover:text-[#2563EB] hover:bg-[#EFF6FF] transition-colors"
            title="View Candidate Profile & AI Match"
          >
            <i className="bi bi-eye text-xs"></i>
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setEditingCandidate({ ...row });
            }}
            className="w-7 h-7 inline-flex items-center justify-center rounded-lg text-[#64748B] hover:text-[#2563EB] hover:bg-[#EFF6FF] transition-colors"
            title="Edit Candidate"
          >
            <i className="bi bi-pencil text-xs"></i>
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setCandidateToDelete(row);
            }}
            className="w-7 h-7 inline-flex items-center justify-center rounded-lg text-[#64748B] hover:text-rose-600 hover:bg-rose-50 transition-colors"
            title="Delete Candidate"
          >
            <i className="bi bi-trash text-xs"></i>
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="min-w-0">
      {/* Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-6 right-6 z-50 bg-[#1E293B] text-white text-xs font-medium px-4 py-3 rounded-xl shadow-xl border border-[#334155] flex items-center gap-2"
        >
          <i className="bi bi-check-circle-fill text-emerald-400"></i>
          <span>{toastMessage}</span>
        </div>
      )}

      <div className="space-y-5 min-w-0">
        {/* Page Heading + Underline Tabs (All Candidates · Talent Pool) */}
        <CandidatesModuleHeader
          title="Candidates"
          subtitle={`${candidates.length} total · ${pooledCandidatesCount} in talent pool • Mock & manual demo data`}
          activeTab={activeTab}
          onNavigateTab={onNavigateTab}
          candidatesCount={candidates.length}
          poolsCount={poolsCount}
          secondaryAction={
            <button
              type="button"
              onClick={handleExportCSV}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1E293B] bg-white hover:bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg transition-colors shadow-2xs whitespace-nowrap"
              title="Download CSV export of currently filtered candidates"
            >
              <i className="bi bi-download text-[#64748B]"></i>
              Export CSV
            </button>
          }
          primaryAction={
            <button
              type="button"
              onClick={handleOpenCreateModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1E40AF] rounded-lg transition-colors shadow-sm whitespace-nowrap"
            >
              <i className="bi bi-plus-lg"></i>
              Add Candidate
            </button>
          }
        />

        {/* M1/M2-Styled KPI Summary Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {[
            {
              key: 'ALL',
              label: 'Total Candidates',
              value: candidates.length,
              caption: 'Mock & manual profiles',
              icon: 'bi-people-fill',
              iconBox: 'bg-[#EFF6FF] text-[#2563EB]',
              valueColor: 'text-[#2563EB]',
            },
            {
              key: 'Shortlisted',
              label: 'Shortlisted',
              value: statusCounts.shortlisted,
              caption: 'Score ≥ 60% or approved',
              icon: 'bi-check2-circle',
              iconBox: 'bg-emerald-50 text-emerald-600',
              valueColor: 'text-emerald-700',
            },
            {
              key: 'Under Review',
              label: 'Under Review',
              value: statusCounts.underReview,
              caption: '40–59% or recruiter review',
              icon: 'bi-clock-history',
              iconBox: 'bg-amber-50 text-amber-600',
              valueColor: 'text-amber-700',
            },
            {
              key: 'Not Qualified',
              label: 'Not Qualified',
              value: statusCounts.notQualified,
              caption: 'Below 40% cutoff',
              icon: 'bi-x-circle',
              iconBox: 'bg-rose-50 text-rose-600',
              valueColor: 'text-rose-700',
            },
          ].map((kpi) => {
            const isActive = statusFilter === kpi.key && kpi.key !== 'ALL';
            return (
              <button
                key={kpi.key}
                type="button"
                onClick={() =>
                  setStatusFilter((prev) =>
                    prev === kpi.key ? 'ALL' : kpi.key
                  )
                }
                className={`text-left bg-white rounded-xl border p-4 shadow-crm-sm transition-all flex items-start justify-between gap-2 ${
                  isActive
                    ? 'border-[#2563EB] ring-2 ring-[#2563EB]/15'
                    : 'border-[#E2E8F0] hover:border-[#CBD5E1]'
                }`}
              >
                <div className="min-w-0 space-y-1">
                  <span className="text-xs font-medium text-[#64748B] block truncate">
                    {kpi.label}
                  </span>
                  <span className={`text-2xl font-bold block ${kpi.valueColor}`}>
                    {kpi.value}
                  </span>
                  <span className="text-[11px] text-[#64748B] block truncate">
                    {kpi.caption}
                  </span>
                </div>
                <span
                  className={`w-9 h-9 rounded-lg flex items-center justify-center text-sm shrink-0 ${kpi.iconBox}`}
                >
                  <i className={`bi ${kpi.icon}`}></i>
                </span>
              </button>
            );
          })}
        </div>

        {/* Shared Reusable DataTable (Desktop Table + Compact Mobile Cards) */}
        <DataTable
          title="Candidate Database"
          subtitle="Click any candidate row or card to open their profile, AI match breakdown, and timeline"
          badge={
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#EFF6FF] text-[#2563EB] border border-blue-200">
              {filteredCandidates.length} Displayed
            </span>
          }
          data={filteredCandidates}
          columns={columns}
          keyField="id"
          selectable={true}
          searchValue={searchQuery}
          onSearchChange={setSearchQuery}
          searchFields={[
            'name',
            'email',
            'phone',
            'skills',
            'appliedPosition',
            'location',
          ]}
          searchPlaceholder="Search name, skill, email, phone..."
          onRowClick={(row) => handleViewCandidate(row)}
          hasActiveFilters={hasActiveFilters}
          activeFilterCount={activeFilterCount}
          onResetFilters={handleResetFilters}
          pagination={true}
          defaultPageSize={10}
          pageSizeOptions={[10, 25, 50, 100]}
          mobileQuickFilters={
            <>
              {[
                { value: 'ALL', label: 'All' },
                { value: 'Shortlisted', label: 'Shortlisted' },
                { value: 'Under Review', label: 'Under Review' },
                { value: 'Not Qualified', label: 'Not Qualified' },
              ].map((chip) => (
                <button
                  key={chip.value}
                  type="button"
                  onClick={() => setStatusFilter(chip.value)}
                  className={`px-3 py-1 text-xs font-semibold rounded-full border whitespace-nowrap transition-colors ${
                    statusFilter === chip.value
                      ? 'bg-[#2563EB] text-white border-[#2563EB]'
                      : 'bg-white text-[#475569] border-[#E2E8F0] hover:text-[#1E293B]'
                  }`}
                >
                  {chip.label}
                </button>
              ))}
              {onNavigateTab && (
                <button
                  type="button"
                  onClick={() => onNavigateTab('talent-pool')}
                  className="px-3 py-1 text-xs font-semibold rounded-full border whitespace-nowrap bg-white text-[#475569] border-[#E2E8F0] hover:border-[#2563EB] hover:text-[#2563EB] transition-colors"
                >
                  Talent Pool
                </button>
              )}
            </>
          }
          mobileCardRender={(row, { isSelected, onToggleSelect }) => {
            const score = row.aiScore ?? 0;
            const sourceLabel = getCandidateSource(row);
            const statusVariant =
              row.status === 'Shortlisted'
                ? 'success'
                : row.status === 'Not Qualified'
                ? 'danger'
                : 'warning';
            const initials = (row.name || 'C')
              .split(' ')
              .map((n) => n[0])
              .join('')
              .slice(0, 2);

            return (
              <div className="space-y-2 min-w-0 w-full">
                <div className="flex items-center justify-between gap-2.5 min-w-0">
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={(e) => onToggleSelect(e.target.checked)}
                      className="w-4 h-4 text-[#2563EB] bg-white border-[#E2E8F0] rounded focus:ring-2 focus:ring-[#2563EB]/20 cursor-pointer shrink-0"
                      aria-label={`Select row ${row.id}`}
                    />
                    <div className="w-10 h-10 rounded-full bg-[#EFF6FF] border border-blue-200 text-[#2563EB] font-bold text-xs flex items-center justify-center shrink-0">
                      {initials}
                    </div>
                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => handleViewCandidate(row)}
                        className="font-semibold text-sm text-[#1E293B] hover:text-[#2563EB] text-left truncate block w-full"
                      >
                        {row.name}
                      </button>
                      <p className="text-xs text-[#64748B] truncate">
                        {row.appliedPosition} &middot; {sourceLabel} &middot;{' '}
                        <span className="font-semibold text-[#1E293B]">
                          {score}%
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0" data-prevent-row-click>
                    <StatusBadge
                      status={row.status}
                      variant={statusVariant}
                      size="sm"
                      dot={false}
                    />
                  </div>
                </div>

                {/* Compact secondary actions strip */}
                <div
                  className="pt-2 border-t border-[#F1F5F9] flex items-center justify-between gap-2 text-[11px] min-w-0"
                  data-prevent-row-click
                >
                  <span className="text-[#64748B] truncate">
                    {row.experience} &middot; {row.location}
                  </span>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingCandidate({ ...row });
                      }}
                      className="w-7 h-7 inline-flex items-center justify-center rounded-lg text-[#64748B] hover:text-[#2563EB] hover:bg-[#EFF6FF]"
                      title="Edit Candidate"
                    >
                      <i className="bi bi-pencil text-xs"></i>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setCandidateToDelete(row);
                      }}
                      className="w-7 h-7 inline-flex items-center justify-center rounded-lg text-[#64748B] hover:text-rose-600 hover:bg-rose-50"
                      title="Delete Candidate"
                    >
                      <i className="bi bi-trash text-xs"></i>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleViewCandidate(row);
                      }}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-semibold text-[#2563EB] bg-[#EFF6FF] hover:bg-blue-100 transition-colors"
                    >
                      Profile
                    </button>
                  </div>
                </div>
              </div>
            );
          }}
          filters={
            <>
              {/* Position Filter */}
              <div className="h-9 inline-flex items-center gap-1 px-2.5 bg-white border border-[#E2E8F0] rounded-xl text-xs text-[#64748B] shadow-2xs">
                <label
                  htmlFor="filter-position"
                  className="font-medium whitespace-nowrap"
                >
                  Position:
                </label>
                <select
                  id="filter-position"
                  value={positionFilter}
                  onChange={(e) => setPositionFilter(e.target.value)}
                  className="bg-transparent text-xs text-[#1E293B] font-semibold focus:outline-none cursor-pointer max-w-[140px] truncate"
                >
                  <option value="ALL">All Jobs</option>
                  {uniquePositions.map((pos) => (
                    <option key={pos} value={pos}>
                      {pos}
                    </option>
                  ))}
                </select>
              </div>

              {/* Status Filter */}
              <div className="h-9 inline-flex items-center gap-1 px-2.5 bg-white border border-[#E2E8F0] rounded-xl text-xs text-[#64748B] shadow-2xs">
                <label
                  htmlFor="filter-status"
                  className="font-medium whitespace-nowrap"
                >
                  Status:
                </label>
                <select
                  id="filter-status"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="bg-transparent text-xs text-[#1E293B] font-semibold focus:outline-none cursor-pointer"
                >
                  <option value="ALL">All</option>
                  <option value="Shortlisted">Shortlisted</option>
                  <option value="Under Review">Under Review</option>
                  <option value="Not Qualified">Not Qualified</option>
                </select>
              </div>

              {/* Source Filter */}
              <div className="h-9 inline-flex items-center gap-1 px-2.5 bg-white border border-[#E2E8F0] rounded-xl text-xs text-[#64748B] shadow-2xs">
                <label
                  htmlFor="filter-source"
                  className="font-medium whitespace-nowrap"
                >
                  Source:
                </label>
                <select
                  id="filter-source"
                  value={sourceFilter}
                  onChange={(e) => setSourceFilter(e.target.value)}
                  className="bg-transparent text-xs text-[#1E293B] font-semibold focus:outline-none cursor-pointer"
                >
                  <option value="ALL">All</option>
                  {uniqueSources.map((src) => (
                    <option key={src} value={src}>
                      {src}
                    </option>
                  ))}
                </select>
              </div>

              {/* AI Score Filter */}
              <div className="h-9 inline-flex items-center gap-1 px-2.5 bg-white border border-[#E2E8F0] rounded-xl text-xs text-[#64748B] shadow-2xs">
                <label
                  htmlFor="filter-ai-score"
                  className="font-medium whitespace-nowrap"
                >
                  AI Match:
                </label>
                <select
                  id="filter-ai-score"
                  value={scoreFilter}
                  onChange={(e) => setScoreFilter(e.target.value)}
                  className="bg-transparent text-xs text-[#1E293B] font-semibold focus:outline-none cursor-pointer"
                >
                  <option value="ALL">All</option>
                  <option value="TOP">90%+ (Top Pick)</option>
                  <option value="QUALIFIED">75%–89% (Qualified)</option>
                  <option value="LOW">Below 75%</option>
                </select>
              </div>

              {/* Experience Filter */}
              <div className="h-9 inline-flex items-center gap-1 px-2.5 bg-white border border-[#E2E8F0] rounded-xl text-xs text-[#64748B] shadow-2xs">
                <label
                  htmlFor="filter-experience"
                  className="font-medium whitespace-nowrap"
                >
                  Experience:
                </label>
                <select
                  id="filter-experience"
                  value={experienceFilter}
                  onChange={(e) => setExperienceFilter(e.target.value)}
                  className="bg-transparent text-xs text-[#1E293B] font-semibold focus:outline-none cursor-pointer"
                >
                  <option value="ALL">All</option>
                  <option value="JUNIOR">Under 3 yrs</option>
                  <option value="MID">3 – 5.9 yrs</option>
                  <option value="SENIOR">6+ yrs</option>
                </select>
              </div>
            </>
          }
        />

        {/* Quick View Modal (fallback when onSelectCandidate is omitted) */}
        {selectedCandidate && (
          <div
            className="fixed inset-0 z-50 bg-[#1E293B]/40 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setSelectedCandidate(null)}
          >
            <div
              className="bg-white rounded-2xl border border-[#E2E8F0] shadow-2xl max-w-xl w-full p-6 space-y-5 font-sans"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between border-b border-[#E2E8F0] pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-[#EFF6FF] text-[#2563EB] font-bold text-base flex items-center justify-center">
                    {selectedCandidate.name
                      .split(' ')
                      .map((n) => n[0])
                      .join('')}
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-[#1E293B]">
                      {selectedCandidate.name}
                    </h3>
                    <p className="text-xs text-[#64748B]">
                      {selectedCandidate.appliedPosition} •{' '}
                      {selectedCandidate.location}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedCandidate(null)}
                  className="w-8 h-8 rounded-lg text-[#64748B] hover:text-[#1E293B] hover:bg-[#F8FAFC] flex items-center justify-center"
                >
                  <i className="bi bi-x-lg"></i>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0]">
                  <span className="text-[#64748B] block text-[11px] mb-1">
                    Status
                  </span>
                  <StatusBadge status={selectedCandidate.status} />
                </div>
                <div className="p-3 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0]">
                  <span className="text-[#64748B] block text-[11px] mb-1">
                    Total Experience
                  </span>
                  <span className="font-semibold text-[#1E293B]">
                    {selectedCandidate.experience}
                  </span>
                </div>
                <div className="p-3 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0]">
                  <span className="text-[#64748B] block text-[11px] mb-1">
                    Email
                  </span>
                  <span className="font-semibold text-[#1E293B] truncate block">
                    {selectedCandidate.email}
                  </span>
                </div>
                <div className="p-3 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0]">
                  <span className="text-[#64748B] block text-[11px] mb-1">
                    Phone
                  </span>
                  <span className="font-semibold text-[#1E293B]">
                    {selectedCandidate.phone}
                  </span>
                </div>
              </div>

              <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#1E293B] flex items-center gap-1.5">
                    <i className="bi bi-cpu text-[#2563EB]"></i>
                    <span>AI Screening Score Card</span>
                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200">
                      Demo
                    </span>
                  </span>
                  <span className="text-xs font-bold text-[#2563EB] bg-white px-2.5 py-1 rounded-md border border-[#E2E8F0]">
                    {selectedCandidate.aiScore}% Match
                  </span>
                </div>
                <p className="text-xs text-[#1E293B] leading-relaxed">
                  {selectedCandidate.aiVerdict}
                </p>
                <div className="pt-1">
                  <span className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider block mb-1.5">
                    Verified Competencies:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {(selectedCandidate.skills || []).map((s) => (
                      <span
                        key={s}
                        className="px-2 py-0.5 text-xs bg-white text-[#1E293B] border border-[#E2E8F0] rounded-md font-medium"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end pt-2 border-t border-[#E2E8F0]">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedCandidate(null)}
                    className="px-3 py-1.5 text-xs font-semibold text-[#64748B] hover:text-[#1E293B]"
                  >
                    Close
                  </button>
                  {onSelectCandidate && (
                    <button
                      type="button"
                      onClick={() => {
                        const targetId = selectedCandidate.id;
                        setSelectedCandidate(null);
                        onSelectCandidate(targetId);
                      }}
                      className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1E40AF] rounded-lg"
                    >
                      Open Full Profile
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* EDIT MODAL */}
        {editingCandidate && (
          <div
            className="fixed inset-0 z-50 bg-[#1E293B]/40 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setEditingCandidate(null)}
          >
            <form
              onSubmit={handleSaveEdit}
              className="bg-white rounded-2xl border border-[#E2E8F0] shadow-2xl max-w-lg w-full p-6 space-y-4 font-sans max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
                <h3 className="text-base font-bold text-[#1E293B]">
                  Edit Candidate: {editingCandidate.name}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingCandidate(null)}
                  className="text-[#64748B] hover:text-[#1E293B]"
                >
                  <i className="bi bi-x-lg"></i>
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-[#1E293B] mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={editingCandidate.name}
                    onChange={(e) =>
                      setEditingCandidate({
                        ...editingCandidate,
                        name: sanitizeNameInput(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-[#1E293B] mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      value={editingCandidate.email}
                      onChange={(e) =>
                        setEditingCandidate({
                          ...editingCandidate,
                          email: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#1E293B] mb-1">
                      Phone Number
                    </label>
                    <input
                      type="text"
                      required
                      value={editingCandidate.phone}
                      onChange={(e) =>
                        setEditingCandidate({
                          ...editingCandidate,
                          phone: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-[#1E293B] mb-1">
                    Applied Position
                  </label>
                  <input
                    type="text"
                    required
                    value={editingCandidate.appliedPosition}
                    onChange={(e) =>
                      setEditingCandidate({
                        ...editingCandidate,
                        appliedPosition: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#1E293B] mb-1">
                    Skills (comma separated)
                  </label>
                  <input
                    type="text"
                    value={editingCandidate.skills.join(', ')}
                    onChange={(e) =>
                      setEditingCandidate({
                        ...editingCandidate,
                        skills: e.target.value
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                    className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
                <button
                  type="button"
                  onClick={() => setEditingCandidate(null)}
                  className="px-3 py-1.5 text-xs font-semibold text-[#64748B] hover:text-[#1E293B]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1E40AF] rounded-lg transition-colors shadow-sm"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        )}

        {/* DELETE CONFIRMATION MODAL */}
        {candidateToDelete && (
          <div
            className="fixed inset-0 z-50 bg-[#1E293B]/40 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setCandidateToDelete(null)}
          >
            <div
              className="bg-white rounded-2xl border border-[#E2E8F0] shadow-2xl max-w-md w-full p-6 space-y-4 font-sans"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-11 h-11 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center text-xl">
                <i className="bi bi-exclamation-triangle-fill"></i>
              </div>
              <div>
                <h3 className="text-base font-bold text-[#1E293B]">
                  Delete Candidate Record?
                </h3>
                <p className="text-xs text-[#64748B] mt-1.5 leading-relaxed">
                  Are you sure you want to permanently remove{' '}
                  <span className="font-semibold text-[#1E293B]">
                    {candidateToDelete.name}
                  </span>{' '}
                  ({candidateToDelete.appliedPosition}) from the database? This
                  action cannot be undone.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
                <button
                  type="button"
                  onClick={() => setCandidateToDelete(null)}
                  className="px-3.5 py-1.5 text-xs font-semibold text-[#64748B] hover:text-[#1E293B]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-colors shadow-sm"
                >
                  Confirm Delete
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ADD NEW CANDIDATE MODAL */}
        {isCreateModalOpen && (
          <div
            className="fixed inset-0 z-50 bg-[#1E293B]/40 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setIsCreateModalOpen(false)}
          >
            <form
              onSubmit={handleCreateCandidate}
              className="bg-white rounded-2xl border border-[#E2E8F0] shadow-2xl max-w-lg w-full p-6 space-y-4 font-sans max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
                <div>
                  <h3 className="text-base font-bold text-[#1E293B]">
                    Add New Candidate
                  </h3>
                  <p className="text-[11px] text-[#64748B]">
                    Manual local entry (no resume-PDF extraction or live AI backend)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="text-[#64748B] hover:text-[#1E293B]"
                >
                  <i className="bi bi-x-lg"></i>
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-[#1E293B] mb-1">
                    Candidate Full Name *
                  </label>
                  <input
                    name="name"
                    required
                    onInput={(e) => {
                      e.target.value = sanitizeNameInput(e.target.value);
                    }}
                    placeholder="e.g. Jordan Blake"
                    className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-[#1E293B] mb-1">
                      Email Address *
                    </label>
                    <input
                      name="email"
                      type="email"
                      required
                      placeholder="jordan.b@example.com"
                      className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#1E293B] mb-1">
                      Phone Number *
                    </label>
                    <input
                      name="phone"
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      required
                      onInput={(e) => {
                        e.target.value = sanitizeMobileInput(e.target.value);
                      }}
                      placeholder="9876543210"
                      className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-[#1E293B] mb-1">
                      Applied Position *
                    </label>
                    <input
                      name="appliedPosition"
                      required
                      placeholder="e.g. Senior Frontend Engineer"
                      className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#1E293B] mb-1">
                      Experience (Years) *
                    </label>
                    <input
                      name="experience"
                      type="number"
                      step="0.5"
                      required
                      placeholder="e.g. 5.5"
                      className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="create-status-select"
                      className="block font-semibold text-[#1E293B] mb-1"
                    >
                      Initial Status (Auto)
                    </label>
                    <select
                      id="create-status-select"
                      name="status"
                      disabled
                      value={createStatus}
                      className="w-full px-3 py-2 bg-[#F1F5F9] border border-[#E2E8F0] rounded-lg text-[#475569] cursor-not-allowed"
                    >
                      <option value="Shortlisted">Shortlisted</option>
                      <option value="Under Review">Under Review</option>
                      <option value="Not Qualified">Not Qualified</option>
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="create-aiscore-input"
                      className="block font-semibold text-[#1E293B] mb-1"
                    >
                      AI Match Score (%) — Manual
                    </label>
                    <input
                      id="create-aiscore-input"
                      name="aiScore"
                      type="number"
                      min="0"
                      max="100"
                      value={createAiScore}
                      onChange={(e) => {
                        const val = e.target.value;
                        setCreateAiScore(val);
                        if (val !== '') {
                          setCreateStatus(getAutoScreeningStatus(Number(val)));
                        }
                      }}
                      className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
                    />
                  </div>
                </div>

                <p className="text-[11px] text-[#64748B] bg-[#F8FAFC] px-3 py-1.5 rounded-lg border border-[#E2E8F0]">
                  <i className="bi bi-cpu text-[#2563EB] mr-1"></i>
                  Demo screening rule: ≥60% Shortlisted • 40–59% Under Review •
                  &lt;40% Not Qualified
                </p>

                <div>
                  <label className="block font-semibold text-[#1E293B] mb-1">
                    Skills (Comma separated) *
                  </label>
                  <input
                    name="skills"
                    required
                    placeholder="React, TypeScript, GraphQL, Node.js"
                    className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-3 py-1.5 text-xs font-semibold text-[#64748B] hover:text-[#1E293B]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1E40AF] rounded-lg transition-colors shadow-sm"
                >
                  Create Candidate
                </button>
              </div>
            </form>
          </div>
        )}

      </div>
    </div>
  );
}
