// Run node _lab/studios/render.mjs from the repository. No build step on Pages.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
const root = fileURLToPath(new URL('../../', import.meta.url));
const networks = JSON.parse(readFileSync(new URL('networks.json', import.meta.url),'utf8'));
const esc = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const plural = (n, variants) => variants[new Intl.PluralRules('ru').select(n)] || variants.many;
const noun = n => plural(n, {one:'студия',few:'студии',many:'студий'});
const total = networks.reduce((sum,n) => sum+n.studios.length,0);
const names = networks.flatMap(n=>n.studios.map(s=>n.id+'/'+s));
if(!total || new Set(names).size!==total || new Set(networks.map(n=>n.id)).size!==networks.length) throw Error('Проверьте повторы и список студий');
for (const n of networks) {
  if (!n.studios.length || !/^[a-z0-9-]+$/.test(n.id) || !/^#[a-f0-9]{6}$/i.test(n.accent)) throw Error('Некорректная запись сети');
  if (n.training && !n.studios.includes(n.training.branch)) throw Error('Уточните филиал для обучения');
  for(const photo of [n.logo,n.training?.team,n.training?.workshop,n.training?.video].filter(Boolean)){
    if(!/^[a-z0-9._/-]+$/i.test(photo) || photo.includes('..'))throw Error(photo);
    readFileSync(resolve(root,'_assets/img',photo));
  }
}
function feature(n,prefix,compact) {
  const logo = prefix+'_assets/img/', t=n.training, count=n.studios.length;
  const brand = esc(n.name);
  return `<article class="ac-network${compact?' ac-network-short':''}" style="--partner-color:${n.accent}" aria-label="${brand}" id="network-${n.id}">
    <div class="ac-overview">
      <div class="ac-brands">
        <img class="ac-emblem" src="${logo}logo-ac-light@3x.png" width="100" height="48" alt="Атлетикс Корп">
        <span aria-hidden="true">×</span>
        <div class="ac-partner"><img src="${logo}${n.logo}" alt="${brand}"></div>
      </div>
      <div class="ac-tally"><b>${count}</b><span>${noun(count)} ${brand}<br>${plural(count,{one:'подключена',few:'подключены',many:'подключены'})} к приложению</span></div>
      <ul class="ac-locations" aria-label="Подключённые студии ${brand}">
        ${n.studios.map(s=>'<li>'+esc(s)+'</li>').join('\n        ')}
      </ul>
    </div>
    ${compact ? `<a class="ac-network-link" href="${prefix}biznes/#${networks.length===1?'case':'network-'+n.id}">Смотреть кейс <span aria-hidden="true">↗</span></a>` : t ? `<div class="ac-field">
      <img class="ac-team" src="${logo}${t.team}" alt="Команда ${brand} после практического обучения" width="1440" height="810">
      <div class="ac-reportage">
        <img src="${logo}${t.workshop}" width="718" height="614" alt="Разбор снимков на стене студии и сертификат участника">
        <div>
          <h3>Обучение тренеров</h3>
          <p>${brand} · ${esc(t.branch)}</p>
          <a class="ac-watch" href="${logo}${t.video}" data-case-watch data-branch="${esc(t.branch)}" data-network="${brand}"><i aria-hidden="true"></i>Смотреть · ${Number(t.seconds)} сек.</a>
        </div>
      </div>
    </div>` : '<a class="ac-network-link" href="#screens">Посмотреть приложение ↓</a>'}
  </article>`;
}
const elements = {
  caseLink:()=>networks.length===1?'Смотреть кейс '+esc(networks[0].name)+' · '+total+' '+noun(total):'Смотреть кейсы · '+total+' '+noun(total),
  count:()=> 'Приложение в '+total+' '+plural(total,{one:'студии',few:'студиях',many:'студиях'})+(networks.length===1?' '+esc(networks[0].name):''),
  brief:()=>networks.map(n=>esc(n.name)+' · '+n.studios.length+' '+noun(n.studios.length)).join(' / '),
  note:()=>networks.map(n=>esc(n.name)+': '+n.studios.map(esc).join(', ')+'.').join(' '),
  full:p=>networks.map(n=>feature(n,p,false)).join('\n'),
  compact:p=>networks.map(n=>feature(n,p,true)).join('\n')
};
for(const file of ['index.html','partneram/index.html','biznes/index.html','kompaniya/index.html','produkty/index.html']){
  const path = resolve(root,file), prefix = file==='index.html'?'':'../';
  const content = readFileSync(path,'utf8');
  if(!content.includes('<!--network:'))throw Error('Missing component: '+file);
  const updated=content.replace(/<!--network:(\w+)-->[\s\S]*?<!--\/network-->/g,(_,key)=>
    '<!--network:'+key+'-->'+elements[key](prefix)+'<!--/network-->');
  if(content!==updated)writeFileSync(path,updated);
}
