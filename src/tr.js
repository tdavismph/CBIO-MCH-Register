/* ---------- Translations (build 0.28) ----------
   A Translator or the Administrator corrects Kiswahili and writes other languages on the Translations tab.
   Two sets of text can be translated, each with its own On/Off switch for each language:
     U: buttons, menus and the questions of the forms (the words that t() looks up; the keys of SW)
     P: the counselling pages
   What is entered is kept on the server, one row for each programme (cbio_tr_set / cbio_tr_get), and on the tablet in S.trs.
   S.trs[key] = {v, langs:{code:{name, onu, onp, rev, revby, revat, d:{english:[text, who, date]}}}, pend:{code:{lines, flags}}} */
const TRBUILT={sw:{name:"Kiswahili",d:SW,onp:true},kri:{name:"Krio",d:KRI,onp:true,opt:true}};   // onp: the counselling pages are On until someone switches them Off
const trKey=()=>S.pid||"_";
const trRow=()=>{S.trs=S.trs||{};return S.trs[trKey()]||(S.trs[trKey()]={v:"",langs:{},pend:{}});};
const trLg=l=>{const R=trRow();return R.langs[l]||(R.langs[l]={d:{}});};
const trD=l=>{const g=trLg(l);return g.d||(g.d={});};
const trOv=(l,s)=>{const x=trD(l)[s];return x&&x[0]?x:null;};
const trBase=(l,s)=>(TRBUILT[l]&&TRBUILT[l].d[s])||null;
const trTxt=(l,s)=>{const x=trOv(l,s);return x?x[0]:trBase(l,s);};
const trOnU=l=>{const v=trLg(l).onu;return v===undefined?!!TRBUILT[l]:!!v;};
const trOnP=l=>{const v=trLg(l).onp;return v===undefined?!!(TRBUILT[l]&&TRBUILT[l].onp):!!v;};
const trRev=l=>!!trLg(l).rev;
const trCan=()=>!!S.sess&&(S.sess.role==="admin"||S.sess.role==="tr");
const trWho=()=>(S.auth&&S.auth.worker&&S.auth.worker.name)||(S.sess&&S.sess.role==="tr"?"Translator":"Administrator");
/* the languages a programme can show: the built-in ones it allows, and those a Translator has added */
function trCodes(){const cp=typeof curProg==="function"?curProg():null,okL=cp&&cp.langs,out=Object.keys(TRBUILT).filter(k=>okL?okL.includes(k):!TRBUILT[k].opt);   // opt: offered only to a programme that lists the language
  const has=out.map(k=>TRBUILT[k].name.toLowerCase());   // a language added by hand under the name of a built-in one gives way to the built-in one
  for(const k in trRow().langs)if(!out.includes(k)&&trRow().langs[k].name&&!has.includes(trRow().langs[k].name.toLowerCase()))out.push(k);return out;}
const trName=l=>l==="en"?"English":(TRBUILT[l]&&TRBUILT[l].name)||trLg(l).name||l;
const trShown=l=>l==="en"||(trCodes().includes(l)&&(trOnU(l)||trOnP(l)||trCan()));
/* the header list of languages */
function trLangList(){const cp=typeof curProg==="function"?curProg():null;if(S.sess&&S.sess.role==="igha")return ["en"];return ["en"].concat(trCodes().filter(trShown));}
/* looked up by t(): buttons, menus and forms */
function trU(s){if(lang==="en")return null;return (trOnU(lang)||trCan())?trTxt(lang,s):null;}
/* counselling pages: the translated text, with the English in small letters under it */
const trP=s=>(lang!=="en"&&(trOnP(lang)||trCan())&&trTxt(lang,s))||null;
const pT=s=>{const x=trP(s);return x?esc(x)+'<span class="pen">'+esc(s)+"</span>":esc(s);};
const pT1=s=>trP(s)||s;
const trChip=()=>lang!=="en"&&(trOnP(lang)||trCan())&&TRPSTR().some(x=>trTxt(lang,x.s))?'<p><span class="chip '+(trRev(lang)?"good":"warn")+'">'+esc(trName(lang))+(trRev(lang)?"":": draft translation, not yet reviewed by a native speaker")+(trOnP(lang)?"":" · turned off: only the Translator and the Administrator see it")+"</span></p>":"";
/* the lines that can be translated */
const TRCOMMON=["What do you see in this picture?","Then explain","Ask for a commitment","Ask what could make this difficult, and help the family to find a way. Praise what they already do well.","Counselling pages","Pregnancy","Newborn","Child","Household"];
function TRPSTR(){const out=[],seen=new Set(),add=(s,pg,kind)=>{if(!seen.has(s)){seen.add(s);out.push({s,pg,kind});}};
  TRCOMMON.forEach(s=>add(s,"_common","Words used on every page"));
  for(const c of CPAGES){add(c.title,c.id,"Page title");add(c.ask,c.id,"Question to ask");c.msgs.forEach(m=>add(m,c.id,"Message"));add(c.commit,c.id,"Commitment to ask for");}
  return out;}
const TRUSTR=()=>{const U=Object.keys(SW).map((s,i)=>({s,pg:"_u"+Math.floor(i/25),kind:"Button, menu or question"})),seen=new Set(U.map(x=>x.s));
  if(S.cfg&&S.cfg.pulse)for(const z of S.cfg.pulse.list||[])[[z.q,"Pulse survey question"],...z.opts.map(o=>[o,"Pulse survey answer"])].concat([[PZNA,"Pulse survey answer"],["A question from the project. Read it and the answers aloud as they are written, and do not suggest an answer.","Pulse survey instruction"]]).forEach(([s,kind])=>{if(!seen.has(s)){seen.add(s);U.push({s,pg:"_pz",kind});}});
  return U;};
const trAll=()=>TRUSTR().concat(TRPSTR());
const trCount=(l,list)=>list.filter(x=>trTxt(l,x.s)).length;
/* storing and sending */
function trPend(l){const R=trRow();R.pend=R.pend||{};return R.pend[l]||(R.pend[l]={lines:{},flags:{}});}
function trEdit(l,s,txt){txt=String(txt||"").replace(/\s+/g," ").trim().slice(0,2000);const base=trBase(l,s)||"";
  if(!txt||txt===base){delete trD(l)[s];txt="";}else trD(l)[s]=[txt,trWho(),TODAY];
  if(live())trPend(l).lines[s]=txt;save();trPush();}
function trFlag(l,f,v){const g=trLg(l);g[f]=v;if(f==="rev"){g.revby=trWho();g.revat=TODAY;}if(live())trPend(l).flags[f]=v;save();trPush();}
let trBusy=false,trMsg=null;
async function trPush(){if(!live()||!S.auth||!S.auth.token||trBusy)return;trBusy=true;const R=trRow();R.pend=R.pend||{};
  try{for(const l of Object.keys(R.pend)){const P=R.pend[l];if(!Object.keys(P.lines).length&&!Object.keys(P.flags).length){delete R.pend[l];continue;}
      const sent={lines:Object.assign({},P.lines),flags:Object.assign({},P.flags)};
      const r=await rpc("cbio_tr_set",{p_token:S.auth.token,p_lang:l,p_lines:sent.lines,p_flags:sent.flags});
      if(r&&r.ok){for(const k in sent.lines)if(P.lines[k]===sent.lines[k])delete P.lines[k];for(const k in sent.flags)if(P.flags[k]===sent.flags[k])delete P.flags[k];
        if(!Object.keys(P.lines).length&&!Object.keys(P.flags).length)delete R.pend[l];
        if(r.body&&!Object.keys(R.pend).length){R.langs=r.body.langs||{};R.v=r.body.v||"";}trMsg=null;}
      else{trMsg=[r&&r.error==="not_allowed"?"Only a Translator or the Administrator may change the translations. Your change was not kept on the server.":"The server did not accept the change ("+((r&&r.error)||"no answer")+").","bad"];if(r&&r.error==="not_allowed")delete R.pend[l];break;}}
    save();}
  catch(e){trMsg=[e.code==="offline"?"Saved on this tablet. It will reach the other tablets when this one has a connection to the internet.":"The server could not store the change. Has update-0.28.sql been run in Supabase?",e.code==="offline"?"warn":"bad"];}
  trBusy=false;trNote();}
async function trSync(){if(!live()||!S.auth||!S.auth.token)return;const R=trRow();if(Object.keys(R.pend||{}).length)await trPush();if(Object.keys(R.pend||{}).length)return;
  try{const b=await rpc("cbio_tr_get",{p_token:S.auth.token});if(b&&b.langs&&String(b.v||"")!==String(R.v||"")){R.langs=b.langs;R.v=b.v||"";save();
      const ae=document.activeElement;if(!(ae&&ae.dataset&&ae.dataset.trline))render();}}catch(e){}}
function trNote(){const el=document.getElementById("trnote");if(!el)return;const n=Object.values(trRow().pend||{}).reduce((a,P)=>a+Object.keys(P.lines).length+Object.keys(P.flags).length,0);
  el.className="note "+(trMsg?trMsg[1]:n?"warn":"good");el.textContent=trMsg?trMsg[0]:!live()?"Example mode: changes stay on this device, and nothing is sent to a server.":n?n+" change"+(n===1?"":"s")+" waiting to be sent.":"Every change is saved on the server. The other tablets receive it at their next sync.";}
/* the Translations tab */
const TRUI={l:null,set:"u",pg:null,miss:false};
function vTrans(){if(!trCan())return "<h1>Translations</h1><p class='muted'>Only a Translator or the Administrator can open this page.</p>";
  const codes=trCodes(),U=TRUSTR(),P=TRPSTR();if(!codes.includes(TRUI.l))TRUI.l=codes[0]||null;const l=TRUI.l;
  let o="<h1>Translations</h1><p class='muted'>The Register can be shown in other languages. Correct a line or write a new one here. The workers see the result after their tablets next sync.</p>"+'<div id="trnote" class="note"></div>'+
    '<div class="card"><h3>Language</h3>'+(codes.length?'<div class="seg">'+codes.map(c=>'<button data-trl="'+esc(c)+'" class="'+(c===l?"on":"")+'">'+esc(trName(c))+'<span class="pen">'+trCount(c,U)+" of "+U.length+" · "+trCount(c,P)+" of "+P.length+"</span></button>").join("")+"</div>":"<p class='muted'>No language yet. Add one below.</p>")+
      (codes.length?'<p class="small muted">Under each name: lines done for buttons, menus and forms, then for the counselling pages.</p>':"")+'<div class="row"><input id="trnew" class="grow" placeholder="Name of a new language, for example Dholuo" maxlength="40"><button data-tradd="1">Add a language</button></div>'+
      (l&&!TRBUILT[l]&&!live()?'<p style="margin-top:10px"><button data-trdel="1">Remove '+esc(trName(l))+'</button> <span class="small muted">Removes this language and every line written for it.</span></p>':"")+"</div>";
  if(!l){setTimeout(trNote,0);return o;}
  const nm=esc(trName(l)),sw=(flag,on)=>'<div class="seg"><button data-trflag="'+flag+'" data-v="1" class="'+(on?"on":"")+'">On</button><button data-trflag="'+flag+'" data-v="0" class="'+(on?"":"on")+'">Off</button></div>',dU=trCount(l,U),dP=trCount(l,P);
  o+='<div class="card"><h3>What is shown in '+nm+"</h3>"+
    '<div class="q"><label class="t">Buttons, menus and the questions of the forms ('+U.length+" lines)</label>"+sw("onu",trOnU(l))+'<p class="small muted">'+(trOnU(l)?"On: every worker can choose "+nm+"."+(dU<U.length?" "+(U.length-dU)+" lines have no "+nm+" yet and appear in English.":""):"Off: the workers see these in English. You and the Administrator still see your "+nm+" when you choose it, to check your work.")+"</p></div>"+
    '<div class="q"><label class="t">Counselling pages ('+P.length+" lines)</label>"+sw("onp",trOnP(l))+'<p class="small muted">'+(trOnP(l)?"On: the counselling pages are shown in "+nm+", with the English in small letters under each line."+(dP<P.length?" "+(P.length-dP)+" lines have no "+nm+" yet and appear in English.":""):"Off: the workers see the counselling pages in English.")+"</p></div>"+
    '<div class="q"><label class="t">Has a person who speaks '+nm+' from childhood reviewed every line?</label><div class="seg"><button data-trflag="rev" data-v="1" class="'+(trRev(l)?"on":"")+'">Yes, reviewed</button><button data-trflag="rev" data-v="0" class="'+(trRev(l)?"":"on")+'">Not yet</button></div><p class="small muted">'+(trRev(l)?"Marked as reviewed"+(trLg(l).revby?" by "+esc(trLg(l).revby):"")+". The counselling pages no longer carry the label \"draft\".":"Not yet: the counselling pages carry the label \"draft translation, not yet reviewed by a native speaker\".")+"</p></div>"+
    '<p class="small muted">Reports, the Model and Indicators pages, the census form and the administrator\'s pages are not yet available for translation. They stay in English.</p></div>';
  const list=TRUI.set==="u"?U:P,pgs=[...new Set(list.map(x=>x.pg))];if(!pgs.includes(TRUI.pg))TRUI.pg=pgs[0];
  const title=k=>k==="_common"?"Words used on every page":k==="_pz"?"Pulse survey questions":k[0]==="_"?"Lines "+(+k.slice(2)*25+1)+" to "+Math.min(U.filter(x=>x.pg!=="_pz").length,(+k.slice(2)+1)*25):cpGet(k).title,miss=k=>list.filter(x=>x.pg===k&&!trTxt(l,x.s)).length,i=pgs.indexOf(TRUI.pg);
  const rows=list.filter(x=>x.pg===TRUI.pg&&(!TRUI.miss||!trTxt(l,x.s))),nav='<button data-trgo="'+(pgs[i-1]||"")+'"'+(i>0?"":" disabled")+'>‹ Previous</button><button class="pri" data-trgo="'+(pgs[i+1]||"")+'"'+(i<pgs.length-1?"":" disabled")+">Next ›</button>";
  o+='<div class="card"><h3>Text to translate</h3><div class="seg"><button data-trset="u" class="'+(TRUI.set==="u"?"on":"")+'">Buttons, menus and forms</button><button data-trset="p" class="'+(TRUI.set==="p"?"on":"")+'">Counselling pages</button></div>'+
    '<div class="row" style="margin-top:10px"><select data-trp class="grow">'+pgs.map(k=>'<option value="'+k+'"'+(k===TRUI.pg?" selected":"")+">"+esc(title(k))+(miss(k)?" · "+miss(k)+" to do":"")+"</option>").join("")+"</select>"+nav+"</div>"+
    '<div class="row"><button data-trmiss="'+(TRUI.miss?0:1)+'">'+(TRUI.miss?"Showing only the lines with no "+nm+": show every line":"Show only the lines with no "+nm)+"</button></div>"+
    '<p class="small muted">A change is saved when you leave the box. Keep numbers and short forms such as ORS, MUAC, CHW, HIV and PIN as they are. Say what the English says: do not add advice and do not leave any out.</p></div>';
  if(!rows.length)o+="<div class='card'><p class='muted'>"+(TRUI.miss?"Every line here has a "+nm+" text.":"No lines here.")+"</p></div>";
  const all=trAll();rows.forEach(x=>{const j=all.findIndex(y=>y.s===x.s&&y.pg===x.pg);o+='<div class="card trline"><h3>'+x.kind+'</h3><p style="font-size:17px;margin:4px 0 8px"><b>'+esc(x.s)+'</b></p><textarea data-trline="'+j+'" rows="'+Math.max(1,Math.ceil(x.s.length/55))+'" placeholder="'+nm+'" autocapitalize="sentences" spellcheck="false">'+esc(trTxt(l,x.s)||"")+'</textarea><p class="small muted" id="trs'+j+'">'+trStat(l,x.s,j)+"</p></div>";});
  if(rows.length>3)o+='<div class="row">'+nav+"</div>";
  setTimeout(trNote,0);return o;}
function trStat(l,s,j){const x=trOv(l,s),b=trBase(l,s);
  return x?"Changed by "+esc(x[1]||"")+(x[2]?" on "+esc(x[2]):"")+"."+(b?' <button class="link" data-trrestore="'+j+'">Restore the built-in text</button>':""):b?"Built-in text. Correct it if needed.":"No "+esc(trName(l))+" text yet. The workers see this line in English.";}
if(typeof document!=="undefined"){
  document.addEventListener("change",e=>{const el=e.target,d=el.dataset||{};
    if(d.trline!=null&&trCan()){const x=trAll()[+d.trline];if(!x)return;trEdit(TRUI.l,x.s,el.value);const v=trTxt(TRUI.l,x.s)||"";if(el.value.trim()!==v)el.value=v;const st=document.getElementById("trs"+d.trline);if(st)st.innerHTML=trStat(TRUI.l,x.s,+d.trline);trNote();}
    if("trp" in d){TRUI.pg=el.value;render();}});
  document.addEventListener("click",e=>{const el=e.target.closest("[data-trl],[data-trflag],[data-trgo],[data-trmiss],[data-trrestore],[data-trset],[data-tradd],[data-trdel]");if(!el||!trCan())return;const d=el.dataset,y=window.scrollY,again=()=>{render();window.scrollTo(0,y);};
    if(d.trl){TRUI.l=d.trl;return again();}
    if(d.trflag){trFlag(TRUI.l,d.trflag,d.v==="1");return again();}
    if(d.trset){TRUI.set=d.trset;TRUI.pg=null;return again();}
    if("trgo" in d&&d.trgo){TRUI.pg=d.trgo;render();const c=document.querySelector(".trline");if(c)c.scrollIntoView({block:"start"});return;}
    if(d.trmiss){TRUI.miss=d.trmiss==="1";return again();}
    if(d.trrestore){const x=trAll()[+d.trrestore];if(x){trEdit(TRUI.l,x.s,"");again();}return;}
    if(d.trdel){const c=TRUI.l;if(!c||TRBUILT[c]||live()||!confirm("Remove "+trName(c)+" and every line written for it?"))return;delete trRow().langs[c];delete trRow().pend[c];if(lang===c){lang="en";S.lang="en";}TRUI.l=null;save();return again();}
    if(d.tradd){const nm=(document.getElementById("trnew").value||"").replace(/\s+/g," ").trim().slice(0,40);if(nm.length<2){trMsg=["Type the name of the new language in the box first.","warn"];return again();}
      const code="x_"+nm.toLowerCase().replace(/[^a-z]/g,"").slice(0,12);if(code.length<4||trCodes().includes(code)||Object.values(TRBUILT).some(b=>b.name.toLowerCase()===nm.toLowerCase())){trMsg=["That language is already in the list.","warn"];return again();}
      trLg(code).name=nm;trLg(code).onu=false;trLg(code).onp=false;if(live()){Object.assign(trPend(code).flags,{name:nm,onu:false,onp:false});}save();trPush();TRUI.l=code;return again();}});}
