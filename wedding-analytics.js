/* Privacy-conscious analytics (GoatCounter, same counter as the other sites).
   No cookies, no personal data, no query strings; respects Do-Not-Track / Global Privacy Control. */
(function(){
  var optKeys=['gc-opt-out','cw-analytics-optout','sparkueche-analytics-optout','gc-optout'];
  // Self-test opt-out: ?selftest=1 or utm_source=selftest marks this browser
  // (all legacy keys, shared same-origin across the three sites) and the
  // current visit is not counted either. ?selftest=0 clears the mark.
  try{
    var q=new URLSearchParams(location.search);
    var marking=q.get("selftest")==="1"||(q.get("utm_source")||"").toLowerCase()==="selftest";
    var clearing=q.get("selftest")==="0";
    if(marking)optKeys.forEach(function(k){localStorage.setItem(k,"1")});
    else if(clearing)optKeys.forEach(function(k){localStorage.removeItem(k)});
    if(marking||clearing){
      q.delete("selftest");
      if((q.get("utm_source")||"").toLowerCase()==="selftest")q.delete("utm_source");
      var rest=q.toString();
      history.replaceState(null,"",location.pathname+(rest?"?"+rest:"")+location.hash);
    }
  }catch(e){}
  const sourceKey3D="cw-wedding-source";
  function disabled(){
    if(marking||navigator.webdriver===true||/HeadlessChrome|Playwright|Puppeteer/i.test(navigator.userAgent||""))return true;
    if(navigator.doNotTrack==="1"||window.doNotTrack==="1"||navigator.globalPrivacyControl)return true;
    try{
      return optKeys.some(k=>localStorage.getItem(k)==="1") ||
        (localStorage.getItem("skipgc")==="t" && location.hash!=="#toggle-goatcounter");
    }catch(e){return true}
  }
  if(["www.chenshunweng.com","chenshunweng.com"].indexOf(location.hostname)<0)return;
  if(disabled()){
    try{sessionStorage.removeItem(sourceKey3D)}catch(e){}
    return;
  }
  const allowed3DSources={photo:"Photography portfolio",nebenan:"nebenan.de",qr:"Wedding flyer QR",kleinanzeigen:"Kleinanzeigen",google:"Google",bing:"Bing",instagram:"Instagram",facebook:"Facebook",linkedin:"LinkedIn",reddit:"Reddit"};
  const base="/wedding-3d-print/";
  const pages=new Set([base.slice(0,-1),base,base+"index.html",base+"stl-drucken-berlin-wedding.html",base+"kunststoff-ersatzteil-nach-foto-berlin-wedding.html"]);
  const channels=new Map([
    ["google.com","google"],["google.de","google"],["bing.com","bing"],
    ["kleinanzeigen.de","kleinanzeigen"],["nebenan.de","nebenan"],
    ["instagram.com","instagram"],["facebook.com","facebook"],
    ["linkedin.com","linkedin"],["reddit.com","reddit"]
  ]);
  // Reject IP literals, single-label hosts and local/reserved suffixes without DNS lookups.
  function externalHost(url){
    if(!["https:","http:"].includes(url.protocol))return "";
    const host=url.hostname.replace(/\.$/,"");
    if(!/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/.test(host))return "";
    if(/\.(localhost|local|internal|intranet|lan|home|corp|private|localdomain|arpa|onion|invalid|test|example)$/.test(host))return "";
    return host;
  }
  let externalOrigin="";
  // Only continue a visit from a known 3D page. Never import portfolio storage.
  let source=new URLSearchParams(location.search).get("utm_source")?.toLowerCase();
  if(!Object.hasOwn(allowed3DSources,source)){
    source="";
    try{
      const previous=new URL(document.referrer);
      if(previous.origin===location.origin && pages.has(previous.pathname)){
        source=sessionStorage.getItem(sourceKey3D);
      }else if(previous.origin!==location.origin){
        const host=externalHost(previous);
        if(host){
          source=channels.get(host.split(".").slice(-2).join("."));
          if(!source)externalOrigin=previous.origin;
        }
      }
    }catch(e){}
  }
  const known=Object.hasOwn(allowed3DSources,source);
  const referrer=known?allowed3DSources[source]:externalOrigin;
  try{
    if(known)sessionStorage.setItem(sourceKey3D,source);
    else sessionStorage.removeItem(sourceKey3D);
  }catch(e){}
  window.goatcounter={no_onload:true,no_events:true,path:function(){return location.pathname},referrer};
  // Keep early conversion events in this page only while the optional script loads.
  // Never send form values; only fixed events and the already-sanitized source.
  const allowedEvents=new Set(["3d-first-part-offer-click","3d_no_file_entry","3d-preview-ok","3d-preview-fail","3d-file-selected","3d-send-click","3d-inquiry-invalid","3d-upload-fail","3d-inquiry-sent"]);
  const queue=[];let ready=false;
  function count(data){try{if(!disabled())window.goatcounter.count(data)}catch(e){}}
  window.weddingAnalytics={track(name){
    if(!allowedEvents.has(name))return;
    const event={path:name,title:name==="3d-inquiry-sent"?"3D inquiry sent":name,event:true,referrer};
    if(ready)count(event);
    else {if(queue.length>=40)queue.shift();queue.push(event)}
  }};
  var sc=document.createElement("script");sc.async=true;sc.src="https://gc.zgo.at/count.js";sc.referrerPolicy="no-referrer";
  sc.setAttribute("data-goatcounter","https://chenshunweng.goatcounter.com/count");
  sc.addEventListener("load",function(){
    const counter=window.goatcounter;
    // The current public count.js also serializes location.search as "q".
    // Current is_empty accepts "" as a supplied value. Pin r defensively
    // to the sanitized value even if a future version changes that rule.
    if(typeof counter?.count!=="function"||typeof counter.get_data!=="function"){queue.length=0;return}
    const getData=counter.get_data;
    counter.get_data=function(vars){const data=getData.call(this,vars);return {...data,q:"",r:referrer}};
    ready=true;count({path:location.pathname,title:document.title,referrer});queue.splice(0).forEach(count)
  });
  document.head.appendChild(sc);
})();
