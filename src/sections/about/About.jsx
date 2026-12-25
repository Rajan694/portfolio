import { Container, Mist, OpenField, Reveal, Rise } from '@/components/ui';
import { ABOUT } from '@/content';
import Dongle from './Dongle';

const repairs = ABOUT.repairs.map((r, i) => (i ? r.toLowerCase() : r)).join(', ');

const Note = ({ title, children, ...rest }) => (
  <Reveal className="max-w-[24em]" {...rest}>
    <h3 className="mb-2.5 text-[clamp(24px,2.2vw,34px)] leading-[1.1] font-bold tracking-[-0.02em] text-balance text-ink">
      {title}
    </h3>
    <p>{children}</p>
  </Reveal>
);

const About = () => (
  <>
    <Mist className="pt-[16vh] pb-[10vh]" id="about" aria-labelledby="about-title">
      <Container className="grid grid-cols-split gap-x-split gap-y-[9vh] max-lg:grid-cols-1">
        <Rise id="about-title" className="col-span-full">
          {ABOUT.title.join(' ')}
        </Rise>
        <div className="grid max-w-[34em] gap-5.5 text-[clamp(19px,1.55vw,23px)] leading-[1.45] lg:col-start-2">
          {ABOUT.paras.map((p) => (
            <Reveal as="p" key={p}>
              {p}
            </Reveal>
          ))}
        </div>
      </Container>
      <Dongle dongle={ABOUT.dongle} />
      <Container className="grid grid-cols-split gap-x-split py-[8vh] text-[20px] leading-[1.4] max-lg:grid-cols-1 max-lg:gap-10">
        <Note title="Fixed so far, 20 and counting">{repairs}.</Note>
        <Note title="On the bench now" delay={0.1}>
          {ABOUT.now}
        </Note>
      </Container>
    </Mist>
    <OpenField />
  </>
);

export default About;
