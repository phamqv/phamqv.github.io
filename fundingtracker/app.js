'use strict';
const $=id=>document.getElementById(id);
const seed=window.FUNDING_DATA||[];
const KEY='coinlab-funding-tracker-v1';
const stages=['Not started','Considering','In preparation','Submitted','Awarded','Not pursuing'];
const fits=['High','Med','Low'];
const STELLAR_ID='stellar-academic-grants';
const SNS_SUMMARY_ID='3d5e19be429034';
const views=[
 ['All detailed','All funding opportunities','Dated deadlines, rolling and recurring opportunities.'],
 ['Ireland','Ireland','Irish rolling calls and funding programmes to monitor.'],
 ['SNS JU','SNS JU','All nine Stream B topics and six related Stream C/D topics.'],
 ['Cluster 3','Horizon Cluster 3','Cybersecurity and civil security calls.'],
 ['Cluster 4','Horizon Cluster 4','Digital, AI bridging, industry and space opportunities.'],
 ['International','International funding','Bilateral, multilateral and mobility routes.'],
 ['Industry','Industry funding','Direct research awards and compute, hardware or credits.'],
 ['Other','Other funding','Cross-cutting funding programmes and framework watches.'],
 ['Shortlist','My shortlist','Funding calls you have saved for consideration.'],
 ['Pipeline','My application pipeline','Calls with saved notes or an active application stage.']
];
let storageOK=true, state;
function initial(){return {custom:[],records:{}}}
function load(){try{const s=JSON.parse(localStorage.getItem(KEY)||'null');return s&&Array.isArray(s.custom)&&s.records&&typeof s.records==='object'?s:initial()}catch{storageOK=false;return initial()}}
state=load();
let active='All detailed',calendarYear='',month=null,page=1,selectedId=null,perPage=18,printing=false;
function all(){return seed.concat(state.custom)}
function current(id){return all().find(x=>x.id===id)}
function record(id){return state.records[id]||{}}
function fit(row){return record(row.id).fit||row.fit}
function stage(row){return record(row.id).stage||'Not started'}
function stars(row){return !!record(row.id).star}
function save(){try{localStorage.setItem(KEY,JSON.stringify(state));storageOK=true;return true}catch{storageOK=false;toast('Browser storage is unavailable. Download a backup to preserve your changes.');return false}}
function patch(id,obj){state.records[id]={...record(id),...obj};return save()}
let toastTimer;
function toast(message){$('toast').textContent=message;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),3500)}
function today(){const pts=new Intl.DateTimeFormat('en-IE',{timeZone:'Europe/Dublin',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());return ['year','month','day'].map(x=>pts.find(p=>p.type===x).value).join('-')}
function node(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e}
function option(value,text=value){const e=node('option','',text);e.value=value;return e}
function badge(f){return node('span','fit '+f.toLowerCase(),f)}
function safeURL(raw){try{const u=new URL(raw);return ['http:','https:'].includes(u.protocol)?u.href:''}catch{return ''}}
function formatDate(raw){if(!raw)return '';return new Date(raw+'T12:00:00Z').toLocaleDateString('en-IE',{day:'2-digit',month:'short',year:'numeric',timeZone:'UTC'})}
const monthNames='January February March April May June July August September October November December'.split(' ');
const monthLabels='Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
// The first part is the live deadline/status. The part after | is planning
// guidance (a historic deadline, recurring schedule or review cycle), not a dated call.
function deadlineMain(r){return (r.deadline||'TBA').split(' | ')[0]}
function deadlineNote(r){return (r.deadline||'').split(' | ').slice(1).join(' | ')}
function summaryForSNS(r){const summary=current(SNS_SUMMARY_ID);return r.group==='SNS JU'&&summary&&(!r.date||r.date===summary.date)&&deadlineMain(r)===deadlineMain(summary)?summary:null}
function yearOf(r){
 if(/^20\d{2}-\d{2}-\d{2}$/.test(r.date))return r.date.slice(0,4);
 const p=summaryForSNS(r)||r;
 return (deadlineMain(p).match(/\b20\d{2}\b/)||(p.kind==='calendar'?(p.title.match(/\b20\d{2}\b/)||[]):[]))[0]||'';
}
function monthNum(r){
 if(/^20\d{2}-\d{2}-\d{2}$/.test(r.date))return Number(r.date.slice(5,7));
 const p=summaryForSNS(r)||r;
 if(!yearOf(p)||!(p.kind==='calendar'||p.group==='SNS JU'))return null;
 const t=deadlineMain(p).toLowerCase();
 if(/rolling|recurring|tba|monitor|closed|prior/.test(t))return null;
 const i=monthNames.findIndex((v,i)=>new RegExp('\\b(?:'+v.toLowerCase()+'|'+monthLabels[i].toLowerCase()+')\\b').test(t));return i===-1?null:i+1;
}
function isWatch(r){return /\b20\d{2} watchlist\b/i.test(r.section)}
function isUndated(r){return !r.date&&!monthNum(r)}
function matchesCalendarYear(r){
 const year=yearOf(r);
 if(!calendarYear||!year||year===calendarYear)return true;
 if(r.date)return false;
 const range=deadlineMain(r).match(/\b(20\d{2})\s*[–-]\s*(20\d{2}|\d{2})\b/);
 if(!range)return false;
 const end=Number(range[2].length===2?range[1].slice(0,2)+range[2]:range[2]);
 return Number(calendarYear)>=Number(range[1])&&Number(calendarYear)<=end;
}
function matchesCalendarMonth(r){return month===null||(month==='undated'?isUndated(r):monthNum(r)===month)}
function calendarDateKey(r){const y=yearOf(r),m=monthNum(r);return r.date||(y&&m?y+'-'+String(m).padStart(2,'0')+'-30':'9999-12-31')}
function isStellarOccurrence(r){return r.kind==='calendar'&&r.id.startsWith('cal-stellar-')}
function normalizedTitle(title){return title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()}
function callKey(r){return normalizedTitle(r.title)+'|'+r.date}
function hasPersonalRecord(r){const p=record(r.id);return !!(p.star||p.fit||p.notes?.trim()||(p.stage&&p.stage!=='Not started'))}
// Retain every original stable ID, including old calendar reminders. Show
// one detailed record in preference to its duplicate reminder unless the
// reminder has independent personal tracking information.
function isLegacyGrouped(r){return r.section==='Legacy grouped record'}
function uniqueCalls(){
 const rows=all().filter(r=>!isLegacyGrouped(r)||hasPersonalRecord(r)),detail=rows.filter(r=>r.kind!=='calendar');
 const keys=new Set(detail.map(callKey));
 const hasSNS=detail.some(r=>r.group==='SNS JU'&&summaryForSNS(r));
 const reminders=rows.filter(r=>r.kind==='calendar'&&(isStellarOccurrence(r)||hasPersonalRecord(r)||(!keys.has(callKey(r))&&!(r.id===SNS_SUMMARY_ID&&hasSNS))));
 const hasStellar=reminders.some(isStellarOccurrence);
 return detail.filter(r=>!(hasStellar&&r.id===STELLAR_ID)).concat(reminders);
}
function displayGroup(r){
 if(isStellarOccurrence(r)||r.id===STELLAR_ID)return 'Industry';
 if(r.group!=='Calendar')return r.group;
 const match=all().find(d=>d.kind!=='calendar'&&callKey(d)===callKey(r));
 if(match)return match.group;
 const t=r.title;
 if(/^SNS JU/i.test(t))return 'SNS JU';
 if(/^Horizon (?:Cluster|CL)\s*4/i.test(t))return 'Cluster 4';
 if(/^Horizon (?:Cluster|CL)\s*3/i.test(t))return 'Cluster 3';
 if(/^(?:Research Ireland|Trinity|Disruptive Technologies Innovation Fund)/i.test(t))return 'Ireland';
 if(/^Sopra Steria/i.test(t))return 'Industry';
 return 'International';
}
function calendar(){return uniqueCalls()}
function calendarYears(){const years=[...new Set(calendar().map(yearOf).filter(Boolean))].sort();return years}
function combineStellar(rows){
 const occurrences=rows.filter(isStellarOccurrence).sort((a,b)=>a.date.localeCompare(b.date));
 const master=current(STELLAR_ID);if(!occurrences.length||!master)return rows;
 const next=occurrences.find(r=>r.date>=today())||occurrences.at(-1);
 const deadline=occurrences.length===1?occurrences[0].deadline:calendarYear?
  occurrences.map(r=>Number(r.date.slice(8))+' '+monthLabels[Number(r.date.slice(5,7))-1]).join(' / ')+' '+calendarYear+(calendarYear==='2028'?' (recurring; verify)':' (recurring)'):
  typeof month==='number'?Number(next.date.slice(8))+' '+monthLabels[month-1]+' (recurring; verify)':
  'Quarterly: 31 Mar / 30 Jun / 30 Sep / 31 Dec';
 return rows.filter(r=>!isStellarOccurrence(r)).concat({...master,date:next.date,deadline});
}
function shortlist(){return all().filter(stars)}
// Verified type annotations use the existing section field; earlier topic
// records already mark official action types at the start of the budget.
const typeNames={RIA:'Research and Innovation Action',IA:'Innovation Action',CSA:'Coordination and Support Action',PCP:'Pre-commercial Procurement',COFUND:'Programme Co-fund Action'};
const budgetTypePattern=/^(RIA|IA|CSA|PCP|COFUND)(?:\s*[|·]\s*|$)/;
function sectionLabel(r){return (r.section||'').split(' | Type: ')[0]}
function fundingType(r){
 if(r.section==='Legacy grouped record')return '';
 const explicit=(r.section||'').split(' | Type: ')[1];if(explicit)return explicit;
 const b=(r.budget||'').match(budgetTypePattern);if(b)return b[1];
 const t=r.title.match(/\((RIA|IA|CSA|PCP|COFUND)\)\s*$/i);if(t)return t[1].toUpperCase();
 // Non-EU routes: these are descriptive instruments, not EU action types.
 if(/\bFellowship\b/i.test(r.title))return 'Fellowship';
 if(/\b(?:Research|Academic) Grants?\b/i.test(r.title))return 'Research grant';
 if(/\b(?:Research|Academic) Awards?\b/i.test(r.title))return 'Research award';
 if(/\b(?:Prize|Grand Prix)\b/i.test(r.title))return 'Prize';
 if(/\bResearch Credits\b/i.test(r.title))return 'Cloud credits';
 return '';
}
function budgetText(r){return (r.budget||'').replace(budgetTypePattern,'').trim()}
function fundingTypeLabel(t){return typeNames[t]?t+' — '+typeNames[t]:t}
function renderTypeOptions(){
 const el=$('typeFilter'),value=el.value;
 const first=['RIA','IA','CSA','PCP','COFUND'];
 const types=[...new Set(uniqueCalls().map(fundingType).filter(Boolean))].sort((a,b)=>{const ia=first.indexOf(a),ib=first.indexOf(b);return (ia<0?99:ia)-(ib<0?99:ib)||a.localeCompare(b)});
 el.replaceChildren(option('','All funding types'),...types.map(t=>option(t,fundingTypeLabel(t))));el.value=types.includes(value)?value:''
}
function hasNotes(r){return typeof record(r.id).notes==='string'&&record(r.id).notes.trim().length>0}
function pipeline(){return all().filter(r=>hasNotes(r)||['Considering','In preparation','Submitted','Awarded'].includes(stage(r)))}
function setView(name){active=name;page=1;$('search').value='';$('fitFilter').value='';$('typeFilter').value='';$('statusFilter').value='';$('sortFilter').value='date';render()}
function scope(){
 if(active==='All detailed')return uniqueCalls();
 if(active==='Shortlist')return shortlist();
 if(active==='Pipeline')return pipeline();
 return uniqueCalls().filter(r=>displayGroup(r)===active)
}
function filtered(){
 const q=$('search').value.trim().toLowerCase();const f=$('fitFilter').value;const s=$('statusFilter').value;const type=$('typeFilter').value;
 let rows=scope().filter(r=>matchesCalendarYear(r)&&matchesCalendarMonth(r));
 if(!['Shortlist','Pipeline'].includes(active))rows=combineStellar(rows);
 rows=rows.filter(r=>(!f||fit(r)===f)&&(!type||fundingType(r)===type)&&(!s||stage(r)===s)&&(!q||[r.title,displayGroup(r),sectionLabel(r),fundingType(r),fundingTypeLabel(fundingType(r)),r.description,r.budget,r.deadline,record(r.id).notes||''].join(' ').toLowerCase().includes(q)));
 const dateKey=calendarDateKey;
 const order=$('sortFilter').value;
 if(order==='date')rows.sort((a,b)=>dateKey(a).localeCompare(dateKey(b))||seed.indexOf(a)-seed.indexOf(b)||a.title.localeCompare(b.title));
 if(order==='fit')rows.sort((a,b)=>fits.indexOf(fit(a))-fits.indexOf(fit(b))||dateKey(a).localeCompare(dateKey(b)));
 if(order==='title')rows.sort((a,b)=>a.title.localeCompare(b.title))
 return rows;
}
function renderStats(){
 const allRows=combineStellar(uniqueCalls());
 $('calendarCount').textContent=allRows.length;
 $('highCount').textContent=allRows.filter(r=>fit(r)==='High').length;
 $('shortCount').textContent=shortlist().length;
 $('progressCount').textContent=all().filter(r=>stage(r)==='In preparation').length;
}
function renderMonths(){
 const years=calendarYears(), yearSelect=$('calendarYear');
 if(calendarYear&&!years.includes(calendarYear))calendarYear=years.includes(today().slice(0,4))?today().slice(0,4):years[0]||'';
 yearSelect.replaceChildren(option('','All years'),...years.map(y=>option(y)));yearSelect.value=calendarYear;
 const chart=$('monthChart');chart.replaceChildren();chart.hidden=false;$('clearMonth').disabled=month===null;
 $('calendarHint').textContent=(calendarYear?calendarYear+' · all calls.':'All years · all calls.')+' Select a month or Rolling / TBA to filter the list.';
 const yearRows=calendar().filter(matchesCalendarYear);
 const undatedCount=yearRows.filter(isUndated).length;
 $('undatedBtn').textContent='Rolling / TBA ('+undatedCount+')';
 $('undatedBtn').setAttribute('aria-pressed',String(month==='undated'));
 const counts=Array.from({length:12},(_,i)=>combineStellar(yearRows.filter(r=>monthNum(r)===i+1)).length);const max=Math.max(1,...counts);
 monthLabels.forEach((label,i)=>{
   const b=node('button','month'+(month===i+1?' active':''));b.type='button';b.setAttribute('aria-label',label+' '+(calendarYear||'all years')+': '+counts[i]+' dated entries');b.setAttribute('aria-pressed',String(month===i+1));
   b.append(node('span','month-n',counts[i]));const bar=node('span','bar');bar.style.height=(counts[i]?Math.max(4,counts[i]/max*49):3)+'px';b.append(bar,node('span','month-l',label));b.addEventListener('click',()=>setPeriod(month===i+1?null:i+1));chart.append(b)
 });
 const n=calendar().filter(r=>r.date&&r.date>=today()).sort((a,b)=>a.date.localeCompare(b.date))[0];const el=$('nextDeadline');el.replaceChildren();if(n){el.append(node('strong','','Next upcoming deadline (all years): '+formatDate(n.date)));const b=node('button','',isStellarOccurrence(n)?current(STELLAR_ID)?.title||n.title:n.title);b.addEventListener('click',()=>openDetail(isStellarOccurrence(n)?STELLAR_ID:n.id));el.append(b)}else el.append(node('span','','No upcoming exact dates in the current calendar.'))
}
function renderTabs(){
 const tabs=$('tabs');tabs.replaceChildren();
 views.forEach(([key,label])=>{const b=node('button','tab'+(active===key?' active':''),key==='All detailed'?'All calls':key==='Shortlist'?'My shortlist':key==='Pipeline'?'Pipeline':key);b.type='button';b.setAttribute('aria-current',active===key?'page':'false');b.addEventListener('click',()=>setView(key));tabs.append(b)});
}
function renderRows(){
 const rows=filtered(),pages=Math.max(1,Math.ceil(rows.length/perPage));page=Math.max(1,Math.min(page,pages));
 const v=views.find(x=>x[0]===active);
 const period=month==='undated'?'Rolling / TBA':month?monthLabels[month-1]:'';
 const label=[period,calendarYear].filter(Boolean).join(' · ');
 $('viewTitle').textContent=(v?.[1]||active)+(label?' · '+label:'');
 $('viewCaption').textContent=v?.[2]||'';
 for(const f of fits)$('filter'+f).setAttribute('aria-pressed',String($('fitFilter').value===f));
 $('resultsCount').textContent=rows.length+' '+(rows.length===1?'entry':'entries')+' · '+(printing||rows.length===0?'':('showing '+((page-1)*perPage+1)+'–'+Math.min(page*perPage,rows.length)));
 const tb=$('results');tb.replaceChildren();
 for(const r of printing?rows:rows.slice((page-1)*perPage,page*perPage)){
  const tr=node('tr');
  const starTd=node('td');const star=node('button','star'+(stars(r)?' on':''),stars(r)?'★':'☆');star.setAttribute('aria-label',(stars(r)?'Remove from':'Add to')+' shortlist: '+r.title);star.setAttribute('aria-pressed',String(stars(r)));star.addEventListener('click',()=>{patch(r.id,{star:!stars(r)});render();toast(stars(r)?'Added to shortlist':'Removed from shortlist')});starTd.append(star);
  const titleTd=node('td');const title=node('button','call-title',r.title);title.addEventListener('click',()=>openDetail(r.id));titleTd.append(title);const meta=node('div','call-sub call-meta');const type=fundingType(r);if(type){const tag=node('span','funding-type',type);tag.title=fundingTypeLabel(type);meta.append(tag)}meta.append(node('span','call-meta-text',[displayGroup(r),sectionLabel(r),budgetText(r)].filter(Boolean).join(' · ')));titleTd.append(meta);
  if(active==='Pipeline'&&hasNotes(r)){const notes=node('div','pipeline-notes');notes.append(node('span','pipeline-notes-label','Notes / next steps'),node('p','pipeline-notes-text',record(r.id).notes.trim()));titleTd.append(notes)}
  const dTd=node('td','date'+(r.date&&r.date<today()?' passed':''),deadlineMain(r));
  if(deadlineNote(r))dTd.append(node('small','date-note recurrence-note',deadlineNote(r)));
  if(r.date&&r.date<today())dTd.append(node('small','date-note','Deadline passed'));
  const fTd=node('td');fTd.append(badge(fit(r)));
  const statusTd=node('td');const sel=node('select','status-select');for(const s of stages)sel.append(option(s));sel.value=stage(r);sel.dataset.value=sel.value;sel.setAttribute('aria-label','Application stage: '+r.title);
  sel.addEventListener('change',()=>{patch(r.id,{stage:sel.value});render();toast('Application stage saved')});statusTd.append(sel,node('span','status-print',stage(r)));
  const dt=node('td');const db=node('button','details-btn','Details');db.addEventListener('click',()=>openDetail(r.id));dt.append(db);
  tr.append(starTd,titleTd,dTd,fTd,statusTd,dt);tb.append(tr);
 }
 $('empty').hidden=rows.length!==0;const pag=$('pager');pag.replaceChildren();if(rows.length>perPage&&!printing){const a=node('button','btn subtle','Previous');a.disabled=page<=1;a.onclick=()=>{page--;renderRows()};const b=node('button','btn subtle','Next');b.disabled=page>=pages;b.onclick=()=>{page++;renderRows()};pag.append(a,node('span','','Page '+page+' of '+pages),b)}
}
function render(){renderStats();renderMonths();renderTabs();renderTypeOptions();renderRows()}
function openDetail(id){const r=current(id);if(!r)return;selectedId=id;
 $('detailSection').textContent=[displayGroup(r),sectionLabel(r)].filter(Boolean).join(' · ');$('detailTitle').textContent=r.title;$('detailDeadline').textContent=r.deadline||'TBA';$('detailType').textContent=fundingTypeLabel(fundingType(r))||'Not specified';$('detailBudget').textContent=budgetText(r)||'See source';$('detailFit').replaceChildren(badge(r.fit));$('detailDescription').textContent=r.description||'No additional application conditions recorded.';const link=safeURL(r.url);$('detailSource').href=link||'#';$('detailSource').hidden=!link;
 $('detailStar').textContent=stars(r)?'Remove from shortlist':'Add to shortlist';
 $('detailStatus').value=stage(r);$('detailMyFit').value=record(id).fit||'';$('detailNotes').value=record(id).notes||'';$('deleteCustom').hidden=!r.custom;
 const panel=$('recurringDetails');panel.replaceChildren();panel.hidden=true;
 if(id===STELLAR_ID){
   panel.hidden=false;const details=node('details','recurring-list');
   details.append(node('summary','','Individual deadlines (optional tracking)'));
   const list=node('div','recurring-buttons');
   for(const date of calendar().filter(isStellarOccurrence).sort((a,b)=>a.date.localeCompare(b.date))){
    const b=node('button','btn subtle',formatDate(date.date)+(date.date.startsWith('2028')?' (verify)':'')+(stars(date)?' ★':''));
    b.type='button';b.onclick=()=>navigateDetail(date.id);list.append(b)
   }
   details.append(list);panel.append(details)
 }else if(isStellarOccurrence(r)){
   panel.hidden=false;const b=node('button','btn subtle','Back to recurring programme');b.type='button';b.onclick=()=>navigateDetail(STELLAR_ID);panel.append(b)
 }
 if(!$('detailDialog').open)$('detailDialog').showModal()
}
function navigateDetail(id){
 const saved=record(selectedId);
 const dirty=$('detailStatus').value!==stage(current(selectedId))||$('detailMyFit').value!==(saved.fit||'')||$('detailNotes').value!==(saved.notes||'');
 if(dirty&&!confirm('Discard unsaved changes to this entry?'))return;
 openDetail(id)
}
$('detailStar').onclick=()=>{if(!selectedId)return;patch(selectedId,{star:!record(selectedId).star});$('detailStar').textContent=record(selectedId).star?'Remove from shortlist':'Add to shortlist';render()};
$('saveDetail').onclick=()=>{if(!selectedId)return;const ok=patch(selectedId,{stage:$('detailStatus').value,fit:$('detailMyFit').value,notes:$('detailNotes').value});$('detailDialog').close();render();if(ok)toast('Application details saved')};
$('deleteCustom').onclick=()=>{if(!selectedId||!current(selectedId)?.custom)return;if(!confirm('Remove this custom funding call and its notes?'))return;state.custom=state.custom.filter(r=>r.id!==selectedId);delete state.records[selectedId];save();$('detailDialog').close();render();toast('Custom call removed')};
for(const s of stages)$('detailStatus').append(option(s));
function setPeriod(value){month=value;page=1;render()}
function resetPeriod(){calendarYear='';month=null}
$('statCalendar').onclick=()=>{resetPeriod();setView('All detailed')};
$('calendarYear').onchange=()=>{calendarYear=$('calendarYear').value;setPeriod(null)};
$('statHigh').onclick=()=>{resetPeriod();setView('All detailed');$('fitFilter').value='High';renderRows()};
$('statShortlist').onclick=()=>{resetPeriod();setView('Shortlist')};
$('statProgress').onclick=()=>{resetPeriod();setView('Pipeline');$('statusFilter').value='In preparation';renderRows()};
$('clearMonth').onclick=()=>setPeriod(null);
$('undatedBtn').onclick=()=>setPeriod(month==='undated'?null:'undated');
function toggleFitFilter(f){
 $('fitFilter').value=$('fitFilter').value===f?'':f;page=1;renderRows();
}
for(const f of fits)$('filter'+f).onclick=()=>toggleFitFilter(f);
for(const id of ['search','fitFilter','typeFilter','statusFilter','sortFilter'])$(id).addEventListener(id==='search'?'input':'change',()=>{page=1;renderRows()});
$('resetBtn').onclick=()=>{resetPeriod();setView(active)};
function download(name,contents,type){const blob=new Blob([contents],{type});const url=URL.createObjectURL(blob);const a=node('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)}
function csvCell(value){let v=String(value??'');if(/^[=+\-@\t\r]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"'}
$('csvBtn').onclick=()=>{const rows=filtered();const head=['Call','Group','Section','Action / funding type','Deadline','Date','Budget','COINLab fit','Stage','Shortlisted','Description','My notes','Official source'];const values=rows.map(r=>[r.title,r.group,sectionLabel(r),fundingType(r),r.deadline,r.date,budgetText(r),fit(r),stage(r),stars(r)?'Yes':'No',r.description,record(r.id).notes||'',r.url]);download('COINLab_funding_'+(calendarYear?calendarYear+'_':'')+active.replaceAll(' ','_')+'.csv','\ufeff'+[head,...values].map(line=>line.map(csvCell).join(',')).join('\r\n'),'text/csv;charset=utf-8');toast('Exported '+rows.length+' entries')};
$('printBtn').onclick=()=>{printing=true;renderRows();window.print();printing=false;renderRows()};
$('addBtn').onclick=()=>{$('addForm').reset();$('addDialog').showModal()};$('addClose').onclick=$('addCancel').onclick=()=>$('addDialog').close();
$('addForm').addEventListener('submit',e=>{e.preventDefault();const f=new FormData(e.target);const get=k=>String(f.get(k)||'').trim();const raw=get('url');if(raw&&!safeURL(raw)){toast('Enter a valid http or https source URL');return}if(!get('title'))return;const date=get('date');const id='custom-'+(crypto.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2));const r={id,title:get('title'),group:get('group'),section:'My added calls',fit:get('fit'),description:get('description'),url:safeURL(raw),deadline:get('deadline')||formatDate(date)||'TBA',date,budget:get('budget'),kind:'catalogue',custom:true};state.custom.push(r);save();$('addDialog').close();resetPeriod();setView(r.group==='Other'?'All detailed':r.group);$('search').value=r.title;renderRows();toast('Funding call added')});
$('backupBtn').onclick=()=>$('backupDialog').showModal();$('backupClose').onclick=()=>$('backupDialog').close();$('downloadBackup').onclick=()=>download('COINLab_funding_backup_'+today()+'.json',JSON.stringify({version:1,exportedAt:new Date().toISOString(),custom:state.custom,records:state.records},null,2),'application/json');
$('uploadBackup').onclick=()=>$('backupFile').click();
$('backupFile').addEventListener('change',async e=>{const file=e.target.files[0];e.target.value='';if(!file)return;try{
 const data=JSON.parse(await file.text());if(data.version!==1||!Array.isArray(data.custom)||!data.records||typeof data.records!=='object'||Array.isArray(data.records))throw Error('format');
 const cleanRows=data.custom.map(r=>{if(typeof r.id!=='string'||!r.id.startsWith('custom-')||typeof r.title!=='string'||!r.title.trim()||!fits.includes(r.fit))throw Error('row');const out={id:r.id,kind:'catalogue',custom:true};for(const k of ['title','group','section','fit','description','deadline','date','budget'])out[k]=typeof r[k]==='string'?r[k]:'';out.url=safeURL(r.url);return out});
 if(new Set(cleanRows.map(r=>r.id)).size!==cleanRows.length)throw Error('duplicate');
 const ids=new Set(seed.concat(cleanRows).map(r=>r.id));const records={};for(const [id,r] of Object.entries(data.records)){if(!ids.has(id)||!r||typeof r!=='object')continue;records[id]={star:!!r.star,stage:stages.includes(r.stage)?r.stage:'Not started',fit:fits.includes(r.fit)?r.fit:'',notes:typeof r.notes==='string'?r.notes:''}}
 if(!confirm('Replace your current browser-local notes, shortlist and custom calls with this backup?'))return;
 state={custom:cleanRows,records};save();$('backupDialog').close();resetPeriod();setView('All detailed');toast('Backup imported')
 }catch{toast('Could not read this tracker backup. Choose a valid JSON backup.')}
});
render();if(!storageOK)toast('Browser storage is unavailable. Use backups to keep your notes.');
else if(window.FUNDING_STORAGE_ERROR)toast('Live catalogue temporarily unavailable; showing the saved catalogue.');
