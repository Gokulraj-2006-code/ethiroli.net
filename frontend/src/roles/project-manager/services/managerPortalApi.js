import axiosInstance from '../../../services/api/axiosInstance.js';

const unwrap = (response) => response?.data?.data ?? response?.data;

export const TASK_STATUS_LABELS = {
  PENDING: 'Assigned',
  IN_PROGRESS: 'In Progress',
  UNDER_REVIEW: 'Submitted for Review',
  COMPLETED: 'Approved',
  BLOCKED: 'Blocked',
  CANCELLED: 'Cancelled',
};

export function getDisplayTaskStatus(task) {
  if (!task) return 'Assigned';
  if (task.status === 'IN_PROGRESS' && Number(task.rejection_count || 0) > 0) {
    return 'Changes Requested';
  }
  return TASK_STATUS_LABELS[task.status] || task.status;
}

export const managerPortalApi = {
  getCompanyProjects: async () => {
    const res = await axiosInstance.get('/v1/company-projects');
    return unwrap(res) || [];
  },

  createCompanyProject: async (payload) => {
    const res = await axiosInstance.post('/v1/company-projects', payload);
    return unwrap(res);
  },

  getCompanyProject: async (projectId) => {
    const res = await axiosInstance.get(`/v1/company-projects/${encodeURIComponent(projectId)}`);
    return unwrap(res);
  },

  acceptCompanyProject: async (projectId) => {
    const res = await axiosInstance.post(`/v1/company-projects/${encodeURIComponent(projectId)}/accept`);
    return unwrap(res);
  },

  submitProjectDelivery: async (projectId, note = '') => {
    const res = await axiosInstance.post(
      `/v1/company-projects/${encodeURIComponent(projectId)}/delivery/submit`,
      note ? { note } : {}
    );
    return unwrap(res);
  },

  getProjectActivity: async (projectId) => {
    const res = await axiosInstance.get(`/v1/company-projects/${encodeURIComponent(projectId)}/activity`);
    return unwrap(res) || [];
  },

  getProjectTasks: async (projectId) => {
    const res = await axiosInstance.get(`/v1/company-projects/${encodeURIComponent(projectId)}/tasks`);
    return unwrap(res) || [];
  },

  getProjectModules: async (projectId) => {
    const res = await axiosInstance.get(`/v1/company-projects/${encodeURIComponent(projectId)}/modules`);
    return unwrap(res) || [];
  },

  createProjectModule: async (projectId, payload) => {
    const res = await axiosInstance.post(`/v1/company-projects/${encodeURIComponent(projectId)}/modules`, payload);
    return unwrap(res);
  },

  updateProjectModule: async (projectId, moduleId, payload) => {
    const res = await axiosInstance.put(
      `/v1/company-projects/${encodeURIComponent(projectId)}/modules/${encodeURIComponent(moduleId)}`,
      payload
    );
    return unwrap(res);
  },

  assignProjectModule: async (projectId, moduleId, payload) => {
    const res = await axiosInstance.post(
      `/v1/company-projects/${encodeURIComponent(projectId)}/modules/${encodeURIComponent(moduleId)}/assign`,
      payload
    );
    return unwrap(res);
  },

  getProjectFeatures: async (projectId, moduleId) => {
    const res = await axiosInstance.get(`/v1/company-projects/${encodeURIComponent(projectId)}/features`, {
      params: moduleId ? { module_id: moduleId } : undefined
    });
    return unwrap(res) || [];
  },

  createModuleFeature: async (projectId, moduleId, payload) => {
    const res = await axiosInstance.post(
      `/v1/company-projects/${encodeURIComponent(projectId)}/modules/${encodeURIComponent(moduleId)}/features`,
      payload
    );
    return unwrap(res);
  },

  updateModuleFeature: async (projectId, moduleId, featureId, payload) => {
    const res = await axiosInstance.put(
      `/v1/company-projects/${encodeURIComponent(projectId)}/modules/${encodeURIComponent(moduleId)}/features/${encodeURIComponent(featureId)}`,
      payload
    );
    return unwrap(res);
  },

  getAssignableStaff: async () => {
    const res = await axiosInstance.get('/v1/company-projects/assignable-staff');
    return unwrap(res) || [];
  },

  getOrgDirectory: async () => {
    const res = await axiosInstance.get('/v1/org/directory');
    return unwrap(res) || [];
  },

  getTasks: async (params) => {
    const res = await axiosInstance.get('/v1/tasks', { params });
    return unwrap(res) || [];
  },

  getTask: async (id) => {
    const res = await axiosInstance.get(`/v1/tasks/${encodeURIComponent(id)}`);
    return unwrap(res);
  },

  getTaskHistory: async (id) => {
    const res = await axiosInstance.get(`/v1/tasks/${encodeURIComponent(id)}/history`);
    return unwrap(res) || [];
  },

  getTaskComments: async (taskId) => {
    const res = await axiosInstance.get(`/v1/task-collaboration/tasks/${encodeURIComponent(taskId)}/comments`);
    return unwrap(res) || [];
  },

  addTaskComment: async (taskId, body) => {
    const res = await axiosInstance.post(`/v1/task-collaboration/tasks/${encodeURIComponent(taskId)}/comments`, { body });
    return unwrap(res);
  },

  getTaskAttachments: async (taskId) => {
    const res = await axiosInstance.get(`/v1/task-collaboration/tasks/${encodeURIComponent(taskId)}/attachments`);
    return unwrap(res) || [];
  },

  addTaskAttachment: async (taskId, payload) => {
    const res = await axiosInstance.post(`/v1/task-collaboration/tasks/${encodeURIComponent(taskId)}/attachments`, payload);
    return unwrap(res);
  },

  createTask: async (payload) => {
    if (payload?.project_id) {
      const res = await axiosInstance.post(
        `/v1/company-projects/${encodeURIComponent(payload.project_id)}/tasks`,
        payload
      );
      return unwrap(res);
    }
    const res = await axiosInstance.post('/v1/tasks', payload);
    return unwrap(res);
  },

  approveTask: async (id, payload = {}) => {
    const res = await axiosInstance.post(`/v1/tasks/${encodeURIComponent(id)}/approve`, payload);
    return unwrap(res);
  },

  rejectTask: async (id, payload) => {
    const res = await axiosInstance.post(`/v1/tasks/${encodeURIComponent(id)}/reject`, payload);
    return unwrap(res);
  },

  getMyLeaves: async () => {
    const res = await axiosInstance.get('/v1/leaves/my');
    return unwrap(res) || { balances: [], requests: [] };
  },

  applyLeave: async (payload) => {
    const res = await axiosInstance.post('/v1/leaves', payload);
    return unwrap(res);
  },

  cancelLeave: async (id) => {
    const res = await axiosInstance.patch(`/v1/leaves/${encodeURIComponent(id)}/cancel`, {});
    return unwrap(res);
  },
};

export default managerPortalApi;
