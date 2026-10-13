import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Calendar, Filter } from 'lucide-react';
import api from '../../services/api';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';
import DashboardLayout from '../../components/DashboardLayout';

const ManageAppointments = () => {
  const { t } = useTranslation();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('all');

  const fetchAppointments = async () => {
    try {
      const res = await api.get('/admin/appointments');
      if (res.data.success) {
        setAppointments(res.data.data);
      }
    } catch (err) {
      console.error('Failed to load appointments:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAppointments();
  }, []);

  const filtered = filterStatus === 'all'
    ? appointments
    : appointments.filter((a) => a.status === filterStatus);

  return (
    <DashboardLayout title="Appointments">
      <div className="page-header">
        <div>
          <h1 className="page-title">Platform Appointments Registry</h1>
          <p className="page-subtitle">Complete audit log of all system appointments</p>
        </div>

        <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
          {['all', 'pending', 'confirmed', 'completed', 'cancelled', 'rejected'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setFilterStatus(st)}
              className={`btn btn-sm ${filterStatus === st ? 'btn-primary' : 'btn-secondary'}`}
              style={{ textTransform: 'capitalize' }}
            >
              {st === 'all' ? 'All' : t(`status.${st}`)}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <LoadingSpinner text="Loading appointment registry..." />
      ) : filtered.length === 0 ? (
        <EmptyState title="No Appointments Found" message="No records match the selected status filter." />
      ) : (
        <div className="table-container">
          <table className="custom-table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Patient</th>
                <th>Doctor</th>
                <th>Specialization</th>
                <th>Date</th>
                <th>Time</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((app) => (
                <tr key={app._id}>
                  <td><strong style={{ color: 'var(--color-primary)', fontSize: '0.8rem' }}>{app.appointmentReference}</strong></td>
                  <td>{app.patientId?.userId?.name || 'N/A'}</td>
                  <td>Dr. {app.doctorId?.userId?.name || 'N/A'}</td>
                  <td>{app.doctorId?.specializationId?.name || 'N/A'}</td>
                  <td>{app.date}</td>
                  <td>{app.time}</td>
                  <td><span className={`badge badge-${app.status}`}>{t(`status.${app.status}`)}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </DashboardLayout>
  );
};

export default ManageAppointments;
