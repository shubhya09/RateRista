import { useEffect, useState } from 'react';
import Modal from '../common/Modal';
import RatingStars from '../common/RatingStars';
import { api } from '../../api/apiClient';

const ROLE_LABELS = {
  ADMIN: 'System Administrator',
  USER: 'Normal User',
  STORE_OWNER: 'Store Owner',
};

export default function UserDetailsModal({ userId, onClose }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get(`/admin/users/${userId}`)
      .then((data) => {
        if (active) setUser(data.user);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [userId]);

  return (
    <Modal title="User Details" onClose={onClose}>
      {loading && <p>Loading user details...</p>}
      {error && <div className="alert alert-error">{error}</div>}

      {!loading && user && (
        <div className="detail-list">
          <div className="detail-item">
            <span className="detail-label">Name</span>
            <span>{user.name}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Email</span>
            <span>{user.email}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Address</span>
            <span>{user.address}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Role</span>
            <span>
              <span className={`role-badge role-${user.role}`}>
                {ROLE_LABELS[user.role] || user.role}
              </span>
            </span>
          </div>

          {user.role === 'STORE_OWNER' && (
            <div className="detail-item">
              <span className="detail-label">
                Store Rating {user.store ? `(${user.store.name})` : ''}
              </span>
              <RatingStars value={user.rating || 0} />
            </div>
          )}
        </div>
      )}

      <div className="modal-actions">
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          Close
        </button>
      </div>
    </Modal>
  );
}
