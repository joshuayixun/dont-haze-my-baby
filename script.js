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

const quizQuestions=[
  {
    question:"When the air quality is unhealthy, what is the safer choice for your young child?",
    options:["A. Continue outdoor play as usual.","B. Reduce outdoor activities and keep your child in cleaner indoor air.","C. Take your child outside during the afternoon."],
    answer:1,
    explanation:"Reducing outdoor exposure and keeping your child in cleaner indoor air can help lower exposure to haze."
  },
  {
    question:"What should parents do when haze levels become unhealthy?",
    options:["A. Keep windows and doors open all day.","B. Close windows and doors to reduce haze entering the home.","C. Let children play near open windows."],
    answer:1,
    explanation:"Keeping windows and doors closed when outdoor air is polluted can help reduce haze entering your home."
  },
  {
    question:"Which symptom should parents take seriously during haze conditions?",
    options:["A. Difficulty breathing or unusual wheezing.","B. Feeling hungry.","C. Wanting to play with toys."],
    answer:0,
    explanation:"Breathing difficulty or unusual wheezing needs medical attention. Seek urgent help if your child is struggling to breathe."
  },
  {
    question:"How can parents help improve indoor air quality?",
    options:["A. Smoke indoors.","B. Burn incense to cover the smell of haze.","C. Avoid smoking and other indoor sources of air pollution."],
    answer:2,
    explanation:"Avoiding smoking, incense and other indoor pollutants helps keep the indoor environment cleaner."
  },
  {
    question:"What should parents check before taking their child outdoors?",
    options:["A. The latest local air quality information and official advice.","B. The weather from last week.","C. Whether other children are playing outside."],
    answer:0,
    explanation:"Check the latest local air quality readings and official health advice before planning outdoor activities."
  }
];

let currentQuestion=0;
let score=0;
let answeredCorrectly=false;
const questionNumber=document.getElementById('questionNumber');
const quizScore=document.getElementById('quizScore');
const questionText=document.getElementById('questionText');
const optionsContainer=document.getElementById('quizOptions');
const feedback=document.getElementById('quizFeedback');
const nextButton=document.getElementById('nextQuestion');
const progressFill=document.getElementById('quizProgressFill');
const progressTrack=document.querySelector('.quiz-progress');
const quizResult=document.getElementById('quizResult');

function loadQuestion(){
  const q=quizQuestions[currentQuestion];
  answeredCorrectly=false;
  questionNumber.textContent=`QUESTION ${currentQuestion+1} OF ${quizQuestions.length}`;
  quizScore.textContent=`SCORE: ${score}`;
  questionText.textContent=q.question;
  questionText.hidden=false;
  optionsContainer.hidden=false;
  feedback.hidden=false;
  feedback.textContent='Choose an answer to see the explanation.';
  nextButton.hidden=true;
  quizResult.hidden=true;
  progressFill.style.width=`${(currentQuestion/quizQuestions.length)*100}%`;
  progressTrack.setAttribute('aria-valuenow',String(currentQuestion));
  optionsContainer.innerHTML='';
  q.options.forEach((option,index)=>{
    const button=document.createElement('button');
    button.type='button';
    button.className='quiz-option';
    button.textContent=option;
    button.addEventListener('click',()=>checkAnswer(index));
    optionsContainer.appendChild(button);
  });
}

function checkAnswer(selectedIndex){
  if(answeredCorrectly)return;
  const q=quizQuestions[currentQuestion];
  const buttons=[...optionsContainer.querySelectorAll('.quiz-option')];
  if(selectedIndex===q.answer){
    answeredCorrectly=true;
    score++;
    buttons.forEach((button,index)=>{
      button.disabled=true;
      if(index===q.answer)button.classList.add('correct');
    });
    feedback.textContent=`Correct! ${q.explanation}`;
    quizScore.textContent=`SCORE: ${score}`;
    nextButton.textContent=currentQuestion===quizQuestions.length-1?'See My Results →':'Next Question →';
    nextButton.hidden=false;
  }else{
    buttons[selectedIndex].disabled=true;
    buttons[selectedIndex].classList.add('wrong');
    feedback.textContent='Not quite! Please try another answer. You need to choose the correct answer to continue.';
  }
}

function showResults(){
  questionNumber.textContent='QUIZ COMPLETED';
  progressFill.style.width='100%';
  progressTrack.setAttribute('aria-valuenow',String(quizQuestions.length));
  questionText.hidden=true;
  optionsContainer.hidden=true;
  feedback.hidden=true;
  nextButton.hidden=true;
  quizResult.hidden=false;
  document.getElementById('finalScore').textContent=`${score} / ${quizQuestions.length}`;
  document.getElementById('finalMessage').textContent=score===5
    ?'Excellent! You have a great understanding of haze safety.'
    :score>=3
      ?'Good job! Keep learning how to protect your little one.'
      :'Keep learning! Every little step helps protect your child.';
}

nextButton.addEventListener('click',()=>{
  if(!answeredCorrectly)return;
  currentQuestion++;
  if(currentQuestion<quizQuestions.length)loadQuestion();
  else showResults();
});

document.getElementById('quizReset').addEventListener('click',()=>{
  currentQuestion=0;
  score=0;
  loadQuestion();
});
loadQuestion();

const areaSelect=document.getElementById('areaSelect'),refreshButton=document.getElementById('refreshAir');
const aqiValue=document.getElementById('aqiValue'),aqiStatus=document.getElementById('aqiStatus'),stationName=document.getElementById('stationName'),readingTime=document.getElementById('readingTime'),dataMessage=document.getElementById('dataMessage');

function classifyAQI(v){
  if(v<=50)return{label:'Good',color:'#D1FFBF',tip:'Air quality is generally satisfactory.'};
  if(v<=100)return{label:'Moderate',color:'#FFEE8C',tip:'Unusually sensitive people may wish to limit prolonged outdoor exertion.'};
  if(v<=150)return{label:'Unhealthy for Sensitive Groups',color:'#FFEE8C',tip:'Children and other sensitive groups should reduce prolonged outdoor exertion.'};
  if(v<=200)return{label:'Unhealthy',color:'#FFEE8C',tip:'Reduce outdoor exposure, especially for children.'};
  if(v<=300)return{label:'Very Unhealthy',color:'#82C8E5',tip:'Avoid outdoor exertion and follow local health advice.'};
  return{label:'Hazardous',color:'#82C8E5',tip:'Avoid outdoor exposure and follow health authority guidance.'};
}
function unavailable(message){
  aqiValue.textContent='—';aqiValue.style.color='#82C8E5';aqiStatus.textContent='Live reading unavailable';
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
