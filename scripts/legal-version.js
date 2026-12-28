// The version numbers of our Terms of Service and Privacy Policy: site/docs/legal/terms.yaml and privacy.yaml.
//   node scripts/legal-version.js check                                       is every change to the text numbered?
//   node scripts/legal-version.js bump terms|privacy material|urgent|non-material   the next number, dated now
// bump also writes the lines at the top of the Terms that name the version and the last material change (STAMPS).
// What each number means is written at the top of the two yaml files. The ACT 3 apps read those files.
const fs = require('fs')
const path = require('path')
const { execFileSync } = require('child_process')

const ROOT = path.join(__dirname, '..')
const DIR = 'site/docs/legal'
const DOCS = {
  terms: { text: 'terms-of-service.md', document: 'terms_of_service' },
  privacy: { text: 'privacy-policy.md', document: 'privacy_policy' },
}
const LINE = /^version:\s*"?(\d+)\.(\d+)\.(\d+)"?\s*$/m
const DATE = /^last_modified:\s*"?([^"\n]+?)"?\s*$/m
const AGREE_LINE = /^agree_version:\s*"?(\d+)\.(\d+)\.(\d+)"?\s*$/m
const AGREE_DATE = /^agree_modified:\s*"?([^"\n]+?)"?\s*$/m

/** The day in Pacific time, as every visitor reads it (also the homepage box). */
const longDay = (at) => new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'America/Los_Angeles' }).format(new Date(at))

/** Lines at the top of a text that follow from its yaml, so no date there is typed by hand. */
const STAMPS = {
  terms: [
    ['Last Updated', LINE, DATE],
    ['Last material or urgent change', AGREE_LINE, AGREE_DATE],
  ],
}

/** The text with those lines as the yaml has them. */
const stamped = (name, body, text) => {
  for (const [label, version, date] of STAMPS[name] ?? []) {
    const line = new RegExp(`^\\*\\*${label}:\\*\\* .*$`, 'm')
    if (!line.test(text)) throw new Error(`${DOCS[name].text}: no line "**${label}:** ..."`)
    text = text.replace(line, `**${label}:** version ${version.exec(body).slice(1, 4).join('.')} (${longDay(date.exec(body)[1])})`)
  }
  return text
}

const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).trim()

const parse = (body, name) => {
  const version = LINE.exec(body)
  const date = DATE.exec(body)
  if (!version) throw new Error(`${name}: no version "1.2.3"`)
  if (!date || Number.isNaN(Date.parse(date[1]))) throw new Error(`${name}: last_modified is not a date`)
  return version.slice(1, 4).map(Number)
}

/** When people last had to agree to the document; the homepage box shows for 4 months after it. Throws when it does not fit. */
const agreeModified = (body, name) => {
  const version = parse(body, name)
  const agree = AGREE_LINE.exec(body)?.slice(1, 4).map(Number)
  const date = AGREE_DATE.exec(body)?.[1]
  if (!agree || agree[0] !== version[0] || agree[1] !== version[1] || agree[2] > version[2])
    throw new Error(`${name}: agree_version must be the version that last raised the material or urgent number`)
  if (!date || Number.isNaN(Date.parse(date))) throw new Error(`${name}: agree_modified is not a date`)
  return date
}

const next = ([material, urgent, small], kind) => {
  if (kind === 'material') return [material + 1, 0, 0]
  if (kind === 'urgent') return [material, urgent + 1, 0]
  if (kind === 'non-material') return [material, urgent, small + 1]
  throw new Error('the kind of change is material, urgent or non-material')
}

const compare = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]

function check() {
  const problems = []
  for (const [name, { text, document }] of Object.entries(DOCS)) {
    const file = `${DIR}/${name}.yaml`
    try {
      const body = fs.readFileSync(path.join(ROOT, file), 'utf8')
      const now = parse(body, file)
      agreeModified(body, file)
      const words = fs.readFileSync(path.join(ROOT, DIR, text), 'utf8')
      if (stamped(name, body, words) !== words) problems.push(`${text}: the version lines at its top are not those of ${name}.yaml; the bump command writes them`)
      if (!new RegExp(`^document:\\s*${document}\\s*$`, 'm').test(body)) problems.push(`${file}: document must be ${document}`)
      // the newest commit that changed the version line, and the text as it was then
      const [numbered] = git('log', '--format=%H', '-G^version:', '--', file).split('\n').filter(Boolean)
      if (!numbered) continue // not committed yet
      const committed = parse(git('show', `${numbered}:${file}`), file)
      if (compare(now, committed) < 0) problems.push(`${file}: the version went down`)
      const changed = git('diff', '--name-only', numbered, '--', `${DIR}/${text}`)
      if (changed && compare(now, committed) <= 0)
        problems.push(`${text} changed after version ${now.join('.')} was set: node scripts/legal-version.js bump ${name} material|urgent|non-material`)
    } catch (error) {
      problems.push(error.message)
    }
  }
  if (problems.length) {
    console.error(problems.join('\n'))
    process.exit(1)
  }
  console.log('The legal documents and their version numbers match.')
}

function bump(name, kind) {
  if (!DOCS[name]) throw new Error('the document is terms or privacy')
  const file = path.join(ROOT, DIR, `${name}.yaml`)
  const body = fs.readFileSync(file, 'utf8')
  const version = next(parse(body, name), kind).join('.')
  const now = new Date().toISOString().replace(/\.\d+Z$/, 'Z')
  let out = body.replace(LINE, `version: "${version}"`).replace(DATE, `last_modified: "${now}"`)
  if (kind !== 'non-material') out = out.replace(AGREE_LINE, `agree_version: "${version}"`).replace(AGREE_DATE, `agree_modified: "${now}"`)
  const textFile = path.join(ROOT, DIR, DOCS[name].text)
  const words = stamped(name, out, fs.readFileSync(textFile, 'utf8'))
  fs.writeFileSync(textFile, words)
  fs.writeFileSync(file, out)
  console.log(`${name}: ${version}, ${now}. Commit it together with ${DOCS[name].text}.`)
}

module.exports = { DIR, agreeModified, stamped }

if (require.main === module) {
  const [command, ...args] = process.argv.slice(2)
  if (command === 'check') check()
  else if (command === 'bump') bump(...args)
  else {
    console.error('node scripts/legal-version.js check | bump terms|privacy material|urgent|non-material')
    process.exit(2)
  }
}
