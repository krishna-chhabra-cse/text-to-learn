import test from 'node:test'
import assert from 'node:assert/strict'
import {pagesFromPdf,evidence,summary} from './materials.mjs'
test('Citations come from source text, not invented page numbers',()=>{
 const pages=[{page:2,text:'The lake fills in June.'}]
 assert.deepEqual(evidence(pages,['The lake fills in June.','Fictional reference']),[{page:2,quote:'The lake fills in June.'}])
 assert.deepEqual(summary({topic:'Lake',sourcePages:pages}),{topic:'Lake'})
})
test('Reject invalid uploads before generation',async()=>{
 await assert.rejects(pagesFromPdf('abc'),/valid PDF/)
 await assert.rejects(pagesFromPdf('a'.repeat(2800001)),/2 MB/)
})
