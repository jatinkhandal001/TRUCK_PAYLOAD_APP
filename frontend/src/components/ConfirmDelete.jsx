export default function ConfirmDelete({ truckNumber, onConfirm, onCancel }) {
  return (
    <div className="confirm-modal-backdrop" onClick={onCancel}>
      <div className="confirm-modal" onClick={(e) => e.stopPropagation()}>
        <h2>Delete truck?</h2>
        <p>
          This will permanently remove truck{" "}
          <strong>{truckNumber}</strong> from the fleet. This action cannot
          be undone.
        </p>
        <div className="confirm-modal-actions">
          <button className="btn btn-secondary" onClick={onCancel}>
            Cancel
          </button>
          <button className="btn btn-danger" onClick={onConfirm}>
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}
