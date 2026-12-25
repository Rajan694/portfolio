const SoundIcon = ({ on, className }) => (
  <svg
    className={className}
    viewBox="0 0 16 16"
    aria-hidden="true"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M2.5 6.2v3.6h2.3l3.2 2.7v-9L4.8 6.2z" fill="currentColor" />
    {on ? <path d="M10.5 5.8a3 3 0 010 4.4M12.4 4a5.6 5.6 0 010 8" /> : <path d="M11 6.3l3 3.4M14 6.3l-3 3.4" />}
  </svg>
);

export default SoundIcon;
