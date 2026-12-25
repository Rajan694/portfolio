// the line that the projects hang on; only on wide screens, where they hang side by side
const Rope = () => (
  <svg
    className="absolute top-[calc(var(--top)-2.2vh)] left-0 hidden h-[7vh] w-full overflow-visible rail:block"
    viewBox="0 0 100 30"
    preserveAspectRatio="none"
    aria-hidden="true"
  >
    <path
      className="fill-none stroke-[#4a3a28] stroke-[2.5]"
      d="M0 4C28 21 72 21 100 4"
      vectorEffect="non-scaling-stroke"
    />
  </svg>
);

export default Rope;
