// --- tiny helpers for LocalStorage ---
const save = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const load = (k, d = null) => JSON.parse(localStorage.getItem(k) || JSON.stringify(d));

const el = id => document.getElementById(id);

// --- simple view routing ---
const VIEWS = ['baseline', 'baseline-results', 'daily', 'dashboard'];

function setActiveTab(view) {
  VIEWS.forEach(v => {
    const tab = document.getElementById(`tab-${v}`);
    if (tab) {
      if (v === view) tab.classList.add('active'); else tab.classList.remove('active');
    }
  });
}

function showView(view) {
  VIEWS.forEach(v => {
    const node = document.getElementById(`view-${v}`);
    if (node) node.classList.toggle('hidden', v !== view);
  });
  setActiveTab(view);
}

function normalizedViewFromHash() {
  const h = (location.hash || '').replace('#', '').toLowerCase();
  return VIEWS.includes(h) ? h : 'baseline';
}

function preloadTodayIntoDailyForm() {
  const td = getDay(todayISO());
  if (td) {
    el('learnMins').value = td.learnMins;
    el('socialMins').value = td.socialMins;
    el('steps').value = td.steps;
    el('sleepHrs').value = td.sleepHrs;
    el('stress').value = td.stress;
  } else {
    el('learnMins').value = '';
    el('socialMins').value = '';
    el('steps').value = '';
    el('sleepHrs').value = '';
    el('stress').value = '';
  }
}

function renderBaselineResults() {
  const b = load('crc_baseline', null);
  if (!b) {
    el('baselineScoreNumber').textContent = '0';
    el('baselineInterpretation').innerHTML = '<p class="interpretation-text">No baseline data found. Please complete the assessment first.</p>';
    return;
  }
  
  el('baselineScoreNumber').textContent = b.score;
  
  // Generate interpretation based on score
  let interpretation = '';
  if (b.score >= 80) {
    interpretation = '🌟 <strong>Excellent Cognitive Reserve!</strong><br>Your lifestyle and activities show strong cognitive reserve potential. Keep up the great work with your daily habits!';
  } else if (b.score >= 60) {
    interpretation = '💪 <strong>Good Cognitive Reserve</strong><br>You have a solid foundation. Consider increasing your learning activities and social engagement for even better results.';
  } else if (b.score >= 40) {
    interpretation = '📈 <strong>Moderate Cognitive Reserve</strong><br>There\'s room for improvement. Focus on regular learning, social activities, and stress management to boost your cognitive reserve.';
  } else {
    interpretation = '🎯 <strong>Opportunity for Growth</strong><br>Your cognitive reserve has potential for significant improvement. Start with small daily habits and gradually build your routine.';
  }
  
  el('baselineInterpretation').innerHTML = `<p class="interpretation-text">${interpretation}</p>`;
}

function handleRouteChange() {
  const view = normalizedViewFromHash();
  showView(view);
  if (view === 'baseline') {
    renderBaseline();
  } else if (view === 'baseline-results') {
    renderBaselineResults();
  } else if (view === 'daily') {
    preloadTodayIntoDailyForm();
  } else if (view === 'dashboard') {
    renderChart();
    renderSummary();
  }
}

// --- baseline logic ---
function computeBaselineScore({ 
  educationLevel = 0, 
  occupationYears = 0, 
  engagementLevel = 0, 
  stressLevel = 0, 
  occupationalComplexity = 0, 
  majorJobs = 0, 
  leisureFrequency = 0 
}) {
  // Education contributes significantly (0-8 scale)
  const educationScore = educationLevel * 8;
  
  // Working activity factors
  const occupationScore = Math.min(occupationYears * 0.5, 20); // Max 20 points for years
  const engagementScore = engagementLevel * 5; // 0-10 points
  const stressPenalty = stressLevel * 3; // Higher stress reduces score
  const complexityScore = occupationalComplexity * 4; // 0-20 points
  const jobStabilityPenalty = majorJobs * 2; // Job changes reduce score
  
  // Leisure activity
  const leisureScore = Math.min(leisureFrequency * 3, 15); // Max 15 points
  
  // Base score + all factors
  const totalScore = 30 + educationScore + occupationScore + engagementScore + 
                    complexityScore + leisureScore - stressPenalty - jobStabilityPenalty;
  
  return Math.max(0, Math.round(totalScore)); // Ensure non-negative
}

function renderBaseline() {
  const b = load('crc_baseline', null);
  if (!b) {
    el('baselineScore').textContent = '';
    return;
  }
  
  // Populate all form fields
  el('educationLevel').value = b.educationLevel ?? '';
  el('occupationYears').value = b.occupationYears ?? '';
  el('engagementLevel').value = b.engagementLevel ?? '';
  el('stressLevel').value = b.stressLevel ?? '';
  el('occupationalComplexity').value = b.occupationalComplexity ?? '';
  el('majorJobs').value = b.majorJobs ?? '';
  el('leisureActivities').value = b.leisureActivities ?? '';
  el('leisureFrequency').value = b.leisureFrequency ?? '';
  
  // Score is now shown in the results view, not here
}

function handleSaveBaseline() {
  const educationLevel = Number(el('educationLevel').value || 0);
  const occupationYears = Number(el('occupationYears').value || 0);
  const engagementLevel = Number(el('engagementLevel').value || 0);
  const stressLevel = Number(el('stressLevel').value || 0);
  const occupationalComplexity = Number(el('occupationalComplexity').value || 0);
  const majorJobs = Number(el('majorJobs').value || 0);
  const leisureActivities = el('leisureActivities').value || '';
  const leisureFrequency = Number(el('leisureFrequency').value || 0);
  
  const score = computeBaselineScore({ 
    educationLevel, 
    occupationYears, 
    engagementLevel, 
    stressLevel, 
    occupationalComplexity, 
    majorJobs, 
    leisureFrequency 
  });
  
  const baseline = { 
    educationLevel, 
    occupationYears, 
    engagementLevel, 
    stressLevel, 
    occupationalComplexity, 
    majorJobs, 
    leisureActivities, 
    leisureFrequency, 
    score 
  };
  
  save('crc_baseline', baseline);
  renderBaseline();
  alert('Baseline saved!');
}

function handleClearBaseline() {
  localStorage.removeItem('crc_baseline');
  // Clear all form fields
  el('educationLevel').value = '';
  el('occupationYears').value = '';
  el('engagementLevel').value = '';
  el('stressLevel').value = '';
  el('occupationalComplexity').value = '';
  el('majorJobs').value = '';
  el('leisureActivities').value = '';
  el('leisureFrequency').value = '';
  // Score is now shown in the results view, not here
}

// --- daily logic ---
function todayISO() {
  return new Date().toISOString().slice(0, 10); // YYYY-MM-DD
}

function upsertDaily(entry) {
  const days = load('crc_days', []);
  const idx = days.findIndex(d => d.date === entry.date);
  if (idx >= 0) days[idx] = entry; else days.push(entry);
  save('crc_days', days);
}

function getDay(date) {
  const days = load('crc_days', []);
  return days.find(d => d.date === date) || null;
}

function handleSaveDaily() {
  const entry = {
    date: todayISO(),
    learnMins: Number(el('learnMins').value || 0),
    socialMins: Number(el('socialMins').value || 0),
    steps: Number(el('steps').value || 0),
    sleepHrs: Number(el('sleepHrs').value || 0),
    stress: Number(el('stress').value || 3),
  };
  upsertDaily(entry);
  alert('Saved!');
  renderChart();
  renderSummary();
}

function handleClearToday() {
  const date = todayISO();
  const days = load('crc_days', []);
  const next = days.filter(d => d.date !== date);
  save('crc_days', next);
  el('learnMins').value = '';
  el('socialMins').value = '';
  el('steps').value = '';
  el('sleepHrs').value = '';
  el('stress').value = '';
  renderChart();
  renderSummary();
}

function handleResetAll() {
  if (!confirm('Reset all stored data?')) return;
  localStorage.removeItem('crc_baseline');
  localStorage.removeItem('crc_days');
  renderBaseline();
  renderChart();
  renderSummary();
}

// --- dashboard / chart ---
function lastNDates(n) {
  const arr = [];
  const d = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const di = new Date(d);
    di.setDate(d.getDate() - i);
    arr.push(di.toISOString().slice(0, 10));
  }
  return arr;
}

function habitScoreFor(entry) {
  if (!entry) return 0;
  const learn = Math.min(entry.learnMins / 30, 1);   // 30 mins target
  const social = Math.min(entry.socialMins / 30, 1); // 30 mins target
  const steps = Math.min(entry.steps / 6000, 1);     // 6000 steps target
  const sleep = Math.min(entry.sleepHrs / 8, 1);     // 8 hrs target
  const stress = Math.min((6 - (entry.stress || 3)) / 5, 1); // lower stress better
  const score01 = (learn + social + steps + sleep + stress) / 5;
  return Math.round(score01 * 100);
}

let chart; // Chart.js instance
function renderChart() {
  const labels = lastNDates(7);
  const data = labels.map(d => habitScoreFor(getDay(d)));

  const ctx = el('habitChart').getContext('2d');
  if (chart) chart.destroy();
  chart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        { label: 'Habit Score (0–100)', data }
      ]
    },
    options: {
      responsive: true,
      scales: {
        y: { suggestedMin: 0, suggestedMax: 100, ticks: { stepSize: 20 } }
      },
      plugins: {
        legend: { display: true },
        tooltip: { mode: 'index', intersect: false }
      }
    }
  });
}

function renderSummary() {
  const labels = lastNDates(7);
  const days = labels.map(d => getDay(d));
  const avg = (arr) => arr.length ? Math.round(arr.reduce((a,b)=>a+b,0)/arr.length) : 0;

  const scores = days.map(habitScoreFor);
  const learnAvg = avg(days.map(d => (d?.learnMins||0)));
  const socialAvg = avg(days.map(d => (d?.socialMins||0)));
  const stepsAvg = avg(days.map(d => (d?.steps||0)));
  const sleepAvg = (days.reduce((a,d)=>a+(d?.sleepHrs||0),0) / 7).toFixed(1);
  const stressAvg = (days.reduce((a,d)=>a+(d?.stress||0),0) / 7).toFixed(1);

  el('weeklySummary').innerHTML = `
    <b>Weekly averages:</b>
    Habit Score <b>${avg(scores)}</b> •
    Learning ${learnAvg} mins •
    Social ${socialAvg} mins •
    Steps ${stepsAvg} •
    Sleep ${sleepAvg} hrs •
    Stress ${stressAvg}/5
  `;
}

// --- init ---
window.addEventListener('DOMContentLoaded', () => {
  // wire up buttons
  el('saveBaseline').onclick = handleSaveBaseline;
  el('clearBaseline').onclick = handleClearBaseline;
  const nfb = document.getElementById('nextFromBaseline');
  if (nfb) nfb.onclick = () => { location.hash = '#baseline-results'; };
  el('saveDaily').onclick = handleSaveDaily;
  el('clearToday').onclick = handleClearToday;
  const nfd = document.getElementById('nextFromDaily');
  if (nfd) nfd.onclick = () => { location.hash = '#dashboard'; };
  el('resetAll').onclick = handleResetAll;
  
  // baseline results buttons
  const retakeBtn = document.getElementById('retakeBaseline');
  if (retakeBtn) retakeBtn.onclick = () => { location.hash = '#baseline'; };
  const startDailyBtn = document.getElementById('startDailyTracking');
  if (startDailyBtn) startDailyBtn.onclick = () => { location.hash = '#daily'; };

  // initialize routing
  handleRouteChange();
  window.addEventListener('hashchange', handleRouteChange);
});
