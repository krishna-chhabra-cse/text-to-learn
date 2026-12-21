import {copyFileSync,readFileSync} from 'node:fs'
const file='client/dist/index.html'
if(!readFileSync(file,'utf8').includes('Teach it back'))throw Error('Incomplete frontend bundle')
copyFileSync(file,'index.html')
