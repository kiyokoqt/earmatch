import assert from 'node:assert/strict'
import {round} from './model.mjs'
for(const flip of [true,false]){
 const t=round(-6,6,flip)
 assert.deepEqual(t.choose(+flip),[-6,0])
 assert.deepEqual(t.choose(2),[-3,3])
}
