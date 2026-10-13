import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Award, Clock, ArrowRight, Stethoscope } from 'lucide-react';
import { getDoctorImageUrl, handleImageError } from '../utils/imageHelper';

const DoctorCard = ({ doctor }) => {
  const { t } = useTranslation();

  const doctorName = doctor.userId?.name || 'Dr. Specialist';
  const specName   = doctor.specializationId?.name || 'General Medicine';
  const experience = doctor.experience;
  const bio        = doctor.bio || doctor.biography || '';
  const fee        = doctor.consultationFee;

  return (
    <div className="doctor-card">
      {/* Photo */}
      <div className="doctor-card-image">
        <img
          src={getDoctorImageUrl(doctor.profileImage)}
          alt={doctorName}
          onError={handleImageError}
          loading="lazy"
        />
        <span className="doctor-card-spec-badge">{specName}</span>
      </div>

      {/* Body */}
      <div className="doctor-card-body">
        <h3 className="doctor-card-name">Dr. {doctorName}</h3>

        {doctor.qualification && (
          <div className="doctor-card-qual">
            <Award size={13} />
            <span>{doctor.qualification}</span>
          </div>
        )}

        <div className="doctor-card-meta">
          {experience != null && (
            <span className="doctor-card-meta-item">
              <Clock size={13} />
              {experience} {t('doctors.experience')}
            </span>
          )}
          {doctor.licenseNumber && (
            <span className="doctor-card-meta-item" style={{ color: 'var(--color-success)' }}>
              <Stethoscope size={13} />
              SLMC Licensed
            </span>
          )}
        </div>

        {bio && <p className="doctor-card-bio">{bio}</p>}

        <div className="doctor-card-footer">
          {fee != null ? (
            <span className="doctor-card-fee">Rs. {fee.toLocaleString()}</span>
          ) : (
            <span style={{ fontSize: '0.8rem', color: 'var(--color-text-faint)' }}>—</span>
          )}
          <Link
            to={`/doctors/${doctor._id}`}
            className="btn btn-primary btn-sm"
            style={{ gap: '0.35rem' }}
          >
            {t('doctors.viewProfile')}
            <ArrowRight size={13} />
          </Link>
        </div>
      </div>
    </div>
  );
};

export default DoctorCard;
