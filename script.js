// Add your deployed Cloudflare Worker URL here.
// Example: const AIR_API_BASE = "https://your-worker.your-account.workers.dev";
const AIR_API_BASE = "https://dont-haze-my-baby-api.joshuayixun.workers.dev";

const menuToggle=document.getElementById('menuToggle'),mainNav=document.getElementById('mainNav');
menuToggle.addEventListener('click',()=>{const open=mainNav.classList.toggle('open');menuToggle.setAttribute('aria-expanded',String(open));});
mainNav.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{mainNav.classList.remove('open');menuToggle.setAttribute('aria-expanded','false');}));

const boxes=[...document.querySelectorAll('#checkItems input')],progressCount=document.getElementById('progressCount'),progressBar=document.getElementById('progressBar');
function updateProgress(){const n=boxes.filter(x=>x.checked).length;progressCount.textContent=`${n}/${boxes.length}`;progressBar.style.width=`${n/boxes.length*100}%`;}
boxes.forEach(x=>x.addEventListener('change',updateProgress));
document.getElementById('resetChecklist').addEventListener('click',()=>{boxes.forEach(x=>x.checked=false);updateProgress();});

const quizOptions=[...document.querySelectorAll('.quiz-option')],feedback=document.getElementById('quizFeedback');
quizOptions.forEach(option=>option.addEventListener('click',()=>{quizOptions.forEach(x=>x.classList.remove('correct','wrong'));const ok=option.dataset.correct==='true';option.classList.add(ok?'correct':'wrong');feedback.textContent=ok?'Correct! Reducing outdoor exposure and keeping your child in cleaner indoor air can help lower exposure to haze.':'Not quite. The safer choice is to reduce outdoor activities and keep your child in cleaner indoor air.';}));
document.getElementById('quizReset').addEventListener('click',()=>{quizOptions.forEach(x=>x.classList.remove('correct','wrong'));feedback.textContent='Choose an answer to see the explanation.';});

const areaSelect=document.getElementById('areaSelect'),refreshButton=document.getElementById('refreshAir');
const aqiValue=document.getElementById('aqiValue'),aqiStatus=document.getElementById('aqiStatus'),stationName=document.getElementById('stationName'),readingTime=document.getElementById('readingTime'),dataMessage=document.getElementById('dataMessage');

function classifyAQI(v){
  if(v<=50)return{label:'Good',color:'#4b9b70',tip:'Air quality is generally satisfactory.'};
  if(v<=100)return{label:'Moderate',color:'#b49a36',tip:'Unusually sensitive people may wish to limit prolonged outdoor exertion.'};
  if(v<=150)return{label:'Unhealthy for Sensitive Groups',color:'#c47b37',tip:'Children and other sensitive groups should reduce prolonged outdoor exertion.'};
  if(v<=200)return{label:'Unhealthy',color:'#c65d4e',tip:'Reduce outdoor exposure, especially for children.'};
  if(v<=300)return{label:'Very Unhealthy',color:'#9162a0',tip:'Avoid outdoor exertion and follow local health advice.'};
  return{label:'Hazardous',color:'#8b465b',tip:'Avoid outdoor exposure and follow health authority guidance.'};
}
function unavailable(message){
  aqiValue.textContent='—';aqiValue.style.color='#8b9b9b';aqiStatus.textContent='Live reading unavailable';
  stationName.textContent=message||'No nearby station returned a current reading.';
  readingTime.textContent='Try again later.';
}
async function loadAirQuality(){
  if(!AIR_API_BASE){unavailable('Dashboard setup is incomplete. Add your Cloudflare Worker URL in script.js.');dataMessage.textContent='Setup required: follow README.md to deploy the Worker and connect its URL. No example or invented reading is displayed.';return;}
  refreshButton.disabled=true;refreshButton.textContent='Loading…';aqiStatus.textContent='Finding the nearest available station…';
  try{
    const response=await fetch(`${AIR_API_BASE.replace(/\/$/,'')}/api/air?area=${encodeURIComponent(areaSelect.value)}`,{cache:'no-store'});
    const result=await response.json();
    if(!response.ok)throw new Error(result.error||'Could not retrieve data.');
    const value=Number(result.aqi);
    if(!Number.isFinite(value))throw new Error('The data provider returned an invalid AQI value.');
    const status=classifyAQI(value);
    aqiValue.textContent=String(value);aqiValue.style.color=status.color;aqiStatus.textContent=status.label;
    stationName.textContent=result.station||'Station name not supplied';
    readingTime.textContent=`Updated: ${result.updated||'Timestamp not supplied'} (Malaysia time where provided)`;
    dataMessage.textContent=`${status.tip} Source: World Air Quality Index (WAQI). Originating data provider: ${result.provider||'as credited by WAQI'}. This is a third-party AQI, not Malaysia DOE's official API.`;
  }catch(err){unavailable(err.message);dataMessage.textContent='The selected area did not return a usable live reading. Please try again later. Data is not fabricated.';}
  finally{refreshButton.disabled=false;refreshButton.textContent='Refresh reading ↻';}
}
refreshButton.addEventListener('click',loadAirQuality);
areaSelect.addEventListener('change',loadAirQuality);
if(AIR_API_BASE){loadAirQuality();setInterval(loadAirQuality,15*60*1000);}else{unavailable('Add the Worker URL in script.js to activate live readings.');}


/* Malaysia-wide interactive AQI map. The Worker proxies WAQI map tiles so
   the WAQI token remains a server-side secret. */
(function initAirQualityMap(){
  const mapElement = document.getElementById('airQualityMap');
  if (!mapElement) return;
  if (!window.L) {
    mapElement.textContent = 'The map library could not be loaded. Please check your internet connection and refresh.';
    return;
  }
  if (!AIR_API_BASE) {
    mapElement.textContent = 'Add your deployed Cloudflare Worker URL to activate the live map.';
    return;
  }
  const map = L.map('airQualityMap', {
    scrollWheelZoom: false,
    minZoom: 4,
    maxZoom: 15
  }).setView([4.3, 109.2], 5);

  const baseLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  }).addTo(map);

  const airLayer = L.tileLayer(
    `${AIR_API_BASE.replace(/\/$/,'')}/api/map-tiles/{z}/{x}/{y}.png`,
    {opacity: 0.78, maxZoom: 15, attribution: '&copy; <a href="https://waqi.info/">World Air Quality Index</a>'}
  ).addTo(map);

  L.control.layers(
    {'Street map': baseLayer},
    {'Live air-quality layer': airLayer},
    {collapsed: true}
  ).addTo(map);

  L.control.scale({metric:true, imperial:false}).addTo(map);
  const loading = document.getElementById('mapLoading');
  if (loading) loading.remove();

  map.on('tileerror', function(){
    const message = document.getElementById('mapTileNotice');
    if (message) return;
    const notice = document.createElement('p');
    notice.id = 'mapTileNotice';
    notice.className = 'source-note';
    notice.textContent = 'Some map tiles are temporarily unavailable. Please try refreshing the page later.';
    mapElement.parentElement.appendChild(notice);
  });
})();
