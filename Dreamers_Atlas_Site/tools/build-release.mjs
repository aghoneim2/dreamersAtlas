/**
 * Prepare a static, password-unlockable GitHub Pages release in docs/.
 * No npm install, API, backend, or external service is needed to build or view it.
 * Requires Node.js 18+ available locally. Only docs/ should be published.
 */
import {readFileSync, writeFileSync, mkdirSync, rmSync, cpSync} from 'node:fs';
import {resolve, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomBytes, pbkdf2Sync, createCipheriv} from 'node:crypto';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const passphrase=process.env.ATLAS_PASSPHRASE || '';
if(passphrase.length<12){
  console.error('Set ATLAS_PASSPHRASE to a unique, strong passphrase of at least 12 characters.');
  console.error('Example (bash/zsh): read -s ATLAS_PASSPHRASE; export ATLAS_PASSPHRASE; node tools/build-release.mjs');
  process.exit(1);
}
const manuscript=readFileSync(resolve(root,'content/story.json'));
const salt=randomBytes(16),nonce=randomBytes(12),iterations=380000;
const key=pbkdf2Sync(passphrase,salt,iterations,32,'sha256');
const cipher=createCipheriv('aes-256-gcm',key,nonce);
const encrypted=Buffer.concat([cipher.update(manuscript),cipher.final(),cipher.getAuthTag()]);
const payload={version:1,kdf:'PBKDF2-SHA256',iterations,cipher:'AES-256-GCM',salt:salt.toString('base64'),nonce:nonce.toString('base64'),data:encrypted.toString('base64')};
const out=resolve(root,'docs');
rmSync(out,{recursive:true,force:true});
mkdirSync(resolve(out,'content'),{recursive:true});
for(const part of ['index.html','css','js','assets'])cpSync(resolve(root,part),resolve(out,part),{recursive:true});
writeFileSync(resolve(out,'site-config.json'),JSON.stringify({mode:'locked'})+'\n');
writeFileSync(resolve(out,'content/story.encrypted.json'),JSON.stringify(payload)+'\n');
writeFileSync(resolve(out,'.nojekyll'),'');
console.log('Created docs/ with encrypted chapter text.');
console.log('Upload ONLY THE CONTENTS OF docs/ to a separate publish-only GitHub repository.');
console.log('Keep the passphrase separate from your repository. Do not upload content/story.json to docs/.');
