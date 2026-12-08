import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

const NEXT_STATUS_OPTIONS = ['in-transit', 'out-for-delivery', 'delivered'];

function AgentPanel() {
  const { token, role, logout } = useAuth();
  const navigate = useNavigate();

  const [hubs, setHubs] = useState([]);
  const [parcelId, setParcelId] = useState('');
  const [nextStatus, setNextStatus] = useState('in-transit');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (role !== 'agent') return;

    async function fetchHubs() {
      const res = await apiRequest('/api/v1/hubs');
      if (res.ok && Array.isArray(res.data?.hubs)) {
        setHubs(res.data.hubs);
      }
    }
    fetchHubs();
  }, [role]);

  if (role !== 'agent') {
    return <Navigate to="/my-parcels" replace />;
  }

  async function handleStatusUpdate(e) {
    e.preventDefault();
    setMessage('');
    setError('');

    try {
      const res = await apiRequest(`/api/v1/parcels/${parcelId.trim()}/status`, {
        method: 'PATCH',
        token,
        body: { status: nextStatus },
      });

      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }

      if (!res.ok) {
        setError(res.data?.message || 'Failed to update parcel status.');
        return;
      }

      setMessage(
        `Parcel ${res.data.parcel.trackingId} updated to "${res.data.parcel.status}".`
      );
      setParcelId('');
    } catch {
      setError('Network error while updating parcel status.');
    }
  }

  async function handleToggleHub(hubId) {
    setMessage('');
    setError('');

    try {
      const res = await apiRequest(`/api/v1/hubs/${hubId}`, {
        method: 'PATCH',
        token,
      });

      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }

      if (!res.ok) {
        setError(res.data?.message || 'Failed to toggle hub status.');
        return;
      }

      const updatedHub = res.data.hub;
      setHubs((prev) =>
        prev.map((h) => (h._id === updatedHub._id ? updatedHub : h))
      );
      setMessage(
        `Hub "${updatedHub.name}" is now ${
          updatedHub.isOperational ? 'Operational' : 'Inactive'
        }.`
      );
    } catch {
      setError('Network error while updating hub.');
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Agent Panel</h1>
      </div>

      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ fontSize: '1.15rem', marginBottom: '0.75rem' }}>
          Parcel Status Updates
        </h2>
        <p style={{ color: '#475569', fontSize: '0.9rem', marginBottom: '1rem' }}>
          Advance a booked parcel forward in sequence: booked → in-transit →
          out-for-delivery → delivered.
        </p>

        <form onSubmit={handleStatusUpdate}>
          <div className="form-group">
            <label className="form-label" htmlFor="parcelId">
              Parcel MongoDB ID
            </label>
            <input
              id="parcelId"
              type="text"
              className="form-control"
              placeholder="Paste parcel _id"
              value={parcelId}
              onChange={(e) => setParcelId(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="nextStatus">
              Next Status
            </label>
            <select
              id="nextStatus"
              className="form-control"
              value={nextStatus}
              onChange={(e) => setNextStatus(e.target.value)}
            >
              {NEXT_STATUS_OPTIONS.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>

          <button type="submit" className="btn btn-primary">
            Update Parcel Status
          </button>
        </form>
      </div>

      <div className="card">
        <h2 style={{ fontSize: '1.15rem', marginBottom: '0.75rem' }}>
          Hub Operational Controls
        </h2>
        <div className="parcel-grid">
          {hubs.map((hub) => (
            <div key={hub._id} className="parcel-card">
              <div className="parcel-card-top">
                <strong>{hub.name}</strong>
                <span
                  className="status-pill"
                  style={{
                    backgroundColor: hub.isOperational ? 'green' : 'grey',
                  }}
                >
                  {hub.isOperational ? 'Operational' : 'Inactive'}
                </span>
              </div>
              <div style={{ fontSize: '0.9rem', color: '#475569' }}>
                {hub.city} — {hub.pincode}
              </div>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => handleToggleHub(hub._id)}
              >
                Toggle Operational
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default AgentPanel;
