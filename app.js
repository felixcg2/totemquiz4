
// ------------ CONFIG ------------
const TOTAL_QUIZ = 5;          // ahora 9 preguntas
const WIN_THRESHOLD = 3;       // aciertas 6 para ganar
const IDLE_SECONDS_RESET = 120;
// STORAGE_KEY_BEST removed
const STORAGE_KEY_LOG  = "totem_quiz_log";

// ------------ QUESTIONS ------------
const QUESTIONS = [
  { q: "¿Cuántos años tiene la modalidad a distancia y en línea de la UTPL actualmente?", a: ["49 años","48 años","50 años"], ok: 0 },
  { q: "¿Cuántos centros de apoyo de la UTPL existen a nivel nacional e internacional?", a: ["+80 centros","+90 centros","+70 centros"], ok: 1 },
  { q: "¿Cuántas carreras tiene la modalidad a distancia y en línea?", a: ["24","25","26"], ok: 0 },
  { q: "¿En qué plataforma los estudiantes acceden a sus clases, recursos y actividades académicas?", a: ["Moodle","EVA","Zoom "], ok: 1 },
  { q: "¿Quién acompaña a los estudiantes de la modalidad a distancia y en línea durante su formación académica?", a: ["Director de carrera","Consejero estudiantil","Coordinador de carrera"], ok: 1 },
  { q: "La modalidad a distancia y en línea solo requiere asistir a clases presenciales.", a: ["Verdadero","Falso"], ok: 1 },
  { q: "UTPL+ permite consultar notas, tareas y horarios de clases desde el celular.", a: ["Verdadero","Falso"], ok: 0 },
  { q: "Los estudiantes de la modalidad a distancia y en línea cuentan con acceso a la Biblioteca UTPL de manera digital.", a: ["Verdadero","Falso"], ok: 0 },
  { q: "Según el ranking de Times Higher Education, ¿en qué posición fue reconocida la UTPL en educación en línea en Ecuador?", a: ["2","1","3"], ok: 1 },
];

// ------------ STATE ------------
let selectedSet = [];
let currentIndex = 0;
let score = 0;
let answered = false;      // si ya se confirmó elección (pasó a feedback)
let selectedChoice = null; // índice elegido en pantalla de juego
let idleTimer = null;
let resultsLog = [];

// ------------ DOM ------------
const $start = document.getElementById("screen-start");
const $game = document.getElementById("screen-game");
const $feedback = document.getElementById("screen-feedback");
const $end = document.getElementById("screen-end");

const $btnStart = document.getElementById("btn-start");
const $btnNextGame = document.getElementById("btn-next-game");
const $btnNextFeedback = document.getElementById("btn-next-feedback");
const $btnRestart = document.getElementById("btn-restart");
const $btnExport = document.getElementById("btn-export");
const $btnExport2 = document.getElementById("btn-export-2");

const $qText = document.getElementById("q-text");
const $options = document.getElementById("options");
const $qCounter = document.getElementById("q-counter");
const $scoreBox = document.getElementById("score-box");
const $progressBar = document.getElementById("progress-bar");

const $finalScore = document.getElementById("final-score");
const $bestStart = null;
const $bestFinal = null;
const $resultTitle = document.getElementById("result-title");

const $fbTitle = document.getElementById("fb-title");
const $fbQuestion = document.getElementById("fb-question");
const $fbYour = document.getElementById("fb-your");
const $fbCorrect = document.getElementById("fb-correct");

// ------------ UTILS ------------
function shuffleInPlace(arr){ for(let i=arr.length-1;i>0;i--){ const j=(Math.random()*(i+1))|0; [arr[i],arr[j]]=[arr[j],arr[i]] } return arr; }
function pickRandomIndices(total,take){ const idx=Array.from({length:total},(_,i)=>i); shuffleInPlace(idx); return idx.slice(0,take); }
function showScreen(name){
  [$start,$game,$feedback,$end].forEach(s=>s.classList.remove("active"));
  if(name==="start") $start.classList.add("active");
  if(name==="game") $game.classList.add("active");
  if(name==="feedback") $feedback.classList.add("active");
  if(name==="end") $end.classList.add("active");
}
function updateProgress(){
  const pct=(currentIndex/TOTAL_QUIZ)*100;
  $progressBar.style.width=pct+"%";
  $qCounter.textContent=`${Math.min(currentIndex+1,TOTAL_QUIZ)}/${TOTAL_QUIZ}`;
  $scoreBox.textContent=`${score} pts`;
}
function loadBest(){ return null; }
function saveBest(val){}
function loadLog(){ try{const raw=localStorage.getItem(STORAGE_KEY_LOG); resultsLog = raw?JSON.parse(raw):[]}catch(e){resultsLog=[]} }
function saveLog(){ localStorage.setItem(STORAGE_KEY_LOG, JSON.stringify(resultsLog)); }
function addLogEntry(sc){ resultsLog.push({ts:new Date().toISOString(), score: sc}); saveLog(); }
// ------------ INACTIVIDAD ------------
function resetIdleTimer(){ if(idleTimer) clearTimeout(idleTimer); idleTimer=setTimeout(()=>{ goToStart(); }, IDLE_SECONDS_RESET*1000); }
["click","touchstart","mousemove","keydown"].forEach(ev=>document.addEventListener(ev, resetIdleTimer, {passive:true}));

// ------------ RENDER / FLOW ------------
function renderCurrentQuestion(){
  showScreen("game");
  const qIdx = selectedSet[currentIndex];
  const item = QUESTIONS[qIdx];
  $qText.textContent = item.q;
  $options.innerHTML = "";
  const opts = item.a.map((txt,i)=>({txt,i}));
  shuffleInPlace(opts);
  opts.forEach(opt=>{
    const b=document.createElement("button");
    b.className="option";
    b.textContent=opt.txt;
    b.dataset.index=String(opt.i);
    b.addEventListener("click", onOptionClick, {passive:true});
    $options.appendChild(b);
  });
  selectedChoice = null;
  $btnNextGame.disabled = true;
  updateProgress();
}

function onOptionClick(e){
  // Marcar como seleccionada (una sola a la vez), no avanzar
  const buttons=[...$options.querySelectorAll(".option")];
  buttons.forEach(b=>b.classList.remove("selected"));
  e.currentTarget.classList.add("selected");
  selectedChoice = parseInt(e.currentTarget.dataset.index,10);
  $btnNextGame.disabled = false;
}

function showFeedback(){
  if(selectedChoice === null) return; // seguridad

  const qIdx = selectedSet[currentIndex];
  const item = QUESTIONS[qIdx];
  const correct = item.ok;

  // Actualizar score aquí (al confirmar con Siguiente)
  if(selectedChoice === correct){ score += 1; }

  $scoreBox.textContent = `${score} pts`;
  $fbQuestion.textContent = item.q;
  $fbYour.textContent = item.a[selectedChoice];
  $fbCorrect.textContent = item.a[correct];
  $fbTitle.className = "fb-title " + (selectedChoice===correct ? "good" : "bad");
  $fbTitle.textContent = selectedChoice===correct ? "¡CORRECTO!" : "INCORRECTO";

  showScreen("feedback");
}

function nextQuestion(){
  if(currentIndex < TOTAL_QUIZ-1){
    currentIndex += 1;
    renderCurrentQuestion();
  }else{
    finishQuiz();
  }
}

function startQuiz(){
  score=0; currentIndex=0;
  selectedSet = pickRandomIndices(QUESTIONS.length, TOTAL_QUIZ);
  renderCurrentQuestion();
}

function finishQuiz(){
  showScreen("end");
  $finalScore.textContent = `${score}/${TOTAL_QUIZ}`;
  saveBest(score);
  const best=loadBest();
  // Win/Lose según umbral
  $resultTitle.textContent = (score >= WIN_THRESHOLD) ? "FELICIDADES!" : "Oh no! INTENTE NUEVAMENTE!";
  addLogEntry(score);
}

function goToStart(){
  showScreen("start");
  const best=loadBest();
}

// ------------ KIOSCO ------------
//document.addEventListener("contextmenu", e=>e.preventDefault());
document.addEventListener("keydown",(e)=>{
  const ctrl=e.ctrlKey||e.metaKey, k=e.key.toLowerCase();
  if(ctrl&&(k==="+"||k==="-"||k==="0"||k==="r"||k==="p")||k==="f5"||k==="f11"||k==="f12"){ e.preventDefault(); e.stopPropagation(); }
},{capture:true});

// ------------ BIND ------------
$btnStart.addEventListener("click", startQuiz);
$btnNextGame.addEventListener("click", showFeedback);
$btnNextFeedback.addEventListener("click", nextQuestion);
$btnRestart.addEventListener("click", goToStart);
// ------------ INIT ------------
loadLog();
goToStart();
resetIdleTimer();
