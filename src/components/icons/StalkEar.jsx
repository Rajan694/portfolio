const GRAINS = [
  [12, 23, -62],
  [17, 15, -44],
  [24, 9.5, -26],
  [33, 6.5, -8],
  [16, 25, -36],
  [22.5, 17.5, -18],
  [30, 13, 4],
];

// the ear of rice at the top of the stalk
const StalkEar = ({ className }) => (
  <svg className={className} viewBox="0 0 44 44">
    <path className="fill-none stroke-accent stroke-2" d="M8 44C9 24 16 10 34 7" vectorEffect="non-scaling-stroke" />
    {GRAINS.map(([x, y, a]) => (
      <ellipse key={x} className="fill-accent" cx={x} cy={y} rx="4.2" ry="1.9" transform={`rotate(${a} ${x} ${y})`} />
    ))}
  </svg>
);

export default StalkEar;
