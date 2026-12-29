// These files use the exact same Markdown and expanded examples as docs.html.
const fs = require('node:fs')
const path = require('node:path')
const site = 'https://usenoodles.dev'
const repo = 'https://github.com/HomemadeToast57/noodles'
const output = path.resolve(__dirname, '../../web')
const write = (file, text) => fs.writeFileSync(path.join(output, file), text.trim() + '\n')
const sections = {
  start: 'Choose what to implement and try the sample files.',
  core: 'Read the .noodle file layout, manifest fields and timing rules.',
  libraries: 'Publish and load a self-hosted emoji library from one URL.',
  javascript: 'Read a .noodle file in a browser and respect motion preferences.',
  python: 'Open an archive with the Python standard library.',
  swift: 'Read a .noodle file on iPhone, iPad or Mac.',
  kotlin: 'Import custom emoji on Android.',
  playback: 'Keep copies in sync with a shared clock.',
  validation: 'Check archive sizes, images, timing and library URLs before import.',
  agents: 'Run the local read-only MCP server to search multiple libraries.'
}

function absolute(href) {
  if (href.startsWith('#')) return site + '/docs.html' + href
  if (href === 'NOODLE.md') return site + '/docs/core.md'
  if (href.endsWith('VALIDATION.md')) return site + '/docs/validation.md'
  if (href.endsWith('SPEC.md')) return site + '/docs/libraries.md'
  if (href.startsWith('examples/')) {
    if (href.endsWith('.noodle')) return site + '/libraries/' + href
    return repo + '/blob/main/' + href
  }
  return new URL(href, site).href
}

module.exports = function discovery(pages) {
  fs.mkdirSync(path.join(output, 'docs'), {recursive: true})
  const guide = [
    '# Noodles',
    '> Noodles is a proposed open standard for portable custom emoji, created by Jack Singer.',
    'Core defines a single .noodle file. Libraries is an optional way to share a collection. Apps choose how to store, display and manage emoji.',
    '## Documentation',
    '- [Full documentation](' + site + '/llms-full.txt): All guides and code examples in one Markdown document.'
  ]
  const full = ['# Noodles documentation\n\n' + guide[1] + '\n\n[Read online](' + site + '/docs.html)']
  for (const {id, title, md} of pages) {
    const filename = 'docs/' + id + '.md'
    const text = md.replace('<!-- preview -->', '[Animated sample](examples/hype.noodle) · [Still sample](examples/fire.noodle)')
      .split(/^(```[^\n]*\n[\s\S]*?^```[ \t]*$)/m)
      .map((chunk, i) => i % 2 ? chunk : chunk.replace(/\]\(([^\s)]+)\)/g, (_, url) => '](' + absolute(url) + ')')).join('')
    write(filename, text)
    guide.push('- [' + title + '](' + site + '/' + filename + '): ' + sections[id])
    full.push(text)
  }
  write('llms-full.txt', full.join('\n\n---\n\n'))
  write('llms.txt', guide.slice(0,4).join('\n\n') + '\n\n' + guide.slice(4).join('\n') + '\n\n## Optional\n\n' + [
    '- [Noodle Maker](' + site + '/make.html): Convert an image on your own device.',
    '- [Gallery](' + site + '/gallery.html): Browse emoji and connect a library.',
    '- [Example library](' + site + '/libraries/examples/index.json): A working index with two emoji.',
    '- [GitHub](' + repo + '): Source code and issue tracker.',
    '- [Terms](' + site + '/terms.html): Artwork credits, privacy and takedowns.'
  ].join('\n'))
  const locations = ['/', '/docs.html', '/make.html', '/gallery.html', '/terms.html']
  write('sitemap.xml', [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...locations.map(url => '  <url><loc>' + site + url + '</loc></url>'),
    '</urlset>'
  ].join('\n'))
  write('robots.txt', 'User-agent: *\nAllow: /\n\nSitemap: ' + site + '/sitemap.xml')
}
