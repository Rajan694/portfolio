import { useState } from 'react';
import { Rope } from '@/components/icons';
import { Button, Mist, OpenField, Rise, TextLink } from '@/components/ui';
import { EARLY, LINKS, PROJECTS } from '@/content';
import CaseStudy from './CaseStudy';
import ProjectCard from './ProjectCard';

/* Wide screens get one long line across the field, walked along sideways: scroll.js puts is-rail on the section,
   which turns on the rail: classes in here. Everywhere else the projects are a plain column. */
const Projects = () => {
  const [open, setOpen] = useState(null);
  return (
    <>
      <Mist className="py-[12vh] rail:p-0" id="projects" data-rail kind="low" aria-labelledby="projects-title">
        <div className="rail:sticky rail:top-0 rail:h-screen rail:overflow-hidden">
          <div
            className="grid gap-[14vh] px-edge [--top:17vh] rail:flex rail:h-full rail:w-max rail:gap-0 rail:px-0 rail:will-change-transform"
            data-track
          >
            <header
              className="rail:relative rail:flex rail:h-full rail:w-[74vw] rail:flex-none rail:items-end rail:pr-[8vw] rail:pb-[9vh] rail:pl-edge"
              data-panel
            >
              <Rope />
              <Rise id="projects-title">Built on my own time</Rise>
            </header>
            {PROJECTS.map((p) => (
              <ProjectCard key={p.id} project={p} onOpen={() => setOpen(p)} />
            ))}
            <div
              className="grid content-end justify-items-start gap-5 text-[20px] leading-[1.4] rail:relative rail:h-full rail:w-[52vw] rail:flex-none rail:pr-[12vw] rail:pb-[7vh] rail:pl-[5vw]"
              data-panel
            >
              <Rope />
              <p>
                There is more on GitHub, like{' '}
                <TextLink href={EARLY[0].href} away>
                  {EARLY[0].name}
                </TextLink>{' '}
                and the playlist downloaders where Sonare started.
              </p>
              <Button href={LINKS.github + '?tab=repositories'} target="_blank" rel="noopener">
                All repositories
              </Button>
            </div>
          </div>
        </div>
        <CaseStudy project={open} onClose={() => setOpen(null)} onNext={setOpen} />
      </Mist>
      <OpenField />
    </>
  );
};

export default Projects;
