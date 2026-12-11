/* ---------- Contact: text or call a family, or a volunteer (build 0.43) ----------
   A page that a CGV, a CHW, a Supervisor or facility staff may use (never must) to text or call a mother or caregiver, and on which a CHW may text
   or call one of her own volunteers. The CHW is the one who does this routinely; a Supervisor or facility staff use it only now and then
   (the CHW is sick or on leave, or there is urgent news such as a test result), so nothing on the Due list prompts them to.
   Choosing a person gives a few options that fit her current status (an open referral, a vaccine overdue, a birth due soon…), each with a
   Text (a message written for her, her number filled in: review it and Send) and a Call (a short script and a Call now button). Other gives
   the number only. Nothing is sent by the Register itself: Send opens the tablet's messages app, and Call now opens its phone app.
   An answer to "Did you go?" is kept on the referral as a follow-up entry, so the CHW and the facility see it. Every other contact is
   kept in a short list on this tablet only (it is not sent to the server).
   A text is offered only when the family agreed to receive messages (hh.con, k:"msg"), in the wording they chose (health or general). */
const CTOK=()=>ctOn()&&["chv","chw","sup","fac"].includes(S.sess.role);
const CTROLE={chv:"your Care Group Volunteer",chw:"your Community Health Worker",sup:"from the community health project",fac:"from the health facility"};
const ctFirst=n=>String(n||"").trim().split(/\s+/)[0]||"";
const ctMe=()=>(by("staff",S.sess.id)||{}).name||"";
const CTINTRO={chv:"Hello {m}, this is {me}, your Care Group Volunteer. ",chw:"Hello {m}, this is {me}, your Community Health Worker. ",sup:"Hello {m}, this is {me}, from the community health project. ",fac:"Hello {m}, this is {me}, from the health facility. "};
const ctIntro=()=>CTINTRO[S.sess.role]||CTINTRO.chw;
/* build 0.51.2: a message to a family is written in the language she chose for calls and messages, where the Register has that language.
   Each message is a fixed template with {name} slots, so that it can be translated whole; CTMSG holds the translations. Kiswahili is a DRAFT
   for review by a Kiswahili speaker. For a language with no translation yet, the message stays in English and the worker is told so. */
const CTLANG={Kiswahili:"sw"};
const ctLangOf=hh=>{const L=hh&&hh.ph&&hh.ph.lang;return L&&L!=="English"?L:null;};
function ctFill(tpl,code,V){const s=(code&&CTMSG[code]&&CTMSG[code][tpl])||tpl;return s.replace(/\{(\w+)\}/g,(m,k)=>V[k]!==undefined&&V[k]!==null?V[k]:m);}
const CTMSG={sw:{
 "Hello {m}, this is {me}, your Care Group Volunteer. ":"Habari {m}, ni mimi {me}, Mhudumu wako wa Kujitolea wa Kikundi cha Malezi. ",
 "Hello {m}, this is {me}, your Community Health Worker. ":"Habari {m}, ni mimi {me}, Mhudumu wako wa Afya ya Jamii. ",
 "Hello {m}, this is {me}, from the community health project. ":"Habari {m}, ni mimi {me}, kutoka mradi wa afya ya jamii. ",
 "Hello {m}, this is {me}, from the health facility. ":"Habari {m}, huu ni ujumbe kutoka {me}, kituo cha afya. ",
 "Please remember to take {ch} to the health facility, as we agreed. Tell the staff you were referred by the community health project. If something is stopping you, please call me.":"Tafadhali kumbuka kumpeleka {ch} kituo cha afya, kama tulivyokubaliana. Waambie wahudumu kwamba ulipewa rufaa na mradi wa afya ya jamii. Kama kuna kitu kinakuzuia, tafadhali nipigie simu.",
 "Please remember to go to the health facility, as we agreed. Tell the staff you were referred by the community health project. If something is stopping you, please call me.":"Tafadhali kumbuka kwenda kituo cha afya, kama tulivyokubaliana. Waambie wahudumu kwamba ulipewa rufaa na mradi wa afya ya jamii. Kama kuna kitu kinakuzuia, tafadhali nipigie simu.",
 "Please remember the visit we agreed on. If something is stopping you, please call me.":"Tafadhali kumbuka ziara tuliyokubaliana. Kama kuna kitu kinakuzuia, tafadhali nipigie simu.",
 "Did you manage to go to the health facility with {ch}? Please reply 1 if you went, 2 if not yet.":"Je, uliweza kwenda kituo cha afya na {ch}? Tafadhali jibu 1 kama ulienda, 2 kama bado.",
 "Did you manage to go to the health facility? Please reply 1 if you went, 2 if not yet.":"Je, uliweza kwenda kituo cha afya? Tafadhali jibu 1 kama ulienda, 2 kama bado.",
 "Did you manage to make the visit we agreed on? Please reply 1 if yes, 2 if not yet.":"Je, uliweza kufanya ziara tuliyokubaliana? Tafadhali jibu 1 kama ndiyo, 2 kama bado.",
 "Please go for your next antenatal check-up at the health facility, and take your card. These check-ups protect you and your baby.":"Tafadhali nenda kwa uchunguzi wako unaofuata wa kliniki ya wajawazito kituo cha afya, na ubebe kadi yako. Uchunguzi huu unakulinda wewe na mtoto wako.",
 "Please remember your next visit to the health facility, and take your card.":"Tafadhali kumbuka ziara yako inayofuata kituo cha afya, na ubebe kadi yako.",
 "Please go to the health facility for your tetanus vaccine, and take your card. It protects you and your baby at the birth.":"Tafadhali nenda kituo cha afya kupata chanjo yako ya pepopunda, na ubebe kadi yako. Inakulinda wewe na mtoto wako wakati wa kujifungua.",
 "Your baby is due soon. Please plan to give birth at the health facility: arrange transport, money and someone to go with you. Call me if you need help.":"Mtoto wako anatarajiwa hivi karibuni. Tafadhali panga kujifungulia kituo cha afya: andaa usafiri, pesa na mtu wa kwenda nawe. Nipigie simu kama unahitaji msaada.",
 "Please remember the plan we talked about for the coming weeks. Call me if you need help.":"Tafadhali kumbuka mpango tuliozungumzia kwa wiki zijazo. Nipigie simu kama unahitaji msaada.",
 "Has your baby been born? Please call me or reply, so that I can visit you and the baby.":"Je, mtoto wako amezaliwa? Tafadhali nipigie simu au ujibu, ili niweze kukutembelea wewe na mtoto.",
 "Please call me or reply, so that I can visit you.":"Tafadhali nipigie simu au ujibu, ili niweze kukutembelea.",
 "How are you and {ch}? If the baby is not feeding well, has a fever or feels cold, breathes fast, or the cord is red or bleeding, go to the health facility at once and call me.":"Hujambo wewe na {ch}? Kama mtoto hanyonyi vizuri, ana homa au ni baridi, anapumua haraka, au kitovu ni chekundu au kinatoka damu, nendeni kituo cha afya mara moja na unipigie simu.",
 "How are you both? Please call me if you need anything.":"Hamjambo nyote wawili? Tafadhali nipigie simu kama unahitaji chochote.",
 "{ch} is due for vaccination ({vax}). Please take {ch} to the health facility this week, with the child health card.":"{ch} anahitaji chanjo ({vax}). Tafadhali mpeleke {ch} kituo cha afya wiki hii, na kadi ya afya ya mtoto.",
 "Please remember the clinic visit for your child, and take the child health card.":"Tafadhali kumbuka ziara ya kliniki ya mtoto wako, na ubebe kadi ya afya ya mtoto.",
 "I would like to visit you at home on [day] at [time]. Is that a good time? Please reply or call me.":"Ningependa kukutembelea nyumbani siku ya [siku] saa [saa]. Je, ni wakati mzuri? Tafadhali jibu au unipigie simu.",
 "We missed you at the group session on {date}. The next one is on [day]. You are very welcome. Please call me if something makes it hard to come.":"Tulikukosa kwenye kikao cha kikundi tarehe {date}. Kikao kijacho ni [siku]. Karibu sana. Tafadhali nipigie simu kama kuna kitu kinachokuzuia kuja.",
 "We missed you at the group meeting on {date}. The next one is on [day]. You are very welcome.":"Tulikukosa kwenye mkutano wa kikundi tarehe {date}. Ujao ni [siku]. Karibu sana.",
 "Please come to the health facility as soon as you can with {ch}, and ask for {me}. It is about your recent visit.":"Tafadhali njoo kituo cha afya haraka iwezekanavyo na {ch}, na umuulizie {me}. Ni kuhusu ziara yako ya hivi karibuni.",
 "Please come to the health facility as soon as you can, and ask for {me}. It is about your recent visit.":"Tafadhali njoo kituo cha afya haraka iwezekanavyo, na umuulizie {me}. Ni kuhusu ziara yako ya hivi karibuni.",
 "Please come to the health facility as soon as you can, and ask for {me}.":"Tafadhali njoo kituo cha afya haraka iwezekanavyo, na umuulizie {me}."}};
const ctLog=()=>{try{return JSON.parse(localStorage.getItem("mch-ctlog-"+S.sess.id)||"[]");}catch(e){return [];}};
function ctAdd(e){const L=ctLog();if(e.res&&L[0]&&!L[0].res&&L[0].who===e.who&&L[0].what===e.what&&Date.now()-L[0].t<36e5){L[0].res=e.res;L[0].how=e.how;}else L.unshift(Object.assign({d:TODAY,t:Date.now()},e));try{localStorage.setItem("mch-ctlog-"+S.sess.id,JSON.stringify(L.slice(0,100)));}catch(x){}}
/* the mother or caregiver to speak to, for a woman or a child */
function ctWho(kind,p){if(kind==="w")return {m:p.name,child:null};const mo=by("w",p.mId);return {m:mo&&mo.name&&mo.name!=="?"?mo.name:"",child:p};}
/* the options that fit this person now. Each: {k,label,note,txt:{h,g},call:[lines],ask:referral id or null} */
function ctOpts(kind,p){const h=by("hh",p.hhId),O=[],role=S.sess.role,kid=kind==="c"?p.name:null,ch=kid?ctFirst(kid):"",vis=conVis(h);
  const refs=grp("r","subj",p.id).filter(r=>r.st==="open");
  for(const r of refs){const why=r.reason.split("; ").map(t).join("; "),dd=diff(TODAY,r.date);
    O.push({k:"rrem",r:r.id,label:"Remind about referral",note:"Referred "+r.date+" ("+dd+" day"+(dd===1?"":"s")+" ago): "+why,
      txt:{h:kid?"Please remember to take {ch} to the health facility, as we agreed. Tell the staff you were referred by the community health project. If something is stopping you, please call me.":"Please remember to go to the health facility, as we agreed. Tell the staff you were referred by the community health project. If something is stopping you, please call me.",
           g:"Please remember the visit we agreed on. If something is stopping you, please call me."},
      call:["Greet her and say who you are.","Remind her that "+(kid?ch:"she")+" was referred to the health facility on "+r.date+" ("+why+").","Ask whether anything is stopping her: money, transport, someone to go with her, permission from the family.","Help her find a way, and agree on a day. If there is a danger sign now, tell her to go today."]});
    O.push({k:"rask",r:r.id,ask:r.id,label:"Ask if referral made",note:"Referred "+r.date+". The answer is kept on the referral.",
      txt:{h:kid?"Did you manage to go to the health facility with {ch}? Please reply 1 if you went, 2 if not yet.":"Did you manage to go to the health facility? Please reply 1 if you went, 2 if not yet.",g:"Did you manage to make the visit we agreed on? Please reply 1 if yes, 2 if not yet."},
      call:["Greet her and say who you are.","Ask: did you manage to go to the health facility"+(kid?" with "+ch:"")+"?","If yes: ask what the staff said, and whether there is medicine to give or a date to go back.","If not yet: ask what is stopping her, and agree on a day."]});}
  if(vis){
    if(kind==="w"&&p.preg&&active(p)){const ga=280-diff(p.edd,TODAY),exp=[84,140,182,210,238,252,266,280].filter(x=>x<=ga).length,anc=last(p.id,"p_anc")??p.anc??0,left=diff(p.edd,TODAY);
      if(anc<exp-1||!anc)O.push({k:"anc",label:"Remind about antenatal care",note:"Antenatal visits recorded: "+anc+" of "+exp+" expected by now.",
        txt:{h:"Please go for your next antenatal check-up at the health facility, and take your card. These check-ups protect you and your baby.",g:"Please remember your next visit to the health facility, and take your card."},
        call:["Greet her and ask how she is feeling.","Ask when she last went for an antenatal check-up, and when the next one is.","Encourage her to go this week, with her card. Ask what could make it hard, and help her plan."]});
      if(ga>=196&&(last(p.id,"p_td")??0)<2)O.push({k:"td",label:"Remind about the tetanus vaccine",note:"Tetanus doses recorded: "+(last(p.id,"p_td")??0)+".",   // build 0.52
        txt:{h:"Please go to the health facility for your tetanus vaccine, and take your card. It protects you and your baby at the birth.",g:"Please remember your next visit to the health facility, and take your card."},
        call:["Greet her and ask how she is feeling.","Ask how many tetanus doses are on her card.","Encourage her to go this week for the next dose, with her card."]});
      if(left<=28&&left>=-7)O.push({k:"birth",label:"Birth plan: give birth at the facility",note:"Expected date of delivery "+p.edd+".",
        txt:{h:"Your baby is due soon. Please plan to give birth at the health facility: arrange transport, money and someone to go with you. Call me if you need help.",g:"Please remember the plan we talked about for the coming weeks. Call me if you need help."},
        call:["Greet her and ask how she is feeling.","Ask: where will you give birth? How will you get there, day or night? Who will go with you? Is money set aside?","Remind her of the danger signs: bleeding, severe headache or blurred vision, fits, fever, the baby moving less. Any of these: go to the facility at once."]});
      if(left<-7)O.push({k:"born",label:"Ask whether the baby has been born",note:"Past the expected date ("+p.edd+") and no birth recorded.",
        txt:{h:"Has your baby been born? Please call me or reply, so that I can visit you and the baby.",g:"Please call me or reply, so that I can visit you."},
        call:["Greet her and ask how she is.","Ask whether the baby has been born, and where. Record the birth in the Register after the call.","If the baby was born at home, arrange a visit within a day."]});}
    if(kind==="c"&&active(p)){const a=ageD(p),od=S.cfg.vax.filter(x=>a>x[1]+14&&!(p.vax||{})[x[0]]).map(x=>x[0]);
      if(a<28)O.push({k:"nb",label:"Check on the newborn",note:ch+" is "+a+" day"+(a===1?"":"s")+" old.",
        txt:{h:"How are you and {ch}? If the baby is not feeding well, has a fever or feels cold, breathes fast, or the cord is red or bleeding, go to the health facility at once and call me.",g:"How are you both? Please call me if you need anything."},
        call:["Greet her and ask how she and the baby are.","Ask about each danger sign: not feeding well, fever or feeling cold, fast or difficult breathing, fits, a red or bleeding cord, yellow skin in the first day or on the palms and soles.","Ask whether the baby has only breast milk. Any danger sign: tell her to go to the facility now, and record a referral."]});
      if(od.length&&a<730)O.push({k:"vax",label:"Remind about vaccination",note:"Overdue: "+od.slice(0,5).join(", ")+".",
        v:{vax:od.slice(0,3).join(", ")},txt:{h:"{ch} is due for vaccination ({vax}). Please take {ch} to the health facility this week, with the child health card.",g:"Please remember the clinic visit for your child, and take the child health card."},
        call:["Greet her and say who you are.","Tell her which vaccines "+ch+" is due for: "+od.slice(0,5).join(", ")+".","Ask when she can go, and what could stop her. Remind her to take the child health card."]});}
    const ns=nextSlot(kind,p);
    if(ns&&diff(TODAY,ns.due)>=-7&&["chv","chw"].includes(role))O.push({k:"visit",label:"Arrange the next home visit",note:"Next visit "+(diff(TODAY,ns.due)>0?"overdue since ":"due ")+ns.due+".",
      txt:{h:"I would like to visit you at home on [day] at [time]. Is that a good time? Please reply or call me.",g:"I would like to visit you at home on [day] at [time]. Is that a good time? Please reply or call me."},
      call:["Greet her and say who you are.","Agree on a day and time for the home visit.","Ask whether anything needs attention before then."]});
    const ng=gmMine("ng",h.chvId)[0];
    if(ng&&gmMonth(ng.date)>=gmMonth(addD(TODAY,-35))&&!(ng.att||[]).includes(h.id)&&gmHH(h.chvId).some(x=>x.id===h.id))O.push({k:"gs",label:"Ask about missed group session",note:"Not at the group session on "+ng.date+".",
      v:{date:ng.date},txt:{h:"We missed you at the group session on {date}. The next one is on [day]. You are very welcome. Please call me if something makes it hard to come.",g:"We missed you at the group meeting on {date}. The next one is on [day]. You are very welcome."},
      call:["Greet her and say who you are.","Say she was missed at the group session, and ask whether all is well.","Tell her when the next one is, and ask what could make it easier to come."]});}
  if(["chw","sup","fac"].includes(role))O.push({k:"come",label:"Ask her to come to the health facility",note:"For urgent news, such as a test result. Do not give the result by text.",
    txt:{h:kid?"Please come to the health facility as soon as you can with {ch}, and ask for {me}. It is about your recent visit.":"Please come to the health facility as soon as you can, and ask for {me}. It is about your recent visit.",g:"Please come to the health facility as soon as you can, and ask for {me}."},
    call:["Greet her and say who you are.","Ask her to come to the health facility as soon as she can"+(kid?" with "+ch:"")+", and say whom to ask for.","Give a test result by phone only if your facility allows it and you are sure you are speaking to her."]});
  O.push({k:"other",label:"Other",note:"Write your own message, or call without a script.",txt:{h:"",g:""},call:[]});
  return O;}
/* the options for one of the CHW's own volunteers */
function ctVolOpts(v){const O=[],hs=S.hh.filter(h=>h.chvId===v.id),ids=new Set(hs.map(h=>h.id)),R=S.r.filter(r=>ids.has(r.hhId)),cg=gmMine("cg",S.sess.id)[0],nm=r=>{const p=subj(r.kind,r.subj),h=by("hh",r.hhId);return (p?p.name:"?")+" ("+(h?h.head:"")+"'s household)";};
  const hi="Hello "+ctFirst(v.name)+", this is "+ctMe()+". ";
  if(cg&&!(cg.att||[]).includes(v.id))O.push({k:"vcg",label:"Ask about missed Care Group meeting",note:"Not at the last meeting, on "+cg.date+".",
    txt:hi+"We missed you at the Care Group meeting on "+cg.date+". Is everything well? The next meeting is on [day] at [time].",call:["Greet her and ask how she is.","Say she was missed at the meeting on "+cg.date+", and ask whether anything made it hard to come.","Tell her the date of the next meeting, and offer to go over what she missed."]});
  const kept=R.filter(r=>(r.st==="arrived"||r.st==="done")&&diff(TODAY,r.arr||r.date)<=45);
  if(kept.length)O.push({k:"vkept",label:"Notify her of referral kept",note:kept.length+" referral"+(kept.length===1?"":"s")+" from her households completed in the last 45 days.",pick:kept.map(r=>[r.id,nm(r)+", referred "+r.date]),
    txt:r=>hi+nm(r)+" reached the health facility"+(r.arr?" on "+r.arr:"")+". Thank you for your help. Please visit them this week to see how they are, and remind them of any medicine or return date.",call:["Thank her for her help with the referral.","Tell her the family reached the health facility.","Ask her to visit them this week and to check on medicine or a date to go back."]});
  const notyet=R.filter(r=>r.st==="open"&&diff(TODAY,r.date)>=2);
  if(notyet.length)O.push({k:"vnot",label:"Notify her of referral not made",note:notyet.length+" open referral"+(notyet.length===1?"":"s")+" in her households, 2 days or more.",pick:notyet.map(r=>[r.id,nm(r)+", referred "+r.date]),
    txt:r=>hi+nm(r)+" has not yet reached the health facility (referred on "+r.date+"). Please visit them, find out what is stopping them, and call me.",call:["Tell her which family has not yet gone to the health facility, and when they were referred.","Ask her to visit them soon and find out what is stopping them: money, transport, permission, fear.","Ask her to call you after the visit."]});
  const due=[];for(const h of hs){for(const p of people([h]).W.concat(people([h]).C))if(active(p)){const T=tasks(p.dob?"c":"w",p);if(T.some(x=>x.pri<=2&&!/Referral/.test(x.txt)))due.push([h.id,h.head+": "+T.filter(x=>x.pri<=2)[0].txt]);}}
  const seen=new Set(),uniq=due.filter(x=>!seen.has(x[0])&&seen.add(x[0]));
  if(uniq.length)O.push({k:"vvisit",label:"Ask her to visit a household",note:uniq.length+" of her households need attention.",pick:uniq.slice(0,20),
    txt:x=>hi+"Please visit "+x.split(":")[0]+"'s household soon. "+x.split(": ").slice(1).join(": ")+". Call me if you need help.",call:["Tell her which household needs a visit, and why.","Agree when she will go, and ask her to call you afterwards."]});
  O.push({k:"vmeet",label:"Remind her of the next Care Group meeting",note:"",txt:hi+"Reminder: our next Care Group meeting is on [day] at [time], at [place]. See you there.",call:["Remind her of the day, time and place of the next meeting."]});
  O.push({k:"other",label:"Other",note:"Write your own message, or call without a script.",txt:"",call:[]});
  return O;}
const ctTel=n=>"tel:"+n,ctSms=(n,b)=>"sms:"+n+"?body="+encodeURIComponent(b);
function vContact(){if(!CTOK())return "";const F=UI.f=UI.f||{},s=S.sess;F.sec=F.sec||"b";
  let h='<h1>'+esc(t("Contact"))+'</h1><p class="muted">'+esc(t("Text or call a family when it helps. Nothing here is required."))+"</p>";
  if(s.role==="chw")h+='<div class="row"><button class="'+(F.sec==="b"?"pri":"")+'" data-ct="sec" data-v="b">'+esc(t("A mother or caregiver"))+'</button><button class="'+(F.sec==="v"?"pri":"")+'" data-ct="sec" data-v="v">'+esc(t("My volunteers"))+"</button></div>";
  if(MAPUI.note&&UI.view==="contact"){h+='<div class="note '+(MAPUI.note[1]||"")+'">'+esc(MAPUI.note[0])+"</div>";MAPUI.note=null;}
  h+=F.sec==="v"&&s.role==="chw"?ctVol(F):ctBen(F);
  const L=ctLog().slice(0,8);
  if(L.length)h+='<div class="card"><h3>'+esc(t("My recent contacts"))+'</h3><p class="small muted">Kept on this tablet only.</p>'+L.map(e=>"<div class='small'>"+esc(e.d)+" · "+esc(e.who)+" · "+esc(e.what)+" · "+esc(e.how==="text"?"Text":"Call")+(e.res?" · "+esc(e.res):"")+"</div>").join("")+"</div>";
  return h;}
/* choosing a person */
function ctBen(F){let h="";
  if(!F.pid){const q=(F.q||"").toLowerCase(),H=myHH().filter(x=>conContact(x)),P=people(H),L=[];
    for(const w of P.W)if(active(w)&&(w.preg||S.c.some(c=>c.mId===w.id&&active(c)&&ageD(c)<730)))L.push(["w",w]);for(const c of P.C)if(active(c)&&ageD(c)<730)L.push(["c",c]);
    const hit=x=>{const hh=by("hh",x[1].hhId)||{};return (x[1].name+" "+hh.head+" "+(hh.village||"")+" "+(hh.cen&&hh.cen.lm||"")).toLowerCase().includes(q);};
    const M=L.filter(x=>!q||hit(x)),sc=x=>tasks(x[0],x[1]).length?0:1;M.sort((a,b)=>sc(a)-sc(b)||String(a[1].name).localeCompare(b[1].name));
    h+='<div class="card"><input id="f_cq" placeholder="'+esc(t("Search by name, head of household or village"))+'" value="'+esc(F.q||"")+'" style="width:100%"><div id="ctlist">'+ctRows(M)+"</div></div>";return h;}
  const p=subj(F.kind,F.pid),hh=by("hh",p.hhId),who=ctWho(F.kind,p),O=ctOpts(F.kind,p),o=O.find(x=>x.k===F.opt),n=hh.ph&&hh.ph.n,m=msgState(hh),txtOk=!!n&&msgOk(hh);
  h+='<div class="card"><div class="row"><div class="grow"><h2 style="margin:0">'+nameOf(F.kind,p)+'</h2><p class="muted small">'+esc(hh.head)+(hh.village?" · "+esc(hh.village):"")+(who.child&&who.m?" · "+esc(t("Mother"))+": "+esc(who.m):"")+'</p></div><button data-ct="back">'+esc(t("Choose another person"))+"</button></div>"+
    "<p>"+esc(t("Phone"))+": <b>"+esc(phTxt(hh))+"</b><br>"+esc(t("Messages"))+": <b>"+esc(msgTxt(hh))+"</b></p>"+
    (!n?'<div class="note warn">'+esc(t("No phone number is on record for this family."))+" "+(phMay()?'<button class="link" data-phe="'+hh.id+'">'+esc(t("Add the number"))+"</button>":"")+"</div>":"")+
    (!conVis(hh)?'<div class="note">'+esc(t("This family asked for visits to stop. Contact them only about an open referral or urgent news."))+"</div>":"")+"</div>";
  h+='<div class="card"><h3>'+esc(t("What is it about?"))+"</h3>"+O.map(x=>'<button class="'+(F.opt===x.k?"pri":"")+'" data-ct="opt" data-v="'+x.k+'" style="display:block;width:100%;text-align:left;margin:4px 0">'+esc(t(x.label))+(x.note?'<br><span class="small" style="font-weight:400">'+esc(x.note)+"</span>":"")+"</button>").join("")+"</div>";
  const lang=ctLangOf(hh),code=lang&&F.mlang!=="en"?CTLANG[lang]:null,V=Object.assign({m:ctFirst(who.m||p.name),me:ctMe(),ch:F.kind==="c"?ctFirst(p.name):""},o&&o.v||{});
  if(o&&n)h+=ctAct(F,o,{n,txtOk,why:!m?"She has not been asked about messages yet. You may call.":m.a!=="y"?"She asked for no messages. You may call.":"",pref:hh.ph.pref,body:o.k==="other"?"":ctFill(ctIntro(),code,V)+ctFill(m&&m.hl==="g"?o.txt.g:o.txt.h,code,V),ask:o.ask,
    lnote:!lang||o.k==="other"?"":CTLANG[lang]?(F.mlang==="en"?'<p class="small muted">'+esc(t("Shown in English for checking. She asked for"))+" "+esc(lang)+'. <button class="link" data-ct="mlang" data-v="">'+esc(t("Show in"))+" "+esc(lang)+"</button></p>":
      '<p class="small muted">'+esc(t("The message is in"))+" "+esc(lang)+", "+esc(t("the language she asked for (a draft translation, not yet reviewed)."))+' <button class="link" data-ct="mlang" data-v="en">'+esc(t("Show in English"))+"</button></p>"):
      '<p class="note warn">'+esc(t("She asked for"))+" "+esc(lang)+". "+esc(t("The Register has no translation of this message yet, so it is in English. Change it into her language before you send it, or call her."))+"</p>"});
  return h;}
function ctRows(M){if(!M.length)return '<p class="muted">'+esc(t("Nobody found."))+"</p>";
  return M.slice(0,40).map(x=>{const hh=by("hh",x[1].hhId)||{},T=tasks(x[0],x[1]);return '<button data-ct="pick" data-kind="'+x[0]+'" data-id="'+x[1].id+'" style="display:block;width:100%;text-align:left;margin:4px 0">'+nameOf(x[0],x[1])+' <span class="small muted">'+esc(hh.head||"")+(hh.ph&&hh.ph.n?"":" · "+esc(t("no phone")))+"</span>"+(T.length?'<br><span class="chip '+T[0].cls+'">'+esc(T[0].txt)+"</span>":"")+"</button>";}).join("")+(M.length>40?'<p class="small muted">'+(M.length-40)+" more: type part of a name to narrow the list.</p>":"");}
/* the Text and Call choices, the message to review, the script, and the answer */
function ctAct(F,o,x){const K=F.keep||{},body=K.f_ctbody??(F.body!=null&&F.bodyFor===F.opt+F.pick?F.body:x.body);
  let h='<div class="card"><h3>'+esc(t(o.label))+"</h3>"+(x.pref?'<p class="small muted">'+esc(t("Prefers"))+": "+esc(t(PHPREF[x.pref]))+"</p>":"")+
    '<div class="row"><button class="'+(F.how==="text"?"pri":"")+'" data-ct="how" data-v="text"'+(x.txtOk?"":" disabled")+'>'+esc(t("Text"))+'</button><button class="'+(F.how==="call"?"pri":"")+'" data-ct="how" data-v="call">'+esc(t("Call"))+"</button></div>"+(x.txtOk?"":'<p class="small muted">'+esc(t(x.why))+"</p>");
  if(F.how==="text"&&x.txtOk)h+='<p class="small muted">'+esc(t("To"))+": "+esc(phShow(x.n))+". "+esc(t("Read the message, change anything in [brackets], then touch Send. Your messages app opens with the text ready."))+"</p>"+(x.lnote||"")+'<textarea id="f_ctbody" rows="6" style="width:100%">'+esc(body)+'</textarea><div class="row"><button class="pri" data-ct="send">'+esc(t("Send"))+"</button></div>";
  if(F.how==="call")h+=(o.call.length?'<div class="say">'+o.call.map(l=>"<div>• "+esc(t(l))+"</div>").join("")+"</div>":"")+'<p><b style="font-size:20px">'+esc(phShow(x.n))+'</b></p><div class="row"><a class="btn" style="background:var(--accent);color:var(--accent-ink);border-color:var(--accent)" href="'+ctTel(x.n)+'" data-ct="dial">'+esc(t("Call now"))+"</a></div>";
  if(F.done||F.how==="call"&&F.dialled)h+=ctAnswer(F,o);
  return h+"</div>";}
const CTANS=[[2,"She went to the facility"],[1,"Going today or tomorrow"],[0,"Not yet"],[-1,"No answer"]];
function ctAnswer(F,o){if(o.ask&&!F.answered)return '<div class="q"><label class="t">'+esc(t(F.how==="text"?"When she replies, record her answer here":"What did she say?"))+'</label><div class="seg">'+CTANS.map(a=>'<button data-ct="ans" data-v="'+a[0]+'">'+esc(t(a[1]))+"</button>").join("")+"</div></div>";
  if(F.how==="call"&&!F.answered)return '<div class="row"><button data-ct="res" data-v="Reached">'+esc(t("We spoke"))+'</button><button data-ct="res" data-v="No answer">'+esc(t("No answer"))+"</button></div>";
  return F.answered?'<p class="note good">'+esc(t("Recorded."))+"</p>":"";}
/* one of the CHW's own volunteers */
function ctVol(F){const V=gmVols(S.sess.id);let h="";
  if(!F.vid)return '<div class="card">'+(V.length?V.map(v=>'<button data-ct="vpick" data-id="'+v.id+'" style="display:block;width:100%;text-align:left;margin:4px 0">'+esc(v.name)+' <span class="small muted">'+esc(v.village||"")+" · "+esc(v.ph?phShow(v.ph):t("no phone"))+"</span></button>").join(""):'<p class="muted">'+esc(t("No volunteers yet."))+"</p>")+"</div>";
  const v=by("staff",F.vid),O=ctVolOpts(v),o=O.find(x=>x.k===F.opt);
  h+='<div class="card"><div class="row"><div class="grow"><h2 style="margin:0">'+esc(v.name)+'</h2><p class="muted small">'+esc(t("Care Group Volunteer"))+(v.village?" · "+esc(v.village):"")+'</p></div><button data-ct="back">'+esc(t("Choose another volunteer"))+"</button></div>"+
    (v.ph?"<p>"+esc(t("Phone"))+": <b>"+esc(phShow(v.ph))+"</b> <button class=\"link\" data-ct=\"vph\">"+esc(t("Change"))+"</button></p>":"")+
    (!v.ph||F.vph?'<div class="q"><label class="t">'+esc(t("Her phone number"))+'</label><p class="small muted">'+esc(t(phRule().txt))+'</p><div class="row"><input id="f_vph" inputmode="tel" value="'+esc((F.keep||{}).f_vph??(v.ph?phShow(v.ph):""))+'" placeholder="'+esc(phRule().ex)+'" style="max-width:220px"><button data-ct="vphsave">'+esc(t("Save"))+"</button></div></div>":"")+"</div>";
  h+='<div class="card"><h3>'+esc(t("What is it about?"))+"</h3>"+O.map(x=>'<button class="'+(F.opt===x.k?"pri":"")+'" data-ct="opt" data-v="'+x.k+'" style="display:block;width:100%;text-align:left;margin:4px 0">'+esc(t(x.label))+(x.note?'<br><span class="small" style="font-weight:400">'+esc(x.note)+"</span>":"")+"</button>").join("")+"</div>";
  if(o&&o.pick){h+='<div class="card"><h3>'+esc(t("Which one?"))+"</h3>"+o.pick.map(pk=>'<button class="'+(F.pick===pk[0]?"pri":"")+'" data-ct="pk" data-v="'+esc(pk[0])+'" style="display:block;width:100%;text-align:left;margin:4px 0">'+esc(pk[1])+"</button>").join("")+"</div>";}
  if(o&&v.ph&&(!o.pick||F.pick)){const arg=o.pick?(o.k==="vvisit"?(o.pick.find(x=>x[0]===F.pick)||[])[1]:by("r",F.pick)):null;
    h+=ctAct(F,o,{n:v.ph,txtOk:true,why:"",pref:null,body:typeof o.txt==="function"?o.txt(arg):o.txt});}
  return h;}
document.addEventListener("input",e=>{if(e.target.id!=="f_cq"||!UI.f)return;UI.f.q=e.target.value;const q=UI.f.q.toLowerCase(),H=myHH().filter(x=>conContact(x)),P=people(H),L=[];
  for(const w of P.W)if(active(w)&&(w.preg||S.c.some(c=>c.mId===w.id&&active(c)&&ageD(c)<730)))L.push(["w",w]);for(const c of P.C)if(active(c)&&ageD(c)<730)L.push(["c",c]);
  const M=L.filter(x=>{const hh=by("hh",x[1].hhId)||{};return (x[1].name+" "+hh.head+" "+(hh.village||"")+" "+(hh.cen&&hh.cen.lm||"")).toLowerCase().includes(q);});const el=document.getElementById("ctlist");if(el)el.innerHTML=ctRows(M);});
document.addEventListener("click",e=>{const b=e.target.closest("[data-ct]");if(!b||UI.view!=="contact")return;const d=b.dataset,F=UI.f;
  const clear=()=>{F.opt=null;F.how=null;F.pick=null;F.done=false;F.dialled=false;F.answered=false;F.body=null;if(F.keep){delete F.keep.f_ctbody;}};
  if(d.ct==="sec"){F.sec=d.v;F.pid=null;F.vid=null;clear();return keep();}
  if(d.ct==="pick"){F.kind=d.kind;F.pid=d.id;F.mlang=null;clear();return keep();}
  if(d.ct==="vpick"){F.vid=d.id;F.vph=false;clear();return keep();}
  if(d.ct==="back"){F.pid=null;F.vid=null;clear();return keep();}
  if(d.ct==="opt"){const o=F.opt;clear();F.opt=o===d.v?null:d.v;return keep();}
  if(d.ct==="pk"){F.pick=d.v;F.how=null;F.done=false;F.answered=false;if(F.keep)delete F.keep.f_ctbody;return keep();}
  if(d.ct==="mlang"){F.mlang=d.v;if(F.keep)delete F.keep.f_ctbody;F.body=null;const y=window.scrollY;render();window.scrollTo(0,y);return;}   // no stash: the text box must refill in the other language   // build 0.51.2
  if(d.ct==="how"){F.how=d.v;F.done=false;F.dialled=false;F.answered=false;return keep();}
  if(d.ct==="vph"){F.vph=true;return keep();}
  if(d.ct==="vphsave"){const v=by("staff",F.vid),n=phNorm(val("f_vph"));if(!n){MAPUI.note=[phRule().txt,"bad"];return keep();}ctStaffPh(v,n);F.vph=false;if(F.keep)delete F.keep.f_vph;MAPUI.note=["Saved: "+v.name+", "+phShow(n)+".","good"];return keep();}
  const who=()=>F.vid?(by("staff",F.vid)||{}).name:subj(F.kind,F.pid).name,what=()=>{const O=F.vid?ctVolOpts(by("staff",F.vid)):ctOpts(F.kind,subj(F.kind,F.pid));return ((O.find(x=>x.k===F.opt)||{}).label)||"";};
  if(d.ct==="send"){const v=val("f_ctbody");if(!v){MAPUI.note=["Write the message first.","bad"];return keep();}const n=F.vid?by("staff",F.vid).ph:by("hh",subj(F.kind,F.pid).hhId).ph.n;
    ctAdd({who:who(),what:what(),how:"text",pid:F.vid?null:F.pid,k:F.opt});F.done=true;stash();keep();if(!window.SMSSIM)location.href=ctSms(n,v);return;}   // SMSSIM: the training copy opens no messages app
  if(d.ct==="dial"){if(window.SMSSIM)e.preventDefault();F.dialled=true;setTimeout(keep,300);return;}   // the link itself opens the phone app
  if(d.ct==="res"){ctAdd({who:who(),what:what(),how:"call",res:d.v,pid:F.vid?null:F.pid,k:F.opt});F.answered=true;return keep();}
  if(d.ct==="ans"){const p=subj(F.kind,F.pid),O=ctOpts(F.kind,p),o=O.find(x=>x.k===F.opt),r=o&&by("r",o.ask),v=+d.v;
    if(r&&v>=0){r.fl=(r.fl||[]).concat([{d:TODAY,by:S.sess.id,st:v,note:F.how==="text"?"Answer by text message":"Answer by phone"}]);put("r",r);}
    ctAdd({who:who(),what:what(),how:F.how,res:CTANS.find(a=>a[0]===v)[1]});F.answered=true;MAPUI.note=[v>=0?"Kept on the referral as a follow-up entry.":"Recorded: no answer.","good"];return keep();}});
/* a volunteer's phone number: kept on her worker record. In live mode it is saved on the server (server/update-0.43.sql). */
async function ctStaffPh(v,n){v.ph=n;if(S.mode==="live"&&S.auth&&S.auth.token){try{const r=await rpc("cbio_set_phone",{p_token:S.auth.token,p_id:v.id,p_phone:n});if(!r||!r.ok)throw {code:(r&&r.error)||"server"};}catch(e){MAPUI.note=["The number is kept on this tablet, but the server did not take it ("+(e.code||"error")+"). It will be tried again at the next connection.","warn"];v.phWait=1;keep();}}else save();}
/* example data: a phone number for most volunteers */
function ctExample(){const R=phRule(),pre={Kenya:["72","71","79"],Ghana:["24","55","20"],"Sierra Leone":["76","78","77"]}[(S.cfg||{}).country]||["72"];let i=0;
  for(const v of S.staff)if(v.role==="chv"&&(i++)%9!==4)v.ph="+"+R.cc+pre[i%pre.length]+String(10000000+((i*6173)%90000000)).slice(-(R.n-2));}
