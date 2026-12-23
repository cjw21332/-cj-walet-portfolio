import { codeUrl, EMAIL, FACEBOOK, GITHUB, projects, SITE, skills } from './data/content'
import { route } from './routes'

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
const person = {
  '@type': 'Person', '@id': `${SITE}/#cj`, name: 'Charles James Walet', alternateName: ['CJ Walet', 'Charles James “CJ” J. Walet'], url: `${SITE}/`, image: `${SITE}/img/portrait-720.webp`, email: `mailto:${EMAIL}`, jobTitle: 'Web and mobile developer',
  address: { '@type': 'PostalAddress', addressLocality: 'Quezon City', addressCountry: 'PH' }, affiliation: { '@type': 'CollegeOrUniversity', name: 'Quezon City University' },
  knowsAbout: skills.flatMap(g => g.items).slice(0, 18), sameAs: [`https://github.com/${GITHUB}`, FACEBOOK],
}

/** Everything a search engine or a link preview reads. */
export function head(path: string) {
  const { page, slug } = route(path), p = projects.find(x => x.slug === slug), url = SITE + path
  const title = p ? `${p.name}: how it works | CJ Walet` : page === 'list' ? 'All work | CJ Walet' : page === 'missing' ? 'Page not found | CJ Walet' : 'CJ Walet | Web and mobile developer, Quezon City'
  const about = p ? p.summary : page === 'list' ? 'Eight systems by CJ Walet, newest first: a fitness app, a construction admin suite, a registration system, online ordering, a library portal, a job board and two tills.'
    : 'Charles James “CJ” Walet builds the software behind the counter: tills, online ordering, a library desk, a site office and a fitness app. Open to internships and entry-level roles.'
  if (page === 'missing') return `<title>${title}</title>\n    <meta name="robots" content="noindex" />`
  const image = `${SITE}/og/${p ? p.slug : 'home'}.jpg`
  const data = { '@context': 'https://schema.org', '@graph': [person, p
    ? { '@type': 'SoftwareSourceCode', name: p.name, description: p.summary, url, image, codeRepository: codeUrl(p), programmingLanguage: p.stack, dateCreated: p.started, author: { '@id': person['@id'] } }
    : page === 'list' ? { '@type': 'ItemList', itemListElement: projects.map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x.name, url: `${SITE}/work/${x.slug}/` })) }
      : { '@type': 'ProfilePage', url, name: title, mainEntity: { '@id': person['@id'] } }] }
  return [
    `<title>${esc(title)}</title>`, `<meta name="description" content="${esc(about)}" />`, `<link rel="canonical" href="${url}" />`,
    `<meta property="og:type" content="${p ? 'article' : 'website'}" />`, `<meta property="og:site_name" content="CJ Walet" />`, `<meta property="og:title" content="${esc(title)}" />`, `<meta property="og:description" content="${esc(about)}" />`,
    `<meta property="og:url" content="${url}" />`, `<meta property="og:image" content="${image}" />`, '<meta property="og:image:width" content="1200" />', '<meta property="og:image:height" content="630" />',
    `<meta property="og:image:alt" content="${esc(p ? `${p.name} running on its counter` : 'A long counter at dusk with eight working systems on it')}" />`, '<meta name="twitter:card" content="summary_large_image" />',
    `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`,
  ].join('\n    ')
}
