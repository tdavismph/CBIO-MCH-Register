/* ---------- where visits are recorded (build 0.40) ----------
   A CHW or volunteer could enter visits without going to the household. To make that harder to do and easier to find:
   - while a visit form is open the tablet reads its location; the best reading is kept on the visit when it is saved (v.gps: lat, lon, acc);
   - the visit also keeps v.gl: d (metres from the household's census location), t0 and t1 (form opened, visit saved), n (why there is no reading),
     and, when the worker was asked, a (h = "I am at the home", e = met elsewhere, l = entering a visit made earlier), w (where), ld (the day of the visit),
     note / notes (her words), ab (attempts she did not save after being asked: [household, day]);
   - when Save is touched more than LOCX() metres from the household, beyond what the two readings' own accuracy could explain, the worker is asked;
     a danger sign is never held up by the question;
   - the Supervisor and the Administrator (Reports) and the CHW (My results, for her volunteers) see counts by worker and a list of households for spot checks.
   Nothing is recorded between visits. v.gps is left out of the de-identified export (the key gps is dropped there); note and notes are dropped too.
   Limits: a location can be faked on an Android device, and a worker standing at the house can still invent answers. This is one signal among several. */
const LOCX=()=>+(S.cfg&&S.cfg.locX)||100,LOCPOOR=50,LOCFAST=60000;
const locM=(a,b)=>{const k=Math.PI/180,x=(b.lon-a.lon)*k*Math.cos((a.lat+b.lat)/2*k),y=(b.lat-a.lat)*k;return Math.sqrt(x*x+y*y)*6371000;};
const hhGps=h=>(h&&(h.gps||(h.cen&&h.cen.gps)))||null;
const LOCWHERE={mkt:"Market or shop",fac:"Health facility",grp:"Group session or meeting",wrk:"Her place of work or the farm",oth:"Somewhere else"};
let LOCW=null;
/* With the example data the device's own location is not read (no permission is asked, and a learner far from the example households is not questioned at every visit):
   a reading 12 m from the house is assumed, or window.LOCSIM metres from it, which the training lesson on this subject sets. */
const locDemo=()=>S.mode==="example";
const locSim=h=>{if(!h)return null;const m=+window.LOCSIM>0?+window.LOCSIM:12;return {lat:+(h.lat+m/111320).toFixed(6),lon:h.lon,acc:8,t:Date.now()};};
const locFix=h=>LOCW?(LOCW.sim?locSim(h):LOCW.fix):null;
function locStop(){if(LOCW&&LOCW.id!=null&&navigator.geolocation){try{navigator.geolocation.clearWatch(LOCW.id);}catch(e){}}LOCW=null;}
function locStart(F){const key=F.kind+"|"+F.id+"|"+F.slot;if(LOCW&&LOCW.key===key)return;locStop();
  const W=LOCW={key,t0:Date.now(),fix:null,err:"",id:null};if(!S.sess||(S.sess.role!=="chv"&&S.sess.role!=="chw"))return;if(locDemo()){W.sim=true;return;}
  if(!navigator.geolocation){W.err="none";return;}
  try{W.id=navigator.geolocation.watchPosition(p=>{const g={lat:+p.coords.latitude.toFixed(6),lon:+p.coords.longitude.toFixed(6),acc:Math.round(p.coords.accuracy),t:Date.now()};
      if(!W.fix||g.acc<=W.fix.acc||g.t-W.fix.t>60000)W.fix=g;},e=>{W.err=e&&e.code===1?"denied":"none";},{enableHighAccuracy:true,maximumAge:0,timeout:30000});}catch(e){W.err="none";}}
const locFar=(g,h)=>!!(g&&h)&&g.acc<=LOCPOOR&&locM(g,h)>LOCX()+g.acc+(h.acc||0);
const locAnsOk=F=>F.la==="h"||(F.la==="e"&&!!F.lw&&(F.lw!=="oth"||!!(F.lt||"").trim()))||(F.la==="l"&&!!F.ld&&F.ld<=TODAY&&!!(F.ly||"").trim());
/* called by saveVisit before anything is saved: true when the worker must answer first */
function locAsk(F,p){if(!S.sess||(S.sess.role!=="chv"&&S.sess.role!=="chw"))return false;
  const h=hhGps(by("hh",p.hhId)),g=locFix(h);if(!locFar(g,h)){F.lq=null;return false;}
  const had=!!F.lq;F.lq={d:Math.round(locM(g,h))};if(locAnsOk(F))return false;F.ltry=had;return true;}
const locAbKey=()=>"cbio_locab_"+((S.sess&&S.sess.id)||"");
const locAbGet=()=>{try{return JSON.parse(localStorage.getItem(locAbKey())||"[]");}catch(e){return [];}};
function locAbAdd(hhId){try{const a=locAbGet();a.push([hhId,TODAY]);localStorage.setItem(locAbKey(),JSON.stringify(a.slice(-50)));}catch(e){}}
/* called by saveVisit once the visit record exists */
function locStamp(v,F,p){if(v.role!=="chv"&&v.role!=="chw")return;const W=LOCW,h=hhGps(by("hh",p.hhId)),g=locFix(h),o={t0:W?W.t0:null,t1:Date.now()};
  if(g){v.gps={lat:g.lat,lon:g.lon,acc:g.acc};if(h)o.d=Math.round(locM(g,h));else o.n="nohh";}else o.n=(W&&W.err)||"none";
  if(F.lq&&locAnsOk(F)){o.a=F.la;if(F.la==="e"){o.w=F.lw;if((F.lt||"").trim())o.note=F.lt.trim();}if(F.la==="l"){o.ld=F.ld;o.notes=(F.ly||"").trim();o.rec=TODAY;v.date=F.ld;}}
  const ab=locAbGet();if(ab.length){o.ab=ab;try{localStorage.removeItem(locAbKey());}catch(e){}}
  v.gl=o;locStop();}
/* the question, shown over the visit form */
function locCard(F){const note='<p class="small muted">'+esc(t("The tablet records where it is when a visit is saved."))+"</p>";if(!F.lq)return note;
  const b=(v,s)=>'<button data-act="loca" data-v="'+v+'" class="'+(F.la===v?"on":"")+'" style="display:block;width:100%;text-align:left;margin:6px 0">'+esc(t(s))+"</button>";
  let h='<div style="position:fixed;inset:0;background:rgba(20,30,28,.55);z-index:60;overflow:auto;padding:16px"><div class="card" style="max-width:560px;margin:24px auto"><h2>'+esc(t("Where are you?"))+"</h2><p>"+
    esc(t("The tablet is about")+" "+(F.lq.d>=1000?(F.lq.d/1000).toFixed(1)+" km":Math.round(F.lq.d/10)*10+" m")+" "+t("from this household's house. Choose what is true. Your answer is kept with the visit, and a supervisor may check."))+"</p>"+
    b("h","I am at the home. The tablet's location is wrong.")+b("e","I met her somewhere else.");
  if(F.la==="e")h+='<div class="q" style="margin-left:14px"><label class="t">'+esc(t("Where?"))+'</label><div class="seg">'+Object.keys(LOCWHERE).map(k=>'<button data-act="locw" data-v="'+k+'" class="'+(F.lw===k?"on":"")+'">'+esc(t(LOCWHERE[k]))+"</button>").join("")+"</div>"+
    (F.lw==="oth"?'<input type="text" data-loc="lt" value="'+esc(F.lt||"")+'" placeholder="'+esc(t("Where?"))+'">':"")+"</div>";
  h+=b("l","I am entering a visit that I made earlier.");
  if(F.la==="l")h+='<div class="q" style="margin-left:14px"><label class="t">'+esc(t("Day of the visit"))+'</label><input type="date" data-loc="ld" max="'+TODAY+'" value="'+esc(F.ld||"")+'"><label class="t" style="margin-top:8px">'+esc(t("Why was it not entered at the visit?"))+'</label><input type="text" data-loc="ly" value="'+esc(F.ly||"")+'"></div>';
  if(F.ltry&&!locAnsOk(F))h+='<p class="small" style="color:var(--bad,#b3261e)">'+esc(t("Please complete the items marked."))+"</p>";
  h+='<div class="row"><button class="pri" data-act="savevisit">'+esc(t("Save the visit"))+'</button><button data-act="locback">'+esc(t("Go back, do not save"))+'</button></div><p class="small muted">'+esc(t("If the woman or child has a danger sign, touch the danger sign on the form: the visit then saves without this question."))+'</p><div class="row"><button data-act="locform">'+esc(t("Return to the form"))+"</button></div></div></div>";
  return note+h;}
document.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const A=b.dataset.act,F=UI.f||{};if(!A||UI.view!=="visit")return;
  if(A==="loca"){F.la=b.dataset.v;F.ltry=false;return keep();}
  if(A==="locw"){F.lw=b.dataset.v;return keep();}
  if(A==="locform"){F.lq=null;F.ltry=false;return keep();}
  if(A==="locback"){const p=subj(F.kind,F.id);locAbAdd(p.hhId);locStop();return go("person",{kind:F.kind,id:F.id});}});
document.addEventListener("input",e=>{const el=e.target,k=el.dataset&&el.dataset.loc;if(k&&UI.f)UI.f[k]=el.value;});

/* ----- report ----- */
const locHas=v=>!!v.gl&&(v.role==="chv"||v.role==="chw");
function locCls(v){const g=v.gl,p=v.gps;if(g.a==="e")return "else";if(g.a==="l")return "late";if(g.a==="h")return "dis";
  if(!p||g.d==null)return "no";if(p.acc>LOCPOOR)return "unc";const h=hhGps(by("hh",v.hhId));return g.d>LOCX()+p.acc+((h&&h.acc)||0)?"far":"home";}
/* visits to three or more households saved from one place that is far from each of them */
function locSame(vs){const cell=new Map(),out=new Set();for(const v of vs){if(!v.gps)continue;const c=locCls(v);if(c!=="dis"&&c!=="far"&&c!=="late")continue;
    const k=Math.round(v.gps.lat*3000)+"|"+Math.round(v.gps.lon*3000);(cell.get(k)||cell.set(k,[]).get(k)).push(v);}
  for(const a of cell.values())if(new Set(a.map(v=>v.hhId)).size>=3)a.forEach(v=>out.add(v.id));return out;}
const locFast=v=>v.gl.t0&&v.gl.t1&&v.gl.t1-v.gl.t0<LOCFAST&&!v.gl.ld;
const locNight=v=>{if(!v.gl.t1||v.gl.ld)return false;const hr=new Date(v.gl.t1).getHours();return hr>=22||hr<5;};
/* groups: one row for each, {name, ids}. One worker to a row when a single area is chosen; one Care Group to a row for all areas */
function locRows(vs,groups){const same=locSame(vs),rows=[];
  for(const w of groups){const mine=vs.filter(v=>w.ids.has(v.by));if(!mine.length)continue;const n=c=>mine.filter(v=>locCls(v)===c).length;
    rows.push([w.name,mine.length,n("home"),n("else"),n("dis")+n("far"),n("late"),n("no")+n("unc"),mine.reduce((s,v)=>s+((v.gl.ab||[]).length),0),mine.filter(v=>same.has(v.id)).length,mine.filter(locFast).length]);}
  return rows;}
function locList(vs,workers){const same=locSame(vs),wn=new Map(workers.map(w=>[w.id,w])),out=[],X=LOCX();
  const row=(v,why)=>{const h=by("hh",v.hhId)||{},p=subj(v.kind,v.subj)||{},w=wn.get(v.by)||{};out.push([v.gl.rec||v.date,w.name||"",(h.head||"")+(h.village?" · "+h.village:""),p.name||"",why,v.gl.d!=null?(v.gl.d>=1000?(v.gl.d/1000).toFixed(1)+" km":v.gl.d+" m"):"–"]);};
  const W={mkt:"market or shop",fac:"health facility",grp:"group session or meeting",wrk:"work or farm",oth:"somewhere else"};
  const pri=v=>same.has(v.id)?0:locCls(v)==="dis"?1:locCls(v)==="far"?2:locCls(v)==="late"?3:locFast(v)||locNight(v)?4:5;
  for(const v of vs.slice().sort((a,b)=>pri(a)-pri(b)||(a.date<b.date?1:-1))){const c=locCls(v),why=[];
    if(same.has(v.id))why.push("Saved from the same place as visits to other households");
    if(c==="dis")why.push("Said: at the home. The tablet was more than "+X+" m away");
    if(c==="far")why.push("Danger sign visit saved more than "+X+" m away (not asked)");
    if(c==="late")why.push("Entered later; visit dated "+v.date+(v.gl.notes?": "+v.gl.notes:""));
    if(c==="else")why.push("Met elsewhere: "+(W[v.gl.w]||"")+(v.gl.note?" ("+v.gl.note+")":""));
    if(locFast(v))why.push("Form open for under 1 minute");if(locNight(v))why.push("Saved between 22:00 and 05:00");
    (v.gl.ab||[]).forEach(a=>{const h=by("hh",a[0])||{};why.push("Before this visit, a visit to "+(h.head||"a household")+" was not saved after the question ("+a[1]+")");});
    if(why.length)row(v,why.join(". "));}
  /* two visits recorded at the home for each worker, chosen by a fixed rule, so that a check is not a sign of suspicion */
  if(workers.length<=20)for(const w of workers){const ok=vs.filter(v=>v.by===w.id&&locCls(v)==="home"&&!locFast(v)&&!same.has(v.id));if(!ok.length)continue;const r=rng([...(w.id+TODAY.slice(0,7))].reduce((s,c)=>s*31+c.charCodeAt(0)|0,7));
    const pick=new Set();for(let i=0;i<8&&pick.size<Math.min(2,ok.length);i++)pick.add(ok[Math.floor(r()*ok.length)]);pick.forEach(v=>row(v,"Random check"));}
  return out;}
const LOCHEAD=["Worker","Visits with a location record","At the home","Met elsewhere","Tablet far from the home","Entered later","No reading, or an uncertain one","Not saved after the question","Same place, 3 or more households","Form open under 1 minute"];
function locBody(vs,workers,id,groups){const rows=locRows(vs,groups||workers.map(w=>({name:(w.role==="chw"?"CHW · ":"CGV · ")+w.name,ids:new Set([w.id])})));if(!rows.length)return '<p class="small muted">No visit in this period has a location record yet. Visits saved with build 0.40 or later have one.</p>';
  return '<p class="small muted">Since build 0.40 the tablet records where it is when a CHW or volunteer saves a visit, and asks her when it is more than '+LOCX()+' m from the household\'s house (beyond what the accuracy of the two readings could explain). "Tablet far from the home" counts visits where she answered that she was at the home, and danger sign visits, which are never held up by the question. A reading can be wrong, and a family is sometimes met elsewhere: use the list for spot checks with the family, not as proof.</p>'+
    tbl(id,"Where visits were recorded",LOCHEAD,rows,{num:[1,2,3,4,5,6,7,8,9]})+"<h3>Households for a spot check</h3>"+tbl(id+"l","Households for a spot check",["Recorded","Worker","Household","Woman or child","Why it is listed","Distance"],locList(vs,workers).slice(0,workers.length<=20?60:20),{cap:40})+'<p class="small muted">'+(workers.length<=20?"The visits that most need a check come first, then two visits recorded at the home for each worker, chosen by a fixed rule each month, so that a check is not a sign of suspicion.":"The 20 visits that most need a check. Choose one area to see every listed visit of that area, with visits chosen for a random check.")+"</p>";}
function locRep(R,chws){if(!S.sess||(S.sess.role!=="admin"&&S.sess.role!=="sup"))return "";
  const ids=new Set((chws||[]).map(c=>c.id)),workers=S.staff.filter(s=>(s.role==="chw"&&ids.has(s.id))||(s.role==="chv"&&ids.has(s.chwId))),wid=new Set(workers.map(w=>w.id));
  const vs=S.v.filter(v=>locHas(v)&&wid.has(v.by)&&(v.gl.rec||v.date)>=R.a&&(v.gl.rec||v.date)<=R.b);
  const groups=chws.length===1?null:chws.map(c=>({name:"CHW · "+c.name+", and the volunteers of the Care Group",ids:new Set([c.id].concat(workers.filter(w=>w.chwId===c.id).map(w=>w.id)))}));
  return '<h2 class="rep">Where visits were recorded</h2>'+locBody(vs,workers,"loc",groups)+(chws.length===1?"":'<p class="small muted">All areas: one row for each Care Group. Choose one area to list each worker.</p>');}
/* the CHW sees the same for her volunteers, for the last 90 days */
function locChw(){if(!S.sess||S.sess.role!=="chw")return "";const workers=S.staff.filter(s=>s.role==="chv"&&s.chwId===S.sess.id),wid=new Set(workers.map(w=>w.id)),a=addD(TODAY,-90);
  const vs=S.v.filter(v=>locHas(v)&&wid.has(v.by)&&(v.gl.rec||v.date)>=a);
  return '<div class="card"><h2>Where my volunteers\' visits were recorded</h2><p class="small muted">Last 90 days.</p>'+locBody(vs,workers,"locc")+"</div>";}
function locSet(){return '<div class="card"><h3>Where visits are recorded</h3><div class="q"><label class="t">Ask the worker when the tablet is more than this many metres from the household\'s house '+inf("Distance for the location question","A tablet's location is usually right to within 5 to 20 metres outdoors, and can be 50 metres out indoors or between buildings. The accuracy that the tablet reports for its own reading, and for the census reading of the house, is added to this number before a visit is questioned.","100 metres suits most areas. Use a larger number where compounds or farms are large. A reading whose own accuracy is worse than 50 metres is never questioned.")+'</label><input type="number" min="50" max="2000" step="10" data-cfg="locX" value="'+LOCX()+'"></div><p class="small muted">The tablet records its location only while a visit form is open. The Supervisor and the Administrator see the result on the Reports page, and each CHW sees it for her volunteers under My results. Tell every worker that this is recorded.</p></div>';}
/* example data: most visits at the home; some met elsewhere or entered later; one volunteer with visits to several households saved from one place */
function locExample(){const B=rng(4107),a=addD(TODAY,-120),wk=Object.keys(LOCWHERE),day=d=>new Date(d+"T00:00:00").getTime();let bad=null;
  for(const v of S.v){if((v.role!=="chv"&&v.role!=="chw")||v.date<a||v.gl)continue;const h=hhGps(by("hh",v.hhId));if(!h)continue;
    const r=B(),t1=Math.round(day(v.date)+(8+B()*9)*3600000),o={t0:Math.round(t1-(4+B()*11)*60000),t1},off=(m)=>{const an=B()*6.283,k=m/111320;return {lat:+(h.lat+k*Math.cos(an)).toFixed(6),lon:+(h.lon+k*Math.sin(an)/Math.cos(h.lat*Math.PI/180)).toFixed(6),acc:5+Math.floor(B()*14)};};
    if(v.role==="chv"&&!bad&&v.date>=addD(TODAY,-75))bad=v.by;
    if(bad&&v.by===bad&&v.date>=addD(TODAY,-75)&&B()<.55){const s=by("staff",bad),hs=S.hh.filter(x=>x.chvId===bad&&hhGps(x)),h0=hhGps(hs[0]);v.gps={lat:+(h0.lat+0.0062).toFixed(6),lon:+(h0.lon+0.0041).toFixed(6),acc:9};o.d=Math.round(locM(v.gps,h));o.a="h";o.t0=Math.round(t1-(25+B()*30)*1000);
      if(o.d<=LOCX()+9+(h.acc||0)){delete o.a;}v.gl=o;continue;}
    if(r<.88){v.gps=off(3+B()*40);o.d=Math.round(locM(v.gps,h));}
    else if(r<.93){v.gps=off(300+B()*1500);o.d=Math.round(locM(v.gps,h));o.a="e";o.w=wk[Math.floor(B()*4)];}
    else if(r<.95){v.gps=off(250+B()*600);o.d=Math.round(locM(v.gps,h));o.a="h";}
    else if(r<.97){v.gps=off(400+B()*2500);o.d=Math.round(locM(v.gps,h));o.a="l";o.ld=v.date;o.rec=addD(v.date,1+Math.floor(B()*3))>TODAY?TODAY:addD(v.date,1+Math.floor(B()*3));o.notes="The tablet had no charge";}
    else if(r<.99){o.n=B()<.5?"none":"denied";}
    else{v.gps=off(20+B()*60);v.gps.acc=60+Math.floor(B()*90);o.d=Math.round(locM(v.gps,h));}
    v.gl=o;}}
