import { Rope } from '@/components/icons';
import { cn } from '@/lib';
import Cloth from './Cloth';
import PeekButton from './PeekButton';

// One project on the line. --h is how tall its cloth hangs. A tall cloth has its words beside it, not under it.
const ProjectCard = ({ project: p, onOpen }) => {
  const { tall } = p.cover;
  return (
    <article
      className={cn(
        'group/hang grid gap-6.5 rail:relative rail:h-full rail:flex-none rail:px-[5vw] rail:pt-(--top)',
        tall ? '[--h:64vh] rail:flex rail:gap-[3vw]' : '[--h:42vh] rail:block',
      )}
      data-hang
    >
      <Rope pole />
      <button
        type="button"
        className={cn(
          'relative block cursor-pointer text-left rail:flex rail:items-start rail:gap-[3vw]',
          tall && 'w-[min(100%,320px)] rail:w-auto rail:self-start',
        )}
        onClick={onOpen}
        data-shots
        data-cursor="Open"
        aria-label={`Open the ${p.name} case study`}
      >
        <Cloth src={p.cover.src} alt={p.alt} w={p.cover.w} h={p.cover.h} />
        {p.shot2 ? <Cloth src={p.shot2} alt={p.alt2} w={720} h={1600} phone /> : null}
      </button>
      <div
        className={cn(
          'grid max-w-[32em] justify-items-start gap-2 [&_p]:text-[18px] [&_p]:leading-[1.4]',
          tall
            ? 'rail:mb-[7vh] rail:w-[19em] rail:self-end'
            : 'rail:absolute rail:bottom-[7vh] rail:left-[5vw] rail:w-[min(34em,80%)]',
        )}
      >
        <h3 className="text-[clamp(34px,3.8vw,60px)] leading-none font-bold tracking-[-0.04em] text-balance text-ink">
          {p.name}
        </h3>
        {p.study ? null : <p className="font-[650] text-accent">{p.kind}</p>}
        <p>{p.short || p.tag}</p>
        <PeekButton name={p.name} onClick={onOpen} />
      </div>
    </article>
  );
};

export default ProjectCard;
