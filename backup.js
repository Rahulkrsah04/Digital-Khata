'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {DatabaseSync,backup}=require('node:sqlite');
process.umask(0o077);
const source=path.join(process.env.DATA_DIR||path.join(__dirname,'data'),'khata.sqlite');
const target=process.argv[2]&&path.resolve(process.argv[2]);
(async()=>{
 if(!target||target===path.resolve(source)||fs.existsSync(target))throw Error('Usage: node backup.js <new-backup-file>. Target must not exist.');
 if(!fs.existsSync(source))throw Error('No database found.');
 const db=new DatabaseSync(source,{readOnly:true});
 try{await backup(db,target);fs.chmodSync(target,0o600);console.log('Private backup created: '+target);}
 finally{db.close();}
})().catch(e=>{console.error(e.message);process.exitCode=1;});
