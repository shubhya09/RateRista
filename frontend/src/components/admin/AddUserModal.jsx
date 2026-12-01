import { useState } from 'react';
import Modal from '../common/Modal';
import { api } from '../../api/apiClient';
import {
  validateAddress,
  validateEmail,
  validateName,
  validatePassword,
} from '../../utils/validation';

export default function AddUserModal({ onClose, onCreated }) {
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    address: '',
    role: 'USER',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');

    const nextErrors = {
      name: validateName(form.name, 'Name'),
      email: validateEmail(form.email, 'Email'),
      password: validatePassword(form.password, 'Password'),
      address: validateAddress(form.address, 'Address'),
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
      await api.post('/admin/users', {
        ...form,
        name: form.name.trim(),
        email: form.email.trim(),
        address: form.address.trim(),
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
    <Modal title="Add New User" onClose={onClose}>
      {serverError && <div className="alert alert-error">{serverError}</div>}

      <form onSubmit={handleSubmit} noValidate>
        <div className="form-group">
          <label className="form-label" htmlFor="userName">
            Name
          </label>
          <input
            id="userName"
            type="text"
            className={`form-input ${errors.name ? 'input-error' : ''}`}
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Full name (20–60 characters)"
          />
          <span className="field-hint">{form.name.trim().length}/60 characters (min 20)</span>
          {errors.name && <span className="field-error">{errors.name}</span>}
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="userEmail">
            Email
          </label>
          <input
            id="userEmail"
            type="email"
            className={`form-input ${errors.email ? 'input-error' : ''}`}
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="user@example.com"
          />
          {errors.email && <span className="field-error">{errors.email}</span>}
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="userPassword">
            Password
          </label>
          <input
            id="userPassword"
            type="password"
            className={`form-input ${errors.password ? 'input-error' : ''}`}
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            placeholder="8–16 chars, 1 uppercase, 1 special char"
          />
          {errors.password && <span className="field-error">{errors.password}</span>}
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="userAddress">
            Address
          </label>
          <textarea
            id="userAddress"
            rows={3}
            className={`form-textarea ${errors.address ? 'input-error' : ''}`}
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            placeholder="Street, City, Postal Code (max 400 characters)"
          />
          {errors.address && <span className="field-error">{errors.address}</span>}
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="userRole">
            Role
          </label>
          <select
            id="userRole"
            className="form-select"
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value })}
          >
            <option value="USER">Normal User</option>
            <option value="ADMIN">System Administrator</option>
          </select>
        </div>

        <div className="modal-actions">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Creating...' : 'Create User'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
