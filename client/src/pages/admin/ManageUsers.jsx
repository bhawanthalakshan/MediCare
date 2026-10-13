import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Users, Shield, Stethoscope, User } from 'lucide-react';
import api from '../../services/api';
import LoadingSpinner from '../../components/LoadingSpinner';
import DashboardLayout from '../../components/DashboardLayout';

const ManageUsers = () => {
  const { t } = useTranslation();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterRole, setFilterRole] = useState('all');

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

  const getRoleIcon = (role) => {
    if (role === 'admin') return <Shield size={14} style={{ color: 'var(--color-warning)' }} />;
    if (role === 'doctor') return <Stethoscope size={14} style={{ color: 'var(--color-info)' }} />;
    return <User size={14} style={{ color: 'var(--color-primary)' }} />;
  };

  const getRoleBadge = (role) => {
    const classes = { patient: 'badge-confirmed', doctor: 'badge-pending', admin: 'badge-completed' };
    return <span className={`badge ${classes[role] || ''}`}>{role}</span>;
  };

  const filtered = filterRole === 'all' ? users : users.filter((u) => u.role === filterRole);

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
      </div>

      <div className="table-container">
        <table className="custom-table">
          <thead>
            <tr>
              <th>Full Name</th>
              <th>Email</th>
              <th>Phone</th>
              <th>Role</th>
              <th>Registered</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} style={{ textAlign: 'center', padding: '2rem', color: 'var(--color-text-muted)' }}>No users found for this filter.</td>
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
                  <td>{new Date(u.createdAt).toLocaleDateString()}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </DashboardLayout>
  );
};

export default ManageUsers;
