import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Users, Mail, Phone, Calendar, MapPin } from 'lucide-react';
import api from '../../services/api';
import LoadingSpinner from '../../components/LoadingSpinner';
import DashboardLayout from '../../components/DashboardLayout';
import {
  AccountStatusBadge,
  AccountActionButtons,
  AccountConfirmModal,
  AccountNotificationBanner,
  executeAccountAction
} from '../../components/AccountActions';

const ManagePatients = () => {
  const { t } = useTranslation();
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('all');
  const [notification, setNotification] = useState(null);
  const [processingUserId, setProcessingUserId] = useState(null);
  const [confirmModal, setConfirmModal] = useState({ isOpen: false, action: null, account: null });

  useEffect(() => {
    const fetchPatients = async () => {
      try {
        const res = await api.get('/admin/patients');
        if (res.data.success) setPatients(res.data.data);
      } catch (err) {
        console.error('Failed to fetch patients:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchPatients();
  }, []);

  const toPatientAccount = (patient) => ({
    _id: patient.userId?._id,
    name: patient.userId?.name || 'N/A',
    email: patient.userId?.email || 'N/A',
    role: 'patient',
    accountStatus: patient.userId?.accountStatus || 'active',
    extraLabel: 'Phone',
    extraValue: patient.userId?.phone || '—'
  });

  const applyUpdatedUser = (updatedUser) => {
    setPatients((prev) =>
      prev.map((p) =>
        p.userId && p.userId._id === updatedUser._id
          ? {
              ...p,
              userId: {
                ...p.userId,
                accountStatus: updatedUser.accountStatus,
                deactivatedAt: updatedUser.deactivatedAt,
                deletedAt: updatedUser.deletedAt
              }
            }
          : p
      )
    );
  };

  const handleAccountAction = async (action, account) => {
    if (!account?._id || processingUserId) return;
    setProcessingUserId(account._id);
    setNotification(null);
    try {
      const res = await executeAccountAction(action, account._id);
      if (res.data.success) {
        applyUpdatedUser(res.data.data);
        setNotification({ type: 'success', message: `${account.name}: ${res.data.message}` });
      }
    } catch (err) {
      setNotification({
        type: 'error',
        message: err.response?.data?.message || 'Failed to update patient account status'
      });
    } finally {
      setProcessingUserId(null);
      setConfirmModal({ isOpen: false, action: null, account: null });
    }
  };

  const filteredPatients = filterStatus === 'all'
    ? patients
    : patients.filter((p) => (p.userId?.accountStatus || 'active') === filterStatus);

  if (loading) return <DashboardLayout title={t('nav.patients')}><LoadingSpinner text="Fetching patient registry..." /></DashboardLayout>;

  return (
    <DashboardLayout title={t('nav.patients')}>
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1 className="page-title">Registered Patients</h1>
            <p className="page-subtitle">Manage patient accounts and personal profile details.</p>
          </div>
          <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
            {['all', 'active', 'deactivated', 'deleted'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setFilterStatus(st)}
                className={`btn btn-sm ${filterStatus === st ? 'btn-primary' : 'btn-secondary'}`}
              >
                {st === 'all' ? t('accountActions.allStatuses') : t(`status.${st}`)}
              </button>
            ))}
          </div>
        </div>
      </div>

      <AccountNotificationBanner
        notification={notification}
        onDismiss={() => setNotification(null)}
      />

      <div className="table-container">
        <table className="custom-table">
          <thead>
            <tr>
              <th>Patient Name</th>
              <th>Email Address</th>
              <th>Phone</th>
              <th>Gender</th>
              <th>Address</th>
              <th>Registered</th>
              <th>{t('accountActions.statusColumn')}</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredPatients.length === 0 ? (
              <tr><td colSpan={8} style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--color-text-muted)' }}>No patients found for this filter.</td></tr>
            ) : (
              filteredPatients.map((p) => {
                const account = toPatientAccount(p);
                return (
                <tr key={p._id}>
                  <td><strong>{p.userId?.name || 'N/A'}</strong></td>
                  <td style={{ color: 'var(--color-text-muted)' }}>{p.userId?.email || 'N/A'}</td>
                  <td>{p.userId?.phone || '—'}</td>
                  <td style={{ textTransform: 'capitalize' }}>{p.gender || 'Unspecified'}</td>
                  <td>{p.address || '—'}</td>
                  <td style={{ color: 'var(--color-text-muted)' }}>{new Date(p.createdAt).toLocaleDateString()}</td>
                  <td><AccountStatusBadge status={account.accountStatus} /></td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: '0.35rem', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                      <AccountActionButtons
                        account={account}
                        processingId={processingUserId}
                        onRequestConfirm={(action, target) => setConfirmModal({ isOpen: true, action, account: target })}
                        onReactivate={(target) => handleAccountAction('reactivate', target)}
                      />
                    </div>
                  </td>
                </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <AccountConfirmModal
        modalState={confirmModal}
        onClose={() => setConfirmModal({ isOpen: false, action: null, account: null })}
        onConfirm={() => handleAccountAction(confirmModal.action, confirmModal.account)}
        processing={Boolean(processingUserId)}
      />
    </DashboardLayout>
  );
};

export default ManagePatients;
