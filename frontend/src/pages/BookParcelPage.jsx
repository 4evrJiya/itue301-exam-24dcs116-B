import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { API_URL } from '../api';
import { calculateCharge } from '../utils/calculateCharge';

const EMPTY_FORM = { originHubId: '', destinationCity: '', weightKg: '', serviceType: 'standard' };

function BookParcelPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [hubs, setHubs] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM); // controlled form
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [trackingId, setTrackingId] = useState('');

  // Load hubs for the origin hub dropdown (public endpoint)
  useEffect(() => {
    async function loadHubs() {
      try {
        const res = await fetch(`${API_URL}/hubs`);
        const data = await res.json();
        if (res.ok) setHubs(data.hubs);
      } catch {
        setError('Unable to load hubs. Please try again.');
      }
    }
    loadHubs();
  }, []);

  // Derived during render - NOT stored in state
  const weight = parseFloat(form.weightKg);
  const estimatedCharge = weight > 0 ? calculateCharge(weight, form.serviceType) : 0;

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    setTrackingId('');

    try {
      const res = await fetch(`${API_URL}/parcels`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ ...form, weightKg: Number(form.weightKg) }),
      });

      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        setError(data.errors ? data.errors.join(', ') : data.message);
        return;
      }

      setTrackingId(data.parcel.trackingId);
      setForm(EMPTY_FORM);
    } catch {
      setError('Unable to book the parcel. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="page">
      <h1>Book a Parcel</h1>

      <form className="form" onSubmit={handleSubmit}>
        <label>
          Origin hub
          <select name="originHubId" value={form.originHubId} onChange={handleChange} required>
            <option value="">-- Select origin hub --</option>
            {hubs.map((hub) => (
              <option key={hub._id} value={hub._id}>
                {hub.name} ({hub.city}){hub.isOperational ? '' : ' (Not operational)'}
              </option>
            ))}
          </select>
        </label>

        <label>
          Destination city
          <input name="destinationCity" value={form.destinationCity} onChange={handleChange} required />
        </label>

        <label>
          Weight (kg)
          <input
            type="number"
            name="weightKg"
            min="0.1"
            max="30"
            step="0.1"
            value={form.weightKg}
            onChange={handleChange}
            required
          />
        </label>

        <label>
          Service type
          <select name="serviceType" value={form.serviceType} onChange={handleChange}>
            <option value="standard">Standard</option>
            <option value="express">Express</option>
          </select>
        </label>

        <p className="estimate">
          <strong>Estimated charge: ₹{estimatedCharge}</strong>
        </p>

        {error && <p className="message error">{error}</p>}
        {trackingId && (
          <p className="message success">
            Parcel booked! Your tracking ID is <strong>{trackingId}</strong>
          </p>
        )}

        <button type="submit" className="btn" disabled={loading}>
          {loading ? 'Booking…' : 'Book Parcel'}
        </button>
      </form>
    </section>
  );
}

export default BookParcelPage;
