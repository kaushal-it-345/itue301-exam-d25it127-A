import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { apiRequest } from '../api/client';
import TrackingTimeline from '../components/TrackingTimeline';

const STATUS_COLOR_MAP = {
  booked: 'blue',
  'in-transit': 'orange',
  'out-for-delivery': 'purple',
  delivered: 'green',
  cancelled: 'grey',
};

function TrackParcelPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialId = searchParams.get('id') || '';

  const [trackingId, setTrackingId] = useState(initialId);
  const [parcel, setParcel] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function lookupParcel(idToLookup) {
    const cleanId = idToLookup.trim();
    if (!cleanId) return;

    setLoading(true);
    setError('');
    setParcel(null);

    try {
      const res = await apiRequest(
        `/api/v1/parcels/track/${encodeURIComponent(cleanId)}`
      );
      if (!res.ok) {
        setError(res.data?.message || 'Parcel not found.');
        return;
      }
      setParcel(res.data.parcel);
    } catch {
      setError('Unable to fetch tracking details. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (initialId) {
      lookupParcel(initialId);
    }
  }, [initialId]);

  function handleSubmit(e) {
    e.preventDefault();
    const cleanId = trackingId.trim();
    if (!cleanId) return;
    setSearchParams({ id: cleanId });
    lookupParcel(cleanId);
  }

  return (
    <div className="card" style={{ maxWidth: '640px', margin: '0 auto' }}>
      <h1 className="page-title" style={{ marginBottom: '0.5rem' }}>
        Track Your Parcel
      </h1>
      <p style={{ color: '#475569', marginBottom: '1.25rem', fontSize: '0.92rem' }}>
        Enter your SwiftParcel tracking ID (e.g. <code>SP-...</code>) to view
        live shipment status.
      </p>

      <form
        onSubmit={handleSubmit}
        style={{ display: 'flex', gap: '0.65rem', marginBottom: '1.25rem' }}
      >
        <input
          type="text"
          className="form-control"
          placeholder="Enter Tracking ID (e.g. SP-1796724053527-6670)"
          value={trackingId}
          onChange={(e) => setTrackingId(e.target.value)}
          required
        />
        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? 'Tracking...' : 'Track'}
        </button>
      </form>

      {error && <div className="alert alert-error">{error}</div>}

      {parcel && (
        <div className="parcel-card">
          <div className="parcel-card-top">
            <span className="tracking-id">{parcel.trackingId}</span>
            <div className="badge-group">
              {parcel.serviceType === 'express' && (
                <span className="express-tag">EXPRESS</span>
              )}
              <span
                className="status-pill"
                style={{
                  backgroundColor: STATUS_COLOR_MAP[parcel.status] || 'grey',
                }}
              >
                {parcel.status}
              </span>
            </div>
          </div>

          <div className="parcel-details">
            <div>
              Origin Hub:{' '}
              <strong>
                {parcel.originHub
                  ? `${parcel.originHub.name} (${parcel.originHub.city})`
                  : 'N/A'}
              </strong>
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
            <div>
              Charge: <strong>₹{parcel.charge}</strong>
            </div>
            <div>
              Last Updated:{' '}
              <strong>
                {new Date(parcel.updatedAt).toLocaleString()}
              </strong>
            </div>
          </div>

          <TrackingTimeline status={parcel.status} />
        </div>
      )}
    </div>
  );
}

export default TrackParcelPage;
