import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { BarChart2, PieChart } from 'lucide-react';
import api from '../../services/api';
import LoadingSpinner from '../../components/LoadingSpinner';
import DashboardLayout from '../../components/DashboardLayout';

const Reports = () => {
  const { t } = useTranslation();
  const [reportData, setReportData] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchReportData = async () => {
      try {
        const [reportRes, dashRes] = await Promise.all([
          api.get('/admin/reports'),
          api.get('/admin/dashboard')
        ]);
        if (reportRes.data.success) setReportData(reportRes.data.data);
        if (dashRes.data.success) setStats(dashRes.data.data);
      } catch (err) {
        console.error('Failed to load report data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchReportData();
  }, []);

  if (loading) return <DashboardLayout title={t('nav.reports')}><LoadingSpinner text="Generating analytics report..." /></DashboardLayout>;

  const total = stats?.totalAppointments || 0;
  const getPercentage = (count) => total > 0 ? ((count / total) * 100).toFixed(1) : '0.0';

  return (
    <DashboardLayout title={t('nav.reports')}>
      <div className="page-header">
        <div>
          <h1 className="page-title">System Analytics & Reports</h1>
          <p className="page-subtitle">
            Platform performance metrics and appointment distribution analytics
          </p>
        </div>
      </div>

      {stats && (
        <div className="grid-2col-responsive" style={{ gap: '1.5rem', marginBottom: '1.5rem' }}>
          {/* Appointment Breakdown Card */}
          <div className="card">
            <h3 style={{ fontSize: '1.15rem', fontWeight: '600', color: 'var(--color-navy)', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <BarChart2 size={20} style={{ color: 'var(--color-primary)' }} /> Appointment Status Distribution
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {[
                { key: 'pending', count: stats.statusCounts.pending, color: 'var(--color-warning)' },
                { key: 'confirmed', count: stats.statusCounts.confirmed, color: 'var(--color-info)' },
                { key: 'completed', count: stats.statusCounts.completed, color: 'var(--color-success)' },
                { key: 'cancelled', count: stats.statusCounts.cancelled, color: 'var(--color-danger)' },
                { key: 'rejected', count: stats.statusCounts.rejected, color: '#9CA3AF' },
              ].map(({ key, count, color }) => (
                <div key={key}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '0.3rem' }}>
                    <span style={{ textTransform: 'capitalize', fontWeight: '500' }}>{t(`status.${key}`)}</span>
                    <span style={{ color: 'var(--color-text-muted)' }}>{count} ({getPercentage(count)}%)</span>
                  </div>
                  <div style={{ height: '8px', backgroundColor: '#F1F5F9', borderRadius: '4px', overflow: 'hidden' }}>
                    <div style={{
                      height: '100%',
                      width: `${getPercentage(count)}%`,
                      backgroundColor: color,
                      borderRadius: '4px',
                      transition: 'width 0.5s ease'
                    }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Specialization Distribution */}
          <div className="card">
            <h3 style={{ fontSize: '1.15rem', fontWeight: '600', color: 'var(--color-navy)', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <PieChart size={20} style={{ color: 'var(--color-primary)' }} /> Doctors per Specialization
            </h3>

            {reportData?.specializationDistribution?.length === 0 ? (
              <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>No specialization data available.</p>
            ) : (
              <div className="table-container" style={{ border: 'none', boxShadow: 'none' }}>
                <table className="custom-table" style={{ fontSize: '0.85rem' }}>
                  <thead>
                    <tr>
                      <th>Department</th>
                      <th style={{ textAlign: 'right' }}>Registered Doctors</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(reportData?.specializationDistribution || []).map((spec) => (
                      <tr key={spec.id}>
                        <td>{spec.name}</td>
                        <td style={{ textAlign: 'right', fontWeight: '600', color: 'var(--color-navy)' }}>{spec.doctorCount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Platform Summary Box */}
      {stats && (
        <div className="card">
          <h3 style={{ fontSize: '1.15rem', fontWeight: '600', color: 'var(--color-navy)', marginBottom: '1.25rem' }}>
            Platform Summary Statistics
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '1rem' }}>
            {[
              { label: 'Total Patients', value: stats.totalPatients },
              { label: 'Total Doctors', value: stats.totalDoctors },
              { label: 'Total Appointments', value: stats.totalAppointments },
              { label: 'Medical Departments', value: stats.totalSpecializations },
            ].map(({ label, value }) => (
              <div key={label} style={{ textAlign: 'center', padding: '1rem', backgroundColor: '#F8FAFC', borderRadius: '8px' }}>
                <div style={{ fontSize: '2rem', fontWeight: '800', color: 'var(--color-navy)' }}>{value}</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginTop: '0.2rem' }}>{label}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default Reports;
