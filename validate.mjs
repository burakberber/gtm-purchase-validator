import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const template = readFileSync(new URL('./template.tpl', import.meta.url), 'utf8')
const source = template.split('___SANDBOXED_JS_FOR_WEB_TEMPLATE___')[1].split('___WEB_PERMISSIONS___')[0]
const runTemplate = new Function('data', 'require', source)

function templateApi(name) {
  if (name !== 'getType') throw new Error('Unsupported template API: ' + name)
  return value => value === null ? 'null' : Array.isArray(value) ? 'array' : typeof value
}

export function validate(event) {
  return runTemplate({ eventName: event.event, ecommerce: event.ecommerce }, templateApi)
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try {
    const [file, ...extra] = process.argv.slice(2)
    if (!file || extra.length) throw new Error('Usage: node validate.mjs <event.json>')
    const result = validate(JSON.parse(readFileSync(file, 'utf8')))
    console.log(result)
    process.exitCode = result === 'pass' ? 0 : 1
  } catch (error) {
    console.error(error.message)
    process.exitCode = 2
  }
}
