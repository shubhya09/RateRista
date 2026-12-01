import { useState } from 'react';
import Modal from '../common/Modal';
import { api } from '../../api/apiClient';
import {
  validateAddress,
  validateEmail,
  validateName,
  validatePassword,
} from '../../utils/validation';

export default function AddStoreModal({ onClose, onCreated }) {
  const [form, setForm] = useState({
    name: '',
    email: '',
    address: '',
    ownerName: '',
    ownerEmail: '',
    ownerPassword: '',
    ownerAddress: '',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');

    const nextErrors = {
      name: validateName(form.name, 'Store Name'),
      email: validateEmail(form.email, 'Store Email'),
      address: validateAddress(form.address, 'Store Address'),
      ownerName: validateName(form.ownerName, 'Store Owner Name'),
      ownerEmail: validateEmail(form.ownerEmail, 'Store Owner Email'),
      ownerPassword: validatePassword(form.ownerPassword, 'Store Owner Password'),
      ownerAddress: form.ownerAddress.trim()
        ? validateAddress(form.ownerAddress, 'Store Owner Address')
        : '',
    };

    Object.keys(nextErrors).forEach((k) => {
      if (!nextErrors[k]) delete nextErrors[k];
    });

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      await api.post('/admin/stores', {
        name: form.name.trim(),
        email: form.email.trim(),
        address: form.address.trim(),
        ownerName: form.ownerName.trim(),
        ownerEmail: form.ownerEmail.trim(),
        ownerPassword: form.ownerPassword,
        ownerAddress: form.ownerAddress.trim() || undefined,
      });
      onCreated();
      onClose();
    } catch (err) {
      if (err.errors) setErrors(err.errors);
      setServerError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal title="Add New Store & Owner" onClose={onClose}>
      {serverError && <div className="alert alert-error">{serverError}</div>}

      <form onSubmit={handleSubmit} noValidate>
        <h3 className="section-heading">Store Details</h3>

        <div className="form-group">
          <label className="form-label" htmlFor="storeName">
            Store Name
          </label>
          <input
            id="storeName"
            type="text"
            className={`form-input ${errors.name ? 'input-error' : ''}`}
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Store name (20–60 characters)"
          />
          <span className="field-hint">{form.name.trim().length}/60 characters (min 20)</span>
          {errors.name && <span className="field-error">{errors.name}</span>}
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="storeEmail">
            Store Email
          </label>
          <input
            id="storeEmail"
            type="email"
            className={`form-input ${errors.email ? 'input-error' : ''}`}
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="contact@store.com"
          />
          {errors.email && <span className="field-error">{errors.email}</span>}
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="storeAddress">
            Store Address
          </label>
          <textarea
            id="storeAddress"
            rows={2}
            className={`form-textarea ${errors.address ? 'input-error' : ''}`}
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            placeholder="Store street address (max 400 characters)"
          />
          {errors.address && <span className="field-error">{errors.address}</span>}
        </div>

        <hr className="section-divider" />
        <h3 className="section-heading">Store Owner Account</h3>

        <div className="form-group">
          <label className="form-label" htmlFor="ownerName">
            Owner Name
          </label>
          <input
            id="ownerName"
            type="text"
            className={`form-input ${errors.ownerName ? 'input-error' : ''}`}
            value={form.ownerName}
            onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
            placeholder="Owner full name (20–60 characters)"
          />
          <span className="field-hint">{form.ownerName.trim().length}/60 characters (min 20)</span>
          {errors.ownerName && <span className="field-error">{errors.ownerName}</span>}
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="ownerEmail">
            Owner Login Email
          </label>
          <input
            id="ownerEmail"
            type="email"
            className={`form-input ${errors.ownerEmail ? 'input-error' : ''}`}
            value={form.ownerEmail}
            onChange={(e) => setForm({ ...form, ownerEmail: e.target.value })}
            placeholder="owner@store.com"
          />
          {errors.ownerEmail && <span className="field-error">{errors.ownerEmail}</span>}
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="ownerPassword">
            Owner Password
          </label>
          <input
            id="ownerPassword"
            type="password"
            className={`form-input ${errors.ownerPassword ? 'input-error' : ''}`}
            value={form.ownerPassword}
            onChange={(e) => setForm({ ...form, ownerPassword: e.target.value })}
            placeholder="8–16 chars, 1 uppercase, 1 special char"
          />
          {errors.ownerPassword && <span className="field-error">{errors.ownerPassword}</span>}
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="ownerAddress">
            Owner Address (optional — defaults to Store Address)
          </label>
          <textarea
            id="ownerAddress"
            rows={2}
            className={`form-textarea ${errors.ownerAddress ? 'input-error' : ''}`}
            value={form.ownerAddress}
            onChange={(e) => setForm({ ...form, ownerAddress: e.target.value })}
            placeholder="Leave blank to use store address"
          />
          {errors.ownerAddress && <span className="field-error">{errors.ownerAddress}</span>}
        </div>

        <div className="modal-actions">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Creating...' : 'Create Store'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
