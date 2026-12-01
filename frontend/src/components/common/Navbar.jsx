import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import UpdatePasswordModal from '../user/UpdatePasswordModal';

const ROLE_LABELS = {
  ADMIN: 'System Admin',
  USER: 'Normal User',
  STORE_OWNER: 'Store Owner',
};

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [showPasswordModal, setShowPasswordModal] = useState(false);

  if (!user) return null;

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <>
      <header className="navbar">
        <div className="navbar-brand">
        
          <span>RateRista</span>
        </div>

        <div className="navbar-actions">
          <div className="user-pill">
            <span>{user.name}</span>
            <span className={`role-badge role-${user.role}`}>
              {ROLE_LABELS[user.role] || user.role}
            </span>
          </div>

          {(user.role === 'USER' || user.role === 'STORE_OWNER') && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setShowPasswordModal(true)}
            >
              Update Password
            </button>
          )}

          <button type="button" className="btn btn-secondary1 btn-sm" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </header>

      {showPasswordModal && (
        <UpdatePasswordModal onClose={() => setShowPasswordModal(false)} />
      )}
    </>
  );
}
