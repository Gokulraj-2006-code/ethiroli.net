import { useState } from 'react';
import { useManagerPortal } from '../context/useManagerPortal';
import { TeamSummaryCards } from '../components/team/TeamSummaryCards';
import { TeamFilters } from '../components/team/TeamFilters';
import { TeamTable } from '../components/team/TeamTable';
import { TeamCard } from '../components/team/TeamCard';
import { TeamMemberDetailsModal } from '../components/team/TeamMemberDetailsModal';
import { AddTeamMemberInfoModal } from '../components/team/AddTeamMemberInfoModal';
import { getMemberWorkload } from '../services/teamService';
import '../styles/cmp-tokens.css';
import './TeamMembersPage.css';

export function TeamMembersPage() {
  const { members, features, projects, loading, error, refreshPortalData } = useManagerPortal();
  const [search, setSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [viewingMemberId, setViewingMemberId] = useState(null);
  const [showAddInfo, setShowAddInfo] = useState(false);

  const workloads = new Map(
    members.map((m) => [
      m.id,
      getMemberWorkload(m, features, projects),
    ])
  );

  const totalAssignedFeatures = features.length;

  const trimmedSearch = search.trim().toLowerCase();
  const filteredMembers = members.filter((m) => {
    const matchSearch =
      trimmedSearch === '' ||
      m.name.toLowerCase().includes(trimmedSearch) ||
      (m.employeeCode || '').toLowerCase().includes(trimmedSearch) ||
      (m.email || '').toLowerCase().includes(trimmedSearch) ||
      (m.designation || '').toLowerCase().includes(trimmedSearch) ||
      (m.branchName || '').toLowerCase().includes(trimmedSearch);
    const matchDept = departmentFilter === 'All' || m.department === departmentFilter;
    const matchStatus = statusFilter === 'All' || m.status === statusFilter;
    return matchSearch && matchDept && matchStatus;
  });

  const viewingMember = viewingMemberId
    ? members.find((m) => m.id === viewingMemberId) ?? null
    : null;

  function handleClearFilters() {
    setSearch('');
    setDepartmentFilter('All');
    setStatusFilter('All');
  }

  return (
    <div className="cmp-portal-scope">
      <div className="tm-page">
        <header className="tm-page__header">
          <div className="tm-page__header-text">
            <nav className="tm-page__breadcrumb" aria-label="Breadcrumb">
              <span>Home</span>
              <span className="tm-page__breadcrumb-sep" aria-hidden="true">/</span>
              <span className="tm-page__breadcrumb-current" aria-current="page">Team Members</span>
            </nav>
            <h1 className="tm-page__title">Team Members</h1>
            <p className="tm-page__subtitle">
              View HR-registered employees in your authorized scope and track their assigned task workloads.
            </p>
          </div>
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <button
              type="button"
              className="btn btn-outline-primary"
              onClick={() => refreshPortalData()}
            >
              Refresh
            </button>
            <button
              type="button"
              className="tm-page__add-btn"
              onClick={() => setShowAddInfo(true)}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
              Add Team Member
            </button>
          </div>
        </header>

        {error && (
          <div className="alert alert-danger d-flex justify-content-between align-items-center" role="alert">
            <span>{error}</span>
            <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => refreshPortalData()}>
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="p-4 text-secondary" role="status">Loading team members…</div>
        ) : members.length === 0 ? (
          <div className="card shadow-sm">
            <div className="card-body text-center py-5" role="status">
              <p className="mb-3 text-secondary">
                No team members have been added yet. Team members will appear here once HR adds employees.
              </p>
              <button
                type="button"
                className="btn btn-outline-primary"
                onClick={() => setShowAddInfo(true)}
              >
                Add Team Member
              </button>
            </div>
          </div>
        ) : (
          <>
            <TeamSummaryCards
              members={members}
              totalAssignedFeatures={totalAssignedFeatures}
            />

            <TeamFilters
              search={search}
              departmentFilter={departmentFilter}
              statusFilter={statusFilter}
              onSearchChange={setSearch}
              onDepartmentChange={setDepartmentFilter}
              onStatusChange={setStatusFilter}
              onClearFilters={handleClearFilters}
            />

            <p className="tm-page__count" role="status" aria-live="polite">
              Showing <strong>{filteredMembers.length}</strong> of <strong>{members.length}</strong> team members
              <span className="tm-page__sample-badge">Live HR data</span>
            </p>

            {/* Desktop Table */}
            <div className="tm-page__table-view">
              <TeamTable
                members={filteredMembers}
                workloads={workloads}
                onViewDetails={(m) => setViewingMemberId(m.id)}
              />
            </div>

            {/* Mobile Cards */}
            {filteredMembers.length > 0 ? (
              <ul className="tm-page__card-grid" role="list">
                {filteredMembers.map((member) => (
                  <li key={member.id}>
                    <TeamCard
                      member={member}
                      workload={workloads.get(member.id)}
                      onViewDetails={(m) => setViewingMemberId(m.id)}
                    />
                  </li>
                ))}
              </ul>
            ) : (
              <div className="tm-page__card-empty" role="status">
                <p>No team members match your filters.</p>
              </div>
            )}
          </>
        )}
      </div>

      {viewingMember && (
        <TeamMemberDetailsModal
          member={viewingMember}
          workload={workloads.get(viewingMember.id)}
          onClose={() => setViewingMemberId(null)}
        />
      )}

      {showAddInfo && (
        <AddTeamMemberInfoModal
          onRefresh={() => refreshPortalData()}
          onClose={() => setShowAddInfo(false)}
        />
      )}
    </div>
  );
}

export default TeamMembersPage;
