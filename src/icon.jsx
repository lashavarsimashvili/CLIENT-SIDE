export const icon = (I, label, action, cls = '') => (
  <button
    type="button"
    className={'icon ' + cls}
    title={label}
    aria-label={label}
    onClick={action}
  >
    <I size={21} />
  </button>
)
