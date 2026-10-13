import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Search, Filter, Stethoscope } from 'lucide-react';
import api from '../../services/api';
import DoctorCard from '../../components/DoctorCard';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';

const Doctors = () => {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();

  const [doctors, setDoctors]             = useState([]);
  const [specializations, setSpecializations] = useState([]);
  const [loading, setLoading]             = useState(true);

  const [searchTerm, setSearchTerm]   = useState(searchParams.get('search') || '');
  const [selectedSpec, setSelectedSpec] = useState(searchParams.get('specialization') || '');

  useEffect(() => {
    api.get('/specializations').then(res => {
      if (res.data.success) setSpecializations(res.data.data);
    }).catch(console.error);
  }, []);

  useEffect(() => {
    setLoading(true);
    let params = [];
    if (searchTerm)  params.push(`search=${encodeURIComponent(searchTerm)}`);
    if (selectedSpec) params.push(`specialization=${selectedSpec}`);
    const qs = params.length ? `?${params.join('&')}` : '';

    api.get(`/doctors${qs}`).then(res => {
      if (res.data.success) setDoctors(res.data.data);
    }).catch(console.error).finally(() => setLoading(false));
  }, [searchTerm, selectedSpec]);

  const handleSearchChange = (e) => {
    const val = e.target.value;
    setSearchTerm(val);
    const sp = {};
    if (val) sp.search = val;
    if (selectedSpec) sp.specialization = selectedSpec;
    setSearchParams(sp);
  };

  const handleSpecChange = (e) => {
    const val = e.target.value;
    setSelectedSpec(val);
    const sp = {};
    if (searchTerm) sp.search = searchTerm;
    if (val) sp.specialization = val;
    setSearchParams(sp);
  };

  return (
    <div>
      {/* Page header */}
      <section style={{ background: '#fff', borderBottom: '1px solid var(--color-border)', padding: '2.5rem 0 2rem' }}>
        <div className="container">
          <h1 style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--color-navy)', letterSpacing: '-0.025em', marginBottom: '0.35rem' }}>
            {t('doctors.title')}
          </h1>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.95rem', marginBottom: '1.5rem' }}>
            Search and filter verified medical specialists across Sri Lanka.
          </p>

          {/* Filter bar */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.875rem' }}>
            <div style={{ position: 'relative' }}>
              <Search size={15} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-faint)', pointerEvents: 'none' }} />
              <input
                type="text"
                className="form-input"
                placeholder={t('doctors.searchPlaceholder')}
                value={searchTerm}
                onChange={handleSearchChange}
                style={{ paddingLeft: '2.4rem' }}
              />
            </div>
            <div style={{ position: 'relative' }}>
              <Filter size={15} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-faint)', pointerEvents: 'none' }} />
              <select
                className="form-select"
                value={selectedSpec}
                onChange={handleSpecChange}
                style={{ paddingLeft: '2.4rem' }}
              >
                <option value="">{t('doctors.allSpecializations')}</option>
                {specializations.map(s => (
                  <option key={s._id} value={s._id}>{s.name}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </section>

      {/* Doctors grid */}
      <div className="container" style={{ padding: '2rem 1rem' }}>
        {loading ? (
          <div className="doctor-grid">
            {[1,2,3,4,5,6].map(i => (
              <div key={i} style={{ borderRadius: 'var(--radius-lg)', overflow: 'hidden', border: '1px solid var(--color-border)', background: 'var(--color-surface)' }}>
                <div className="skeleton" style={{ height: 180 }} />
                <div style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                  <div className="skeleton" style={{ height: 18, width: '60%', borderRadius: 4 }} />
                  <div className="skeleton" style={{ height: 14, width: '80%', borderRadius: 4 }} />
                  <div className="skeleton" style={{ height: 14, width: '45%', borderRadius: 4 }} />
                  <div className="skeleton" style={{ height: 38, borderRadius: 6, marginTop: '0.5rem' }} />
                </div>
              </div>
            ))}
          </div>
        ) : doctors.length === 0 ? (
          <EmptyState
            icon={<Stethoscope size={28} />}
            title="No Doctors Found"
            message={t('doctors.noDoctors')}
          />
        ) : (
          <>
            <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', marginBottom: '1.25rem' }}>
              {doctors.length} specialist{doctors.length !== 1 ? 's' : ''} found
            </p>
            <div className="doctor-grid">
              {doctors.map(doc => <DoctorCard key={doc._id} doctor={doc} />)}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default Doctors;
