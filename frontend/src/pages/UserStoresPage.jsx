import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/apiClient';
import Navbar from '../components/common/Navbar';
import SortableTable from '../components/common/SortableTable';
import RatingStars from '../components/common/RatingStars';
import Modal from '../components/common/Modal';

export default function UserStoresPage() {
  const [stores, setStores] = useState([]);
  const [filters, setFilters] = useState({ name: '', address: '' });
  const [sort, setSort] = useState({ sortBy: 'name', sortOrder: 'ASC' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [ratingTarget, setRatingTarget] = useState(null);
  const [selectedScore, setSelectedScore] = useState(5);
  const [submittingRating, setSubmittingRating] = useState(false);

  const fetchStores = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (filters.name) params.set('name', filters.name);
      if (filters.address) params.set('address', filters.address);
      params.set('sortBy', sort.sortBy);
      params.set('sortOrder', sort.sortOrder);

      const data = await api.get(`/stores?${params.toString()}`);
      setStores(data.stores);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filters, sort]);

  useEffect(() => {
    fetchStores();
  }, [fetchStores]);

  const openRatingModal = (store) => {
    setRatingTarget(store);
    setSelectedScore(store.userRating || 5);
    setSuccessMsg('');
    setError('');
  };

  const handleSaveRating = async (e) => {
    e.preventDefault();
    if (!ratingTarget) return;

    setSubmittingRating(true);
    setError('');
    try {
      const isEdit = ratingTarget.userRating !== null;
      const res = isEdit
        ? await api.put(`/stores/${ratingTarget.id}/rating`, { rating: selectedScore })
        : await api.post(`/stores/${ratingTarget.id}/rating`, { rating: selectedScore });

      setSuccessMsg(res.message);
      setRatingTarget(null);
      await fetchStores();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmittingRating(false);
    }
  };

  const columns = [
    { key: 'name', label: 'Store Name', sortable: true },
    { key: 'address', label: 'Address', sortable: true },
    {
      key: 'overallRating',
      label: 'Overall Rating',
      sortable: true,
      render: (row) => <RatingStars value={row.overallRating} />,
    },
    {
      key: 'userRating',
      label: "Your Rating",
      sortable: true,
      render: (row) =>
        row.userRating !== null ? (
          <RatingStars value={row.userRating} />
        ) : (
          <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            Not rated yet
          </span>
        ),
    },
    {
      key: 'action',
      label: 'Action',
      sortable: false,
      render: (row) => (
        <button
          type="button"
          className={`btn btn-sm ${row.userRating !== null ? 'btn-secondary' : 'btn-primary'}`}
          onClick={() => openRatingModal(row)}
        >
          {row.userRating !== null ? 'Modify Rating' : 'Submit Rating'}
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
            <h1 className="page-title">Registered Stores</h1>
            <p className="page-subtitle">
              Browse stores, search by name or address, and submit or modify your ratings (1–5).
            </p>
          </div>
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {successMsg && <div className="alert alert-success">{successMsg}</div>}

        <div className="card">
          <div className="filters-bar">
            <div className="form-group">
              <label className="form-label" htmlFor="searchName">
                Search by Store Name
              </label>
              <input
                id="searchName"
                type="text"
                className="form-input"
                placeholder="Enter store name..."
                value={filters.name}
                onChange={(e) => setFilters({ ...filters, name: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="searchAddress">
                Search by Address
              </label>
              <input
                id="searchAddress"
                type="text"
                className="form-input"
                placeholder="Enter city or street..."
                value={filters.address}
                onChange={(e) => setFilters({ ...filters, address: e.target.value })}
              />
            </div>

            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setFilters({ name: '', address: '' })}
            >
              Clear Search
            </button>
          </div>

          {loading ? (
            <div className="empty-state">Loading stores...</div>
          ) : (
            <SortableTable
              columns={columns}
              data={stores}
              sortBy={sort.sortBy}
              sortOrder={sort.sortOrder}
              onSort={(sortBy, sortOrder) => setSort({ sortBy, sortOrder })}
              emptyMessage="No registered stores found."
            />
          )}
        </div>
      </main>

      {ratingTarget && (
        <Modal
          title={
            ratingTarget.userRating !== null ? 'Modify Store Rating' : 'Submit Store Rating'
          }
          onClose={() => setRatingTarget(null)}
        >
          <form onSubmit={handleSaveRating}>
            <p style={{ marginTop: 0 }}>
              <strong>{ratingTarget.name}</strong>
              <br />
              <span style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                {ratingTarget.address}
              </span>
            </p>

            <div className="form-group">
              <label className="form-label">Select Rating (1 to 5)</label>
              <RatingStars
                value={selectedScore}
                onChange={(score) => setSelectedScore(score)}
                showNumber={false}
              />
              <span className="field-hint">Selected: {selectedScore} / 5</span>
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setRatingTarget(null)}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={submittingRating}
              >
                {submittingRating
                  ? 'Saving...'
                  : ratingTarget.userRating !== null
                    ? 'Update Rating'
                    : 'Submit Rating'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
