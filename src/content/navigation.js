import { LINKS } from './data';

export const NAV = [
  ['#work', 'Work'],
  ['#projects', 'Projects'],
  ['#about', 'About'],
  ['#contact', 'Contact'],
];

export const PAGES = [['#top', 'Home'], ...NAV];

export const AWAY = [
  ['Résumé (PDF)', LINKS.resume],
  ['GitHub', LINKS.github],
  ['LinkedIn', LINKS.linkedin],
].filter(([, href]) => href);
