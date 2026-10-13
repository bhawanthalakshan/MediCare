import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Users, Mail, Phone, Calendar, MapPin } from 'lucide-react';
import api from '../../services/api';
import LoadingSpinner from '../../components/LoadingSpinner';
import DashboardLayout from '../../components/DashboardLayout';

const ManagePatients = () => {
  const { t } = useTranslation();
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);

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

  if (loading) return <DashboardLayout title={t('nav.patients')}><LoadingSpinner text="Fetching patient registry..." /></DashboardLayout>;

  return (
    <DashboardLayout title={t('nav.patients')}>
      <div className="page-header">
        <h1 className="page-title">Registered Patients</h1>
        <p className="page-subtitle">Manage patient accounts and personal profile details.</p>
      </div>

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
            </tr>
          </thead>
          <tbody>
            {patients.length === 0 ? (
              <tr><td colSpan={6} style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--color-text-muted)' }}>No patients registered yet.</td></tr>
            ) : (
              patients.map((p) => (
                <tr key={p._id}>
                  <td><strong>{p.userId?.name || 'N/A'}</strong></td>
                  <td style={{ color: 'var(--color-text-muted)' }}>{p.userId?.email || 'N/A'}</td>
                  <td>{p.userId?.phone || '—'}</td>
                  <td style={{ textTransform: 'capitalize' }}>{p.gender || 'Unspecified'}</td>
                  <td>{p.address || '—'}</td>
                  <td style={{ color: 'var(--color-text-muted)' }}>{new Date(p.createdAt).toLocaleDateString()}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </DashboardLayout>
  );
};

export default ManagePatients;
