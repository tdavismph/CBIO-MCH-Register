/* ---------- boundary of the project area ----------
   The Survey supervisor or the Administrator marks points along the edge of the area where the project works: by GPS while walking it,
   or by touching the map. The points of one area are joined in the order they were added. Once an area is closed, a new point goes into
   the nearest stretch of its line. A project may have more than one area.
   The boundary holds no health information. On the server it is kept whole in a settings row of its own, one for each programme
   (cbio_bound_set, cbio_bound_get), and every tablet fetches it at each sync. On the tablet it is kept in S.bounds, by programme.
   Households that the supervisor has judged to lie outside the project are listed in it too (out). */
const BOUND={v:0,areas:[],out:{},by:"",at:0,base:null,dirty:false,key:null};
const BDFAR=15;       // metres beyond the line before a house is called outside
const BDNEAR=15;      // metres: a map building with a census record this close counts as visited
const BDCOL="#a3261c";
const bdCan=()=>["admin","sup"].includes(S.sess.role);
const bdBody=()=>({v:BOUND.v,areas:BOUND.areas,out:BOUND.out,by:BOUND.by,at:BOUND.at});
function bdApply(b){BOUND.v=(b&&b.v)||0;BOUND.areas=b&&Array.isArray(b.areas)?b.areas:[];BOUND.out=(b&&b.out)||{};BOUND.by=(b&&b.by)||"";BOUND.at=(b&&b.at)||0;BOUND.base=b&&b.v?String(b.v):null;BOUND.dirty=false;BOUND._m=null;}
const bdClosed=()=>BOUND.areas.filter(a=>a.closed&&a.p.length>=3);
const bdOut=h=>!!BOUND.out[h.id];

/* geometry, in metres on a flat sheet centred on the point being tested */
const bdM=(lat,lon,lat0,lon0)=>[(lon-lon0)*111320*Math.cos(lat0*Math.PI/180),(lat-lat0)*110540];
function bdSegD(p,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy,t=l?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/l)):0;return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy);}
function bdInside(lat,lon,a){const P=a.p;let ins=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const yi=P[i][0],xi=P[i][1],yj=P[j][0],xj=P[j][1];if((yi>lat)!==(yj>lat)&&lon<(xj-xi)*(lat-yi)/(yj-yi)+xi)ins=!ins;}return ins;}
function bdDist(lat,lon,a){const P=a.p.map(q=>bdM(q[0],q[1],lat,lon));let d=1e12;for(let i=0;i<P.length-(a.closed?0:1);i++)d=Math.min(d,bdSegD([0,0],P[i],P[(i+1)%P.length]));return P.length===1?Math.hypot(P[0][0],P[0][1]):d;}
/* where a place lies: null while no area is closed; otherwise inside, or how far outside the nearest closed area */
function bdWhere(lat,lon){const A=bdClosed();if(!A.length)return null;if(A.some(a=>bdInside(lat,lon,a)))return{in:true,d:0};return{in:false,d:Math.round(Math.min(...A.map(a=>bdDist(lat,lon,a))))};}
const bdFar=g=>{if(!g)return null;const w=bdWhere(g.lat,g.lon);return w&&!w.in&&w.d>=BDFAR?w.d:null;};
function bdKm2(a){if(a.p.length<3)return 0;const P=a.p.map(q=>bdM(q[0],q[1],a.p[0][0],a.p[0][1]));let s=0;for(let i=0;i<P.length;i++){const n=P[(i+1)%P.length];s+=P[i][0]*n[1]-n[0]*P[i][1];}return Math.abs(s)/2/1e6;}
/* a new point: at the end of an open line; into the nearest stretch of a closed one */
function bdAdd(a,pt){if(!a.closed||a.p.length<3){a.p.push(pt);return a.p.length-1;}
  const P=a.p.map(q=>bdM(q[0],q[1],pt[0],pt[1]));let best=0,bd=1e12;for(let i=0;i<P.length;i++){const d=bdSegD([0,0],P[i],P[(i+1)%P.length]);if(d<bd){bd=d;best=i;}}
  a.p.splice(best+1,0,pt);return best+1;}

/* households outside every closed area, not yet judged */
function bdOutside(){if(!bdClosed().length)return[];const out=[];   // only the households this person's map shows
  for(const h of myHH()){const g=h.cen&&h.cen.gps;if(!g||h.cen.st==="vac"||(h.pend&&h.pend.st==="no"))continue;const d=bdFar(g);if(d!=null)out.push([h,d]);}return out.sort((x,y)=>y[1]-x[1]);}
/* buildings on the map that lie inside the boundary and have no census record close by */
function bdMissing(M){const key=BOUND.v+"|"+S.hh.length+"|"+(M.v||"d");if(BOUND._m&&BOUND._m.key===key)return BOUND._m;const A=bdClosed(),res={key,n:0,miss:[]};if(!A.length||!M||!M.b)return BOUND._m=res;
  const C=20,grid=new Map(),kx=Math.cos((M.bbox[0]+M.bbox[2])/2*Math.PI/180)*1.1132,ky=1.1054;   // one map unit (0.00001 degree) in metres, east and north
  for(const h of S.hh){const g=h.cen&&h.cen.gps;if(!g)continue;const x=(g.lon-M.bbox[1])*1e5*kx,y=(g.lat-M.bbox[0])*1e5*ky,k=Math.floor(x/C)+","+Math.floor(y/C);(grid.get(k)||grid.set(k,[]).get(k)).push([x,y]);}
  for(const p of M.b){let x=p[0],y=p[1],sx=x,sy=y,n=1;for(let j=2;j<p.length;j+=2){x+=p[j];y+=p[j+1];sx+=x;sy+=y;n++;}const cx=sx/n,cy=sy/n,lat=M.bbox[0]+cy/1e5,lon=M.bbox[1]+cx/1e5;
    if(!A.some(a=>bdInside(lat,lon,a)))continue;res.n++;const mx=cx*kx,my=cy*ky,gx=Math.floor(mx/C),gy=Math.floor(my/C);let near=false;
    for(let i=-1;i<=1&&!near;i++)for(let j=-1;j<=1&&!near;j++){const L=grid.get((gx+i)+","+(gy+j));if(L)for(const q of L)if(Math.hypot(q[0]-mx,q[1]-my)<=BDNEAR){near=true;break;}}
    if(!near)res.miss.push([cx,cy]);}
  return BOUND._m=res;}

/* saving and syncing */
const bdKey=()=>S.pid||"_";
function bdLoad(){const k=bdKey(),b=(S.bounds||{})[k];if(BOUND.key===k&&BOUND.v===((b&&b.v)||0))return;bdApply(b);BOUND.key=k;BOUND.base=b?b.base||null:null;BOUND.dirty=!!(b&&b.dirty);}
function bdStore(){S.bounds=S.bounds||{};S.bounds[bdKey()]=Object.assign(bdBody(),{base:BOUND.base,dirty:BOUND.dirty});save();}
async function bdSave(){BOUND.v=Date.now();BOUND.by=meW().name||"";BOUND.at=Date.now();BOUND._m=null;BOUND.dirty=live();bdStore();if(live())return bdPush();}
async function bdPush(){if(!BOUND.dirty||!live()||!S.auth||!S.auth.token)return;
  try{const r=await rpc("cbio_bound_set",{p_token:S.auth.token,p_body:bdBody(),p_base:BOUND.base});
    if(r&&r.ok){BOUND.dirty=false;BOUND.base=String(BOUND.v);BOUND.msg=null;bdStore();}
    else if(r&&r.error==="changed"&&r.body){const who=r.body.by||"another person";bdApply(r.body);BOUND.key=bdKey();bdStore();BOUND.msg=["The boundary was changed by "+who+" while you were working. Your last change was not kept. The map now shows the boundary as "+who+" left it.","bad"];if(MAPUI.bd)MAPUI.bd.sel=null;if(UI.view==="cmap")gRender();}
    else BOUND.msg=["The boundary is saved on this tablet but the server did not accept it ("+((r&&r.error)||"no answer")+").","bad"];}
  catch(e){BOUND.msg=[e.code==="offline"?"The boundary is saved on this tablet. It will reach the other tablets at the next sync.":"The server could not store the boundary. Has the server update for build 0.27 been run in Supabase?",e.code==="offline"?"warn":"bad"];}}
async function bdSync(){if(!live()||!S.auth||!S.auth.token)return;bdLoad();if(BOUND.dirty)return bdPush();
  try{const b=await rpc("cbio_bound_get",{p_token:S.auth.token});if(b&&b.v&&String(b.v)!==BOUND.base){bdApply(b);BOUND.key=bdKey();bdStore();if(UI.view==="cmap"&&!(MAPUI.bd&&MAPUI.bd.on))gRender();}}catch(e){}}

/* drawing: called by mapDraw for every map */
function bdDraw(c,X,Y,M,st,W,H){if(!BOUND.areas.length)return;const ed=st.bd&&MAPUI.bd&&MAPUI.bd.on,px=q=>[X((q[1]-M.bbox[1])*1e5),Y((q[0]-M.bbox[0])*1e5)],hit=[];
  BOUND.areas.forEach((a,ai)=>{if(!a.p.length)return;const P=a.p.map(px),cur=ed&&MAPUI.bd.ai===ai;
    if(P.length>1){c.beginPath();c.moveTo(P[0][0],P[0][1]);for(let i=1;i<P.length;i++)c.lineTo(P[i][0],P[i][1]);if(a.closed&&P.length>=3){c.closePath();c.fillStyle="rgba(163,38,28,.045)";c.fill();}
      c.lineJoin="round";c.setLineDash([]);c.lineWidth=5.5;c.strokeStyle="rgba(255,255,255,.9)";c.stroke();c.lineWidth=cur?3.2:2.6;c.strokeStyle=BDCOL;if(!a.closed)c.setLineDash([9,7]);c.stroke();c.setLineDash([]);}
    if(ed||P.length===1)P.forEach((q,i)=>{if(q[0]<-20||q[0]>W+20||q[1]<-20||q[1]>H+20)return;const sel=cur&&MAPUI.bd.sel===i,r=cur?8:5;c.beginPath();c.arc(q[0],q[1],r,0,6.3);c.fillStyle=sel?"#111":"#fff";c.fill();c.lineWidth=2.4;c.strokeStyle=BDCOL;c.stroke();
      if(cur){c.font="700 10px system-ui,sans-serif";c.textAlign="center";c.textBaseline="middle";c.fillStyle=sel?"#fff":BDCOL;c.fillText(String(i+1),q[0],q[1]+.5);c.textAlign="left";c.textBaseline="alphabetic";hit.push([q[0],q[1],i]);}});});
  if(st.bdMiss){c.fillStyle="#e07b00";for(const q of st.bdMiss){const x=X(q[0]),y=Y(q[1]);if(x<-5||x>W+5||y<-5||y>H+5)continue;c.beginPath();c.arc(x,y,3.2,0,6.3);c.fill();}}
  st._bhit=hit;}

/* the page */
const bdMsg=()=>{const U=MAPUI.bd,m=(U&&U.msg)||BOUND.msg;if(U)U.msg=null;return m?'<div class="note '+(m[1]||"")+'">'+esc(m[0])+"</div>":"";};
const bdLegend=()=>BOUND.areas.some(a=>a.p.length>1)?'<p class="small muted"><span style="display:inline-block;width:26px;border-top:3px solid '+BDCOL+';vertical-align:middle;margin-right:6px"></span>Boundary of the project area'+(BOUND.areas.some(a=>!a.closed)?". A broken line is a boundary that is not yet closed":"")+".</p>":"";
const bdAreaTxt=(a,i)=>"<b>Area "+(i+1)+"</b>: "+a.p.length+" point"+(a.p.length===1?"":"s")+", "+(a.closed&&a.p.length>=3?"closed, about "+(bdKm2(a)<.1?bdKm2(a).toFixed(2):bdKm2(a).toFixed(1))+" square kilometres":"not yet closed");
function bdCard(){const U=MAPUI.bd,ed=U&&U.on,A=BOUND.areas;let o='<div class="card" id="bdcard"><h3>Boundary of the project area</h3>'+bdMsg();
  if(!A.length)o+="<p>No boundary has been set. Until a boundary is closed, the Register cannot tell an Enumerator that a house is outside the project area.</p>";
  else o+="<p>"+A.map(bdAreaTxt).join("<br>")+"</p>"+(BOUND.by?"<p class='small muted'>Last changed by "+esc(BOUND.by)+" on "+esc(new Date(BOUND.at).toLocaleString())+"."+(BOUND.dirty?" Not yet sent to the other tablets.":"")+"</p>":"");
  if(!ed)return o+'<div class="row"><button class="pri" data-act="bdedit">'+(A.length?"Change the boundary":"Set the boundary")+"</button></div><p class='small muted'>The Supervisor and the Administrator can set the boundary. The Enumerators can go on recording households while you do it.</p></div>"+bdOutCard()+bdMissCard();
  const a=A[U.ai];
  o+='<div class="do">Walk the edge of the project area. At each corner or bend, touch <b>Mark a point where I am standing</b>. You can also touch the map to place a point. The points are joined in the order you add them. When you are back at the start, touch <b>Close the boundary</b>. After that, a new point goes into the nearest stretch of the line. To take a point away, touch it on the map and then touch <b>Remove this point</b>.</div>';
  if(A.length>1)o+='<div class="seg">'+A.map((x,i)=>'<button data-act="bdarea" data-i="'+i+'" class="'+(i===U.ai?"on":"")+'">Area '+(i+1)+"</button>").join("")+"</div>";
  if(U.busy)o+='<p><span class="chip info">Finding the location… keep the tablet still, under open sky</span></p>';
  o+='<div class="row"><button class="pri" data-act="bdgps"'+(U.busy?" disabled":"")+">Mark a point where I am standing</button>"+
    (U.sel!=null&&a&&a.p[U.sel]?'<button data-act="bddel">Remove this point ('+(U.sel+1)+")</button>":"")+(U.undo.length?'<button data-act="bdundo">Undo the last change</button>':"")+"</div>"+
    '<div class="row">'+(a&&a.closed?'<button data-act="bdopen">Reopen this boundary</button>':'<button data-act="bdclose"'+(a&&a.p.length>=3?"":" disabled")+">Close the boundary</button>")+
    '<button data-act="bdnew"'+(a&&a.p.length?"":" disabled")+">Start another area</button>"+(a&&(a.p.length||A.length>1)?'<button data-act="bdrm">Remove this area</button>':"")+'<button data-act="bddone">Done</button></div>'+
    (a&&U.sel!=null&&a.p[U.sel]?"<p class='small muted'>Point "+(U.sel+1)+": "+(a.p[U.sel][2]==="g"?"marked by GPS, accurate to about "+a.p[U.sel][3]+" m":"placed on the map")+".</p>":"")+
    "<p class='small muted'>A project with two separate areas has two boundaries: finish the first, then touch Start another area.</p></div>";
  return o;}
function bdOutCard(){const L0=bdOutside(),open=L0.filter(x=>!bdOut(x[0])),done=L0.filter(x=>bdOut(x[0]));if(!bdClosed().length)return"";
  let o='<div class="card"><h3>Households outside the boundary</h3>';
  if(!L0.length)return o+"<p class='small'>Every household with a location lies inside the boundary, or within "+BDFAR+" m of it.</p></div>";
  o+="<p class='small'>"+open.length+" household"+(open.length===1?"":"s")+" recorded more than "+BDFAR+" m outside the boundary and not yet decided. For each one, either move the boundary to take it in, or mark it as not in the project.</p>"+
    '<div class="tblwrap"><table><tr><th>House</th><th>Recorded by</th><th class="n">Beyond the boundary</th><th></th></tr>'+L0.map(([h,d])=>"<tr><td><b>"+esc(h.head||"")+"</b> <span class='muted small'>"+esc(h.village||"")+"</span>"+(bdOut(h)?' <span class="chip">Not in the project</span>':"")+"</td><td>"+esc((by("staff",(h.cen||{}).by)||by("staff",h.chvId)||{}).name||"")+"</td><td class='n'>"+d+" m</td><td><button data-act=\"bdshow\" data-id=\""+h.id+"\">Show on the map</button> "+(bdOut(h)?'<button data-act="bdin" data-id="'+h.id+'">Back in the project</button>':'<button data-act="bdout" data-id="'+h.id+'">Not in the project</button>')+"</td></tr>").join("")+"</table></div>"+
    "<p class='small muted'>A household marked as not in the project keeps its record and is drawn with a cross. It is left out when the Neighbor Groups are first set. "+(done.length?done.length+" marked so far.":"")+"</p></div>";return o;}
function bdMissCard(){const M=MAPS.cur;if(!M||!bdClosed().length)return"";const R=bdMissing(M),on=MAPUI.bdShow;
  return '<div class="card"><h3>Buildings not yet visited</h3><p>Inside the boundary the map shows <b>'+R.n.toLocaleString()+"</b> buildings. <b>"+R.miss.length.toLocaleString()+"</b> of them have no census record within "+BDNEAR+" m.</p>"+
    '<div class="row"><button data-act="bdmiss">'+(on?"Hide them on the map":"Show them on the map")+"</button></div><p class='small muted'>Shown as orange dots. The map's buildings come from OpenStreetMap: some are shops, schools or sheds, and some homes are missing from it, so use this to see which streets the pairs have not reached, not as an exact count.</p></div>";}
/* what an Enumerator sees after recording a location */
function bdNote(g){bdLoad();const d=bdFar(g);return d==null?"":'<div class="note warn"><b>This house appears to be outside the project area</b>, about '+d+" m beyond the boundary. Check with your supervisor before you go on. If the supervisor says the house belongs to the project, carry on: the record is kept.</div>";}

/* which area to work on, and bringing it into view */
function bdNearest(){const M=MAPS.cur,st=MV.cmap;if(!M||!st||!BOUND.areas.length)return 0;mapPrep(M);let best=0,bd=1e18;BOUND.areas.forEach((a,i)=>{if(!a.p.length)return;const x=a.p.reduce((s,q)=>s+(q[1]-M.bbox[1])*1e5,0)/a.p.length*M._kx,y=a.p.reduce((s,q)=>s+(q[0]-M.bbox[0])*1e5,0)/a.p.length,d=Math.hypot(x-st.cx,y-st.cy);if(d<bd){bd=d;best=i;}});return best;}
function bdFocus(ai){const M=MAPS.cur,st=MV.cmap,a=BOUND.areas[ai],cv=document.getElementById("cmap");if(!M||!st||!a||!a.p.length||!cv)return;mapPrep(M);const xs=a.p.map(q=>(q[1]-M.bbox[1])*1e5*M._kx),ys=a.p.map(q=>(q[0]-M.bbox[0])*1e5),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
  st.cx=(x0+x1)/2;st.cy=(y0+y1)/2;st.k=Math.min(6,cv.clientWidth/((x1-x0)||60)*.7,cv.clientHeight/((y1-y0)||60)*.7);}
/* touching the map while the boundary is being changed */
function bdSnap(){const U=MAPUI.bd;U.undo.push(JSON.stringify(BOUND.areas));if(U.undo.length>30)U.undo.shift();}
function bdPick(id,pt){const U=MAPUI.bd,M=MAPS.cur,st=MV.cmap;if(!U||!U.on||!pt||!bdCan())return;const a=BOUND.areas[U.ai];if(!a)return;
  const k=st.k,kx=M._kx;let best=null,bd=20;a.p.forEach((q,i)=>{const d=Math.hypot(((q[1]-M.bbox[1])*1e5-pt[0])*kx*k,((q[0]-M.bbox[0])*1e5-pt[1])*k);if(d<bd){bd=d;best=i;}});
  if(best!=null){U.sel=U.sel===best?null:best;return gRender();}
  bdSnap();U.sel=bdAdd(a,[+(M.bbox[0]+pt[1]/1e5).toFixed(6),+(M.bbox[1]+pt[0]/1e5).toFixed(6),"m",0]);bdSave();gRender();}
function bdGps(){const U=MAPUI.bd;if(!navigator.geolocation){U.msg=["This tablet cannot give a location. Touch the map to place the point.","warn"];return gRender();}
  U.busy=true;gRender();
  navigator.geolocation.getCurrentPosition(p=>{U.busy=false;if(MAPUI.bd!==U||!U.on)return;const a=BOUND.areas[U.ai],acc=Math.round(p.coords.accuracy);
      bdSnap();U.sel=bdAdd(a,[+p.coords.latitude.toFixed(6),+p.coords.longitude.toFixed(6),"g",acc]);
      U.msg=acc>CZ.poor?["Point "+(U.sel+1)+" marked, but the fix is poor: accurate to about "+acc+" m. Step away from walls and roofs and mark it again, then remove this one.","warn"]:["Point "+(U.sel+1)+" marked, accurate to about "+acc+" m.","good"];
      const M=MAPS.cur,st=MV.cmap;if(M&&st){mapPrep(M);st.cx=(p.coords.longitude-M.bbox[1])*1e5*M._kx;st.cy=(p.coords.latitude-M.bbox[0])*1e5;st.k=Math.max(st.k,1.2);}
      bdSave();gRender();},
    e=>{U.busy=false;U.msg=[e.code===1?"Location is switched off for this app. Allow it in the tablet's settings, or touch the map to place the point.":"No location found. Step outside, away from walls and roofs, and try again, or touch the map to place the point.","warn"];if(MAPUI.bd===U){gRender();}},
    {enableHighAccuracy:true,timeout:30000,maximumAge:0});}
if(typeof document!=="undefined")document.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const d=b.dataset,A=d.act;if(!A||!A.startsWith("bd"))return;const again=()=>gRender();
  if(A==="bdmiss"){MAPUI.bdShow=!MAPUI.bdShow;return again();}
  if(A==="bdshow")return go("cmap",{focus:d.id});
  if(!bdCan())return;
  if(A==="bdedit"){if(!BOUND.areas.length)BOUND.areas.push({id:"a"+Date.now().toString(36),closed:false,p:[]});MAPUI.bd={on:true,ai:bdNearest(),sel:null,undo:[],busy:false,msg:null};bdFocus(MAPUI.bd.ai);return again();}
  if(A==="bdout"||A==="bdin"){if(A==="bdout")BOUND.out[d.id]={by:meW().name||"",d:TODAY};else delete BOUND.out[d.id];bdSave();return again();}
  const U=MAPUI.bd;if(!U||!U.on)return;const a=BOUND.areas[U.ai];
  if(A==="bddone"){BOUND.areas=BOUND.areas.filter(x=>x.p.length);MAPUI.bd=null;return again();}
  if(A==="bdarea"){U.ai=+d.i;U.sel=null;bdFocus(U.ai);return again();}
  if(A==="bdgps")return bdGps();
  if(A==="bdundo"){const s=U.undo.pop();if(s){BOUND.areas=JSON.parse(s);U.ai=Math.min(U.ai,Math.max(0,BOUND.areas.length-1));U.sel=null;if(!BOUND.areas.length)BOUND.areas.push({id:"a"+Date.now().toString(36),closed:false,p:[]});bdSave();}return again();}
  if(!a)return;
  if(A==="bddel"&&U.sel!=null&&a.p[U.sel]){bdSnap();a.p.splice(U.sel,1);if(a.p.length<3)a.closed=false;U.sel=null;bdSave();return again();}
  if(A==="bdclose"&&a.p.length>=3){bdSnap();a.closed=true;U.sel=null;const n=bdOutside().filter(x=>!bdOut(x[0])).length;U.msg=["The boundary is closed."+(n?" "+n+" household"+(n===1?"":"s")+" already recorded "+(n===1?"lies":"lie")+" outside it: see the list when you touch Done.":" Every household recorded so far lies inside it."),n?"warn":"good"];bdSave();return again();}
  if(A==="bdopen"){bdSnap();a.closed=false;bdSave();return again();}
  if(A==="bdnew"&&a.p.length){bdSnap();BOUND.areas.push({id:"a"+Date.now().toString(36),closed:false,p:[]});U.ai=BOUND.areas.length-1;U.sel=null;return again();}
  if(A==="bdrm"){if(a.p.length>2&&!confirm("Remove Area "+(U.ai+1)+" and its "+a.p.length+" points?"))return;bdSnap();BOUND.areas.splice(U.ai,1);if(!BOUND.areas.length)BOUND.areas.push({id:"a"+Date.now().toString(36),closed:false,p:[]});U.ai=Math.max(0,U.ai-1);U.sel=null;bdSave();return again();}});

/* example data: a closed boundary round each cluster of example households, as if the supervisor had walked it */
function exBound(){S.bounds=S.bounds||{};delete S.bounds[bdKey()];BOUND.key=null;const hs=S.hh.filter(h=>h.cen&&h.cen.gps&&h.cen.st!=="vac"&&!(h.pend&&h.pend.st==="no"));if(hs.length<3)return;const la0=hs[0].cen.gps.lat,lo0=hs[0].cen.gps.lon,P=hs.map(h=>bdM(h.cen.gps.lat,h.cen.gps.lon,la0,lo0));
  const par=P.map((_,i)=>i),find=i=>par[i]===i?i:(par[i]=find(par[i])),C=450,grid=new Map();
  P.forEach((p,i)=>{const k=Math.floor(p[0]/C)+","+Math.floor(p[1]/C);(grid.get(k)||grid.set(k,[]).get(k)).push(i);});
  P.forEach((p,i)=>{const gx=Math.floor(p[0]/C),gy=Math.floor(p[1]/C);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const j of grid.get((gx+a)+","+(gy+b))||[])if(j>i&&Math.hypot(P[j][0]-p[0],P[j][1]-p[1])<=C)par[find(i)]=find(j);});
  const cl={};P.forEach((p,i)=>{(cl[find(i)]=cl[find(i)]||[]).push(p);});
  const hull=pts=>{const s=pts.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]),cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),lo=[],up=[];
    for(const p of s){while(lo.length>=2&&cr(lo[lo.length-2],lo[lo.length-1],p)<=0)lo.pop();lo.push(p);}for(const p of s.slice().reverse()){while(up.length>=2&&cr(up[up.length-2],up[up.length-1],p)<=0)up.pop();up.push(p);}return lo.slice(0,-1).concat(up.slice(0,-1));};
  const areas=Object.values(cl).sort((a,b)=>b.length-a.length).map((pts,i)=>{let H=pts.length>=3?hull(pts):pts;const cx=H.reduce((a,p)=>a+p[0],0)/H.length,cy=H.reduce((a,p)=>a+p[1],0)/H.length;
    if(H.length<3)H=[[cx-90,cy-90],[cx+90,cy-90],[cx+90,cy+90],[cx-90,cy+90]];else H=H.map(p=>{const d=Math.hypot(p[0]-cx,p[1]-cy)||1;return[p[0]+(p[0]-cx)/d*80,p[1]+(p[1]-cy)/d*80];});
    const keep=[];for(const p of H)if(!keep.length||Math.hypot(p[0]-keep[keep.length-1][0],p[1]-keep[keep.length-1][1])>120)keep.push(p);   // a walked boundary has a point at each bend, not every few metres
    return{id:"ex"+i,closed:true,p:(keep.length>=3?keep:H).map(p=>[+(la0+p[1]/110540).toFixed(6),+(lo0+p[0]/(111320*Math.cos(la0*Math.PI/180))).toFixed(6),"g",8])};});
  S.bounds[bdKey()]={v:1,areas,out:{},by:"Supervisor (example)",at:Date.parse(TODAY+"T09:00:00"),base:null,dirty:false};bdLoad();}
