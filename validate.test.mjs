import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { validate } from './validate.mjs'

const sample = JSON.parse(readFileSync(new URL('./purchase.json', import.meta.url)))
test('passes the documented purchase', () => assert.equal(validate(sample), 'pass'))
test('skips another event even if purchase data is present', () => {
  assert.equal(validate({ ...sample, event: 'page_view' }), 'skip: not a purchase')
})
for (const [description, changes, expected] of [
  ['zero value', { value: 0 }, 'pass'],
  ['localized value', { value: '1.234,56' }, 'value must be a finite number'],
  ['numeric string', { value: '1234.56' }, 'value must be a finite number'],
  ['infinite value', { value: Infinity }, 'value must be a finite number'],
  ['blank ID', { transaction_id: '  ' }, 'transaction_id must be a non-empty string'],
  ['missing currency', { currency: undefined }, 'currency must be three uppercase letters'],
  ['invalid currency format', { currency: 'Tr1' }, 'currency must be three uppercase letters'],
  ['empty items', { items: [] }, 'items must be a non-empty array'],
  ['null item', { items: [null] }, 'items[0] must be an object'],
  ['missing item identity', { items: [{}] }, 'items[0] needs item_id or item_name'],
  ['name-only item', { items: [{item_name: 'Tea'}] }, 'pass'],
  ['second item price', { items: [{item_id:'1'}, {item_id:'2', price:'12,50'}] }, 'items[1].price must be a finite number'],
  ['quantity string', { items: [{item_id:'1', quantity:'2'}] }, 'items[0].quantity must be a finite number']
]) {
  test(description, () => assert.equal(validate({ ...sample, ecommerce: { ...sample.ecommerce, ...changes } }), expected))
}
test('missing ecommerce', () => assert.equal(validate({event: 'purchase'}), 'ecommerce must be an object'))

test('takes the currency from each order independently of the item language', () => {
  for (const [currency, item_name, value] of [
    ['JPY', '抹茶', 1500], ['USD', 'Thé vert', 5.99], ['EUR', 'شاي', 4.95],
    ['KWD', 'Çay', 1.275], ['INR', 'चाय', 85]
  ]) {
    const ecommerce = { ...sample.ecommerce, currency, value, items: [{ item_name, price: value }] }
    assert.equal(validate({ event: 'purchase', ecommerce }), 'pass')
  }
})
test('rejects an unassigned three-letter code', () => {
  assert.equal(validate({ ...sample, ecommerce: { ...sample.ecommerce, currency: 'ZZZ' } }),
    'currency is not a current ISO 4217 code')
})
