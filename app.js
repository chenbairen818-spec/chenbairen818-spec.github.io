"use strict";
(function(){
const DATA=window.MainlineData,TYPES=DATA.TYPES,DIMS=DATA.DIMENSIONS;
const $=id=>document.getElementById(id);
const KEY="mainline30.v1";
const blank=()=>({type:null,done:{},reviews:{},startedAt:null,completedAt:null});
let state=blank(),selected=null,activeWeek=0,posterUrl="",toastTimer;
try{const saved=JSON.parse(localStorage.getItem(KEY));if(saved&&TYPES[saved.type]){state=Object.assign(blank(),saved);selected=saved.type;}}catch(e){}
function save(){try{localStorage.setItem(KEY,JSON.stringify(state));return true;}catch(e){toast("保存失败，请不要清除浏览器数据");return false;}}
function toast(msg){const t=$("toast");t.textContent=msg;t.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove("show"),2200);}
function fmtDate(value){if(!value)return "尚未开始";const d=new Date(value);return d.getFullYear()+"."+String(d.getMonth()+1).padStart(2,"0")+"."+String(d.getDate()).padStart(2,"0");}
function doneCount(){return Object.keys(state.done).filter(k=>state.done[k]).length;}
function typeOrder(){return Object.keys(TYPES);}
function buildPlan(key){
 const parts=key.split("+"),a=DIMS[parts[0]],b=DIMS[parts[1]],t=TYPES[key],days=[];
 for(let w=0;w<4;w++){
   for(let j=0;j<6;j++){
     const primary=j%2===0,dim=primary?a:b,idx=w*3+Math.floor(j/2);
     days.push({day:days.length+1,week:w,title:dim.actions[idx],tag:dim.name+" · "+dim.unit,kind:"daily"});
   }
   days.push({day:days.length+1,week:w,title:t.weeks[w],tag:"本周主线 · 阶段成果",kind:"milestone"});
 }
 days.push({day:29,week:4,title:"整理30天行动证据："+t.proof,tag:t.kw+" · 成果验收",kind:"final"});
 days.push({day:30,week:4,title:"写下给下一个30天的三条规则：保留什么、停止什么、继续验证什么",tag:"完成复盘 · 下一周期",kind:"final"});
 return days;
}
function initTypes(){
 const grid=$("type-grid");grid.innerHTML="";
 typeOrder().forEach(key=>{const t=TYPES[key],b=document.createElement("button");b.className="type-chip"+(selected===key?" selected":"");b.setAttribute("data-type",key);b.setAttribute("aria-pressed",selected===key?"true":"false");b.innerHTML=t.kw+"<small>"+key.replace("+"," + ")+"</small>";b.addEventListener("click",()=>{selected=key;initTypes();$("build-plan").disabled=false;$("build-plan").textContent=state.type===key?"继续我的30天主线方案 →":"生成「"+t.kw+"」30天方案 →";});grid.appendChild(b);});
 if(selected){$("build-plan").disabled=false;$("build-plan").textContent=state.type===selected?"继续我的30天主线方案 →":"生成「"+TYPES[selected].kw+"」30天方案 →";}
}
$("hero-start").addEventListener("click",()=>$("type-select").scrollIntoView({behavior:"smooth",block:"start"}));
$("build-plan").addEventListener("click",()=>{
 if(!selected)return;
 if(state.type&&state.type!==selected&&(doneCount()>0||reviewedWeeks()>0)&&!confirm("更换关键词将清空当前关键词的打卡与复盘，并开启新方案。确定继续吗？"))return;
 if(state.type!==selected){state=blank();state.type=selected;activeWeek=0;save();}
 renderAll();go("v-report");
});
function go(id){
 if(!state.type&&id!=="v-home"){toast("先选择你的年度关键词");return;}
 document.querySelectorAll(".view").forEach(v=>v.classList.remove("active"));$(id).classList.add("active");
 $("bottom-nav").classList.toggle("show",id!=="v-home");
 document.querySelectorAll(".nav-btn").forEach(b=>b.classList.toggle("active",b.getAttribute("data-nav")===id));
 window.scrollTo(0,0);
}
document.querySelectorAll("[data-nav]").forEach(b=>b.addEventListener("click",()=>go(b.getAttribute("data-nav"))));
document.querySelectorAll("[data-reset]").forEach(b=>b.addEventListener("click",()=>{selected=state.type;initTypes();go("v-home");setTimeout(()=>$("type-select").scrollIntoView({block:"start"}),50);}));
function renderReport(){
 const t=TYPES[state.type];$("report-kw").textContent=t.kw;$("report-pair").textContent=state.type.split("+").map(k=>DIMS[k].name).join(" × ")+" / 2027";$("report-manifesto").textContent=t.manifesto;
 const blocks=[["核心矛盾",t.tension],["你的隐藏优势",t.lever],["本月避雷",t.warning]];
 $("report-blocks").innerHTML=blocks.map((x,i)=>'<div class="report-block"><div class="report-no">0'+(i+1)+'</div><div><h3>'+x[0]+'</h3><p>'+x[1]+'</p></div></div>').join("");
 $("report-notice").textContent="30天验收标准｜"+t.proof;
 $("week-goals").innerHTML=t.weeks.map((x,i)=>'<div class="week-goal"><strong>W'+(i+1)+'</strong><p>'+x+'</p></div>').join("");
}
function renderTabs(){
 const labels=["第1周","第2周","第3周","第4周","收束"];const tabs=$("week-tabs");tabs.innerHTML="";
 labels.forEach((label,i)=>{const b=document.createElement("button");b.className="week-tab"+(activeWeek===i?" active":"");b.textContent=label;b.setAttribute("aria-pressed",activeWeek===i?"true":"false");b.addEventListener("click",()=>{activeWeek=i;renderPlan();});tabs.appendChild(b);});
}
function renderPlan(){
 const plan=buildPlan(state.type),count=doneCount(),percent=Math.round(count/30*100);
 $("done-count").textContent=count;$("progress-percent").textContent=percent+"%";$("progress-fill").style.width=percent+"%";
 $("progress-label").textContent=count===30?"30天已完成":count?"进行中 · "+fmtDate(state.startedAt):"从今天开始";
 renderTabs();const list=$("day-list");list.innerHTML="";
 plan.filter(d=>d.week===activeWeek).forEach(d=>{const li=document.createElement("li");li.className="day"+(state.done[d.day]?" done":"");const marker=document.createElement("div");marker.className="day-marker";marker.innerHTML='<span class="day-dot">'+String(d.day).padStart(2,"0")+'</span>';const b=document.createElement("button");b.className="day-button";b.setAttribute("aria-pressed",state.done[d.day]?"true":"false");b.setAttribute("aria-label","第"+d.day+"天："+d.title+(state.done[d.day]?"，已完成":"，标记完成"));b.innerHTML='<div class="day-title">'+d.title+'</div><div class="day-meta">'+d.tag+(d.kind==="daily"?" · 点击完成":" · 点击记录阶段成果")+'</div>';b.addEventListener("click",()=>toggleDay(d.day));li.appendChild(marker);li.appendChild(b);list.appendChild(li);});
}
function toggleDay(day){
 const willDone=!state.done[day];if(willDone){state.done[day]=true;if(!state.startedAt)state.startedAt=new Date().toISOString();}else delete state.done[day];
 const count=doneCount();if(count===30&&!state.completedAt){state.completedAt=new Date().toISOString();toast("30天完成。你留下的不是愿望，是证据。");}else if(count<30)state.completedAt=null;
 save();renderPlan();renderPoster();
}
const QUESTIONS=["本周哪一个动作最有效？具体证据是什么？","哪里卡住了？是目标、方法，还是可用能量？","下周只调整什么？你准备停止什么？"];
function renderReviews(){
 const box=$("review-weeks");box.innerHTML="";
 for(let w=0;w<4;w++){
  const sec=document.createElement("section");sec.className="review-week";sec.innerHTML='<h3><span>WEEK 0'+(w+1)+'</span>第'+["一","二","三","四"][w]+'周复盘</h3>';
  QUESTIONS.forEach((q,qi)=>{const f=document.createElement("div");f.className="field";const id="review-"+w+"-"+qi;f.innerHTML='<label for="'+id+'">'+q+'</label><textarea id="'+id+'" placeholder="写真实的一点，比写完整的套话更有用"></textarea><div class="saved-note" id="saved-'+w+'-'+qi+'">输入后自动保存</div>';const ta=f.querySelector("textarea");ta.value=(state.reviews[w]&&state.reviews[w][qi])||"";ta.addEventListener("input",()=>{if(!state.reviews[w])state.reviews[w]={};state.reviews[w][qi]=ta.value;save();$("saved-"+w+"-"+qi).textContent="已保存 · "+new Date().toLocaleTimeString("zh-CN",{hour:"2-digit",minute:"2-digit"});renderPoster();});sec.appendChild(f);});box.appendChild(sec);
 }
}
function latestInsight(){for(let w=3;w>=0;w--){const v=state.reviews[w]&&state.reviews[w][0];if(v&&v.trim())return v.trim();}return TYPES[state.type]?TYPES[state.type].proof:"";}
function reviewedWeeks(){let n=0;for(let w=0;w<4;w++){if(state.reviews[w]&&Object.keys(state.reviews[w]).some(k=>state.reviews[w][k]&&state.reviews[w][k].trim()))n++;}return n;}
function renderPoster(){if(!state.type)return;const t=TYPES[state.type],count=doneCount();$("poster-kw").textContent=t.kw;$("poster-days").textContent=count;$("poster-stat").textContent="开始于 "+fmtDate(state.startedAt)+" · 完成 "+count+" 天 · 复盘 "+reviewedWeeks()+" 周";$("poster-quote").textContent=latestInsight();}
function renderAll(){if(!state.type)return;renderReport();renderPlan();renderReviews();renderPoster();}
function wrapText(ctx,text,x,y,maxW,lineH,maxLines){const chars=String(text||"").split("");let line="",lines=0;for(let i=0;i<chars.length;i++){if(ctx.measureText(line+chars[i]).width>maxW&&line){ctx.fillText(line,x,y);y+=lineH;lines++;line=chars[i];if(maxLines&&lines>=maxLines-1){line=chars.slice(i).join("");break;}}else line+=chars[i];}ctx.fillText(line,x,y);return y+lineH;}
async function makePoster(){
 await document.fonts.ready;const t=TYPES[state.type],count=doneCount(),cv=document.createElement("canvas");cv.width=1080;cv.height=1440;const c=cv.getContext("2d");
 c.fillStyle="#b0c6b3";c.fillRect(0,0,1080,1440);c.strokeStyle="rgba(0,0,0,.09)";c.lineWidth=1;
 for(let y=40;y<1440;y+=48){c.beginPath();c.moveTo(0,y);c.lineTo(1080,y);c.stroke();}for(let x=0;x<1080;x+=270){c.beginPath();c.moveTo(x,0);c.lineTo(x,1440);c.stroke();}
 c.strokeStyle="rgba(219,51,86,.5)";c.beginPath();c.moveTo(106,0);c.lineTo(106,1440);c.stroke();c.fillStyle="#000";for(let y=80;y<1400;y+=170){c.beginPath();c.arc(44,y,10,0,Math.PI*2);c.fill();}
 c.strokeStyle="#000";c.lineWidth=3;c.strokeRect(142,70,858,1300);c.fillStyle="#000";c.font="700 27px sans-serif";c.fillText("MAINLINE 30 / 2027",190,145);c.font="700 92px 'Noto Serif CJK SC','Songti SC',serif";c.fillText(t.kw,190,305);
 c.fillStyle="#db3356";c.font="900 250px 'Noto Serif CJK SC','Songti SC',serif";c.fillText(String(count),180,570);c.fillStyle="#000";c.font="700 35px sans-serif";c.fillText("/ 30 天",600,535);c.font="25px sans-serif";c.fillText("开始于 "+fmtDate(state.startedAt)+"  ·  复盘 "+reviewedWeeks()+" 周",190,635);
 c.beginPath();c.moveTo(190,700);c.lineTo(940,700);c.stroke();c.font="700 43px 'Noto Serif CJK SC','Songti SC',serif";let y=wrapText(c,t.manifesto,190,795,740,70,3);
 c.fillStyle="#db3356";c.font="700 24px sans-serif";c.fillText(count===30?"30 天完成证据":"我的阶段行动证据",190,y+45);c.fillStyle="#000";c.font="32px 'Noto Serif CJK SC','Songti SC',serif";wrapText(c,latestInsight(),190,y+115,740,54,4);
 c.font="24px sans-serif";c.fillText("主线30天 · 不是许愿，是留下证据",190,1310);posterUrl=cv.toDataURL("image/png");$("overlay-img").src=posterUrl;openOverlay();
}
function openOverlay(){$("overlay").classList.add("open");$("close-overlay").focus();}
function closeOverlay(){$("overlay").classList.remove("open");$("make-poster").focus();}
$("make-poster").addEventListener("click",()=>{makePoster().catch(()=>toast("生成失败，请再试一次"));});
$("download-poster").addEventListener("click",()=>{if(!posterUrl)return;const a=document.createElement("a");a.href=posterUrl;a.download="我的2027主线30天_"+TYPES[state.type].kw+".png";document.body.appendChild(a);a.click();document.body.removeChild(a);});
$("close-overlay").addEventListener("click",closeOverlay);$("overlay").addEventListener("click",e=>{if(e.target===$("overlay"))closeOverlay();});document.addEventListener("keydown",e=>{if(e.key==="Escape"&&$("overlay").classList.contains("open"))closeOverlay();});
$("clear-progress").addEventListener("click",()=>{if(!confirm("确定清空本机的打卡、复盘和开始日期吗？此操作无法撤回。"))return;const current=state.type;state=blank();state.type=current;selected=current;save();activeWeek=0;renderAll();toast("已清空，可以重新开始");});
initTypes();if(state.type)renderAll();
})();
