import React, { useCallback, useState } from 'react';
import AdminPage from '../../../common/components/AdminPage/AdminPage.jsx';
import { ManagerLeaveSection } from '../components/leaves/ManagerLeaveSection.jsx';
import { ApplyLeaveModal } from '../components/leaves/ApplyLeaveModal.jsx';
import '../styles/cmp-tokens.css';

export default function ManagerLeaves() {
  const [balances, setBalances] = useState([]);
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [successMsg, setSuccessMsg] = useState('');

  const handleBalancesLoaded = useCallback((nextBalances) => {
    setBalances(Array.isArray(nextBalances) ? nextBalances : []);
  }, []);

  return (
    <div className="cmp-portal-scope">
      <AdminPage
        title="Leave Requests"
        subtitle="Apply for time off and track HR approval status for your requests."
        actions={
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setShowApplyModal(true)}
          >
            + Apply for Leave
          </button>
        }
      >
        {successMsg && (
          <div className="alert alert-success alert-dismissible fade show mb-3" role="status">
            <span>{successMsg}</span>
            <button type="button" className="btn-close" aria-label="Dismiss" onClick={() => setSuccessMsg('')} />
          </div>
        )}

        {balances.length > 0 && (
          <div className="row g-3 mb-2">
            {balances.map((b) => (
              <div key={b.leave_type} className="col-md-4">
                <div className="card shadow-sm border-0 h-100 p-3">
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <span className="badge bg-primary bg-opacity-10 text-primary fw-semibold">
                      {b.leave_type} LEAVE
                    </span>
                  </div>
                  <div className="d-flex align-items-baseline gap-2 mt-1">
                    <span className="fw-bold fs-2">{b.balance ?? b.total_credited}</span>
                    <span className="text-secondary small">days remaining</span>
                  </div>
                  <div className="text-secondary small mt-2">
                    Credited: {b.total_credited || 0} day{(b.total_credited || 0) === 1 ? '' : 's'}
                    {' · '}Consumed: {b.consumed || 0} day{(b.consumed || 0) === 1 ? '' : 's'}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <ManagerLeaveSection
          refreshKey={refreshKey}
          onApplyLeave={() => setShowApplyModal(true)}
          onBalancesLoaded={handleBalancesLoaded}
          showBalancesEmptyNotice
        />

        {showApplyModal && (
          <ApplyLeaveModal
            onClose={() => setShowApplyModal(false)}
            onSuccess={() => {
              setShowApplyModal(false);
              setSuccessMsg('Leave request submitted to HR for approval.');
              setRefreshKey((k) => k + 1);
            }}
          />
        )}
      </AdminPage>
    </div>
  );
}
