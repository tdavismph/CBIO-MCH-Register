/* ---------- census locations, census map, Neighbor Groups and Care Group areas: this app's screens ----------
   A Neighbor Group is the set of neighbouring households that one Care Group Volunteer visits (10 households with a pregnant woman
   or a child under 24 months, her own included). A Care Group area is the set of Neighbor Groups served by one CHW (12 groups).
   Both numbers are settings. The plan (groups, outlines, areas, volunteers, log) is kept with the programme's settings (S.cfg.plan),
   so every tablet receives it at its next sync. A proposal that is not yet fixed stays on the Administrator's tablet. */
const MAPDEF={name:"Bogusero Ward, Kisii County",bbox:[-0.611,34.705,-0.587,34.753]};
const MAPUI={F:null,mode:null,note:null};
const CZ={good:15,poor:50};   // location accuracy in metres: good, and the limit beyond which it is poor
const CZCB={cb:"Nobody home",kids:"Only children home",busy:"Adult cannot talk now",ill:"Adult too ill or unable to answer",lang:"No shared language"};
const CZOUT=[["home","An adult is home and can talk"],["busy","An adult is home but cannot talk now"],["ill","The only adult home is too ill, or unable to answer"],["lang","We have no language in common"],["kids","Only children are home"],["cb","Nobody home"],["ref","They refuse"],["vac","Vacant, or not a home"]];
const CST={done:["Completed","good"],cb:["To call back","warn"],ref:["Refused",""],vac:["Vacant, or not a home",""]};
const NGSIZE=()=>+(S.cfg&&S.cfg.ngSize)||10,CGSIZE=()=>+(S.cfg&&S.cfg.cgSize)||12;
const meW=()=>by("staff",S.sess.id)||(S.auth&&S.auth.worker&&S.auth.worker.id===S.sess.id?S.auth.worker:null)||{name:S.sess.role==="admin"?"Administrator":"",role:S.sess.role};
function gRender(){const y=window.scrollY;render();window.scrollTo(0,y);}
let ELG=null;   // households with a pregnant woman or a child under 24 months; rebuilt after any change
function eligSet(){if(ELG)return ELG;ELG=new Set();for(const w of S.w)if(w.preg&&active(w))ELG.add(w.hhId);for(const c of S.c)if(active(c)&&ageD(c)<730)ELG.add(c.hhId);return ELG;}
const hhElig=h=>eligSet().has(h.id);
const n35=h=>hhElig(h)?1:0;   // the weight a household carries when the groups are balanced (the name is kept from the CMD Register)
const exDemo=h=>!live()&&(by("staff",h.chvId)||{}).role==="enum";   // the example's demonstration census households stay out of the groups
/* after a household changes volunteer, its records are sent again so that the server files them under the new one */
function reown(hids){if(!hids.length)return;const H=new Set(hids),now=Date.now(),ps=new Set();
  for(const ty of ["hh","w","c","v","r","cen"])for(const r of S[ty]){const hid=ty==="hh"?r.id:r.hhId;if(H.has(hid)){r.u=now;r.dirty=!r.ex&&!r.demo;if(ty==="w"||ty==="c")ps.add(r.id);}}
  for(const r of S.d)if(ps.has(r.subj)){r.u=now;r.dirty=!r.ex&&!r.demo;}
  save();syncSoon();}
async function planSave(){PLAN.v=Date.now();PLAN.local=false;S.cfg.plan=planBody();if(typeof curProg==="function"&&curProg())curProg().cfg=S.cfg;save();
  if(live()&&S.sess.role==="admin"){try{const r=await rpc("cbio_settings_set",{p_token:S.auth.token,p_body:S.cfg});if(!r||!r.ok)throw {code:"server"};S.planUnsent=false;}
    catch(e){S.planUnsent=true;MAPUI.note=["The groups are saved on this tablet but have not reached the server. Connect to the internet and press Sync now.","bad"];}save();}
  syncSoon();}
/* take the plan from the settings, unless a proposal is being worked on here */
function planLoad(){ELG=null;if(PLAN.local)return;const b=S.cfg&&S.cfg.plan;if(!b||!b.g){if(PLAN.v||PLAN.g.length)planReset();return;}if(b.v!==PLAN.v)planApply(b);}
/* a tablet lets go of households that the Administrator has given to someone outside its scope */
function planTidy(){const s=S.sess;if(!live()||!["chv","chw","enum"].includes(s.role))return;const mine=new Set(s.role==="chw"?S.staff.filter(x=>x.chwId===s.id).map(x=>x.id).concat(s.id):[s.id]);
  const gone=new Set(S.hh.filter(h=>!mine.has(h.chvId)&&!h.dirty).map(h=>h.id));if(!gone.size)return;const ps=new Set(S.w.concat(S.c).filter(p=>gone.has(p.hhId)).map(p=>p.id));
  for(const ty of ["hh","w","c","v","r","cen","d"]){const keepIt=r=>r.dirty||!(ty==="hh"?gone.has(r.id):ty==="d"?ps.has(r.subj):gone.has(r.hhId));S[ty]=S[ty].filter(keepIt);}VIX=null;ELG=null;save();}

/* ---------- location at the census ---------- */
function gpsHtml(o){const g=o.gps;let h="";
  if(o.gpsBusy)h+='<p><span class="chip info">Finding the location… keep the tablet still, under open sky</span></p>';
  else if(g)h+='<p><span class="chip '+(g.acc<=CZ.good?"good":g.acc<=CZ.poor?"warn":"bad")+'">Location saved, accurate to about '+Math.round(g.acc)+" m</span></p>"+
    (g.acc>CZ.good?'<p class="small">'+(g.acc>CZ.poor?"<b>This is a poor fix.</b> ":"")+"For a better fix, step outside, away from walls and roofs, hold the tablet flat and still, and tap Try again. If it does not improve after two tries, carry on and describe the place well below.</p>":"");
  else if(o.gpsMsg)h+='<div class="note warn">'+esc(o.gpsMsg)+"</div>";
  return h+'<div class="row"><button class="'+(g?"":"pri")+'" data-act="czgps">'+(g?"Try again":"Record the location of this house")+"</button></div>";}
function czLocate(o){const again=()=>{if(UI.f===o){if(typeof stash==="function")stash();gRender();}};
  if(!navigator.geolocation){o.gpsMsg="This tablet cannot give a location. Describe the place well below.";return again();}
  o.gpsBusy=true;o.gpsMsg="";again();
  navigator.geolocation.getCurrentPosition(p=>{o.gpsBusy=false;const g={lat:+p.coords.latitude.toFixed(6),lon:+p.coords.longitude.toFixed(6),acc:Math.round(p.coords.accuracy),t:Date.now()};if(!o.gps||g.acc<=o.gps.acc)o.gps=g;again();},
    e=>{o.gpsBusy=false;o.gpsMsg=e.code===1?"Location is switched off for this app. Ask the supervisor to allow it. For now, describe the place well below.":"No location found. Step outside, away from walls and roofs, and try again. If it still fails, describe the place well below.";again();},
    {enableHighAccuracy:true,timeout:30000,maximumAge:0});}
/* the first card of the census form: where the house is and, for an Enumerator, what was found at the door */
function czTop(F){const en=S.sess.role==="enum",K=F.keep||{},a=F.a,out=a.out===undefined?null:CZOUT[a.out][0];
  let h='<div class="card"><h2>'+(en?"1. ":"")+'Where the house is</h2><div class="do">Stand at the door of the house, outside if you can, and record the location. Then describe the place so that another worker could find it.</div>'+gpsHtml(F)+
    '<div class="q'+(F.tried&&!F.gps&&!(K.f_lm||"").trim()?" miss":"")+'"><label class="t" for="f_lm">How to find this house</label><input id="f_lm" value="'+esc(K.f_lm??(F.lm||""))+'" placeholder="For example: blue gate behind the church, second door on the left"></div></div>';
  if(!en)return h;
  h+='<div class="card"><h2>2. At the door</h2><div class="q'+(F.tried&&out===null?" miss":"")+'"><label class="t">What did you find?</label><div class="seg">'+CZOUT.map((o,i)=>'<button data-ans="out" data-v="'+i+'" class="'+(a.out===i?"on":"")+'">'+esc(o[1])+"</button>").join("")+'</div><p class="small muted">An adult is a person aged 18 or older who lives here. A visitor cannot answer for the household.</p></div>'+
    (out&&CZCB[out]?fld("f_cbtime",out==="cb"?"Best time to come back, if a neighbour knows":"Best time to come back","text",K.f_cbtime??(F.cbTime||"")):"")+(out==="lang"?fld("f_lang","Which language does the household speak?","text",K.f_lang||""):"");
  if(out==="home")h+='<div class="say">Good day. We are working with a community health project. We are visiting every house in this area to list the pregnant women and the children under two years old, so that a health volunteer can visit them. It is free, and it takes about 15 minutes. What you tell us is kept private, and you may say no to any part. May we go ahead?</div>'+
    '<div class="q'+(F.tried&&a.agree===undefined?" miss":"")+'"><label class="t">Does the household agree?</label><div class="seg"><button data-ans="agree" data-v="1" class="'+(a.agree===1?"on":"")+'">They agree</button><button data-ans="agree" data-v="0" class="'+(a.agree===0?"on":"")+'">They do not agree</button></div></div>';
  return h+"</div>";}
/* whether the rest of the census form (household, women and children, births and deaths) is shown */
const czFull=F=>S.sess.role!=="enum"||(F.a.out!==undefined&&CZOUT[F.a.out][0]==="home"&&F.a.agree===1);
/* where a new household belongs once the Neighbor Groups are fixed */
function czTarget(gps,cgvId){const s=S.sess;if(s.role==="enum"||!ngOn())return {chv:cgvId};const g=gps?ngAtLL(gps.lat,gps.lon):null,own=PLAN.g.find(x=>x.ln===cgvId),by0={by:s.id,d:TODAY};
  if(!gps)return {chv:cgvId,ng:own?own.id:null,pend:s.role==="chv"?by0:null};
  if(!g||!g.ln)return {chv:cgvId,pend:Object.assign(by0,{adm:true,ng:g?g.id:null})};
  if(s.role==="chv")return g.ln===s.id?{chv:s.id,ng:g.id,pend:by0}:{chv:s.id,pend:Object.assign(by0,{adm:true,ng:g.id})};
  return g.ca===s.id?{chv:g.ln,ng:g.id}:{chv:cgvId,pend:Object.assign(by0,{adm:true,ng:g.id})};}
/* an Enumerator's pages */
const czMine=()=>S.hh.filter(h=>h.chvId===S.sess.id&&h.cen);
function czRow(h,btn){const c=h.cen;return '<div class="card"><div class="row"><div class="grow"><b>'+esc(h.head)+'</b><div class="small muted">'+c.d+(c.lm?" · "+esc(c.lm):"")+(c.cbTime?" · Best time: "+esc(c.cbTime):"")+(c.lang?" · Language: "+esc(c.lang):"")+(c.gps?"":" · no location")+'</div></div><span class="chip '+CST[c.st][1]+'">'+CST[c.st][0]+(c.st==="cb"&&c.why?": "+CZCB[c.why]:"")+"</span>"+(btn||"")+"</div></div>";}
function vCzHome(){const hs=czMine(),n=st=>hs.filter(h=>h.cen.st===st).length,td=hs.filter(h=>h.cen.d===TODAY);
  return "<h1>Census</h1>"+(MAPUI.note?'<div class="note '+(MAPUI.note[1]||"")+'">'+esc(MAPUI.note[0])+"</div>":"")+'<div class="card"><div class="do">Visit every house in your block, one after another. At each door, tap the button and follow the steps. Record a house even when nobody is home, when the family refuses, or when nobody lives there.</div><div class="row"><button class="pri" style="min-height:64px;font-size:20px" data-act="cznew">Start a new household</button></div></div>'+
    '<div class="grid">'+[["Completed",n("done")],["To call back",n("cb")],["Refused",n("ref")],["Vacant, or not a home",n("vac")]].map(x=>'<div class="card"><h3>'+x[0]+'</h3><div class="big">'+x[1]+"</div></div>").join("")+"</div>"+
    "<h2>Recorded today <span class='muted small'>"+td.length+"</span></h2>"+(td.length?td.slice().reverse().map(h=>czRow(h)).join(""):'<div class="card"><p class="muted">Nothing yet today.</p></div>');}
function vCzBack(){const hs=czMine().filter(h=>h.cen.st==="cb");
  return "<h1>Call-backs</h1><p class='muted'>"+hs.length+" house"+(hs.length===1?"":"s")+" to visit again. Go at the best time shown. After the second visit, save the house whatever you find.</p>"+(hs.length?hs.map(h=>czRow(h,'<button class="pri" data-act="czcb" data-id="'+h.id+'">Go back now</button>')).join(""):'<div class="card"><p class="muted">No call-backs are waiting.</p></div>');}

/* ---------- census map ---------- */
const MCOL={elig:"#2a6fdb",none:"#2e9a5b",vac:"#9aa3a0"};
const mapsUrl=g=>"https://www.google.com/maps/search/?api=1&query="+g.lat+","+g.lon;
const mapWide=r=>["admin","sup","fac"].includes(r);
function mapItems(){const out=[],seen={};
  for(const h of myHH()){const g=h.cen&&h.cen.gps;if(!g||(h.pend&&h.pend.st==="no"))continue;const st=h.cen.st,cls=st==="vac"?"vac":st!=="done"?"open":hhElig(h)?"elig":"none";
    const key=g.lat.toFixed(5)+","+g.lon.toFixed(5),n=seen[key]=(seen[key]||0)+1,a=n>1?(n-2)*2.4:0;
    out.push({id:h.id,lat:g.lat,lon:g.lon,fill:cls==="open"?null:MCOL[cls],cls,dx:n>1?Math.cos(a)*(1+Math.floor((n-2)/6)):0,dy:n>1?Math.sin(a)*(1+Math.floor((n-2)/6)):0});}
  return out;}
function ngOverlay(){const s=S.sess,r=s.role;if(!PLAN.o||!PLAN.g.length||!ngOn())return null;
  if(mapWide(r))return {g:PLAN.g};
  if(r==="chw"){const g=PLAN.g.filter(x=>x.ca===s.id);return g.length?{g,own:false}:null;}
  if(r==="chv"){const g=PLAN.g.filter(x=>x.ln===s.id);return g.length?{g,own:true}:null;}return null;}
function ngLegend(){if(!ngOn()||!mapWide(S.sess.role))return"";const T=ngLnts().filter(t=>PLAN.a[t.id]&&PLAN.g.some(g=>g.ca===t.id));if(!T.length)return '<p class="small muted">The dashed outlines are the Neighbor Groups.</p>';
  return '<div class="row">'+T.map(t=>'<span class="lg"><i style="background:'+NGCOL[PLAN.a[t.id].col%NGCOL.length][0]+'"></i>Care Group '+t.cg+": "+esc(t.name)+"</span>").join("")+'</div><p class="small muted">Each coloured boundary is one Care Group area, served by one CHW. The dashed outlines inside it are its Neighbor Groups; zoom in for their numbers.</p>';}
const mapLegend=()=>{const sq=(c,x)=>'<span class="lg"><i style="background:'+(c||"transparent")+'"></i>'+x+"</span>";return '<div class="row">'+sq(MCOL.elig,"Pregnant woman or child under 24 months")+sq(MCOL.none,"Completed, none at present")+sq(MCOL.vac,"Vacant, or not a home")+sq(null,"Visited, not completed (call back, or refused)")+"</div>";};
function mapNeed(view){if(MAPS.cur)return "";if(MAPS.err)return '<div class="note bad">The map could not be loaded. Connect to the internet once and open this page again.</div>';mapLoad(()=>{if(UI.view===view&&!MAPUI.mode)gRender();});return '<div class="note">Loading the map…</div>';}
function vCMap(){const r=S.sess.role,field=r==="chw"||r==="chv";let o="<h1>"+(field?"Household map":"Census map")+"</h1>";
  if(MAPUI.note){o+='<div class="note '+(MAPUI.note[1]||"")+'">'+esc(MAPUI.note[0])+"</div>";MAPUI.note=null;}
  const need=mapNeed("cmap");if(need)return o+need+(r==="admin"&&MAPS.err?mapAreaCard():"");
  const items=mapItems(),mine=myHH(),noLoc=mine.filter(h=>!(h.cen&&h.cen.gps)).length,M=MAPS.cur,outside=items.filter(i=>i.lat<M.bbox[0]||i.lat>M.bbox[2]||i.lon<M.bbox[1]||i.lon>M.bbox[3]).length;
  o+="<p class='muted'>"+items.length+" household"+(items.length===1?"":"s")+" with a location."+(noLoc?" "+noLoc+" recorded without a location, so not on the map.":"")+(outside?" "+outside+" lie outside the map area and are drawn on a blank background.":"")+" Tap a square to see whose house it is and how to find it.</p>";
  o+=mapBox("cmap")+mapLegend()+ngLegend()+(field&&ngOverlay()?'<p class="small muted">The outline shows '+(r==="chv"?"your Neighbor Group":"the Neighbor Groups in your Care Group area")+".</p>":"")+'<div id="mapinfo"></div>';
  if(r==="admin")o+=mapAreaCard();
  const key=S.sess.id+"|"+r+"|"+(S.pid||""),foc=UI.f&&UI.f.focus;if(MV.cmap&&MV.cmap.key!==key)delete MV.cmap;
  setTimeout(()=>{mapMount("cmap",M,items,mapPick);const st=MV.cmap;if(!st)return;st.key=key;st.ov=ngOverlay();const cv=document.getElementById("cmap");
    const it=foc&&items.find(i=>i.id===foc);if(it){UI.f.focus=null;mapPrep(M);st.cx=(it.lon-M.bbox[1])*1e5*M._kx;st.cy=(it.lat-M.bbox[0])*1e5;st.k=Math.max(st.k,2.2);st.sel=foc;mapPick(foc);}if(cv)mapDraw(cv,M,items,st.sel);},0);return o;}
function mapPick(id){const el=document.getElementById("mapinfo");if(!el)return;if(!id){el.innerHTML="";return;}const h=by("hh",id),c=h.cen,r=S.sess.role,cv=by("staff",h.chvId)||{},g=h.ng&&ngIx(h.ng);
  const ps=r==="enum"?[]:S.w.filter(w=>w.hhId===id&&active(w)).map(w=>["w",w]).concat(S.c.filter(x=>x.hhId===id&&active(x)).map(x=>["c",x]));
  el.innerHTML='<div class="card"><h2>'+esc(h.head)+' <span class="muted small">'+esc(h.village||"")+'</span></h2><div class="row"><span class="chip '+CST[c.st][1]+'">'+CST[c.st][0]+(c.st==="cb"&&c.why?": "+CZCB[c.why]:"")+'</span><span class="chip '+(c.gps.acc<=CZ.good?"good":c.gps.acc<=CZ.poor?"warn":"bad")+'">Location accurate to about '+Math.round(c.gps.acc)+" m</span>"+(h.pend&&h.pend.st!=="no"?'<span class="chip warn">Waiting to be confirmed</span>':"")+"</div><p>"+(c.lm?esc(c.lm)+".":"No description was written at the census.")+"</p>"+
    '<p class="small muted">'+(cv.role==="enum"?"Recorded by "+esc(cv.name||"")+"; not yet given to a volunteer":"Volunteer: "+esc(cv.name||""))+(g?" · Neighbor Group "+g.no:"")+" · "+c.d+"</p>"+
    (ps.length?"<p>"+ps.map(x=>["chw","chv"].includes(r)?'<button class="link" data-act="person" data-kind="'+x[0]+'" data-id="'+x[1].id+'">'+nameOf(x[0],x[1])+"</button>":nameOf(x[0],x[1])).join(" ")+"</p>":"")+
    '<div class="row"><a class="btnlink" href="'+mapsUrl(c.gps)+'" target="_blank" rel="noopener">Open in a maps app</a></div><p class="small muted">The maps app needs an internet connection.</p></div>';}

/* ---------- Neighbor Groups and Care Group areas: the Administrator's page ---------- */
const ngWomen=(g,mem)=>(mem.get(g.id)||{hs:[]}).hs.flatMap(h=>S.w.filter(w=>w.hhId===h.id&&active(w))).sort((a,b)=>a.name<b.name?-1:1);
const ngFreeCgv=()=>S.staff.filter(w=>w.role==="chv"&&!PLAN.g.some(g=>g.ln===w.id)).sort((a,b)=>a.name<b.name?-1:1);
function ngStatTxt(mem){const a=PLAN.g.map(g=>mem.get(g.id).a),h=PLAN.g.map(g=>mem.get(g.id).hs.length),mn=x=>(x.reduce((s,v)=>s+v,0)/x.length).toFixed(1);if(!a.length)return"";
  return "<p>"+PLAN.g.length+" Neighbor Groups. Households with a pregnant woman or a child under 24 months in a group: "+Math.min(...a)+" to "+Math.max(...a)+" (mean "+mn(a)+"; the target is "+NGSIZE()+"). All households in a group: "+Math.min(...h)+" to "+Math.max(...h)+" (mean "+mn(h)+").</p>";}
async function ngFixCa(){const ch=ngEffectCa(),moved=[];
  for(const g of ch){const w=by("staff",g.ln),t=by("staff",g.ca);
    if(live()){const r=await rpc("cbio_save_worker",{p_token:S.auth.token,p_worker:{id:w.id,chwId:t.id},p_pin:""});if(!r||!r.ok)throw {code:(r&&r.error)||"server"};}
    w.chwId=t.id;w.cg=t.cg;for(const h of S.hh)if(h.chvId===w.id)moved.push(h.id);}
  PLAN.cst="fixed";PLAN.fx.ca={t:Date.now(),by:meW().name};ngLog("Fixed the Care Group boundaries"+(ch.length?"; "+ch.length+" volunteer"+(ch.length===1?"":"s")+" moved to a different Care Group":""));
  if(live()){try{S.staff=await rpc("cbio_workers_list",{p_token:S.auth.token});}catch(e){}}reown(moved);VIX=null;await planSave();}
async function ngSetCgv(g,pid,code,pin,acct){const p=by("w",pid),t=by("staff",g.ca);if(!p)return "Choose a woman from the list.";if(!t)return "This group has no CHW yet. Fix the Care Group boundaries first.";let w=by("staff",g.ln);
  const vil=(by("hh",p.hhId)||{}).village||"";
  if(live()){if(g.pid===pid)return "";let r;
    try{if(acct){if(!ngFreeCgv().some(x=>x.id===acct))return "That sign-in is no longer free. Choose another, or create a new one.";r=await rpc("cbio_save_worker",{p_token:S.auth.token,p_worker:{id:acct,name:p.name,chwId:t.id},p_pin:""});}
      else r=await rpc("cbio_save_worker",{p_token:S.auth.token,p_worker:{role:"chv",name:p.name,code,chwId:t.id,village:vil},p_pin:pin});}catch(e){return errText(e.code);}
    if(!r||!r.ok)return errText((r&&r.error)||"server");try{S.staff=await rpc("cbio_workers_list",{p_token:S.auth.token});}catch(e){}w=by("staff",r.worker.id)||r.worker;if(!by("staff",w.id))S.staff.push(w);}
  else if(w){w.name=p.name;w.chwId=t.id;w.cg=t.cg;}
  else{w={id:uid("s"),role:"chv",name:p.name,chwId:t.id,cg:t.cg,village:vil,ex:true};if(typeof PGD!=="undefined"&&PGD)w.prog=S.pid;S.staff.push(w);}
  const was=g.name;g.ln=w.id;g.pid=pid;g.name=p.name;
  const moved=[];for(const h of S.hh)if(h.ng===g.id&&h.chvId!==w.id&&!(h.pend&&h.pend.st==="no")){ngMoveHh(h,w.id);moved.push(h.id);}
  reown(moved);VIX=null;ngLog("Neighbor Group "+g.no+": volunteer "+p.name+(was&&was!==p.name?" (in place of "+was+")":""));await planSave();return "";}
function ngInfo(U,mem){const adm=S.sess.role==="admin";
  if(U.hh&&by("hh",U.hh)){const h=by("hh",U.hh),g=ngIx(ngOfH(h)),draft=PLAN.st==="draft"&&adm,opts=PLAN.g.filter(x=>!g||x.id!==g.id).sort((a,b)=>{const d=x=>g?Math.hypot(x.c[0]-g.c[0],x.c[1]-g.c[1]):x.no;return d(a)-d(b);});
    return '<div class="card"><h3>Household</h3><p><b>'+esc(h.head)+"</b> <span class='muted small'>"+esc(h.village||"")+(h.cen&&h.cen.lm?" · "+esc(h.cen.lm):"")+"</span></p><p class='small'>"+(g?"In Neighbor Group "+g.no+(g.name?" (volunteer: "+esc(g.name)+")":""):"Not in a group")+". "+(hhElig(h)?"Has a pregnant woman or a child under 24 months.":"No pregnant woman or child under 24 months at present.")+"</p>"+
      (draft?'<div class="row"><label>Move to <select id="ng_to">'+opts.map(x=>'<option value="'+x.id+'">Neighbor Group '+x.no+" ("+mem.get(x.id).a+" eligible"+(x.name?", "+esc(x.name):"")+")</option>").join("")+'</select></label><button class="pri" data-act="ngmove">Move</button><button data-act="ngclear">Close</button></div><p class="small muted">The nearest groups are listed first.</p>':'<div class="row"><button data-act="ngclear">Close</button></div>'+(adm&&PLAN.st==="fixed"?'<p class="small muted">To move this household, touch Change the Neighbor Groups first.</p>':""))+"</div>";}
  if(U.open&&ngIx(U.open)){const g=ngIx(U.open),cs=ngWomen(g,mem),free=ngFreeCgv(),L=live();
    let o='<div class="card"><h3>Neighbor Group '+g.no+": volunteer</h3><p class='small'>"+mem.get(g.id).hs.length+" households, "+mem.get(g.id).a+" with a pregnant woman or a child under 24 months."+(g.name?" Volunteer now: <b>"+esc(g.name)+"</b>.":"")+"</p>";
    if(!cs.length)o+="<p class='muted'>No woman is registered in this group's households yet.</p>";
    o+='<div class="q"><label class="t" for="ng_ln">'+(g.ln?"Record a different volunteer":"Volunteer chosen by the women of the group")+'</label><select id="ng_ln" style="width:100%"><option value="">Choose from the '+cs.length+" women registered in this group</option>"+cs.map(p=>'<option value="'+p.id+'"'+(p.id===(U.pick||g.pid)?" selected":"")+">"+esc(p.name)+(p.preg?" (pregnant)":" (mother)")+" · "+esc((by("hh",p.hhId)||{}).head||"")+"</option>").join("")+"</select></div>"+
      (L?(free.length?'<div class="q"><label class="t" for="ng_acct">Sign-in she already has (for example from the training)</label><select id="ng_acct"><option value="">None: create a new sign-in below</option>'+free.map(w=>'<option value="'+w.id+'">'+esc(w.name+(w.code?" ("+w.code+")":""))+"</option>").join("")+"</select></div>":"")+'<div class="row"><label>Sign-in name <input id="ng_code" autocapitalize="none" autocomplete="off" style="width:160px"></label><label>PIN (6 or more digits) <input id="ng_pin" type="password" inputmode="numeric" autocomplete="off" style="width:140px"></label></div>':"")+
      (U.msg?'<div class="note bad">'+esc(U.msg)+"</div>":"")+'<div class="row"><button class="pri" data-act="ngsaveln" data-id="'+g.id+'">Save the volunteer</button><button data-act="ngclose">Close</button></div><p class="small muted">The volunteer is one of the women of the group, chosen by them. Her own household is one of the '+NGSIZE()+" she visits. The group's households move to her, with their visit history.</p></div>";return o;}
  return "";}
function vNG(){const U=UI.f=UI.f||{};U.sel=U.sel||new Set();U.col=U.col||0;const adm=S.sess.role==="admin";let o="<h1>Neighbor Groups and Care Group areas</h1><p class='muted'>A Neighbor Group is the set of neighbouring households that one Care Group Volunteer visits. A Care Group area is the set of Neighbor Groups served by one CHW. The targets are "+NGSIZE()+" households with a pregnant woman or a child under 24 months in each Neighbor Group, and "+CGSIZE()+" Neighbor Groups in each Care Group area; change them in Settings.</p>";
  if(MAPUI.note){o+='<div class="note '+(MAPUI.note[1]||"")+'">'+MAPUI.note[0]+"</div>";MAPUI.note=null;}
  const need=mapNeed("ngs");if(need)return o+need;
  const hs=ngHhs(),noLoc=S.hh.filter(h=>h.cen&&h.cen.st==="done"&&!h.cen.gps).length+S.hh.filter(h=>!h.cen).length,mem=ngMem(),T=ngLnts(),el=hs.filter(hhElig).length;
  const when=f=>f?" on "+iso(new Date(f.t))+" by "+esc(f.by):"";
  const unlock=what=>U.unlock===what?'<div class="q"><label class="t" for="ng_pw">'+(live()?"Enter your sign-in PIN to make changes":"Enter the password to make changes (in example mode, type: example)")+'</label><div class="row"><input id="ng_pw" type="password" autocomplete="off" style="width:200px"><button class="pri" data-act="ngunlock" data-v="'+what+'">Unlock</button><button data-act="ngcancelpw">Cancel</button></div>'+(U.pwmsg?'<p class="small" style="color:var(--bad,#b3261e)">'+esc(U.pwmsg)+"</p>":"")+"</div>":'<div class="row"><button data-act="ngaskpw" data-v="'+what+'">'+(what==="ng"?"Change the Neighbor Groups":"Change the Care Group boundaries")+"</button></div>";
  const chip=x=>'<span class="chip '+x[1]+'">'+x[0]+"</span>";
  o+=mapBox("ngmap","58vh")+ngLegend()+'<div id="nginfo">'+ngInfo(U,mem)+"</div>";
  // 1
  o+='<div class="card"><h3>1. Neighbor Groups '+chip(PLAN.st==="fixed"?["Fixed","good"]:PLAN.st==="draft"?["Proposed, not yet fixed","warn"]:["Not yet set",""])+"</h3>";
  if(PLAN.st==="fixed")o+=ngStatTxt(mem)+"<p class='small muted'>Fixed"+when(PLAN.fx.ng)+". They stay as they are until the Administrator changes them.</p>"+(adm?unlock("ng"):"");
  else if(!adm)o+="<p class='muted'>The Administrator has not fixed the Neighbor Groups yet.</p>";
  else{o+="<p class='small'>"+hs.length+" households have a location, "+el+" of them with a pregnant woman or a child under 24 months."+(noLoc?" "+noLoc+" were recorded without a location and are placed by hand after the groups are fixed.":"")+" The app puts neighbouring households together so that each group has about the same number of households with a pregnant woman or a child under 24 months.</p>"+
      '<div class="row"><label>Number of Neighbor Groups <input id="ng_n" type="number" min="1" max="600" inputmode="numeric" style="width:90px" value="'+(PLAN.n||Math.max(1,Math.round(el/NGSIZE())))+'"></label><label>Balance by <select id="ng_by"><option value="elig"'+(PLAN.by!=="hh"?" selected":"")+'>households with a pregnant woman or child under 24 months</option><option value="hh"'+(PLAN.by==="hh"?" selected":"")+'>all households</option></select></label><button class="'+(PLAN.st==="none"?"pri":"")+'" data-act="ngset">'+(PLAN.st==="none"?"Set Neighbor Groups":"Set Neighbor Groups again (reshuffle)")+"</button></div>"+
      "<p class='small muted'>"+el+" such households at "+NGSIZE()+" for each volunteer gives "+Math.max(1,Math.round(el/NGSIZE()))+" groups.</p>";
    if(PLAN.st==="draft"){const mv=ngEffect();o+=ngStatTxt(mem)+(PLAN.g.some(g=>g.pc>1)?"<div class='note warn'>"+PLAN.g.filter(g=>g.pc>1).map(g=>"Neighbor Group "+g.no+" is in "+g.pc+" separate pieces.").join(" ")+" Zoom in, touch the stray households and move them to the group around them, or press the button again for another proposal.</div>":"")+
        "<p class='small'>Each press gives a different proposal. To move one household to another group, touch its square on the map, or find it here by name.</p>"+'<div class="row"><input id="ng_find" placeholder="Name of the head of household, or of a woman" style="width:300px" value="'+esc(U.find||"")+'"><button data-act="ngfind">Find the household</button></div>'+(U.findMsg?'<p class="small" style="color:var(--bad,#b3261e)">'+esc(U.findMsg)+"</p>":"")+
        '<div class="note"><b>If you fix the groups now:</b> '+effectTxt(mv)+"</div>"+
        '<div class="row"><button class="pri" data-act="ngfix">Fix Neighbor Groups</button>'+(U.snap?'<button data-act="ngrevert">Cancel the changes</button>':"")+"</div><p class='small muted'>A proposal stays on this tablet. The other tablets see the groups only after they are fixed.</p>";}}
  o+="</div>";
  // 2
  o+='<div class="card"><h3>2. Care Group areas '+chip(PLAN.cst==="fixed"?["Fixed","good"]:PLAN.cst==="draft"?["Being set, not yet fixed","warn"]:["Not yet set",""])+"</h3>";
  if(PLAN.st!=="fixed")o+="<p class='muted'>Fix the Neighbor Groups first.</p>";
  else{const rows=T.map(t=>{const gs=PLAN.g.filter(g=>g.ca===t.id);return "<tr><td>"+(PLAN.a[t.id]?'<span class="lg"><i style="background:'+NGCOL[PLAN.a[t.id].col%NGCOL.length][0]+'"></i></span>':"")+"Care Group "+(t.cg||"")+" · "+esc(t.name)+"</td><td class='n'>"+gs.length+"</td><td class='n'>"+gs.reduce((s,g)=>s+mem.get(g.id).a,0)+"</td><td>"+(gs.length?(ngJoined(t.id)?"Yes":'<span class="chip warn">In separate pieces</span>'):"")+"</td></tr>";}).join(""),un=PLAN.g.filter(g=>!g.ca).length;
    o+='<div class="tblwrap"><table><tr><th>CHW</th><th class="n">Neighbor Groups (target '+CGSIZE()+')</th><th class="n">Eligible households</th><th>Joined up</th></tr>'+rows+"</table></div>"+(T.length?"":"<p class='note warn'>No CHW has been added yet. Add the CHWs on the Workers page first.</p>")+(un?"<p><b>"+un+" Neighbor Group"+(un===1?" has":"s have")+" no Care Group area yet.</b></p>":"");
    const needT=Math.ceil(PLAN.g.length/CGSIZE());if(T.length&&T.length<needT)o+="<p class='small muted'>"+PLAN.g.length+" Neighbor Groups at "+CGSIZE()+" for each CHW need "+needT+" CHWs; "+T.length+" "+(T.length===1?"is":"are")+" registered.</p>";
    if(PLAN.cst==="fixed")o+="<p class='small muted'>Fixed"+when(PLAN.fx.ca)+".</p>"+(adm?unlock("ca"):"");
    else if(adm&&T.length)o+='<div class="row"><button class="'+(un===PLAN.g.length?"pri":"")+'" data-act="ngsuggest">Suggest areas</button><span class="small muted">The app divides the Neighbor Groups among the '+T.length+" CHWs, keeping neighbours together. You can then adjust.</span></div>"+
      "<p class='small'>To set or change an area by hand: touch Neighbor Groups on the map to select them ("+U.sel.size+" selected), choose the CHW and a colour, and touch Assign.</p>"+
      '<div class="row"><label>CHW <select id="ng_lnt">'+T.map(t=>'<option value="'+t.id+'"'+(U.lnt===t.id?" selected":"")+">Care Group "+(t.cg||"")+" · "+esc(t.name)+" ("+PLAN.g.filter(g=>g.ca===t.id).length+" groups now)</option>").join("")+"</select></label></div>"+
      '<div class="row">'+NGCOL.map((c,i)=>'<button data-act="ngcol" data-v="'+i+'" title="'+c[1]+'" style="min-width:44px;background:'+c[0]+";border:"+(U.col===i?"4px solid #000":"1px solid #999")+'">&nbsp;</button>').join("")+'<button class="pri" data-act="ngassign"'+(U.sel.size?"":" disabled")+">Assign "+U.sel.size+" selected</button></div>"+
      '<div class="row"><button class="pri" data-act="ngfixca"'+(un?" disabled":"")+">Fix Care Group Boundaries</button>"+(U.snap?'<button data-act="ngrevert">Cancel the changes</button>':"")+"</div>";}
  o+="</div>";
  // 3
  o+='<div class="card"><h3>3. Care Group Volunteers</h3>';
  if(PLAN.st!=="fixed"||PLAN.cst!=="fixed")o+="<p class='muted'>Fix the Care Group boundaries first.</p>";
  else{const none=PLAN.g.filter(g=>!g.ln).length;
    o+="<p>The women of each Neighbor Group choose their volunteer from among themselves. Record the choice here. Her own household is one of the "+NGSIZE()+" she visits.</p><p><b>"+(PLAN.g.length-none)+" volunteers recorded"+(none?"; "+none+" group"+(none===1?"":"s")+" still to choose":"")+".</b></p>"+
      '<div class="tblwrap"><table><tr><th>Neighbor Group</th><th>Care Group</th><th class="n">Households</th><th class="n">Eligible</th><th>Volunteer</th><th></th></tr>'+PLAN.g.map(g=>{const e=mem.get(g.id),t=by("staff",g.ca)||{};return "<tr"+(U.open===g.id?' style="background:#eef4fa"':"")+"><td>"+g.no+"</td><td>"+(t.cg||"")+"</td><td class='n'>"+e.hs.length+"</td><td class='n'>"+e.a+"</td><td>"+(g.ln?esc(g.name):'<span class="chip warn">Not yet chosen</span>')+"</td><td>"+(adm?'<button data-act="ngopen" data-id="'+g.id+'">'+(g.ln?"Change":"Choose")+"</button>":"")+"</td></tr>";}).join("")+"</table></div>";}
  o+="</div>";
  // households waiting
  const wait=S.hh.filter(h=>(h.pend&&h.pend.adm&&h.pend.st!=="no")||(ngOn()&&(!h.cen||h.cen.st==="done")&&!h.ng&&!h.pend&&!exDemo(h)));
  if(adm&&ngOn()&&wait.length){const opts=PLAN.g.map(g=>'<option value="'+g.id+'">Neighbor Group '+g.no+(g.name?" · "+esc(g.name):"")+"</option>").join("");
    o+='<div class="card"><h3>Households waiting to be placed in a Neighbor Group ('+wait.length+")</h3><p class='small muted'>These were recorded without a usable location, or at a spot outside every group, or in another CHW's area.</p>"+
      wait.slice(0,40).map(h=>{const near=h.pend&&h.pend.ng?ngIx(h.pend.ng):h.cen&&h.cen.gps?ngAtLL(h.cen.gps.lat,h.cen.gps.lon):null;return '<div class="row" style="border-top:1px solid var(--line);padding-top:8px"><span class="grow"><b>'+esc(h.head)+"</b> <span class='muted small'>"+esc(h.village||"")+(h.cen&&h.cen.lm?" · "+esc(h.cen.lm):"")+(h.cen&&h.cen.gps?"":" · no location")+"</span></span><select id='ngw_"+h.id+"'>"+opts.replace('value="'+(near?near.id:"-")+'"','value="'+(near?near.id:"-")+'" selected')+'</select><button data-act="ngplace" data-id="'+h.id+'">Place</button></div>';}).join("")+(wait.length>40?"<p class='small muted'>The first 40 are shown.</p>":"")+"</div>";}
  if(PLAN.log.length)o+='<div class="card"><h3>Changes made</h3>'+PLAN.log.slice(-8).reverse().map(l=>"<p class='small'>"+iso(new Date(l.t))+", "+esc(l.by)+": "+esc(l.what)+".</p>").join("")+"</div>";
  const items=S.hh.filter(h=>h.cen&&h.cen.st==="done"&&h.cen.gps&&!(h.pend&&h.pend.st==="no")&&!exDemo(h)).map(h=>({id:h.id,lat:h.cen.gps.lat,lon:h.cen.gps.lon,fill:h.id===U.hh?"#111":hhElig(h)?"#fff":"#cfd6d3"}));
  setTimeout(()=>{mapMount("ngmap",MAPS.cur,items,ngPick);const st=MV.ngmap;if(!st)return;st.small=true;st.ov=PLAN.g.length?{g:PLAN.g,sel:U.sel}:null;st.sel=U.hh||null;const cv=document.getElementById("ngmap");if(cv)mapDraw(cv,MAPS.cur,items,st.sel);},0);
  return o+"<p class='small muted'>On this map a white square is a household with a pregnant woman or a child under 24 months, and a grey square is another household.</p>";}
function ngPick(hid,pt){const U=UI.f,M=MAPS.cur;if(!U||!M||UI.view!=="ngs")return;
  if(PLAN.cst!=="fixed"&&PLAN.st==="fixed"&&S.sess.role==="admin"&&pt&&PLAN.o){const g=ngAt(pt[0]-(PLAN.o[1]-M.bbox[1])*1e5,pt[1]-(PLAN.o[0]-M.bbox[0])*1e5);if(g){U.sel.has(g.id)?U.sel.delete(g.id):U.sel.add(g.id);return gRender();}}
  if(hid){U.hh=hid;U.open=null;return gRender();}}
/* a CHW confirms households that her volunteers added after the groups were fixed */
function pendCard(){const s=S.sess;if(s.role!=="chw")return"";const team=new Set(S.staff.filter(x=>x.chwId===s.id).map(x=>x.id)),hs=S.hh.filter(h=>h.pend&&!h.pend.adm&&h.pend.st!=="no"&&team.has(h.chvId));if(!hs.length)return"";
  return '<div class="card"><h3>Households added by your volunteers, to confirm ('+hs.length+")</h3>"+hs.map(h=>{const v=by("staff",h.chvId)||{};return '<div class="row" style="border-top:1px solid var(--line);padding-top:8px"><span class="grow"><b>'+esc(h.head)+"</b> <span class='muted small'>"+esc(h.village||"")+" · added by "+esc(v.name||"")+" on "+h.pend.d+(h.cen&&h.cen.lm?" · "+esc(h.cen.lm):"")+'</span></span><button class="pri" data-act="pendok" data-id="'+h.id+'">Confirm</button><button data-act="pendadm" data-id="'+h.id+'">Not in my area</button></div>';}).join("")+'<p class="small muted">Confirm when the house is in that volunteer\'s Neighbor Group. Not in my area sends it to the Administrator to place.</p></div>';}

document.addEventListener("keydown",e=>{if(e.key==="Enter"&&e.target&&e.target.id==="ng_pw"){const b=document.querySelector('button[data-act="ngunlock"]');if(b)b.click();}});
document.addEventListener("click",async e=>{const b=e.target.closest("button");if(!b)return;const d=b.dataset,A=d.act;if(!A)return;const v=id=>{const el=document.getElementById(id);return el?el.value.trim():"";};
  if(A==="czgps"&&UI.f)return czLocate(UI.f);
  if(A==="cznew"){MAPUI.note=null;return go("census",{a:{}});}
  if(A==="czcb"){const h=by("hh",d.id);if(!h)return;return go("census",{a:{},hid:h.id,gps:h.cen.gps||null,lm:h.cen.lm||"",cbTime:h.cen.cbTime||""});}
  if(A==="pendok"||A==="pendadm"){const h=by("hh",d.id);if(!h||!h.pend||S.sess.role!=="chw")return;if(A==="pendok"){delete h.pend;h.conf={by:S.sess.id,d:TODAY};}else h.pend.adm=true;put("hh",h);return gRender();}
  if(A==="mapdl"&&MAPUI.F&&MAPUI.F.M){const M=MAPUI.F.M,txt="/* Built-in census map. Data © OpenStreetMap contributors, Open Database Licence (ODbL). */\nwindow.CBIO_MAP_DEFAULT="+JSON.stringify({f:1,bbox:M.bbox,b:M.b,r:M.r,p:M.p||[],nb:M.nb,nr:M.nr,np:(M.p||[]).length})+";\n",a=document.createElement("a");a.href=URL.createObjectURL(new Blob([txt],{type:"text/javascript"}));a.download="default.js";a.click();return;}
  if(!A.startsWith("ng")||UI.view!=="ngs"||!UI.f)return;const U=UI.f,adm=S.sess.role==="admin",again=()=>gRender();
  if(A==="ngclear"){U.hh=null;return again();}
  if(A==="ngclose"){U.open=null;U.msg="";return again();}
  if(!adm)return;
  if(A==="ngaskpw"){U.unlock=d.v;U.pwmsg="";again();const i=document.getElementById("ng_pw");if(i)i.focus();return;}
  if(A==="ngcancelpw"){U.unlock=null;return again();}
  if(A==="ngunlock"){const pw=v("ng_pw");let ok=false;if(live()){try{ok=(await pinHash(S.auth.salt,pw))===S.auth.pinHash;}catch(x){}}else ok=pw==="example";
    if(!ok){U.pwmsg=live()?"That is not your PIN.":"In example mode the password is: example";return again();}
    U.unlock=null;U.snap=JSON.stringify(planBody());
    if(d.v==="ng"){PLAN.asg={};for(const h of S.hh)if(h.ng)PLAN.asg[h.id]=h.ng;PLAN.st="draft";PLAN.n=PLAN.g.length;ngLog("Unlocked the Neighbor Groups to change them");}
    else{PLAN.cst="draft";ngLog("Unlocked the Care Group boundaries to change them");}
    PLAN.local=true;return again();}
  if(A==="ngrevert"){if(U.snap){const lg=PLAN.log;planApply(JSON.parse(U.snap));PLAN.log=lg;ngLog("Cancelled the changes");U.snap=null;U.sel.clear();U.hh=null;PLAN.local=false;await planSave();}return again();}
  if(A==="ngset"){const k=+v("ng_n")||1,byv=v("ng_by")||"elig";U.seed=(U.seed||0)+1;const err=ngSet(k,byv,PLAN.st==="none"&&U.seed===1?0:U.seed*7919);if(err)MAPUI.note=[esc(err),"bad"];U.hh=null;delete MV.ngmap;return again();}
  if(A==="ngfind"){const q=v("ng_find").toLowerCase();U.find=v("ng_find");U.findMsg="";if(!q)return again();
    const hit=S.hh.filter(h=>h.cen&&h.cen.gps&&((h.head||"").toLowerCase().includes(q)||S.w.some(w=>w.hhId===h.id&&(w.name||"").toLowerCase().includes(q))));
    if(!hit.length){U.findMsg="No household with a location matches that name.";return again();}if(hit.length>1)U.findMsg=hit.length+" households match; the first is shown. Type more of the name to narrow it.";
    const h=hit[0],M=MAPS.cur,st=MV.ngmap;U.hh=h.id;U.open=null;if(st&&M){mapPrep(M);st.cx=(h.cen.gps.lon-M.bbox[1])*1e5*M._kx;st.cy=(h.cen.gps.lat-M.bbox[0])*1e5;st.k=Math.max(st.k,2.2);}again();const el=document.getElementById("nginfo");if(el)el.scrollIntoView({block:"center"});return;}
  if(A==="ngmove"){const h=by("hh",U.hh),to=v("ng_to");if(!h||!ngIx(to)||PLAN.st!=="draft")return;PLAN.asg[h.id]=to;ngRebuild();U.hh=null;return again();}
  if(A==="ngfix"){if(PLAN.st!=="draft")return;U.snap=null;U.hh=null;ngFix();return again();}
  if(A==="ngsuggest"){ngSuggest();U.sel.clear();return again();}
  if(A==="ngcol"){U.col=+d.v;U.lnt=v("ng_lnt")||U.lnt;return again();}
  if(A==="ngassign"){const t=v("ng_lnt");if(!t||!U.sel.size)return;for(const g of PLAN.g)if(U.sel.has(g.id))g.ca=t;PLAN.a[t]={col:U.col};PLAN.local=true;U.sel.clear();U.lnt=t;return again();}
  if(A==="ngfixca"){if(PLAN.g.some(g=>!g.ca))return;try{U.snap=null;await ngFixCa();}catch(x){MAPUI.note=["The Care Group boundaries could not be saved on the server ("+esc(x.code||"error")+"). Check the connection, and that server/setup.sql has been run again, then try once more.","bad"];}return again();}
  if(A==="ngopen"){U.open=d.id;U.hh=null;U.pick=null;U.msg="";again();const el=document.getElementById("nginfo");if(el)el.scrollIntoView({block:"center"});return;}
  if(A==="ngsaveln"){const g=ngIx(d.id),pid=v("ng_ln");U.pick=pid;if(!g)return;if(!pid){U.msg="Choose a woman from the list.";return again();}
    if(live()&&g.pid!==pid&&!v("ng_acct")&&(v("ng_code").length<3||v("ng_pin").length<6)){U.msg=ngFreeCgv().length?"Choose the sign-in she already has, or enter a new sign-in name (3 or more letters) and a PIN (6 or more digits).":"Enter a sign-in name (3 or more letters) and a PIN (6 or more digits).";return again();}
    const err=await ngSetCgv(g,pid,v("ng_code"),v("ng_pin"),v("ng_acct"));if(err){U.msg=err;return again();}U.open=null;U.msg="";MAPUI.note=["Neighbor Group "+g.no+": "+esc(g.name)+" is recorded as the volunteer.",""];return again();}
  if(A==="ngplace"){const h=by("hh",d.id),g=ngIx(v("ngw_"+d.id));if(!h||!g)return;h.ng=g.id;if(g.ln)ngMoveHh(h,g.ln);delete h.pend;h.conf={by:S.sess.id,d:TODAY};put("hh",h);reown([h.id]);ngLog("Placed the household of "+h.head+" in Neighbor Group "+g.no);await planSave();return again();}
});

/* the example: Neighbor Groups, Care Group areas and volunteers as they would stand after the whole process */
function exPlan(ver){planReset();const hs=S.hh.filter(h=>h.cen&&h.cen.st==="done"&&h.cen.gps&&!exDemo(h));if(!hs.length){delete S.cfg.plan;return;}
  let la=1e9,lo=1e9;for(const h of hs){la=Math.min(la,h.cen.gps.lat);lo=Math.min(lo,h.cen.gps.lon);}PLAN.o=[+(la-.003).toFixed(5),+(lo-.003).toFixed(5)];
  const cg=S.staff.filter(w=>w.role==="chv"&&hs.some(h=>h.chvId===w.id));
  PLAN.g=cg.map((w,i)=>({id:"n"+(i+1),no:i+1,ring:[],nb:[],c:[0,0],ln:w.id,pid:null,name:w.name,sex:"F",ca:w.chwId}));const of=new Map(PLAN.g.map(g=>[g.ln,g.id]));
  for(const h of hs)h.ng=of.get(h.chvId);S.staff.filter(w=>w.role==="chw").forEach((t,i)=>{PLAN.a[t.id]={col:i%NGCOL.length};});
  PLAN.st="fixed";PLAN.cst="fixed";PLAN.by="elig";PLAN.n=PLAN.g.length;const t=Date.parse(addD(TODAY,-30));PLAN.fx={ng:{t,by:"Administrator"},ca:{t,by:"Administrator"}};PLAN.log=[{t,by:"Administrator",what:"Fixed "+PLAN.g.length+" Neighbor Groups"},{t,by:"Administrator",what:"Fixed the Care Group boundaries"}];
  ELG=null;ngRebuild();PLAN.v=1000+(ver||0);S.cfg.plan=planBody();}
