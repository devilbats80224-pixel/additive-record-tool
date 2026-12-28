const assert=require('node:assert/strict'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process'),path=require('node:path');
const ref='fcd48a3b330d072ff49c57b31ce1a26c426bfa31';
const historical=execFileSync('git',['show',ref+':index.html'],{cwd:path.join(__dirname,'..'),maxBuffer:5000000});
assert.equal(crypto.createHash('sha1').update('blob '+historical.length+'\0').update(historical).digest('hex'),'2cf54f0c25cf4113b32c9df4cc5b1b93c7df9727');
module.exports=historical.toString('utf8');
