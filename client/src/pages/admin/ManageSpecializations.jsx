import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Layers, Plus, Edit, Trash2, AlertCircle, CheckCircle } from 'lucide-react';
import api from '../../services/api';
import LoadingSpinner from '../../components/LoadingSpinner';
import Modal from '../../components/Modal';
import DashboardLayout from '../../components/DashboardLayout';

const ManageSpecializations = () => {
  const { t } = useTranslation();
  const [specializations, setSpecializations] = useState([]);
  const [loading, setLoading] = useState(true);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSpec, setEditingSpec] = useState(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchSpecializations = async () => {
    try {
      const res = await api.get('/specializations');
      if (res.data.success) {
        setSpecializations(res.data.data);
      }
    } catch (err) {
      console.error('Failed to load specializations:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSpecializations();
  }, []);

  const handleOpenAdd = () => {
    setEditingSpec(null);
    setName('');
    setDescription('');
    setError('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (spec) => {
    setEditingSpec(spec);
    setName(spec.name);
    setDescription(spec.description);
    setError('');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      if (editingSpec) {
        await api.put(`/specializations/${editingSpec._id}`, { name, description });
      } else {
        await api.post('/specializations', { name, description });
      }
      setIsModalOpen(false);
      fetchSpecializations();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save specialization');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Delete this medical specialization department?')) {
      try {
        await api.delete(`/specializations/${id}`);
        fetchSpecializations();
      } catch (err) {
        alert(err.response?.data?.message || 'Failed to delete specialization');
      }
    }
  };

  if (loading) return <LoadingSpinner text="Fetching specializations..." />;

  return (
    <DashboardLayout title={t('nav.specializations')}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Medical Specializations</h1>
          <p className="page-subtitle">Configure hospital clinical departments and categories</p>
        </div>

        <button
          type="button"
          onClick={handleOpenAdd}
          className="btn btn-primary"
        >
          <Plus size={16} /> Add Specialization
        </button>
      </div>

      <div className="grid-2col-responsive" style={{ gap: '1.25rem' }}>
        {specializations.map((spec) => (
          <div key={spec._id} className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: '600', color: 'var(--color-navy)', marginBottom: '0.5rem' }}>
                {spec.name}
              </h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', lineHeight: '1.5', marginBottom: '1rem' }}>
                {spec.description || 'No description provided.'}
              </p>
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', borderTop: '1px solid #F1F5F9', paddingTop: '0.75rem' }}>
              <button
                type="button"
                onClick={() => handleOpenEdit(spec)}
                className="btn btn-secondary btn-sm"
              >
                <Edit size={14} /> {t('actions.edit')}
              </button>
              <button
                type="button"
                onClick={() => handleDelete(spec._id)}
                className="btn btn-danger btn-sm"
              >
                <Trash2 size={14} /> {t('actions.delete')}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Add / Edit Specialization Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingSpec ? 'Edit Specialization' : 'Add Specialization'}>
        {error && (
          <div style={{ backgroundColor: 'var(--color-danger-bg)', color: 'var(--color-danger)', padding: '0.75rem', borderRadius: '6px', fontSize: '0.85rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <AlertCircle size={16} /> {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Specialization Department Name</label>
            <input
              type="text"
              className="form-input"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Cardiology"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea
              className="form-textarea"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Summary of medical services in this field..."
            ></textarea>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', marginTop: '1.25rem' }}>
            <button type="button" onClick={() => setIsModalOpen(false)} className="btn btn-secondary btn-sm">{t('actions.close')}</button>
            <button type="submit" disabled={submitting} className="btn btn-primary btn-sm">
              {submitting ? t('common.loading') : t('actions.save')}
            </button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
};

export default ManageSpecializations;
