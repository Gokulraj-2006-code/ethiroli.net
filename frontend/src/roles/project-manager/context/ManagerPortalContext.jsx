import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ManagerPortalContext } from './useManagerPortal.js';
import managerPortalApi from '../services/managerPortalApi.js';
import { SAMPLE_MODULES, createModule, updateModule } from '../services/moduleService.js';

const PROJECT_STATUS_MAP = {
  AWAITING_MANAGER_ACCEPTANCE: 'Awaiting Acceptance',
  PLANNED: 'Planning',
  ASSIGNED: 'Planning',
  ACTIVE: 'In Progress',
  IN_PROGRESS: 'In Progress',
  ON_HOLD: 'On Hold',
  UNDER_REVIEW: 'In Progress',
  READY_FOR_DELIVERY: 'In Progress',
  DELIVERY_SUBMITTED: 'In Progress',
  AWAITING_ADMIN_CONFIRMATION: 'In Progress',
  COMPLETED: 'Completed',
  CANCELLED: 'On Hold',
};

const PRIORITY_LABEL_MAP = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
  CRITICAL: 'Critical',
};

function mapBackendProject(row) {
  return {
    id: row.id,
    name: row.name || 'Untitled Project',
    description: row.description || '',
    clientName: row.client_name || row.client_record_name || '',
    manager: row.manager_name || 'Assigned Manager',
    startDate: row.start_date ? String(row.start_date).slice(0, 10) : '',
    dueDate: (row.expected_end_date || row.due_date)
      ? String(row.expected_end_date || row.due_date).slice(0, 10)
      : '',
    priority: PRIORITY_LABEL_MAP[String(row.priority || 'MEDIUM').toUpperCase()] || 'Medium',
    status: PROJECT_STATUS_MAP[String(row.status || 'ACTIVE').toUpperCase()] || 'In Progress',
    progress: Math.round(Number(row.progress_percent ?? 0)),
    moduleCount: Number(row.module_count ?? 0),
    assignedEmployeeCount: Number(row.assigned_employee_count ?? 0),
    raw: row,
  };
}

function mapOrgPerson(row) {
  const isActive = row.is_active === 1 || row.is_active === true || row.account_status === 'ACTIVE';
  return {
    id: row.user_id,
    profileId: row.profile_id || null,
    employeeCode: row.employee_code || '—',
    name: row.full_name || 'Team member',
    email: row.email || '',
    designation: row.sub_role || row.employment_type || row.role || 'Employee',
    department: row.department_name || row.department || 'General',
    branchName: row.branch_name || '—',
    branchId: row.branch_id || null,
    employmentType: row.employment_type || 'Employee',
    role: row.role,
    status: isActive ? 'Active' : 'Inactive',
  };
}

function mapAssignablePerson(row) {
  return {
    id: row.id,
    profileId: null,
    employeeCode: '—',
    name: row.full_name || row.email || 'Team member',
    email: row.email || '',
    designation: row.designation || row.role || 'Employee',
    department: row.department || 'General',
    branchName: '—',
    branchId: row.branch_id || null,
    employmentType: row.role === 'INTERN' ? 'Intern' : 'Employee',
    role: row.role,
    status: 'Active',
  };
}

export function ManagerPortalProvider({ children }) {
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [members, setMembers] = useState([]);
  const [modules, setModules] = useState(SAMPLE_MODULES);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refreshPortalData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const [projectRows, directoryRows, assignableRows, taskRows] = await Promise.all([
        managerPortalApi.getCompanyProjects(),
        managerPortalApi.getOrgDirectory().catch(() => []),
        managerPortalApi.getAssignableStaff().catch(() => []),
        managerPortalApi.getTasks(),
      ]);
      setProjects((Array.isArray(projectRows) ? projectRows : []).map(mapBackendProject));
      const dirList = Array.isArray(directoryRows) ? directoryRows : [];
      const staffList = Array.isArray(assignableRows) ? assignableRows : [];
      const mergedById = new Map();
      for (const s of staffList) {
        const mapped = mapAssignablePerson(s);
        if (mapped.id) mergedById.set(mapped.id, { ...mapped, inManagerScope: false });
      }
      for (const d of dirList) {
        const mapped = mapOrgPerson(d);
        if (mapped.id) {
          mergedById.set(mapped.id, { ...(mergedById.get(mapped.id) || {}), ...mapped, inManagerScope: true });
        }
      }
      setMembers(Array.from(mergedById.values()));
      setTasks(Array.isArray(taskRows) ? taskRows : []);
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Unable to load Manager Portal data.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshPortalData();
  }, [refreshPortalData]);

  useEffect(() => {
    const handleRealtimeRefresh = () => {
      refreshPortalData(true);
    };
    window.addEventListener('ethiroli:task-event', handleRealtimeRefresh);
    window.addEventListener('ethiroli:socket-reconnected', handleRealtimeRefresh);
    return () => {
      window.removeEventListener('ethiroli:task-event', handleRealtimeRefresh);
      window.removeEventListener('ethiroli:socket-reconnected', handleRealtimeRefresh);
    };
  }, [refreshPortalData]);

  // Map backend tasks to the feature-like shape expected by analytics/workload helpers
  const features = useMemo(() => tasks.map((t) => ({
    id: t.id,
    projectId: t.project_id || 'unassigned-project',
    name: t.feature_name || t.description,
    description: t.description,
    owner: t.assigned_to_name || 'Unassigned',
    assignedTo: t.assigned_to,
    startDate: t.started_at ? String(t.started_at).slice(0, 10) : (t.created_at ? String(t.created_at).slice(0, 10) : ''),
    dueDate: t.due_date ? String(t.due_date).slice(0, 10) : '',
    priority: PRIORITY_LABEL_MAP[String(t.priority || 'MEDIUM').toUpperCase()] || 'Medium',
    status: t.status === 'UNDER_REVIEW'
      ? 'SUBMITTED_FOR_REVIEW'
      : t.status === 'PENDING'
        ? 'PLANNING'
        : (t.status === 'IN_PROGRESS' && Number(t.rejection_count || 0) > 0)
          ? 'REJECTED'
          : t.status,
    reviewStatus: t.status === 'COMPLETED'
      ? 'APPROVED'
      : t.status === 'UNDER_REVIEW'
        ? 'SUBMITTED_FOR_REVIEW'
        : Number(t.rejection_count || 0) > 0
          ? 'REJECTED'
          : 'NOT_SUBMITTED',
    progress: Math.round(Number(t.progress_percent ?? 0)),
    lastUpdated: t.updated_at ? String(t.updated_at).slice(0, 10) : '',
    reviewHistory: t.reviewed_at
      ? [{
          id: `rev-${t.id}`,
          decision: t.status === 'COMPLETED' ? 'APPROVED' : 'REJECTED',
          reviewer: t.reviewed_by_name || 'Manager',
          feedback: t.review_note || '',
          date: String(t.reviewed_at).slice(0, 10),
        }]
      : [],
    raw: t,
  })), [tasks]);

  const createTask = async (payload) => {
    const result = await managerPortalApi.createTask(payload);
    await refreshPortalData(true);
    return result;
  };

  const createProject = async (payload) => {
    const result = await managerPortalApi.createCompanyProject(payload);
    await refreshPortalData(true);
    return result;
  };

  const acceptProject = async (projectId) => {
    const result = await managerPortalApi.acceptCompanyProject(projectId);
    await refreshPortalData(true);
    return result;
  };

  const approveTask = async (id, payload) => {
    const result = await managerPortalApi.approveTask(id, payload);
    await refreshPortalData(true);
    return result;
  };

  const rejectTask = async (id, payload) => {
    const result = await managerPortalApi.rejectTask(id, payload);
    await refreshPortalData(true);
    return result;
  };

  const addModule = (projectId, formData) => {
    setModules((prev) => createModule(projectId, formData, prev));
  };

  const editModule = (moduleId, formData) => {
    setModules((prev) => updateModule(moduleId, formData, prev));
  };

  return (
    <ManagerPortalContext.Provider
      value={{
        projects,
        tasks,
        features,
        members,
        modules,
        loading,
        error,
        refreshPortalData,
        createProject,
        acceptProject,
        createTask,
        approveTask,
        rejectTask,
        addModule,
        editModule,
      }}
    >
      {children}
    </ManagerPortalContext.Provider>
  );
}
