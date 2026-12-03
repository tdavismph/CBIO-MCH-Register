/* ---------- landmarks added by the workers (build 0.32) ----------
   Many maps have few landmarks. A worker who stands at a clinic, a school or a meeting site taps Add a landmark, and the Register
   keeps the place with a name and a type. Each landmark is a record (type "lm") that belongs to the worker who added it:
     who may add: Administrator and Supervisor anywhere; a census pair anywhere (the census is still finding the houses);
                  a CHW within LMNEAR metres of a household of her Care Group; a volunteer within LMNEAR metres of one of her households.
     who sees it: the worker who added it; those above (the CHW sees her volunteers', the Supervisor and the Administrator see all);
                  and those below (everyone sees the Administrator's and a Supervisor's, a volunteer sees her CHW's).
     who removes: the worker who added it; a CHW also her volunteers'; the Administrator any.
   A removed landmark is kept as a record marked gone, so that the removal reaches the other tablets. */
const LMNEAR=500,LMOTHER=17;
const lmLab=ty=>PLAB[ty]||"Other landmark",lmMark=ty=>PMARK[ty]||"L";
const lmMe=()=>S.sess.id||S.sess.role;
const lmVols=id=>S.staff.filter(w=>w.role==="chv"&&w.chwId===id).map(w=>w.id);
function lmSees(l){const r=S.sess.role,me=lmMe();if(l.by===me||r==="admin"||r==="sup"||r==="fac")return true;
  if(l.role==="admin"||l.role==="sup")return true;                       // down: the Administrator's and a Supervisor's reach everyone
  if(r==="chv"){const w=by("staff",me);return !!w&&w.chwId===l.by;}      // down: a volunteer sees her CHW's
  return r==="chw"&&lmVols(me).includes(l.by);}                          // up: a CHW sees her volunteers'
function lmCanRemove(l){const r=S.sess.role,me=lmMe();return l.by===me||r==="admin"||(r==="chw"&&lmVols(me).includes(l.by));}
const lmCanAdd=()=>["admin","sup","enum","chw","chv"].includes(S.sess.role);
const lmList=()=>(S.lm||[]).filter(l=>!l.gone&&l.gps&&lmSees(l));
/* for the map: [type, name, x, y] in the units of the map now shown */
function lmPts(M){return lmList().map(l=>[l.ty,l.name,Math.round((l.gps.lon-M.bbox[1])*1e5),Math.round((l.gps.lat-M.bbox[0])*1e5),l.id]);}
/* is this place inside the area the worker is responsible for? Returns "" or the reason why not. */
function lmArea(g){const r=S.sess.role,me=lmMe();if(r!=="chw"&&r!=="chv")return "";
  const ids=r==="chv"?[me]:lmVols(me).concat([me]),hs=S.hh.filter(h=>ids.includes(h.chvId)&&h.cen&&h.cen.gps&&!h.gone);if(!hs.length)return "";
  let best=1e12;for(const h of hs){const p=bdM(h.cen.gps.lat,h.cen.gps.lon,g.lat,g.lon),d=Math.hypot(p[0],p[1]);if(d<best)best=d;}
  return best<=LMNEAR+(g.acc||0)?"":"This place is about "+Math.round(best/10)*10+" m from the nearest household "+(r==="chv"?"of yours":"of your Care Group")+". A landmark is added by the person responsible for that area: "+(r==="chv"?"ask your CHW.":"ask the Administrator.");}
function lmLocate(){const F=MAPUI.lm;if(!F)return;const again=()=>{if(MAPUI.lm===F&&UI.view==="cmap")gRender();};
  if(!navigator.geolocation){F.msg="This tablet cannot give a location, so a landmark cannot be added from it.";return again();}
  F.busy=true;F.msg="";again();
  navigator.geolocation.getCurrentPosition(p=>{F.busy=false;const g={lat:+p.coords.latitude.toFixed(6),lon:+p.coords.longitude.toFixed(6),acc:Math.round(p.coords.accuracy),t:Date.now()};if(!F.gps||g.acc<=F.gps.acc)F.gps=g;again();},
    e=>{F.busy=false;F.msg=e.code===1?"Location is switched off for this app. Allow it in the tablet's settings, then try again.":"No location found. Step outside, away from walls and roofs, and try again.";again();},
    {enableHighAccuracy:true,timeout:30000,maximumAge:0});}
function lmForm(){const F=MAPUI.lm,g=F.gps,why=g?lmArea(g):"";
  let h='<div class="card" id="lmform"><h3>Add a landmark</h3><div class="do">Stand at the landmark: at its door or gate. The Register records where you are standing.</div>';
  if(F.busy)h+='<div class="note">Finding your location… Stay where you are.</div>';
  else if(g)h+='<div class="note '+(why?"bad":g.acc>CZ.poor?"warn":"good")+'">'+(why?esc(why):"Location found, accurate to about "+g.acc+" m."+(g.acc>CZ.poor?" That is poor. Step away from walls and roofs and tap Try again.":""))+"</div>";
  if(F.msg)h+='<div class="note warn">'+esc(F.msg)+"</div>";
  h+='<div class="q"><label class="t" for="lm_name">Name of the landmark</label><input id="lm_name" maxlength="60" placeholder="For example: St. Mark\'s School" value="'+esc(F.name||"")+'"></div>'+
    '<div class="q"><label class="t" for="lm_ty">What kind of place is it?</label><select id="lm_ty"><option value="">Select here</option>'+PLAB.map((x,i)=>[x,i]).concat([["Other landmark",LMOTHER]]).map(o=>'<option value="'+o[1]+'"'+(F.ty===o[1]?" selected":"")+">"+esc(o[0])+"</option>").join("")+"</select></div>"+
    (F.need?'<div class="note warn">'+esc(F.need)+"</div>":"")+
    '<div class="row"><button class="pri" data-lm="save"'+(g&&!why&&!F.busy?"":" disabled")+'>Save the landmark</button><button data-lm="gps"'+(F.busy?" disabled":"")+">"+(g?"Try again":"Find my location")+'</button><button data-lm="cancel">Cancel</button></div></div>';
  return h;}
function lmCard(){const L=lmList(),can=lmCanAdd(),F=MAPUI.lm;if(!can&&!L.length)return "";
  let h="";if(F)h+=lmForm();
  h+='<div class="card"><h3>Landmarks added by workers</h3>'+(L.length?'<div class="tblwrap"><table><tr><th>Landmark</th><th>Kind</th><th>Added by</th><th></th></tr>'+L.slice().sort((a,b)=>a.name.localeCompare(b.name)).map(l=>"<tr><td><b>"+esc(l.name)+"</b></td><td>"+esc(lmLab(l.ty))+"</td><td>"+esc(l.byName||"")+'<div class="small muted">'+esc(l.d||"")+'</div></td><td class="n" style="white-space:nowrap"><button data-lm="show" data-id="'+l.id+'">Show</button>'+(lmCanRemove(l)?' <button data-lm="del" data-id="'+l.id+'">Remove</button>':"")+"</td></tr>").join("")+"</table></div>":'<p class="muted">None yet.</p>')+
    (can&&!F?'<div class="row"><button class="pri" data-lm="add">Add a landmark</button></div><p class="small muted">For a clinic, school, church, mosque, market, meeting site or other place that people know and that the map does not show. '+({admin:"You can add one anywhere.",sup:"You can add one anywhere.",enum:"You can add one anywhere you work.",chw:"You can add one in your Care Group area.",chv:"You can add one near your own households."})[S.sess.role]+" On the map it has an orange ring.</p>":"")+"</div>";
  return h;}
function lmStart(){MAPUI.lm={gps:null,busy:false,msg:"",name:"",ty:null,need:""};if(UI.view!=="cmap")go("cmap");else gRender();lmLocate();setTimeout(()=>{const e=document.getElementById("lmform");if(e)e.scrollIntoView({block:"start"});},60);}
if(typeof document!=="undefined"){
  document.addEventListener("input",e=>{const F=MAPUI.lm;if(!F)return;if(e.target.id==="lm_name")F.name=e.target.value;if(e.target.id==="lm_ty")F.ty=e.target.value===""?null:+e.target.value;});
  document.addEventListener("click",e=>{const b=e.target.closest("[data-lm]");if(!b)return;const A=b.dataset.lm,F=MAPUI.lm,y=window.scrollY,again=()=>{gRender();window.scrollTo(0,y);};
    if(A==="add"){if(lmCanAdd())lmStart();return;}
    if(A==="cancel"){MAPUI.lm=null;return again();}
    if(A==="gps")return lmLocate();
    if(A==="save"){if(!F||!F.gps||!lmCanAdd()||lmArea(F.gps))return;const name=(F.name||"").replace(/\s+/g," ").trim();
      if(name.length<2||F.ty===null){F.need=name.length<2?"Type the name of the landmark.":"Choose what kind of place it is.";return again();}
      const who=by("staff",S.sess.id)||(S.auth&&S.auth.worker)||{};
      put("lm",{id:uid("lm"),by:lmMe(),byName:who.name||({admin:"Administrator",sup:"Supervisor"})[S.sess.role]||"",role:S.sess.role,name:name.slice(0,60),ty:F.ty,gps:F.gps,d:TODAY});
      MAPUI.lm=null;MAPUI.note=["The landmark "+name+" is on the map.","good"];return again();}
    if(A==="show"){const l=by("lm",b.dataset.id),M=MAPS.cur,st=MV.cmap,cv=document.getElementById("cmap");if(!l||!M||!st||!cv)return;mapPrep(M);st.cx=(l.gps.lon-M.bbox[1])*1e5*M._kx;st.cy=(l.gps.lat-M.bbox[0])*1e5;st.k=Math.max(st.k,2.2);again();cv.scrollIntoView({block:"center"});return;}
    if(A==="del"){const l=by("lm",b.dataset.id);if(!l||!lmCanRemove(l)||!confirm("Remove the landmark "+l.name+" from the map?"))return;l.gone=1;put("lm",l);return again();}});}
