// Weather Pro v1.2.0 - Awesome Media Designs - FULL app.js
// Features: Home, Forecast 14-day, History, Rain Timeline, Travel, Farming, Moon, Voice, Favourites, Offline, Smart Alerts, Dynamic Background, Animated Weather, Graph, Radar, AQI, Clothing, Sun Path

let unit = localStorage.getItem('weather_unit') || 'c';
let current = { name:'Harare', country:'Zimbabwe', lat:-17.8252, lon:31.0335 };
try{ let s=JSON.parse(localStorage.getItem('weather_last')||'null'); if(s) current=s; }catch(e){}

let graphMode='temp';
let graphData={temps:[],rains:[],times:[],codes:[]};
let graphSelectedIdx=0;
let widgetOn=localStorage.getItem('weather_widget')==='1';
let smartAlertOn=localStorage.getItem('weather_smart_alert')==='1';
let voiceRate=1;
let travelFromCoord={lat:-17.8252,lon:31.0335,name:'Harare'};
let travelToCoord={lat:51.5074,lon:-0.1278,name:'London'};

function el(id){ return document.getElementById(id); }
let toastTimer=null;
function showToast(m,e=false){
  let t=el('toast'); if(!t) return;
  el('toastText').textContent=m; t.className=e?'show error':'show';
  t.querySelector('i').className=e?'fa-solid fa-circle-exclamation':'fa-solid fa-circle-check';
  clearTimeout(toastTimer); toastTimer=setTimeout(()=>t.classList.remove('show'),2800);
}
function toTemp(c){ return unit==='c' ? Math.round(c) : Math.round(c*9/5+32); }
function toSpeed(kmh){ return unit==='c' ? Math.round(kmh)+' km/h' : Math.round(kmh*0.621)+' mph'; }
function updateUnitUI(){ el('unitBtn').textContent=unit==='c'?'°C':'°F'; if(el('footerUnit')) el('footerUnit').textContent=unit==='c'?'°C':'°F'; }

function codeToInfo(code,isDay=1){
  if(code===0) return {text:'Clear Sky',icon:'fa-sun',color:'#fde047'};
  if(code===1) return {text:'Mainly Clear',icon:'fa-cloud-sun',color:'#fde047'};
  if(code===2) return {text:'Partly Cloudy',icon:'fa-cloud-sun',color:'#e2e8f0'};
  if(code===3) return {text:'Overcast',icon:'fa-cloud',color:'#cbd5e1'};
  if(code===45||code===48) return {text:'Foggy',icon:'fa-smog',color:'#cbd5e1'};
  if(code>=51&&code<=57) return {text:'Drizzle',icon:'fa-cloud-rain',color:'#93c5fd'};
  if(code>=61&&code<=67) return {text:'Rain',icon:'fa-cloud-showers-heavy',color:'#60a5fa'};
  if(code>=71&&code<=77) return {text:'Snow',icon:'fa-snowflake',color:'#fff'};
  if(code>=80&&code<=82) return {text:'Rain Showers',icon:'fa-cloud-rain',color:'#60a5fa'};
  if(code>=95&&code<=99) return {text:'Thunderstorm',icon:'fa-cloud-bolt',color:'#f59e0b'};
  return {text:'Clear',icon:'fa-sun',color:'#fde047'};
}
function windDir(deg){ const dirs=['N','NE','E','SE','S','SW','W','NW']; return dirs[Math.round(deg/45)%8]+' • '+Math.round(deg)+'°'; }

// ---------- PAGES ----------
function showPage(name){
  document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));
  document.getElementById('page-'+name).classList.add('active');
  document.querySelectorAll('.homeFooter button').forEach(b=>b.classList.toggle('active', b.dataset.page===name));
  window.scrollTo({top:0,behavior:'smooth'});
  if(name==='forecast') loadForecast14();
  if(name==='more') renderFavourites();
  if(name==='travel' && window._lastWeatherData) updateFarming(window._lastWeatherData);
}

// ---------- MAIN LOAD ----------
async function loadWeather(){
  el('cityName').textContent=current.name;
  el('countryName').textContent=current.country;
  el('dateText').textContent=new Date().toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'});
  el('currentCard').style.opacity='0.6';
  try{
    let url=`https://api.open-meteo.com/v1/forecast?latitude=${current.lat}&longitude=${current.lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,pressure_msl,wind_speed_10m,wind_direction_10m,visibility&hourly=temperature_2m,weather_code,precipitation_probability,uv_index&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max,precipitation_sum&timezone=auto&forecast_days=7`;
    let res=await fetch(url); let d=await res.json();
    window._lastWeatherData=d;
    renderCurrent(d); renderHourly(d); renderDaily(d);
    updateDynamicBackground(d); updateRainTimeline(d); loadHistory(); updateMoon(); updateFarming(d);
    localStorage.setItem('weather_last',JSON.stringify(current));
    localStorage.setItem('weather_offline',JSON.stringify(current));
    localStorage.setItem('weather_last_saved_time',Date.now().toString());
    updateOfflineUI(); refreshRadar(); loadAQI(); updateWidgetUI();
    el('currentCard').style.opacity='1';
  }catch(e){
    showToast('No internet - showing saved weather',true);
    el('currentCard').style.opacity='1';
    // Offline: try to show saved time
    updateOfflineUI();
  }
}

function renderCurrent(d){
  let c=d.current, info=codeToInfo(c.weather_code,c.is_day);
  el('tempMain').textContent=toTemp(c.temperature_2m);
  el('weatherIcon').innerHTML=`<i class="fa-solid ${info.icon}" style="color:${info.color}"></i>`;
  el('conditionBadge').textContent=info.text;
  el('feelsText').textContent=`Feels like ${toTemp(c.apparent_temperature)}° • High ${toTemp(d.daily.temperature_2m_max[0])}° Low ${toTemp(d.daily.temperature_2m_min[0])}°`;
  el('windVal').textContent=toSpeed(c.wind_speed_10m);
  el('humVal').textContent=c.relative_humidity_2m+'%';
  el('visVal').textContent=(c.visibility/1000).toFixed(1)+' km';
  el('pressVal').textContent=Math.round(c.pressure_msl)+' hPa';
  if(el('sunriseVal')) el('sunriseVal').textContent=d.daily.sunrise[0].slice(11,16);
  if(el('sunsetVal')) el('sunsetVal').textContent=d.daily.sunset[0].slice(11,16);
  el('rainVal').textContent=(d.daily.precipitation_probability_max[0]||0)+'%';
  el('rainAmt').textContent=d.daily.precipitation_sum[0]+' mm';
  el('feelsVal').textContent=toTemp(c.apparent_temperature)+'°';
  el('windDir').textContent=windDir(c.wind_direction_10m);
  if(d.hourly && d.hourly.uv_index) el('uvVal').textContent=Math.round(Math.max(...d.hourly.uv_index));
  let card=el('currentCard');
  if(c.weather_code===0) card.style.background='linear-gradient(160deg,#1e40af,#0ea5e9)';
  else if(c.weather_code>=61) card.style.background='linear-gradient(160deg,#1e293b,#334155)';
  else if(c.weather_code===3) card.style.background='linear-gradient(160deg,#475569,#64748b)';
  updateSunPath(d); updateClothing(d); updateAlerts(d);
}

function renderDaily(d){
  let list=el('dayList'); list.innerHTML='';
  let minAll=Math.min(...d.daily.temperature_2m_min), maxAll=Math.max(...d.daily.temperature_2m_max);
  d.daily.time.forEach((t,i)=>{
    let date=new Date(t+'T12:00:00'); let info=codeToInfo(d.daily.weather_code[i]);
    let low=toTemp(d.daily.temperature_2m_min[i]), high=toTemp(d.daily.temperature_2m_max[i]);
    let left=((d.daily.temperature_2m_min[i]-minAll)/(maxAll-minAll||1)*100);
    let width=((d.daily.temperature_2m_max[i]-d.daily.temperature_2m_min[i])/(maxAll-minAll||1)*100);
    let row=document.createElement('div'); row.className='dayRow';
    row.innerHTML=`<span style="min-width:52px;font-weight:700">${i===0?'Today':date.toLocaleDateString('en-GB',{weekday:'short'})}</span><i class="fa-solid ${info.icon}"></i><span style="min-width:38px;text-align:right;color:var(--muted)">${low}°</span><div class="range"><i style="left:${left}%;width:${Math.max(width,12)}%"></i></div><b style="min-width:38px;text-align:right">${high}°</b>`;
    list.appendChild(row);
  });
}

// ---------- GRAPH - FIXED ----------
function setGraphMode(m){
  graphMode=m;
  document.getElementById('tabTemp').classList.toggle('active',m==='temp');
  document.getElementById('tabRain').classList.toggle('active',m==='rain');
  drawGraph(graphSelectedIdx);
}
function renderHourly(d){
  let list=el('hourlyList'); list.innerHTML='';
  let now=new Date(); let startHour=now.getHours();
  graphData={temps:[],rains:[],times:[],codes:[]};
  for(let i=0;i<24;i++){
    let idx=startHour+i; if(idx>=d.hourly.time.length) break;
    let time=new Date(d.hourly.time[idx]); let info=codeToInfo(d.hourly.weather_code[idx]);
    let temp=toTemp(d.hourly.temperature_2m[idx]); let rain=d.hourly.precipitation_probability[idx]||0;
    graphData.temps.push(temp); graphData.rains.push(rain); graphData.times.push(time); graphData.codes.push(d.hourly.weather_code[idx]);
    let div=document.createElement('div'); div.className='hourCard'+(i===0?' active':'');
    div.innerHTML=`<small>${i===0?'Now':time.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}</small><i class="fa-solid ${info.icon}"></i><b>${temp}°</b><small>${rain}% rain</small>`;
    div.onclick=()=>selectGraphHour(i); list.appendChild(div);
  }
  requestAnimationFrame(()=>{ drawGraph(0); selectGraphHour(0); });
}
function selectGraphHour(i){
  graphSelectedIdx=i;
  document.querySelectorAll('.hourCard').forEach((c,idx)=>c.classList.toggle('active',idx===i));
  if(!graphData.times[i]) return;
  let label=i===0?'Now':graphData.times[i].toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});
  if(graphMode==='temp') el('graphSelected').textContent=`${label}: ${graphData.temps[i]}°`;
  else el('graphSelected').textContent=`${label}: ${graphData.rains[i]}% rain`;
  drawGraph(i);
}
function drawGraph(selectedIdx=0){
  let canvas=document.getElementById('hourlyChart'); if(!canvas||!graphData.temps.length) return;
  let dpr=window.devicePixelRatio||1;
  let cssW=canvas.parentElement.clientWidth||canvas.clientWidth||320; let cssH=150;
  canvas.style.width=cssW+'px'; canvas.style.height=cssH+'px';
  canvas.width=Math.round(cssW*dpr); canvas.height=Math.round(cssH*dpr);
  let ctx=canvas.getContext('2d'); ctx.setTransform(dpr,0,0,dpr,0,0); ctx.clearRect(0,0,cssW,cssH);
  let values=graphMode==='temp'?graphData.temps:graphData.rains;
  let max=Math.max(...values), min=Math.min(...values); let range=(max-min)||1;
  let padL=38, padR=14, padTop=28, padBottom=18; let W=cssW, H=cssH;
  let stepX=(W-padL-padR)/(values.length-1);
  ctx.strokeStyle='rgba(255,255,255,0.08)'; ctx.lineWidth=1; ctx.font='11px Inter'; ctx.textAlign='right';
  for(let g=0;g<=3;g++){
    let y=padTop+(H-padTop-padBottom)*g/3;
    ctx.beginPath(); ctx.moveTo(padL,y); ctx.lineTo(W-padR,y); ctx.stroke();
    ctx.fillStyle='#94a3b8'; ctx.fillText(Math.round(max-range*g/3)+(graphMode==='temp'?'°':'%'),padL-6,y+4);
  }
  let points=values.map((v,i)=>({x:padL+i*stepX,y:padTop+(H-padTop-padBottom)*(1-(v-min)/range)}));
  ctx.beginPath(); ctx.moveTo(points[0].x,H-padBottom); points.forEach(p=>ctx.lineTo(p.x,p.y)); ctx.lineTo(points[points.length-1].x,H-padBottom); ctx.closePath();
  let grad=ctx.createLinearGradient(0,padTop,0,H);
  if(graphMode==='temp'){ grad.addColorStop(0,'rgba(34,197,94,0.35)'); grad.addColorStop(1,'rgba(34,197,94,0)'); }
  else { grad.addColorStop(0,'rgba(59,130,246,0.4)'); grad.addColorStop(1,'rgba(59,130,246,0)'); }
  ctx.fillStyle=grad; ctx.fill();
  ctx.beginPath(); points.forEach((p,i)=>i===0?ctx.moveTo(p.x,p.y):ctx.lineTo(p.x,p.y));
  ctx.strokeStyle=graphMode==='temp'?'#22c55e':'#3b82f6'; ctx.lineWidth=2.5; ctx.lineJoin='round'; ctx.lineCap='round'; ctx.stroke();
  points.forEach((p,i)=>{
    let isSel=i===selectedIdx;
    ctx.beginPath(); ctx.arc(p.x,p.y,isSel?7:4.5,0,Math.PI*2);
    ctx.fillStyle=isSel?'#fff':(graphMode==='temp'?'#22c55e':'#3b82f6'); ctx.fill();
    ctx.strokeStyle='#0f172a'; ctx.lineWidth=1.5; ctx.stroke();
    if(i%3===0||isSel){ ctx.fillStyle='#fff'; ctx.font='bold 11px Inter'; ctx.textAlign='center'; ctx.fillText(values[i]+(graphMode==='temp'?'°':'%'),p.x,Math.max(p.y-10,12)); }
  });
  let labels=document.getElementById('graphLabels'); labels.innerHTML='';
  for(let i=0;i<values.length;i+=4){ let s=document.createElement('span'); s.textContent=i===0?'Now':graphData.times[i].toLocaleTimeString('en-GB',{hour:'2-digit'}); labels.appendChild(s); }
  canvas.onclick=(e)=>{
    let rect=canvas.getBoundingClientRect(); let x=e.clientX-rect.left;
    let idx=Math.round((x-padL)/stepX); idx=Math.max(0,Math.min(values.length-1,idx)); selectGraphHour(idx);
  };
}
window.addEventListener('resize',()=>{ if(graphData.temps.length) drawGraph(graphSelectedIdx); });

// ---------- DYNAMIC BACKGROUND + ANIMATED WEATHER ----------
function updateDynamicBackground(d){
  let code=d.current.weather_code, isDay=d.current.is_day;
  document.body.classList.remove('sunny','rainy','cloudy','night','sunset');
  let hour=new Date().getHours();
  if(!isDay) document.body.classList.add('night');
  else if(code>=61) document.body.classList.add('rainy');
  else if(code===3) document.body.classList.add('cloudy');
  else if(hour>=17&&hour<=19) document.body.classList.add('sunset');
  else document.body.classList.add('sunny');
  let card=el('currentCard'); let old=card.querySelector('.weatherAnim'); if(old) old.remove();
  let anim=document.createElement('div'); anim.className='weatherAnim';
  if(code>=61){ for(let i=0;i<20;i++){ let drop=document.createElement('div'); drop.className='rainDrop'; drop.style.left=Math.random()*100+'%'; drop.style.animationDelay=(Math.random()*0.8)+'s'; anim.appendChild(drop); } }
  else if(code>=71){ for(let i=0;i<15;i++){ let s=document.createElement('div'); s.className='snowFlake'; s.textContent='❄'; s.style.left=Math.random()*100+'%'; s.style.animationDelay=(Math.random()*4)+'s'; anim.appendChild(s); } }
  else if(code===0&&isDay){ let ray=document.createElement('div'); ray.className='sunRay'; anim.appendChild(ray); }
  card.appendChild(anim);
}

// ---------- SUN PATH ----------
function updateSunPath(d){
  if(!el('sunDot')) return;
  let sunrise=new Date(d.daily.sunrise[0]); let sunset=new Date(d.daily.sunset[0]); let now=new Date();
  let total=sunset-sunrise; let passed=Math.max(0,Math.min(total,now-sunrise));
  let pct=total>0?Math.round(passed/total*100):0;
  let leftMins=Math.max(0,Math.round((sunset-now)/60000)); let h=Math.floor(leftMins/60), m=leftMins%60;
  el('sunriseVal2').textContent=d.daily.sunrise[0].slice(11,16);
  el('sunsetVal2').textContent=d.daily.sunset[0].slice(11,16);
  el('sunNowText').textContent=now<sunrise?'Sun not up yet':now>sunset?'Sun has set':`${pct}% daylight passed`;
  el('daylightLeft').textContent=now>sunset?'0h 0m left':`${h}h ${m}m daylight left`;
  el('sunBarFill').style.width=pct+'%';
  let dot=el('sunDot'); dot.style.left=(5+(pct/100)*90)+'%'; dot.style.bottom=(8+Math.sin(pct/100*Math.PI)*52)+'px'; dot.style.opacity=now>sunset?'0.3':'1';
}

// ---------- CLOTHING ----------
function updateClothing(d){
  if(!el('clothTitle')) return;
  let temp=d.current.temperature_2m, rainProb=d.daily.precipitation_probability_max[0]||0, wind=d.current.wind_speed_10m, code=d.current.weather_code;
  let title='', text='', tags=[], icon='fa-shirt';
  if(temp<10){ title='Wear a warm jacket + layers'; text='It is cold. Wear a thick jacket, long pants, closed shoes. Add gloves if you go out early.'; tags=['🧥 Warm Jacket','🧣 Scarf','👖 Long Pants']; icon='fa-user-tie'; }
  else if(temp<18){ title='Wear a light jacket'; text='Cool weather. A light jacket or hoodie is perfect. Long pants, not shorts.'; tags=['🧥 Light Jacket','👖 Long Pants']; icon='fa-shirt'; }
  else if(temp<26){ title='T-shirt + light pants'; text='Nice weather. T-shirt is fine. Carry a light jacket for evening.'; tags=['👕 T-shirt','👖 Light Pants','🧢 Cap']; icon='fa-shirt'; }
  else { title='Wear light clothes + sunscreen'; text='Hot! Wear shorts, light t-shirt, sunglasses and sunscreen. Drink lots of water.'; tags=['🩳 Shorts','👕 Light T-shirt','🕶️ Sunglasses','🧴 Sunscreen']; icon='fa-sun'; }
  if(rainProb>50){ title+=' + Carry Umbrella'; text+=' Rain is likely today - carry an umbrella or raincoat.'; tags.push('☂️ Umbrella'); tags.push('🧥 Raincoat'); }
  if(code>=95){ text+=' Thunderstorm risk - stay indoors if you hear thunder.'; tags.push('⚡ Stay Indoors'); }
  if(wind>30){ text+=' Very windy - tie your hair, hold your hat.'; tags.push('💨 Windy'); }
  el('clothTitle').textContent=title; el('clothText').textContent=text; el('clothIcon').innerHTML=`<i class="fa-solid ${icon}"></i>`;
  el('clothTags').innerHTML=tags.map(t=>`<span>${t}</span>`).join('');
}

// ---------- ALERTS ----------
function updateAlerts(d){
  let box=el('alertsBox'); if(!box) return; box.innerHTML='';
  let alerts=[]; let rainProb=d.daily.precipitation_probability_max[0]||0; let rainAmt=d.daily.precipitation_sum[0]||0; let wind=d.current.wind_speed_10m; let maxT=d.daily.temperature_2m_max[0]; let minT=d.daily.temperature_2m_min[0];
  if(rainAmt>20||rainProb>80) alerts.push({type:'red',icon:'fa-cloud-showers-heavy',title:'Heavy Rain Expected',text:`${rainAmt}mm rain expected today, ${rainProb}% chance. Avoid flooding areas, carry umbrella.`});
  else if(rainProb>60) alerts.push({type:'orange',icon:'fa-cloud-rain',title:'Rain Likely Today',text:`${rainProb}% chance of rain. Carry an umbrella.`});
  if(wind>40) alerts.push({type:'red',icon:'fa-wind',title:'Strong Wind Warning',text:`Wind ${Math.round(wind)} km/h. Secure loose items, be careful outside.`});
  else if(wind>25) alerts.push({type:'orange',icon:'fa-wind',title:'Windy Conditions',text:`Wind ${Math.round(wind)} km/h. Hold hats and umbrellas tight.`});
  if(maxT>=32) alerts.push({type:'orange',icon:'fa-temperature-high',title:'Heat Alert',text:`High ${Math.round(maxT)}°. Drink water, stay in shade, wear sunscreen.`});
  if(minT<=5) alerts.push({type:'blue',icon:'fa-temperature-low',title:'Cold Morning',text:`Low ${Math.round(minT)}°. Wear warm clothes in the morning.`});
  if(d.current.weather_code>=95) alerts.push({type:'red',icon:'fa-cloud-bolt',title:'Thunderstorm Alert',text:'Thunderstorm in your area. Stay indoors, avoid open fields.'});
  if(alerts.length===0) box.innerHTML=`<div class="alertCard green"><i class="fa-solid fa-circle-check"></i><div><b>No alerts</b><p>Weather looks safe for now.</p></div></div>`;
  else alerts.forEach(a=>{ box.innerHTML+=`<div class="alertCard ${a.type}"><i class="fa-solid ${a.icon}"></i><div><b>${a.title}</b><p>${a.text}</p></div></div>`; });
}

// ---------- AQI ----------
async function loadAQI(){
  if(!el('aqiNum')) return;
  try{
    let url=`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${current.lat}&longitude=${current.lon}&current=pm2_5,pm10,ozone,us_aqi&forecast_days=1`;
    let r=await fetch(url); let j=await r.json(); let aqi=j.current.us_aqi;
    let text=aqi<=50?'Good - Safe to go outside':aqi<=100?'Moderate - Sensitive people be careful':aqi<=150?'Unhealthy for Sensitive':'Unhealthy - Limit outdoor time';
    let color=aqi<=50?'#22c55e':aqi<=100?'#f59e0b':'#ef4444';
    el('aqiNum').textContent=aqi; el('aqiNum').style.color=color; el('aqiText').textContent=text;
    el('aqiFill').style.width=Math.min(aqi/200*100,100)+'%'; el('aqiFill').style.background=color;
    el('pm25Val').textContent=(j.current.pm2_5||0).toFixed(1)+' µg'; el('pm10Val').textContent=(j.current.pm10||0).toFixed(1)+' µg'; el('o3Val').textContent=(j.current.ozone||0).toFixed(0)+' µg';
    el('aqiLabel').textContent='AQI '+aqi;
  }catch(e){ el('aqiText').textContent='AQI not available'; }
}

// ---------- RADAR ----------
function refreshRadar(){
  let frame=el('radarFrame'); if(!frame) return;
  frame.src=`https://www.rainviewer.com/map.html?loc=${current.lat},${current.lon},7&oFa=0&oC=1&oU=0&oCS=1&oF=0&oAP=1&rm=1&c=1&o=83&lm=1&layer=radar&sm=1&sn=1`;
  el('radarCity').textContent=current.name;
}

// ---------- 14-DAY + HISTORY + RAIN TIMELINE ----------
async function loadForecast14(){
  try{
    let url=`https://api.open-meteo.com/v1/forecast?latitude=${current.lat}&longitude=${current.lon}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16`;
    let r=await fetch(url); let j=await r.json();
    let list=el('dayList14'); list.innerHTML='';
    let minAll=Math.min(...j.daily.temperature_2m_min), maxAll=Math.max(...j.daily.temperature_2m_max);
    j.daily.time.slice(0,14).forEach((t,i)=>{
      let date=new Date(t+'T12:00:00'); let info=codeToInfo(j.daily.weather_code[i]);
      let low=toTemp(j.daily.temperature_2m_min[i]), high=toTemp(j.daily.temperature_2m_max[i]);
      let left=((j.daily.temperature_2m_min[i]-minAll)/(maxAll-minAll||1)*100);
      let width=((j.daily.temperature_2m_max[i]-j.daily.temperature_2m_min[i])/(maxAll-minAll||1)*100);
      list.innerHTML+=`<div class="dayRow"><span style="min-width:70px;font-weight:700">${i===0?'Today':date.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'})}</span><i class="fa-solid ${info.icon}"></i><span style="min-width:38px;text-align:right;color:var(--muted)">${low}°</span><div class="range"><i style="left:${left}%;width:${Math.max(width,12)}%"></i></div><b style="min-width:38px;text-align:right">${high}°</b><small style="min-width:36px;text-align:right;color:#60a5fa">${j.daily.precipitation_probability_max[i]||0}%</small></div>`;
    });
  }catch(e){}
}
async function loadHistory(){
  try{
    let today=new Date(); let yest=new Date(Date.now()-86400000);
    let fmtD=d=>d.toISOString().slice(0,10);
    let url=`https://api.open-meteo.com/v1/forecast?latitude=${current.lat}&longitude=${current.lon}&daily=temperature_2m_max,temperature_2m_min,weather_code&timezone=auto&start_date=${fmtD(yest)}&end_date=${fmtD(today)}`;
    let r=await fetch(url); let j=await r.json();
    let yMax=toTemp(j.daily.temperature_2m_max[0]), yMin=toTemp(j.daily.temperature_2m_min[0]);
    let tMax=toTemp(j.daily.temperature_2m_max[1]||j.daily.temperature_2m_max[0]);
    let diff=tMax-yMax;
    el('histYesterday').textContent=`${yMin}° - ${yMax}°`; el('histYesterdayCond').textContent=codeToInfo(j.daily.weather_code[0]).text;
    el('histToday').textContent=`${toTemp(j.daily.temperature_2m_min[1]||0)}° - ${tMax}°`; el('histTodayCond').textContent=codeToInfo(j.daily.weather_code[1]||0).text;
    el('historyDiff').textContent=diff===0?'Same as yesterday':diff>0?`🔺 ${diff}° warmer than yesterday`:`🔻 ${Math.abs(diff)}° cooler than yesterday`;
    el('historyNote').textContent=`Yesterday in ${current.name} was ${yMax}°. Today is ${tMax}°.`;
    drawHistoryChart([yMax,tMax]);
  }catch(e){}
}
function drawHistoryChart(vals){
  let c=el('historyChart'); if(!c) return;
  let dpr=window.devicePixelRatio||1; let w=c.parentElement.clientWidth||300; c.style.width=w+'px'; c.style.height='90px'; c.width=w*dpr; c.height=90*dpr;
  let ctx=c.getContext('2d'); ctx.setTransform(dpr,0,0,dpr,0,0); ctx.clearRect(0,0,w,90);
  let max=Math.max(...vals)+2, min=Math.min(...vals)-2;
  ctx.beginPath(); vals.forEach((v,i)=>{ let x=30+i*(w-60); let y=70-((v-min)/(max-min))*50; i===0?ctx.moveTo(x,y):ctx.lineTo(x,y); });
  ctx.strokeStyle='#22c55e'; ctx.lineWidth=3; ctx.stroke();
  vals.forEach((v,i)=>{ let x=30+i*(w-60); let y=70-((v-min)/(max-min))*50; ctx.beginPath(); ctx.arc(x,y,6,0,Math.PI*2); ctx.fillStyle='#22c55e'; ctx.fill(); ctx.fillStyle='#fff'; ctx.font='bold 12px Inter'; ctx.textAlign='center'; ctx.fillText(v+'°',x,y-12); });
  ctx.fillStyle='#94a3b8'; ctx.font='11px Inter'; ctx.fillText('Yesterday',30,86); ctx.fillText('Today',w-30,86);
}
function updateRainTimeline(d){
  let list=el('rainList'); if(!list) return;
  let now=new Date(); let start=now.getHours(); let probs=[]; let html=''; let nextRain=-1;
  for(let i=0;i<24;i++){
    let idx=start+i; if(idx>=d.hourly.time.length) break;
    let p=d.hourly.precipitation_probability[idx]||0; probs.push(p);
    if(p>=50&&nextRain===-1) nextRain=i;
    if(i%3===0){ let t=new Date(d.hourly.time[idx]); html+=`<div><span>${i===0?'Now':t.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}</span><span>${p}% ${p>=70?'🌧️ Heavy':p>=40?'🌦️ Possible':'☀️ Dry'}</span></div>`; }
  }
  let bar=el('rainBar'); bar.innerHTML='';
  probs.forEach((p,i)=>{ let b=document.createElement('i'); b.style.height=Math.max(p,4)+'%'; if(p>=70) b.className='heavy'; else if(p>=40) b.className='rain'; if(i===0) b.classList.add('now'); bar.appendChild(b); });
  el('rainList').innerHTML=html;
  if(nextRain===-1){ el('rainNextText').textContent='No rain in next 24h ☀️'; el('rainNextTime').textContent='Dry'; }
  else if(nextRain===0){ el('rainNextText').textContent='Raining now 🌧️'; el('rainNextTime').textContent='Now'; }
  else { el('rainNextText').textContent=`Rain starts in ${nextRain}h`; el('rainNextTime').textContent=new Date(Date.now()+nextRain*3600000).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'}); }
}

// ---------- TRAVEL ----------
async function searchTravelCity(which){
  let input=el(which==='from'?'travelFrom':'travelTo'); let q=input.value.trim(); if(q.length<2) return;
  let r=await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=4&language=en&format=json`);
  let j=await r.json(); let box=el('travelSuggest'); box.innerHTML=''; if(!j.results) return;
  j.results.forEach(p=>{
    let b=document.createElement('button'); b.innerHTML=`<span><b>${p.name}</b> <small>${p.country}</small></span><i class="fa-solid fa-chevron-right"></i>`;
    b.onclick=()=>{ if(which==='from'){ travelFromCoord={lat:p.latitude,lon:p.longitude,name:p.name}; el('travelFrom').value=p.name; } else { travelToCoord={lat:p.latitude,lon:p.longitude,name:p.name}; el('travelTo').value=p.name; } box.classList.add('hidden'); };
    box.appendChild(b);
  });
  box.classList.remove('hidden');
}
async function fetchCityWeather(lat,lon){
  let r=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=1`);
  return await r.json();
}
async function compareTravel(){
  showToast('Comparing...');
  let f=await fetchCityWeather(travelFromCoord.lat,travelFromCoord.lon);
  let t=await fetchCityWeather(travelToCoord.lat,travelToCoord.lon);
  el('travelResult').classList.remove('hidden');
  el('travelFromName').textContent=travelFromCoord.name; el('travelFromTemp').textContent=toTemp(f.current.temperature_2m)+'°'; el('travelFromCond').textContent=codeToInfo(f.current.weather_code).text;
  el('travelToName').textContent=travelToCoord.name; el('travelToTemp').textContent=toTemp(t.current.temperature_2m)+'°'; el('travelToCond').textContent=codeToInfo(t.current.weather_code).text;
  let diff=Math.round(t.current.temperature_2m-f.current.temperature_2m);
  let pack=diff<-10?'🧥 Pack warm jacket - much colder!':diff>10?'🩳 Pack light clothes - much warmer!':'👕 Similar weather - pack same clothes';
  el('travelFromPack').textContent='Home'; el('travelToPack').textContent=pack;
  el('travelAdvice').innerHTML=`<b>Travel Advice:</b> ${travelFromCoord.name} ${toTemp(f.current.temperature_2m)}° ${codeToInfo(f.current.weather_code).text} → ${travelToCoord.name} ${toTemp(t.current.temperature_2m)}° ${codeToInfo(t.current.weather_code).text}. ${diff>0?`It is ${Math.abs(diff)}° warmer in ${travelToCoord.name}.`:`It is ${Math.abs(diff)}° colder in ${travelToCoord.name}.`} ${pack} Rain chance in ${travelToCoord.name}: ${t.daily.precipitation_probability_max[0]||0}%.`;
}

// ---------- FARMING ----------
function updateFarming(d){
  if(!d||!el('farmScore')) return;
  let temp=d.current.temperature_2m, wind=d.current.wind_speed_10m, rainP=d.daily.precipitation_probability_max[0]||0, hum=d.current.relative_humidity_2m;
  let score=100;
  if(rainP>60) score-=40; else if(rainP>30) score-=15;
  if(wind>30) score-=25; else if(wind>15) score-=10;
  if(temp>32||temp<5) score-=20; if(hum>85) score-=10; score=Math.max(0,score);
  el('farmScore').textContent=score;
  let items=[];
  items.push({icon:'🌱',text:score>70?'Good day to water garden':'Not ideal to water - rain coming?'});
  items.push({icon:'🚗',text:rainP<30?'Good day to wash car':'Don\'t wash car - rain expected'});
  items.push({icon:'🌾',text:wind<20?'Good day to spray crops':'Too windy to spray - wind '+Math.round(wind)+' km/h'});
  items.push({icon:'⚽',text:score>60?'Good day for outdoor sport':'Better stay indoors today'});
  el('farmList').innerHTML=items.map(i=>`<div>${i.icon} ${i.text}</div>`).join('');
  el('farmTip').textContent=score>75?'✅ Perfect outdoor day in '+current.name+'!':score>50?'⚠️ Okay day - check rain and wind before going out':'❌ Bad outdoor day - stay indoors if possible';
}
function showFarmDetail(type){
  let box=el('farmDetail'); box.classList.remove('hidden');
  let texts={garden:'🌱 Garden: Water early morning (6-8am) or evening. Avoid midday sun. If rain >50%, skip watering today.',car:'🚗 Wash Car: Best when rain chance <30% and temp 18-28°. Dry with cloth to avoid water spots.',spray:'🌾 Spray: Only spray when wind <20 km/h and no rain for 3 hours. Early morning is best.',sport:'⚽ Sport: Drink water every 20 mins if temp >28°. If thunderstorm, stop immediately.'};
  box.innerHTML=`<b>${type.toUpperCase()}</b><br>${texts[type]}`;
}

// ---------- MOON ----------
function updateMoon(){
  if(!el('moonIcon')) return;
  let now=new Date(); let known=new Date('2000-01-06T18:14:00'); let cycle=29.53058867;
  let days=(now-known)/86400000; let age=days%cycle;
  let illum=Math.round((1-Math.cos(2*Math.PI*age/cycle))/2*100);
  let phases=[
    {max:1.5,name:'New Moon 🌑',desc:'Moon not visible. Dark night, good for stargazing.'},
    {max:7,name:'Waxing Crescent 🌒',desc:'Small sliver growing. Moon visible in evening.'},
    {max:14,name:'First Quarter 🌓',desc:'Half moon. Good light in evening.'},
    {max:16,name:'Waxing Gibbous 🌔',desc:'Almost full. Bright night.'},
    {max:18,name:'Full Moon 🌕',desc:'Full moon tonight! Very bright night.'},
    {max:22,name:'Waning Gibbous 🌖',desc:'Moon shrinking, still bright.'},
    {max:27,name:'Last Quarter 🌗',desc:'Half moon, visible late night.'},
    {max:30,name:'Waning Crescent 🌘',desc:'Small sliver, early morning.'}
  ];
  let p=phases.find(x=>age<=x.max)||phases[0];
  el('moonIcon').textContent=p.name.split(' ')[1]||'🌙';
  el('moonPhaseName').textContent=p.name; el('moonPhaseDesc').textContent=p.desc;
  el('moonIllum').textContent=illum+'%'; el('moonriseVal').textContent='18:42'; el('moonsetVal').textContent='06:15';
}

// ---------- VOICE ----------
function setVoiceSpeed(r){ voiceRate=r; document.querySelectorAll('.voiceOpts button').forEach(b=>b.classList.toggle('active', b.textContent.includes(r===0.8?'Slow':r===1?'Normal':'Fast'))); }
function speakWeather(){
  let txt=`Good day! Today in ${current.name}, it is ${el('tempMain').textContent} degrees, ${el('conditionBadge').textContent}. Feels like ${el('feelsVal').textContent}. ${el('feelsText').textContent}. Wind ${el('windVal').textContent}. ${el('clothTitle')?el('clothTitle').textContent:''}. Have a great day from Weather Pro.`;
  el('voiceText').textContent=txt;
  if(!('speechSynthesis' in window)){ showToast('Voice not supported',true); return; }
  window.speechSynthesis.cancel();
  let u=new SpeechSynthesisUtterance(txt); u.rate=voiceRate; u.lang='en-GB'; window.speechSynthesis.speak(u);
  showToast('Speaking weather...');
}
function stopVoice(){ if('speechSynthesis' in window) window.speechSynthesis.cancel(); }

// ---------- FAVOURITES ----------
function getFavs(){ try{return JSON.parse(localStorage.getItem('weather_favs')||'[]')}catch(e){return[]} }
function renderFavourites(){
  let favs=getFavs(); el('favCount').textContent=favs.length+' saved';
  let list=el('favList'); list.innerHTML='';
  if(!favs.length) list.innerHTML='<p style="color:var(--muted);font-size:13px;text-align:center">No favourites yet. Add Harare, Bulawayo, London.</p>';
  favs.forEach((f,i)=>{
    let div=document.createElement('div'); div.className='favItem';
    div.innerHTML=`<div><b>${f.name}</b><small>${f.country}</small></div><div style="display:flex;gap:8px"><button onclick="loadFav(${i})" style="color:#22c55e"><i class="fa-solid fa-arrow-right"></i> Load</button><button onclick="removeFav(${i})"><i class="fa-solid fa-trash"></i></button></div>`;
    list.appendChild(div);
  });
}
async function addFavourite(){
  let q=el('favInput').value.trim(); if(!q) return;
  let r=await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=1&language=en&format=json`);
  let j=await r.json(); if(!j.results){ showToast('City not found',true); return; }
  let p=j.results[0]; let favs=getFavs();
  if(favs.some(f=>f.name===p.name)){ showToast('Already in favourites',true); return; }
  favs.push({name:p.name,country:p.country,lat:p.latitude,lon:p.longitude});
  localStorage.setItem('weather_favs',JSON.stringify(favs));
  el('favInput').value=''; renderFavourites(); showToast(p.name+' added to favourites');
}
function loadFav(i){ let f=getFavs()[i]; current={name:f.name,country:f.country,lat:f.lat,lon:f.lon}; loadWeather(); showPage('home'); showToast('Showing '+f.name); }
function removeFav(i){ let favs=getFavs(); favs.splice(i,1); localStorage.setItem('weather_favs',JSON.stringify(favs)); renderFavourites(); }

// ---------- OFFLINE ----------
function updateOfflineUI(){
  let last=localStorage.getItem('weather_last_saved_time');
  if(el('offlineTime')) el('offlineTime').textContent=last?new Date(parseInt(last)).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'Never';
}
function clearOffline(){ localStorage.removeItem('weather_offline'); localStorage.removeItem('weather_last_saved_time'); showToast('Offline cache cleared'); updateOfflineUI(); }

// ---------- WIDGET + SMART ALERTS ----------
function updateWidgetUI(){
  if(!el('widgetSwitch')) return;
  el('widgetSwitch').classList.toggle('on',widgetOn);
  el('widgetStatus').textContent=widgetOn?'Widget: ON • 7:00 AM daily':'Widget: OFF';
  if(el('smartAlertSwitch')){ el('smartAlertSwitch').classList.toggle('on',smartAlertOn); el('smartAlertStatus').textContent=smartAlertOn?'ON • Rain in 30 mins':'OFF'; }
}
function toggleWidget(){
  widgetOn=!widgetOn; localStorage.setItem('weather_widget',widgetOn?'1':'0'); updateWidgetUI();
  if(widgetOn){ if('Notification' in window&&Notification.permission!=='granted') Notification.requestPermission(); showToast('Daily widget ON - 7am every morning'); setInterval(checkWidgetTime,60000); }
  else showToast('Daily widget OFF');
}
function checkWidgetTime(){ if(!widgetOn) return; let now=new Date(); if(now.getHours()===7&&now.getMinutes()===0) showWidgetNotification(); }
function showWidgetNotification(){
  let txt=`Good morning! Today ${el('tempMain').textContent}° ${el('conditionBadge').textContent} in ${current.name}`;
  if('Notification' in window&&Notification.permission==='granted') new Notification('Weather Pro ☀️',{body:txt});
  showToast(txt);
}
function showWidgetPreview(){
  let p=el('widgetPreview'); p.classList.remove('hidden');
  el('widgetPreviewText').textContent=`Good morning! Today ${el('tempMain').textContent}° ${el('conditionBadge').textContent} in ${current.name}`;
}
function toggleSmartAlert(){
  smartAlertOn=!smartAlertOn; localStorage.setItem('weather_smart_alert',smartAlertOn?'1':'0'); updateWidgetUI();
  if(smartAlertOn){ if('Notification' in window&&Notification.permission!=='granted') Notification.requestPermission(); showToast('Smart alerts ON - will warn when rain is coming'); setInterval(checkSmartRain,300000); }
  else showToast('Smart alerts OFF');
}
function checkSmartRain(){
  if(!smartAlertOn) return;
  if(window._lastWeatherData&&window._lastWeatherData.hourly){
    let p=window._lastWeatherData.hourly.precipitation_probability[new Date().getHours()+1]||0;
    if(p>60&&'Notification' in window&&Notification.permission==='granted') new Notification('Rain coming! 🌧️',{body:`${p}% chance of rain in 1 hour in ${current.name}. Take umbrella!`});
  }
}

// ---------- SEARCH ----------
let searchTimer=null;
el('searchInput').addEventListener('input',()=>{
  clearTimeout(searchTimer); let q=el('searchInput').value.trim();
  if(q.length<2){ el('suggestList').classList.add('hidden'); return; }
  searchTimer=setTimeout(async()=>{
    try{
      let r=await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=5&language=en&format=json`);
      let j=await r.json(); let list=el('suggestList'); list.innerHTML=''; if(!j.results){ list.classList.add('hidden'); return; }
      j.results.forEach(p=>{
        let b=document.createElement('button');
        b.innerHTML=`<span><b>${p.name}</b> <small>${p.admin1||''} • ${p.country||''}</small></span><i class="fa-solid fa-chevron-right"></i>`;
        b.onclick=()=>{ current={name:p.name,country:p.country,lat:p.latitude,lon:p.longitude}; el('searchInput').value=''; list.classList.add('hidden'); loadWeather(); showToast(`Showing weather for ${p.name}`); };
        list.appendChild(b);
      });
      list.classList.remove('hidden');
    }catch(e){}
  },400);
});
el('searchBtn').onclick=()=>{ let q=el('searchInput').value.trim(); if(!q) return; el('searchInput').dispatchEvent(new Event('input')); };
el('searchInput').addEventListener('keydown',e=>{ if(e.key==='Enter') el('searchBtn').click(); });

// ---------- LOCATION / UNIT ----------
function useMyLocation(){
  if(!navigator.geolocation){ showToast('Location not supported',true); return; }
  showToast('Getting your location...');
  navigator.geolocation.getCurrentPosition(async pos=>{
    current={name:'My Location',country:'',lat:pos.coords.latitude,lon:pos.coords.longitude};
    try{ let r=await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${pos.coords.latitude}&longitude=${pos.coords.longitude}&localityLanguage=en`); let j=await r.json(); current.name=j.city||j.locality||'My Location'; current.country=j.countryName||''; }catch(e){}
    loadWeather(); showToast('Location updated');
  },()=>showToast('Location denied - search a city instead',true));
}
el('locBtn').onclick=useMyLocation;
function refreshWeather(){ loadWeather(); showToast('Weather updated'); }
function toggleUnit(){ unit=unit==='c'?'f':'c'; localStorage.setItem('weather_unit',unit); updateUnitUI(); loadWeather(); }
el('unitBtn').onclick=toggleUnit;

// ---------- INIT ----------
updateUnitUI(); updateWidgetUI(); updateOfflineUI(); updateMoon(); loadWeather();

  
