export const CONTENT_SIGNAL = 'search=yes, ai-input=yes, ai-train=yes';
export const API_CATALOG_PATH = '/.well-known/api-catalog';
export const RESOURCE_DIRECTORY_PATH = '/.well-known/ard.json';
export const COVERAGE_API_PATH = '/api/movers/locations';

export const HOME_DISCOVERY_LINKS = [
  '</home.md>; rel="alternate"; type="text/markdown"',
  '</llms.txt>; rel="describedby"; type="text/plain"',
  `<${API_CATALOG_PATH}>; rel="api-catalog"; type="application/linkset+json"`,
  `<${RESOURCE_DIRECTORY_PATH}>; rel="ard"; type="application/json"`,
].join(', ');

export const MOVING_GUIDES = [
  { title: 'Find local movers', path: '/movers', description: 'Browse marketplace movers by location.' },
  { title: 'Find direct-booking locations', path: '/locations', description: 'Browse city pages for Wont Stop Moving direct services.' },
  { title: 'Get a moving quote', path: '/quote', description: 'Enter your move details on the website for an estimate.' },
  { title: 'How booking and payment work', path: '/how-booking-works.md', description: 'Read the booking and payment release guide.' },
  { title: 'Frequently asked questions', path: '/faq.md', description: 'Read answers to common moving questions.' },
];
