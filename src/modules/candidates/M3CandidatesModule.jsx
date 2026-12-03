import { useState } from 'react'
import CandidateDatabasePage from './CandidateDatabasePage'
import CandidateProfilePage from './CandidateProfilePage'
import TalentPoolPage from './TalentPoolPage'
import { mockCandidates, getCandidateById } from './candidateData'
import { initialTalentPools } from './talentPoolData'

export default function M3CandidatesModule() {
  const [activeTab, setActiveTab] = useState('database')
  const [selectedCandidateId, setSelectedCandidateId] = useState(null)
  const [returnTab, setReturnTab] = useState('database')
  const [candidates, setCandidates] = useState(mockCandidates)
  const [pools, setPools] = useState(initialTalentPools)
  const selectCandidate = (id, candidate) => {
    setReturnTab(activeTab); setSelectedCandidateId(id)
    if (candidate && !candidates.some((c) => c.id === id)) setCandidates((prev) => [candidate, ...prev])
  }
  if (selectedCandidateId) {
    const candidate = candidates.find((c) => c.id === selectedCandidateId) || getCandidateById(selectedCandidateId, candidates)
    return <CandidateProfilePage candidateId={selectedCandidateId} candidate={candidate} candidates={candidates} returnTab={returnTab} onBack={() => { setSelectedCandidateId(null); setActiveTab(returnTab) }} onNavigateTab={(tab) => { setSelectedCandidateId(null); setActiveTab(tab) }} onSelectCandidate={(id) => setSelectedCandidateId(id)} onTimelineUpdate={(id, timeline) => setCandidates((prev) => prev.map((c) => c.id === id ? { ...c, timeline } : c))} />
  }
  if (activeTab === 'talent-pool') return <TalentPoolPage candidates={candidates} pools={pools} onPoolsChange={setPools} onSelectCandidate={selectCandidate} onNavigateTab={setActiveTab} activeTab="talent-pool" />
  return <CandidateDatabasePage candidates={candidates} onCandidatesChange={setCandidates} pools={pools} poolsCount={pools.length} onSelectCandidate={selectCandidate} onNavigateTab={setActiveTab} activeTab="database" />
}
