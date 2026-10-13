import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Calendar, Filter } from 'lucide-react';
import api from '../../services/api';
import AppointmentCard from '../../components/AppointmentCard';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';
import DashboardLayout from '../../components/DashboardLayout';
import RescheduleModal from './RescheduleModal';

const MyAppointments = () => {
  const { t } = useTranslation();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('all');
  const [selectedReschedule, setSelectedReschedule] = useState(null);

  const fetchAppointments = async () => {
    try {
      const res = await api.get('/appointments/my');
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

  const handleStatusChange = async (id, newStatus) => {
    if (window.confirm(`Are you sure you want to cancel this appointment?`)) {
      try {
        await api.patch(`/appointments/${id}/status`, { status: newStatus });
        fetchAppointments();
      } catch (err) {
        alert(err.response?.data?.message || 'Failed to update status');
      }
    }
  };

  const filtered = filterStatus === 'all'
    ? appointments
    : appointments.filter((a) => a.status === filterStatus);

  return (
    <DashboardLayout title={t('nav.myAppointments')}>
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1 className="page-title">{t('nav.myAppointments')}</h1>
            <p className="page-subtitle">View your complete visit history and manage active appointments.</p>
          </div>
          <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
            {['all', 'pending', 'confirmed', 'completed', 'cancelled'].map((st) => (
              <button key={st} type="button"
                onClick={() => setFilterStatus(st)}
                className={`btn btn-sm ${filterStatus === st ? 'btn-primary' : 'btn-secondary'}`}
                style={{ textTransform: 'capitalize' }}
              >
                {st === 'all' ? 'All Visits' : t(`status.${st}`)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
          {[1,2,3].map(i => <div key={i} className="skeleton" style={{ height: 120, borderRadius: 10 }} />)}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState title="No Appointments Found" message="You have no records matching the selected status filter." />
      ) : (
        <div>
          {filtered.map((app) => (
            <AppointmentCard key={app._id} appointment={app} userRole="patient"
              onStatusChange={handleStatusChange}
              onReschedule={(a) => setSelectedReschedule(a)}
            />
          ))}
        </div>
      )}

      {selectedReschedule && (
        <RescheduleModal
          isOpen={!!selectedReschedule}
          onClose={() => setSelectedReschedule(null)}
          appointment={selectedReschedule}
          onRescheduled={fetchAppointments}
        />
      )}
    </DashboardLayout>
  );
};

export default MyAppointments;
