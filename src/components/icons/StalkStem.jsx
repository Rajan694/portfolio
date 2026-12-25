// a pale stem, and over it the part that has grown so far (--progress comes from scroll.js)
const StalkStem = ({ className }) => (
  <svg className={className} viewBox="0 0 40 400" preserveAspectRatio="none" aria-hidden="true">
    <path
      className="fill-none stroke-tint/70 stroke-[2.5]"
      d="M20 400V0"
      pathLength="1"
      vectorEffect="non-scaling-stroke"
    />
    <path
      className="fill-none stroke-accent stroke-[2.5] [stroke-dasharray:1] [stroke-dashoffset:calc(1_-_var(--progress))]"
      d="M20 400V0"
      pathLength="1"
      vectorEffect="non-scaling-stroke"
    />
  </svg>
);

export default StalkStem;
