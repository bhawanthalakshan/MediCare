import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Users, Shield, Stethoscope, User } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import DashboardLayout from '../../components/DashboardLayout';
import {
  AccountStatusBadge,
  AccountActionButtons,
  AccountConfirmModal,
  AccountNotificationBanner,
  executeAccountAction
} from '../../components/AccountActions';

const ManageUsers = () => {
  const { t } = useTranslation();
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterRole, setFilterRole] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [notification, setNotification] = useState(null);
  const [processingUserId, setProcessingUserId] = useState(null);
  const [confirmModal, setConfirmModal] = useState({ isOpen: false, action: null, account: null });

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const res = await api.get('/admin/users');
        if (res.data.success) {
          setUsers(res.data.data);
        }
      } catch (err) {
        console.error('Failed to load users:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchUsers();
  }, []);

  const handleAccountAction = async (action, account) => {
    if (!account?._id || processingUserId) return;
    setProcessingUserId(account._id);
    setNotification(null);
    try {
      const res = await executeAccountAction(action, account._id);
      if (res.data.success) {
        const updatedUser = res.data.data;
        setUsers((prev) => prev.map((u) => (u._id === updatedUser._id ? updatedUser : u)));
        setNotification({ type: 'success', message: `${account.name}: ${res.data.message}` });
      }
    } catch (err) {
      setNotification({
        type: 'error',
        message: err.response?.data?.message || 'Failed to update account status'
      });
    } finally {
      setProcessingUserId(null);
      setConfirmModal({ isOpen: false, action: null, account: null });
    }
  };

  const getRoleIcon = (role) => {
    if (role === 'admin') return <Shield size={14} style={{ color: 'var(--color-warning)' }} />;
    if (role === 'doctor') return <Stethoscope size={14} style={{ color: 'var(--color-info)' }} />;
    return <User size={14} style={{ color: 'var(--color-primary)' }} />;
  };

  const getRoleBadge = (role) => {
    const classes = { patient: 'badge-confirmed', doctor: 'badge-pending', admin: 'badge-completed' };
    return <span className={`badge ${classes[role] || ''}`}>{role}</span>;
  };

  const filtered = users.filter((u) => {
    const roleMatch = filterRole === 'all' || u.role === filterRole;
    const statusMatch = filterStatus === 'all' || (u.accountStatus || 'active') === filterStatus;
    return roleMatch && statusMatch;
  });

  if (loading) return <DashboardLayout title={t('nav.users')}><LoadingSpinner text="Loading user accounts..." /></DashboardLayout>;

  return (
    <DashboardLayout title={t('nav.users')}>
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1 className="page-title">System Users Directory</h1>
            <p className="page-subtitle">Full platform user account registry by role.</p>
          </div>
          <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
            {['all', 'patient', 'doctor', 'admin'].map((role) => (
              <button key={role} type="button" onClick={() => setFilterRole(role)}
                className={`btn btn-sm ${filterRole === role ? 'btn-primary' : 'btn-secondary'}`}
                style={{ textTransform: 'capitalize' }}>
                {role === 'all' ? 'All Users' : role}
              </button>
            ))}
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap', marginTop: '0.85rem' }}>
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

      <AccountNotificationBanner
        notification={notification}
        onDismiss={() => setNotification(null)}
      />

      <div className="table-container">
        <table className="custom-table">
          <thead>
            <tr>
              <th>Full Name</th>
              <th>Email</th>
              <th>Phone</th>
              <th>Role</th>
              <th>{t('accountActions.statusColumn')}</th>
              <th>Registered</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '2rem', color: 'var(--color-text-muted)' }}>No users found for this filter.</td>
              </tr>
            ) : (
              filtered.map((u) => (
                <tr key={u._id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      {getRoleIcon(u.role)}
                      <strong>{u.name}</strong>
                    </div>
                  </td>
                  <td>{u.email}</td>
                  <td>{u.phone || 'N/A'}</td>
                  <td>{getRoleBadge(u.role)}</td>
                  <td><AccountStatusBadge status={u.accountStatus || 'active'} /></td>
                  <td>{new Date(u.createdAt).toLocaleDateString()}</td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: '0.35rem', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                      <AccountActionButtons
                        account={u}
                        currentUserId={currentUser?._id}
                        processingId={processingUserId}
                        onRequestConfirm={(action, target) => setConfirmModal({ isOpen: true, action, account: target })}
                        onReactivate={(target) => handleAccountAction('reactivate', target)}
                      />
                    </div>
                  </td>
                </tr>
              ))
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

export default ManageUsers;
