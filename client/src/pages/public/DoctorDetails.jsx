import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Award, Clock, Calendar, CheckCircle, Stethoscope, ArrowLeft, ShieldCheck, DollarSign } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import BookAppointmentModal from '../patient/BookAppointmentModal';
import { getDoctorImageUrl, handleImageError } from '../../utils/imageHelper';

const DoctorDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { user } = useAuth();

  const [doctor, setDoctor] = useState(null);
  const [availabilities, setAvailabilities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isBookingOpen, setIsBookingOpen] = useState(false);

  const fetchAvailability = useCallback(async () => {
    try {
      const availRes = await api.get(`/doctors/${id}/availability`);
      if (availRes.data.success) setAvailabilities(availRes.data.data);
    } catch (err) {
      console.error('Failed to refresh doctor availability:', err);
    }
  }, [id]);

  useEffect(() => {
    const fetchDoctorDetails = async () => {
      try {
        const [docRes, availRes] = await Promise.all([
          api.get(`/doctors/${id}`),
          api.get(`/doctors/${id}/availability`)
        ]);

        if (docRes.data.success) setDoctor(docRes.data.data);
        if (availRes.data.success) setAvailabilities(availRes.data.data);
      } catch (err) {
        console.error('Failed to load doctor details:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchDoctorDetails();
  }, [id]);

  useEffect(() => {
    const handleFocus = () => {
      fetchAvailability();
    };
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [fetchAvailability]);

  const handleBookClick = () => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (user.role !== 'patient') {
      alert('Only patients can book appointments. Please log in with a patient account.');
      return;
    }
    fetchAvailability();
    setIsBookingOpen(true);
  };

  if (loading) return <div className="container" style={{ padding: '4rem 0' }}><LoadingSpinner text="Loading doctor profile..." /></div>;
  if (!doctor) return <div className="container" style={{ padding: '4rem 0' }}><div className="card" style={{ textAlign: 'center', padding: '3rem' }}><h3>Doctor not found.</h3><button onClick={() => navigate('/doctors')} className="btn btn-primary" style={{ marginTop: '1rem' }}>Browse Doctors</button></div></div>;

  const doctorName = doctor.userId ? doctor.userId.name : 'Dr. Specialist';
  const specName = doctor.specializationId ? doctor.specializationId.name : 'General Specialist';
  const consultationFee = doctor.consultationFee ? `LKR ${Number(doctor.consultationFee).toLocaleString()}` : null;
  const availableSlots = availabilities.filter((a) => a.isAvailable);

  return (
    <div className="container" style={{ padding: '2.5rem 0 4rem' }}>
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="btn btn-secondary btn-sm"
        style={{ marginBottom: '1.75rem', gap: '0.4rem' }}
      >
        <ArrowLeft size={16} /> {t('actions.back')}
      </button>

      <div className="doctor-details-layout">
        {/* Profile Card */}
        <div className="card" style={{ textAlign: 'center', padding: '2.25rem 1.75rem' }}>
          <div style={{ position: 'relative', display: 'inline-block', marginBottom: '1.25rem' }}>
            <img
              src={getDoctorImageUrl(doctor.profileImage)}
              alt={doctorName}
              onError={handleImageError}
              style={{
                width: '140px',
                height: '140px',
                borderRadius: '50%',
                objectFit: 'cover',
                border: '4px solid #F0FDFA',
                boxShadow: '0 4px 12px rgba(15, 118, 110, 0.15)'
              }}
            />
            <span style={{
              position: 'absolute',
              bottom: '4px',
              right: '4px',
              backgroundColor: '#10B981',
              color: '#FFFFFF',
              borderRadius: '50%',
              padding: '4px',
              display: 'flex',
              border: '2px solid #FFFFFF'
            }}>
              <CheckCircle size={16} />
            </span>
          </div>

          <span className="badge badge-confirmed" style={{ fontSize: '0.8rem', padding: '0.35rem 0.85rem', marginBottom: '0.75rem', display: 'inline-block' }}>
            {specName}
          </span>

          <h2 style={{ fontSize: '1.4rem', fontWeight: '800', color: 'var(--color-navy)', marginBottom: '0.35rem' }}>
            {doctorName.startsWith('Dr.') ? doctorName : `Dr. ${doctorName}`}
          </h2>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem', marginBottom: '1.5rem', fontWeight: '500' }}>
            {doctor.qualification || 'Certified Medical Practitioner'}
          </p>

          <div style={{ borderTop: '1px solid var(--color-border)', borderBottom: '1px solid var(--color-border)', padding: '1rem 0', margin: '1rem 0', fontSize: '0.875rem', textAlign: 'left', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <Clock size={16} style={{ color: 'var(--color-primary)' }} /> {t('doctors.experience')}
              </span>
              <strong style={{ color: 'var(--color-navy)' }}>{doctor.experience || 0} years</strong>
            </div>

            {doctor.licenseNumber && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <ShieldCheck size={16} style={{ color: 'var(--color-primary)' }} /> {t('doctors.license')}
                </span>
                <strong style={{ color: 'var(--color-navy)', fontFamily: 'monospace' }}>{doctor.licenseNumber}</strong>
              </div>
            )}

            {consultationFee && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <DollarSign size={16} style={{ color: 'var(--color-primary)' }} /> Consultation Fee
                </span>
                <strong style={{ color: 'var(--color-primary)', fontSize: '1rem', fontWeight: '700' }}>{consultationFee}</strong>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleBookClick}
            className="btn btn-primary btn-lg"
            style={{ width: '100%', marginTop: '0.5rem', boxShadow: '0 4px 12px rgba(15, 118, 110, 0.2)' }}
          >
            <Calendar size={18} /> {t('doctors.bookNow')}
          </button>
        </div>

        {/* Bio & Availability Schedule */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Biography Card */}
          <div className="card" style={{ padding: '2rem' }}>
            <h3 style={{ fontSize: '1.15rem', fontWeight: '700', color: 'var(--color-navy)', marginBottom: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Stethoscope size={20} style={{ color: 'var(--color-primary)' }} /> {t('doctors.bio')}
            </h3>
            <p style={{ fontSize: '0.95rem', color: 'var(--color-text-main)', lineHeight: '1.65' }}>
              {doctor.bio || 'Consultant medical specialist committed to evidence-based healthcare delivery, patient education, and compassionate clinical management.'}
            </p>
          </div>

          {/* Availability Schedule Card */}
          <div className="card" style={{ padding: '2rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.5rem' }}>
              <h3 style={{ fontSize: '1.15rem', fontWeight: '700', color: 'var(--color-navy)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Calendar size={20} style={{ color: 'var(--color-primary)' }} /> {t('doctors.availableSlots')}
              </h3>
              <span style={{ fontSize: '0.825rem', color: 'var(--color-text-muted)' }}>
                {availableSlots.length} slots available
              </span>
            </div>

            {availableSlots.length === 0 ? (
              <div style={{ padding: '2rem', textAlign: 'center', backgroundColor: '#F8FAFC', borderRadius: 'var(--radius-md)', border: '1px dashed var(--color-border)' }}>
                <p style={{ fontSize: '0.9rem', color: 'var(--color-text-muted)', marginBottom: 0 }}>
                  No published consultation slots currently available. Please check back later or select another specialist.
                </p>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: '0.85rem' }}>
                {availableSlots.map((slot) => (
                  <div
                    key={slot._id}
                    style={{
                      padding: '0.85rem 1rem',
                      border: '1px solid #CCFBF1',
                      borderRadius: 'var(--radius-md)',
                      backgroundColor: '#F0FDFA',
                      fontSize: '0.85rem',
                      textAlign: 'center',
                      transition: 'transform var(--transition-fast)'
                    }}
                  >
                    <div style={{ fontWeight: '700', color: 'var(--color-navy)', marginBottom: '0.2rem' }}>
                      {slot.date}
                    </div>
                    <div style={{ color: 'var(--color-primary)', fontSize: '0.825rem', fontWeight: '600' }}>
                      {slot.startTime} – {slot.endTime}
                    </div>
                    <div style={{ marginTop: '0.4rem' }}>
                      <span className="badge badge-confirmed" style={{ fontSize: '0.7rem', padding: '0.2rem 0.5rem' }}>
                        Available
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Booking Modal */}
      {isBookingOpen && (
        <BookAppointmentModal
          isOpen={isBookingOpen}
          onClose={() => setIsBookingOpen(false)}
          doctor={doctor}
          availabilities={availableSlots}
          onBookingSuccess={fetchAvailability}
        />
      )}
    </div>
  );
};

export default DoctorDetails;
