// The line that the projects hang on; only on wide screens, where they hang side by side.
// pole: a bamboo pole at its left end, where the line is tied up. It stands in the rice, so its foot fades into the mist.
const Rope = ({ pole }) => (
  <>
    {pole ? (
      <span
        className="absolute top-[calc(var(--top)-5vh)] bottom-[12vh] left-0 hidden w-2.5 -translate-x-1/2 rounded-t-[3px] bg-[repeating-linear-gradient(transparent_0_12.6vh,rgb(74_58_30/0.55)_12.6vh_calc(12.6vh+2px),rgb(255_246_208/0.4)_calc(12.6vh+2px)_calc(12.6vh+4px)),linear-gradient(90deg,#857139,#cdb873_38%,#a8924f_66%,#5f4f27)] mask-[linear-gradient(#000_55%,transparent)] rail:block"
        aria-hidden="true"
      />
    ) : null}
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
    {pole ? (
      <i
        className="absolute top-[calc(var(--top)-2vh)] left-0 hidden h-[1.5vh] w-3.5 -translate-x-1/2 rounded-[3px] bg-[repeating-linear-gradient(#4a3a28_0_2px,#7a6242_2px_4px)] rail:block"
        aria-hidden="true"
      />
    ) : null}
  </>
);

export default Rope;
