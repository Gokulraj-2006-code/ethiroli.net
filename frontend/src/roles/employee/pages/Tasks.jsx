import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import AdminPage from '../../../common/components/AdminPage/AdminPage.jsx';
import employeePortalApi from '../../../services/api/employeePortalApi.js';
import companyProjectApi from '../../../services/api/companyProjectApi.js';
import { EmptyState } from '../components/StatCard.jsx';
import DetailModal, { DetailBodyText, DetailRow, DetailSection, DetailBadge } from '../components/DetailModal.jsx';
import TaskEvidenceView from '../../../common/components/TaskEvidenceView.jsx';
import {
  isValidHttpUrl,
  normalizeHttpUrl,
  readFileAsBase64,
  formatBytes,
} from '../../../common/utils/taskEvidenceUtils.js';

/**
 * My Assigned Tasks.
 *
 * Every row comes from the server-scoped `GET /v1/tasks` list, and every action
 * calls the real review-workflow endpoints. An employee can start their own
 * PENDING task, move progress up to 99%, and submit work for manager review
 * with a note. Approval/rejection stays with the manager; completion is set by
 * the backend when a manager approves.
 */

const MAX_EMPLOYEE_PROGRESS = 100;
const EMPLOYEE_EDITABLE_STATUSES = new Set(['IN_PROGRESS', 'BLOCKED']);

const PRIORITY_TONE = {
  CRITICAL: 'danger',
  HIGH: 'danger',
  MEDIUM: 'warning',
  LOW: 'secondary'
};

const PRIORITY_ICON = {
  CRITICAL: 'bi-exclamation-octagon-fill',
  HIGH: 'bi-exclamation-lg',
  MEDIUM: 'bi-dash-lg',
  LOW: 'bi-arrow-down'
};

const STATUS_ICON = {
  PENDING: 'bi-hourglass-split',
  IN_PROGRESS: 'bi-play-circle',
  UNDER_REVIEW: 'bi-send-check',
  BLOCKED: 'bi-exclamation-triangle',
  COMPLETED: 'bi-check-circle',
  CANCELLED: 'bi-ban'
};

const STATUS_ICON_TONE = {
  PENDING: 'text-warning',
  IN_PROGRESS: 'text-primary',
  UNDER_REVIEW: 'text-info',
  BLOCKED: 'text-danger',
  COMPLETED: 'text-success',
  CANCELLED: 'text-secondary'
};

const FILTERS = [
  { key: 'ALL', label: 'All Tasks' },
  { key: 'PENDING', label: 'Assigned' },
  { key: 'IN_PROGRESS', label: 'In Progress' },
  { key: 'CHANGES_REQUESTED', label: 'Changes Requested' },
  { key: 'UNDER_REVIEW', label: 'Submitted for Review' },
  { key: 'BLOCKED', label: 'Blocked' },
  { key: 'COMPLETED', label: 'Completed' },
  { key: 'CANCELLED', label: 'Cancelled' }
];

const humanise = (value) =>
  String(value || '')
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());

/** DECIMAL columns arrive as strings ("8.0"), so normalise before formatting. */
const toHours = (value) => {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  if (!Number.isFinite(n) || n === 0) return null;
  return `${Number(n.toFixed(2))} hour${n === 1 ? '' : 's'}`;
};

const formatDate = (value) => {
  if (!value) return null;
  // Date-only values are parsed as UTC midnight by `new Date()`, which renders as
  // the previous day for anyone west of Greenwich. Pin them to local midnight.
  const raw = String(value);
  const dateOnly = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/)
    ? new Date(Number(raw.slice(0, 4)), Number(raw.slice(5, 7)) - 1, Number(raw.slice(8, 10)))
    : new Date(raw);
  return Number.isNaN(dateOnly.getTime()) ? String(value) : dateOnly.toLocaleDateString();
};

const formatDateTime = (value) => {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? String(value) : d.toLocaleString();
};

/** axiosInstance rejects with the raw Axios error; its response body is the
 *  `{ success, data, message }` envelope. Surface the server's own validation
 *  message instead of a generic "Request failed". */
const getErrorMessage = (err, fallback) => {
  const body = err?.response?.data;
  if (body && typeof body === 'object') {
    if (typeof body.message === 'string' && body.message.trim()) return body.message.trim();
    if (typeof body.error === 'string' && body.error.trim()) return body.error.trim();
    const fields = body.errors || body.validationErrors;
    if (fields && typeof fields === 'object') {
      const messages = Object.values(fields)
        .flat()
        .map((entry) => (typeof entry === 'string' ? entry : entry?.msg || entry?.message))
        .filter(Boolean);
      if (messages.length) return messages.join(' ');
    }
  }
  return err?.message || fallback;
};

const readProgress = (task) => {
  const n = Number(task?.progress_percent ?? 0);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(100, Math.round(n)));
};

const isTaskEditable = (task) =>
  Boolean(task) &&
  (EMPLOYEE_EDITABLE_STATUSES.has(task.status) ||
    (task.status === 'COMPLETED' && readProgress(task) < 100));

/** Employee input can go up to 100%, while completion still requires manager approval. */
const draftProgress = (task) => {
  const value = readProgress(task);
  return isTaskEditable(task)
    ? Math.min(MAX_EMPLOYEE_PROGRESS, value)
    : value;
};

function ProgressControl({ task, value, saving, onDraftChange, onSave }) {
  const editable = isTaskEditable(task);
  const percent = readProgress(task);

  return (
    <div onClick={(e) => e.stopPropagation()}>
      <div className="d-flex justify-content-between align-items-center mb-1">
        <span className="text-muted small">{percent}%</span>
        {task.status === 'COMPLETED' && (
          <span className="text-success small fw-semibold">Approved</span>
        )}
      </div>
      <div
        className="progress mb-2"
        style={{ height: 6 }}
        role="progressbar"
        aria-label={`Progress for ${task.description}`}
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className="progress-bar" style={{ width: `${percent}%` }}></div>
      </div>
      {editable && (
        <div className="d-flex align-items-center gap-1">
          <input
            type="number"
            className="form-control form-control-sm"
            style={{ width: 68 }}
            min={0}
            max={MAX_EMPLOYEE_PROGRESS}
            step={1}
            value={value}
            disabled={saving}
            aria-label={`Update progress for ${task.description}`}
            onChange={(e) => onDraftChange(task.id, e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                onSave(task);
              }
            }}
          />
          <button
            type="button"
            className="btn btn-sm btn-outline-primary"
            disabled={saving}
            onClick={() => onSave(task)}
          >
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      )}
    </div>
  );
}

export default function Tasks() {
  const { id: routeTaskId } = useParams();
  const navigate = useNavigate();
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [updateError, setUpdateError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [filter, setFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [selectedTask, setSelectedTask] = useState(null);
  const [detailHistory, setDetailHistory] = useState([]);
  const [detailComments, setDetailComments] = useState([]);
  const [detailAttachments, setDetailAttachments] = useState([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [commentSubmitting, setCommentSubmitting] = useState(false);
  const [evidenceTitle, setEvidenceTitle] = useState('');
  const [evidenceUrl, setEvidenceUrl] = useState('');
  const [evidenceError, setEvidenceError] = useState('');
  const [evidenceSubmitting, setEvidenceSubmitting] = useState(false);
  const [savingTaskId, setSavingTaskId] = useState(null);
  const [progressDrafts, setProgressDrafts] = useState({});
  const [submitTask, setSubmitTask] = useState(null);
  const [submissionNote, setSubmissionNote] = useState('');
  const [submissionGithub, setSubmissionGithub] = useState('');
  const [submissionDemo, setSubmissionDemo] = useState('');
  const [submissionDocUrl, setSubmissionDocUrl] = useState('');
  const [submissionDeliverables, setSubmissionDeliverables] = useState('');
  const [submissionTesting, setSubmissionTesting] = useState('');
  const [submissionAttachments, setSubmissionAttachments] = useState([]);
  const [submitLinkLabel, setSubmitLinkLabel] = useState('');
  const [submitLinkUrl, setSubmitLinkUrl] = useState('');
  const [submissionError, setSubmissionError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchTasks = useCallback(async (syncTaskId = null, silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const [res, memberProjRes, companyProjRes] = await Promise.allSettled([
        employeePortalApi.getTasks(),
        employeePortalApi.getMyProjects(),
        companyProjectApi.listProjects(),
      ]);
      if (res.status === 'rejected') throw res.reason;
      const list = Array.isArray(res.value?.data) ? res.value.data : (Array.isArray(res.value) ? res.value : []);
      setTasks(list);

      const projById = new Map();
      const memberList = memberProjRes.status === 'fulfilled'
        ? (memberProjRes.value?.data || (Array.isArray(memberProjRes.value) ? memberProjRes.value : []))
        : [];
      for (const p of Array.isArray(memberList) ? memberList : []) {
        const key = p.project_id || p.id;
        if (key) projById.set(key, { ...p, id: key });
      }
      const companyList = companyProjRes.status === 'fulfilled' && Array.isArray(companyProjRes.value)
        ? companyProjRes.value
        : [];
      for (const p of companyList) {
        const key = p.id || p.project_id;
        if (key) projById.set(key, { ...(projById.get(key) || {}), ...p, id: key });
      }
      setProjects(Array.from(projById.values()));

      if (syncTaskId) {
        setSelectedTask((prev) => (
          prev && prev.id === syncTaskId
            ? (list.find((task) => task.id === syncTaskId) || null)
            : prev
        ));
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load assigned tasks'));
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  useEffect(() => {
    const handleTaskEvent = (e) => {
      const { event, payload } = e?.detail || {};
      if (!event || !payload) return;
      const syncId = selectedTask?.id || routeTaskId || null;
      fetchTasks(syncId, true);
      const label = payload.description ? `“${payload.description}”` : 'your task';
      if (event === 'task_assigned') {
        showSuccess(`New task assigned: ${label}`);
      } else if (event === 'task_approved') {
        showSuccess(`Task approved by manager: ${label}`);
      } else if (event === 'task_rejected') {
        setSuccessMsg('');
        setUpdateError(
          payload.review_note
            ? `Correction requested on ${label}: ${payload.review_note}`
            : `Correction requested on ${label}.`
        );
      }
    };
    const handleReconnect = () => {
      fetchTasks(selectedTask?.id || routeTaskId || null, true);
    };
    window.addEventListener('ethiroli:task-event', handleTaskEvent);
    window.addEventListener('ethiroli:socket-reconnected', handleReconnect);
    return () => {
      window.removeEventListener('ethiroli:task-event', handleTaskEvent);
      window.removeEventListener('ethiroli:socket-reconnected', handleReconnect);
    };
  }, [fetchTasks, selectedTask?.id, routeTaskId]);

  const showSuccess = (message) => {
    setUpdateError('');
    setSuccessMsg(message);
  };

  const showActionError = (err, fallback) => {
    setSuccessMsg('');
    setUpdateError(getErrorMessage(err, fallback));
  };

  const handleStartTask = async (task) => {
    if (task.status !== 'PENDING' || savingTaskId) return;
    setSavingTaskId(task.id);
    try {
      await employeePortalApi.startTask(task.id);
      await fetchTasks(task.id, true);
      showSuccess('Task started. You can now record your progress.');
    } catch (err) {
      showActionError(err, 'Failed to start task');
    } finally {
      setSavingTaskId(null);
    }
  };

  const handleProgressDraftChange = useCallback((id, raw) => {
    if (raw === '') {
      setProgressDrafts((prev) => ({ ...prev, [id]: '' }));
      return;
    }
    const n = Number(raw);
    if (!Number.isFinite(n)) return;
    const capped = Math.min(MAX_EMPLOYEE_PROGRESS, Math.max(0, Math.round(n)));
    setProgressDrafts((prev) => ({ ...prev, [id]: String(capped) }));
  }, []);

  const handleSaveProgress = async (task) => {
    if (!isTaskEditable(task) || savingTaskId) return;
    const raw = progressDrafts[task.id] ?? String(draftProgress(task));
    const value = Number(raw);
    if (!Number.isFinite(value) || value < 0 || value > MAX_EMPLOYEE_PROGRESS) {
      setSuccessMsg('');
      setUpdateError(`Progress must be between 0 and ${MAX_EMPLOYEE_PROGRESS}% until a manager approves the work.`);
      return;
    }
    const capped = Math.min(MAX_EMPLOYEE_PROGRESS, Math.max(0, Math.round(value)));
    setSavingTaskId(task.id);
    try {
      await employeePortalApi.updateTaskProgress(task.id, capped);
      await fetchTasks(task.id, true);
      setProgressDrafts((prev) => {
        const next = { ...prev };
        delete next[task.id];
        return next;
      });
      showSuccess(`Progress saved at ${capped}%.`);
    } catch (err) {
      showActionError(err, 'Failed to update task progress');
    } finally {
      setSavingTaskId(null);
    }
  };

  const openSubmit = (task) => {
    if (!isTaskEditable(task)) return;
    const prevEvidence = task?.submission_evidence || {};
    setUpdateError('');
    setSuccessMsg('');
    setSubmissionError('');
    setSubmissionNote('');
    setSubmissionGithub(prevEvidence.github_url || '');
    setSubmissionDemo(prevEvidence.demo_url || '');
    setSubmissionDocUrl(prevEvidence.document_url || '');
    setSubmissionDeliverables(prevEvidence.deliverables || '');
    setSubmissionTesting(prevEvidence.testing_details || '');
    setSubmissionAttachments([]);
    setSubmitLinkLabel('');
    setSubmitLinkUrl('');
    setSubmitTask(task);
  };

  const closeSubmit = useCallback(() => {
    setSubmitTask(null);
    setSubmissionNote('');
    setSubmissionGithub('');
    setSubmissionDemo('');
    setSubmissionDocUrl('');
    setSubmissionDeliverables('');
    setSubmissionTesting('');
    setSubmissionAttachments([]);
    setSubmitLinkLabel('');
    setSubmitLinkUrl('');
    setSubmissionError('');
  }, []);

  const handleQueueSubmitFiles = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    setSubmissionError('');
    const maxBytes = 7 * 1024 * 1024;
    const added = [];
    for (const file of files) {
      if (file.size === 0 || file.size > maxBytes) {
        setSubmissionError(`${file.name} must be non-empty and under 7 MB.`);
        return;
      }
      try {
        const dataUrl = await readFileAsBase64(file);
        added.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
          file_name: file.name,
          file_base64: dataUrl,
          mime_type: file.type || 'application/octet-stream',
          file_size_bytes: file.size,
        });
      } catch (err) {
        setSubmissionError(err.message || `Could not read ${file.name}.`);
        return;
      }
    }
    setSubmissionAttachments((prev) => [...prev, ...added].slice(0, 10));
  };

  const handleQueueSubmitLink = () => {
    const rawUrl = submitLinkUrl.trim();
    if (!rawUrl) return;
    const normalized = normalizeHttpUrl(rawUrl);
    if (!isValidHttpUrl(normalized)) {
      setSubmissionError('Additional URL must be a valid http:// or https:// link.');
      return;
    }
    setSubmissionError('');
    setSubmissionAttachments((prev) => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        file_name: submitLinkLabel.trim() || normalized,
        file_url: normalized,
        mime_type: 'text/uri-list',
        file_size_bytes: 0,
      },
    ].slice(0, 10));
    setSubmitLinkLabel('');
    setSubmitLinkUrl('');
  };

  const handleSubmitForReview = async (e) => {
    e.preventDefault();
    if (!submitTask || submitting) return;
    const note = submissionNote.trim();
    if (!note) {
      setSubmissionError('Please add a submission note before sending your work for review.');
      return;
    }
    const githubUrl = normalizeHttpUrl(submissionGithub);
    const demoUrl = normalizeHttpUrl(submissionDemo);
    const docUrl = normalizeHttpUrl(submissionDocUrl);
    if (!isValidHttpUrl(githubUrl)) {
      setSubmissionError('GitHub / PR link must start with http:// or https://');
      return;
    }
    if (!isValidHttpUrl(demoUrl)) {
      setSubmissionError('Live demo link must start with http:// or https://');
      return;
    }
    if (!isValidHttpUrl(docUrl)) {
      setSubmissionError('Document URL must start with http:// or https://');
      return;
    }

    const pendingAttachments = [...submissionAttachments];
    if (submitLinkUrl.trim()) {
      const extraUrl = normalizeHttpUrl(submitLinkUrl);
      if (!isValidHttpUrl(extraUrl)) {
        setSubmissionError('Additional URL must start with http:// or https://');
        return;
      }
      pendingAttachments.push({
        file_name: submitLinkLabel.trim() || extraUrl,
        file_url: extraUrl,
        mime_type: 'text/uri-list',
        file_size_bytes: 0,
      });
    }

    setSubmitting(true);
    setSubmissionError('');
    try {
      const evidencePayload = {};
      if (githubUrl) evidencePayload.github_url = githubUrl;
      if (demoUrl) evidencePayload.demo_url = demoUrl;
      if (docUrl) evidencePayload.document_url = docUrl;
      if (submissionDeliverables.trim()) evidencePayload.deliverables = submissionDeliverables.trim();
      if (submissionTesting.trim()) evidencePayload.testing_details = submissionTesting.trim();

      await employeePortalApi.submitTaskForReview(submitTask.id, {
        submission_note: note,
        ...(Object.keys(evidencePayload).length > 0 ? { submission_evidence: evidencePayload } : {}),
        ...(pendingAttachments.length > 0
          ? {
              attachments: pendingAttachments.map(({ file_name, file_url, file_base64, mime_type, file_size_bytes }) => ({
                file_name,
                file_url,
                file_base64,
                mime_type,
                file_size_bytes,
              })),
            }
          : {}),
      });
      const submittedId = submitTask.id;
      closeSubmit();
      await fetchTasks(submittedId, true);
      showSuccess('Task submitted for review. Your manager will see your notes, links, and documents.');
    } catch (err) {
      const message = getErrorMessage(err, 'Failed to submit task for review');
      setSubmissionError(message);
      setSuccessMsg('');
      setUpdateError(message);
    } finally {
      setSubmitting(false);
    }
  };

  const loadTaskCollaboration = useCallback(async (taskId) => {
    if (!taskId) return;
    setDetailLoading(true);
    try {
      const [detailRes, histRes, commRes, attRes] = await Promise.all([
        employeePortalApi.getTask(taskId),
        employeePortalApi.getTaskHistory(taskId).catch(() => ({ data: { data: [] } })),
        employeePortalApi.getTaskComments(taskId).catch(() => ({ data: { data: [] } })),
        employeePortalApi.getTaskAttachments(taskId).catch(() => ({ data: { data: [] } }))
      ]);
      const detail = detailRes?.data?.data ?? detailRes?.data;
      if (detail) {
        setSelectedTask((prev) => (prev && prev.id === taskId ? { ...prev, ...detail } : prev));
      }
      setDetailHistory(histRes?.data?.data ?? histRes?.data ?? []);
      const commList = commRes?.data?.data ?? commRes?.data;
      const attList = attRes?.data?.data ?? attRes?.data;
      setDetailComments(Array.isArray(commList) && commList.length > 0 ? commList : (detail?.comments || []));
      setDetailAttachments(Array.isArray(attList) && attList.length > 0 ? attList : (detail?.attachments || []));
    } catch {
      // Keep base task visible even if collaboration fetch fails
    } finally {
      setDetailLoading(false);
    }
  }, []);

  const openDetails = useCallback((task) => {
    setSelectedTask(task);
    setCommentText('');
    setEvidenceTitle('');
    setEvidenceUrl('');
    setEvidenceError('');
    loadTaskCollaboration(task.id);
  }, [loadTaskCollaboration]);

  const closeDetails = useCallback(() => {
    setSelectedTask(null);
    setDetailHistory([]);
    setDetailComments([]);
    setDetailAttachments([]);
    if (routeTaskId) {
      navigate('/app/employee/tasks', { replace: true });
    }
  }, [routeTaskId, navigate]);

  useEffect(() => {
    if (!routeTaskId || loading) return;
    const matched = tasks.find((task) => String(task.id) === String(routeTaskId));
    if (matched) {
      openDetails(matched);
      setUpdateError('');
    } else if (!error) {
      setSelectedTask(null);
      setUpdateError('The requested task could not be found or is not assigned to you.');
    }
  }, [routeTaskId, tasks, loading, error, openDetails]);

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!selectedTask || commentSubmitting) return;
    const body = commentText.trim();
    if (!body) return;
    setCommentSubmitting(true);
    try {
      await employeePortalApi.addTaskComment(selectedTask.id, body);
      setCommentText('');
      await loadTaskCollaboration(selectedTask.id);
    } catch (err) {
      showActionError(err, 'Failed to add comment');
    } finally {
      setCommentSubmitting(false);
    }
  };

  const handleAddEvidenceLink = async (e) => {
    e.preventDefault();
    if (!selectedTask || evidenceSubmitting) return;
    const name = evidenceTitle.trim();
    const url = normalizeHttpUrl(evidenceUrl);
    if (!name || !url) {
      setEvidenceError('Please provide both an evidence label and URL.');
      return;
    }
    if (!isValidHttpUrl(url)) {
      setEvidenceError('Evidence URL must start with http:// or https://');
      return;
    }
    setEvidenceSubmitting(true);
    setEvidenceError('');
    try {
      await employeePortalApi.addTaskAttachment(selectedTask.id, {
        file_name: name,
        file_url: url,
        mime_type: 'text/uri-list'
      });
      setEvidenceTitle('');
      setEvidenceUrl('');
      await loadTaskCollaboration(selectedTask.id);
    } catch (err) {
      setEvidenceError(getErrorMessage(err, 'Failed to attach evidence link'));
    } finally {
      setEvidenceSubmitting(false);
    }
  };

  const handleUploadEvidenceFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !selectedTask || evidenceSubmitting) return;
    if (file.size === 0 || file.size > 7 * 1024 * 1024) {
      setEvidenceError('File must be non-empty and under 7 MB.');
      return;
    }
    setEvidenceSubmitting(true);
    setEvidenceError('');
    try {
      const dataUrl = await readFileAsBase64(file);
      await employeePortalApi.addTaskAttachment(selectedTask.id, {
        file_name: file.name,
        file_base64: dataUrl,
        mime_type: file.type || 'application/octet-stream',
        file_size_bytes: file.size
      });
      await loadTaskCollaboration(selectedTask.id);
    } catch (err) {
      setEvidenceError(getErrorMessage(err, 'Failed to upload document'));
    } finally {
      setEvidenceSubmitting(false);
    }
  };

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks.filter((t) => {
      const matchFilter =
        filter === 'ALL'
          ? true
          : filter === 'CHANGES_REQUESTED'
            ? (t.status === 'IN_PROGRESS' && Number(t.rejection_count || 0) > 0)
            : t.status === filter;
      const matchSearch =
        !q ||
        (t.description || '').toLowerCase().includes(q) ||
        (t.project_name || '').toLowerCase().includes(q) ||
        (t.feature_name || '').toLowerCase().includes(q);
      return matchFilter && matchSearch;
    });
  }, [tasks, filter, search]);

  const getStatusBadge = (taskOrStatus) => {
    const status = typeof taskOrStatus === 'object' ? taskOrStatus?.status : taskOrStatus;
    const rejCount = typeof taskOrStatus === 'object' ? Number(taskOrStatus?.rejection_count || 0) : 0;
    if (status === 'IN_PROGRESS' && rejCount > 0) {
      return <span className="badge bg-warning text-dark">Changes Requested</span>;
    }
    switch (status) {
      case 'COMPLETED':
        return <span className="badge bg-success">Completed</span>;
      case 'IN_PROGRESS':
        return <span className="badge bg-primary">In Progress</span>;
      case 'UNDER_REVIEW':
        return <span className="badge bg-info text-dark">Submitted for Review</span>;
      case 'BLOCKED':
        return <span className="badge bg-danger">Blocked</span>;
      case 'CANCELLED':
        return <span className="badge bg-secondary">Cancelled</span>;
      default:
        return <span className="badge bg-warning text-dark">Assigned</span>;
    }
  };

  const counts = useMemo(() => FILTERS.reduce((acc, f) => ({
    ...acc,
    [f.key]: f.key === 'ALL'
      ? tasks.length
      : f.key === 'CHANGES_REQUESTED'
        ? tasks.filter((t) => t.status === 'IN_PROGRESS' && Number(t.rejection_count || 0) > 0).length
        : tasks.filter((t) => t.status === f.key).length
  }), {}), [tasks]);

  // A task is overdue when its due date has passed and it is not finished.
  const isOverdue = (task) =>
    task.due_date &&
    !['COMPLETED', 'CANCELLED'].includes(task.status) &&
    new Date(`${String(task.due_date).slice(0, 10)}T23:59:59`) < new Date();

  const renderAction = (task, large = false) => {
    const busy = savingTaskId === task.id;
    const cls = `btn ${large ? '' : 'btn-sm '}${busy ? 'btn-outline-secondary' : 'btn-outline-success'}`;
    if (task.status === 'PENDING') {
      return (
        <button type="button" className={cls} disabled={busy} onClick={() => handleStartTask(task)}>
          <i className="bi bi-play-fill me-1" aria-hidden="true"></i>
          {busy ? 'Starting...' : 'Start Task'}
        </button>
      );
    }
    if (isTaskEditable(task)) {
      return (
        <button type="button" className={cls} disabled={busy} onClick={() => openSubmit(task)}>
          <i className="bi bi-send me-1" aria-hidden="true"></i>
          Submit for Review
        </button>
      );
    }
    if (task.status === 'UNDER_REVIEW') {
      return <button type="button" className="btn btn-sm btn-outline-secondary" disabled>Submitted</button>;
    }
    if (task.status === 'COMPLETED') {
      return <button type="button" className="btn btn-sm btn-outline-secondary" disabled>Approved</button>;
    }
    return <button type="button" className="btn btn-sm btn-outline-secondary" disabled>Cancelled</button>;
  };

  return (
    <AdminPage
      title="My Assigned Tasks"
      subtitle="Track your daily deliverables, record progress, and send completed work to your manager for review"
      loading={loading}
      error={error}
      onRetry={() => fetchTasks()}
    >
      {updateError && (
        <div className="alert alert-danger alert-dismissible fade show d-flex align-items-center mb-2" role="alert">
          <i className="bi bi-exclamation-triangle-fill me-2 fs-5"></i>
          <div>{updateError}</div>
          <button type="button" className="btn-close" onClick={() => setUpdateError('')}></button>
        </div>
      )}

      {successMsg && (
        <div className="alert alert-success alert-dismissible fade show d-flex align-items-center mb-2" role="status">
          <i className="bi bi-check-circle-fill me-2 fs-5"></i>
          <div>{successMsg}</div>
          <button type="button" className="btn-close" onClick={() => setSuccessMsg('')}></button>
        </div>
      )}

      {projects.length > 0 && (
        <div className="card shadow-sm border-0 mb-3">
          <div className="card-body py-2 px-3 d-flex align-items-center flex-wrap gap-2">
            <span className="text-muted small fw-semibold me-1">
              <i className="bi bi-kanban me-1" aria-hidden="true"></i>Assigned Projects:
            </span>
            {projects.map((proj) => (
              <span key={proj.id} className="badge bg-light text-dark border fw-normal px-2 py-1">
                {proj.project_code ? `${proj.project_code} · ` : ''}{proj.name}
                {proj.progress_percent != null ? ` (${Math.round(Number(proj.progress_percent || 0))}%)` : ''}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Summary cards */}
      <div className="row g-3 mb-3">
        {[
          ['Assigned', counts.PENDING || 0, 'emp-stat--gold'],
          ['In Progress', counts.IN_PROGRESS || 0, 'emp-stat--teal'],
          ['Submitted for Review', counts.UNDER_REVIEW || 0, 'emp-stat--olive'],
          ['Completed', counts.COMPLETED || 0, 'emp-stat--clay'],
        ].map(([label, val, tone]) => (
          <div className="col-6 col-xl-3" key={label}>
            <div className={`emp-stat ${tone} h-100`}>
              <span className="emp-stat__label">{label}</span>
              <div className="emp-stat__value">{val}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
        <div className="btn-group flex-wrap" role="group">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              className={`btn btn-sm ${filter === f.key ? 'btn-dark' : 'btn-outline-secondary'}`}
              onClick={() => setFilter(f.key)}
              aria-pressed={filter === f.key}
            >
              {f.label} ({counts[f.key] || 0})
            </button>
          ))}
        </div>

        <input
          type="search"
          className="form-control form-control-sm"
          style={{ maxWidth: 260 }}
          placeholder="Search tasks, projects, features…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search assigned tasks"
        />
      </div>

      <div className="card shadow-sm border-0">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead className="table-light text-muted small text-uppercase">
              <tr>
                <th style={{ width: '40px' }}><span className="visually-hidden">Status</span></th>
                <th>Task Description</th>
                <th>Priority</th>
                <th>Due Date</th>
                <th>Status</th>
                <th>Progress</th>
                <th>Manager Feedback</th>
                <th className="text-end">Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredTasks.length === 0 ? (
                <tr>
                  <td colSpan="8">
                    {tasks.length === 0 ? (
                      <EmptyState
                        icon="bi-clipboard-check"
                        title="No tasks assigned yet"
                        text="When your manager assigns work to you it will appear here automatically. Nothing has been assigned to you yet."
                        compact
                      />
                    ) : (
                      <div className="text-center py-4 text-muted small">
                        No tasks match this filter.
                      </div>
                    )}
                  </td>
                </tr>
              ) : (
                filteredTasks.map((task) => (
                  <tr
                    key={task.id}
                    className="emp-row-clickable"
                    onClick={() => openDetails(task)}
                    tabIndex={0}
                    role="button"
                    aria-label={`View details for task: ${task.description}`}
                    onKeyDown={(e) => {
                      if (e.target !== e.currentTarget) return;
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        openDetails(task);
                      }
                    }}
                  >
                    <td className="text-center">
                      <i
                        className={`bi ${STATUS_ICON[task.status] || 'bi-circle'} ${STATUS_ICON_TONE[task.status] || 'text-muted'}`}
                        aria-hidden="true"
                      ></i>
                    </td>
                    <td>
                      <div className={`fw-semibold text-dark ${task.status === 'COMPLETED' && readProgress(task) >= 100 ? 'text-muted' : ''}`}>
                        {task.description}
                      </div>
                      {(task.project_name || task.module_name || task.feature_name || task.sprint_name) && (
                        <div className="text-muted small">
                          {[
                            task.project_name,
                            task.module_name ? `Module: ${task.module_name}` : null,
                            task.feature_name,
                            task.sprint_name
                          ].filter(Boolean).join(' · ')}
                        </div>
                      )}
                    </td>
                    <td>
                      {task.priority ? (
                        <DetailBadge tone={PRIORITY_TONE[task.priority] || 'secondary'}>
                          <i className={`bi ${PRIORITY_ICON[task.priority] || 'bi-dash'} me-1`} aria-hidden="true"></i>
                          {humanise(task.priority)}
                        </DetailBadge>
                      ) : (
                        <span className="text-muted small">-</span>
                      )}
                    </td>
                    <td className="text-muted small">
                      {task.due_date ? formatDate(task.due_date) : 'No due date'}
                      {isOverdue(task) && (
                        <div>
                          <span className="badge bg-danger bg-opacity-10 text-danger border border-danger border-opacity-25">Overdue</span>
                        </div>
                      )}
                    </td>
                    <td>
                      {getStatusBadge(task)}
                      {Number(task.rejection_count) > 0 && (
                        <div className="mt-1">
                          <span className="badge bg-danger bg-opacity-10 text-danger border border-danger border-opacity-25">
                            Rejected {task.rejection_count}×
                          </span>
                        </div>
                      )}
                      {task.submitted_at && (
                        <div className="text-muted small mt-1">Submitted {formatDate(task.submitted_at)}</div>
                      )}
                    </td>
                    <td style={{ minWidth: 160 }}>
                      <ProgressControl
                        task={task}
                        value={progressDrafts[task.id] ?? String(draftProgress(task))}
                        saving={savingTaskId === task.id}
                        onDraftChange={handleProgressDraftChange}
                        onSave={handleSaveProgress}
                      />
                    </td>
                    <td className="small emp-clamp-cell" style={{ maxWidth: 220 }}>
                      {task.review_note ? (
                        <span className="text-muted fst-italic" title={task.review_note}>
                          &ldquo;{task.review_note}&rdquo;
                        </span>
                      ) : task.status === 'UNDER_REVIEW' ? (
                        <span className="text-muted">Awaiting manager review</span>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                      {task.reviewed_at && (
                        <div className="text-muted mt-1" style={{ fontSize: '0.72rem' }}>
                          Reviewed {formatDate(task.reviewed_at)}
                        </div>
                      )}
                    </td>
                    <td className="text-end" onClick={(e) => e.stopPropagation()}>
                      {renderAction(task)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <DetailModal
        open={Boolean(selectedTask)}
        onClose={closeDetails}
        icon="bi-check2-square"
        accent={selectedTask?.status === 'COMPLETED' ? 'success' : selectedTask?.status === 'IN_PROGRESS' ? 'info' : 'warning'}
        title={selectedTask?.description || 'Task'}
        subtitle={
          selectedTask
            ? [selectedTask.project_name, selectedTask.sprint_name].filter(Boolean).join(' · ') || 'Assigned task'
            : ''
        }
        badge={selectedTask && getStatusBadge(selectedTask)}
        footer={
          selectedTask && (
            <>
              <button type="button" className="btn btn-light" onClick={closeDetails}>
                Close
              </button>
              {renderAction(selectedTask, true)}
            </>
          )
        }
      >
        {selectedTask && (
          <>
            <DetailSection title="Assignment">
              <dl className="emp-detail__row-list mb-0">
                <DetailRow label="Status" value={humanise(selectedTask.status)} />
                <DetailRow label="Priority" value={humanise(selectedTask.priority)} />
                <DetailRow label="Due date" value={formatDate(selectedTask.due_date)} />
                <DetailRow label="Started" value={formatDateTime(selectedTask.started_at)} />
                <DetailRow label="Submitted" value={formatDateTime(selectedTask.submitted_at)} />
                <DetailRow label="Assigned" value={formatDateTime(selectedTask.created_at)} />
                <DetailRow label="Last updated" value={formatDateTime(selectedTask.updated_at)} />
                <DetailRow label="Task ID" value={selectedTask.id} mono />
              </dl>
            </DetailSection>

            <DetailSection title="Progress" icon="bi-bar-chart">
              <ProgressControl
                task={selectedTask}
                value={progressDrafts[selectedTask.id] ?? String(draftProgress(selectedTask))}
                saving={savingTaskId === selectedTask.id}
                onDraftChange={handleProgressDraftChange}
                onSave={handleSaveProgress}
              />
              {isTaskEditable(selectedTask) && (
                <p className="text-muted small mt-2 mb-0">
                  You can report progress from 0 to {MAX_EMPLOYEE_PROGRESS}%. Only a manager can approve and mark the task as completed.
                </p>
              )}
            </DetailSection>

            <DetailSection title="Work breakdown" icon="bi-diagram-3">
              <dl className="emp-detail__row-list mb-0">
                <DetailRow label="Project" value={selectedTask.project_name} />
                <DetailRow label="Module" value={selectedTask.module_name} />
                <DetailRow label="Module description" value={selectedTask.module_description} />
                <DetailRow label="Assignment instructions" value={selectedTask.assignment_instructions} />
                <DetailRow label="Feature" value={selectedTask.feature_name} />
                <DetailRow label="Expected deliverables" value={selectedTask.expected_deliverables} />
                <DetailRow
                  label="Sprint"
                  value={selectedTask.sprint_name
                    ? `${selectedTask.sprint_name}${selectedTask.sprint_number != null ? ` (#${selectedTask.sprint_number})` : ''}`
                    : null}
                />
                <DetailRow label="Milestone" value={selectedTask.milestone_name} />
                <DetailRow label="Milestone target" value={formatDate(selectedTask.milestone_target_date)} />
                <DetailRow
                  label="Estimated effort"
                  value={toHours(selectedTask.estimated_hours)}
                />
                {/* actual_hours is a NOT NULL decimal defaulting to 0.0, so a task
                    nobody has logged time against reports 0 rather than NULL.
                    Treated as "not logged yet" so the dialog never implies work
                    was recorded. */}
                <DetailRow
                  label="Logged effort"
                  value={Number(selectedTask.actual_hours) > 0 ? toHours(selectedTask.actual_hours) : null}
                />
              </dl>
              {Array.isArray(selectedTask.module_features_snapshot) && selectedTask.module_features_snapshot.length > 0 && (
                <div className="mt-3 pt-2 border-top">
                  <div className="small fw-semibold mb-2">
                    Included Module Features ({selectedTask.module_features_snapshot.length})
                  </div>
                  <ul className="list-group list-group-flush">
                    {selectedTask.module_features_snapshot.map((feat, idx) => (
                      <li key={feat.id || idx} className="list-group-item px-0 small">
                        <div className="fw-semibold">{feat.name}</div>
                        {feat.description && <div className="text-muted">{feat.description}</div>}
                        {feat.expected_deliverables && (
                          <div className="mt-1"><strong>Expected deliverables:</strong> {feat.expected_deliverables}</div>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </DetailSection>

            <DetailSection title="Submission & manager feedback" icon="bi-chat-square-quote">
              {Number(selectedTask.rejection_count) > 0 && (
                <div className="alert alert-warning d-flex align-items-center gap-2 py-2 mb-3" role="status">
                  <i className="bi bi-arrow-repeat" aria-hidden="true"></i>
                  <span>
                    Sent back <strong>{selectedTask.rejection_count}×</strong> by your manager.
                    Revise the work and submit it again.
                  </span>
                </div>
              )}

              {selectedTask.submission_note ? (
                <>
                  <h6 className="emp-detail__section-title">Your submission note</h6>
                  <DetailBodyText>{selectedTask.submission_note}</DetailBodyText>
                </>
              ) : null}

              {selectedTask.status === 'UNDER_REVIEW' && (
                <div className="emp-decision emp-decision--pending mt-3">
                  <div className="fw-semibold text-dark">
                    <i className="bi bi-hourglass-split me-2" aria-hidden="true"></i>
                    Submitted and awaiting manager review
                  </div>
                  <div className="emp-decision__by">
                    {selectedTask.submitted_at ? formatDateTime(selectedTask.submitted_at) : 'Your submission is with your manager.'}
                  </div>
                </div>
              )}

              {selectedTask.review_note && (
                <div
                  className={`emp-decision mt-3 ${
                    selectedTask.status === 'COMPLETED' ? 'emp-decision--approved' : 'emp-decision--rejected'
                  }`}
                >
                  <div className="fw-semibold text-dark">
                    <i
                      className={`bi ${selectedTask.status === 'COMPLETED' ? 'bi-check-circle' : 'bi-x-circle'} me-2`}
                      aria-hidden="true"
                    ></i>
                    {selectedTask.status === 'COMPLETED' ? 'Approved by manager' : 'Manager feedback'}
                  </div>
                  {selectedTask.reviewed_at && (
                    <div className="emp-decision__by">{formatDateTime(selectedTask.reviewed_at)}</div>
                  )}
                  <div className="mt-2">
                    <DetailBodyText>{selectedTask.review_note}</DetailBodyText>
                  </div>
                </div>
              )}
            </DetailSection>

            <DetailSection title="Work evidence & links" icon="bi-link-45deg">
              <TaskEvidenceView
                evidence={selectedTask.submission_evidence}
                attachments={detailAttachments}
                emptyMessage="No evidence links or documents attached yet."
              />

              {(isTaskEditable(selectedTask) || selectedTask.status === 'UNDER_REVIEW') && (
                <div className="border-top pt-2">
                  <form onSubmit={handleAddEvidenceLink} className="mb-2">
                    <div className="small fw-semibold mb-2">Add Evidence Link (URL)</div>
                    {evidenceError && <div className="alert alert-danger py-1 px-2 small mb-2" role="alert">{evidenceError}</div>}
                    <div className="row g-2">
                      <div className="col-sm-4">
                        <input
                          type="text"
                          className="form-control form-control-sm"
                          placeholder="Label (e.g. PR #12)"
                          value={evidenceTitle}
                          onChange={(e) => setEvidenceTitle(e.target.value)}
                          disabled={evidenceSubmitting}
                        />
                      </div>
                      <div className="col-sm-6">
                        <input
                          type="text"
                          className="form-control form-control-sm"
                          placeholder="https://..."
                          value={evidenceUrl}
                          onChange={(e) => setEvidenceUrl(e.target.value)}
                          disabled={evidenceSubmitting}
                        />
                      </div>
                      <div className="col-sm-2">
                        <button type="submit" className="btn btn-sm btn-outline-primary w-100" disabled={evidenceSubmitting}>
                          {evidenceSubmitting ? '…' : 'Attach'}
                        </button>
                      </div>
                    </div>
                  </form>
                  <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
                    <label className="small fw-semibold mb-0" htmlFor="task-detail-file-upload">
                      Or Upload Document / Screenshot (max 7 MB):
                    </label>
                    <input
                      id="task-detail-file-upload"
                      type="file"
                      className="form-control form-control-sm"
                      style={{ maxWidth: 280 }}
                      onChange={handleUploadEvidenceFile}
                      disabled={evidenceSubmitting}
                    />
                  </div>
                </div>
              )}
            </DetailSection>

            <DetailSection title="Comments" icon="bi-chat-dots">
              {detailLoading ? (
                <p className="text-muted small mb-0">Loading comments…</p>
              ) : detailComments.length > 0 ? (
                <ul className="list-group list-group-flush mb-3">
                  {detailComments.map((c) => (
                    <li key={c.id} className="list-group-item px-0 small">
                      <strong>{c.author_name}:</strong> {c.body}{' '}
                      <span className="text-muted">({formatDateTime(c.created_at)})</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-muted small mb-2">No comments yet.</p>
              )}

              {isTaskEditable(selectedTask) && (
                <form onSubmit={handleAddComment} className="d-flex gap-2">
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    placeholder="Add a work comment for your manager…"
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    disabled={commentSubmitting}
                  />
                  <button type="submit" className="btn btn-sm btn-outline-primary" disabled={commentSubmitting || !commentText.trim()}>
                    {commentSubmitting ? 'Posting…' : 'Post'}
                  </button>
                </form>
              )}
            </DetailSection>

            <DetailSection title="Task history" icon="bi-clock-history">
              {detailHistory.length === 0 ? (
                <p className="text-muted small mb-0">No history events recorded yet.</p>
              ) : (
                <ul className="list-group list-group-flush">
                  {detailHistory.map((h) => (
                    <li key={h.id} className="list-group-item px-0 small">
                      <div className="d-flex justify-content-between">
                        <strong>{humanise(h.event_type)}</strong>
                        <span className="text-muted">{formatDateTime(h.created_at)}</span>
                      </div>
                      <div className="text-muted">
                        {h.actor_name || 'System'}
                        {h.from_status || h.to_status ? ` · ${h.from_status || '—'} → ${h.to_status || '—'}` : ''}
                      </div>
                      {h.note && <div className="mt-1">{h.note}</div>}
                    </li>
                  ))}
                </ul>
              )}
            </DetailSection>
          </>
        )}
      </DetailModal>

      {/* Submit-for-review dialog. The note is required so a manager always has
          context, and server validation messages appear here and in the top alert. */}
      {submitTask && (
        <div
          className="modal show d-block"
          style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
          tabIndex="-1"
          role="dialog"
          aria-modal="true"
          aria-labelledby="taskSubmitTitle"
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow">
              <div className="modal-header">
                <h5 id="taskSubmitTitle" className="modal-title fw-bold">Submit Task for Review</h5>
                <button type="button" className="btn-close" onClick={closeSubmit} disabled={submitting}></button>
              </div>
              <form onSubmit={handleSubmitForReview}>
                <div className="modal-body">
                  <p className="fw-semibold text-dark mb-1">{submitTask.description}</p>
                  <p className="text-muted small mb-3">
                    Current progress: {readProgress(submitTask)}%. Your manager will review this submission.
                  </p>
                  <div className="mb-3">
                    <label className="form-label fw-semibold" htmlFor="taskSubmissionNote">Submission note</label>
                    <textarea
                      id="taskSubmissionNote"
                      className="form-control"
                      rows="3"
                      required
                      placeholder="Summarise what you completed and anything your manager should check..."
                      value={submissionNote}
                      onChange={(e) => setSubmissionNote(e.target.value)}
                      disabled={submitting}
                    ></textarea>
                  </div>
                  <div className="row g-2 mb-3">
                    <div className="col-sm-6">
                      <label className="form-label small fw-semibold" htmlFor="taskSubmissionGithub">GitHub / PR URL (optional)</label>
                      <input
                        id="taskSubmissionGithub"
                        type="text"
                        className="form-control form-control-sm"
                        placeholder="https://github.com/..."
                        value={submissionGithub}
                        onChange={(e) => setSubmissionGithub(e.target.value)}
                        disabled={submitting}
                      />
                    </div>
                    <div className="col-sm-6">
                      <label className="form-label small fw-semibold" htmlFor="taskSubmissionDemo">Live Demo URL (optional)</label>
                      <input
                        id="taskSubmissionDemo"
                        type="text"
                        className="form-control form-control-sm"
                        placeholder="https://..."
                        value={submissionDemo}
                        onChange={(e) => setSubmissionDemo(e.target.value)}
                        disabled={submitting}
                      />
                    </div>
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-semibold" htmlFor="taskSubmissionDocUrl">Document / Reference URL (optional)</label>
                    <input
                      id="taskSubmissionDocUrl"
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="https://docs.google.com/... or Figma / Drive link"
                      value={submissionDocUrl}
                      onChange={(e) => setSubmissionDocUrl(e.target.value)}
                      disabled={submitting}
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-semibold" htmlFor="taskSubmissionDeliverables">Deliverables (optional)</label>
                    <input
                      id="taskSubmissionDeliverables"
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="Files, modules, or outputs delivered"
                      value={submissionDeliverables}
                      onChange={(e) => setSubmissionDeliverables(e.target.value)}
                      disabled={submitting}
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-semibold" htmlFor="taskSubmissionTesting">Testing Details (optional)</label>
                    <input
                      id="taskSubmissionTesting"
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="Tests run or verification notes"
                      value={submissionTesting}
                      onChange={(e) => setSubmissionTesting(e.target.value)}
                      disabled={submitting}
                    />
                  </div>
                  <div className="border rounded p-2 mb-3 bg-light">
                    <div className="small fw-semibold mb-2">Attach Other URLs &amp; Documents (optional)</div>
                    <div className="row g-2 mb-2">
                      <div className="col-sm-4">
                        <input
                          type="text"
                          className="form-control form-control-sm"
                          placeholder="Label (e.g. Design Doc)"
                          value={submitLinkLabel}
                          onChange={(e) => setSubmitLinkLabel(e.target.value)}
                          disabled={submitting}
                        />
                      </div>
                      <div className="col-sm-6">
                        <input
                          type="text"
                          className="form-control form-control-sm"
                          placeholder="https://..."
                          value={submitLinkUrl}
                          onChange={(e) => setSubmitLinkUrl(e.target.value)}
                          disabled={submitting}
                        />
                      </div>
                      <div className="col-sm-2">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-primary w-100"
                          onClick={handleQueueSubmitLink}
                          disabled={submitting || !submitLinkUrl.trim()}
                        >
                          Add
                        </button>
                      </div>
                    </div>
                    <input
                      type="file"
                      multiple
                      className="form-control form-control-sm"
                      onChange={handleQueueSubmitFiles}
                      disabled={submitting}
                      aria-label="Attach documents or screenshots"
                    />
                    {submissionAttachments.length > 0 && (
                      <ul className="list-group list-group-flush mt-2">
                        {submissionAttachments.map((att) => (
                          <li key={att.id} className="list-group-item px-1 py-1 bg-transparent d-flex justify-content-between align-items-center small">
                            <span className="text-truncate">
                              <i className={`bi ${att.file_base64 ? 'bi-file-earmark-text' : 'bi-link-45deg'} me-1`} aria-hidden="true" />
                              {att.file_name}
                              {att.file_size_bytes ? ` (${formatBytes(att.file_size_bytes)})` : ''}
                            </span>
                            <button
                              type="button"
                              className="btn btn-sm btn-link text-danger p-0 ms-2"
                              onClick={() => setSubmissionAttachments((prev) => prev.filter((item) => item.id !== att.id))}
                              disabled={submitting}
                            >
                              Remove
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  {submissionError && (
                    <div className="alert alert-danger d-flex align-items-center mb-0" role="alert">
                      <i className="bi bi-exclamation-triangle-fill me-2" aria-hidden="true"></i>
                      <div>{submissionError}</div>
                    </div>
                  )}
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-light" onClick={closeSubmit} disabled={submitting}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-success" disabled={submitting}>
                    {submitting ? 'Submitting...' : 'Submit for Review'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </AdminPage>
  );
}
