import { Container, Mist, OpenField, Reveal, Rise, TextLink } from '@/components/ui';
import { LINKS, WORK } from '@/content';
import Marquee from './Marquee';
import Role from './Role';

const half = Math.ceil(WORK.skills.length / 2);

const Work = () => (
  <>
    <Mist className="pt-[16vh] pb-[14vh]" id="work" kind="thin" aria-labelledby="work-title">
      <Container>
        <Rise id="work-title">Two roles at Argusoft</Rise>
        <Reveal as="p" className="mt-7 max-w-[34em] text-[clamp(19px,1.7vw,25px)] leading-[1.4]">
          {WORK.intro}
          {LINKS.resume ? (
            <>
              {' '}
              <TextLink href={LINKS.resume} away>
                The full story is in my résumé
              </TextLink>
            </>
          ) : null}
        </Reveal>
        {WORK.roles.map((r) => (
          <Role key={r.title} role={r} />
        ))}
      </Container>
      <div className="mt-[10vh] grid gap-1.5" role="group" aria-label="Tools I use" data-train>
        <Marquee items={WORK.skills.slice(0, half)} dir={1} />
        <Marquee items={WORK.skills.slice(half)} dir={-1} />
      </div>
    </Mist>
    <OpenField />
  </>
);

export default Work;
