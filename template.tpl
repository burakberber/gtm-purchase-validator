___TERMS_OF_SERVICE___

By creating or modifying this file you agree to Google Tag Manager's Community Template Gallery Developer Terms of Service available at https://developers.google.com/tag-manager/gallery-tos (or such other URL as Google may provide), as modified from time to time.

___INFO___

{
  "type": "MACRO",
  "id": "cvt_temp_public_id",
  "version": 1,
  "securityGroups": [],
  "displayName": "GA4 Purchase Validator",
  "description": "Check a purchase payload in Preview and report the first field that needs attention.",
  "containerContexts": ["WEB"]
}

___TEMPLATE_PARAMETERS___

[
  {"type":"TEXT","name":"eventName","displayName":"Event name","simpleValueType":true,"help":"Select the built-in Event variable."},
  {"type":"TEXT","name":"ecommerce","displayName":"Ecommerce object","simpleValueType":true,"help":"Select the Data Layer Variable for ecommerce. Use the whole object."}
]

___SANDBOXED_JS_FOR_WEB_TEMPLATE___

const getType = require('getType');
const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

function hasText(value) {
  return getType(value) === 'string' && value.trim().length > 0;
}

function finite(value) {
  return getType(value) === 'number' && value - value === 0;
}

if (data.eventName !== 'purchase') return 'skip: not a purchase';
const order = data.ecommerce;
if (getType(order) !== 'object') return 'ecommerce must be an object';
if (!hasText(order.transaction_id)) return 'transaction_id must be a non-empty string';
if (!finite(order.value)) return 'value must be a finite number';
if (!hasText(order.currency) || order.currency.length !== 3) return 'currency must be three uppercase letters';
for (let i = 0; i < 3; i++) {
  if (alphabet.indexOf(order.currency.charAt(i)) < 0) return 'currency must be three uppercase letters';
}
if (getType(order.items) !== 'array' || order.items.length === 0) return 'items must be a non-empty array';
for (let i = 0; i < order.items.length; i++) {
  const item = order.items[i];
  const field = 'items[' + i + ']';
  if (getType(item) !== 'object') return field + ' must be an object';
  if (!hasText(item.item_id) && !hasText(item.item_name)) return field + ' needs item_id or item_name';
  if (item.price !== undefined && !finite(item.price)) return field + '.price must be a finite number';
  if (item.quantity !== undefined && !finite(item.quantity)) return field + '.quantity must be a finite number';
}
return 'pass';

___WEB_PERMISSIONS___

[]

___TESTS___

scenarios:
- name: Skip unrelated events
  code: |-
    assertThat(runCode({eventName: 'page_view'})).isEqualTo('skip: not a purchase');
- name: Accept numeric purchase
  code: |-
    const order = {transaction_id: 'TEST-1', value: 12.5, currency: 'TRY', items: [{item_id: 'sample'}]};
    assertThat(runCode({eventName: 'purchase', ecommerce: order})).isEqualTo('pass');
- name: Reject formatted amount
  code: |-
    const order = {transaction_id: 'TEST-2', value: '12,50', currency: 'TRY', items: [{item_id: 'sample'}]};
    assertThat(runCode({eventName: 'purchase', ecommerce: order})).isEqualTo('value must be a finite number');
