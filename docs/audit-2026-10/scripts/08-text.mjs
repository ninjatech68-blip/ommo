import fs from 'node:fs';
const f=process.argv[2];let h=fs.readFileSync(f,'utf8');
h=h.replace(/<script[\s\S]*?<\/script>/g,'').replace(/<style[\s\S]*?<\/style>/g,'');
const title=(h.match(/<title>(.*?)<\/title>/)||[])[1];const desc=(h.match(/name="description" content="([^"]*)"/)||[])[1];
const main=(h.match(/<main[\s\S]*<\/main>/)||[h])[0];
const t=main.replace(/<(h[1-3])[^>]*>/g,'\n## ').replace(/<(p|li|div|section|br|a)[^>]*>/g,'\n').replace(/<[^>]+>/g,' ').replace(/&amp;/g,'&').replace(/&#39;|&rsquo;/g,"'").replace(/&nbsp;/g,' ').replace(/[ \t]+/g,' ').replace(/\n\s*\n+/g,'\n');
console.log('TITLE:',title,'\nDESC:',desc,'\n',t.slice(0,+process.argv[3]||6000));
