import React, { useState, useEffect, useMemo } from 'react';
import { StatusBadge } from '../../components/shared/DataTable';

const TIMELINE_FILTERS = [
  { key: 'ALL', label: 'All Events' },
  { key: 'AI_EVALUATION', label: 'AI Eval' },
  { key: 'INTERVIEW', label: 'Interviews' },
  { key: 'STATUS', label: 'Status' },
  { key: 'NOTE', label: 'Notes' },
];

/**
 * CandidateTimeline
 * Left-column chronological recruitment timeline matching the M3 Candidate Profile reference:
 * solid blue circular step nodes, right-aligned status pills, stage milestone summary,
 * event filtering, and manual recruiter notes.
 */
export default function CandidateTimeline({
  initialEvents = [],
  candidateName = 'Candidate',
  onAddNote,
}) {
  const [events, setEvents] = useState(initialEvents);
  const [isAddingNote, setIsAddingNote] = useState(false);
  const [newNote, setNewNote] = useState('');
  const [eventFilter, setEventFilter] = useState('ALL');

  useEffect(() => {
    setEvents(initialEvents);
  }, [initialEvents]);

  const stageSummary = useMemo(() => {
    const types = new Set((events || []).map((e) => e.type));
    return [
      {
        key: 'APPLICATION_SUBMITTED',
        label: 'Applied',
        reached: types.has('APPLICATION_SUBMITTED'),
      },
      {
        key: 'RESUME_SCREENING',
        label: 'Screened',
        reached: types.has('RESUME_SCREENING'),
      },
      {
        key: 'AI_EVALUATION',
        label: 'AI Eval',
        reached: types.has('AI_EVALUATION'),
      },
      {
        key: 'INTERVIEW',
        label: 'Interview',
        reached: types.has('INTERVIEW'),
      },
      {
        key: 'STATUS',
        label: 'Decision',
        reached: types.has('STATUS_UPDATE'),
      },
    ];
  }, [events]);

  const filteredEvents = useMemo(() => {
    if (!events) return [];
    if (eventFilter === 'ALL') return events;
    if (eventFilter === 'STATUS') {
      return events.filter((evt) => evt.type === 'STATUS_UPDATE');
    }
    return events.filter((evt) => evt.type === eventFilter);
  }, [events, eventFilter]);

  const handleAddNote = (e) => {
    e.preventDefault();
    if (!newNote.trim()) return;

    const newEvent = {
      id: `EVT-${Date.now()}`,
      type: 'NOTE',
      title: 'Recruiter Note Added',
      date: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
      time: new Date().toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
      }),
      author: 'Current Recruiter (Manual Note)',
      description: newNote.trim(),
      badgeVariant: 'neutral',
      icon: 'bi-chat-left-text',
    };

    const updatedEvents = [newEvent, ...events];
    setEvents(updatedEvents);
    onAddNote?.(updatedEvents, newEvent);
    setNewNote('');
    setIsAddingNote(false);
    setEventFilter('ALL');
  };

  return (
    <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-crm-sm p-5 sm:p-6 font-sans space-y-4">
      <div className="flex items-start sm:items-center justify-between gap-3 pb-3.5 border-b border-[#F1F5F9]">
        <div>
          <h3 className="text-base font-bold text-[#1E293B]">
            Candidate Activity Timeline
          </h3>
          <p className="text-xs text-[#64748B] mt-0.5">
            Chronological recruitment events, manual notes, and status updates (Demo log)
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsAddingNote((prev) => !prev)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#E2E8F0] bg-white text-[#1E293B] hover:bg-[#F8FAFC] transition-colors shrink-0"
        >
          <i className="bi bi-pencil-square text-[#2563EB]"></i>
          {isAddingNote ? 'Cancel' : 'Add Note'}
        </button>
      </div>

      {/* Stage Milestones Summary */}
      <div
        className="grid grid-cols-5 gap-1.5 p-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]"
        data-testid="timeline-stage-summary"
      >
        {stageSummary.map((stage) => (
          <div key={stage.key} className="text-center space-y-1">
            <div
              className={`h-1.5 rounded-full ${
                stage.reached ? 'bg-[#2563EB]' : 'bg-[#E2E8F0]'
              }`}
            ></div>
            <span
              className={`block text-[10px] font-semibold truncate ${
                stage.reached ? 'text-[#1E293B]' : 'text-[#94A3B8]'
              }`}
            >
              {stage.label}
            </span>
          </div>
        ))}
      </div>

      {/* Event Type Filter Pills */}
      <div className="flex items-center gap-1.5 flex-wrap">
        {TIMELINE_FILTERS.map((filter) => (
          <button
            key={filter.key}
            type="button"
            onClick={() => setEventFilter(filter.key)}
            className={`px-2.5 py-1 text-[11px] font-semibold rounded-full border transition-colors ${
              eventFilter === filter.key
                ? 'bg-[#2563EB] text-white border-[#2563EB]'
                : 'bg-[#F8FAFC] text-[#64748B] border-[#E2E8F0] hover:text-[#1E293B]'
            }`}
          >
            {filter.label}
          </button>
        ))}
        <span className="ml-auto text-[11px] text-[#64748B] font-medium">
          {filteredEvents.length} {filteredEvents.length === 1 ? 'event' : 'events'}
        </span>
      </div>

      {/* Add Quick Note Form */}
      {isAddingNote && (
        <form
          onSubmit={handleAddNote}
          className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-2.5"
        >
          <label className="block text-xs font-semibold text-[#1E293B]">
            Add Recruiter Note / Screening Update (Local Session Only)
          </label>
          <textarea
            required
            rows={2}
            value={newNote}
            onChange={(e) => setNewNote(e.target.value)}
            placeholder={`Add screening notes or observations for ${candidateName}...`}
            className="w-full p-2.5 text-xs bg-white border border-[#E2E8F0] rounded-lg text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsAddingNote(false)}
              className="px-3 py-1 text-xs font-medium text-[#64748B] hover:text-[#1E293B]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-3.5 py-1 text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1E40AF] rounded-lg shadow-sm transition-colors"
            >
              Post Note
            </button>
          </div>
        </form>
      )}

      {/* Vertical Stepper Timeline Feed */}
      <div className="relative pl-9 space-y-4 before:absolute before:left-[13px] before:top-3 before:bottom-3 before:w-0.5 before:bg-[#E2E8F0]">
        {filteredEvents && filteredEvents.length > 0 ? (
          filteredEvents.map((evt, idx) => (
            <div key={evt.id || idx} className="relative group">
              {/* Step Circular Check Node */}
              <div className="absolute -left-9 top-0.5 w-7 h-7 rounded-full bg-[#2563EB] text-white flex items-center justify-center text-xs shadow-sm ring-4 ring-white">
                <i className={`bi ${evt.icon || 'bi-check2'}`}></i>
              </div>

              {/* Event Content Row */}
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/70 hover:bg-[#F8FAFC] p-3.5 transition-colors space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-semibold text-[#1E293B]">
                      {evt.title}
                    </div>
                    <div className="text-[11px] text-[#64748B] mt-0.5">
                      {evt.date} &bull; {evt.time}
                    </div>
                  </div>
                  {evt.badgeVariant && (
                    <StatusBadge
                      status={evt.type ? evt.type.replace(/_/g, ' ') : 'Event'}
                      variant={evt.badgeVariant}
                      size="sm"
                      dot={false}
                    />
                  )}
                </div>

                <p className="text-xs text-[#475569] leading-relaxed">
                  {evt.description}
                </p>

                {evt.author && (
                  <div className="pt-1.5 border-t border-[#E2E8F0]/70 flex items-center gap-1.5 text-[11px] text-[#64748B]">
                    <i className="bi bi-person-badge"></i>
                    <span>{evt.author}</span>
                  </div>
                )}
              </div>
            </div>
          ))
        ) : (
          <div className="text-center py-6 text-xs text-[#64748B]">
            {eventFilter === 'ALL'
              ? 'No timeline events recorded yet.'
              : 'No events match this filter.'}
          </div>
        )}
      </div>
    </div>
  );
}
