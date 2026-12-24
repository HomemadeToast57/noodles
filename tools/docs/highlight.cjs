// Color code while the docs are built, so the page needs no highlighting library.
const words = {
  js: 'async await catch const else export for from function if import let new null of return throw true false try while',
  python: 'as def else for from if import in is None not raise return with True False',
  swift: 'as case else enum false for func guard if import in let nil return self struct throw throws true try var while',
  kotlin: 'as catch class else false for fun if import in null return true try val var while',
  json: 'true false null',
  sh: ''
}
const comments = { js: '//[^\\n]*|/\\*[\\s\\S]*?\\*/', swift: '//[^\\n]*', kotlin: '//[^\\n]*', python: '#[^\\n]*|"""[\\s\\S]*?"""', sh: '#[^\\n]*' }
const strings = `"(?:\\\\.|[^"\\\\\\n])*"|'(?:\\\\.|[^'\\\\\\n])*'|\`(?:\\\\.|[^\`\\\\])*\``
const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const decode = html => html.replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&quot;', '"').replaceAll('&#39;', "'").replaceAll('&amp;', '&')

function paint(code, rules) {
  const pattern = new RegExp(rules.map(([name, rule]) => `(?<${name}>${rule})`).join('|'), 'g')
  let html = '', end = 0
  for (const match of code.matchAll(pattern)) {
    const [name] = Object.entries(match.groups).find(([, text]) => text !== undefined)
    html += escape(code.slice(end, match.index)) + `<span class="t-${name}">${escape(match[0])}</span>`
    end = match.index + match[0].length
  }
  return html + escape(code.slice(end))
}

function script(code, lang) {
  const rules = []
  if (comments[lang]) rules.push(['note', comments[lang]])
  if (lang === 'json') rules.push(['key', '"(?:\\\\.|[^"\\\\])*"(?=\\s*:)'])
  rules.push(['text', strings])
  if (words[lang]) rules.push(['word', `(?<![\\w.])(?:${words[lang].replaceAll(' ', '|')})(?!\\w)`])
  if (lang !== 'json' && lang !== 'sh') rules.push(['call', '[A-Za-z_]\\w*(?=\\()'])
  if (lang !== 'sh') rules.push(['number', '\\b(?:0x[\\da-fA-F]+|\\d+(?:\\.\\d+)?)\\b'])
  return paint(code, rules)
}

function markup(code) {
  const rules = [['note', '<!--[\\s\\S]*?-->'], ['text', '"[^"\\n]*"'], ['key', '(?<=\\s)[\\w-]+(?==)'], ['word', '</?[\\w-]+|/?>']]
  return code.split(/(<script[^>]*>[\s\S]*?<\/script>)/).map(part => {
    const [, open, body, close] = part.match(/^(<script[^>]*>)([\s\S]*?)(<\/script>)$/) || []
    return open ? paint(open, rules) + script(body, 'js') + paint(close, rules) : paint(part, rules)
  }).join('')
}

module.exports = html => html.replace(/(<pre><code class="language-(\w+)">)([\s\S]*?)(<\/code>)/g, (all, open, lang, body, close) => {
  if (lang !== 'html' && !(lang in words)) return all
  return open + (lang === 'html' ? markup : script)(decode(body), ...(lang === 'html' ? [] : [lang])) + close
})
