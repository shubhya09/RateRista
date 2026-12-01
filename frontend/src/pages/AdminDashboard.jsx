import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/apiClient';
import Navbar from '../components/common/Navbar';
import SortableTable from '../components/common/SortableTable';
import RatingStars from '../components/common/RatingStars';
import AddUserModal from '../components/admin/AddUserModal';
import AddStoreModal from '../components/admin/AddStoreModal';
import UserDetailsModal from '../components/admin/UserDetailsModal';

const ROLE_LABELS = {
  ADMIN: 'Admin',
  USER: 'Normal User',
  STORE_OWNER: 'Store Owner',
};

export default function AdminDashboard() {
  const [stats, setStats] = useState({ totalUsers: 0, totalStores: 0, totalRatings: 0 });
  const [activeTab, setActiveTab] = useState('stores');

  const [stores, setStores] = useState([]);
  const [storeFilters, setStoreFilters] = useState({ name: '', email: '', address: '' });
  const [storeSort, setStoreSort] = useState({ sortBy: 'name', sortOrder: 'ASC' });

  const [users, setUsers] = useState([]);
  const [userFilters, setUserFilters] = useState({
    name: '',
    email: '',
    address: '',
    role: '',
  });
  const [userSort, setUserSort] = useState({ sortBy: 'name', sortOrder: 'ASC' });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [showAddUser, setShowAddUser] = useState(false);
  const [showAddStore, setShowAddStore] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState(null);

  const fetchStats = useCallback(async () => {
    try {
      const data = await api.get('/admin/dashboard');
      setStats(data);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  const fetchStores = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (storeFilters.name) params.set('name', storeFilters.name);
      if (storeFilters.email) params.set('email', storeFilters.email);
      if (storeFilters.address) params.set('address', storeFilters.address);
      params.set('sortBy', storeSort.sortBy);
      params.set('sortOrder', storeSort.sortOrder);

      const data = await api.get(`/admin/stores?${params.toString()}`);
      setStores(data.stores);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [storeFilters, storeSort]);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (userFilters.name) params.set('name', userFilters.name);
      if (userFilters.email) params.set('email', userFilters.email);
      if (userFilters.address) params.set('address', userFilters.address);
      if (userFilters.role) params.set('role', userFilters.role);
      params.set('sortBy', userSort.sortBy);
      params.set('sortOrder', userSort.sortOrder);

      const data = await api.get(`/admin/users?${params.toString()}`);
      setUsers(data.users);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [userFilters, userSort]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  useEffect(() => {
    if (activeTab === 'stores') {
      fetchStores();
    } else {
      fetchUsers();
    }
  }, [activeTab, fetchStores, fetchUsers]);

  const handleRefreshAll = () => {
    fetchStats();
    fetchStores();
    fetchUsers();
  };

  const storeColumns = [
    { key: 'name', label: 'Name', sortable: true },
    { key: 'email', label: 'Email', sortable: true },
    { key: 'address', label: 'Address', sortable: true },
    {
      key: 'rating',
      label: 'Rating',
      sortable: true,
      render: (row) => <RatingStars value={row.rating} />,
    },
  ];

  const userColumns = [
    { key: 'name', label: 'Name', sortable: true },
    { key: 'email', label: 'Email', sortable: true },
    { key: 'address', label: 'Address', sortable: true },
    {
      key: 'role',
      label: 'Role',
      sortable: true,
      render: (row) => (
        <span className={`role-badge role-${row.role}`}>
          {ROLE_LABELS[row.role] || row.role}
        </span>
      ),
    },
    {
      key: 'actions',
      label: 'Details',
      sortable: false,
      render: (row) => (
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => setSelectedUserId(row.id)}
        >
          View Details
        </button>
      ),
    },
  ];

  return (
    <div className="app-shell">
      <Navbar />

      <main className="container">
        <div className="page-header">
          <div>
            <h1 className="page-title">System Administrator Dashboard</h1>
            <p className="page-subtitle">Manage registered stores, users, and platform ratings.</p>
          </div>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setShowAddUser(true)}
            >
              + Add User
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setShowAddStore(true)}
            >
              + Add Store
            </button>
          </div>
        </div>

        <section className="stats-grid">
          <div className="stat-card">
            <div className="stat-label">Total Users</div>
            <div className="stat-value">{stats.totalUsers}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Total Stores</div>
            <div className="stat-value">{stats.totalStores}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Total Submitted Ratings</div>
            <div className="stat-value">{stats.totalRatings}</div>
          </div>
        </section>

        {error && <div className="alert alert-error">{error}</div>}

        <div className="card">
          <div className="tabs">
            <button
              type="button"
              className={`tab-btn ${activeTab === 'stores' ? 'active' : ''}`}
              onClick={() => setActiveTab('stores')}
            >
              Stores Directory
            </button>
            <button
              type="button"
              className={`tab-btn ${activeTab === 'users' ? 'active' : ''}`}
              onClick={() => setActiveTab('users')}
            >
              Users Directory
            </button>
          </div>

          {activeTab === 'stores' ? (
            <>
              <div className="filters-bar">
                <div className="form-group">
                  <label className="form-label" htmlFor="filterStoreName">
                    Filter by Name
                  </label>
                  <input
                    id="filterStoreName"
                    type="text"
                    className="form-input"
                    placeholder="Store name..."
                    value={storeFilters.name}
                    onChange={(e) =>
                      setStoreFilters({ ...storeFilters, name: e.target.value })
                    }
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="filterStoreEmail">
                    Filter by Email
                  </label>
                  <input
                    id="filterStoreEmail"
                    type="text"
                    className="form-input"
                    placeholder="Store email..."
                    value={storeFilters.email}
                    onChange={(e) =>
                      setStoreFilters({ ...storeFilters, email: e.target.value })
                    }
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="filterStoreAddress">
                    Filter by Address
                  </label>
                  <input
                    id="filterStoreAddress"
                    type="text"
                    className="form-input"
                    placeholder="Store address..."
                    value={storeFilters.address}
                    onChange={(e) =>
                      setStoreFilters({ ...storeFilters, address: e.target.value })
                    }
                  />
                </div>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setStoreFilters({ name: '', email: '', address: '' })}
                >
                  Clear Filters
                </button>
              </div>

              {loading ? (
                <div className="empty-state">Loading stores...</div>
              ) : (
                <SortableTable
                  columns={storeColumns}
                  data={stores}
                  sortBy={storeSort.sortBy}
                  sortOrder={storeSort.sortOrder}
                  onSort={(sortBy, sortOrder) => setStoreSort({ sortBy, sortOrder })}
                  emptyMessage="No stores match the current filters."
                />
              )}
            </>
          ) : (
            <>
              <div className="filters-bar">
                <div className="form-group">
                  <label className="form-label" htmlFor="filterUserName">
                    Filter by Name
                  </label>
                  <input
                    id="filterUserName"
                    type="text"
                    className="form-input"
                    placeholder="User name..."
                    value={userFilters.name}
                    onChange={(e) =>
                      setUserFilters({ ...userFilters, name: e.target.value })
                    }
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="filterUserEmail">
                    Filter by Email
                  </label>
                  <input
                    id="filterUserEmail"
                    type="text"
                    className="form-input"
                    placeholder="User email..."
                    value={userFilters.email}
                    onChange={(e) =>
                      setUserFilters({ ...userFilters, email: e.target.value })
                    }
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="filterUserAddress">
                    Filter by Address
                  </label>
                  <input
                    id="filterUserAddress"
                    type="text"
                    className="form-input"
                    placeholder="User address..."
                    value={userFilters.address}
                    onChange={(e) =>
                      setUserFilters({ ...userFilters, address: e.target.value })
                    }
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="filterUserRole">
                    Filter by Role
                  </label>
                  <select
                    id="filterUserRole"
                    className="form-select"
                    value={userFilters.role}
                    onChange={(e) =>
                      setUserFilters({ ...userFilters, role: e.target.value })
                    }
                  >
                    <option value="">All Roles</option>
                    <option value="USER">Normal User</option>
                    <option value="ADMIN">System Admin</option>
                    <option value="STORE_OWNER">Store Owner</option>
                  </select>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() =>
                    setUserFilters({ name: '', email: '', address: '', role: '' })
                  }
                >
                  Clear Filters
                </button>
              </div>

              {loading ? (
                <div className="empty-state">Loading users...</div>
              ) : (
                <SortableTable
                  columns={userColumns}
                  data={users}
                  sortBy={userSort.sortBy}
                  sortOrder={userSort.sortOrder}
                  onSort={(sortBy, sortOrder) => setUserSort({ sortBy, sortOrder })}
                  emptyMessage="No users match the current filters."
                />
              )}
            </>
          )}
        </div>
      </main>

      {showAddUser && (
        <AddUserModal
          onClose={() => setShowAddUser(false)}
          onCreated={handleRefreshAll}
        />
      )}

      {showAddStore && (
        <AddStoreModal
          onClose={() => setShowAddStore(false)}
          onCreated={handleRefreshAll}
        />
      )}

      {selectedUserId && (
        <UserDetailsModal
          userId={selectedUserId}
          onClose={() => setSelectedUserId(null)}
        />
      )}
    </div>
  );
}
