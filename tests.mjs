import assert from 'node:assert/strict'
import {round} from './model.mjs'
for(const flip of [true,false]){
 const t=round(-6,6,flip)
 assert.deepEqual(t.choose(+flip),[-6,0])
 assert.deepEqual(t.choose(2),[-3,3])
}
import {rank,target} from './model.mjs'
import {readFileSync} from 'node:fs'
const data=JSON.parse(readFileSync('data/iems.json'))
assert.equal(data.length,16)
const ref=target(data,0,[])
assert.equal(rank(data,ref,[],0)[0].error,0)
assert.equal(rank(data,ref,[],25)[0].item.name,'Moondrop Chu')
assert.equal(rank([{db:ref,shellMm:[18,20]}],ref,[[16,22]],0)[0].gap,-2)
