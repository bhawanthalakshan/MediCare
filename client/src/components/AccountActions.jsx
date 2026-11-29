import React from 'react';
import { useTranslation } from 'react-i18next';
import {
  UserX,
  UserCheck,
  Trash2,
  RotateCcw,
  Shield,
  AlertCircle,
  CheckCircle,
  X
} from 'lucide-react';
import api from '../services/api';
import Modal from './Modal';

export const executeAccountAction = async (action, userId) => {
  switch (action) {
    case 'deactivate':
      return api.patch(`/admin/users/${userId}/deactivate`);
    case 'reactivate':
      return api.patch(`/admin/users/${userId}/reactivate`);
    case 'delete':
      return api.delete(`/admin/users/${userId}`);
    case 'restore':
      return api.patch(`/admin/users/${userId}/restore`);
    default:
      throw new Error(`Unsupported account action: ${action}`);
  }
};

export const AccountStatusBadge = ({ status }) => {
  const { t } = useTranslation();
  const normalized = ['active', 'deactivated', 'deleted'].includes(status) ? status : 'active';
  return (
    <span className={`badge badge-${normalized}`}>
      {t(`status.${normalized}`)}
    </span>
  );
};

export const AccountNotificationBanner = ({ notification, onDismiss }) => {
  if (!notification || !notification.message) return null;
  const isError = notification.type === 'error';

  return (
    <div
      className={`alert ${isError ? 'alert-error' : 'alert-success'}`}
      role="alert"
      style={{
        marginBottom: '1.25rem',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
        {isError ? <AlertCircle size={16} /> : <CheckCircle size={16} />}
        <span>{notification.message}</span>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          style={{
            background: 'none',
            border: 'none',
            color: 'inherit',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            padding: '0.15rem'
          }}
        >
          <X size={15} />
        </button>
      )}
    </div>
  );
};

export const AccountActionButtons = ({
  account,
  currentUserId,
  processingId,
  onRequestConfirm,
  onReactivate
}) => {
  const { t } = useTranslation();

  if (!account || !account._id) return null;

  const isAdminOrSelf =
    account.role === 'admin' ||
    (currentUserId && String(account._id) === String(currentUserId));

  if (isAdminOrSelf) {
    return (
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.3rem',
          fontSize: '0.78rem',
          color: 'var(--color-text-muted)',
          fontWeight: 500
        }}
      >
        <Shield size={13} /> {t('accountActions.protected')}
      </span>
    );
  }

  const status = account.accountStatus || 'active';
  const isBusy = Boolean(processingId);
  const isThisRowBusy = processingId === account._id;

  return (
    <>
      {status === 'active' && (
        <>
          <button
            type="button"
            disabled={isBusy}
            onClick={() => onRequestConfirm('deactivate', account)}
            className="btn btn-warning btn-sm"
            style={{ padding: '0.35rem 0.65rem', fontSize: '0.8rem' }}
            title={t('accountActions.deactivate')}
          >
            <UserX size={13} /> {t('accountActions.deactivate')}
          </button>
          <button
            type="button"
            disabled={isBusy}
            onClick={() => onRequestConfirm('delete', account)}
            className="btn btn-danger btn-sm"
            style={{ padding: '0.35rem 0.65rem', fontSize: '0.8rem' }}
            title={t('accountActions.delete')}
          >
            <Trash2 size={13} /> {t('accountActions.delete')}
          </button>
        </>
      )}

      {status === 'deactivated' && (
        <>
          <button
            type="button"
            disabled={isBusy}
            onClick={() => onReactivate(account)}
            className="btn btn-success btn-sm"
            style={{ padding: '0.35rem 0.65rem', fontSize: '0.8rem' }}
            title={t('accountActions.reactivate')}
          >
            <UserCheck size={13} />{' '}
            {isThisRowBusy ? t('common.loading') : t('accountActions.reactivate')}
          </button>
          <button
            type="button"
            disabled={isBusy}
            onClick={() => onRequestConfirm('delete', account)}
            className="btn btn-danger btn-sm"
            style={{ padding: '0.35rem 0.65rem', fontSize: '0.8rem' }}
            title={t('accountActions.delete')}
          >
            <Trash2 size={13} /> {t('accountActions.delete')}
          </button>
        </>
      )}

      {status === 'deleted' && (
        <button
          type="button"
          disabled={isBusy}
          onClick={() => onRequestConfirm('restore', account)}
          className="btn btn-outline btn-sm"
          style={{ padding: '0.35rem 0.65rem', fontSize: '0.8rem' }}
          title={t('accountActions.restore')}
        >
          <RotateCcw size={13} /> {t('accountActions.restore')}
        </button>
      )}
    </>
  );
};

export const AccountConfirmModal = ({ modalState, onClose, onConfirm, processing }) => {
  const { t } = useTranslation();

  if (!modalState || !modalState.isOpen || !modalState.account) return null;

  const { action, account } = modalState;

  const actionMeta = {
    deactivate: {
      title: t('accountActions.confirmDeactivateTitle'),
      message: t('accountActions.confirmDeactivateMsg'),
      alertClass: 'alert-warning',
      confirmClass: 'btn-warning',
      confirmLabel: t('accountActions.deactivate'),
      icon: UserX
    },
    delete: {
      title: t('accountActions.confirmDeleteTitle'),
      message: t('accountActions.confirmDeleteMsg'),
      alertClass: 'alert-error',
      confirmClass: 'btn-danger',
      confirmLabel: t('accountActions.delete'),
      icon: Trash2
    },
    restore: {
      title: t('accountActions.confirmRestoreTitle'),
      message: t('accountActions.confirmRestoreMsg'),
      alertClass: 'alert-info',
      confirmClass: 'btn-primary',
      confirmLabel: t('accountActions.restore'),
      icon: RotateCcw
    }
  };

  const meta = actionMeta[action] || actionMeta.deactivate;
  const Icon = meta.icon;

  return (
    <Modal isOpen={modalState.isOpen} onClose={() => { if (!processing) onClose(); }} title={meta.title}>
      <div className={`alert ${meta.alertClass}`} style={{ marginBottom: '1rem' }}>
        <AlertCircle size={16} style={{ flexShrink: 0, marginTop: '0.15rem' }} />
        <span>{meta.message}</span>
      </div>

      <div
        style={{
          background: 'var(--color-bg)',
          border: '1px solid var(--color-border)',
          borderRadius: 'var(--radius-sm)',
          padding: '0.9rem 1rem',
          marginBottom: '1.25rem',
          display: 'grid',
          gap: '0.45rem',
          fontSize: '0.875rem'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.75rem' }}>
          <span style={{ color: 'var(--color-text-muted)' }}>Name</span>
          <strong style={{ color: 'var(--color-navy)' }}>{account.name}</strong>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.75rem' }}>
          <span style={{ color: 'var(--color-text-muted)' }}>Email</span>
          <span>{account.email}</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.75rem' }}>
          <span style={{ color: 'var(--color-text-muted)' }}>Role</span>
          <span style={{ textTransform: 'capitalize', fontWeight: 600 }}>{account.role}</span>
        </div>
        {account.extraLabel && account.extraValue && (
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.75rem' }}>
            <span style={{ color: 'var(--color-text-muted)' }}>{account.extraLabel}</span>
            <span>{account.extraValue}</span>
          </div>
        )}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}>
          <span style={{ color: 'var(--color-text-muted)' }}>Current Status</span>
          <AccountStatusBadge status={account.accountStatus} />
        </div>
      </div>

      <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
        <button
          type="button"
          onClick={onClose}
          disabled={processing}
          className="btn btn-secondary btn-sm"
        >
          {t('actions.close')}
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={processing}
          className={`btn ${meta.confirmClass} btn-sm`}
        >
          <Icon size={14} />
          {processing ? t('common.loading') : meta.confirmLabel}
        </button>
      </div>
    </Modal>
  );
};
