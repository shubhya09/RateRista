import { useState } from 'react';
import Modal from '../common/Modal';
import { api } from '../../api/apiClient';
import { validatePassword } from '../../utils/validation';

export default function UpdatePasswordModal({ onClose }) {
  const [form, setForm] = useState({ currentPassword: '', newPassword: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    setSuccessMsg('');

    const nextErrors = {};
    if (!form.currentPassword) {
      nextErrors.currentPassword = 'Current password is required.';
    }
    const pwdErr = validatePassword(form.newPassword, 'New password');
    if (pwdErr) {
      nextErrors.newPassword = pwdErr;
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      const data = await api.put('/auth/password', form);
      setSuccessMsg(data.message || 'Password updated successfully.');
      setForm({ currentPassword: '', newPassword: '' });
    } catch (err) {
      if (err.errors) setErrors(err.errors);
      setServerError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal title="Update Password" onClose={onClose}>
      {serverError && <div className="alert alert-error">{serverError}</div>}
      {successMsg && <div className="alert alert-success">{successMsg}</div>}

      <form onSubmit={handleSubmit} noValidate>
        <div className="form-group">
          <label className="form-label" htmlFor="currentPassword">
            Current Password
          </label>
          <input
            id="currentPassword"
            type="password"
            className={`form-input ${errors.currentPassword ? 'input-error' : ''}`}
            value={form.currentPassword}
            onChange={(e) => setForm({ ...form, currentPassword: e.target.value })}
          />
          {errors.currentPassword && (
            <span className="field-error">{errors.currentPassword}</span>
          )}
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="newPassword">
            New Password
          </label>
          <input
            id="newPassword"
            type="password"
            className={`form-input ${errors.newPassword ? 'input-error' : ''}`}
            value={form.newPassword}
            onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
          />
          <span className="field-hint">
            8–16 characters, including at least 1 uppercase letter and 1 special character.
          </span>
          {errors.newPassword && <span className="field-error">{errors.newPassword}</span>}
        </div>

        <div className="modal-actions">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Close
          </button>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Updating...' : 'Update Password'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
