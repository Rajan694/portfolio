// still: a play triangle, otherwise two pause bars
const MotionIcon = ({ still, className }) => (
  <svg className={className} viewBox="0 0 16 16" aria-hidden="true">
    {still ? (
      <path d="M5 3.5v9l7-4.5z" fill="currentColor" />
    ) : (
      <path d="M5.5 4v8M10.5 4v8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    )}
  </svg>
);

export default MotionIcon;
