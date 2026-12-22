const $ = id => document.getElementById(id);
const money = n => new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",maximumFractionDigits:0}).format(Number(n)||0);
const uid = () => crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;
let goals = [], checkins = [], settings = {incomeTarget:5000, workoutTarget:3}, charts = {};
const starterGoals = [
  ["Complete at least one real estate transaction","Real Estate & Finance","Build a consistent pipeline and develop a sustainable real estate business.","High"],
  ["Reach $5,000 monthly income","Real Estate & Finance","Grow income from the current baseline, accounting for business costs and commission splits.","High"],
  ["Build and finish the game project","Programming","Primary programming project. Ship a playable version and keep learning by building.","High"],
  ["Develop the email agent","Programming","Secondary project; make steady progress without displacing the game project.","Medium"],
  ["Build cybersecurity skills","Cybersecurity","Maintain a separate learning track with practical exercises.","Medium"],
  ["Apply for an associate degree in engineering","Education","Find a transfer-friendly associate pathway toward a bachelor's degree.","High"],
  ["Complete outstanding VA benefits tasks","Life Admin","Track applications, claims, evidence, and follow-ups until resolved.","High"],
  ["Apply for Virginia notary commission","Life Admin","Complete the application and required steps.","Medium"],
  ["Build a consistent fitness routine","Fitness","Work out three times per week and work toward a weight under 200 lbs.","High"],
  ["Establish ongoing mental health support","Mental Health","Build sustainable support and routines; consider reconnecting with a qualified professional.","High"],
  ["Learn Spanish","Personal Development","Low-priority habit: short, consistent practice.","Low"],
  ["Read more books","Personal Development","Low-priority habit: make room for regular reading.","Low"]
];
function toast(msg){const el=$("toast");el.textContent=msg;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2400)}
function safe(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
async function init(){
  goals=await storeGetAll("goals"); checkins=await storeGetAll("checkins");
  const saved=await storeGetAll("settings"); saved.forEach(x=>settings[x.key]=x.value);
  if(!goals.length){for(const [title,category,description,priority] of starterGoals){await storePut("goals",{id:uid(),title,category,description,priority,status:"Active",createdAt:new Date().toISOString()});}goals=await storeGetAll("goals");}
  $("today-label").textContent=new Date().toLocaleDateString(undefined,{weekday:"long",month:"long",day:"numeric"}).toUpperCase();
  $("week-date").value=new Date().toISOString().slice(0,10);
  $("target-income").value=settings.incomeTarget;$("target-workouts").value=settings.workoutTarget;
  bindEvents(); renderAll();
  if("serviceWorker" in navigator && location.protocol!=="file:") navigator.serviceWorker.register("./service-worker.js").catch(()=>{});
}
function bindEvents(){
  document.querySelectorAll("[data-page]").forEach(b=>b.addEventListener("click",()=>navigate(b.dataset.page)));
  document.querySelectorAll("[data-goto]").forEach(b=>b.addEventListener("click",()=>navigate(b.dataset.goto)));
  $("checkin-form").addEventListener("submit",saveCheckin);
  $("add-goal-btn").addEventListener("click",()=>openGoal());
  $("goal-form").addEventListener("submit",saveGoal);
  $("save-settings").addEventListener("click",saveSettings);
  $("backup-btn").addEventListener("click",backup);
  $("restore-file").addEventListener("change",restore);
  $("clear-data").addEventListener("click",clearData);
  $("export-report").addEventListener("click",exportLatestReport);
}
function navigate(page){
  document.querySelectorAll(".page").forEach(p=>p.classList.toggle("active",p.id===`page-${page}`));
  document.querySelectorAll("[data-page]").forEach(b=>b.classList.toggle("active",b.dataset.page===page));
  const titles={overview:"Overview",goals:"Goals",checkin:"Weekly check-in",analytics:"Analytics",settings:"Data & settings"};
  $("page-title").textContent=titles[page]||"Overview";
  if(page==="analytics")renderAnalytics();
  window.scrollTo({top:0,behavior:"smooth"});
}
function activeGoals(){return goals.filter(g=>g.status!=="Completed")}
function renderAll(){renderOverview();renderGoals();renderAnalytics();renderHistory()}
function renderOverview(){
  const latest=[...checkins].sort((a,b)=>b.date.localeCompare(a.date))[0];
  const income=latest?.income ?? 2144, weight=latest?.weight ?? 270, workouts=latest?.workouts ?? 0;
  $("income-stat").textContent=money(income);$("income-target").textContent=money(settings.incomeTarget);
  $("income-bar").style.width=`${Math.min(100,income/settings.incomeTarget*100)}%`;
  $("weight-stat").innerHTML=`${weight} <small>lbs</small>`;$("weight-bar").style.width=`${Math.max(0,Math.min(100,(270-weight)/70*100))}%`;
  $("workout-stat").innerHTML=`${workouts} <small>/ ${settings.workoutTarget}</small>`;$("workout-bar").style.width=`${Math.min(100,workouts/settings.workoutTarget*100)}%`;
  $("goal-stat").textContent=activeGoals().length;$("goal-bar").style.width=`${Math.min(100,activeGoals().length/12*100)}%`;
  const top=activeGoals().sort((a,b)=>({High:0,Medium:1,Low:2}[a.priority]-{High:0,Medium:1,Low:2}[b.priority])).slice(0,5);
  $("overview-goals").innerHTML=top.length?top.map(g=>`<div class="goal-row"><div class="goal-icon">${categoryIcon(g.category)}</div><div class="goal-row-main"><strong>${safe(g.title)}</strong><small>${safe(g.category)}</small></div><span class="priority">${safe(g.priority)}</span></div>`).join(""):`<div class="empty-state">No active goals yet. Add one to get started.</div>`;
  $("latest-pulse").innerHTML=latest?`<strong>${new Date(latest.date+"T12:00:00").toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"})}</strong><p class="muted">${safe(latest.wins||"Check-in saved.")}</p><div class="tag">${latest.workouts||0} workouts</div>`:"Your first check-in will appear here.";
  drawOverviewChart();
}
function categoryIcon(c){return c.includes("Real")?"↗":c==="Fitness"?"◈":c==="Programming"?"⌘":c==="Cybersecurity"?"⌑":c==="Education"?"▣":c==="Mental Health"?"♡":"◎"}
function renderGoals(){
  $("goals-list").innerHTML=goals.length?goals.map(g=>`<article class="goal-card"><div class="goal-card-top"><div><h3>${safe(g.title)}</h3><div class="eyebrow">${safe(g.category)}</div></div><span class="priority">${safe(g.priority)}</span></div><p>${safe(g.description||"No description added.")}</p><div class="goal-meta"><span class="tag">${safe(g.status)}</span><span class="tag">Added ${new Date(g.createdAt).toLocaleDateString()}</span></div><div class="goal-actions"><button class="small-btn" onclick="editGoal('${g.id}')">Edit</button><button class="small-btn" onclick="deleteGoal('${g.id}')">Delete</button></div></article>`).join(""):`<div class="empty-state">No goals yet.</div>`;
}
function openGoal(g=null){
  $("goal-dialog-title").textContent=g?"Edit goal":"Add a goal";$("goal-id").value=g?.id||"";
  $("goal-title").value=g?.title||"";$("goal-category").value=g?.category||"Real Estate & Finance";
  $("goal-description").value=g?.description||"";$("goal-priority").value=g?.priority||"Medium";$("goal-status").value=g?.status||"Active";
  $("goal-dialog").showModal();
}
window.editGoal=id=>openGoal(goals.find(g=>g.id===id));
window.deleteGoal=async id=>{if(confirm("Delete this goal?")){await storeDelete("goals",id);goals=goals.filter(g=>g.id!==id);renderAll();toast("Goal deleted")}};
async function saveGoal(e){
  e.preventDefault();const id=$("goal-id").value||uid();
  const old=goals.find(g=>g.id===id);
  const g={id,title:$("goal-title").value.trim(),category:$("goal-category").value,description:$("goal-description").value.trim(),priority:$("goal-priority").value,status:$("goal-status").value,createdAt:old?.createdAt||new Date().toISOString()};
  if(!g.title)return;await storePut("goals",g);goals=await storeGetAll("goals");$("goal-dialog").close();renderAll();toast("Goal saved");
}
async function saveCheckin(e){
  e.preventDefault();
  const val=id=>$(id).value;
  const c={id:uid(),date:val("week-date"),income:numOrNull(val("income-input")),weight:numOrNull(val("weight-input")),workouts:Number(val("workouts-input")||0),gameHours:Number(val("game-hours")||0),emailHours:Number(val("email-hours")||0),cyberHours:Number(val("cyber-hours")||0),leads:Number(val("leads-input")||0),mood:numOrNull(val("mood-input")),sleep:numOrNull(val("sleep-input")),wins:val("wins-input").trim(),challenges:val("challenges-input").trim(),priorities:val("priorities-input").trim(),createdAt:new Date().toISOString()};
  const same=checkins.find(x=>x.date===c.date);if(same){if(!confirm("A check-in already exists for this date. Replace it?"))return;c.id=same.id}
  await storePut("checkins",c);checkins=await storeGetAll("checkins");$("checkin-form").reset();$("week-date").value=new Date().toISOString().slice(0,10);renderAll();navigate("overview");toast("Weekly check-in saved");
}
function numOrNull(v){return v===""?null:Number(v)}
async function saveSettings(){
  settings.incomeTarget=Math.max(1,Number($("target-income").value)||5000);settings.workoutTarget=Math.max(1,Number($("target-workouts").value)||3);
  await storePut("settings",{key:"incomeTarget",value:settings.incomeTarget});await storePut("settings",{key:"workoutTarget",value:settings.workoutTarget});renderOverview();toast("Targets updated");
}
function chart(id,type,labels,datasets){
  if(!window.Chart)return; if(charts[id])charts[id].destroy();
  const ctx=$(id);if(!ctx)return;
  charts[id]=new Chart(ctx,{type,data:{labels,datasets:datasets.map(d=>({...d,borderWidth:2,tension:.35,pointRadius:3,fill:false}))},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{labels:{color:"#aab4c2",boxWidth:9,font:{size:10}}}},scales:{x:{ticks:{color:"#8993a2",font:{size:9}},grid:{color:"#252b34"}},y:{beginAtZero:true,ticks:{color:"#8993a2",font:{size:9}},grid:{color:"#252b34"}}}}});
}
function ordered(){return [...checkins].sort((a,b)=>a.date.localeCompare(b.date))}
function drawOverviewChart(){const a=ordered().slice(-8);chart("overview-chart","line",a.map(x=>shortDate(x.date)),[{label:"Workouts",data:a.map(x=>x.workouts),borderColor:"#8da9ff"}])}
function renderAnalytics(){
  const a=ordered(),labels=a.map(x=>shortDate(x.date));
  chart("weight-chart","line",labels,[{label:"Weight (lbs)",data:a.map(x=>x.weight),borderColor:"#8da9ff"}]);
  chart("workout-chart","bar",labels,[{label:"Workouts",data:a.map(x=>x.workouts),backgroundColor:"#7895e8"}]);
  chart("hours-chart","bar",labels,[{label:"Game",data:a.map(x=>x.gameHours),backgroundColor:"#8da9ff"},{label:"Email agent",data:a.map(x=>x.emailHours),backgroundColor:"#77c9a2"},{label:"Cybersecurity",data:a.map(x=>x.cyberHours),backgroundColor:"#d9b477"}]);
  chart("leads-chart","bar",labels,[{label:"Contacts / follow-ups",data:a.map(x=>x.leads),backgroundColor:"#77c9a2"}]);
}
function shortDate(d){return new Date(d+"T12:00:00").toLocaleDateString(undefined,{month:"short",day:"numeric"})}
function renderHistory(){
  const a=[...checkins].sort((x,y)=>y.date.localeCompare(x.date));$("history-count").textContent=`${a.length} ${a.length===1?"entry":"entries"}`;
  $("history-list").innerHTML=a.length?a.map(x=>`<div class="history-item"><strong>${shortDate(x.date)}</strong><span>${safe((x.wins||"No wins entered").slice(0,85))}</span><b>${x.workouts} workouts · ${x.leads} contacts</b></div>`).join(""):`<div class="empty-state">Your saved check-ins will appear here.</div>`;
}
function reportText(c){
 return `# LIFE OS — Weekly Review\nWeek ending: ${c.date}\n\n## Numbers\n- Monthly income: ${c.income==null?"Not entered":money(c.income)} (target ${money(settings.incomeTarget)})\n- Weight: ${c.weight==null?"Not entered":c.weight+" lbs"}\n- Workouts: ${c.workouts}\n- Real estate contacts/follow-ups: ${c.leads}\n- Game development: ${c.gameHours} hours\n- Email agent: ${c.emailHours} hours\n- Cybersecurity: ${c.cyberHours} hours\n- Mood: ${c.mood==null?"Not entered":c.mood+"/10"}\n- Average sleep: ${c.sleep==null?"Not entered":c.sleep+" hours"}\n\n## Wins\n${c.wins||"Not entered"}\n\n## Challenges\n${c.challenges||"Not entered"}\n\n## Next week's priorities\n${c.priorities||"Not entered"}\n\nPlease compare this week with previous check-ins if available. Identify meaningful progress, neglected areas, and three realistic priorities for next week. Treat mood and sleep as personal observations, not clinical conclusions.`;
}
function download(name,content,type){const blob=new Blob([content],{type}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;a.click();URL.revokeObjectURL(url)}
function exportLatestReport(){const c=[...checkins].sort((a,b)=>b.date.localeCompare(a.date))[0];if(!c){toast("Save a check-in first");return}download(`life-os-weekly-${c.date}.md`,reportText(c),"text/markdown")}
async function backup(){
 const data={app:"LIFE OS",version:1,exportedAt:new Date().toISOString(),goals,checkins,settings};
 download(`life-os-backup-${new Date().toISOString().slice(0,10)}.json`,JSON.stringify(data,null,2),"application/json");toast("Backup downloaded");
}
async function restore(e){
 const f=e.target.files[0];if(!f)return;
 try{const d=JSON.parse(await f.text());if(d.app!=="LIFE OS"||!Array.isArray(d.goals)||!Array.isArray(d.checkins))throw Error("This doesn't look like a LIFE OS backup.");
  if(!confirm("Restore this backup? Existing goals and check-ins will be replaced."))return;
  await storeClear("goals");await storeClear("checkins");await storeClear("settings");
  for(const x of d.goals)await storePut("goals",x);for(const x of d.checkins)await storePut("checkins",x);
  for(const [key,value] of Object.entries(d.settings||{}))await storePut("settings",{key,value});
  goals=await storeGetAll("goals");checkins=await storeGetAll("checkins");settings={incomeTarget:5000,workoutTarget:3,...d.settings};$("target-income").value=settings.incomeTarget;$("target-workouts").value=settings.workoutTarget;renderAll();toast("Backup restored");
 }catch(err){alert(err.message||"Could not restore backup")}finally{e.target.value=""}
}
async function clearData(){
 if(!confirm("This permanently deletes all LIFE OS goals, check-ins, and settings from this browser. Download a backup first if you may need it. Continue?"))return;
 await storeClear("goals");await storeClear("checkins");await storeClear("settings");goals=[];checkins=[];settings={incomeTarget:5000,workoutTarget:3};await init();toast("App data deleted");
}
init().catch(err=>{console.error(err);alert("LIFE OS couldn't open its local database. Try using the app in Chrome or Edge.")});