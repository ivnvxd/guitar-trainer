const assert=require('node:assert/strict'),fs=require('fs');
for(const f of ['js/core.js','js/app.js','css/app.css','js/pages.js','js/library.js','index.html'])assert.doesNotMatch(fs.readFileSync(f,'utf8'),/lab-return|labSource|Back to Lab|from=lab|from=preview|lab\.ivnv\.io/i,f);
console.log('No Lab controls or launch tracking');
