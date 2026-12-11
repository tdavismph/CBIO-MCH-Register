/* ---------- counselling pages ----------
   One page for each practice the visit form asks about: a picture, an opening question, the messages and a commitment to ask for.
   The pictures come from Care Group flip charts published on caregroupinfo.org (see CPCREDIT). The messages were rewritten for
   this Register in line with current guidance. DRAFT FOR REVIEW: not yet pre-tested or clinically reviewed.
   After a visit is saved, the pages that fit what the visit found are offered (cpFor). */
const CPDRAFT="Draft for review: these pages have not yet been pre-tested or clinically reviewed.";
const CPCREDIT="Pictures: Care Group flip charts by Food for the Hungry and partners for Mozambique, South Sudan, Burundi and Uganda, and the Nurturing Care Group water, sanitation and hygiene module, produced with support from the United States Agency for International Development (USAID) and shared on caregroupinfo.org. Some pictures carry captions in Portuguese or Kirundi, or advice from the year they were drawn; follow the messages written on this page.";
const CPSRC={none:"",new:"drawn for the CBIO+ MCH Register (draft, for review in the project area)",moz:"Food for the Hungry, Mozambique",ssd:"Food for the Hungry, South Sudan",bur:"Food for the Hungry, Burundi",uga:"Food for the Hungry, Uganda",ncg:"Nurturing Care Groups"};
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
 ["eibf","Newborn","Breastfeeding in the first hour","moz",()=>false,"What is happening just after this birth?",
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
 ["ndanger","Newborn","Danger signs in a newborn","ssd",()=>false,"What is wrong with each of these babies?",
  ["Go to the health facility at once, by day or night, if the baby has any of these signs.","Not feeding well, or stopped feeding. Fast or difficult breathing.","Feels hot, or feels cold. Fits. Moves only when touched, or not at all.","Yellow skin or eyes in the first day, or yellow palms and soles. A cord that is red or has pus."],
  "Can you tell me three danger signs in a newborn?"],
 ["mdanger","Newborn","Danger signs in the mother after birth","moz",()=>false,"What is wrong with the woman in each picture?",
  ["Go to the health facility at once for any of these signs in the first six weeks.","Heavy bleeding: soaking more than one pad in an hour, or passing large clots.","Fever or chills. Bad-smelling discharge. Severe pain in the belly.","Severe headache, blurred vision or fits. Trouble breathing."],
  "Who in the family will take you to the facility if one of these signs appears?"],
 ["ebf","Newborn","Only breast milk for six months","moz",a=>a.n_ebf===0,"What are these two mothers doing?",
  ["Give only breast milk for the first six months: no water, tea, porridge or other milk.","Breast milk has all the food and water a baby needs, even in hot weather.","Feed whenever the baby wants, day and night, at least eight times in 24 hours. The more the baby suckles, the more milk you make.","Other drinks and foods bring germs and fill the baby's small stomach."],
  "Will you give only breast milk from today? What would make that hard?"],
 ["vax","Child","Vaccines on time","moz",(a,s,p,due)=>due>0,"What is this baby receiving?",
  ["Vaccines protect your child from measles, pneumonia, diarrhoea, polio and other diseases that kill.","Each vaccine works best at the age shown on the card. Take the child on the date written there.","A mild fever or a sore leg afterwards is normal and passes in a day or two.","Keep the card safe and bring it to every visit."],
  "On which day will you take the child for the vaccine that is due?"],
 ["ors","Child","Diarrhoea: ORS and zinc","bur",a=>a.c_ors===0||a.c_zinc===0||(a.c_now||[]).includes(0),"What is this mother giving her child?",
  ["Start ORS as soon as diarrhoea begins, and give it after every loose stool.","Give zinc once a day for the full 10 days, even after the diarrhoea stops: half a tablet under six months of age, a whole tablet from six months.","Keep breastfeeding and feeding. Offer extra food for two weeks afterwards.","Go to the health facility at once for blood in the stool, sunken eyes, a child who cannot drink, or a child who is very sleepy."],
  "Will you give the zinc every day until all ten days are done?"],
 ["pneu","Child","Cough with fast or difficult breathing","moz",a=>a.c_pneu===0||(a.c_now||[]).includes(1),"How can you tell that these children need a health worker?",
  ["Fast breathing, or the lower chest pulling in with each breath, is a sign of pneumonia.","Take the child to a health worker the same day. Pneumonia can kill within days.","Give the medicine for all the days prescribed, even when the child seems better.","Keep breastfeeding, and give extra fluids and food."],
  "If your child has fast breathing, where will you take the child, and how soon?"],
 ["fever","Child","Fever: a malaria test the same day","moz",a=>a.c_mal===0||(a.c_now||[]).includes(2),"What signs do you see in these children?",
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
 ["deworm","Child","Deworming every six months from one year","none",a=>a.c_deworm===0,"Why might a child who eats well still not grow well?",
  ["Worms live in the gut and take the child's food and blood. A child with worms grows slowly and tires easily.","From 12 months, every child needs deworming medicine every six months, with vitamin A.","It is given at the health facility and on child health days. Take the card.","Washing hands, using the latrine and wearing shoes help to keep worms away."],
  "When will you take the child for deworming medicine?"],
 ["partner","Household","Fathers at antenatal care and vaccinations","new",a=>a.p_partner===1||a.c_partner===1,"What is this father doing for his family today?",   // build 0.50: DRAFT for review
  ["When a husband or partner goes to at least one antenatal contact, he learns the danger signs in pregnancy and helps to make the birth plan. If something goes wrong, he can decide quickly to take her for care.","Going with the mother and baby to a vaccination visit shows the family that he values the vaccines. He hears when the next dose is due and can help them get there on time.","Many fathers here now go with their wives to the first antenatal contact and to a vaccination visit. Health workers welcome them.","If he cannot go, he can still help: paying for transport, caring for the other children, or reminding her of the date on the card."],
  "Which visit will he go to, and on what day?"],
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

/* Build 0.36: every page has a picture drawn for this Register (one family, one village, one drawing style), replacing the pictures taken from older flipcharts.
   The pictures show the practice being done by an ordinary family, with the husband, the mother-in-law, the father-in-law or a neighbour taking part, and the
   points added to each page speak to what others do and approve of (perceived social norms) and to the mother's confidence that she can do it (perceived self-efficacy).
   All are drafts for review in the project area. ask: a new opening question where the new picture needs one. add: points added after the existing ones. */
const CPNEW={"anc": {"add": ["Look at the bench: most pregnant women here now come for their checks, and many husbands come to the first one.", "Kerubo goes on market day, when she is in town anyway. Which day would be easiest for you?"]}, "ifa": {"add": ["Her mother-in-law reminds her each evening. Who could remind you?", "Kerubo keeps the tablets beside the cooking pots, so she sees them at supper. Where would you keep yours?"]}, "td": {"add": ["Nyaboke had the same vaccine when she was pregnant, and her child is strong.", "It is done at the same visit as your check. You only need to bring your card."]}, "itn": {"add": ["In most homes in this village the pregnant woman and the youngest children now sleep under the net.", "Ombati hangs it once and leaves it up. Tucking it in takes a minute. Who will hang yours?"]}, "meal": {"add": ["Her mother-in-law makes sure she eats first. Elders here know that a well-fed mother has a strong baby and an easier recovery.", "The extra food comes from the garden and the hens. What do you have at home that you could add?"]}, "hiv": {"add": ["Every pregnant woman is offered this test. It is routine, and nobody is singled out.", "Ombati came with her and was tested too. Would you like to ask your partner to come?"]}, "plan": {"add": ["Most women in this area now give birth at the facility, and families plan for it together.", "They save a little each week and have already spoken to the rider. Which part of your plan can you settle this week?"], "ask": "What is this family getting ready?"}, "pdanger": {"add": ["Families here do not wait or ask many people first. They go the same hour.", "Kerubo and Ombati had already agreed who to call and how to travel. Who would you call?"], "ask": "What is wrong with the woman in each picture? What is this family doing about it?"}, "eibf": {"add": ["The grandmother is glad to see it. Elders now know that the first yellow milk is the baby's first protection, and the nurses give every baby to the mother straight away.", "You do not have to manage alone: ask the midwife to help the baby latch."]}, "warm": {"add": ["Fathers and grandmothers in this village take their turn. Nobody laughs at a father who keeps his baby warm.", "It needs only a cloth and a hat. The first bath waits until tomorrow."]}, "cord": {"add": ["Grandmothers used what they had. Now that the facility gives the gel, they are choosing it for their grandchildren.", "Once a day for seven days, after washing your hands. If you have no gel, clean and dry is enough."]}, "pnc": {"add": ["Mothers here go back even when they and the baby feel well. That is when small problems are found.", "Kerubo did not go alone. Who will go with you, and on which day?"]}, "ndanger": {"add": ["Families here take a newborn at once, even at night. Nobody says wait until morning.", "They had the rider's number and the money ready. What do you need to have ready?"], "ask": "What is wrong with each of these babies? What is this family doing about it?"}, "mdanger": {"add": ["A mother's own health matters to the whole family. Husbands and mothers-in-law here act on these signs without delay.", "Decide today who takes you and who keeps the baby."], "ask": "What is wrong with the woman in each picture? Who is helping her?"}, "ebf": {"add": ["More and more mothers here give only breast milk, and their babies have less diarrhoea. The grandmother has seen it for herself.", "When someone offers water or porridge for the baby, Kerubo says: thank you, the nurse told me my milk is his water. What could you say?", "If you fear your milk is not enough, feed more often. More suckling makes more milk."]}, "vax": {"add": ["Look at the line: nearly every mother in this village brings her child on the day written on the card.", "Kerubo and Nyaboke walk together, so neither forgets. Who could you go with?"]}, "ors": {"add": ["Mothers here now ask for ORS and zinc by name. It is what the nurse gives her own children.", "Small sips with a spoon, again and again. If he vomits, wait ten minutes and go on. You can do this at home."]}, "pneu": {"add": ["Parents here do not wait to see whether fast breathing passes. They go the same day.", "You do not need to count. If the breathing looks fast or the chest pulls in, that is enough to go."], "ask": "What has this mother noticed, and what did she do next?"}, "fever": {"add": ["Families here test before they treat. Buying medicine without a test is becoming a thing of the past.", "The test takes fifteen minutes and is free at the facility. Which facility is nearest to you?"], "ask": "What is the nurse doing for this child with fever?"}, "fp": {"add": ["Many couples here now choose a method together before the baby starts other foods. It is seen as caring for the mother and the children they have.", "You do not have to decide today. The first step is only to go and ask. When could the two of you go?"]}, "cf": {"add": ["Grandmothers here now make the porridge thick, not thin, and add something to it each day.", "It comes from the family pot: mash what you have already cooked. What is in your kitchen today that you could mash?"]}, "mdd": {"add": ["Neighbours share what works. Nyaboke's child grew well on a little egg or omena each day.", "It does not have to be much or costly: one spoon of something from another food group at each meal."]}, "bf": {"add": ["Mothers here commonly breastfeed into the second year, and fathers are proud of it.", "He eats family food and still takes the breast. You do not have to choose between them."]}, "vita": {"add": ["On child health days the whole village brings its young children. Your volunteer will tell you the date.", "It is a few drops in the mouth, with no injection."]}, "deworm": {"add": ["Children here get the tablet at the same visit as vitamin A, so one trip covers both.", "He chews it like a sweet. It is free."], "ask": "What has the nurse just given this child, and what else keeps worms away?"}, "hw": {"add": ["Tippy taps are going up in compound after compound here. One neighbour builds one and the next copies it.", "Ombati made this in an hour from a jerrycan, a stick and string. Who in your home could make one this week?"]}, "water": {"add": ["Most families who have a small child now treat the water he drinks.", "Start with the baby's water only, if treating all of it is too much. Which way suits you: boiling or the solution?"]}, "lat": {"add": ["Households here help each other dig. A family without a latrine is becoming unusual.", "The next step can be small: choose the place this week, or ask two neighbours to help dig."]}, "feces": {"add": ["Mothers and grandmothers here now treat a baby's stool like an adult's. It goes in the latrine.", "A potty or an old basin kept by the door makes it quick. What could you use?"]}};
CPAGES.forEach(c=>{const n=CPNEW[c.id];c.src="new";if(n){if(n.ask)c.ask=n.ask;c.msgs=c.msgs.concat(n.add||[]);}});
const cpGet=id=>CPAGES.find(p=>p.id===id);
/* ----- Looking ahead (build 0.35) -----
   Most pages open when an answer shows a problem. These windows add the practices the family will need before the next visits,
   so that a mother hears about first foods before six months and not after. A window is a span of the pregnancy (days since the
   start, from the expected date of delivery) or of the child's age in days. Whoever visits inside the window, CHW or volunteer,
   is offered the page; once either has recorded it as counselled in that window it is not offered again.
   [page, "w" (pregnant woman) or "c" (child), first day, last day], in order of priority. DRAFT windows for review. */
const CPFWD=[
 ["pdanger","w",0,223],["plan","w",0,223],["partner","w",0,140],
 ["eibf","w",224,300],["cord","w",224,300],["warm","w",224,300],["pnc","w",224,300],["ebf","w",224,300],
 ["ndanger","c",0,6],["mdanger","c",0,6],["ebf","c",0,13],["cord","c",0,6],["warm","c",0,6],
 ["itn","c",3,27],["hw","c",3,27],
 ["vax","c",7,41],["partner","c",7,41],["fp","c",28,97],["ors","c",28,97],["pneu","c",28,97],["vax","c",42,97],["fever","c",42,134],
 ["fp","c",98,182],["cf","c",135,182],["ebf","c",98,150],["water","c",135,182],["hw","c",135,182],
 ["mdd","c",183,273],["vax","c",230,273],["bf","c",244,400],
 ["vita","c",320,365],["deworm","c",320,365],
 ["vax","c",500,547],["vita","c",500,547],["deworm","c",500,547],["bf","c",548,700]];
const CPPRI=["ebf","cf","fp","cord","warm","pnc","vax","ors","pneu","fever"];   // when a visit finds many problems, these pages come first
const cpMal=id=>S.cfg.malaria!==false||(id!=="itn"&&id!=="fever");
function cpAhead(p,kind){if(kind==="w"&&!(p.preg&&p.edd))return [];
  const x=kind==="w"?280-diff(p.edd,TODAY):ageD(p),vs=visitsOf(p.id).filter(v=>v.cp),out=[];
  for(const f of CPFWD){if(f[1]!==kind||x<f[2]||x>f[3]||out.includes(f[0])||!cpMal(f[0])||!cpGet(f[0]))continue;
    const d0=addD(TODAY,f[2]-x),d1=addD(TODAY,f[3]-x);
    if(vs.some(v=>v.date>=d0&&v.date<=d1&&v.cp.some(c=>c[0]===f[0]&&c[1]>0)))continue;   // already counselled in this window, by either worker
    out.push(f[0]);}
  return out;}
/* the pages for a visit: at most four. Pages opened by today's answers come first; when a page is also due looking ahead, one place is kept for it. */
/* window.CPLOOK=false gives the rule used before build 0.35 (pages from today's answers only, with three pages that always opened).
   The training manual uses it so that its older lessons run as written; the lesson on looking ahead leaves it on. */
const cpOld=(id,slot)=>(id==="eibf"&&slot==="P2")||((id==="ndanger"||id==="mdanger")&&(slot==="N1"||slot==="N3"));
function cpFor(slot,a,p,kind){const due=kind==="c"?S.cfg.vax.filter(x=>ageD(p)>=x[1]-3&&!(p.vax||{})[x[0]]).length:0;
  if(window.CPLOOK===false){const o=CPAGES.filter(c=>{try{return (cpOld(c.id,slot)||!!c.when(a,slot,p,due))&&cpMal(c.id)&&c.id!=="deworm";}catch(e){return false;}}).slice(0,4).map(c=>c.id);o.fw=[];return o;}
  const pri=id=>{const i=CPPRI.indexOf(id);return i<0?99:i;};
  const prob=CPAGES.filter(c=>{try{return !!c.when(a,slot,p,due)&&cpMal(c.id);}catch(e){return false;}}).map(c=>c.id).sort((x,y)=>pri(x)-pri(y));
  const fw=slot[0]==="F"||slot==="SK"?[]:cpAhead(p,kind).filter(id=>!prob.includes(id));   // a follow-up visit to a sick woman or child keeps to the illness
  const P=prob.slice(0,fw.length?3:4),F=fw.slice(0,4-P.length),out=P.concat(F);out.fw=F;return out;}
// build 0.52: the picture keeps its height while it loads, so that tapping an answer under it does not make the page jump to the top
const cpPic=c=>c.src==="none"?"":'<img src="pages/'+c.id+'.jpg" alt="" width="'+(c.id==="td"?681:1024)+'" height="571" style="width:100%;height:auto;aspect-ratio:'+(c.id==="td"?681:1024)+'/571;max-width:640px;display:block;margin:0 auto 8px;border:1px solid var(--line);border-radius:10px;background:#fff">';
function cpBody(c){const W="What do you see in this picture?",tr=trP(W)||trP(c.ask);
  return '<div class="card">'+trChip()+"<h2>"+pT(c.title)+"</h2>"+cpPic(c)+(c.src==="none"?'<p class="small muted">This page has no picture yet.</p><div class="say">'+pT(c.ask):'<p class="small muted">'+esc(t("Picture")+": "+t(CPSRC[c.src]))+'</p><div class="say">'+esc(pT1(W)+" "+pT1(c.ask))+(tr?'<span class="pen">'+esc(W+" "+c.ask)+"</span>":""))+"</div><h3>"+esc(pT1("Then explain"))+'</h3><ul style="margin:6px 0 10px 20px;padding:0;font-size:17px;line-height:1.45">'+c.msgs.map(m=>"<li>"+pT(m)+"</li>").join("")+"</ul><h3>"+esc(pT1("Ask for a commitment"))+'</h3><div class="say">'+pT(c.commit)+'</div><p class="small muted">'+esc(pT1("Ask what could make this difficult, and help the family to find a way. Praise what they already do well."))+"</p></div>";}
function vPages(){const F=UI.f||{};
  if(F.pg&&cpGet(F.pg))return '<div class="row"><button data-act="cpback">‹ '+esc(t("Back"))+'</button></div><div class="note warn">'+esc(t(CPDRAFT))+"</div>"+cpBody(cpGet(F.pg));
  const G=["Pregnancy","Newborn","Child","Household"];
  return "<h1>"+esc(pT1("Counselling pages"))+"</h1><p class='muted'>"+esc(t("One page for each practice the visit form asks about. After a home visit the Register offers up to four pages: those that fit what you found, and those the family will need before the next visits. You can also open any page here, for a home visit, a Care Group meeting or a talk at the health facility."))+"</p><div class='note warn'>"+esc(t(CPDRAFT))+"</div>"+
    G.map(g=>"<h2>"+esc(pT1(g))+'</h2><div class="grid">'+CPAGES.filter(c=>c.grp===g).map(c=>'<button class="card" data-act="cpopen" data-id="'+c.id+'" style="text-align:left;cursor:pointer">'+(c.src==="none"?'<div style="height:120px;border-radius:8px;background:var(--sunk)"></div>':'<img src="pages/'+c.id+'.jpg" alt="" loading="lazy" style="width:100%;height:120px;object-fit:cover;object-position:top;border-radius:8px;background:#fff">')+'<b style="display:block;margin-top:6px">'+pT(c.title)+"</b></button>").join("")+"</div>").join("")+
    '<p class="small muted">'+esc(CPCREDIT)+"</p>";}
/* after a visit: the pages that fit, one at a time, and a record of what was counselled */
function vCounsel(){const F=UI.f,p=subj(F.kind,F.id),ps=F.pages.map(cpGet).filter(Boolean),i=Math.min(F.i||0,ps.length),a=F.a=F.a||{};
  let h="<h1>"+esc(t("Counselling"))+"</h1><p class='muted'>"+nameOf(F.kind,p)+"</p>";
  if(i>=ps.length){return h+'<div class="card"><h2>'+esc(t("Counselling recorded"))+"</h2>"+ps.map(c=>"<p>"+esc(pT1(c.title))+": "+esc(t(a[c.id]===1?"counselled, and the family agreed to try":a[c.id]===2?"counselled, no agreement yet":"not counselled today"))+"</p>").join("")+'<div class="row"><button class="pri" data-act="cpdone">'+esc(t("Save"))+"</button></div></div>";}
  const c=ps[i];
  const ah=(F.fw||[]).includes(c.id);
  return h+'<p class="small muted">'+(lang==="en"?"The visit is saved. "+ps.length+" page"+(ps.length===1?"":"s")+" for this visit. Page "+(i+1)+" of "+ps.length+".":esc(t("The visit is saved.")+" "+t("Page")+" "+(i+1)+" / "+ps.length+"."))+'</p><p><span class="chip '+(ah?"info":"warn")+'">'+esc(t(ah?"Looking ahead: what the family needs before the next visits":"From today's answers"))+'</span></p><div class="note warn">'+esc(t(CPDRAFT))+"</div>"+cpBody(c)+
    '<div class="card"><div class="q'+(F.tried&&a[c.id]===undefined?" miss":"")+'"><label class="t">'+esc(t("What happened with this page?"))+'</label><div class="seg"><button data-ans="'+c.id+'" data-v="1" class="'+(a[c.id]===1?"on":"")+'">'+esc(t("Counselled: the family agreed to try"))+'</button><button data-ans="'+c.id+'" data-v="2" class="'+(a[c.id]===2?"on":"")+'">'+esc(t("Counselled: no agreement yet"))+'</button><button data-ans="'+c.id+'" data-v="0" class="'+(a[c.id]===0?"on":"")+'">'+esc(t("Not counselled today"))+'</button></div></div><div class="row"><button class="pri" data-act="cpnext">'+esc(t(i+1<ps.length?"Next page":"Finish"))+"</button>"+(i>0?'<button data-act="cpprev">‹ '+esc(t("Back"))+"</button>":"")+"</div></div>";}
document.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const A=b.dataset.act;if(!A||!A.startsWith("cp"))return;const F=UI.f||{};
  if(A==="cpopen")return go("pages",{pg:b.dataset.id});
  if(A==="cpback")return go("pages");
  if(UI.view!=="counsel")return;
  if(A==="cpprev"){F.i=Math.max(0,(F.i||0)-1);F.tried=0;render();return window.scrollTo(0,0);}
  if(A==="cpnext"){const c=cpGet(F.pages[F.i||0]);if(c&&(F.a||{})[c.id]===undefined){F.tried=1;return keep();}F.i=(F.i||0)+1;F.tried=0;render();return window.scrollTo(0,0);}
  if(A==="cpdone"){const v=by("v",F.vid);if(v){v.cp=F.pages.map(id=>[id,(F.a||{})[id]||0]);put("v",v);}return go("person",{kind:F.kind,id:F.id});}
});
