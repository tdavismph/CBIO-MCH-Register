/* ---------- counselling pages ----------
   One page for each practice the visit form asks about: a picture, an opening question, the messages and a commitment to ask for.
   The pictures come from Care Group flip charts published on caregroupinfo.org (see CPCREDIT). The messages were rewritten for
   this Register in line with current guidance. DRAFT FOR REVIEW: not yet pre-tested or clinically reviewed.
   After a visit is saved, the pages that fit what the visit found are offered (cpFor). */
const CPDRAFT="Draft for review: these pages have not yet been pre-tested or clinically reviewed.";
const CPCREDIT="Pictures: Care Group flip charts by Food for the Hungry and partners for Mozambique, South Sudan, Burundi and Uganda, and the Nurturing Care Group water, sanitation and hygiene module, produced with support from the United States Agency for International Development (USAID) and shared on caregroupinfo.org. Some pictures carry captions in Portuguese or Kirundi, or advice from the year they were drawn; follow the messages written on this page.";
const CPSRC={moz:"Food for the Hungry, Mozambique",ssd:"Food for the Hungry, South Sudan",bur:"Food for the Hungry, Burundi",uga:"Food for the Hungry, Uganda",ncg:"Nurturing Care Groups"};
const cpLow=(v,n)=>v!==undefined&&v!==null&&v!==""&&+v<n;
/* id, group, title, source, when it is offered (a = the visit's answers, s = visit slot, p = the woman or child), opening question, messages, commitment */
const CPAGES=[
 ["anc","Pregnancy","Antenatal care","ssd",(a,s)=>cpLow(a.p_anc,s==="P2"?4:1),"What is the health worker doing for these women?",
  ["Start antenatal care as soon as you know you are pregnant, in the first three months if you can.","Go to every appointment: eight contacts during the pregnancy is the aim.","At each contact the health worker checks your blood pressure, your blood and the growth of the baby, so that problems are found early.","Bring your card each time, and ask when to come back."],
  "Will you go for your next antenatal contact on the date on your card?"],
 ["ifa","Pregnancy","Iron and folic acid tablets","ssd",a=>a.p_ifa===0,"What is this woman taking, and why?",
  ["Take one iron and folic acid tablet every day of the pregnancy.","The tablets build strong blood, which protects you from heavy bleeding at the birth and helps the baby grow.","Take the tablet with food or at bedtime if it upsets your stomach. Dark stools are normal.","Collect more tablets before they run out."],
  "Will you take your tablet every day, starting today?"],
 ["td","Pregnancy","Tetanus vaccination in pregnancy","moz",a=>cpLow(a.p_td,2),"What is the nurse giving this pregnant woman?",
  ["Tetanus kills newborn babies. The vaccine given to you in pregnancy protects you and your baby.","A woman who has not been vaccinated before needs two doses in this pregnancy, at least four weeks apart.","Take your card to the health facility, so that the nurse can see which doses you still need."],
  "Will you ask for your tetanus vaccine at your next antenatal contact?"],
 ["itn","Pregnancy","Sleeping under a treated net (pregnant women and young children)","ssd",a=>a.p_itn===0||a.n_itn===0,"Who is sleeping under this net?",
  ["Malaria is most dangerous for pregnant women and young children. In pregnancy it causes weak blood, and babies born too small or too early.","A pregnant woman sleeps under a treated net every night, all night, through the whole pregnancy.","A baby or young child sleeps under the net with the mother, every night.","Tuck the net in, and repair holes when you see them."],
  "Who will sleep under the net tonight and every night?"],
 ["meal","Pregnancy","Eating more, and more kinds of food","ssd",a=>a.p_meal===0||cpLow(a.p_mdd,5),"What is this woman doing differently now that she is pregnant?",
  ["Eat one extra meal or snack every day while you are pregnant, and two extra while you are breastfeeding.","Eat many kinds of food each day: beans or groundnuts, eggs, fish or meat, milk, dark green leaves, and orange fruits and vegetables.","No food is forbidden for a pregnant woman. Eating well does not make the birth harder."],
  "What extra food will you eat tomorrow?"],
 ["hiv","Pregnancy","HIV test in pregnancy","moz",a=>a.p_hiv===0,"What might this woman and the nurse be talking about?",
  ["Every pregnant woman is offered an HIV test at her first antenatal contact, and again later in the pregnancy.","If a woman has HIV, medicine taken every day keeps her healthy and protects her baby from the virus.","The test and the result are private. Your partner can be tested too."],
  "Will you ask for the test at your next antenatal contact?"],
 ["plan","Pregnancy","Birth at the health facility, and a birth plan","ssd",(a,s)=>s==="P2"&&Array.isArray(a.p_plan)&&a.p_plan.length<4,"What help does the health facility have that a home does not?",
  ["Give birth at the health facility, where skilled staff and medicines are ready if there is bleeding or a difficult birth.","Agree your plan now: which facility, how you will travel there by day or by night, the money needed, and who will go with you.","Go as soon as labour starts or the waters break. Do not wait.","Stay at least 24 hours after the birth, so that you and the baby are checked."],
  "Which part of your plan is not ready yet, and when will it be ready?"],
 ["pdanger","Pregnancy","Danger signs in pregnancy","moz",a=>a.p_knows===0,"What is wrong with the woman in each picture?",
  ["Go to the health facility at once, by day or night, for any of these signs.","Bleeding. Severe headache, blurred vision or fits. Swelling of the face and hands.","Fever. Severe pain in the belly. Waters breaking before labour.","The baby moving less than usual, or not at all."],
  "Can you tell me three danger signs, and where you would go?"],
 ["eibf","Newborn","Breastfeeding in the first hour","moz",(a,s)=>s==="P2","What is happening just after this birth?",
  ["Put the baby to the breast within the first hour after birth.","The first thick yellow milk is the baby's first protection against illness. Give all of it.","Give nothing else: no water, sugar water, herbs or other milk.","Early suckling also helps the womb contract and reduces bleeding."],
  "Will you ask the midwife to put your baby to the breast straight after the birth?"],
 ["warm","Newborn","Keeping the baby warm, skin to skin","ssd",a=>a.n_warm===0||a.n_kmc===0,"Where is this newborn baby lying?",
  ["A newborn loses heat fast. Dry the baby at birth and lay the baby skin to skin on the mother's chest, covered with a cloth.","Wait at least 24 hours before the first bath.","A baby born small or early needs skin to skin most of the day and night. The father or another relative can take turns.","Cover the baby's head, and keep the room warm."],
  "Will you keep your baby skin to skin today? Who will take a turn?"],
 ["cord","Newborn","Cord care","ssd",a=>a.n_cord===2,"What is being done, and not done, for this baby's cord?",
  ["Put only the chlorhexidine gel from the health facility on the cord, once a day for the first seven days. If you have none, keep the cord clean and dry.","Put nothing else on it: no ash, oil, herbs, dung or powder. They cause infection.","Wash your hands with soap before touching the cord. Fold the nappy below it.","If the cord is red, smells or has pus, go to the health facility the same day."],
  "Will you put nothing on the cord except the chlorhexidine gel?"],
 ["pnc","Newborn","A check for mother and baby after the birth","ssd",a=>a.n_pnc===0,"Why has this mother gone back to the health facility with her baby?",
  ["Mother and baby both need a check by a health worker within two days of the birth, and again at one week and at six weeks.","Most deaths of mothers and newborns happen in the first days. The check finds bleeding, infection and feeding problems early.","The baby is weighed and receives the first vaccines."],
  "When will you and the baby go for your check?"],
 ["ndanger","Newborn","Danger signs in a newborn","ssd",(a,s)=>s==="N1"||s==="N3","What is wrong with each of these babies?",
  ["Go to the health facility at once, by day or night, if the baby has any of these signs.","Not feeding well, or stopped feeding. Fast or difficult breathing.","Feels hot, or feels cold. Fits. Moves only when touched, or not at all.","Yellow skin or eyes in the first day, or yellow palms and soles. A cord that is red or has pus."],
  "Can you tell me three danger signs in a newborn?"],
 ["mdanger","Newborn","Danger signs in the mother after birth","moz",(a,s)=>s==="N1"||s==="N3","What is wrong with the woman in each picture?",
  ["Go to the health facility at once for any of these signs in the first six weeks.","Heavy bleeding: soaking more than one pad in an hour, or passing large clots.","Fever or chills. Bad-smelling discharge. Severe pain in the belly.","Severe headache, blurred vision or fits. Trouble breathing."],
  "Who in the family will take you to the facility if one of these signs appears?"],
 ["ebf","Newborn","Only breast milk for six months","moz",a=>a.n_ebf===0,"What are these two mothers doing?",
  ["Give only breast milk for the first six months: no water, tea, porridge or other milk.","Breast milk has all the food and water a baby needs, even in hot weather.","Feed whenever the baby wants, day and night, at least eight times in 24 hours. The more the baby suckles, the more milk you make.","Other drinks and foods bring germs and fill the baby's small stomach."],
  "Will you give only breast milk from today? What would make that hard?"],
 ["vax","Child","Vaccines on time","moz",(a,s,p,due)=>due>0,"What is this baby receiving?",
  ["Vaccines protect your child from measles, pneumonia, diarrhoea, polio and other diseases that kill.","Each vaccine works best at the age shown on the card. Take the child on the date written there.","A mild fever or a sore leg afterwards is normal and passes in a day or two.","Keep the card safe and bring it to every visit."],
  "On which day will you take the child for the vaccine that is due?"],
 ["ors","Child","Diarrhoea: ORS and zinc","bur",a=>a.c_ors===0||a.c_zinc===0,"What is this mother giving her child?",
  ["Start ORS as soon as diarrhoea begins, and give it after every loose stool.","Give zinc once a day for the full 10 days, even after the diarrhoea stops: half a tablet under six months of age, a whole tablet from six months.","Keep breastfeeding and feeding. Offer extra food for two weeks afterwards.","Go to the health facility at once for blood in the stool, sunken eyes, a child who cannot drink, or a child who is very sleepy."],
  "Will you give the zinc every day until all ten days are done?"],
 ["pneu","Child","Cough with fast or difficult breathing","moz",a=>a.c_pneu===0,"How can you tell that these children need a health worker?",
  ["Fast breathing, or the lower chest pulling in with each breath, is a sign of pneumonia.","Take the child to a health worker the same day. Pneumonia can kill within days.","Give the medicine for all the days prescribed, even when the child seems better.","Keep breastfeeding, and give extra fluids and food."],
  "If your child has fast breathing, where will you take the child, and how soon?"],
 ["fever","Child","Fever: a malaria test the same day","moz",a=>a.c_mal===0,"What signs do you see in these children?",
  ["A child with fever needs a malaria test the same day or the next day.","If the test shows malaria, give the full course of medicine, on every day stated.","Go to the health facility at once for fits, a child who cannot drink or breastfeed, repeated vomiting, or a child who is very sleepy.","The whole family sleeps under treated nets every night."],
  "Next time your child has a fever, when will you go for the test?"],
 ["fp","Child","Spacing the next pregnancy","uga",a=>a.c_fp===0,"What are this couple discussing with the health worker?",
  ["Wait at least two years after this birth before the next pregnancy. Mother and children are healthier.","Many safe methods exist: injections, implants, pills, the coil and condoms. The health worker helps each couple to choose.","Breastfeeding alone protects only when the baby is under six months, takes only breast milk, and your monthly bleeding has not returned.","Go together, as a couple, if you can."],
  "When will you go to talk with the health worker about a method?"],
 ["cf","Child","First foods at six months","ssd",a=>a.c_cf===0,"What changes for this baby at six months?",
  ["At six months, start soft, thick foods, and keep breastfeeding.","Begin with two or three meals a day. From nine months give three or four meals, with one or two snacks.","Make porridge thick enough to stay on the spoon. Add oil, mashed beans, egg or groundnut paste.","Feed with patience, from the child's own bowl. Wash hands with soap first."],
  "What will you add to the porridge this week?"],
 ["mdd","Child","Many kinds of food each day","ssd",a=>cpLow(a.c_mdd,5),"What is being added to this child's porridge?",
  ["Each day give foods from at least five groups.","Egg, fish, meat or milk. Beans or groundnuts. Dark green leaves. Orange fruits and vegetables. Other fruits and vegetables.","Small amounts of animal foods every day help the child grow and learn.","Avoid sweet drinks, biscuits and crisps. They fill the stomach without building the body."],
  "Which new food will you add tomorrow?"],
 ["bf","Child","Breastfeeding to two years","ssd",a=>a.c_bf===0,"How old are the children still being breastfed here?",
  ["Keep breastfeeding until the child is two years old or older, together with family foods.","Breast milk still gives food and protection against illness in the second year.","Breastfeed more often when the child is ill."],
  "Will you keep breastfeeding?"],
 ["vita","Child","Vitamin A every six months","moz",a=>a.c_vita===0,"What is the health worker giving this child?",
  ["From six months to five years, every child needs vitamin A every six months.","Vitamin A protects the eyes, and helps the body fight measles and diarrhoea.","It is given at the health facility and on child health days. Take the card."],
  "When will you take the child for vitamin A?"],
 ["hw","Household","Washing hands with soap","moz",a=>a.hh_hw===0,"When are the people in these pictures washing their hands?",
  ["Wash hands with soap and running water: after using the latrine, after cleaning a child's bottom, before preparing food, and before eating or feeding a child.","Set up a handwashing place with water and soap beside the latrine and beside the cooking area.","Help young children to wash their hands."],
  "Where will you set up your handwashing place?"],
 ["water","Household","Safe drinking water","ncg",a=>a.hh_water===0,"How is this family making its water safe?",
  ["Water that looks clear can still carry germs. Treat all drinking water.","Boil it, or use chlorine as directed and wait 30 minutes, or use a filter.","Store treated water in a clean container with a lid, and pour it out; do not dip cups or hands into it."],
  "How will you treat your drinking water from today?"],
 ["lat","Household","Everyone uses a latrine","ncg",a=>a.hh_lat===0,"What spreads illness in the first picture, and what stops it in the second?",
  ["Faeces left in the open reach food and water through flies, feet and hands.","Every member of the household uses the latrine, every time.","Keep the latrine clean and the hole covered. Wash hands with soap afterwards."],
  "What is the next step for your household to have and use a latrine?"],
 ["feces","Household","Putting a child's stool in the latrine","moz",a=>a.hh_feces===0,"What does this mother do with her child's stool?",
  ["A young child's stool carries as many germs as an adult's.","Put the stool in the latrine straight away, wash the pot, and wash your hands and the child's hands with soap.","A child who can walk can learn to use the latrine or a pot."],
  "Where will you put your child's stool from today?"]
].map(q=>({id:q[0],grp:q[1],title:q[2],src:q[3],when:q[4],ask:q[5],msgs:q[6],commit:q[7]}));
const cpGet=id=>CPAGES.find(p=>p.id===id);
/* the pages that fit a visit: at most four, in the order of the list */
function cpFor(slot,a,p,kind){const due=kind==="c"?S.cfg.vax.filter(x=>ageD(p)>=x[1]-3&&!(p.vax||{})[x[0]]).length:0;
  return CPAGES.filter(c=>{try{return !!c.when(a,slot,p,due)&&(S.cfg.malaria!==false||(c.id!=="itn"&&c.id!=="fever"));}catch(e){return false;}}).slice(0,4).map(c=>c.id);}
const cpPic=c=>'<img src="pages/'+c.id+'.jpg" alt="" loading="lazy" style="width:100%;max-width:640px;display:block;margin:0 auto 8px;border:1px solid var(--line);border-radius:10px;background:#fff">';
function cpBody(c){return '<div class="card"><h2>'+esc(c.title)+"</h2>"+cpPic(c)+'<p class="small muted">Picture: '+esc(CPSRC[c.src])+'</p><div class="say">'+esc("What do you see in this picture? "+c.ask)+'</div><h3>Then explain</h3><ul style="margin:6px 0 10px 20px;padding:0;font-size:17px;line-height:1.45">'+c.msgs.map(m=>"<li>"+esc(m)+"</li>").join("")+'</ul><h3>Ask for a commitment</h3><div class="say">'+esc(c.commit)+'</div><p class="small muted">Ask what could make this difficult, and help the family to find a way. Praise what they already do well.</p></div>';}
function vPages(){const F=UI.f||{};
  if(F.pg&&cpGet(F.pg))return '<div class="row"><button data-act="cpback">‹ '+esc(t("Back"))+'</button></div><div class="note warn">'+CPDRAFT+"</div>"+cpBody(cpGet(F.pg));
  const G=["Pregnancy","Newborn","Child","Household"];
  return "<h1>Counselling pages</h1><p class='muted'>One page for each practice the visit form asks about. After a home visit the Register offers the pages that fit what you found. You can also open any page here, for a home visit, a Care Group meeting or a talk at the health facility.</p><div class='note warn'>"+CPDRAFT+"</div>"+
    G.map(g=>"<h2>"+g+'</h2><div class="grid">'+CPAGES.filter(c=>c.grp===g).map(c=>'<button class="card" data-act="cpopen" data-id="'+c.id+'" style="text-align:left;cursor:pointer"><img src="pages/'+c.id+'.jpg" alt="" loading="lazy" style="width:100%;height:120px;object-fit:cover;object-position:top;border-radius:8px;background:#fff"><b style="display:block;margin-top:6px">'+esc(c.title)+"</b></button>").join("")+"</div>").join("")+
    '<p class="small muted">'+esc(CPCREDIT)+"</p>";}
/* after a visit: the pages that fit, one at a time, and a record of what was counselled */
function vCounsel(){const F=UI.f,p=subj(F.kind,F.id),ps=F.pages.map(cpGet).filter(Boolean),i=Math.min(F.i||0,ps.length),a=F.a=F.a||{};
  let h="<h1>Counselling</h1><p class='muted'>"+nameOf(F.kind,p)+"</p>"+(F.dz?'<div class="note bad"><b>A danger sign was found and a referral has been made.</b> Help the family to leave for the health facility first. Counsel only if there is time while they prepare.</div>':"");
  if(i>=ps.length){return h+'<div class="card"><h2>Counselling recorded</h2>'+ps.map(c=>"<p>"+esc(c.title)+": "+(a[c.id]===1?"counselled, and the family agreed to try":a[c.id]===2?"counselled, no agreement yet":"not counselled today")+"</p>").join("")+'<div class="row"><button class="pri" data-act="cpdone">'+esc(t("Save"))+"</button></div></div>";}
  const c=ps[i];
  return h+'<p class="small muted">The visit is saved. From what you recorded, '+ps.length+" page"+(ps.length===1?" fits":"s fit")+" this visit. Page "+(i+1)+" of "+ps.length+'.</p><div class="note warn">'+CPDRAFT+"</div>"+cpBody(c)+
    '<div class="card"><div class="q'+(F.tried&&a[c.id]===undefined?" miss":"")+'"><label class="t">What happened with this page?</label><div class="seg"><button data-ans="'+c.id+'" data-v="1" class="'+(a[c.id]===1?"on":"")+'">Counselled: the family agreed to try</button><button data-ans="'+c.id+'" data-v="2" class="'+(a[c.id]===2?"on":"")+'">Counselled: no agreement yet</button><button data-ans="'+c.id+'" data-v="0" class="'+(a[c.id]===0?"on":"")+'">Not counselled today</button></div></div><div class="row"><button class="pri" data-act="cpnext">'+(i+1<ps.length?"Next page":"Finish")+"</button>"+(i>0?'<button data-act="cpprev">‹ '+esc(t("Back"))+"</button>":"")+"</div></div>";}
document.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const A=b.dataset.act;if(!A||!A.startsWith("cp"))return;const F=UI.f||{};
  if(A==="cpopen")return go("pages",{pg:b.dataset.id});
  if(A==="cpback")return go("pages");
  if(UI.view!=="counsel")return;
  if(A==="cpprev"){F.i=Math.max(0,(F.i||0)-1);F.tried=0;render();return window.scrollTo(0,0);}
  if(A==="cpnext"){const c=cpGet(F.pages[F.i||0]);if(c&&(F.a||{})[c.id]===undefined){F.tried=1;return keep();}F.i=(F.i||0)+1;F.tried=0;render();return window.scrollTo(0,0);}
  if(A==="cpdone"){const v=by("v",F.vid);if(v){v.cp=F.pages.map(id=>[id,(F.a||{})[id]||0]);put("v",v);}return go("person",{kind:F.kind,id:F.id});}
});
