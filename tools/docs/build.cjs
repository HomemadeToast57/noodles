// Build the static docs from the same Markdown and examples shipped on GitHub.
const fs = require('node:fs')
const path = require('node:path')
const { marked } = require('marked')
const highlight = require('./highlight.cjs')
const root = path.resolve(__dirname, '../..')
const read = file => fs.readFileSync(path.join(root, file), 'utf8').trim()
const local = file => read('tools/docs/' + file)
const base64 = file => fs.readFileSync(path.join(root, file)).toString('base64')
const repo = 'https://github.com/HomemadeToast57/noodles'
const pages = [
  ['Overview', 'start', 'Getting started', 'tools/docs/start.md'],
  ['Standard', 'core', 'Core', 'NOODLE.md'],
  ['Standard', 'libraries', 'Libraries', 'SPEC.md'],
  ['Implementation', 'javascript', 'JavaScript', 'tools/docs/javascript.md'],
  ['Implementation', 'python', 'Python', 'tools/docs/python.md'],
  ['Implementation', 'swift', 'Swift', 'tools/docs/swift.md'],
  ['Implementation', 'kotlin', 'Kotlin', 'tools/docs/kotlin.md'],
  ['Implementation', 'playback', 'Playback', 'tools/docs/playback.md'],
  ['Implementation', 'validation', 'Validation', 'VALIDATION.md'],
  ['Examples', 'agents', 'Agent search', 'mcp/README.md']
]
const reader = read('examples/read-noodle.js')
const code = (lang, content) => '```' + lang + '\n' + content + '\n```'
const preview = local('preview.html')
const documents = []
const articles = pages.map(([group, id, title, file]) => {
  const md = read(file)
    .replace('<!-- reader -->', () => code('js', reader))
    .replace('<!-- browser -->', () => code('html', read('examples/index.html').split('</style>')[1].trim()))
    .replace('<!-- python -->', () => code('python', read('examples/read_noodle.py').split('if __name__')[0].trim()))
    .replace('<!-- swift -->', () => code('swift', read('examples/ReadNoodle.swift')))
    .replace('<!-- kotlin -->', () => code('kotlin', read('examples/ReadNoodle.kt')))
  documents.push({id, title, md})
  const html = highlight(marked.parse(md))
    .replace('<!-- preview -->', () => preview)
    .replaceAll('href="../SPEC.md"', 'href="#libraries"')
    .replaceAll('href="../VALIDATION.md"', 'href="#validation"')
    .replaceAll('href="NOODLE.md"', 'href="#core"')
    .replaceAll('href="VALIDATION.md"', 'href="#validation"')
    .replace('href="examples/index.html"', 'href="#javascript"')
    .replace('href="examples/read_noodle.py"', 'href="#python"')
    .replace('href="examples/ReadNoodle.swift"', 'href="#swift"')
    .replace('href="examples/ReadNoodle.kt"', 'href="#kotlin"')
    .replace(/href="examples\/(fire|hype).noodle"/g, 'href="libraries/examples/$1.noodle" download="$1.noodle"')
    .replaceAll('<table>', '<div class="scroll"><table>').replaceAll('</table>', '</table></div>')
  return `<article id="${id}" data-group="${group}" data-label="${title}" data-source="${file}">
${html}<template>${md.replaceAll('&','&amp;').replaceAll('<','&lt;')}</template></article>`
}).join('\n')
require('./discovery.cjs')(documents)
const logo = read('web/gallery.html').split('aria-label="Noodles home">')[1].split('</button>')[0]
const samples = Object.fromEntries(['hype','fire'].map(name => [name, base64('examples/'+name+'.noodle')]))
// Bundle the same reader and player for the downloadable, offline docs.
const playback = ['player','core','demo'].map(name => read('web/'+name+'.js')
  .replace(/^import .+$/gm,'').replaceAll('export ','')).join('\n')
const plainLinks = documents.map(({id, title}) => `<a href="#${id}">${title}</a>`).join(' · ')
const parts = { articles, plainLinks, logo, repo, theme: read('web/theme.js'), cues: read('web/cuelume.js') + '\n' + read('web/cues.js'), css: read('web/theme.css') + '\n' + local('style.css'), script: local('docs.js'), playback, samples: JSON.stringify(samples) }
const page = local('template.html').replace(/{{(\w+)}}/g, (_,key) => parts[key]) + '\n'
fs.writeFileSync(path.join(root, 'web/docs.html'), page)
