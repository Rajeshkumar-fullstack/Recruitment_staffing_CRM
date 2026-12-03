import React, { useState, useMemo } from 'react';
import DataTable, { StatusBadge } from '../../components/shared/DataTable';
import CandidatesModuleHeader from './CandidatesModuleHeader';
import {
  initialTalentPools,
  PIPELINE_STAGES,
  DEPARTMENTS,
  getStageBadgeConfig,
} from './talentPoolData';
import { mockCandidates, getCandidateSource } from './candidateData';

/**
 * TalentPoolPage
 * M3 Talent Pool Management screen rendered inside the shared M1/M2 CRM shell
 * and powered by the shared reusable DataTable for pool rosters.
 */
export default function TalentPoolPage({
  onSelectCandidate,
  onNavigateTab,
  activeTab = 'talent-pool',
  candidates: externalCandidates,
  pools: externalPools,
  onPoolsChange,
}) {
  const allCandidatesList = externalCandidates || mockCandidates;

  const [localPools, setLocalPools] = useState(initialTalentPools);
  const pools = externalPools !== undefined ? externalPools : localPools;
  const setPools = (updater) => {
    if (onPoolsChange) {
      if (typeof updater === 'function') {
        onPoolsChange((prev) => updater(prev !== undefined ? prev : pools));
      } else {
        onPoolsChange(updater);
      }
    } else {
      setLocalPools(updater);
    }
  };

  const [selectedPoolId, setSelectedPoolId] = useState(null);

  // Modals state
  const [isCreatePoolOpen, setIsCreatePoolOpen] = useState(false);
  const [isAddCandidateOpen, setIsAddCandidateOpen] = useState(false);
  const [poolToDelete, setPoolToDelete] = useState(null);
  const [candidateToRemove, setCandidateToRemove] = useState(null);
  const [candidateToUpdateStage, setCandidateToUpdateStage] = useState(null);

  // Pool Details filter states
  const [stageFilter, setStageFilter] = useState('ALL');
  const [scoreFilter, setScoreFilter] = useState('ALL');
  const [positionFilter, setPositionFilter] = useState('ALL');
  const [candidateSearchQuery, setCandidateSearchQuery] = useState('');

  // Pool List search & filter
  const [poolSearchQuery, setPoolSearchQuery] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('ALL');

  // Add Candidate modal selection
  const [selectedCandidateIds, setSelectedCandidateIds] = useState([]);
  const [candidateToAddStage, setCandidateToAddStage] = useState('New');
  const [modalCandidateSearch, setModalCandidateSearch] = useState('');

  const [toastMessage, setToastMessage] = useState(null);
  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const selectedPool = useMemo(
    () => pools.find((p) => p.id === selectedPoolId) || null,
    [pools, selectedPoolId]
  );

  const summaryMetrics = useMemo(() => {
    const totalPools = pools.length;
    const activePools = pools.filter((p) => p.status === 'Active').length;
    let totalCandidates = 0;
    let readyForOpportunity = 0;
    const uniqueIds = new Set();

    pools.forEach((pool) => {
      totalCandidates += pool.members.length;
      pool.members.forEach((m) => {
        uniqueIds.add(m.candidateId);
        if (m.pipelineStage === 'Ready for Opportunity') {
          readyForOpportunity += 1;
        }
      });
    });

    return {
      totalPools,
      totalCandidates,
      activePools,
      readyForOpportunity,
      uniquePooledCount: uniqueIds.size,
    };
  }, [pools]);

  const filteredPools = useMemo(() => {
    return pools.filter((pool) => {
      const q = poolSearchQuery.toLowerCase();
      const matchSearch =
        pool.name.toLowerCase().includes(q) ||
        pool.description.toLowerCase().includes(q) ||
        pool.department.toLowerCase().includes(q);

      const matchDept =
        departmentFilter === 'ALL' || pool.department === departmentFilter;

      return matchSearch && matchDept;
    });
  }, [pools, poolSearchQuery, departmentFilter]);

  const poolCandidates = useMemo(() => {
    if (!selectedPool) return [];

    return selectedPool.members
      .map((member) => {
        const candidateProfile = allCandidatesList.find(
          (c) => c.id === member.candidateId
        );
        if (!candidateProfile) return null;

        return {
          ...candidateProfile,
          pipelineStage: member.pipelineStage,
          addedDate: member.addedDate,
          poolNotes: member.notes,
        };
      })
      .filter(Boolean);
  }, [selectedPool, allCandidatesList]);

  const poolPositions = useMemo(() => {
    return Array.from(new Set(poolCandidates.map((c) => c.appliedPosition)));
  }, [poolCandidates]);

  const filteredPoolCandidates = useMemo(() => {
    return poolCandidates.filter((cand) => {
      const q = candidateSearchQuery.toLowerCase().trim();
      const matchSearch =
        !q ||
        cand.name.toLowerCase().includes(q) ||
        cand.email.toLowerCase().includes(q) ||
        cand.skills.some((s) => s.toLowerCase().includes(q));

      const matchStage =
        stageFilter === 'ALL' || cand.pipelineStage === stageFilter;

      let matchScore = true;
      if (scoreFilter === 'TOP') matchScore = cand.aiScore >= 90;
      else if (scoreFilter === 'HIGH')
        matchScore = cand.aiScore >= 80 && cand.aiScore < 90;
      else if (scoreFilter === 'BELOW') matchScore = cand.aiScore < 80;

      const matchPosition =
        positionFilter === 'ALL' || cand.appliedPosition === positionFilter;

      return matchSearch && matchStage && matchScore && matchPosition;
    });
  }, [
    poolCandidates,
    candidateSearchQuery,
    stageFilter,
    scoreFilter,
    positionFilter,
  ]);

  const availableCandidatesToAdd = useMemo(() => {
    if (!selectedPool) return [];
    const existingMemberIds = new Set(
      selectedPool.members.map((m) => m.candidateId)
    );

    return allCandidatesList.filter((cand) => {
      if (existingMemberIds.has(cand.id)) return false;
      if (!modalCandidateSearch.trim()) return true;

      const q = modalCandidateSearch.toLowerCase().trim();
      return (
        cand.name.toLowerCase().includes(q) ||
        cand.appliedPosition.toLowerCase().includes(q) ||
        cand.skills.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [selectedPool, modalCandidateSearch, allCandidatesList]);

  const handleCreatePool = (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const name = formData.get('poolName')?.toString().trim();
    const description = formData.get('description')?.toString().trim();
    const department = formData.get('department')?.toString();
    const createdDate =
      formData.get('createdDate')?.toString() ||
      new Date().toISOString().split('T')[0];

    if (!name) {
      showToast('Pool name is required.');
      return;
    }

    const newPool = {
      id: `POOL-${String(pools.length + 1).padStart(3, '0')}`,
      name,
      description,
      department: department || 'Engineering',
      createdDate,
      status: 'Active',
      members: [],
    };

    setPools([newPool, ...pools]);
    setIsCreatePoolOpen(false);
    showToast(`Talent Pool "${name}" created successfully.`);
  };

  const handleConfirmDeletePool = () => {
    if (!poolToDelete) return;
    setPools((prev) => prev.filter((p) => p.id !== poolToDelete.id));
    if (selectedPoolId === poolToDelete.id) {
      setSelectedPoolId(null);
    }
    showToast(`Talent Pool "${poolToDelete.name}" deleted.`);
    setPoolToDelete(null);
  };

  const toggleSelectCandidate = (candId) => {
    setSelectedCandidateIds((prev) =>
      prev.includes(candId)
        ? prev.filter((id) => id !== candId)
        : [...prev, candId]
    );
  };

  const handleAddCandidateToPool = (e) => {
    e.preventDefault();
    if (selectedCandidateIds.length === 0) {
      showToast('Please select at least one candidate to add.');
      return;
    }

    const newMembers = selectedCandidateIds.map((cId) => ({
      candidateId: cId,
      pipelineStage: candidateToAddStage,
      addedDate: new Date().toISOString().split('T')[0],
      notes: `Added to pool with stage "${candidateToAddStage}".`,
    }));

    setPools((prev) =>
      prev.map((p) => {
        if (p.id === selectedPoolId) {
          return {
            ...p,
            members: [...newMembers, ...p.members],
          };
        }
        return p;
      })
    );

    const addedCount = selectedCandidateIds.length;
    const firstCand = allCandidatesList.find(
      (c) => c.id === selectedCandidateIds[0]
    );

    setIsAddCandidateOpen(false);
    setSelectedCandidateIds([]);
    setCandidateToAddStage('New');
    setModalCandidateSearch('');
    showToast(
      addedCount === 1 && firstCand
        ? `${firstCand.name} added to "${selectedPool.name}".`
        : `${addedCount} candidates added to "${selectedPool.name}".`
    );
  };

  const handleConfirmRemoveCandidate = () => {
    if (!candidateToRemove || !selectedPoolId) return;

    setPools((prev) =>
      prev.map((p) => {
        if (p.id === selectedPoolId) {
          return {
            ...p,
            members: p.members.filter(
              (m) => m.candidateId !== candidateToRemove.id
            ),
          };
        }
        return p;
      })
    );

    showToast(
      `${candidateToRemove.name} removed from "${selectedPool.name}".`
    );
    setCandidateToRemove(null);
  };

  const handleUpdateCandidateStage = (newStage) => {
    if (!candidateToUpdateStage || !selectedPoolId) return;

    setPools((prev) =>
      prev.map((p) => {
        if (p.id === selectedPoolId) {
          return {
            ...p,
            members: p.members.map((m) =>
              m.candidateId === candidateToUpdateStage.id
                ? { ...m, pipelineStage: newStage }
                : m
            ),
          };
        }
        return p;
      })
    );

    showToast(
      `${candidateToUpdateStage.name}'s stage updated to "${newStage}".`
    );
    setCandidateToUpdateStage(null);
  };

  // Shared DataTable column schema for Talent Pool Roster
  const candidateColumns = [
    {
      key: 'name',
      label: 'Candidate Name',
      sortable: true,
      minWidth: '185px',
      render: (name, row) => {
        const initials = name
          .split(' ')
          .map((n) => n[0])
          .join('')
          .slice(0, 2);
        return (
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-[#EFF6FF] border border-blue-200 text-[#2563EB] font-bold text-xs flex items-center justify-center shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => onSelectCandidate?.(row.id)}
                  className="font-semibold text-[#1E293B] hover:text-[#2563EB] transition-colors text-left truncate block"
                >
                  {name}
                </button>
                <StatusBadge
                  status={row.status}
                  variant={
                    row.status === 'Shortlisted'
                      ? 'success'
                      : row.status === 'Not Qualified'
                      ? 'danger'
                      : 'warning'
                  }
                  size="sm"
                />
              </div>
              <span className="text-[11px] text-[#64748B] block truncate">
                {row.email}
              </span>
            </div>
          </div>
        );
      },
    },
    {
      key: 'appliedPosition',
      label: 'Position',
      sortable: true,
      minWidth: '155px',
      render: (pos, row) => (
        <div className="min-w-0">
          <span className="text-xs font-medium text-[#1E293B] block truncate">
            {pos}
          </span>
          <span className="text-[11px] text-[#64748B] block truncate">
            {getCandidateSource(row)}
          </span>
        </div>
      ),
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
      key: 'skills',
      label: 'Skills',
      sortable: false,
      minWidth: '165px',
      render: (skills) => (
        <div className="flex flex-wrap gap-1">
          {(skills || []).slice(0, 3).map((skill) => (
            <span
              key={skill}
              className="px-2 py-0.5 text-[11px] font-medium bg-[#F8FAFC] text-[#1E293B] border border-[#E2E8F0] rounded-md"
            >
              {skill}
            </span>
          ))}
          {(skills || []).length > 3 && (
            <span className="px-1.5 py-0.5 text-[10px] text-[#64748B] font-semibold bg-[#F8FAFC] border border-[#E2E8F0] rounded-md">
              +{skills.length - 3}
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'aiScore',
      label: 'AI Match Score',
      sortable: true,
      minWidth: '115px',
      render: (score) => {
        const isHigh = score >= 90;
        const isMed = score >= 80;
        return (
          <div className="space-y-1 min-w-[95px]">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-[#1E293B]">{score}%</span>
              <span className="text-[10px] font-medium text-[#64748B]">
                {isHigh ? 'Top Pick' : isMed ? 'Qualified' : 'Moderate'}
              </span>
            </div>
            <div className="w-full h-1.5 bg-[#E2E8F0] rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full ${
                  isHigh
                    ? 'bg-emerald-500'
                    : isMed
                    ? 'bg-[#2563EB]'
                    : 'bg-amber-500'
                }`}
                style={{ width: `${score}%` }}
              ></div>
            </div>
          </div>
        );
      },
    },
    {
      key: 'pipelineStage',
      label: 'Pipeline Stage',
      sortable: true,
      minWidth: '150px',
      render: (stage, row) => {
        const cfg = getStageBadgeConfig(stage);
        return (
          <div className="flex items-center gap-1.5" data-prevent-row-click>
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border ${cfg.bg} ${cfg.text} ${cfg.border}`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`}></span>
              <span>{stage}</span>
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setCandidateToUpdateStage(row);
              }}
              className="p-1 rounded text-[#64748B] hover:text-[#2563EB] hover:bg-[#EFF6FF] transition-colors"
              title="Update Pipeline Stage"
            >
              <i className="bi bi-pencil-square text-xs"></i>
            </button>
          </div>
        );
      },
    },
    {
      key: 'actions',
      label: 'Actions',
      sortable: false,
      align: 'right',
      minWidth: '100px',
      render: (_, row) => (
        <div
          className="inline-flex items-center justify-end gap-1"
          data-prevent-row-click
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelectCandidate?.(row.id);
            }}
            className="w-7 h-7 inline-flex items-center justify-center rounded-lg text-[#64748B] hover:text-[#2563EB] hover:bg-[#EFF6FF] transition-colors"
            title="View Full Profile & AI Screening"
          >
            <i className="bi bi-eye text-xs"></i>
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setCandidateToRemove(row);
            }}
            className="w-7 h-7 inline-flex items-center justify-center rounded-lg text-[#64748B] hover:text-rose-600 hover:bg-rose-50 transition-colors"
            title="Remove from Talent Pool"
          >
            <i className="bi bi-person-x text-xs"></i>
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
        {selectedPool ? (
          /* VIEW 1: TALENT POOL DETAILS */
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setSelectedPoolId(null)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] hover:text-[#1E40AF] transition-colors"
              >
                <i className="bi bi-arrow-left"></i>
                Back to All Talent Pools
              </button>

              <button
                type="button"
                onClick={() => setIsAddCandidateOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1E40AF] rounded-lg transition-colors shadow-sm"
              >
                <i className="bi bi-person-plus-fill"></i>
                Add Candidate
              </button>
            </div>

            {/* Pool Hero Card */}
            <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-crm-sm p-5 sm:p-6 space-y-5">
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                <div className="space-y-2 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 text-xs font-semibold rounded-md bg-[#EFF6FF] text-[#2563EB] border border-blue-200">
                      {selectedPool.department}
                    </span>
                    <StatusBadge
                      status={selectedPool.status}
                      variant={
                        selectedPool.status === 'Active' ? 'success' : 'neutral'
                      }
                    />
                    <span className="text-xs text-[#64748B] flex items-center gap-1">
                      <i className="bi bi-calendar3 text-[#2563EB]"></i>
                      Created {selectedPool.createdDate}
                    </span>
                  </div>

                  <h1 className="text-xl sm:text-2xl font-bold text-[#1E293B]">
                    {selectedPool.name}
                  </h1>

                  <p className="text-xs sm:text-sm text-[#64748B] max-w-3xl leading-relaxed">
                    {selectedPool.description}
                  </p>
                </div>

                {/* Pool Stats */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 lg:min-w-[400px] shrink-0">
                  <div className="p-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-center">
                    <span className="text-[11px] font-medium text-[#64748B] block">
                      Candidates
                    </span>
                    <span className="text-lg font-bold text-[#1E293B]">
                      {poolCandidates.length}
                    </span>
                  </div>
                  <div className="p-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-center">
                    <span className="text-[11px] font-medium text-[#64748B] block">
                      Ready
                    </span>
                    <span className="text-lg font-bold text-emerald-600">
                      {
                        poolCandidates.filter(
                          (c) => c.pipelineStage === 'Ready for Opportunity'
                        ).length
                      }
                    </span>
                  </div>
                  <div className="p-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-center">
                    <span className="text-[11px] font-medium text-[#64748B] block">
                      Interviewing
                    </span>
                    <span className="text-lg font-bold text-amber-600">
                      {
                        poolCandidates.filter(
                          (c) => c.pipelineStage === 'Interviewing'
                        ).length
                      }
                    </span>
                  </div>
                  <div className="p-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-center">
                    <span className="text-[11px] font-medium text-[#64748B] block">
                      Avg AI Score
                    </span>
                    <span className="text-lg font-bold text-[#2563EB]">
                      {poolCandidates.length > 0
                        ? Math.round(
                            poolCandidates.reduce(
                              (sum, c) => sum + c.aiScore,
                              0
                            ) / poolCandidates.length
                          )
                        : 0}
                      %
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Pool Roster Filters */}
            <div className="bg-white rounded-xl border border-[#E2E8F0] shadow-crm-sm p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#1E293B] uppercase tracking-wider flex items-center gap-1.5">
                  <i className="bi bi-funnel-fill text-[#2563EB]"></i>
                  Filter Candidates in Pool
                </span>

                {(stageFilter !== 'ALL' ||
                  scoreFilter !== 'ALL' ||
                  positionFilter !== 'ALL' ||
                  candidateSearchQuery) && (
                  <button
                    type="button"
                    onClick={() => {
                      setStageFilter('ALL');
                      setScoreFilter('ALL');
                      setPositionFilter('ALL');
                      setCandidateSearchQuery('');
                    }}
                    className="text-xs font-semibold text-[#2563EB] hover:text-[#1E40AF] self-start sm:self-auto"
                  >
                    Reset All Filters
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="relative">
                  <i className="bi bi-search absolute left-3 top-2.5 text-xs text-[#64748B]"></i>
                  <input
                    type="text"
                    value={candidateSearchQuery}
                    onChange={(e) => setCandidateSearchQuery(e.target.value)}
                    placeholder="Search name, email, skills..."
                    className="w-full h-9 pl-8 pr-3 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-[#1E293B] placeholder-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
                  />
                </div>

                <select
                  value={stageFilter}
                  onChange={(e) => setStageFilter(e.target.value)}
                  className="w-full h-9 px-2.5 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-[#1E293B] font-medium focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
                >
                  <option value="ALL">All Pipeline Stages</option>
                  {PIPELINE_STAGES.map((stg) => (
                    <option key={stg} value={stg}>
                      Stage: {stg}
                    </option>
                  ))}
                </select>

                <select
                  value={scoreFilter}
                  onChange={(e) => setScoreFilter(e.target.value)}
                  className="w-full h-9 px-2.5 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-[#1E293B] font-medium focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
                >
                  <option value="ALL">All AI Match Scores</option>
                  <option value="TOP">90%+ Top Match</option>
                  <option value="HIGH">80% - 89% High Match</option>
                  <option value="BELOW">Under 80%</option>
                </select>

                <select
                  value={positionFilter}
                  onChange={(e) => setPositionFilter(e.target.value)}
                  className="w-full h-9 px-2.5 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-[#1E293B] font-medium focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
                >
                  <option value="ALL">All Applied Positions</option>
                  {poolPositions.map((pos) => (
                    <option key={pos} value={pos}>
                      {pos}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Shared DataTable for Pool Candidates */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-[#1E293B] uppercase tracking-wider flex items-center gap-2">
                  <i className="bi bi-people-fill text-[#2563EB]"></i>
                  Pool Candidates ({filteredPoolCandidates.length})
                </h3>
                <span className="text-xs text-[#64748B]">
                  Showing {filteredPoolCandidates.length} of{' '}
                  {poolCandidates.length} pooled candidates
                </span>
              </div>

              <DataTable
                data={filteredPoolCandidates}
                columns={candidateColumns}
                searchable={false}
                pageSize={10}
                pageSizeOptions={[5, 10, 20]}
                onRowClick={(row) => onSelectCandidate?.(row.id)}
                emptyMessage="No candidates match the selected filters in this pool."
                mobileCardRender={(row) => {
                  const stageCfg = getStageBadgeConfig(row.pipelineStage);
                  const initials = row.name
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .slice(0, 2);
                  return (
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-10 h-10 rounded-full bg-[#EFF6FF] border border-blue-200 text-[#2563EB] font-bold text-xs flex items-center justify-center shrink-0">
                            {initials}
                          </div>
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => onSelectCandidate?.(row.id)}
                              className="font-semibold text-sm text-[#1E293B] hover:text-[#2563EB] text-left truncate block max-w-full"
                            >
                              {row.name}
                            </button>
                            <p className="text-xs text-[#64748B] truncate">
                              {row.appliedPosition} &middot; {row.aiScore}%
                            </p>
                          </div>
                        </div>

                        <StatusBadge
                          status={row.status}
                          variant={
                            row.status === 'Shortlisted'
                              ? 'success'
                              : row.status === 'Not Qualified'
                              ? 'danger'
                              : 'warning'
                          }
                          size="sm"
                          dot={false}
                        />
                      </div>

                      <div
                        className="pt-2 border-t border-[#F1F5F9] flex items-center justify-between gap-2"
                        data-prevent-row-click
                      >
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full border ${stageCfg.bg} ${stageCfg.text} ${stageCfg.border}`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${stageCfg.dot}`}
                            ></span>
                            {row.pipelineStage}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setCandidateToUpdateStage(row);
                            }}
                            className="p-1 rounded text-[#64748B] hover:text-[#2563EB] hover:bg-[#EFF6FF]"
                            title="Update Pipeline Stage"
                          >
                            <i className="bi bi-pencil-square text-xs"></i>
                          </button>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectCandidate?.(row.id);
                            }}
                            className="px-2.5 py-1 rounded-lg text-[11px] font-semibold text-[#2563EB] bg-[#EFF6FF] hover:bg-blue-100"
                          >
                            Profile
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setCandidateToRemove(row);
                            }}
                            className="p-1.5 rounded-lg text-[#64748B] hover:text-rose-600 hover:bg-rose-50"
                            title="Remove from Talent Pool"
                          >
                            <i className="bi bi-person-x text-xs"></i>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                }}
              />
            </div>
          </div>
        ) : (
          /* VIEW 2: TALENT POOL DASHBOARD & POOL LIST */
          <div className="space-y-5">
            <CandidatesModuleHeader
              title="Talent Pool"
              subtitle="Manage and organize qualified candidates for future opportunities."
              activeTab={activeTab}
              onNavigateTab={onNavigateTab}
              candidatesCount={allCandidatesList.length}
              poolsCount={pools.length}
              primaryAction={
                <button
                  type="button"
                  onClick={() => setIsCreatePoolOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1E40AF] rounded-lg transition-colors shadow-sm whitespace-nowrap"
                >
                  <i className="bi bi-plus-circle-fill"></i>
                  Create Talent Pool
                </button>
              }
            />

            {/* 4 M1/M2-Style KPI Summary Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 shadow-crm-sm flex items-start justify-between gap-2">
                <div className="space-y-1 min-w-0">
                  <span className="text-xs font-medium text-[#64748B] block truncate">
                    Total Pools
                  </span>
                  <div className="text-2xl font-bold text-[#2563EB]">
                    {summaryMetrics.totalPools}
                  </div>
                  <span className="text-[11px] text-[#64748B] block truncate">
                    Active curated pipelines
                  </span>
                </div>
                <div className="w-9 h-9 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center text-sm shrink-0">
                  <i className="bi bi-folder-fill"></i>
                </div>
              </div>

              <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 shadow-crm-sm flex items-start justify-between gap-2">
                <div className="space-y-1 min-w-0">
                  <span className="text-xs font-medium text-[#64748B] block truncate">
                    Total Candidates
                  </span>
                  <div className="text-2xl font-bold text-[#1E293B]">
                    {summaryMetrics.totalCandidates}
                  </div>
                  <span className="text-[11px] text-[#64748B] block truncate">
                    Enrolled across all pools
                  </span>
                </div>
                <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center text-sm shrink-0">
                  <i className="bi bi-people-fill"></i>
                </div>
              </div>

              <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 shadow-crm-sm flex items-start justify-between gap-2">
                <div className="space-y-1 min-w-0">
                  <span className="text-xs font-medium text-[#64748B] block truncate">
                    Active Pools
                  </span>
                  <div className="text-2xl font-bold text-emerald-700">
                    {summaryMetrics.activePools}
                  </div>
                  <span className="text-[11px] text-[#64748B] block truncate">
                    Accepting matches
                  </span>
                </div>
                <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center text-sm shrink-0">
                  <i className="bi bi-check2-circle"></i>
                </div>
              </div>

              <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 shadow-crm-sm flex items-start justify-between gap-2">
                <div className="space-y-1 min-w-0">
                  <span className="text-xs font-medium text-[#64748B] block truncate">
                    Ready for Opportunity
                  </span>
                  <div className="text-2xl font-bold text-sky-700">
                    {summaryMetrics.readyForOpportunity}
                  </div>
                  <span className="text-[11px] text-[#64748B] block truncate">
                    Pre-vetted &amp; eligible
                  </span>
                </div>
                <div className="w-9 h-9 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center text-sm shrink-0">
                  <i className="bi bi-rocket-takeoff-fill"></i>
                </div>
              </div>
            </div>

            {/* Talent Pool List Card */}
            <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-crm-sm p-4 sm:p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-[#1E293B]">
                    Active Talent Pools ({filteredPools.length})
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Select a pool to view candidates, update pipeline stages, or curate memberships.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative flex-1 sm:flex-initial">
                    <i className="bi bi-search absolute left-3 top-2.5 text-xs text-[#64748B]"></i>
                    <input
                      type="text"
                      value={poolSearchQuery}
                      onChange={(e) => setPoolSearchQuery(e.target.value)}
                      placeholder="Search talent pools..."
                      className="w-full sm:w-52 h-9 pl-8 pr-3 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-[#1E293B] placeholder-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
                    />
                  </div>

                  <select
                    value={departmentFilter}
                    onChange={(e) => setDepartmentFilter(e.target.value)}
                    className="h-9 px-2.5 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-[#1E293B] font-medium focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
                  >
                    <option value="ALL">All Departments</option>
                    {DEPARTMENTS.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                {filteredPools.map((pool) => (
                  <div
                    key={pool.id}
                    className="bg-white rounded-xl border border-[#E2E8F0] hover:border-[#2563EB]/50 hover:shadow-md transition-all p-5 flex flex-col justify-between space-y-4 group"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2.5 py-0.5 text-[11px] font-semibold bg-[#EFF6FF] text-[#2563EB] rounded-md border border-blue-200">
                          {pool.department}
                        </span>
                        <StatusBadge
                          status={pool.status}
                          variant={
                            pool.status === 'Active' ? 'success' : 'neutral'
                          }
                        />
                      </div>

                      <div>
                        <h3 className="text-base font-bold text-[#1E293B] group-hover:text-[#2563EB] transition-colors">
                          {pool.name}
                        </h3>
                        <p className="text-xs text-[#64748B] mt-1 line-clamp-2 leading-relaxed">
                          {pool.description}
                        </p>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[#F1F5F9] flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-3 text-[#64748B] min-w-0">
                        <span className="inline-flex items-center gap-1 font-semibold text-[#1E293B] whitespace-nowrap">
                          <i className="bi bi-people-fill text-[#2563EB]"></i>
                          {pool.members.length}{' '}
                          {pool.members.length === 1 ? 'Candidate' : 'Candidates'}
                        </span>
                        <span className="hidden sm:inline">&bull;</span>
                        <span className="hidden sm:inline-flex items-center gap-1 whitespace-nowrap">
                          <i className="bi bi-calendar3"></i>
                          {pool.createdDate}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => setSelectedPoolId(pool.id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#2563EB] text-white hover:bg-[#1E40AF] transition-colors shadow-2xs"
                        >
                          <i className="bi bi-eye"></i>
                          View
                        </button>
                        <button
                          type="button"
                          onClick={() => setPoolToDelete(pool)}
                          className="p-1.5 rounded-lg text-[#64748B] hover:text-rose-600 hover:bg-rose-50 transition-colors"
                          title="Delete Talent Pool"
                        >
                          <i className="bi bi-trash"></i>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}

                {filteredPools.length === 0 && (
                  <div className="col-span-full py-12 text-center bg-[#F8FAFC] rounded-xl border border-dashed border-[#E2E8F0]">
                    <div className="w-12 h-12 rounded-full bg-white border border-[#E2E8F0] flex items-center justify-center text-[#64748B] text-xl mx-auto mb-2">
                      <i className="bi bi-folder-x"></i>
                    </div>
                    <p className="text-sm font-semibold text-[#1E293B]">
                      No talent pools found
                    </p>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      Try adjusting your search criteria or create a new talent pool.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* MODAL 1: CREATE TALENT POOL */}
      {isCreatePoolOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E293B]/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-2xl max-w-lg w-full p-6 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center font-bold">
                  <i className="bi bi-folder-plus"></i>
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#1E293B]">
                    Create Talent Pool
                  </h3>
                  <p className="text-[11px] text-[#64748B]">
                    Organize qualified candidates into focused pipelines.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsCreatePoolOpen(false)}
                className="text-[#64748B] hover:text-[#1E293B] p-1 rounded-lg"
              >
                <i className="bi bi-x-lg text-sm"></i>
              </button>
            </div>

            <form onSubmit={handleCreatePool} className="space-y-4 text-xs">
              <div className="space-y-1">
                <label className="font-semibold text-[#1E293B] block">
                  Pool Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  name="poolName"
                  required
                  placeholder="e.g. Distributed Systems Architects"
                  className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-[#1E293B] placeholder-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-[#1E293B] block">
                  Department <span className="text-rose-500">*</span>
                </label>
                <select
                  name="department"
                  defaultValue="Engineering"
                  className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-[#1E293B] font-medium focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
                >
                  {DEPARTMENTS.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-[#1E293B] block">
                  Created Date
                </label>
                <input
                  type="date"
                  name="createdDate"
                  defaultValue={new Date().toISOString().split('T')[0]}
                  className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-[#1E293B] font-medium focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-[#1E293B] block">
                  Description
                </label>
                <textarea
                  name="description"
                  rows={3}
                  placeholder="Describe target requirements, criteria, or strategic purpose for this pool..."
                  className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-[#1E293B] placeholder-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
                ></textarea>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
                <button
                  type="button"
                  onClick={() => setIsCreatePoolOpen(false)}
                  className="px-4 py-2 font-semibold text-[#64748B] hover:text-[#1E293B] hover:bg-[#F8FAFC] rounded-lg border border-[#E2E8F0]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 font-semibold text-white bg-[#2563EB] hover:bg-[#1E40AF] rounded-lg shadow-sm"
                >
                  Save Talent Pool
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: ADD CANDIDATE TO POOL */}
      {isAddCandidateOpen && selectedPool && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E293B]/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-2xl max-w-lg w-full p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center font-bold">
                  <i className="bi bi-person-plus"></i>
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#1E293B]">
                    Add Candidate to &quot;{selectedPool.name}&quot;
                  </h3>
                  <p className="text-[11px] text-[#64748B]">
                    Select qualified candidates from the database to enroll.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddCandidateOpen(false)}
                className="text-[#64748B] hover:text-[#1E293B] p-1 rounded-lg"
              >
                <i className="bi bi-x-lg text-sm"></i>
              </button>
            </div>

            <form
              onSubmit={handleAddCandidateToPool}
              className="space-y-4 text-xs"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <label className="font-semibold text-[#1E293B] block">
                      Select Candidates <span className="text-rose-500">*</span>
                    </label>
                    <span className="px-2 py-0.5 text-[10px] font-bold bg-[#EFF6FF] text-[#2563EB] rounded-full">
                      {availableCandidatesToAdd.length} eligible
                    </span>
                  </div>

                  {availableCandidatesToAdd.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        if (
                          selectedCandidateIds.length ===
                          availableCandidatesToAdd.length
                        ) {
                          setSelectedCandidateIds([]);
                        } else {
                          setSelectedCandidateIds(
                            availableCandidatesToAdd.map((c) => c.id)
                          );
                        }
                      }}
                      className="text-[11px] font-semibold text-[#2563EB] hover:text-[#1E40AF]"
                    >
                      {selectedCandidateIds.length ===
                      availableCandidatesToAdd.length
                        ? 'Deselect All'
                        : `Select All (${availableCandidatesToAdd.length})`}
                    </button>
                  )}
                </div>

                <div className="relative">
                  <i className="bi bi-search absolute left-2.5 top-2 text-[11px] text-[#64748B]"></i>
                  <input
                    type="text"
                    value={modalCandidateSearch}
                    onChange={(e) => setModalCandidateSearch(e.target.value)}
                    placeholder="Search candidate name, position, or skills..."
                    className="w-full pl-7 pr-3 py-1.5 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-[#1E293B] focus:outline-none focus:border-[#2563EB]"
                  />
                </div>

                <div className="max-h-72 overflow-y-auto border border-[#E2E8F0] rounded-xl divide-y divide-[#E2E8F0] bg-[#F8FAFC]/40">
                  {availableCandidatesToAdd.map((cand) => {
                    const isSelected = selectedCandidateIds.includes(cand.id);
                    return (
                      <label
                        key={cand.id}
                        className={`flex items-center justify-between p-3 cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-blue-50/80 border-l-4 border-l-[#2563EB]'
                            : 'hover:bg-white bg-white/70'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <input
                            type="checkbox"
                            name="candidateSelect"
                            value={cand.id}
                            checked={isSelected}
                            onChange={() => toggleSelectCandidate(cand.id)}
                            className="w-4 h-4 rounded text-[#2563EB] border-[#E2E8F0] focus:ring-[#2563EB] cursor-pointer shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-[#1E293B] truncate">
                                {cand.name}
                              </span>
                              <span className="text-[10px] font-medium text-[#64748B] bg-[#F8FAFC] px-1.5 py-0.2 rounded border border-[#E2E8F0] shrink-0">
                                {cand.id}
                              </span>
                            </div>
                            <span className="text-[11px] text-[#64748B] truncate block">
                              {cand.appliedPosition} • {cand.experience}
                            </span>
                          </div>
                        </div>

                        <div className="text-right shrink-0 ml-2">
                          <span className="font-bold text-[#2563EB] text-xs block">
                            {cand.aiScore}% Match
                          </span>
                          <span className="text-[10px] text-[#64748B]">
                            {cand.status}
                          </span>
                        </div>
                      </label>
                    );
                  })}

                  {availableCandidatesToAdd.length === 0 && (
                    <div className="p-6 text-center text-xs text-[#64748B] space-y-1">
                      <i className="bi bi-check2-all text-emerald-500 text-lg block"></i>
                      <p className="font-semibold text-[#1E293B]">
                        All candidates enrolled
                      </p>
                      <p className="text-[11px]">
                        All available candidates from the database are currently enrolled in this talent pool.
                      </p>
                    </div>
                  )}
                </div>

                {selectedCandidateIds.length > 0 && (
                  <div className="flex items-center justify-between text-[11px] text-[#2563EB] font-medium px-1">
                    <span>
                      {selectedCandidateIds.length} candidate
                      {selectedCandidateIds.length > 1 ? 's' : ''} selected
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedCandidateIds([])}
                      className="text-[#64748B] hover:text-[#1E293B] underline"
                    >
                      Clear selection
                    </button>
                  </div>
                )}
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-[#1E293B] block">
                  Assign Pipeline Stage
                </label>
                <select
                  value={candidateToAddStage}
                  onChange={(e) => setCandidateToAddStage(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-[#1E293B] font-medium focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
                >
                  {PIPELINE_STAGES.map((stg) => (
                    <option key={stg} value={stg}>
                      {stg}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
                <button
                  type="button"
                  onClick={() => setIsAddCandidateOpen(false)}
                  className="px-4 py-2 font-semibold text-[#64748B] hover:text-[#1E293B] hover:bg-[#F8FAFC] rounded-lg border border-[#E2E8F0]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={selectedCandidateIds.length === 0}
                  className="px-4 py-2 font-semibold text-white bg-[#2563EB] hover:bg-[#1E40AF] disabled:opacity-50 disabled:cursor-not-allowed rounded-lg shadow-sm"
                >
                  {selectedCandidateIds.length > 1
                    ? `Add ${selectedCandidateIds.length} Candidates to Pool`
                    : 'Add to Pool'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: UPDATE PIPELINE STAGE */}
      {candidateToUpdateStage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E293B]/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-2xl max-w-sm w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[#E2E8F0]">
              <h3 className="text-sm font-bold text-[#1E293B]">
                Update Pipeline Stage
              </h3>
              <button
                type="button"
                onClick={() => setCandidateToUpdateStage(null)}
                className="text-[#64748B] hover:text-[#1E293B]"
              >
                <i className="bi bi-x-lg text-sm"></i>
              </button>
            </div>

            <p className="text-xs text-[#64748B]">
              Update progression stage for{' '}
              <span className="font-semibold text-[#1E293B]">
                {candidateToUpdateStage.name}
              </span>{' '}
              in this talent pool:
            </p>

            <div className="space-y-2 text-xs">
              {PIPELINE_STAGES.map((stg) => {
                const cfg = getStageBadgeConfig(stg);
                const isCurrent = candidateToUpdateStage.pipelineStage === stg;
                return (
                  <button
                    key={stg}
                    type="button"
                    onClick={() => handleUpdateCandidateStage(stg)}
                    className={`w-full flex items-center justify-between p-2.5 rounded-lg border transition-all text-left ${
                      isCurrent
                        ? `${cfg.bg} ${cfg.border} font-bold text-[#1E293B]`
                        : 'border-[#E2E8F0] hover:bg-[#F8FAFC] text-[#64748B]'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span
                        className={`w-2 h-2 rounded-full ${cfg.dot}`}
                      ></span>
                      <span className={isCurrent ? cfg.text : 'text-[#1E293B]'}>
                        {stg}
                      </span>
                    </span>
                    {isCurrent && (
                      <i className="bi bi-check-lg text-emerald-600 font-bold"></i>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setCandidateToUpdateStage(null)}
                className="px-3 py-1.5 text-xs font-semibold text-[#64748B] hover:text-[#1E293B] border border-[#E2E8F0] rounded-lg"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: CONFIRM REMOVE CANDIDATE FROM POOL */}
      {candidateToRemove && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E293B]/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-2xl max-w-sm w-full p-6 space-y-4">
            <div className="w-10 h-10 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto text-xl">
              <i className="bi bi-person-x"></i>
            </div>
            <div className="text-center space-y-1">
              <h3 className="text-sm font-bold text-[#1E293B]">
                Remove from Talent Pool?
              </h3>
              <p className="text-xs text-[#64748B]">
                Are you sure you want to remove{' '}
                <span className="font-semibold text-[#1E293B]">
                  {candidateToRemove.name}
                </span>{' '}
                from &quot;{selectedPool?.name}&quot;?
              </p>
            </div>
            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCandidateToRemove(null)}
                className="px-4 py-2 text-xs font-semibold text-[#64748B] hover:bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmRemoveCandidate}
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-sm"
              >
                Remove
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 5: CONFIRM DELETE TALENT POOL */}
      {poolToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E293B]/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-2xl max-w-sm w-full p-6 space-y-4">
            <div className="w-10 h-10 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto text-xl">
              <i className="bi bi-trash"></i>
            </div>
            <div className="text-center space-y-1">
              <h3 className="text-sm font-bold text-[#1E293B]">
                Delete Talent Pool?
              </h3>
              <p className="text-xs text-[#64748B]">
                Are you sure you want to delete{' '}
                <span className="font-semibold text-[#1E293B]">
                  &quot;{poolToDelete.name}&quot;
                </span>
                ? This action will remove the pool and unenroll all candidates.
              </p>
            </div>
            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPoolToDelete(null)}
                className="px-4 py-2 text-xs font-semibold text-[#64748B] hover:bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeletePool}
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-sm"
              >
                Delete Pool
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
