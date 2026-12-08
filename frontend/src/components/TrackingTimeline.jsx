const TRACKING_STEPS = [
  { key: 'booked', label: 'Booked' },
  { key: 'in-transit', label: 'In Transit' },
  { key: 'out-for-delivery', label: 'Out for Delivery' },
  { key: 'delivered', label: 'Delivered' },
];

/**
 * Presentational 4-stage parcel tracking timeline.
 */
function TrackingTimeline({ status }) {
  if (status === 'cancelled') {
    return (
      <div className="tracking-cancelled">
        Shipment cancelled — tracking closed.
      </div>
    );
  }

  const currentIndex = TRACKING_STEPS.findIndex((step) => step.key === status);

  return (
    <div className="tracking-timeline" aria-label="Parcel tracking progress">
      {TRACKING_STEPS.map((step, index) => {
        const isDone = currentIndex > index || status === 'delivered';
        const isCurrent = currentIndex === index && status !== 'delivered';
        const stepClass = isDone
          ? 'tracking-step done'
          : isCurrent
            ? 'tracking-step current'
            : 'tracking-step';

        return (
          <div key={step.key} className={stepClass}>
            <div className="tracking-step-dot">
              {isDone ? '✓' : index + 1}
            </div>
            <span>{step.label}</span>
          </div>
        );
      })}
    </div>
  );
}

export default TrackingTimeline;
