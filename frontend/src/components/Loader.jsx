export default function Loader() {
  return (
    <div className="loader" role="status" aria-live="polite">
      <div className="loader-spinner" aria-hidden="true" />
      <span className="sr-only">Loading</span>
    </div>
  );
}
