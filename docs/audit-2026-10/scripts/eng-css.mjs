import { readFileSync } from 'node:fs';
const order = ['tokens','base','layout','components','pages','pages-services','pages-org','v3','blueprint','v4-offer','v4-services','v4-org','v4-proof','v4-platform','v4-viewport','v4-type'];
const sel = new Map(); let tot=0;
for (const f of order) {
  const s = readFileSync(`src/assets/css/${f}.css`,'utf8'); const nc = s.replace(/\/\*[\s\S]*?\*\//g,'');
  const rules=[...nc.matchAll(/([^{}@]+)\{[^{}]*\}/g)].map(m=>m[1].trim()).filter(x=>!/^(from|to|\d+%)/.test(x));
  for (const r of rules) for (const one of r.split(',').map(x=>x.trim().replace(/\s+/g,' '))) { if(!sel.has(one)) sel.set(one,new Set()); sel.get(one).add(f); }
  tot+=s.length;
  console.log(f.padEnd(16), String(s.length).padStart(7),'B', String(rules.length).padStart(4),'rules', String((nc.match(/!important/g)||[]).length).padStart(3),'!imp', String((nc.match(/@media/g)||[]).length).padStart(3),'@media', 'lines', s.split('\n').length, 'maxLine', Math.max(...s.split('\n').map(l=>l.length)), 'comment%', Math.round(100*(s.length-nc.length)/s.length));
}
const multi=[...sel].filter(([,v])=>v.size>1);
console.log('total bytes',tot,'distinct selectors',sel.size,'selectors defined in >1 file',multi.length);
const late = multi.filter(([,v])=>[...v].some(x=>x.startsWith('v3')||x.startsWith('v4')||x==='blueprint')).length;
console.log('of which overridden by v3/v4/blueprint layers', late);
console.log(multi.sort((a,b)=>b[1].size-a[1].size).slice(0,12).map(([k,v])=>k+' -> '+[...v].join('|')).join('\n'));
