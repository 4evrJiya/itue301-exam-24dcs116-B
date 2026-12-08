import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { API_URL } from '../api';
import ParcelCard from '../components/ParcelCard';

const STATUS_OPTIONS = ['booked', 'in-transit', 'out-for-delivery', 'delivered', 'cancelled'];

function MyParcelsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [actionError, setActionError] = useState('');

  // Fetch the logged-in customer's parcels once (and again if the token changes)
  useEffect(() => {
    let ignore = false; // avoids setting state after the component unmounts

    async function loadParcels() {
      setLoading(true);
      setError('');
      try {
        const res = await fetch(`${API_URL}/parcels/my`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (res.status === 401) {
          logout();
          navigate('/');
          return;
        }
        if (!res.ok) throw new Error('Request failed');

        const data = await res.json();
        if (!ignore) setParcels(data.parcels);
      } catch {
        if (!ignore) setError('Unable to load your parcels. Please try again.');
      } finally {
        if (!ignore) setLoading(false);
      }
    }

    loadParcels();
    return () => {
      ignore = true;
    };
  }, [token, logout, navigate]);

  // Called by ParcelCard with the trackingId; the API route needs the parcel's _id
  async function handleCancel(trackingId) {
    const parcel = parcels.find((p) => p.trackingId === trackingId);
    if (!parcel) return;
    setActionError('');

    try {
      const res = await fetch(`${API_URL}/parcels/${parcel._id}/cancel`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        setActionError(data.message);
        return;
      }

      // Replace only the cancelled parcel with the updated one from the response
      setParcels((prev) => prev.map((p) => (p._id === data.parcel._id ? data.parcel : p)));
    } catch {
      setActionError('Unable to cancel the parcel. Please try again.');
    }
  }

  // Client-side filter on the already-fetched array (no new request)
  const visibleParcels =
    statusFilter === 'all' ? parcels : parcels.filter((p) => p.status === statusFilter);

  return (
    <section className="page">
      <div className="page-header">
        <h1>My Parcels</h1>
        <label className="filter">
          Status:
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">All</option>
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
      </div>

      {loading && <p className="loading">Loading your parcels…</p>}
      {error && <p className="message error">{error}</p>}
      {actionError && <p className="message error">{actionError}</p>}

      {!loading && !error && visibleParcels.length === 0 && (
        <p className="empty">No parcels to show.</p>
      )}

      <div className="parcel-grid">
        {visibleParcels.map((p) => (
          <ParcelCard
            key={p._id}
            trackingId={p.trackingId}
            destinationCity={p.destinationCity}
            weightKg={p.weightKg}
            serviceType={p.serviceType}
            status={p.status}
            charge={p.charge}
            onCancel={handleCancel}
          />
        ))}
      </div>
    </section>
  );
}

export default MyParcelsPage;
