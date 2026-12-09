/* ---------- maps, map area and Neighbor Group geometry ----------
   Carried over from the CMD Register (map.js, maparea.js, ng.js) with the names of this app's data. See src/geo_mch.js for the screens.
   Background: buildings, roads and landmarks from OpenStreetMap (© OpenStreetMap contributors, ODbL), trimmed to a compact form. */
const RTYPES=["trunk","primary","secondary","tertiary","unclassified","residential","living_street","service","pedestrian","footway","path","steps","track"];
const PTYPES=["mosque","church","worship","school","health","bank","market","toilets"];
const PLAB=["Mosque","Church","Place of worship","School","Clinic or hospital","Bank","Market","Public toilet","Pharmacy","Fuel station","Police station","Bus or lorry station","Water point","Community centre","Sports field","Hotel or guest house","Supermarket"],
  PMARK=["M","C","W","S","+","B","Mk","T","Rx","F","P","Bs","Wt","Cc","Sp","H","Su"],PPRI=[1,1,1,2,0,4,3,5,2,3,2,3,4,3,5,5,5];   // PPRI: which is drawn first where two would overlap; 4 and 5 appear only when zoomed in closer
function poiType(t){if(!t)return -1;const a=t.amenity;
  if(a==="place_of_worship"||t.building==="mosque"||t.building==="church")return t.religion==="muslim"||t.building==="mosque"?0:t.religion==="christian"||t.building==="church"?1:2;
  if(a==="school"||a==="kindergarten"||a==="college"||a==="university")return 3;
  if(a==="clinic"||a==="hospital"||a==="doctors"||t.healthcare==="clinic"||t.healthcare==="hospital"||t.healthcare==="centre")return 4;
  if(a==="bank")return 5;if(a==="marketplace")return 6;if(a==="toilets")return 7;
  if(a==="pharmacy"||t.shop==="chemist"||t.healthcare==="pharmacy")return 8;if(a==="fuel")return 9;if(a==="police")return 10;if(a==="bus_station"||a==="taxi")return 11;
  if(a==="drinking_water"||a==="water_point"||t.man_made==="water_well"||t.man_made==="water_tap")return 12;if(a==="community_centre"||a==="townhall"||a==="social_centre")return 13;
  if(t.leisure==="stadium"||(t.leisure==="pitch"&&/soccer|football/.test(String(t.sport||""))))return 14;   // football fields only: tennis and basketball courts are too many
  if(/^(hotel|guest_house|hostel|motel)$/.test(String(t.tourism||"")))return 15;if(t.shop==="supermarket")return 16;return -1;}
const MAPMAX=25;          // largest map area, km2
const MAPOSM="© OpenStreetMap contributors",mapCredit=()=>MAPOSM+(MAPS.cur&&MAPS.cur.ob?" · Building outlines: Google Open Buildings":"");
const bboxKm2=b=>Math.abs((b[2]-b[0])*111.32*(b[3]-b[1])*111.32*Math.cos((b[0]+b[2])/2*Math.PI/180));
/* Trim raw OpenStreetMap data (an Overpass reply, or a GeoJSON file from overpass-turbo) to the compact form. */
function mapTrim(raw,bbox){const B=[],R=[],P=[];
  const poi=(tags,lon,lat)=>{const k=poiType(tags);if(k>=0&&isFinite(lon)&&isFinite(lat))P.push([k,tags.name?String(tags.name).slice(0,60):0,lon,lat]);};
  const add=(tags,pts)=>{if(!tags||!pts||pts.length<2)return;
    if(poiType(tags)>=0&&!tags.highway){let sx=0,sy=0;for(const q of pts){sx+=q[0];sy+=q[1];}poi(tags,sx/pts.length,sy/pts.length);}
    if(tags.building){B.push(pts);return;}
    let t=tags.highway;if(!t)return;t=String(t).replace(/_link$/,"");const i=RTYPES.indexOf(t);if(i<0)return;R.push([i,tags.name||0,pts]);};
  if(raw&&Array.isArray(raw.elements)){for(const e of raw.elements){if(e.type==="way"&&e.geometry)add(e.tags,e.geometry.map(g=>[g.lon,g.lat]));else if(e.type==="node"&&e.tags)poi(e.tags,e.lon,e.lat);}}
  else if(raw&&Array.isArray(raw.features)){for(const f of raw.features){const g=f.geometry,p=f.properties||{};if(!g)continue;
      if(g.type==="Polygon")add(p,g.coordinates[0]);else if(g.type==="MultiPolygon")for(const q of g.coordinates)add(p,q[0]);
      else if(g.type==="Point")poi(p,g.coordinates[0],g.coordinates[1]);else if(g.type==="LineString")add(p,g.coordinates);else if(g.type==="MultiLineString")for(const q of g.coordinates)add(p,q);}}
  else throw new Error("not_map");
  if(!bbox){// A file has no rectangle of its own. Take it from where the buildings are (or the road points when there are no buildings),
    // leaving out the outermost 0.5% on each side, because long roads and a few stray buildings reach far beyond the area that was asked for.
    const P=B.length?B.map(a=>a[0]):R.flatMap(r=>r[2]);if(!P.length)throw new Error("empty");
    const la=P.map(p=>p[1]).sort((x,y)=>x-y),lo=P.map(p=>p[0]).sort((x,y)=>x-y),q=(a,f)=>a[Math.min(a.length-1,Math.max(0,Math.round(f*(a.length-1))))],m=.0003;
    bbox=[q(la,.005)-m,q(lo,.005)-m,q(la,.995)+m,q(lo,.995)+m];}
  const s0=bbox[0],w0=bbox[1],enc=(pts,ring)=>{const q=[];let lx=null,ly=null;
      for(const p of pts){const x=Math.round((p[0]-w0)*1e5),y=Math.round((p[1]-s0)*1e5);if(x===lx&&y===ly)continue;q.push([x,y]);lx=x;ly=y;}
      if(ring&&q.length>1&&q[0][0]===q[q.length-1][0]&&q[0][1]===q[q.length-1][1])q.pop();
      // drop points that lie on a straight line between their neighbours (within about 1 m)
      const k=[];for(let i=0;i<q.length;i++){const a=k[k.length-1],b=q[i],c=q[i+1]||(ring?q[0]:null);
        if(a&&c&&i<q.length-(ring?0:1)){const dx=c[0]-a[0],dy=c[1]-a[1],L=Math.hypot(dx,dy);if(L>0&&Math.abs((b[0]-a[0])*dy-(b[1]-a[1])*dx)/L<=1)continue;}k.push(b);}
      if(k.length<(ring?3:2))return null;const o=[k[0][0],k[0][1]];for(let i=1;i<k.length;i++)o.push(k[i][0]-k[i-1][0],k[i][1]-k[i-1][1]);return o;};
  const b=B.map(p=>enc(p,true)).filter(Boolean),r=R.map(x=>{const l=enc(x[2],false);return l?[x[0],x[1],l]:null;}).filter(Boolean);
  // landmarks inside the area; the same place tagged twice (a point and its building) is kept once
  const p=[];for(const q of P){if(q[3]<bbox[0]||q[3]>bbox[2]||q[2]<bbox[1]||q[2]>bbox[3])continue;const x=Math.round((q[2]-w0)*1e5),y=Math.round((q[3]-s0)*1e5);
    if(p.some(o=>o[0]===q[0]&&o[1]===q[1]&&Math.abs(o[2]-x)<40&&Math.abs(o[3]-y)<40))continue;p.push([q[0],q[1],x,y]);}
  return{f:1,bbox:bbox.map(x=>+(+x).toFixed(5)),b,r,p,nb:b.length,nr:r.length,np:p.length};}
if(typeof module!=="undefined")module.exports={mapTrim,bboxKm2,RTYPES,PTYPES};

/* the map now in use */
const MAPS={cur:null,defs:{},loading:"",v:"default"};
/* The built-in map depends on the example programme (mapDefSpec, in this app's own file). MAPS.def is the built-in map of the programme now open. */
Object.defineProperty(MAPS,"def",{get(){return MAPS.defs[mapDefSpec().k]||null;},set(M){MAPS.defs[mapDefSpec().k]=M;}});
const mapBuiltIn=M=>!!M&&Object.keys(MAPS.defs).some(k=>MAPS.defs[k]===M);
/* after a change of programme: a built-in map of another programme gives way to this programme's own; a map chosen by the Administrator stays */
function mapOwn(){if(MAPS.cur&&MAPS.cur!==MAPS.def&&mapBuiltIn(MAPS.cur)){MAPS.cur=MAPS.def;if(typeof MV!=="undefined")delete MV.cmap;}}
function mapLoad(cb){mapOwn();if(MAPS.cur)return cb&&cb();if(MAPS.def){MAPS.cur=MAPS.def;return cb&&cb();}
  const d=mapDefSpec();if(MAPS.loading===d.k)return;MAPS.loading=d.k;const s=document.createElement("script");s.src=d.src;   // the number in the address changes when the built-in map file changes, so that a stored older copy is not used
  s.onload=()=>{if(MAPS.loading===d.k)MAPS.loading="";MAPS.defs[d.k]=window[d.g];if(mapDefSpec().k===d.k)MAPS.cur=MAPS.cur||MAPS.def;cb&&cb();};s.onerror=()=>{if(MAPS.loading===d.k)MAPS.loading="";MAPS.err=true;cb&&cb();};document.head.appendChild(s);}
const mapIsDefault=()=>!MAPS.cur||MAPS.cur===MAPS.def||!MAPS.cur.meta;

/* drawing */
const MV={};   // view state per canvas id: {cx,cy,k}
function mapPrep(M){if(M._g)return;const g=new Map(),C=500;M._c=C;M._kx=Math.cos((M.bbox[0]+M.bbox[2])/2*Math.PI/180);
  M.b.forEach((p,i)=>{const k=Math.floor(p[0]/C)+","+Math.floor(p[1]/C);(g.get(k)||g.set(k,[]).get(k)).push(i);});M._g=g;
  M._w=(M.bbox[3]-M.bbox[1])*1e5;M._h=(M.bbox[2]-M.bbox[0])*1e5;
  M._rn=M.r.filter(r=>r[1]).sort((a,b)=>a[0]-b[0]);M._ps=(M.p||[]).slice().sort((a,b)=>PPRI[a[0]]-PPRI[b[0]]);}
const RSTY=[[7,"#f3c98b"],[6,"#f6d9a3"],[5,"#f9e7b8"],[4,"#ffffff"],[3,"#ffffff"],[3,"#ffffff"],[3,"#ffffff"],[2,"#ffffff"],[2,"#ece7dc"],[1,"#c9b8a0"],[1,"#c9b8a0"],[1,"#c9b8a0"],[1,"#d8cdb8"]];
function mapDraw(cv,M,items,sel){mapPrep(M);const st=MV[cv.id];if(!st)return;   // a drawing asked for just before the page changed
  const dpr=window.devicePixelRatio||1,W=cv.clientWidth,H=cv.clientHeight;
  if(cv.width!==Math.round(W*dpr)||cv.height!==Math.round(H*dpr)){cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);}
  const c=cv.getContext("2d");c.setTransform(dpr,0,0,dpr,0,0);c.fillStyle="#f4f1ea";c.fillRect(0,0,W,H);
  const kx=M._kx,k=st.k,X=x=>(x*kx-st.cx)*k+W/2,Y=y=>H/2-(y-st.cy)*k,x0=(st.cx-W/2/k)/kx,x1=(st.cx+W/2/k)/kx,y0=st.cy-H/2/k,y1=st.cy+H/2/k;
  // the map area
  c.strokeStyle="#b9b2a3";c.setLineDash([6,5]);c.lineWidth=1;c.strokeRect(X(0),Y(M._h),M._w*kx*k,M._h*k);c.setLineDash([]);
  // roads: casing first, then fill, widest last
  const line=p=>{let x=p[0],y=p[1];c.moveTo(X(x),Y(y));for(let i=2;i<p.length;i+=2){x+=p[i];y+=p[i+1];c.lineTo(X(x),Y(y));}};
  c.lineCap="round";c.lineJoin="round";
  for(const pass of [0,1])for(let t=RTYPES.length-1;t>=0;t--){const w=Math.max(1,RSTY[t][0]*Math.min(2.2,Math.max(.35,k*2.2)));if(pass===0&&w<2)continue;
    c.beginPath();for(const r of M.r)if(r[0]===t){const p=r[2];if(p[0]<x0-600||p[0]>x1+600||p[1]<y0-600||p[1]>y1+600){let x=p[0],y=p[1],inn=false;for(let i=2;i<p.length&&!inn;i+=2){x+=p[i];y+=p[i+1];inn=x>=x0&&x<=x1&&y>=y0&&y<=y1;}if(!inn)continue;}line(p);}
    c.strokeStyle=pass?RSTY[t][1]:"#cfc6b4";c.lineWidth=pass?w:w+1.6;c.stroke();}
  // buildings
  const C=M._c;c.fillStyle="#ddd6c8";c.strokeStyle="#b3aa98";c.lineWidth=.7;const small=k<.22;c.beginPath();
  for(let gx=Math.floor(x0/C)-1;gx<=Math.floor(x1/C)+1;gx++)for(let gy=Math.floor(y0/C)-1;gy<=Math.floor(y1/C)+1;gy++){const L=M._g.get(gx+","+gy);if(!L)continue;
    for(const i of L){const p=M.b[i];if(small){c.rect(X(p[0])-1,Y(p[1])-1,2,2);continue;}let x=p[0],y=p[1];const sx=X(x),sy=Y(y);c.moveTo(sx,sy);for(let j=2;j<p.length;j+=2){x+=p[j];y+=p[j+1];c.lineTo(X(x),Y(y));}c.lineTo(sx,sy);}}   // back to the first corner; closePath() is very slow on a long path
  c.fill();if(!small)c.stroke();
  // landmarks and street names, when the map is zoomed in enough to read them. A name is left out where it would cover another.
  {const FT="system-ui,sans-serif",boxes=[],free=(x,y,w,h)=>{for(const b of boxes)if(x<b[0]+b[2]&&x+w>b[0]&&y<b[1]+b[3]&&y+h>b[1])return false;boxes.push([x,y,w,h]);return true;};
   c.textBaseline="middle";
   // landmarks added by the workers: an orange ring at every zoom, the name once the map is zoomed in a little
   if(typeof lmPts==="function")for(const q of lmPts(M)){const x=X(q[2]),y=Y(q[3]);if(x<-10||x>W+10||y<-10||y>H+10)continue;const mk=lmMark(q[0]);
     c.beginPath();c.arc(x,y,8,0,6.3);c.fillStyle="#fff";c.fill();c.lineWidth=2.2;c.strokeStyle="#c2570a";c.stroke();
     c.fillStyle="#7a3606";c.textAlign="center";c.font="700 "+(mk.length>1?8:10)+"px "+FT;c.fillText(mk,x,y+.5);
     if(k>=.45){c.font="600 11px "+FT;const tw=c.measureText(q[1]).width;if(free(x-9,y-9,tw+24,18)){c.textAlign="left";c.lineWidth=3;c.strokeStyle="rgba(255,255,255,.9)";c.strokeText(q[1],x+11,y);c.fillStyle="#7a3606";c.fillText(q[1],x+11,y);}}}
   if(k>=.7)for(const q of M._ps){if(PPRI[q[0]]>=4&&k<1.2)continue;const x=X(q[2]),y=Y(q[3]);if(x<-10||x>W+10||y<-10||y>H+10)continue;
     const lab=q[1]||PLAB[q[0]];c.font="600 11px "+FT;const tw=c.measureText(lab).width;if(!free(x-9,y-9,tw+24,18))continue;
     c.beginPath();c.arc(x,y,7.5,0,6.3);c.fillStyle="#fff";c.fill();c.lineWidth=1.4;c.strokeStyle="#4a3f7a";c.stroke();
     c.fillStyle="#3d3266";c.textAlign="center";c.font="700 "+(PMARK[q[0]].length>1?8:10)+"px "+FT;c.fillText(PMARK[q[0]],x,y+.5);
     c.textAlign="left";c.font="600 11px "+FT;c.lineWidth=3;c.strokeStyle="rgba(255,255,255,.9)";c.strokeText(lab,x+11,y);c.fillStyle="#3d3266";c.fillText(lab,x+11,y);}
   if(k>=.45){c.font="11px "+FT;c.textAlign="center";const put={};
     for(const r of M._rn){if(r[0]>3&&k<.9)continue;const p=r[2];if(p[0]<x0-1500||p[0]>x1+1500||p[1]<y0-1500||p[1]>y1+1500)continue;
       const pts=[];let x=p[0],y=p[1];pts.push([X(x),Y(y)]);for(let i=2;i<p.length;i+=2){x+=p[i];y+=p[i+1];pts.push([X(x),Y(y)]);}
       const seg=[];let len=0;for(let i=1;i<pts.length;i++){const d=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);seg.push(d);len+=d;}
       const nm=r[1],tw=c.measureText(nm).width;if(len<tw+12)continue;
       let t=len/2,i=0;while(i<seg.length-1&&t>seg[i]){t-=seg[i];i++;}
       const a=pts[i],b=pts[i+1],f=seg[i]?t/seg[i]:0,mx=a[0]+(b[0]-a[0])*f,my=a[1]+(b[1]-a[1])*f;if(mx<0||mx>W||my<0||my>H)continue;
       if((put[nm]||[]).some(o=>Math.hypot(o[0]-mx,o[1]-my)<300))continue;
       let ang=Math.atan2(b[1]-a[1],b[0]-a[0]);if(ang>Math.PI/2)ang-=Math.PI;if(ang<-Math.PI/2)ang+=Math.PI;
       const hw=Math.abs(Math.cos(ang))*tw/2+7,hh=Math.abs(Math.sin(ang))*tw/2+7;if(!free(mx-hw,my-hh,2*hw,2*hh))continue;(put[nm]=put[nm]||[]).push([mx,my]);
       c.save();c.translate(mx,my);c.rotate(ang);c.lineWidth=3;c.strokeStyle="rgba(255,255,255,.88)";c.strokeText(nm,0,0);c.fillStyle="#5d5341";c.fillText(nm,0,0);c.restore();}}
   c.textAlign="left";c.textBaseline="alphabetic";}
  // Neighbor Groups and Care Group areas
  if(st.ov&&PLAN.o)ngDraw(c,X,Y,k,M,st.ov,W,H);
  // boundary of the project area
  bdDraw(c,X,Y,M,st,W,H);
  // households
  const s=st.small?Math.max(3,Math.min(13,k*5)):Math.max(st.ov?5:9,Math.min(16,k*(st.ov?9:14))),hit=[];   // smaller squares where group outlines are drawn, so that the outlines and colours stay visible
  (items||[]).forEach(it=>{const x=X((it.lon-M.bbox[1])*1e5)+(it.dx||0)*s*.8,y=Y((it.lat-M.bbox[0])*1e5)+(it.dy||0)*s*.8;if(x<-20||x>W+20||y<-20||y>H+20)return;
    c.beginPath();c.rect(x-s/2,y-s/2,s,s);if(it.fill){c.fillStyle=it.fill;c.fill();}else{c.fillStyle="rgba(255,255,255,.75)";c.fill();}
    c.lineWidth=it.id===sel?3.5:1.6;c.strokeStyle=it.id===sel?"#000":"#1d2a27";c.stroke();
    if(it.x){c.beginPath();c.moveTo(x-s/2,y-s/2);c.lineTo(x+s/2,y+s/2);c.moveTo(x+s/2,y-s/2);c.lineTo(x-s/2,y+s/2);c.lineWidth=1.6;c.strokeStyle="#1d2a27";c.stroke();}   // judged not in the project
    hit.push([x,y,it.id]);});
  cv._hit=hit;if(st.ov&&PLAN.o)ngDraw(c,X,Y,k,M,st.ov,W,H,true);
  c.font="11px system-ui,sans-serif";const tw=c.measureText(mapCredit()).width;c.fillStyle="rgba(255,255,255,.85)";c.fillRect(W-tw-12,H-20,tw+12,20);c.fillStyle="#333";c.fillText(mapCredit(),W-tw-6,H-6);}
function mapFit(id,M,items,W,H){mapPrep(M);let x0=0,x1=M._w,y0=0,y1=M._h;
  const P=(items||[]).map(it=>[(it.lon-M.bbox[1])*1e5,(it.lat-M.bbox[0])*1e5]);
  if(P.length){x0=Math.min(...P.map(p=>p[0]))-120;x1=Math.max(...P.map(p=>p[0]))+120;y0=Math.min(...P.map(p=>p[1]))-120;y1=Math.max(...P.map(p=>p[1]))+120;}
  MV[id]={cx:(x0+x1)/2*M._kx,cy:(y0+y1)/2,k:Math.min(W/((x1-x0)*M._kx||1),H/((y1-y0)||1))*.94};}
/* attach a map to a canvas already in the page */
function mapMount(id,M,items,onPick,fitAll,fitTo){const cv=document.getElementById(id);if(!cv||!M)return;
  if(!MV[id]||MV[id].m!==M){mapFit(id,M,fitAll?null:fitTo||items,cv.clientWidth,cv.clientHeight);MV[id].m=M;}
  const st=MV[id],draw=()=>{if(!cv._raf)cv._raf=requestAnimationFrame(()=>{cv._raf=0;mapDraw(cv,M,items,st.sel);});};draw();
  const pts=new Map();let moved=0,pd=0;
  const zoom=(f,px,py)=>{const W=cv.clientWidth,H=cv.clientHeight,k2=Math.max(.02,Math.min(12,st.k*f));const wx=st.cx+(px-W/2)/st.k,wy=st.cy-(py-H/2)/st.k;st.cx=wx-(px-W/2)/k2;st.cy=wy+(py-H/2)/k2;st.k=k2;draw();};
  cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.offsetX,e.offsetY]);moved=0;if(pts.size===2){const a=[...pts.values()];pd=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]);}};
  cv.onpointermove=e=>{const p=pts.get(e.pointerId);if(!p)return;const dx=e.offsetX-p[0],dy=e.offsetY-p[1];pts.set(e.pointerId,[e.offsetX,e.offsetY]);
    if(pts.size===1){st.cx-=dx/st.k;st.cy+=dy/st.k;moved+=Math.abs(dx)+Math.abs(dy);draw();}
    else if(pts.size===2){const a=[...pts.values()],d=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]);if(pd>0)zoom(d/pd,(a[0][0]+a[1][0])/2,(a[0][1]+a[1][1])/2);pd=d;moved=99;}};
  cv.onpointerup=cv.onpointercancel=e=>{pts.delete(e.pointerId);if(moved<6&&onPick){let best=null,bd=22;for(const h of cv._hit||[]){const d=Math.hypot(h[0]-e.offsetX,h[1]-e.offsetY);if(d<bd){bd=d;best=h[2];}}st.sel=best;draw();onPick(best,[(st.cx+(e.offsetX-cv.clientWidth/2)/st.k)/M._kx,st.cy-(e.offsetY-cv.clientHeight/2)/st.k]);}};
  cv.onwheel=e=>{e.preventDefault();zoom(e.deltaY<0?1.25:.8,e.offsetX,e.offsetY);};
  cv._zoom=f=>zoom(f,cv.clientWidth/2,cv.clientHeight/2);cv._fit=all=>{mapFit(id,M,all?null:fitTo||items,cv.clientWidth,cv.clientHeight);const n=MV[id];st.cx=n.cx;st.cy=n.cy;st.k=n.k;MV[id]=st;draw();};}
const mapBox=(id,h)=>'<div class="mapwrap"><canvas id="'+id+'" class="mapcv" style="height:'+(h||"62vh")+'"></canvas><div class="mapbtn"><button data-act="mapz" data-id="'+id+'" data-v="in" aria-label="Zoom in">+</button><button data-act="mapz" data-id="'+id+'" data-v="out" aria-label="Zoom out">−</button><button data-act="mapz" data-id="'+id+'" data-v="fit">Households</button><button data-act="mapz" data-id="'+id+'" data-v="all">Whole area</button></div></div><p class="small muted">Map data '+mapCredit()+". Drag to move the map. Pinch, or use + and −, to zoom. Street names and landmarks appear as you zoom in"+(MAPS.cur&&(MAPS.cur.p||[]).length?": "+[...new Set(MAPS.cur.p.map(q=>q[0]))].sort((x,y)=>x-y).map(i=>PMARK[i]+" "+PLAB[i].toLowerCase()).join(", ")+".":".")+"</p>";
if(typeof document!=="undefined")document.addEventListener("click",e=>{const b=e.target.closest("button");if(!b||b.dataset.act!=="mapz")return;const cv=document.getElementById(b.dataset.id);if(!cv||!cv._zoom)return;const v=b.dataset.v;if(v==="in")cv._zoom(1.5);else if(v==="out")cv._zoom(1/1.5);else cv._fit(v==="all");});
const OVERPASS=["https://overpass-api.de/api/interpreter","https://overpass.private.coffee/api/interpreter","https://overpass.kumi.systems/api/interpreter","https://maps.mail.ru/osm/tools/overpass/api/interpreter"];
const MAPPIECE=350000;    // characters in one piece sent to the server
const MAPFEW=20;          // fewer buildings than this per km2: warn that coverage may be poor
const MAPPOI=['["amenity"~"^(place_of_worship|school|kindergarten|college|university|clinic|hospital|doctors|bank|marketplace|toilets|pharmacy|fuel|police|bus_station|taxi|drinking_water|water_point|community_centre|townhall|social_centre)$"]',
  '["shop"~"^(chemist|supermarket)$"]','["man_made"~"^(water_well|water_tap)$"]','["leisure"="stadium"]','["leisure"="pitch"]["sport"~"soccer|football"]','["tourism"~"^(hotel|guest_house|hostel|motel)$"]'];   // landmarks, as points or as outlines
const mapQueryFor=bb=>"[out:json][timeout:90];\n(\n  way[\"building\"]("+bb+");\n  way[\"highway\"]("+bb+");\n"+MAPPOI.map(f=>"  node"+f+"("+bb+");\n  way"+f+"("+bb+");\n").join("")+");\nout geom;";
const mapQuery=b=>mapQueryFor(b.join(","));
const mapMetaTxt=M=>M&&M.meta?"Chosen by "+esc(M.meta.by||"")+" on "+esc(new Date(M.meta.at).toLocaleString())+" ("+(M.meta.src==="file"?"from an uploaded file":"fetched from OpenStreetMap")+")":"The built-in map of "+MAPDEF.name+"";
function mapAreaCard(){const M=MAPS.cur;
  return '<div class="card"><h3>Census map area</h3>'+(M?"<p><b>"+(mapIsDefault()?"Built-in map: "+MAPDEF.name+"":"Map chosen for this project")+"</b></p><p class='small'>"+mapMetaTxt(M)+". About "+bboxKm2(M.bbox).toFixed(1)+" square kilometres, "+M.nb.toLocaleString()+" buildings and "+M.nr.toLocaleString()+" roads and paths, "+M.r.filter(r=>r[1]).length.toLocaleString()+" of them with a name, and "+(M.p||[]).length.toLocaleString()+" landmarks. Corners: "+M.bbox[0].toFixed(4)+", "+M.bbox[1].toFixed(4)+" to "+M.bbox[2].toFixed(4)+", "+M.bbox[3].toFixed(4)+".</p>":"")+
    '<div class="row"><button class="pri" data-act="maparea">Choose a new map area</button><a class="btn" href="docs/map-area-guide.pdf" target="_blank" rel="noopener">Instructions (PDF)</a></div>'+
    '<div class="row"><button data-act="mapfile">Upload a map file (GeoJSON)</button>'+(mapIsDefault()?"":'<button data-act="mapdefault">Restore default map</button>')+'</div><input type="file" id="mapfile" accept=".geojson,.json,application/json,application/geo+json" hidden>'+
    "<p class='small muted'>Only the Administrator can change the map area. The households already recorded, and their squares on the map, do not change. After a change, each tablet downloads the new map once, at its next sync: do that on Wi-Fi.</p></div>";}

/* choosing the rectangle: an online map (OpenStreetMap tiles, drawn with the Leaflet library kept in lib/).
   Leaflet is reached as window.L, because L alone is this app's own live-mode object (live.js). */
let LMAP=null;
function leafletLoad(cb){if(window.L)return cb();const c=document.createElement("link");c.rel="stylesheet";c.href="lib/leaflet.css";document.head.appendChild(c);
  const s=document.createElement("script");s.src="lib/leaflet.js";s.onload=cb;s.onerror=()=>{MAPUI.F.msg=["The map could not be opened. Check the internet connection and try again.","bad"];gRender();};document.head.appendChild(s);}
function vMapSel(){const F=MAPUI.F;let o='<button class="link" data-act="mapcancel">‹ Cancel</button><h1>Choose a new map area</h1>';
  if(F.step==="pick"){const a=F.box?bboxKm2(F.box):0,big=a>MAPMAX;
    o+='<div class="card"><p>1. Move and zoom the map until the whole project area is on the screen.<br>2. Tap <b>Draw the rectangle</b>, then drag from one corner of the project area to the opposite corner.<br>3. Tap <b>Fetch the map</b>.</p><div id="lmap" class="lmap"></div><p class="small muted">Map data '+mapCredit()+'. This step needs an internet connection.</p>'+
      '<div class="row"><button data-act="mapdraw" class="'+(F.draw?"pri":"")+'">'+(F.draw?"Now drag on the map…":"Draw the rectangle")+'</button><button data-act="mapscreen">Use the area now on the screen</button></div>'+
      '<div id="mapsize">'+mapSizeHtml(F)+"</div>"+(F.msg?'<div class="note '+F.msg[1]+'">'+esc(F.msg[0])+"</div>":"")+
      '<div class="row"><button class="pri tap" data-act="mapfetch"'+(F.box&&!big&&!F.busy?"":" disabled")+">"+(F.busy?"Fetching the map… this can take a minute":"Fetch the map")+"</button></div></div>"+'<div class="card"><h3>If the map service does not answer</h3><p class="small muted">Make the map file yourself on overpass-turbo.eu and upload it here. The instructions show each step. The button Copy the lines for overpass-turbo copies the lines that the instructions ask you to paste there.</p><div class="row"><button data-act="mapcopy">Copy the lines for overpass-turbo</button><a class="btn" href="docs/map-area-guide.pdf" target="_blank" rel="noopener">Instructions (PDF)</a><button data-act="mapfile">Upload a map file (GeoJSON)</button></div><input type="file" id="mapfile" accept=".geojson,.json,application/json,application/geo+json" hidden></div>';
    setTimeout(mapSelMount,0);}
  else if(F.step==="preview"){const M=F.M,a=bboxKm2(M.bbox),few=M.nb<MAPFEW*a||M.nb<50;
    o+='<div class="card"><h3>Preview</h3><div class="grid"><div class="card"><h3>Buildings found</h3><div class="big">'+M.nb.toLocaleString()+'</div></div><div class="card"><h3>Roads and paths found</h3><div class="big">'+M.nr.toLocaleString()+'</div><p class="small muted">'+M.r.filter(r=>r[1]).length.toLocaleString()+' with a name</p></div><div class="card"><h3>Landmarks found</h3><div class="big">'+(M.p||[]).length.toLocaleString()+'</div><p class="small muted">places of worship, schools, clinics, pharmacies, markets, banks, fuel and police stations, water points and other reference points</p></div><div class="card"><h3>Area</h3><div class="big">'+a.toFixed(1)+' km²</div></div><div class="card"><h3>Size for each tablet</h3><div class="big">'+(JSON.stringify(mapBare(M)).length/1048576).toFixed(1)+" MB</div></div></div>"+
      (few?'<div class="note warn"><b>Very few buildings were found.</b> OpenStreetMap may not have this area mapped well. Household squares will still appear in the right places, but with little background behind them. You can use this map, choose a different rectangle, or cancel.</div>':"")+
      (!M.nr?'<div class="note warn">No roads were found in this area.</div>':"")+mapBox("pmap","50vh")+
      (F.msg?'<div class="note '+F.msg[1]+'">'+esc(F.msg[0])+"</div>":"")+
      '<div class="row"><button class="pri tap" data-act="mapuse"'+(F.busy?" disabled":"")+">"+(F.busy?"Saving the map…":"Use this map")+'</button></div><div class="row"><button data-act="mapdl">Download this map file</button><button data-act="mapcancel">Cancel</button></div><p class="small muted">Download this map file saves the map as default.js. The app\'s maintainer can make it the built-in map by putting that file in the map folder.</p></div>';
    setTimeout(()=>mapMount("pmap",M,mapItems(),null,true),0);}
  return o;}
const mapSizeHtml=F=>{if(!F.box)return '<p class="small muted">No rectangle yet.</p>';const a=bboxKm2(F.box);
  return a>MAPMAX?'<div class="note bad"><b>This rectangle is too large: about '+a.toFixed(1)+" square kilometres.</b> The largest area that the map service and the tablets can handle is about "+MAPMAX+" square kilometres. Draw a smaller rectangle around the project area only.</div>":'<p><span class="chip good">Rectangle: about '+a.toFixed(1)+" square kilometres</span></p>";};
const mapBare=M=>({f:1,bbox:M.bbox,b:M.b,r:M.r,p:M.p||[],nb:M.nb,nr:M.nr,np:(M.p||[]).length,meta:M.meta,name:M.name});
function mapSelMount(){const el=document.getElementById("lmap"),F=MAPUI.F;if(!el||!F||F.step!=="pick")return;
  leafletLoad(()=>{if(!document.getElementById("lmap")||el._done)return;el._done=true;const b=(MAPS.cur||{}).bbox||MAPDEF.bbox;
    const m=LMAP=window.L.map(el,{zoomSnap:.5});window.L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:mapCredit()}).addTo(m);
    if(F.view)m.setView(F.view[0],F.view[1]);else m.fitBounds([[b[0],b[1]],[b[2],b[3]]]);
    const show=()=>{if(F.rect){m.removeLayer(F.rect);F.rect=null;}if(F.box)F.rect=window.L.rectangle([[F.box[0],F.box[1]],[F.box[2],F.box[3]]],{color:"#b3261e",weight:3,fillOpacity:.08}).addTo(m);const s=document.getElementById("mapsize");if(s)s.innerHTML=mapSizeHtml(F);
      const fb=document.querySelector('button[data-act="mapfetch"]');if(fb)fb.disabled=!(F.box&&bboxKm2(F.box)<=MAPMAX&&!F.busy);};
    F.rect=null;show();m.on("moveend",()=>{F.view=[m.getCenter(),m.getZoom()];});
    let a=null;const ll=e=>m.containerPointToLatLng(window.L.point(e.clientX-el.getBoundingClientRect().left,e.clientY-el.getBoundingClientRect().top));
    const setBox=(p,q)=>{F.box=[Math.min(p.lat,q.lat),Math.min(p.lng,q.lng),Math.max(p.lat,q.lat),Math.max(p.lng,q.lng)].map(x=>+x.toFixed(5));};
    el.addEventListener("pointerdown",e=>{if(!F.draw)return;e.preventDefault();e.stopPropagation();el.setPointerCapture(e.pointerId);a=ll(e);},true);
    el.addEventListener("pointermove",e=>{if(!F.draw||!a)return;e.preventDefault();e.stopPropagation();setBox(a,ll(e));show();},true);
    el.addEventListener("pointerup",e=>{if(!F.draw||!a)return;e.stopPropagation();const q=ll(e);if(Math.abs(q.lat-a.lat)>1e-5&&Math.abs(q.lng-a.lng)>1e-5)setBox(a,q);a=null;F.draw=false;F.msg=null;m.dragging.enable();gRender();},true);
    if(F.draw)m.dragging.disable();});}
async function mapFetch(){const F=MAPUI.F;if(!F.box||bboxKm2(F.box)>MAPMAX||F.busy)return;F.busy=true;F.msg=null;gRender();let raw=null,err="";const why=[];
  for(const url of OVERPASS){const host=url.split("/")[2];try{const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),120000);const r=await fetch(url,{method:"POST",body:"data="+encodeURIComponent(mapQuery(F.box)),headers:{"Content-Type":"application/x-www-form-urlencoded"},signal:ctl.signal});clearTimeout(t);
      if(!r.ok){err="busy";why.push(host+": reply "+r.status);continue;}const j=await r.json();if(j&&Array.isArray(j.elements)){raw=j;break;}err="busy";why.push(host+": unreadable reply");}catch(e){err=navigator.onLine===false?"offline":"busy";why.push(host+": "+(e&&e.name==="AbortError"?"no reply in 2 minutes":"could not connect"));}}
  if(!MAPUI.F||MAPUI.F!==F)return;F.busy=false;
  if(!raw){F.msg=[err==="offline"?"There is no internet connection. Connect and try again.":"The OpenStreetMap service did not answer. It is often busy. Wait a few minutes and tap Fetch the map again. If it still fails, use the card below: Instructions (PDF), then Upload a map file (GeoJSON)."+(why.length?" (Tried: "+why.join("; ")+".)":""),"bad"];return gRender();}
  mapPreview(raw,F.box,"overpass");}
function mapPreview(raw,box,src){const F=MAPUI.F;let M;try{M=mapTrim(raw,box);}catch(e){F.msg=[e.message==="empty"?"The file holds no buildings or roads.":"This is not a map file the app can read. Use a GeoJSON file exported from overpass-turbo.eu, as the Instructions (PDF) explain.","bad"];F.step=F.step||"pick";return gRender();}
  const a=bboxKm2(M.bbox);if(a>MAPMAX){F.msg=["This map covers about "+a.toFixed(1)+" square kilometres. The largest area that the tablets can handle is about "+MAPMAX+". Make a file for a smaller rectangle.","bad"];F.step="pick";return gRender();}
  if(!M.nb&&!M.nr){F.msg=["No buildings or roads were found in this area. Check that the rectangle is over the project area.","bad"];F.step="pick";return gRender();}
  M.meta={by:meW().name,byId:S.sess.id,at:new Date().toISOString(),src,km2:+a.toFixed(2)};M.name="Project map";F.M=M;F.step="preview";F.msg=null;LMAP=null;gRender();}
async function mapUse(){const F=MAPUI.F,M=F.M;if(S.sess.role!=="admin"||F.busy)return;const v="m"+Date.now();M.v=v;
  if(live()){F.busy=true;gRender();try{const txt=JSON.stringify(mapBare(M)),n=Math.ceil(txt.length/MAPPIECE);
      for(let i=0;i<n;i++){const r=await rpc("cbio_map_put",{p_token:S.auth.token,p_v:v,p_part:i,p_total:n,p_body:txt.slice(i*MAPPIECE,(i+1)*MAPPIECE),p_meta:Object.assign({nb:M.nb,nr:M.nr,bbox:M.bbox},M.meta)});if(!r||!r.ok)throw {code:(r&&r.error)||"server"};}}
    catch(e){F.busy=false;F.msg=[e.code==="offline"?"No connection. The map was not saved. Connect and tap Use this map again.":e.code==="server_404"?"The server is not ready for maps yet. Run server/setup.sql again in Supabase, then tap Use this map again.":"The map could not be saved on the server ("+(e.code||"error")+"). Try again.","bad"];return gRender();}}
  MAPS.cur=M;MAPS.v=v;IDB.set("map",mapBare(Object.assign({},M,{v})));delete MV.cmap;MAPUI.F=null;MAPUI.mode=null;UI.view="cmap";MAPUI.note=["The new map is in use."+(live()?" Each tablet will download it at its next sync. Ask the workers to sync on Wi-Fi.":" In example mode it is kept on this device only."),""];gRender();}
async function mapDefault(){if(S.sess.role!=="admin"||!confirm("Go back to the built-in map of "+MAPDEF.name+"? The households already recorded do not change."))return;
  if(live()){try{const r=await rpc("cbio_map_reset",{p_token:S.auth.token});if(!r||!r.ok)throw {code:"server"};}catch(e){MAPUI.note=["The default map could not be restored on the server. Check the connection and try again.","bad"];return gRender();}}
  MAPS.v="default";IDB.set("map",null);MAPS.cur=null;delete MV.cmap;mapLoad(()=>{MAPS.cur=MAPS.def;MAPUI.note=["The built-in map is in use again.",""];gRender();});}
/* each tablet: fetch the project's map when the server has a different one from the copy kept here */
async function mapSync(){if(!live()||!S.auth||!S.auth.token)return;let info;try{info=await rpc("cbio_map_info",{p_token:S.auth.token});}catch(e){return;}
  if(!info||!info.v||info.v===MAPS.v)return;
  if(info.v==="default"){MAPS.v="default";IDB.set("map",null);if(MAPS.cur&&MAPS.cur!==MAPS.def){MAPS.cur=MAPS.def||null;delete MV.cmap;}return;}
  try{let txt="";for(let i=0;i<info.parts;i++){const p=await rpc("cbio_map_get",{p_token:S.auth.token,p_v:info.v,p_part:i});if(typeof p!=="string")return;txt+=p;}
    const M=JSON.parse(txt);M.v=info.v;MAPS.cur=M;MAPS.v=info.v;IDB.set("map",mapBare(M));delete MV.cmap;if(UI.view==="cmap"&&!MAPUI.mode)gRender();}catch(e){}}
async function mapBoot(){try{const M=IDB.db?await IDB.get("map"):null;if(M&&M.b){MAPS.cur=M;MAPS.v=M.v||"local";}}catch(e){}}
document.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const A=b.dataset.act;if(!A||!A.startsWith("map")||A==="mapz")return;if(S.sess.role!=="admin")return;const F=MAPUI.F;
  if(A==="maparea"){MAPUI.F={step:"pick",box:null,draw:false,msg:null,busy:false};MAPUI.mode="mapsel";return gRender();}
  if(A==="mapcancel"){LMAP=null;MAPUI.F=null;MAPUI.mode=null;return gRender();}
  if(A==="mapdraw"&&F){F.draw=!F.draw;if(LMAP){if(F.draw)LMAP.dragging.disable();else LMAP.dragging.enable();}b.className=F.draw?"pri":"";b.textContent=F.draw?"Now drag on the map…":"Draw the rectangle";return;}
  if(A==="mapscreen"&&F&&LMAP){const q=LMAP.getBounds().pad(-.06);F.box=[q.getSouth(),q.getWest(),q.getNorth(),q.getEast()].map(x=>+x.toFixed(5));F.msg=null;return gRender();}
  if(A==="mapfetch")return mapFetch();
  if(A==="mapuse")return mapUse();
  if(A==="mapdefault")return mapDefault();
  if(A==="mapcopy"){const q=mapQueryFor("{{bbox}}"),done=ok=>{b.textContent=ok?"Copied":"Could not copy: use the lines in the Instructions (PDF)";};
    try{navigator.clipboard.writeText(q).then(()=>done(true),()=>done(false));}catch(x){done(false);}return;}
  if(A==="mapfile"){const i=$("#mapfile");if(i){i.value="";i.click();}return;}});
document.addEventListener("change",e=>{const el=e.target;if(el.id!=="mapfile"||!el.files||!el.files[0]||S.sess.role!=="admin")return;const f=el.files[0];
  if(f.size>80*1048576){MAPUI.note=["This file is too large ("+Math.round(f.size/1048576)+" MB). Make a file for a smaller area.","bad"];return gRender();}
  const rd=new FileReader();rd.onload=()=>{let raw;MAPUI.F={step:"pick",box:null,draw:false,msg:null,busy:false,file:true};MAPUI.mode="mapsel";try{raw=JSON.parse(rd.result);}catch(x){MAPUI.F.msg=["This file could not be read. It must be a GeoJSON file, as exported from overpass-turbo.eu.","bad"];return gRender();}mapPreview(raw,null,"file");};
  rd.onerror=()=>{MAPUI.note=["The file could not be read.","bad"];gRender();};rd.readAsText(f);});
const NGCOL=[["#0072B2","Blue"],["#D55E00","Red-orange"],["#009E73","Green"],["#CC79A7","Pink"],["#E69F00","Orange"],["#56B4E9","Sky blue"],["#7B3FA0","Purple"],["#222222","Black"]];
const NGNEAR=60;   // a new house this close (about metres) to a group's outline is taken to belong to it
const PLAN={};
function planReset(){for(const k in PLAN)delete PLAN[k];Object.assign(PLAN,{v:0,st:"none",cst:"none",by:"elig",n:0,o:null,g:[],a:{},mv:{},fx:{},log:[],asg:null,local:false});}
planReset();
const planBody=()=>({v:PLAN.v,st:PLAN.st,cst:PLAN.cst,by:PLAN.by,n:PLAN.n,o:PLAN.o,g:PLAN.g,a:PLAN.a,mv:PLAN.mv,fx:PLAN.fx,s:PLAN.s||1,log:PLAN.log.slice(-30)});
function planApply(b){planReset();if(!b||!b.g)return;Object.assign(PLAN,{v:b.v||0,st:b.st||"none",cst:b.cst||"none",by:b.by||"elig",n:b.n||0,o:b.o||null,g:b.g||[],a:b.a||{},mv:b.mv||{},fx:b.fx||{},s:b.s||1,log:b.log||[]});}
const ngIx=id=>PLAN.g.find(g=>g.id===id);
const ngOn=()=>PLAN.st==="fixed";
const ngHhs=()=>S.hh.filter(h=>h.cen&&h.cen.st==="done"&&h.cen.gps&&!(h.pend&&(h.pend.st==="no"||h.pend.adm||h.pend.to))&&!exDemo(h)&&!(PLAN.st==="none"&&bdOut(h)));
const ngOfH=h=>PLAN.asg?PLAN.asg[h.id]:h.ng;
function ngMem(){const m=new Map(PLAN.g.map(g=>[g.id,{hs:[],a:0}]));for(const h of S.hh){const e=m.get(ngOfH(h));if(e&&!(h.pend&&h.pend.st==="no")){e.hs.push(h);e.a+=n35(h);}}return m;}
const ngAdj=g=>[...new Set(g.nb.flat().filter(i=>i>=0))].map(i=>PLAN.g[i]).filter(Boolean);
const ngColOf=g=>g.ca&&PLAN.a[g.ca]?NGCOL[PLAN.a[g.ca].col%NGCOL.length][0]:null;
const ngLog=t=>{PLAN.log.push({t:Date.now(),by:meW().name||"",what:t});};
function delaunay(P){const n=P.length;let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const p of P){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1]);}
  const d=Math.max(x1-x0,y1-y0,1)*20,mx=(x0+x1)/2,my=(y0+y1)/2,Q=P.concat([[mx-d,my-d],[mx+d,my-d],[mx,my+d]]);
  const circ=(a,b,c)=>{const ax=Q[a][0],ay=Q[a][1],bx=Q[b][0]-ax,by=Q[b][1]-ay,cx=Q[c][0]-ax,cy=Q[c][1]-ay,D=2*(bx*cy-by*cx)||1e-9,ux=(cy*(bx*bx+by*by)-by*(cx*cx+cy*cy))/D,uy=(bx*(cx*cx+cy*cy)-cx*(bx*bx+by*by))/D;return [a,b,c,ux+ax,uy+ay,ux*ux+uy*uy];};
  let T=[circ(n,n+1,n+2)];const done=[],order=[...Array(n).keys()].sort((a,b)=>Q[a][0]-Q[b][0]||Q[a][1]-Q[b][1]);
  for(const i of order){const px=Q[i][0],py=Q[i][1],E=new Map(),keep=[];
    for(const t of T){const dx=px-t[3],dy=py-t[4];
      if(dx>0&&dx*dx>t[5]){done.push(t);continue;}
      if(dx*dx+dy*dy<t[5]){for(let e=0;e<3;e++){const a=t[e],b=t[(e+1)%3],k=a<b?a*65536+b:b*65536+a;E.set(k,E.has(k)?null:[a,b]);}}else keep.push(t);}
    for(const e of E.values())if(e)keep.push(circ(e[0],e[1],i));T=keep;}
  return done.concat(T).filter(t=>t[0]<n&&t[1]<n&&t[2]<n);}
/* one unit for each spot on the ground: households recorded at the same spot (one compound, one building) stay together */
function ngUnits(hs){const kx=Math.cos(PLAN.o[0]*Math.PI/180),U=new Map();
  for(const h of hs){const g=h.cen.gps,k=g.lat.toFixed(5)+","+g.lon.toFixed(5);let u=U.get(k);if(!u){u={x:(g.lon-PLAN.o[1])*1e5*kx,y:(g.lat-PLAN.o[0])*1e5,hs:[],a:0,w:0};U.set(k,u);}u.hs.push(h);u.a+=n35(h);}
  return [...U.values()];}
/* divide the units into k groups of neighbours with about equal weight, by cutting across the long direction again and again */
function ngSplit(us,k,R,jit,out){if(k<=1||us.length<=1){out.push(us);for(let i=1;i<k;i++)out.push([]);return;}
  let W=0,mx=0,my=0;for(const u of us){W+=u.w;mx+=u.w*u.x;my+=u.w*u.y;}mx/=W;my/=W;let sxx=0,syy=0,sxy=0;for(const u of us){const dx=u.x-mx,dy=u.y-my;sxx+=u.w*dx*dx;syy+=u.w*dy*dy;sxy+=u.w*dx*dy;}
  const ang=.5*Math.atan2(2*sxy,sxx-syy)+(jit?(R()-.5)*jit:0),ca=Math.cos(ang),sa=Math.sin(ang);
  us=us.slice().sort((a,b)=>(a.x*ca+a.y*sa)-(b.x*ca+b.y*sa)||a.x-b.x||a.y-b.y);
  const k1=Math.floor(k/2),target=W*k1/k;let acc=0,i=0;for(;i<us.length;i++){if(acc+us[i].w/2>=target)break;acc+=us[i].w;}
  i=clamp(i,Math.min(k1,us.length-1),Math.max(1,us.length-(k-k1)));
  ngSplit(us.slice(0,i),k1,R,jit,out);ngSplit(us.slice(i),k-k1,R,jit,out);}
/* outlines: each house's cell is the ground nearer to it than to any other house; a group's outline is the edge of its houses' cells.
   A band of extra points round the houses keeps the outer cells from running off into empty ground. */
function ngGeom(us,lab,ng){const kx=Math.cos(PLAN.o[0]*Math.PI/180),n=us.length,P=us.map((u,i)=>[u.x+((i*7919)%13-6)*.011,u.y+((i*104729)%11-5)*.013]);
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const p of P){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1]);}
  // houses in a town stand a few metres apart, and farm homesteads tens of metres: every distance below is scaled to how far apart these houses are
  let sc=1;if(n>3){const nn=[],st=Math.max(1,Math.floor(n/400));for(let i=0;i<n;i+=st){let b=1e9;for(let j=0;j<n;j++){if(j===i)continue;const d=Math.hypot(P[i][0]-P[j][0],P[i][1]-P[j][1]);if(d<b)b=d;}nn.push(b);}nn.sort((a,b)=>a-b);sc=Math.max(1,Math.min(12,nn[Math.floor(nn.length*.75)]/9));}
  PLAN.s=+sc.toFixed(2);
  const C=90*sc,grid=new Map();P.forEach((p,i)=>{const k=Math.floor(p[0]/C)+","+Math.floor(p[1]/C);(grid.get(k)||grid.set(k,[]).get(k)).push(i);});
  const near=(x,y)=>{let b=1e9;const gx=Math.floor(x/C),gy=Math.floor(y/C);for(let a=gx-1;a<=gx+1;a++)for(let c=gy-1;c<=gy+1;c++){const L=grid.get(a+","+c);if(L)for(const i of L){const d=Math.hypot(P[i][0]-x,P[i][1]-y);if(d<b)b=d;}}return b;};
  let q=0;for(let x=x0-115*sc;x<=x1+115*sc;x+=38*sc)for(let y=y0-115*sc;y<=y1+115*sc;y+=38*sc){q++;const jx=x+(q%7)*.9,jy=y+(q%5)*1.1,d=near(jx,jy);if(d>=42*sc&&d<=88*sc)P.push([jx,jy]);}
  const T=delaunay(P),E=new Map();
  T.forEach((t,ti)=>{for(let e=0;e<3;e++){const a=t[e],b=t[(e+1)%3],k=a<b?a*65536+b:b*65536+a;(E.get(k)||E.set(k,[a<b?a:b,a<b?b:a]).get(k)).push(ti);}});
  const segs=Array.from({length:ng},()=>[]),par=[...Array(n).keys()],find=i=>{while(par[i]!==i){par[i]=par[par[i]];i=par[i];}return i;};
  for(const e of E.values()){if(e.length<4)continue;const gi=e[0]<n?lab[e[0]]:-1,gj=e[1]<n?lab[e[1]]:-1;if(gi===gj){if(gi>=0)par[find(e[0])]=find(e[1]);continue;}
    if(gi>=0)segs[gi].push([e[2],e[3],gj]);if(gj>=0)segs[gj].push([e[2],e[3],gi]);}
  const out=[];
  for(let g=0;g<ng;g++){const at=new Map();segs[g].forEach((s,i)=>{for(const v of [s[0],s[1]])(at.get(v)||at.set(v,[]).get(v)).push(i);});
    const used=new Uint8Array(segs[g].length),rings=[],nbs=[];
    for(let s0=0;s0<segs[g].length;s0++){if(used[s0])continue;const vs=[],nb=[];let s=s0,v=segs[g][s0][0];
      for(let guard=0;guard<5000;guard++){used[s]=1;const sg=segs[g][s],to=sg[0]===v?sg[1]:sg[0];vs.push(v);nb.push(sg[2]);v=to;const nx=(at.get(v)||[]).find(i=>!used[i]);if(nx==null)break;s=nx;}
      if(vs.length<3)continue;
      let area=0;const pt=vs.map(t=>[T[t][3]/kx,T[t][4]]);for(let i=0;i<pt.length;i++){const a=pt[i],b=pt[(i+1)%pt.length];area+=a[0]*b[1]-b[0]*a[1];}
      if(area<0){pt.reverse();nb.reverse();nb.push(nb.shift());}   // anticlockwise, so that the inside is on the left of each edge
      rings.push(pt.flat().map(Math.round));nbs.push(nb);}
    out.push({ring:rings,nb:nbs,pc:0});}
  const roots=new Set();for(let i=0;i<n;i++){const r=find(i);if(!roots.has(r)){roots.add(r);out[lab[i]].pc++;}}   // how many separate pieces each group is in
  return out;}
function ngRebuild(){const hs=ngHhs().filter(h=>ngIx(ngOfH(h)));if(!hs.length)return;
  const us=ngUnits(hs),idx=new Map(PLAN.g.map((g,i)=>[g.id,i])),lab=us.map(u=>idx.get(ngOfH(u.hs[0]))),geo=ngGeom(us,lab,PLAN.g.length),kx=Math.cos(PLAN.o[0]*Math.PI/180);
  const sx=PLAN.g.map(()=>[0,0,0]);us.forEach((u,i)=>{const s=sx[lab[i]];s[0]+=u.x/kx*u.hs.length;s[1]+=u.y*u.hs.length;s[2]+=u.hs.length;});
  PLAN.g.forEach((g,i)=>{g.ring=geo[i].ring;g.nb=geo[i].nb;g.pc=geo[i].pc;g.c=sx[i][2]?[Math.round(sx[i][0]/sx[i][2]),Math.round(sx[i][1]/sx[i][2])]:[0,0];});}
function inRing(r,x,y){let c=false;for(let i=0,j=r.length-2;i<r.length;j=i,i+=2){const xi=r[i],yi=r[i+1],xj=r[j],yj=r[j+1];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c;}return c;}
function ngAt(x,y,near){for(const g of PLAN.g){let c=false;for(const r of g.ring||[])if(inRing(r,x,y))c=!c;if(c)return g;}
  if(!near)return null;let best=null,bd=near;for(const g of PLAN.g)for(const r of g.ring||[])for(let i=0;i<r.length;i+=2){const d=Math.hypot(r[i]-x,r[i+1]-y);if(d<bd){bd=d;best=g;}}return best;}
const ngAtLL=(lat,lon)=>PLAN.o&&ngOn()?ngAt((lon-PLAN.o[1])*1e5,(lat-PLAN.o[0])*1e5,NGNEAR*(PLAN.s||1)):null;
function ngSet1(k,by,seed){const hs=ngHhs();if(!hs.length)return "No household has a location yet.";
  let la=1e9,lo=1e9;for(const h of hs){la=Math.min(la,h.cen.gps.lat);lo=Math.min(lo,h.cen.gps.lon);}
  PLAN.oPrev=PLAN.o;PLAN.o=[+(la-.003).toFixed(5),+(lo-.003).toFixed(5)];PLAN.by=by;
  const us=ngUnits(hs);k=clamp(k,1,us.length);PLAN.n=k;for(const u of us)u.w=by==="hh"?u.hs.length:u.a+.05*u.hs.length;
  const parts=[];ngSplit(us,k,seed?rng(seed):null,seed?1.2:0,parts);
  // a new group that holds most of an old group's households keeps that group's number, Care Group Volunteer and Care Group area
  // (first, the group in which its Care Group Volunteer lives); groups left over are paired with the nearest old group, so that no Care Group Volunteer is left without a group
  const old=PLAN.g,pairs=[],kx=Math.cos(PLAN.o[0]*Math.PI/180),home={};for(const g of old){const p=g.pid&&by("w",g.pid);if(p)home[p.hhId]=g.id;}
  const cen=parts.map(p=>{let x=0,y=0,n=0;for(const u of p){x+=u.x/kx*u.hs.length;y+=u.y*u.hs.length;n+=u.hs.length;}return n?[x/n,y/n]:[0,0];});
  parts.forEach((p,i)=>{const c={};for(const u of p)for(const h of u.hs){if(h.ng)c[h.ng]=(c[h.ng]||0)+1;if(home[h.id])c[home[h.id]]=(c[home[h.id]]||0)+1000;}for(const id in c)pairs.push([c[id],i,id]);});
  pairs.sort((a,b)=>b[0]-a[0]);const got={},taken={};for(const [,i,id] of pairs){if(got[i]||taken[id]||!old.some(g=>g.id===id))continue;got[i]=id;taken[id]=1;}
  const o0=old.length&&old[0].c&&PLAN.oPrev?[(PLAN.oPrev[1]-PLAN.o[1])*1e5,(PLAN.oPrev[0]-PLAN.o[0])*1e5]:[0,0];
  for(let i=0;i<parts.length;i++){if(got[i])continue;let best=null,bd=1e12;for(const g of old){if(taken[g.id]||!g.c)continue;const d=Math.hypot(g.c[0]+o0[0]-cen[i][0],g.c[1]+o0[1]-cen[i][1]);if(d<bd){bd=d;best=g;}}if(best){got[i]=best.id;taken[best.id]=1;}}
  const nos=new Set(old.filter(g=>taken[g.id]).map(g=>g.no));let nx=1,ser=old.reduce((m,g)=>Math.max(m,+g.id.slice(1)||0),0);
  PLAN.g=parts.map((p,i)=>{const o=got[i]&&old.find(g=>g.id===got[i]);if(o)return Object.assign({},o,{ring:[],nb:[]});while(nos.has(nx))nx++;nos.add(nx);return {id:"n"+(++ser),no:nx,ring:[],nb:[],c:[0,0],ln:null,pid:null,name:"",sex:"",ca:null};});
  PLAN.asg={};parts.forEach((p,i)=>{for(const u of p)for(const h of u.hs)PLAN.asg[h.id]=PLAN.g[i].id;});
  PLAN.g.sort((a,b)=>a.no-b.no);PLAN.st="draft";PLAN.local=true;ngRebuild();return "";}
function ngSet(k,by,seed){let best=null,bs=1e9;const g0=PLAN.g,o0=PLAN.o;
  for(let t=0;t<10;t++){PLAN.g=g0;PLAN.o=o0;const sd=seed+t*(seed?104729:7919),err=ngSet1(k,by,sd);if(err){PLAN.g=g0;PLAN.o=o0;return err;}
    const sc=PLAN.g.reduce((x,g)=>x+(g.pc||1)-1,0);if(sc<bs){bs=sc;best=sd;}if(!sc)return "";}
  PLAN.g=g0;PLAN.o=o0;return ngSet1(k,by,best);}
/* which households would change Care Group Volunteer if the proposal were fixed now */
function ngEffect(){const mv=[];for(const h of S.hh){const g=ngIx(ngOfH(h));if(!g||!g.ln||h.chvId===g.ln)continue;mv.push([h,h.chvId,g.ln]);}return mv;}
const lnMoves=mv=>mv.filter(m=>(by("staff",m[1])||{}).role==="chv");
function effectTxt(all){const mv=lnMoves(all),fresh=all.length-mv.length,add=fresh?" "+fresh+" household"+(fresh===1?"":"s")+" not yet with a Care Group Volunteer will join the Care Group Volunteer of "+(fresh===1?"its":"their")+" group.":"";
  if(!mv.length)return "No household changes Care Group Volunteer."+add;const c={};for(const m of mv){const k=m[1]+"|"+m[2];c[k]=(c[k]||0)+1;}
  const rows=Object.entries(c).sort((a,b)=>b[1]-a[1]),nm=id=>esc((by("staff",id)||{}).name||"?");
  return "<b>"+mv.length+" household"+(mv.length===1?"":"s")+" will move to a different Care Group Volunteer</b>, with "+(mv.length===1?"its":"their")+" visit history and open referrals: "+rows.slice(0,8).map(([k,n])=>n+" from "+nm(k.split("|")[0])+" to "+nm(k.split("|")[1])).join("; ")+(rows.length>8?"; and "+(rows.length-8)+" more such moves":"")+"."+add;}
function ngMoveHh(h,lnId){if(h.chvId===lnId)return;h.chvId=lnId;PLAN.mv[h.id]=lnId;}
function ngFix(){const mv=ngEffect();for(const h of S.hh){const id=PLAN.asg[h.id];if(id&&h.ng!==id)h.ng=id;}for(const m of mv)ngMoveHh(m[0],m[2]);
  reown(mv.map(m=>m[0].id));PLAN.asg=null;PLAN.st="fixed";PLAN.fx.ng={t:Date.now(),by:meW().name};
  if(PLAN.g.some(g=>!g.ca)&&PLAN.cst==="fixed")PLAN.cst="draft";
  ngLog("Fixed "+PLAN.g.length+" Neighbor Groups"+(lnMoves(mv).length?"; "+lnMoves(mv).length+" household"+(lnMoves(mv).length===1?"":"s")+" moved to a different Care Group Volunteer":""));VIX=null;planSave();}

const ngLnts=()=>S.staff.filter(w=>w.role==="chw").sort((a,b)=>(a.cg||0)-(b.cg||0));
function ngSuggest(){const T=ngLnts();if(!T.length)return;const us=PLAN.g.map(g=>({x:g.c[0],y:g.c[1],w:1,g}));let parts=null,bs=1e9;
  for(let t=0;t<40&&bs;t++){const ps=[];ngSplit(us,T.length,t?rng(t*7919):null,t?1.4:0,ps);let sc=0;
    for(const p of ps){if(p.length<2)continue;const ids=new Set(p.map(u=>u.g.id)),seen=new Set([p[0].g.id]),q=[p[0].g];while(q.length){for(const o of ngAdj(q.pop()))if(ids.has(o.id)&&!seen.has(o.id)){seen.add(o.id);q.push(o);}}sc+=p.length-seen.size;}
    if(sc<bs){bs=sc;parts=ps;}}
  // an area goes to the Trainer who already has most of its Care Group Volunteers
  const pairs=[];parts.forEach((p,i)=>{const c={};for(const u of p){const t=u.g.ca||(by("staff",u.g.ln)||{}).chwId;if(t)c[t]=(c[t]||0)+1;}for(const t in c)pairs.push([c[t],i,t]);});
  pairs.sort((a,b)=>b[0]-a[0]);const got={},taken={};for(const [,i,t] of pairs){if(got[i]!=null||taken[t]||!T.some(w=>w.id===t))continue;got[i]=t;taken[t]=1;}
  const free=T.filter(w=>!taken[w.id]);parts.forEach((p,i)=>{if(got[i]==null)got[i]=free.shift().id;for(const u of p)u.g.ca=got[i];});
  const usedCol=new Set();for(const w of T){let a=PLAN.a[w.id];if(!a||usedCol.has(a.col)){let c=0;while(usedCol.has(c)&&c<NGCOL.length-1)c++;a=PLAN.a[w.id]={col:c};}usedCol.add(a.col);}
  PLAN.local=true;}
function ngJoined(lnt){const gs=PLAN.g.filter(g=>g.ca===lnt);if(gs.length<2)return true;const seen=new Set([gs[0].id]),q=[gs[0]];while(q.length){for(const o of ngAdj(q.pop()))if(o.ca===lnt&&!seen.has(o.id)){seen.add(o.id);q.push(o);}}return seen.size===gs.length;}
const ngEffectCa=()=>PLAN.g.filter(g=>g.ln&&by("staff",g.ln)&&g.ca&&by("staff",g.ln).chwId!==g.ca);
const hexA=(h,a)=>"rgba("+parseInt(h.slice(1,3),16)+","+parseInt(h.slice(3,5),16)+","+parseInt(h.slice(5,7),16)+","+a+")";
function ngDraw(c,X,Y,k,M,ov,W,H,labels){const ox=(PLAN.o[1]-M.bbox[1])*1e5,oy=(PLAN.o[0]-M.bbox[0])*1e5,FT="system-ui,sans-serif";
  const path=g=>{c.beginPath();for(const r of g.ring){for(let i=0;i<r.length;i+=2){const x=X(r[i]+ox),y=Y(r[i+1]+oy);i?c.lineTo(x,y):c.moveTo(x,y);}c.closePath();}};
  const text=(t,x,y,font,col)=>{c.font=font;c.textAlign="center";c.textBaseline="middle";c.lineWidth=4;c.lineJoin="round";c.strokeStyle="rgba(255,255,255,.92)";c.strokeText(t,x,y);c.fillStyle=col;c.fillText(t,x,y);c.textAlign="left";c.textBaseline="alphabetic";};
  if(labels){if(k>=.5||ov.own||!PLAN.g.some(g=>g.ca))for(const g of ov.g){const x=X(g.c[0]+ox),y=Y(g.c[1]+oy);if(x<-40||x>W+40||y<-20||y>H+20)continue;
      text((k>=2.2?"Neighbor Group ":k>=.3?"NG ":"")+g.no,x,y-(k>=1.3&&g.name?8:0),"700 "+(k>=.3?12:10)+"px "+FT,"#1b1b1b");if(k>=1.3&&g.name)text(g.name,x,y+7,"600 11px "+FT,"#333");}
    else if(k>=.1){const A={};for(const g of ov.g){if(!g.ca)continue;const a=A[g.ca]=A[g.ca]||[0,0,0];a[0]+=g.c[0];a[1]+=g.c[1];a[2]++;}
      for(const id in A){const a=A[id],t=by("staff",id);text("Care Group "+((t&&t.cg)||""),X(a[0]/a[2]+ox),Y(a[1]/a[2]+oy),"800 15px "+FT,NGCOL[PLAN.a[id].col%NGCOL.length][0]);}}
    return;}
  // trimmed to the boundary of the project area once it is closed, so that an area drawn around households near the edge does not reach outside it
  const bcl=typeof bdClosed==="function"?bdClosed():[];if(bcl.length){c.save();c.beginPath();for(const a of bcl){a.p.forEach((q,i)=>{const x=X((q[1]-M.bbox[1])*1e5),y=Y((q[0]-M.bbox[0])*1e5);i?c.lineTo(x,y):c.moveTo(x,y);});c.closePath();}c.clip();}
  for(const g of ov.g){const col=ngColOf(g),sel=ov.sel&&ov.sel.has(g.id);path(g);
    c.fillStyle=sel?"rgba(20,20,20,.34)":col?hexA(col,ov.own?.07:.13):"hsla("+(g.no*67%360)+",65%,50%,.16)";c.fill("evenodd");}
  if(k>=.16){c.lineWidth=1;c.strokeStyle="rgba(30,30,30,.6)";c.setLineDash([5,3]);for(const g of ov.g){path(g);c.stroke();}c.setLineDash([]);}
  // the edge of each Care Group area, drawn just inside the area in its own colour
  c.lineCap="round";for(const g of ov.g){const col=ngColOf(g);if(!col&&!ov.own)continue;c.strokeStyle=col||"#333";c.lineWidth=k<.3?2.5:3.5;c.beginPath();
    g.ring.forEach((r,ri)=>{const nb=g.nb[ri],n=r.length/2;for(let i=0;i<n;i++){const o=nb[i]>=0?PLAN.g[nb[i]]:null;if(!ov.own&&o&&o.ca===g.ca)continue;
      const j=(i+1)%n,x1=r[2*i],y1=r[2*i+1],x2=r[2*j],y2=r[2*j+1],dx=x2-x1,dy=y2-y1,d=Math.hypot(dx,dy)||1,nx=-dy/d*2,ny=dx/d*2;
      c.moveTo(X(x1+ox)+nx,Y(y1+oy)-ny);c.lineTo(X(x2+ox)+nx,Y(y2+oy)-ny);}});c.stroke();}if(bcl.length)c.restore();}
