import './GhostLoading.css'
function GhostLoading({ className = '' }) {
  return (
    <span
      className={`ghost-loading ${className}`.trim()}
      aria-hidden="true"
    />
  )
}

export default GhostLoading