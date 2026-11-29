import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Stethoscope, UserPlus, Award, CheckCircle, AlertCircle, Edit2 } from 'lucide-react';
import api from '../../services/api';
import LoadingSpinner from '../../components/LoadingSpinner';
import Modal from '../../components/Modal';
import ImageUpload from '../../components/ImageUpload';
import { getDoctorImageUrl, handleImageError } from '../../utils/imageHelper';
import DashboardLayout from '../../components/DashboardLayout';
import {
  AccountStatusBadge,
  AccountActionButtons,
  AccountConfirmModal,
  AccountNotificationBanner,
  executeAccountAction
} from '../../components/AccountActions';

const ManageDoctors = () => {
  const { t } = useTranslation();
  const [doctors, setDoctors] = useState([]);
  const [specializations, setSpecializations] = useState([]);
  const [loading, setLoading] = useState(true);

  // Add Doctor Modal state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [specializationId, setSpecializationId] = useState('');
  const [qualification, setQualification] = useState('');
  const [experience, setExperience] = useState(0);
  const [licenseNumber, setLicenseNumber] = useState('');
  const [bio, setBio] = useState('');
  const [profileImageFile, setProfileImageFile] = useState(null);
  const [addError, setAddError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Edit Doctor Modal state
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingDoctorId, setEditingDoctorId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editSpecializationId, setEditSpecializationId] = useState('');
  const [editQualification, setEditQualification] = useState('');
  const [editExperience, setEditExperience] = useState(0);
  const [editLicenseNumber, setEditLicenseNumber] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editCurrentImageUrl, setEditCurrentImageUrl] = useState('');
  const [editSelectedFile, setEditSelectedFile] = useState(null);
  const [editRemoveImage, setEditRemoveImage] = useState(false);
  const [editError, setEditError] = useState('');
  const [editSubmitting, setEditSubmitting] = useState(false);

  // Account Management state
  const [filterStatus, setFilterStatus] = useState('all');
  const [notification, setNotification] = useState(null);
  const [processingUserId, setProcessingUserId] = useState(null);
  const [confirmModal, setConfirmModal] = useState({ isOpen: false, action: null, account: null });

  const fetchData = async () => {
    try {
      const [docRes, specRes] = await Promise.all([
        api.get('/admin/doctors'),
        api.get('/specializations')
      ]);
      if (docRes.data.success) setDoctors(docRes.data.data);
      if (specRes.data.success) setSpecializations(specRes.data.data);
    } catch (err) {
      console.error('Failed to load doctors list:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateDoctor = async (e) => {
    e.preventDefault();
    setAddError('');
    setSubmitting(true);

    try {
      let res;
      if (profileImageFile) {
        const formData = new FormData();
        formData.append('name', name);
        formData.append('email', email);
        formData.append('password', password);
        formData.append('phone', phone);
        formData.append('specializationId', specializationId);
        formData.append('qualification', qualification);
        formData.append('experience', String(Number(experience) || 0));
        formData.append('licenseNumber', licenseNumber);
        formData.append('bio', bio);
        formData.append('profileImage', profileImageFile);

        res = await api.post('/admin/doctors', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
      } else {
        res = await api.post('/admin/doctors', {
          name,
          email,
          password,
          phone,
          specializationId,
          qualification,
          experience: Number(experience) || 0,
          licenseNumber,
          bio
        });
      }

      if (res.data.success) {
        setIsAddModalOpen(false);
        fetchData();
        // Reset form
        setName('');
        setEmail('');
        setPassword('');
        setPhone('');
        setSpecializationId('');
        setQualification('');
        setExperience(0);
        setLicenseNumber('');
        setBio('');
        setProfileImageFile(null);
      }
    } catch (err) {
      setAddError(err.response?.data?.message || 'Failed to create doctor account');
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (doctor) => {
    setEditingDoctorId(doctor._id);
    setEditName(doctor.userId?.name || '');
    setEditPhone(doctor.userId?.phone || '');
    setEditSpecializationId(doctor.specializationId?._id || doctor.specializationId || '');
    setEditQualification(doctor.qualification || '');
    setEditExperience(doctor.experience || 0);
    setEditLicenseNumber(doctor.licenseNumber || '');
    setEditBio(doctor.bio || '');
    setEditCurrentImageUrl(doctor.profileImage || '');
    setEditSelectedFile(null);
    setEditRemoveImage(false);
    setEditError('');
    setIsEditModalOpen(true);
  };

  const handleUpdateDoctor = async (e) => {
    e.preventDefault();
    setEditError('');
    setEditSubmitting(true);

    try {
      let res;
      if (editSelectedFile || editRemoveImage) {
        const formData = new FormData();
        formData.append('name', editName);
        formData.append('phone', editPhone);
        formData.append('specializationId', editSpecializationId);
        formData.append('qualification', editQualification);
        formData.append('experience', String(Number(editExperience) || 0));
        formData.append('licenseNumber', editLicenseNumber);
        formData.append('bio', editBio);
        if (editSelectedFile) {
          formData.append('profileImage', editSelectedFile);
        }
        if (editRemoveImage) {
          formData.append('removeImage', 'true');
        }

        res = await api.put(`/admin/doctors/${editingDoctorId}`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
      } else {
        res = await api.put(`/admin/doctors/${editingDoctorId}`, {
          name: editName,
          phone: editPhone,
          specializationId: editSpecializationId,
          qualification: editQualification,
          experience: Number(editExperience) || 0,
          licenseNumber: editLicenseNumber,
          bio: editBio,
          profileImage: editCurrentImageUrl
        });
      }

      if (res.data.success) {
        setIsEditModalOpen(false);
        fetchData();
      }
    } catch (err) {
      setEditError(err.response?.data?.message || 'Failed to update doctor profile');
    } finally {
      setEditEditSubmitting(false);
    }
  };

  const setEditEditSubmitting = (val) => setEditSubmitting(val);

  const toDoctorAccount = (doctor) => ({
    _id: doctor.userId?._id,
    name: doctor.userId?.name || 'N/A',
    email: doctor.userId?.email || 'N/A',
    role: 'doctor',
    accountStatus: doctor.userId?.accountStatus || 'active',
    extraLabel: 'Specialization',
    extraValue: doctor.specializationId?.name || 'General'
  });

  const applyUpdatedUser = (updatedUser) => {
    setDoctors((prev) =>
      prev.map((d) =>
        d.userId && d.userId._id === updatedUser._id
          ? {
              ...d,
              userId: {
                ...d.userId,
                accountStatus: updatedUser.accountStatus,
                deactivatedAt: updatedUser.deactivatedAt,
                deletedAt: updatedUser.deletedAt
              }
            }
          : d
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
        message: err.response?.data?.message || 'Failed to update doctor account status'
      });
    } finally {
      setProcessingUserId(null);
      setConfirmModal({ isOpen: false, action: null, account: null });
    }
  };

  const filteredDoctors = filterStatus === 'all'
    ? doctors
    : doctors.filter((d) => (d.userId?.accountStatus || 'active') === filterStatus);

  if (loading) return <DashboardLayout title="Doctors"><LoadingSpinner text="Loading doctors directory..." /></DashboardLayout>;

  return (
    <DashboardLayout title="Doctors">
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1 className="page-title">Doctor Credentials &amp; Accounts</h1>
            <p className="page-subtitle">Manage clinical specialists, credentials, and access.</p>
          </div>
          <button type="button" onClick={() => setIsAddModalOpen(true)} className="btn btn-primary btn-sm">
            <UserPlus size={16} /> Register New Doctor
          </button>
        </div>
        <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap', marginTop: '1rem' }}>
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
              <th>Doctor</th>
              <th>Specialization</th>
              <th>Qualifications</th>
              <th>Experience</th>
              <th>License No.</th>
              <th>Contact Email</th>
              <th>{t('accountActions.statusColumn')}</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredDoctors.length === 0 ? (
              <tr>
                <td colSpan={8} style={{ textAlign: 'center', padding: '2rem', color: 'var(--color-text-muted)' }}>No doctors found.</td>
              </tr>
            ) : (
              filteredDoctors.map((d) => {
                const account = toDoctorAccount(d);
                return (
                <tr key={d._id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <img
                        src={getDoctorImageUrl(d.profileImage)}
                        alt={d.userId?.name || 'Doctor'}
                        onError={handleImageError}
                        style={{
                          width: '40px',
                          height: '40px',
                          borderRadius: '50%',
                          objectFit: 'cover',
                          border: '1px solid var(--color-border)',
                          flexShrink: 0
                        }}
                      />
                      <div>
                        <strong>{d.userId?.name || 'N/A'}</strong>
                        {d.userId?.phone && (
                          <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>{d.userId.phone}</div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td><span className="badge badge-confirmed">{d.specializationId?.name || 'General'}</span></td>
                  <td>{d.qualification}</td>
                  <td>{d.experience} yrs</td>
                  <td>{d.licenseNumber || 'Pending'}</td>
                  <td>{d.userId?.email || 'N/A'}</td>
                  <td><AccountStatusBadge status={account.accountStatus} /></td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: '0.35rem', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        onClick={() => openEditModal(d)}
                        className="btn btn-secondary btn-sm"
                        style={{ padding: '0.35rem 0.65rem', fontSize: '0.8rem' }}
                        title="Edit Doctor Profile"
                      >
                        <Edit2 size={13} /> {t('actions.edit')}
                      </button>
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

      {/* Register Doctor Modal */}
      <Modal isOpen={isAddModalOpen} onClose={() => setIsAddModalOpen(false)} title="Register New Doctor">
        {addError && (
          <div style={{ backgroundColor: 'var(--color-danger-bg)', color: 'var(--color-danger)', padding: '0.75rem', borderRadius: '6px', fontSize: '0.85rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <AlertCircle size={16} /> {addError}
          </div>
        )}

        <form onSubmit={handleCreateDoctor}>
          <div className="form-group">
            <label className="form-label">Doctor Name</label>
            <input type="text" className="form-input" required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Dr. Nadeesha Perera" />
          </div>

          <div className="grid-2col-responsive">
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input type="email" className="form-input" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="doctor@medicare.lk" />
            </div>
            <div className="form-group">
              <label className="form-label">Account Password</label>
              <input type="password" className="form-input" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
            </div>
          </div>

          <div className="grid-2col-responsive">
            <div className="form-group">
              <label className="form-label">Specialization Department</label>
              <select className="form-select" required value={specializationId} onChange={(e) => setSpecializationId(e.target.value)}>
                <option value="">Select Specialization</option>
                {specializations.map((spec) => (
                  <option key={spec._id} value={spec._id}>{spec.name}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Qualifications</label>
              <input type="text" className="form-input" required value={qualification} onChange={(e) => setQualification(e.target.value)} placeholder="e.g. MBBS, MD" />
            </div>
          </div>

          <div className="grid-2col-responsive">
            <div className="form-group">
              <label className="form-label">Experience (Years)</label>
              <input type="number" className="form-input" min={0} value={experience} onChange={(e) => setExperience(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">License Number</label>
              <input type="text" className="form-input" value={licenseNumber} onChange={(e) => setLicenseNumber(e.target.value)} placeholder="SLMC-12345" />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">{t('auth.phone')}</label>
            <input type="text" className="form-input" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+94 77 123 4567" />
          </div>

          {/* Profile Photo Upload */}
          <ImageUpload
            label="Doctor Profile Photo"
            onFileSelect={(file) => setProfileImageFile(file)}
            onRemove={() => setProfileImageFile(null)}
          />

          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', marginTop: '1.25rem' }}>
            <button type="button" onClick={() => setIsAddModalOpen(false)} className="btn btn-secondary btn-sm">{t('actions.close')}</button>
            <button type="submit" disabled={submitting} className="btn btn-primary btn-sm">
              <UserPlus size={16} /> {submitting ? t('common.loading') : 'Register Doctor'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Doctor Modal */}
      <Modal isOpen={isEditModalOpen} onClose={() => setIsEditModalOpen(false)} title="Edit Doctor Profile">
        {editError && (
          <div style={{ backgroundColor: 'var(--color-danger-bg)', color: 'var(--color-danger)', padding: '0.75rem', borderRadius: '6px', fontSize: '0.85rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <AlertCircle size={16} /> {editError}
          </div>
        )}

        <form onSubmit={handleUpdateDoctor}>
          <div className="form-group">
            <label className="form-label">Doctor Name</label>
            <input
              type="text"
              className="form-input"
              required
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
            />
          </div>

          <div className="grid-2col-responsive">
            <div className="form-group">
              <label className="form-label">{t('auth.phone')}</label>
              <input
                type="text"
                className="form-input"
                value={editPhone}
                onChange={(e) => setEditPhone(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Specialization Department</label>
              <select
                className="form-select"
                required
                value={editSpecializationId}
                onChange={(e) => setEditSpecializationId(e.target.value)}
              >
                <option value="">Select Specialization</option>
                {specializations.map((spec) => (
                  <option key={spec._id} value={spec._id}>{spec.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid-2col-responsive">
            <div className="form-group">
              <label className="form-label">Qualifications</label>
              <input
                type="text"
                className="form-input"
                required
                value={editQualification}
                onChange={(e) => setEditQualification(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Experience (Years)</label>
              <input
                type="number"
                className="form-input"
                min={0}
                value={editExperience}
                onChange={(e) => setEditExperience(e.target.value)}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">License Number</label>
            <input
              type="text"
              className="form-input"
              value={editLicenseNumber}
              onChange={(e) => setEditLicenseNumber(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Biography</label>
            <textarea
              className="form-textarea"
              rows={3}
              value={editBio}
              onChange={(e) => setEditBio(e.target.value)}
              placeholder="Clinical experience, background..."
            />
          </div>

          {/* Profile Photo Upload / Edit */}
          <ImageUpload
            currentImageUrl={editCurrentImageUrl}
            onFileSelect={(file) => {
              setEditSelectedFile(file);
              setEditRemoveImage(false);
            }}
            onRemove={() => {
              setEditSelectedFile(null);
              setEditRemoveImage(true);
            }}
          />

          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', marginTop: '1.25rem' }}>
            <button type="button" onClick={() => setIsEditModalOpen(false)} className="btn btn-secondary btn-sm">{t('actions.close')}</button>
            <button type="submit" disabled={editSubmitting} className="btn btn-primary btn-sm">
              {editSubmitting ? t('common.loading') : t('actions.save')}
            </button>
          </div>
        </form>
      </Modal>

      <AccountConfirmModal
        modalState={confirmModal}
        onClose={() => setConfirmModal({ isOpen: false, action: null, account: null })}
        onConfirm={() => handleAccountAction(confirmModal.action, confirmModal.account)}
        processing={Boolean(processingUserId)}
      />
    </DashboardLayout>
  );
};

export default ManageDoctors;
