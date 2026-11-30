// Team helper utilities backed by live HR/Organization directory and task data.

export const DEPARTMENTS = [
  'Technical',
  'Social Media',
  'Content Creator',
  'Marketing',
];

export function getInitials(name) {
  if (!name) return '?';
  const parts = String(name).trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function getMemberWorkload(member, features = [], projects = []) {
  const memberId = typeof member === 'object' ? member?.id : null;
  const memberName = typeof member === 'object' ? member?.name : member;
  const projectMap = new Map(projects.map((p) => [p.id, p.name]));

  const assigned = features
    .filter((f) => {
      if (memberId && (f.assignedTo === memberId || f.raw?.assigned_to === memberId)) {
        return true;
      }
      return Boolean(
        memberName &&
        f.owner &&
        f.owner.toLowerCase() === String(memberName).trim().toLowerCase()
      );
    })
    .map((f) => ({
      ...f,
      projectName: f.raw?.project_name || projectMap.get(f.projectId) || 'General',
    }));

  const totalAssigned = assigned.length;
  const completedCount = assigned.filter((f) => f.status === 'COMPLETED').length;
  const inProgressCount = assigned.filter((f) => f.status === 'IN_PROGRESS' || f.status === 'REJECTED').length;
  const pendingReviewCount = assigned.filter((f) => f.status === 'SUBMITTED_FOR_REVIEW').length;

  const overallProgress =
    totalAssigned > 0
      ? Math.round(assigned.reduce((sum, f) => sum + (Number(f.progress) || 0), 0) / totalAssigned)
      : 0;

  return {
    assignedFeatures: assigned,
    totalAssigned,
    completedCount,
    inProgressCount,
    pendingReviewCount,
    overallProgress,
  };
}
