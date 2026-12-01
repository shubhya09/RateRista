import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/apiClient';
import Navbar from '../components/common/Navbar';
import SortableTable from '../components/common/SortableTable';
import RatingStars from '../components/common/RatingStars';

export default function OwnerDashboard() {
  const [store, setStore] = useState(null);
  const [ratings, setRatings] = useState([]);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState({ sortBy: 'updatedAt', sortOrder: 'DESC' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      params.set('sortBy', sort.sortBy);
      params.set('sortOrder', sort.sortOrder);

      const data = await api.get(`/owner/dashboard?${params.toString()}`);
      setStore(data.store);
      setRatings(data.ratings);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, sort]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const columns = [
    { key: 'name', label: 'User Name', sortable: true },
    { key: 'email', label: 'Email', sortable: true },
    { key: 'address', label: 'Address', sortable: true },
    {
      key: 'rating',
      label: 'Submitted Rating',
      sortable: true,
      render: (row) => <RatingStars value={row.rating} />,
    },
    {
      key: 'updatedAt',
      label: 'Rated On',
      sortable: true,
      render: (row) => new Date(row.updatedAt).toLocaleDateString(),
    },
  ];

  return (
    <div className="app-shell">
      <Navbar />

      <main className="container">
        <div className="page-header">
          <div>
            <h1 className="page-title">Store Owner Dashboard</h1>
            <p className="page-subtitle">
              {store ? `${store.name} — ${store.address}` : 'Monitor ratings for your store.'}
            </p>
          </div>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        {store && (
          <section className="stats-grid">
            <div className="stat-card">
              <div className="stat-label">Average Store Rating</div>
              <div className="stat-value" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span>{store.averageRating > 0 ? store.averageRating.toFixed(2) : '0.00'}</span>
                <RatingStars value={store.averageRating} showNumber={false} />
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Total Ratings Received</div>
              <div className="stat-value">{store.totalRatings}</div>
            </div>
          </section>
        )}

        <div className="card">
          <div className="filters-bar">
            <div className="form-group">
              <label className="form-label" htmlFor="ownerSearch">
                Filter Raters
              </label>
              <input
                id="ownerSearch"
                type="text"
                className="form-input"
                placeholder="Search by user name, email, or address..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setSearch('')}
            >
              Clear Filter
            </button>
          </div>

          {loading ? (
            <div className="empty-state">Loading store ratings...</div>
          ) : (
            <SortableTable
              columns={columns}
              data={ratings}
              sortBy={sort.sortBy}
              sortOrder={sort.sortOrder}
              onSort={(sortBy, sortOrder) => setSort({ sortBy, sortOrder })}
              emptyMessage="No users have submitted ratings for your store yet."
            />
          )}
        </div>
      </main>
    </div>
  );
}
