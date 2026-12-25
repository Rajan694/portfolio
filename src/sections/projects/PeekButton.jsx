import { ArrowIcon } from '@/components/icons';

// Opens a case study. The round end floods the whole button when it, or the hanging picture beside it, is pointed at.
const PeekButton = ({ name, onClick }) => (
  <button
    type="button"
    className="group/peek relative isolate mt-2.5 inline-flex cursor-pointer items-center gap-3.5 overflow-hidden rounded-full bg-white py-[5px] pr-[5px] pl-5.5 text-[17px] leading-none font-[650] text-ink transition-[color] duration-350 group-has-[[data-shots]:hover]/hang:text-white hover:text-white focus-visible:text-white active:scale-[0.97]"
    onClick={onClick}
  >
    <span className="pb-0.5">
      Open<span className="sr-only"> the {name} case study</span>
    </span>
    <i
      className="relative grid size-[42px] place-items-center text-white before:absolute before:inset-0 before:-z-1 before:rounded-full before:bg-accent before:transition-transform before:duration-600 before:ease-soft group-has-[[data-shots]:hover]/hang:before:scale-600 group-[:is(:hover,:focus-visible)]/peek:before:scale-600"
      aria-hidden="true"
    >
      <ArrowIcon className="size-4.5 transition-transform duration-500 ease-soft group-has-[[data-shots]:hover]/hang:rotate-45 group-[:is(:hover,:focus-visible)]/peek:rotate-45" />
    </i>
  </button>
);

export default PeekButton;
