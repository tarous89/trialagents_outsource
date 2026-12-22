import test from 'node:test'
import assert from 'node:assert/strict'
import {scope} from '../app/server/rules.mjs'
import catalogue from '../providers/taxonomy/services.json' with {type: 'json'}

test('Scope accepts catalogue categories and services, excluding stage headings', () => {
  for (const stage of catalogue.stages) {
    assert.throws(() => scope({serviceId: stage.id}), /Unknown service/)
    for (const category of stage.categories) for (const {id} of [category, ...category.services]) {
      assert.equal(scope({serviceId: id}).serviceId, id)
    }
  }
  assert.equal(scope({}).serviceId, undefined)
  assert.equal(scope({serviceId: ''}).serviceId, '')
  assert.throws(() => scope({serviceId: 'missing'}), /Unknown service/)
})
