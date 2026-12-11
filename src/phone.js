/* ---------- Phone number, and consent to receive messages (build 0.42) ----------
   Asked of the mother or caregiver when the household agrees to the census ("Yes"), and again at the first home visit of a household that has
   nothing on record. Two separate answers: (1) a phone number, with her permission to record it, and whose phone it is; (2) whether she agrees to
   receive occasional messages from the project (text or recorded voice) and, if so, whether the messages may mention the pregnancy or the
   child's health, or must stay general because others may read them.
   The number is kept on the household record as hh.ph = {st:"own"|"sh"|"none"|"dec", n:"+254…", d, by}.
   The message answer is a consent line in hh.con: {k:"msg", a:"y"|"n", hl:"h"|"g", d, t, by}, so that its history is kept with the other consent answers.
   Nothing is sent yet: this build only records the answers. A household that declined or stopped visits keeps no number on the tablets of the
   volunteer and the CHW, because the server sends them the name, place and consent lines only (server/update-0.37.sql).
   window.PHASK=false turns the questions off (used by the training lessons written before this build). */
const PHST={own:"Her own phone",sh:"Shared phone (husband, family or neighbour)",none:"No phone",dec:"Prefers not to give a number"};
const MSGA={y:"Yes, send messages",n:"No messages"};
const MSGH={h:"Messages may mention the pregnancy or the child's health",g:"Keep messages general"};
const PHPREF={t:"Text message",v:"Phone call",e:"Either"};   // build 0.43: how she prefers to be contacted, and in which language
const PHLANG={Kenya:["English","Kiswahili","Ekegusii","Other"],Ghana:["English","Twi","Ga","Ewe","Hausa","Other"],"Sierra Leone":["English","Krio","Mende","Other"]};
const phLangs=()=>PHLANG[(S.cfg&&S.cfg.country)||"Kenya"]||PHLANG.Kenya;
const PHRULES={Kenya:{cc:"254",n:9,ex:"0712 345 678",txt:"A Kenya mobile number has 10 digits and starts with 07 or 01, for example 0712 345 678."},
  Ghana:{cc:"233",n:9,ex:"024 123 4567",txt:"A Ghana mobile number has 10 digits and starts with 0, for example 024 123 4567."},
  "Sierra Leone":{cc:"232",n:8,ex:"076 123 456",txt:"A Sierra Leone mobile number has 9 digits and starts with 0, for example 076 123 456."}};
const phRule=()=>PHRULES[(S.cfg&&S.cfg.country)||"Kenya"]||PHRULES.Kenya;
/* build 0.44: Settings switches, per programme. S.cfg.phone: ask for phone numbers (on unless switched off). S.cfg.contact: the Contact page,
   and with it the questions about messages, contact preference and language (on unless switched off). */
const phCfg=()=>!(S.cfg&&S.cfg.phone===false);                // the Settings switch alone
const phOn=()=>window.PHASK!==false&&phCfg();                  // the questions (PHASK=false: older training lessons)
const ctOn=()=>phCfg()&&!(S.cfg&&S.cfg.contact===false);
/* a number typed in any usual way (spaces, dashes, 0…, country code…, +country code…) is kept as +country code and the subscriber digits */
function phNorm(s){const t=String(s||"").replace(/[\s\-().]/g,"");if(!t)return null;const R=phRule();
  const m=t.match(new RegExp("^\\+?"+R.cc+"(\\d{"+R.n+"})$"))||t.match(new RegExp("^0(\\d{"+R.n+"})$"));return m?"+"+R.cc+m[1]:null;}
const phShow=n=>{if(!n)return "";const c=Object.values(PHRULES).find(R=>n.startsWith("+"+R.cc));if(!c)return n;const s="0"+n.slice(c.cc.length+1);return s.length===10?s.slice(0,4)+" "+s.slice(4,7)+" "+s.slice(7):s.slice(0,3)+" "+s.slice(3,6)+" "+s.slice(6);};
function msgState(h){let m=null;for(const e of (h&&h.con)||[])if(e.k==="msg")m=e;return m;}
const phHas=h=>!!(h&&h.ph&&h.ph.st);
/* may the project send this household a message now? A number, a Yes to messages, and still in contact (not declined, not stopped) */
function msgOk(h){const m=msgState(h),s=h&&h.con?conState(h):null;return !!(h&&h.ph&&h.ph.n&&m&&m.a==="y"&&(!s||(s.contact&&!s.stop)));}
const phTxt=h=>{if(!phHas(h))return t("Not asked yet");const x=h.ph;return x.n?phShow(x.n)+" ("+t(x.st==="sh"?"shared":"her own")+(x.pref?", "+t("prefers")+" "+t(PHPREF[x.pref]).toLowerCase():"")+(x.lang?", "+x.lang:"")+")":t(PHST[x.st]);};
const msgTxt=h=>{const m=msgState(h);return !m?t("Not asked yet"):m.a==="y"?t(m.hl==="g"?"Agreed, general wording only":"Agreed, may mention the pregnancy or the child's health"):t("Declined");};
/* what is missing in one set of answers: {phs, phn, msg, mh} */
function phMiss(a){if(!a.phs)return true;if(a.phs==="own"||a.phs==="sh"){if(!phNorm(a.phn))return true;if(!ctOn())return false;if(!a.pref||!a.plang)return true;if(!a.msg)return true;if(a.msg==="y"&&!a.mh)return true;}return false;}
/* the questions. tg names where the answers are kept: "a" for the census form (UI.f.a), "f" for the visit and edit forms (UI.f) */
function phQs(a,miss,tg){const num=a.phs==="own"||a.phs==="sh",K=(UI.f&&UI.f.keep)||{},nv=K.f_phn??(a.phn||""),bad=num&&nv&&!phNorm(nv),R=phRule();
  const sg=(k,opts)=>'<div class="seg">'+Object.entries(opts).map(o=>'<button data-pha="'+k+'" data-pht="'+tg+'" data-v="'+o[0]+'" class="'+(a[k]===o[0]?"on":"")+'">'+esc(t(o[1]))+"</button>").join("")+"</div>";
  const qq=(label,inner,m,hint)=>'<div class="q'+(m?" miss":"")+'"><label class="t">'+esc(t(label))+"</label>"+(hint?'<p class="small muted">'+esc(t(hint))+"</p>":"")+inner+"</div>";
  let o='<h3>'+esc(t("Phone number"))+'</h3><div class="say">'+esc(t("May we write down a phone number where the project can reach you? It is kept private, with the family's health record. You may say no."))+"</div>"+
    qq("Her answer",sg("phs",PHST),miss(!a.phs),"Shared: a phone that her husband, a relative or a neighbour also uses.")+
    (num?qq("Phone number",'<input id="f_phn" value="'+esc(nv)+'" placeholder="'+esc(R.ex)+'" inputmode="tel" style="max-width:240px">',miss(!phNorm(nv)),R.txt)+(bad?'<p class="small" style="color:#a33">'+esc(t("This does not look like a mobile number for this country. Read it back to her and check it."))+"</p>":""):"");
  if(num&&ctOn())o+=qq("How does she prefer to be contacted?",sg("pref",PHPREF),miss(!a.pref))+qq("Language for calls and messages",sg("plang",Object.fromEntries(phLangs().map(x=>[x,x]))),miss(!a.plang));
  if(num&&ctOn()){o+='<h3>'+esc(t("Messages"))+'</h3><div class="say">'+esc(t("From time to time the project may send a short text or a recorded voice message to this phone, for example to remind you of something you agreed with your volunteer, of a vaccination, or of a visit to the clinic. It is free to receive. You may ask us to stop at any time. Would you like to receive these messages?"))+"</div>"+
      qq("Her answer",sg("msg",MSGA),miss(!a.msg));
    if(a.msg==="y")o+=(a.phs==="sh"?'<div class="note">'+esc(t("This phone is shared. Others may read the messages."))+"</div>":"")+
      '<div class="say">'+esc(t("Other people sometimes read the messages on a phone. May the messages mention your pregnancy or your child's health, or should they be general, such as: \"Remember what you agreed with your volunteer\"?"))+"</div>"+
      qq("Her answer",sg("mh",MSGH),miss(!a.mh),"If she is unsure, choose Keep messages general.");}
  return o;}
/* saving: the number on the household record, and the message answer as a consent line (only when it has changed) */
function phSave(h,a){if(!h||!a||!a.phs)return;const num=a.phs==="own"||a.phs==="sh";
  h.ph=Object.assign({st:a.phs,n:num?phNorm(a.phn):null,d:TODAY,by:S.sess.id},num?{pref:a.pref,lang:a.plang}:{});
  const m=msgState(h),na=num?a.msg:"n",nh=na==="y"?a.mh:undefined;
  if(!ctOn()){put("hh",h);return;}
  if(num||m){if(!m||m.a!==na||(m.hl||null)!==(nh||null))conSet(h,Object.assign({k:"msg",a:na},nh?{hl:nh}:{}));else put("hh",h);}else put("hh",h);}
/* the census: a card shown when the household agrees ("Yes"); a CHW or a volunteer who adds a household is always asked */
const phCensusAsk=F=>phOn()&&(S.sess.role!=="enum"||(F.a.out!==undefined&&CZOUT[F.a.out][0]==="home"&&F.a.agree===1));
function phCensus(F){if(!phCensusAsk(F))return "";return '<div class="card"><h2>'+(S.sess.role==="enum"?"4. ":"")+esc(t("Phone and messages"))+'</h2><p class="small muted">'+esc(t("Ask the mother or the main caregiver."))+"</p>"+phQs(F.a,k=>F.tried&&k,"a")+"</div>";}
const phCensusMiss=F=>{if(!phCensusAsk(F))return false;F.a.phn=val("f_phn")||((F.keep||{}).f_phn??F.a.phn);return phMiss(F.a);};
/* the first home visit: asked when the family agrees to visits or to group sessions and has nothing on record */
const phVisitNeed=(F,h)=>phOn()&&(F.cva==="y"||F.cva==="g")&&!phHas(h);
function phVisit(F,h){if(!phOn()||!(F.cva==="y"||F.cva==="g"))return "";
  if(phHas(h))return '<p class="small muted">'+esc(t("Phone on record"))+": "+esc(phTxt(h))+". "+esc(t("Messages"))+": "+esc(msgTxt(h))+". "+esc(t("To change these, use Phone and messages on the household's record."))+"</p>";
  return phQs(F,k=>F.cvtried&&k,"f");}
/* the record: the answers on record, and a button to change them */
const phMay=()=>["chv","chw","sup","admin","fac"].includes(S.sess.role);
function phCard(h){if(!h||!conContact(h)||!phCfg())return "";
  return '<div class="card"><div class="row"><h3 class="grow" style="margin:0">'+esc(t("Phone and messages"))+"</h3>"+(phMay()?'<button data-phe="'+h.id+'">'+esc(t(phHas(h)?"Change":"Ask now"))+"</button>":"")+"</div>"+
    "<p>"+esc(t("Phone"))+": <b>"+esc(phTxt(h))+"</b><br>"+esc(t("Messages"))+": <b>"+esc(msgTxt(h))+"</b>"+(h.ph&&h.ph.d?'<br><span class="small muted">Recorded '+esc(h.ph.d)+((by("staff",h.ph.by)||{}).name?" by "+esc(by("staff",h.ph.by).name):"")+"</span>":"")+"</p></div>";}
function vPh(){const F=UI.f,h=by("hh",F.hh);
  return '<button class="link" data-phb="1">← '+esc(t("Back"))+'</button><div class="card"><h1>'+esc(t("Phone and messages"))+": "+esc(h.head)+"</h1>"+
    '<div class="do">'+esc(t("Use this when the mother gives a new number, has no phone any more, or changes her answer about messages. She may stop the messages at any time."))+"</div>"+
    phQs(F,k=>F.tried&&k,"f")+(F.tried&&phMiss(F)?'<div class="note bad">'+esc(t("Please complete the items marked."))+"</div>":"")+'<div class="row"><button class="pri" data-phs="1">'+esc(t("Save"))+"</button></div></div>";}
document.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const d=b.dataset;
  if(d.pha){const F=UI.f||{},o=d.pht==="a"?(F.a=F.a||{}):F;o[d.pha]=o[d.pha]===d.v?null:d.v;return keep();}
  if(d.phe){const h=by("hh",d.phe);return go("ph",{hh:h.id,back:UI.f,bv:UI.view,phs:null,phn:h.ph&&h.ph.n?phShow(h.ph.n):"",msg:null,mh:null});}
  if(d.phb){const F=UI.f||{},bk=F.back;if(F.bv==="contact")return go("contact",bk);return bk&&bk.kind?go("person",{kind:bk.kind,id:bk.id}):go(F.bv&&F.bv!=="ph"?F.bv:"reg",bk);}   // build 0.54: back to where she came from (it was always the Register, which facility staff and Supervisors do not have)
  if(d.phs){stash();const F=UI.f;F.phn=val("f_phn");if(phMiss(F)){F.tried=1;return keep();}const h=by("hh",F.hh);phSave(h,F);
    const bk=F.back;if(F.bv==="contact"){if(bk&&bk.keep)delete bk.keep.f_phn;return go("contact",bk);}return bk&&bk.kind?go("person",{kind:bk.kind,id:bk.id}):go(F.bv&&F.bv!=="ph"?F.bv:"reg",bk);}});
/* reports: how many households a message could reach */
function phRep(chws){if(!phCfg())return "";const ok=new Set(),ids=new Set((chws||[]).map(c=>c.id));for(const s of S.staff)if(ids.has(s.id)||ids.has(s.chwId))ok.add(s.id);
  const H=S.hh.filter(h=>(!ids.size||ok.has(h.chvId))&&conContact(h)&&(hhElig(h)||phHas(h)));if(!H.length)return "";
  const c=f=>H.filter(f).length,row=(l,f)=>"<tr><td>"+esc(l)+'</td><td class="n">'+c(f)+"</td></tr>";
  return '<h2>Phone numbers and messages</h2><div class="card"><p class="small muted">Households still in contact with the project.</p><div class="tblwrap"><table><tr><th></th><th>Households</th></tr>'+
    [row("Asked about a phone",phHas),row("Number recorded",h=>!!(h.ph&&h.ph.n)),row("of which a shared phone",h=>!!(h.ph&&h.ph.n&&h.ph.st==="sh")),row("No phone",h=>!!(h.ph&&h.ph.st==="none")),row("Preferred not to give a number",h=>!!(h.ph&&h.ph.st==="dec")),
    ].concat(ctOn()?[row("Agreed to messages",msgOk),row("of which general wording only",h=>msgOk(h)&&msgState(h).hl==="g"),row("Declined messages",h=>{const m=msgState(h);return !!(m&&m.a==="n"&&h.ph&&h.ph.n);})]:[]).join("")+"</table></div></div>";}
/* example data: numbers and answers for most households, so that the records and the report have something to show */
function phExample(){const R=phRule(),pre={Kenya:["71","72","79","11","70","74"],Ghana:["24","54","55","20","50","27"],"Sierra Leone":["76","77","78","30","88","99"]}[(S.cfg||{}).country]||["71"];let i=0;
  for(const h of S.hh){if(!hhElig(h)||!conContact(h))continue;i++;const r=(i*37)%100,d=(h.cen&&h.cen.d)||h.reg||TODAY,by=h.chvId;
    if(r<14){h.ph={st:"none",n:null,d,by};continue;}if(r<18){h.ph={st:"dec",n:null,d,by};continue;}
    const n="+"+R.cc+pre[i%pre.length]+String(10000000+((i*7919)%90000000)).slice(-(R.n-2)),L=phLangs();h.ph={st:r<40?"sh":"own",n,d,by,pref:["t","v","e"][i%3],lang:L[r%5===0?0:Math.min(1,L.length-1)]};
    const e={k:"msg",a:r<86?"y":"n",d,by,t:9};if(e.a==="y")e.hl=r<40||r%3===0?"g":"h";h.con=(h.con||[]).concat([e]);}}
/* Settings (Administrator): the two switches */
function phSettings(){if(S.sess.role!=="admin")return "";const c=S.cfg,sw=(k,on)=>'<div class="seg"><button data-phset="'+k+'" data-v="1" class="'+(on?"on":"")+'">On</button><button data-phset="'+k+'" data-v="0" class="'+(on?"":"on")+'">Off</button></div>';
  let o='<div class="card"><h3>Phone numbers and contact ('+esc(c.country)+')</h3><div class="q"><label class="t">Ask for phone numbers '+inf("Ask for phone numbers","On: at the census and at the first home visit, the mother or caregiver is asked, with her permission, for a phone number and whose phone it is. The household's record shows it, and Reports counts the numbers recorded.","Off: no phone questions anywhere, and the Contact page is off too. Numbers already recorded are kept, but not shown.")+"</label>"+sw("phone",c.phone!==false)+"</div>";
  if(c.phone!==false)o+='<div class="q"><label class="t">Contact page (texts and calls) '+inf("Contact page","On: CGVs, CHWs, Supervisors and facility staff have a Contact tab, from which they may text or call a family (and a CHW her volunteers), with the words ready. The phone question also asks whether she agrees to receive messages, how she prefers to be contacted and in which language.","Off: no Contact tab, and the phone question asks only for the number. Some countries may choose not to use texts and calls.","Families asked while it was off were not asked about messages: the volunteer or the CHW is prompted to ask them at the next home visit.")+"</label>"+sw("contact",c.contact!==false)+"</div>";
  return o+"</div>";}
document.addEventListener("click",e=>{const el=e.target.closest("[data-phset]");if(!el||!S.sess||S.sess.role!=="admin")return;S.cfg[el.dataset.phset]=el.dataset.v==="1";pzSaved();});
/* build 0.45: catching up. A family that gave a number while the Contact page was off was never asked about messages. Once it is on, the next
   home visit by the volunteer or the CHW (not with a danger sign) shows a short card asking it. The answers are optional: left empty, the card
   comes back at the next visit. */
const phCatch=h=>!!h&&ctOn()&&["chv","chw"].includes(S.sess.role)&&!!(h.ph&&h.ph.n)&&!msgState(h)&&conContact(h);
function phCatchCard(F,h){if(!phCatch(h))return "";const pr=!h.ph.pref,lg=!h.ph.lang;
  const sg=(k,opts)=>'<div class="seg">'+Object.entries(opts).map(o=>'<button data-pha="'+k+'" data-pht="f" data-v="'+o[0]+'" class="'+(F[k]===o[0]?"on":"")+'">'+esc(t(o[1]))+"</button>").join("")+"</div>";
  const qq=(label,inner,hint)=>'<div class="q"><label class="t">'+esc(t(label))+"</label>"+(hint?'<p class="small muted">'+esc(t(hint))+"</p>":"")+inner+"</div>";
  return '<div class="card"><h3>'+esc(t("Messages: not asked yet"))+'</h3><p class="small muted">'+esc(t("This family gave a phone number before the project began sending messages, so was never asked about them. Ask now. If there is no time today, leave these empty: they will come back at the next visit."))+"</p>"+
    '<div class="say">'+esc(t("From time to time the project may send a short text or a recorded voice message to this phone, for example to remind you of something you agreed with your volunteer, of a vaccination, or of a visit to the clinic. It is free to receive. You may ask us to stop at any time. Would you like to receive these messages?"))+"</div>"+qq("Her answer",sg("msg",MSGA))+
    (F.msg==="y"?(h.ph.st==="sh"?'<div class="note">'+esc(t("This phone is shared. Others may read the messages."))+"</div>":"")+'<div class="say">'+esc(t("Other people sometimes read the messages on a phone. May the messages mention your pregnancy or your child's health, or should they be general?"))+"</div>"+qq("Her answer",sg("mh",MSGH),"If she is unsure, choose Keep messages general."):"")+
    (F.msg&&pr?qq("How does she prefer to be contacted?",sg("pref",PHPREF)):"")+(F.msg&&lg?qq("Language for calls and messages",sg("plang",Object.fromEntries(phLangs().map(x=>[x,x])))):"")+"</div>";}
function phCatchSave(F,h){if(!phCatch(h)||!F.msg||(F.msg==="y"&&!F.mh))return;if(F.pref&&!h.ph.pref)h.ph.pref=F.pref;if(F.plang&&!h.ph.lang)h.ph.lang=F.plang;
  conSet(h,Object.assign({k:"msg",a:F.msg},F.msg==="y"?{hl:F.mh}:{}));}
