// Colour map object: each status gets its own pill colour
const STATUS_COLORS = {
  booked: '#2563eb',
  'in-transit': '#d97706',
  'out-for-delivery': '#7c3aed',
  delivered: '#16a34a',
  cancelled: '#6b7280',
};

// Reusable card, fully driven by props
function ParcelCard({ trackingId, destinationCity, weightKg, serviceType, status, charge, onCancel }) {
  return (
    <div className="parcel-card">
      <div className="parcel-card-header">
        <span className="tracking-id">{trackingId}</span>
        {serviceType === 'express' && <span className="express-tag">EXPRESS</span>}
      </div>

      <p>
        <strong>Destination:</strong> {destinationCity}
      </p>
      <p>
        <strong>Weight:</strong> {weightKg} kg
      </p>
      <p>
        <strong>Service:</strong> {serviceType}
      </p>
      <p>
        <strong>Charge:</strong> ₹{charge}
      </p>

      <div className="parcel-card-footer">
        <span className="status-pill" style={{ backgroundColor: STATUS_COLORS[status] || '#6b7280' }}>
          {status}
        </span>

        {status === 'booked' && (
          <button type="button" className="btn btn-danger" onClick={() => onCancel(trackingId)}>
            Cancel
          </button>
        )}
      </div>
    </div>
  );
}

export default ParcelCard;
