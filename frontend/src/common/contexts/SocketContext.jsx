/* eslint-disable react-refresh/only-export-components */
/* eslint-disable react-hooks/set-state-in-effect */
import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { useAuth } from './AuthContext.jsx';
import { connectSocket, disconnectSocket } from '../../socket.js';
import { useAppDispatch } from '../../store/hooks.js';
import { addLead, updateLeadItem } from '../../store/slices/leadsSlice.js';
import { addFeedItem, removeFeedItem } from '../../store/slices/feedSlice.js';

const SocketContext = createContext(null);

const TASK_EVENTS = [
  'task_assigned',
  'task_started',
  'task_progress_updated',
  'task_submitted',
  'task_approved',
  'task_rejected',
  'task_updated'
];

const LEAVE_EVENTS = [
  'leave_applied',
  'leave_status_updated',
  'leave_cancelled',
  'leave_updated'
];

export const SocketProvider = ({ children }) => {
  const { isAuthenticated, socketToken, user } = useAuth();
  const dispatch = useAppDispatch();
  const [socket, setSocket] = useState(null);
  const seenEventIdsRef = useRef(new Set());
  const wasConnectedRef = useRef(false);

  useEffect(() => {
    if (isAuthenticated && socketToken) {
      const s = connectSocket(socketToken);
      setSocket(s);

      const handleConnect = () => {
        if (wasConnectedRef.current) {
          window.dispatchEvent(new CustomEvent('ethiroli:socket-reconnected'));
        }
        wasConnectedRef.current = true;
      };

      const taskHandlers = {};
      for (const eventName of TASK_EVENTS) {
        taskHandlers[eventName] = (payload) => {
          const eventId = payload?.eventId;
          if (eventId) {
            if (seenEventIdsRef.current.has(eventId)) return;
            seenEventIdsRef.current.add(eventId);
            if (seenEventIdsRef.current.size > 200) {
              const first = seenEventIdsRef.current.values().next().value;
              seenEventIdsRef.current.delete(first);
            }
          }
          window.dispatchEvent(new CustomEvent('ethiroli:task-event', {
            detail: { event: eventName, payload }
          }));
        };
        s.on(eventName, taskHandlers[eventName]);
      }

      const leaveHandlers = {};
      for (const eventName of LEAVE_EVENTS) {
        leaveHandlers[eventName] = (payload) => {
          window.dispatchEvent(new CustomEvent('ethiroli:leave-event', {
            detail: { event: eventName, payload }
          }));
        };
        s.on(eventName, leaveHandlers[eventName]);
      }

      s.on('connect', handleConnect);

      // Generic events
      s.on('lead_created', (lead) => {
        dispatch(addLead(lead));
      });

      s.on('lead_status_changed', (payload) => {
        dispatch(updateLeadItem({ id: payload.id, status: payload.status }));
      });

      s.on('new_activity', (activity) => {
        dispatch(addFeedItem(activity));
        const text = activity?.payload?.message || activity?.message;
        if (text && Notification.permission === 'granted') {
          new Notification('Ethiroli Alert', { body: text });
        }
      });

      s.on('contact_enquiry_deleted', (payload) => {
        dispatch(removeFeedItem({ entity_id: payload?.inquiry_id }));
      });

      // HR-specific live data events
      if (user?.role === 'HR' || user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN') {
        s.on('hr_attendance_update', (data) => {
          console.log('[LIVE] Attendance updated:', data);
          dispatch(addFeedItem({
            event_type: 'ATTENDANCE_UPDATE',
            entity_type: 'Attendance',
            message: `Attendance recorded: ${data.employee?.full_name || 'Unknown'} - ${data.status}`,
            entity_id: data.id,
            created_at: data.timestamp
          }));
        });

        s.on('hr_leave_request', (data) => {
          console.log('[LIVE] Leave request updated:', data);
          dispatch(addFeedItem({
            event_type: 'LEAVE_REQUEST',
            entity_type: 'Leave',
            message: `Leave ${data.action}: ${data.employee?.full_name || 'Unknown'} (${data.leaveType})`,
            entity_id: data.id,
            created_at: data.timestamp
          }));
        });

        s.on('hr_employee_update', (data) => {
          console.log('[LIVE] Employee updated:', data);
          dispatch(addFeedItem({
            event_type: 'EMPLOYEE_UPDATE',
            entity_type: 'Employee',
            message: `Employee record updated`,
            entity_id: data.id,
            created_at: data.timestamp
          }));
        });
      }

      return () => {
        s.off('connect', handleConnect);
        for (const eventName of TASK_EVENTS) {
          s.off(eventName, taskHandlers[eventName]);
        }
        for (const eventName of LEAVE_EVENTS) {
          s.off(eventName, leaveHandlers[eventName]);
        }
        s.off('lead_created');
        s.off('lead_status_changed');
        s.off('new_activity');
        s.off('contact_enquiry_deleted');
        s.off('hr_attendance_update');
        s.off('hr_leave_request');
        s.off('hr_employee_update');
        disconnectSocket();
        wasConnectedRef.current = false;
        setSocket(null);
      };
    } else {
      disconnectSocket();
      setSocket(null);
    }
  }, [isAuthenticated, socketToken, user?.role, dispatch]);

  return (
    <SocketContext.Provider value={socket}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
