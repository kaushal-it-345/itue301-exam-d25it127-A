import TrackingTimeline from './TrackingTimeline';

const STATUS_COLOR_MAP = {
  booked: 'blue',
  'in-transit': 'orange',
  'out-for-delivery': 'purple',
  delivered: 'green',
  cancelled: 'grey',
};

/**
 * Presentational ParcelCard component.
 * Receives parcel fields + onCancel callback and never calls the API directly.
 */
function ParcelCard({
  trackingId,
  destinationCity,
  weightKg,
  serviceType,
  status,
  charge,
  onCancel,
}) {
  const pillColor = STATUS_COLOR_MAP[status] || 'grey';

  return (
    <article className="parcel-card">
      <div className="parcel-card-top">
        <span className="tracking-id">{trackingId}</span>
        <div className="badge-group">
          {serviceType === 'express' && (
            <span className="express-tag">EXPRESS</span>
          )}
          <span
            className="status-pill"
            style={{ backgroundColor: pillColor }}
          >
            {status}
          </span>
        </div>
      </div>

      <div className="parcel-details">
        <div>
          Destination: <strong>{destinationCity}</strong>
        </div>
        <div>
          Weight: <strong>{weightKg} kg</strong>
        </div>
        <div>
          Service: <strong>{serviceType}</strong>
        </div>
        <div>
          Charge: <strong>₹{charge}</strong>
        </div>
      </div>

      <TrackingTimeline status={status} />

      {status === 'booked' && (
        <div>
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => onCancel(trackingId)}
          >
            Cancel
          </button>
        </div>
      )}
    </article>
  );
}

export default ParcelCard;
