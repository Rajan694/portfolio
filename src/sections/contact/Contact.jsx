import { Container, Mist, Rise, TextLink } from '@/components/ui';
import { LINKS } from '@/content';
import { go } from '@/lib';
import ContactForm from './ContactForm';

const Contact = () => (
  <section id="contact" aria-labelledby="contact-title">
    {/* the last heading waits for the sky: it opens above the trees and stays there while the kite flies */}
    <div className="h-[170vh] pt-[15vh] max-lg:h-[140vh]" data-sky>
      <Container className="sticky top-[15vh]">
        <Rise id="contact-title" from="68%" className="max-w-[8.2em]">
          Let's build something useful
        </Rise>
      </Container>
    </div>
    <Mist as="div" className="pt-[16vh]">
      <Container className="grid grid-cols-[minmax(0,5fr)_minmax(0,6fr)] gap-x-[7vw] gap-y-10 max-lg:grid-cols-1 max-lg:gap-10">
        <div>
          <p className="max-w-[34em] text-[clamp(19px,1.7vw,25px)] leading-[1.4]">
            Open to full-stack and AI product roles, and to interesting side projects.
          </p>
          <p className="mt-7 flex flex-wrap gap-x-6.5 gap-y-2.5 text-[20px]">
            <TextLink href={LINKS.linkedin} away>
              LinkedIn
            </TextLink>
            <TextLink href={LINKS.github} away>
              GitHub
            </TextLink>
            <TextLink href={LINKS.openvsx} away>
              Open VSX
            </TextLink>
            {LINKS.resume ? (
              <TextLink href={LINKS.resume} away>
                Résumé (PDF)
              </TextLink>
            ) : null}
          </p>
        </div>
        <ContactForm />
      </Container>
      <Container as="footer" className="flex flex-wrap justify-between gap-x-8 gap-y-3 pt-[14vh] pb-9">
        <span suppressHydrationWarning>© {new Date().getFullYear()} Rajan Kumar</span>
        <TextLink href="#top" onClick={(e) => go(e, '#top')}>
          Back to the first rain
        </TextLink>
      </Container>
    </Mist>
  </section>
);

export default Contact;
