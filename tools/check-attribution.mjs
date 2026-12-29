import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';

const script=readFileSync('wedding-analytics.js','utf8');
const vendor=process.argv[2] ? readFileSync(process.argv[2],'utf8') : '';
if(process.argv[2]) assert.equal(createHash('sha256').update(vendor).digest('hex'),
  '792b7abd26c1fb6ae62906833e09a301251e2641816e69e4f95aba518f3fe3f0');
const home='https://www.chenshunweng.com/wedding-3d-print/';
const guides=['stl-drucken-berlin-wedding.html','kunststoff-ersatzteil-nach-foto-berlin-wedding.html'];
for(const file of ['index.html',...guides]){
  const html=readFileSync(file,'utf8');
  assert.equal(html.match(/src="\/wedding-3d-print\/wedding-analytics\.js/g)?.length,1);
  assert(!html.includes('src="/analytics.js'));
}
function storage(){
  const m=new Map();
  return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};
}
const sessionStorage=storage(), localStorage=storage();
sessionStorage.setItem('cw-utm-source','facebook');
let visits=0;
function visit(page,referrer,expected,privacy={}){
  visits++;
  const location=new URL(page,home);
  location.searchParams.set('probe','PRIVATE');
  const hits=[];
  let sc,load;
  const document={title:'Test',referrer,body:{},head:{appendChild:s=>sc=s},
    querySelector:selector=>selector==='script[data-goatcounter]'?sc:null,createElement:()=>({dataset:{},setAttribute(k,v){this.dataset.goatcounter=v},
      addEventListener(k,f){load=f}})};
  const ctx=vm.createContext({URL,URLSearchParams,sessionStorage,localStorage,location,document,
    history:{replaceState(a,b,url){location.href=new URL(url,location).href}},screen:{width:900},
    navigator:{...privacy,sendBeacon(url){hits.push(url);return true}}});
  ctx.window=ctx.parent=ctx;
  vm.runInContext(script,ctx);
  if(expected===null){assert(!sc && !ctx.weddingAnalytics);return location.href}
  assert.equal(sc.referrerPolicy,'no-referrer');
  ctx.weddingAnalytics.track('3d-send-click');
  if(vendor){
    vm.runInContext(vendor,ctx);
    // Inspect the unwrapped vendor implementation before our load handler runs.
    assert.equal(ctx.goatcounter.get_data({referrer:''}).r,'');
    assert.equal(ctx.goatcounter.get_data({referrer:null}).r,referrer);
  }
  else Object.assign(ctx.goatcounter,{
    get_data:v=>({p:v.path,r:v.referrer||document.referrer,q:location.search}),
    count(v){hits.push('https://example.invalid/?'+new URLSearchParams(this.get_data(v)))}
  });
  load();
  assert.equal(ctx.goatcounter.get_data({referrer:'PRIVATE'}).r,expected);
  ctx.weddingAnalytics.track('PRIVATE');
  ctx.weddingAnalytics.track('3d-inquiry-sent');
  localStorage.setItem('cw-analytics-optout','1');
  ctx.weddingAnalytics.track('3d-send-click');
  localStorage.removeItem('cw-analytics-optout');
  assert.deepEqual(hits.map(url=>{
    assert(!url.includes('PRIVATE'));
    const params=new URL(url).searchParams;
    assert.equal(params.get('q')||'','');
    assert.equal(params.get('r')||'',expected);
    return params.get('p');
  }),[location.pathname,'3d-send-click','3d-inquiry-sent']);
  assert.equal(sessionStorage.getItem('cw-utm-source'),'facebook');
  return location.href;
}
for(const guide of guides){
  const from=visit(guide,'https://www.google.de/search?q=PRIVATE','Google');
  assert(visit('?lang=de#estimator',from,'Google').endsWith('?lang=de&probe=PRIVATE#estimator'));
}
const tagged=visit(guides[0]+'?utm_source=Kleinanzeigen','https://bing.com/','Kleinanzeigen');
visit('',tagged,'Kleinanzeigen');
visit('','https://www.bing.com/PRIVATE','Bing');
visit('','https://www.chenshunweng.com/PRIVATE','');
visit('?utm_source=constructor','https://www.google.de.invalid/PRIVATE','');
visit('?utm_source=photo','','Photography portfolio');
visit('','','');
visit('',home+'?PRIVATE','');
for(const [host,label] of [
  ['www.kleinanzeigen.de','Kleinanzeigen'],['l.instagram.com','Instagram'],
  ['m.facebook.com','Facebook'],['nebenan.de','nebenan.de'],
  ['www.linkedin.com','LinkedIn'],['old.reddit.com','Reddit']
]){
  const from=visit(guides[0],'https://'+host+'/PRIVATE?q=PRIVATE',label);
  visit('',from,label);
  visit(guides[1],home.slice(0,-1),label);
}
const slashless=visit(home.slice(0,-1),'https://www.kleinanzeigen.de/PRIVATE','Kleinanzeigen');
visit(guides[0],slashless,'Kleinanzeigen');
visit('',home.slice(0,-1)+'-other','');
visit('?utm_source=google','','Google');
for(const [url,origin] of [
  ['https://PRIVATE:PRIVATE@News.Example.org:443/PRIVATE?q=PRIVATE#PRIVATE','https://news.example.org'],
  ['http://example.org:8080/PRIVATE','http://example.org:8080'],
  ['https://instagram.com.example.org/PRIVATE','https://instagram.com.example.org'],
  ['https://notfacebook.com/PRIVATE','https://notfacebook.com']
]){
  const from=visit(guides[1],url,origin);
  assert.equal(sessionStorage.getItem('cw-wedding-source'),null);
  visit('',from,'');
}
for(const host of ['localhost','dev.localhost','printer','printer.local','vpn.internal','nas.home.arpa',
  '10.0.0.1','172.16.0.1','192.168.1.1','169.254.1.1','127.1','[::1]','[fd00::1]']){
  visit('','http://'+host+'/PRIVATE','');
}
for(const url of ['file:///PRIVATE','data:text/plain,PRIVATE','broken','ftp://example.org/PRIVATE'])visit('',url,'');
for(const privacy of [{doNotTrack:'1'},{globalPrivacyControl:true},{webdriver:true}])visit('?utm_source=google','',null,privacy);
for(const key of ['gc-opt-out','cw-analytics-optout','sparkueche-analytics-optout','gc-optout']){
  localStorage.setItem(key,'1');
  visit('','',null);
  visit('?selftest=0','',null);
  visit(guides[0]+'?selftest=1','',null);
  visit('?selftest=0','',null);
  assert.equal(localStorage.getItem(key),'1');
  localStorage.removeItem(key);
  visit('?utm_source=selftest','',null);
  localStorage.setItem(key,'1');
  visit('?selftest=0','',null);
  assert.equal(localStorage.getItem(key),'1');
  localStorage.removeItem(key);
}
localStorage.setItem('skipgc','t');
visit('','',null);
localStorage.removeItem('skipgc');
for(const test of ['selftest=1','utm_source=selftest']){
  assert(visit(guides[1]+'?lang=de&'+test+'#x','',null).endsWith('?lang=de&probe=PRIVATE#x'));
  visit('',home,null);
  visit('?selftest=0','','');
}
console.log(visits,'次模拟访问通过',vendor?'官方脚本':'模拟未来回填行为');
