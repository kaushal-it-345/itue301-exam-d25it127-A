import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import TrackingTimeline from '../components/TrackingTimeline';
import { useAuth } from '../context/AuthContext';

const STATUS_FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

const STATUS_COLOR_MAP = {
  booked: 'blue',
  'in-transit': 'orange',
  'out-for-delivery': 'purple',
  delivered: 'green',
  cancelled: 'grey',
};

function getNextStatus(currentStatus) {
  const idx = STATUS_FLOW.indexOf(currentStatus);
  if (idx === -1 || idx >= STATUS_FLOW.length - 1) return null;
  return STATUS_FLOW[idx + 1];
}

function AgentPanel() {
  const { token, role, logout } = useAuth();
  const navigate = useNavigate();

  const [parcels, setParcels] = useState([]);
  const [hubs, setHubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (role !== 'agent') return;

    async function loadAgentData() {
      setLoading(true);
      try {
        const [hubsRes, parcelsRes] = await Promise.all([
          apiRequest('/api/v1/hubs'),
          apiRequest('/api/v1/parcels', { token }),
        ]);

        if (parcelsRes.status === 401) {
          logout();
          navigate('/');
          return;
        }

        if (hubsRes.ok && Array.isArray(hubsRes.data?.hubs)) {
          setHubs(hubsRes.data.hubs);
        }
        if (parcelsRes.ok && Array.isArray(parcelsRes.data?.parcels)) {
          setParcels(parcelsRes.data.parcels);
        }
      } catch {
        setError('Unable to load agent data.');
      } finally {
        setLoading(false);
      }
    }

    loadAgentData();
  }, [role, token, logout, navigate]);

  if (role !== 'agent') {
    return <Navigate to="/my-parcels" replace />;
  }

  async function handleAdvanceStatus(parcel) {
    const nextStatus = getNextStatus(parcel.status);
    if (!nextStatus) return;

    setMessage('');
    setError('');

    try {
      const res = await apiRequest(`/api/v1/parcels/${parcel._id}/status`, {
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

      const updated = res.data.parcel;
      setParcels((prev) =>
        prev.map((p) =>
          p._id === updated._id ? { ...p, status: updated.status } : p
        )
      );
      setMessage(
        `Parcel ${parcel.trackingId} moved to "${updated.status}".`
      );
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
      {loading && <div className="alert alert-info">Loading agent tools...</div>}

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ fontSize: '1.15rem', marginBottom: '0.5rem' }}>
          Parcel Status Updates
        </h2>
        <p style={{ color: '#475569', fontSize: '0.9rem', marginBottom: '1rem' }}>
          Advance parcels forward in sequence: booked → in-transit →
          out-for-delivery → delivered.
        </p>

        {parcels.length === 0 && !loading ? (
          <div className="alert alert-info">No parcels to manage yet.</div>
        ) : (
          <div className="parcel-grid">
            {parcels.map((parcel) => {
              const nextStatus = getNextStatus(parcel.status);
              return (
                <article key={parcel._id} className="parcel-card">
                  <div className="parcel-card-top">
                    <span className="tracking-id">{parcel.trackingId}</span>
                    <span
                      className="status-pill"
                      style={{
                        backgroundColor:
                          STATUS_COLOR_MAP[parcel.status] || 'grey',
                      }}
                    >
                      {parcel.status}
                    </span>
                  </div>

                  <div className="parcel-details">
                    <div>
                      Customer:{' '}
                      <strong>{parcel.customerId?.name || 'Customer'}</strong>
                    </div>
                    <div>
                      Destination: <strong>{parcel.destinationCity}</strong>
                    </div>
                    <div>
                      Weight: <strong>{parcel.weightKg} kg</strong>
                    </div>
                    <div>
                      Service: <strong>{parcel.serviceType}</strong>
                    </div>
                  </div>

                  <TrackingTimeline status={parcel.status} />

                  {nextStatus && (
                    <div>
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => handleAdvanceStatus(parcel)}
                      >
                        Move to {nextStatus}
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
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
