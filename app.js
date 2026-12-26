const STORE = "mySchoolData_v1";
const days = ["Lunedì","Martedì","Mercoledì","Giovedì","Venerdì","Sabato"];
const defaultSubjects = ["Matematica","Fisica","Informatica","Italiano","Inglese","Storia","Scienze","Filosofia","Disegno","Scienze motorie"];
let data = loadData();

function loadData(){
  try{return JSON.parse(localStorage.getItem(STORE)) || {grades:[],lessons:[],tests:[],checkedTasks:[]};}
  catch{return {grades:[],lessons:[],tests:[],checkedTasks:[]};}
}
function save(){localStorage.setItem(STORE,JSON.stringify(data));renderAll();}
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function todayISO(){const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;}
function dateText(s){if(!s)return "";return new Date(s+"T12:00:00").toLocaleDateString("it-IT",{day:"2-digit",month:"short",year:"numeric"});}
function average(arr){return arr.length?arr.reduce((a,b)=>a+Number(b.value),0)/arr.length:null;}
function allSubjects(){
  return [...new Set([...defaultSubjects,...data.grades.map(x=>x.subject),...data.lessons.map(x=>x.subject),...data.tests.map(x=>x.subject)].filter(Boolean))].sort((a,b)=>a.localeCompare(b,"it"));
}
function subjectGrades(subject){return data.grades.filter(g=>g.subject.toLowerCase()===subject.toLowerCase());}
function neededNextGrade(arr,target=6){
  if(!arr.length)return null;
  return target*arr.length+target-arr.reduce((s,g)=>s+Number(g.value),0);
}
function toast(msg){const el=document.getElementById("toast");el.textContent=msg;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2300);}
function switchTab(id){
  document.querySelectorAll(".tab").forEach(b=>b.classList.toggle("active",b.dataset.tab===id));
  document.querySelectorAll(".view").forEach(v=>v.classList.toggle("active",v.id===id));
}
document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>switchTab(b.dataset.tab)));
document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>switchTab(b.dataset.go)));
document.getElementById("todayLabel").textContent=new Date().toLocaleDateString("it-IT",{weekday:"long",day:"numeric",month:"long"});

document.getElementById("gradeDate").value=todayISO();
document.getElementById("testDate").min=todayISO();

document.getElementById("gradeForm").addEventListener("submit",e=>{
  e.preventDefault();
  const subject=document.getElementById("gradeSubject").value.trim();
  const value=Number(document.getElementById("gradeValue").value);
  if(!subject||value<1||value>10){toast("Inserisci una materia e un voto da 1 a 10.");return;}
  data.grades.push({id:crypto.randomUUID(),subject,value,date:document.getElementById("gradeDate").value,type:document.getElementById("gradeType").value,note:document.getElementById("gradeNote").value.trim()});
  e.target.reset();document.getElementById("gradeDate").value=todayISO();save();toast("Voto salvato!");
});
document.getElementById("lessonForm").addEventListener("submit",e=>{
  e.preventDefault();
  const start=document.getElementById("lessonStart").value,end=document.getElementById("lessonEnd").value;
  if(end<=start){toast("L'ora di fine deve essere successiva all'inizio.");return;}
  data.lessons.push({id:crypto.randomUUID(),day:Number(document.getElementById("lessonDay").value),subject:document.getElementById("lessonSubject").value.trim(),start,end,room:document.getElementById("lessonRoom").value.trim()});
  e.target.reset();document.getElementById("lessonStart").value="08:00";document.getElementById("lessonEnd").value="09:00";save();toast("Lezione aggiunta!");
});
document.getElementById("testForm").addEventListener("submit",e=>{
  e.preventDefault();
  const date=document.getElementById("testDate").value;
  if(!date){toast("Inserisci la data della verifica.");return;}
  data.tests.push({id:crypto.randomUUID(),subject:document.getElementById("testSubject").value.trim(),date,type:document.getElementById("testType").value,topic:document.getElementById("testTopic").value.trim()});
  e.target.reset();document.getElementById("testDate").min=todayISO();save();toast("Impegno aggiunto!");
});

function renderGrades(){
  const subjects=[...new Set(data.grades.map(g=>g.subject))].sort((a,b)=>a.localeCompare(b,"it"));
  const box=document.getElementById("gradeSummary");
  if(!subjects.length){box.innerHTML='<div class="panel empty">Non hai ancora inserito voti. Aggiungi il primo voto qui sopra.</div>';return;}
  box.innerHTML=subjects.map(subject=>{
    const arr=subjectGrades(subject),avg=average(arr),need=neededNextGrade(arr);
    let needText;
    if(avg>=6)needText="Sei già almeno al 6. Continua a mantenere la media!";
    else if(need<=1)needText="Ti basta almeno 1 al prossimo voto per raggiungere il 6.";
    else if(need<=10)needText=`Per arrivare a 6 con il prossimo voto ti serve almeno <b>${Number(need.toFixed(2)).toLocaleString("it-IT")}</b>.`;
    else needText=`Con un solo voto non basta: anche prendendo 10 non raggiungeresti ancora il 6.`;
    return `<article class="subject-card"><div class="subject-top"><h3>${esc(subject)}</h3><div class="average ${avg<6?"low":"good"}">${avg.toFixed(2).replace(".",",")}</div></div><p class="subject-meta">${arr.length} ${arr.length===1?"voto":"voti"} · media aritmetica</p><div class="need">${needText}</div><div class="grade-chips">${arr.sort((a,b)=>a.date.localeCompare(b.date)).map(g=>`<span class="chip" title="${esc(g.type)} · ${dateText(g.date)}">${String(g.value).replace(".",",")}</span>`).join("")}</div><div class="small-actions"><button class="delete-btn" data-delete-grade="${arr.map(x=>x.id).join(",")}">Elimina voti materia</button></div></article>`;
  }).join("");
  box.querySelectorAll("[data-delete-grade]").forEach(b=>b.addEventListener("click",()=>{if(confirm("Eliminare tutti i voti di questa materia?")){const ids=b.dataset.deleteGrade.split(",");data.grades=data.grades.filter(g=>!ids.includes(g.id));save();}}));
}
function renderTimetable(){
  const box=document.getElementById("timetableGrid");
  box.innerHTML=days.map((day,i)=>{
    const lessons=data.lessons.filter(l=>l.day===i+1).sort((a,b)=>a.start.localeCompare(b.start));
    return `<article class="day-card"><h3>${day}</h3>${lessons.length?lessons.map(l=>`<div class="lesson"><strong>${esc(l.start)}–${esc(l.end)} · ${esc(l.subject)}</strong><span>${esc(l.room||"Aula non indicata")}</span><button class="delete-btn" data-delete-lesson="${l.id}">Rimuovi</button></div>`).join(""):'<p class="empty">Nessuna lezione inserita.</p>'}</article>`;
  }).join("");
  box.querySelectorAll("[data-delete-lesson]").forEach(b=>b.addEventListener("click",()=>{data.lessons=data.lessons.filter(l=>l.id!==b.dataset.deleteLesson);save();}));
}
function daysAway(date){const a=new Date(todayISO()+"T00:00:00"),b=new Date(date+"T00:00:00");return Math.round((b-a)/86400000);}
function renderTests(){
  const list=data.tests.slice().sort((a,b)=>a.date.localeCompare(b.date));
  const box=document.getElementById("testList");
  const future=list.filter(t=>daysAway(t.date)>=0);
  box.innerHTML=list.length?list.map(t=>{const n=daysAway(t.date),label=n===0?"Oggi":n===1?"Domani":n<0?"Passata":`Tra ${n} giorni`;return `<article class="test-item"><div><strong>${esc(t.subject)} · ${esc(t.type)}</strong><p>${dateText(t.date)}${t.topic?" · "+esc(t.topic):""}</p></div><div><span class="countdown">${label}</span><br><button class="delete-btn" data-delete-test="${t.id}">Rimuovi</button></div></article>`;}).join(""):'<div class="panel empty">Nessuna verifica inserita. Aggiungi le prossime date per costruire il tuo piano.</div>';
  box.querySelectorAll("[data-delete-test]").forEach(b=>b.addEventListener("click",()=>{data.tests=data.tests.filter(t=>t.id!==b.dataset.deleteTest);save();}));
  document.getElementById("upcomingCount").textContent=future.filter(t=>daysAway(t.date)<=14).length;
}
function renderDashboard(){
  const subjects=[...new Set(data.grades.map(g=>g.subject))];
  const means=subjects.map(s=>average(subjectGrades(s)));
  document.getElementById("overallAverage").textContent=means.length?(means.reduce((a,b)=>a+b,0)/means.length).toFixed(2).replace(".",","):"—";
  document.getElementById("belowCount").textContent=subjects.filter(s=>average(subjectGrades(s))<6).length;
  const low=subjects.map(s=>({s,a:average(subjectGrades(s))})).filter(x=>x.a<6).sort((a,b)=>a.a-b.a);
  document.getElementById("dashboardSubjects").innerHTML=low.length?low.map(x=>`<div class="lesson"><strong>${esc(x.s)} <span class="average low" style="float:right;font-size:16px">${x.a.toFixed(2).replace(".",",")}</span></strong><span>Da recuperare: punta al prossimo voto utile.</span></div>`).join(""):'<p class="empty">Nessuna materia sotto il 6, oppure non hai ancora inserito voti.</p>';
  const upcoming=data.tests.filter(t=>daysAway(t.date)>=0).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,4);
  document.getElementById("dashboardTests").innerHTML=upcoming.length?upcoming.map(t=>`<div class="lesson"><strong>${esc(t.subject)} · ${dateText(t.date)}</strong><span>${esc(t.type)}${t.topic?" · "+esc(t.topic):""}</span></div>`).join(""):'<p class="empty">Non hai verifiche future inserite.</p>';
  const tips=["Fai prima gli esercizi che non sai svolgere: sono quelli che ti insegnano di più.","Dopo aver studiato, chiudi il libro e prova a spiegare l'argomento a voce.","Dividi una verifica in piccoli ripassi nei giorni precedenti.","Una pausa breve tra due blocchi aiuta a mantenere la concentrazione.","Controlla gli errori degli esercizi: spesso indicano cosa ripassare."];
  document.getElementById("dailyTip").textContent=tips[new Date().getDay()%tips.length];
}
function renderSubjectsDatalist(){document.getElementById("subjectOptions").innerHTML=allSubjects().map(s=>`<option value="${esc(s)}">`).join("");}

function generatePlan(){
  const hours=Number(document.getElementById("studyHours").value),gym=document.getElementById("gymDays").value.toLowerCase();
  const weekDays=["Lunedì","Martedì","Mercoledì","Giovedì","Venerdì","Sabato","Domenica"];
  const priorityMap={};
  [...new Set([...defaultSubjects,...data.grades.map(g=>g.subject),...data.tests.map(t=>t.subject)])].forEach(s=>{
    const arr=subjectGrades(s),avg=average(arr);
    priorityMap[s]=avg===null?1.5:avg<5?4:avg<6?3:avg<6.5?2:1;
  });
  const upcoming=data.tests.filter(t=>daysAway(t.date)>=0).sort((a,b)=>a.date.localeCompare(b.date));
  const tasksByDay=weekDays.map((day,i)=>({day,tasks:[]}));
  // Allocate study blocks across Monday-Saturday, with a lighter Sunday review.
  const availableSubjects=[...new Set([...data.grades.map(g=>g.subject),...data.tests.map(t=>t.subject),...defaultSubjects.slice(0,3)])];
  for(let i=0;i<7;i++){
    const dayObj=tasksByDay[i];
    if(i===6){dayObj.tasks.push({title:"Ripasso leggero e preparazione zaino",detail:"20–30 minuti, poi pomeriggio libero",key:`${i}-review`});continue;}
    const hoursToday=i===5?Math.min(1.5,hours):hours;
    const dayName=dayObj.day.toLowerCase();
    const gymToday=gym.includes(dayName);
    const relevant=upcoming.filter(t=>{const d=daysAway(t.date);return d>=0&&d<=7-i;});
    let chosen;
    if(relevant.length) chosen=relevant.sort((a,b)=>(priorityMap[b.subject]||1)-(priorityMap[a.subject]||1))[0].subject;
    else chosen=availableSubjects.slice().sort((a,b)=>(priorityMap[b]||1)-(priorityMap[a]||1))[i%Math.max(1,availableSubjects.length)]||"Ripasso generale";
    const p=priorityMap[chosen]||1;
    const label=p>=3?"Priorità alta":p>=2?"Da consolidare":"Mantenimento";
    dayObj.tasks.push({title:`${chosen}: studio mirato`,detail:`${label} · ${Math.round(hoursToday*35)} min: teoria, esercizi e correzione`,key:`${i}-a`});
    if(hoursToday>=1.5){
      const other=availableSubjects.find(s=>s!==chosen)||"Ripasso generale";
      dayObj.tasks.push({title:`${other}: compiti o ripasso`,detail:`${Math.round(hoursToday*25)} min · completa gli esercizi assegnati`,key:`${i}-b`});
    }
    const testSoon=upcoming.find(t=>t.subject===chosen&&daysAway(t.date)<=3);
    if(testSoon)dayObj.tasks.push({title:`Preparazione ${testSoon.type.toLowerCase()} di ${chosen}`,detail:`${testSoon.topic?esc(testSoon.topic)+" · ":""}prova a ripetere senza guardare`,key:`${i}-c`});
    if(gymToday)dayObj.tasks.push({title:"Palestra",detail:"Allenamento e recupero: lascia spazio anche al riposo",key:`${i}-gym`,gym:true});
    else if(i<5)dayObj.tasks.push({title:"Tempo libero",detail:"Stacca dallo studio: amici, hobby e relax",key:`${i}-free`});
  }
  const box=document.getElementById("weeklyPlan");
  box.innerHTML=tasksByDay.map(d=>`<article class="plan-day"><h3>${d.day}${gym.toLowerCase().includes(d.day.toLowerCase())?'<span class="gym-tag">PALESTRA</span>':""}</h3>${d.tasks.map(t=>`<label class="plan-task ${data.checkedTasks.includes(t.key)?"done":""}"><input type="checkbox" data-task="${t.key}" ${data.checkedTasks.includes(t.key)?"checked":""}><span>${esc(t.title)}<small>${t.detail}</small></span></label>`).join("")}</article>`).join("");
  box.querySelectorAll("[data-task]").forEach(c=>c.addEventListener("change",()=>{const k=c.dataset.task;if(c.checked&&!data.checkedTasks.includes(k))data.checkedTasks.push(k);else data.checkedTasks=data.checkedTasks.filter(x=>x!==k);localStorage.setItem(STORE,JSON.stringify(data));c.closest(".plan-task").classList.toggle("done",c.checked);}));
}
document.getElementById("generatePlan").addEventListener("click",()=>{generatePlan();toast("Settimana aggiornata!");});
document.getElementById("exportData").addEventListener("click",()=>{
  const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");
  a.href=url;a.download="my-school-backup.json";a.click();URL.revokeObjectURL(url);toast("Backup esportato.");
});
document.getElementById("importData").addEventListener("change",async e=>{
  const f=e.target.files[0];if(!f)return;
  try{const imported=JSON.parse(await f.text());if(!Array.isArray(imported.grades)||!Array.isArray(imported.lessons)||!Array.isArray(imported.tests))throw Error();data={grades:imported.grades,lessons:imported.lessons,tests:imported.tests,checkedTasks:imported.checkedTasks||[]};save();toast("Backup importato!");}
  catch{toast("File di backup non valido.");}e.target.value="";
});
document.getElementById("resetData").addEventListener("click",()=>{if(confirm("Vuoi cancellare tutti i voti, gli orari e le verifiche salvati in questo browser? Esporta prima un backup se vuoi conservarli.")){data={grades:[],lessons:[],tests:[],checkedTasks:[]};save();toast("Dati cancellati.");}});
function renderAll(){renderGrades();renderTimetable();renderTests();renderDashboard();renderSubjectsDatalist();generatePlan();}
renderAll();
if("serviceWorker" in navigator && location.protocol.startsWith("http"))window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
