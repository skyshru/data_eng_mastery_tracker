/* SQL / PySpark Mastery Tracker — app.js */

const ROADMAPS = {
  sql: {
    key:        'sql',
    label:      'SQL Mastery — 60 Days',
    subtitle:   '60-Day Data Engineering Interview Prep · Target: FAANG / Databricks / Snowflake',
    file:       './sql_roadmap.json',
    storageKey: 'sql_mastery_v1',
    itemsLabel: 'Questions Done',
    itemsShort: 'questions',
    itemsKey:   'questions',
  },
  pyspark: {
    key:        'pyspark',
    label:      'PySpark Mastery — 30 Days',
    subtitle:   '30-Day Spark Optimization Interview Prep · Target: Databricks / FAANG / Senior DE',
    file:       './pyspark_roadmap.json',
    storageKey: 'pyspark_mastery_v1',
    itemsLabel: 'Tasks Done',
    itemsShort: 'tasks',
    itemsKey:   'hands_on_tasks',
  },
  system_design: {
    key:        'system_design',
    label:      'Data Engineering System Design — 15 Days',
    subtitle:   '15-Day Data Engineering Architecture & System Design Interview Prep · Target: Databricks / Amazon / Microsoft',
    file:       './system_design_roadmap.json',
    storageKey: 'system_design_mastery_v1',
    itemsLabel: 'Architecture Tasks Done',
    itemsShort: 'tasks',
    itemsKey:   'architecture_tasks',
  },
};

const PHASES_MAP = {
  sql: [
    { start: 1,  end: 5,  label: 'Phase 1 — SELECT Foundations' },
    { start: 6,  end: 10, label: 'Phase 2 — Aggregation Functions' },
    { start: 11, end: 15, label: 'Phase 3 — JOINs' },
    { start: 16, end: 20, label: 'Phase 4 — Conditional Logic, String & Date Functions' },
    { start: 21, end: 25, label: 'Phase 5 — Subqueries' },
    { start: 26, end: 30, label: 'Phase 6 — Common Table Expressions (CTEs)' },
    { start: 31, end: 40, label: 'Phase 7 — Window Functions (10 days)' },
    { start: 41, end: 45, label: 'Phase 8 — Advanced Analytics (Ranking, Percentiles, Pivot)' },
    { start: 46, end: 50, label: 'Phase 9 — Advanced Aggregations (ROLLUP, CUBE, GROUPING SETS)' },
    { start: 51, end: 55, label: 'Phase 10 — Common Interview Patterns' },
    { start: 56, end: 60, label: 'Phase 11 — Hard Problems & Mock Interview' },
  ],
  pyspark: [
    { start: 1,  end: 3,  label: 'Phase 1 — Spark Fundamentals' },
    { start: 4,  end: 7,  label: 'Phase 2 — DataFrames' },
    { start: 8,  end: 10, label: 'Phase 3 — Spark SQL & Catalyst' },
    { start: 11, end: 15, label: 'Phase 4 — Partitioning' },
    { start: 16, end: 18, label: 'Phase 5 — Joins' },
    { start: 19, end: 22, label: 'Phase 6 — Performance Optimization' },
    { start: 23, end: 25, label: 'Phase 7 — Advanced Spark (AQE, Skew, Memory)' },
    { start: 26, end: 28, label: 'Phase 8 — ETL Engineering' },
    { start: 29, end: 30, label: 'Phase 9 — Interview Preparation' },
  ],
  system_design: [
    { start: 1,  end: 3,  label: 'Phase 1 — Foundations' },
    { start: 4,  end: 5,  label: 'Phase 2 — Data Ingestion' },
    { start: 6,  end: 7,  label: 'Phase 3 — Storage & File Formats' },
    { start: 8,  end: 10, label: 'Phase 4 — Processing (Spark)' },
    { start: 11, end: 12, label: 'Phase 5 — Orchestration & Reliability' },
    { start: 13, end: 15, label: 'Phase 6 — Interview System Designs' },
  ],
};

let currentRoadmapKey = localStorage.getItem('active_roadmap') || 'sql';
let roadmapData = [];
let progress    = {};
let activeFilter = 'all';
let activeSearch = '';

// ─── Init ─────────────────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', async () => {
  const keyAtBoot = currentRoadmapKey;
  document.getElementById('roadmap-select').value = keyAtBoot;
  updateRoadmapUI();
  await loadRoadmap();
  // If the user switched roadmaps before this initial load resolved, let switchRoadmap win.
  if (currentRoadmapKey !== keyAtBoot || roadmapData.length === 0) return;
  loadProgress();
  renderDashboard();
  renderRoadmap();
  setupEventListeners();
});

// ─── Roadmap Switching ────────────────────────────────────────────────────────

async function switchRoadmap(key) {
  if (!ROADMAPS[key] || key === currentRoadmapKey) return;
  currentRoadmapKey = key;
  roadmapData = [];  // clear immediately so stale data from the previous roadmap cannot leak through
  localStorage.setItem('active_roadmap', key);
  activeFilter = 'all';
  activeSearch = '';
  document.getElementById('search-input').value = '';
  document.getElementById('filter-select').value = 'all';
  document.getElementById('roadmap-container').innerHTML =
    '<div class="no-results">Loading roadmap data…</div>';
  updateRoadmapUI();
  await loadRoadmap();
  // loadRoadmap discards the result if superseded; re-check the key before proceeding.
  if (currentRoadmapKey !== key || roadmapData.length === 0) return;
  loadProgress();
  renderDashboard();
  renderRoadmap();
}

function updateRoadmapUI() {
  const cfg = ROADMAPS[currentRoadmapKey];
  document.getElementById('app-title').textContent    = cfg.label;
  document.getElementById('app-subtitle').textContent = cfg.subtitle;
  const lbl = document.getElementById('label-items');
  if (lbl) lbl.textContent = cfg.itemsLabel;
}

// ─── Data Loading ─────────────────────────────────────────────────────────────

async function loadRoadmap() {
  const keyAtStart = currentRoadmapKey;
  try {
    const resp = await fetch(ROADMAPS[keyAtStart].file);
    if (!resp.ok) throw new Error('HTTP ' + resp.status);
    const data = await resp.json();
    // Discard the result if the user switched roadmaps while the fetch was in flight.
    if (currentRoadmapKey !== keyAtStart) return;
    roadmapData = data;
  } catch (err) {
    roadmapData = [];
    if (currentRoadmapKey === keyAtStart) showServerError();
  }
}

function showServerError() {
  document.getElementById('roadmap-container').innerHTML = `
    <div id="error-msg">
      <h2>&#9888; Local Server Required</h2>
      <p>Browsers block <code>fetch()</code> for local files. Start a tiny server in this folder:</p>
      <ul>
        <li><strong>VS Code (easiest):</strong> Install the <em>Live Server</em> extension &rarr; right-click <code>index.html</code> &rarr; <em>Open with Live Server</em></li>
        <li><strong>Python 3:</strong>
          <pre>cd path/to/sql-mastery-tracker
python -m http.server 8000</pre>
          Then open <a href="http://localhost:8000" target="_blank">http://localhost:8000</a>
        </li>
        <li><strong>Node.js:</strong> <pre>npx serve .</pre></li>
      </ul>
    </div>`;
}

// ─── Progress Storage ─────────────────────────────────────────────────────────

function loadProgress() {
  const raw = localStorage.getItem(ROADMAPS[currentRoadmapKey].storageKey);
  if (raw) {
    progress = JSON.parse(raw);
  } else {
    progress = {
      completedDays:      {},
      completedQuestions: {},
      notes:              {},
      startDate: new Date().toISOString(),
    };
  }
}

function saveProgress() {
  localStorage.setItem(ROADMAPS[currentRoadmapKey].storageKey, JSON.stringify(progress));
}

// ─── Stats Calculations ───────────────────────────────────────────────────────

function calculateProgress() {
  const cfg        = ROADMAPS[currentRoadmapKey];
  const totalDays  = roadmapData.length;
  const totalItems = roadmapData.reduce(
    (sum, d) => sum + (Array.isArray(d[cfg.itemsKey]) ? d[cfg.itemsKey].length : 0), 0
  );
  const completedDays = Object.keys(progress.completedDays)
    .filter(k => progress.completedDays[k]).length;
  let completedItems = 0;
  for (const key in progress.completedQuestions) {
    if (Array.isArray(progress.completedQuestions[key])) {
      completedItems += progress.completedQuestions[key].length;
    }
  }
  const progressPercent = totalDays > 0 ? Math.round((completedDays / totalDays) * 100) : 0;
  return { totalDays, totalItems, completedDays, completedItems, progressPercent };
}

function calculateReadiness() {
  const s = calculateProgress();
  if (s.totalDays === 0) return 0;
  const dayScore = (s.completedDays / s.totalDays) * 60;
  const qScore   = s.totalItems > 0 ? (s.completedItems / s.totalItems) * 40 : 0;
  return Math.min(100, Math.round(dayScore + qScore));
}

// ─── Dashboard ────────────────────────────────────────────────────────────────

function renderDashboard() {
  const s        = calculateProgress();
  const readiness = calculateReadiness();
  const currentDay = s.completedDays + 1;

  document.getElementById('stat-current-day').textContent =
    currentDay <= s.totalDays ? 'Day ' + currentDay : '✓ Done';
  document.getElementById('stat-days-completed').textContent    = s.completedDays;
  document.getElementById('stat-questions-completed').textContent = s.completedItems;
  document.getElementById('stat-progress').textContent          = s.progressPercent + '%';

  const readEl = document.getElementById('stat-readiness');
  readEl.textContent = readiness + '/100';
  readEl.className = 'value ' +
    (readiness >= 70 ? 'readiness-high' : readiness >= 40 ? 'readiness-mid' : 'readiness-low');

  document.getElementById('progress-bar').style.width = s.progressPercent + '%';
}

// ─── Filtering & Search ───────────────────────────────────────────────────────

function searchRoadmap() {
  activeSearch = document.getElementById('search-input').value.toLowerCase().trim();
  renderRoadmap();
}

function filterRoadmap() {
  activeFilter = document.getElementById('filter-select').value;
  renderRoadmap();
}

function resetView() {
  activeSearch = '';
  activeFilter = 'all';
  document.getElementById('search-input').value = '';
  document.getElementById('filter-select').value = 'all';
  renderRoadmap();
}

function getFilteredDays() {
  let days = [...roadmapData];

  const s = calculateProgress();
  const currentWeekStart = s.completedDays + 1;
  const currentWeekEnd   = Math.min(currentWeekStart + 6, roadmapData.length);

  if (activeFilter === 'completed') {
    days = days.filter(d => progress.completedDays[d.day]);
  } else if (activeFilter === 'pending') {
    days = days.filter(d => !progress.completedDays[d.day]);
  } else if (activeFilter === 'current-week') {
    days = days.filter(d => d.day >= currentWeekStart && d.day <= currentWeekEnd);
  }

  if (activeSearch) {
    days = days.filter(d => {
      const topicMatch   = d.topic.toLowerCase().includes(activeSearch);
      const conceptMatch = d.concepts.some(c => c.toLowerCase().includes(activeSearch));
      if (d.questions) {
        return topicMatch || conceptMatch
          || d.questions.some(q => q.title.toLowerCase().includes(activeSearch))
          || d.questions.some(q => q.platform.toLowerCase().includes(activeSearch));
      }
      if (d.hands_on_tasks) {
        return topicMatch || conceptMatch
          || d.hands_on_tasks.some(t => t.toLowerCase().includes(activeSearch))
          || (d.interview_questions || []).some(q => q.toLowerCase().includes(activeSearch));
      }
      if (d.architecture_tasks) {
        return topicMatch || conceptMatch
          || d.architecture_tasks.some(t => t.toLowerCase().includes(activeSearch))
          || (d.interview_questions || []).some(q => q.toLowerCase().includes(activeSearch))
          || (d.design_exercise || '').toLowerCase().includes(activeSearch);
      }
      return topicMatch || conceptMatch;
    });
  }

  return days;
}

// ─── Rendering ────────────────────────────────────────────────────────────────

function renderRoadmap() {
  const container = document.getElementById('roadmap-container');
  container.innerHTML = '';
  const days   = getFilteredDays();
  const phases = PHASES_MAP[currentRoadmapKey];

  if (days.length === 0) {
    container.innerHTML = '<div class="no-results">No days match your search / filter.</div>';
    return;
  }

  let currentPhaseIdx = -1;

  days.forEach(day => {
    if (!activeSearch && activeFilter === 'all') {
      const phaseIdx = phases.findIndex(p => day.day >= p.start && day.day <= p.end);
      if (phaseIdx !== currentPhaseIdx) {
        currentPhaseIdx = phaseIdx;
        if (phaseIdx !== -1) {
          const ph = document.createElement('div');
          ph.className  = 'phase-header';
          ph.textContent = phases[phaseIdx].label;
          container.appendChild(ph);
        }
      }
    }
    container.appendChild(createDayCard(day));
  });
}

function createDayCard(day) {
  const isDone      = !!progress.completedDays[day.day];
  const completedQs = progress.completedQuestions[day.day] || [];
  const note        = progress.notes[day.day] || '';
  const cfg         = ROADMAPS[currentRoadmapKey];
  const items       = Array.isArray(day[cfg.itemsKey]) ? day[cfg.itemsKey] : [];
  const doneCount   = completedQs.length;

  const card = document.createElement('div');
  card.className = 'day-card' + (isDone ? ' completed' : '');
  card.id = 'day-' + day.day;

  const conceptsHtml = day.concepts.map(c => `<li>${escHtml(c)}</li>`).join('');

  const headerRight = isDone
    ? `<span class="badge-complete">✓ Complete</span>`
    : `<span style="font-size:11px;color:#888;">${doneCount}/${items.length} ${cfg.itemsShort}</span>`;

  // ── Items section — differs by roadmap type ───────────────────────────────
  let itemsSectionHtml = '';

  if (cfg.key === 'sql' && day.questions) {
    const questionsHtml = day.questions.map((q, i) => {
      const checked   = completedQs.includes(i);
      const diffClass = 'diff-' + q.difficulty.toLowerCase();
      return `<li>
        <input type="checkbox" id="q${day.day}_${i}" ${checked ? 'checked' : ''}
          onchange="toggleQuestion(${day.day}, ${i})">
        <label for="q${day.day}_${i}">
          <a class="q-title" href="${escHtml(q.url)}" target="_blank" rel="noopener">${escHtml(q.title)}</a>
          <span class="q-platform">[${escHtml(q.platform)}]</span>
          <span class="q-diff ${diffClass}">${escHtml(q.difficulty)}</span>
        </label>
      </li>`;
    }).join('');
    itemsSectionHtml = `
      <div class="day-section">
        <strong>Questions (Easy→Hard)</strong>
        <ul class="question-list">${questionsHtml}</ul>
      </div>`;

  } else if (cfg.key === 'pyspark' && day.hands_on_tasks) {
    const tasksHtml = day.hands_on_tasks.map((task, i) => {
      const checked = completedQs.includes(i);
      return `<li>
        <input type="checkbox" id="q${day.day}_${i}" ${checked ? 'checked' : ''}
          onchange="toggleQuestion(${day.day}, ${i})">
        <label for="q${day.day}_${i}" class="task-label">${escHtml(task)}</label>
      </li>`;
    }).join('');
    const iqHtml = (day.interview_questions || []).map((iq, i) =>
      `<li class="iq-item"><span class="iq-num">${i + 1}.</span>${escHtml(iq)}</li>`
    ).join('');
    itemsSectionHtml = `
      <div class="day-section">
        <strong>Hands-on Tasks</strong>
        <ul class="question-list task-list">${tasksHtml}</ul>
      </div>
      <div class="day-section">
        <strong>Interview Questions</strong>
        <ol class="iq-list">${iqHtml}</ol>
      </div>`;

  } else if (cfg.key === 'system_design' && day.architecture_tasks) {
    const tasksHtml = day.architecture_tasks.map((task, i) => {
      const checked = completedQs.includes(i);
      return `<li>
        <input type="checkbox" id="q${day.day}_${i}" ${checked ? 'checked' : ''}
          onchange="toggleQuestion(${day.day}, ${i})">
        <label for="q${day.day}_${i}" class="task-label">${escHtml(task)}</label>
      </li>`;
    }).join('');
    const iqHtml = (day.interview_questions || []).map((iq, i) =>
      `<li class="iq-item"><span class="iq-num">${i + 1}.</span>${escHtml(iq)}</li>`
    ).join('');
    itemsSectionHtml = `
      <div class="day-section">
        <strong>Architecture Tasks</strong>
        <ul class="question-list task-list">${tasksHtml}</ul>
      </div>
      <div class="day-section">
        <strong>Interview Questions</strong>
        <ol class="iq-list">${iqHtml}</ol>
      </div>
      <div class="day-section">
        <strong>Design Exercise</strong>
        <div class="design-exercise">${escHtml(day.design_exercise || '')}</div>
      </div>`;
  }

  card.innerHTML = `
    <div class="day-header" onclick="toggleCardBody(${day.day})">
      <h3>Day ${day.day}: ${escHtml(day.topic)}</h3>
      <div style="display:flex;align-items:center;gap:10px;">
        ${headerRight}
        <span class="collapse-icon" id="icon-${day.day}">▶</span>
      </div>
    </div>
    <div class="day-body" id="body-${day.day}">
      <div class="day-section">
        <strong>Resource</strong>
        <a class="resource-link" href="${escHtml(day.resource.url)}" target="_blank" rel="noopener">
          ${escHtml(day.resource.title)}
        </a>
      </div>
      <div class="day-section">
        <strong>Concepts to Learn</strong>
        <ul class="concepts-list">${conceptsHtml}</ul>
      </div>
      ${itemsSectionHtml}
      <div class="day-section">
        <strong>Personal Notes</strong>
        <textarea class="notes-textarea"
          id="notes-${day.day}"
          placeholder="Key insights, patterns noticed, mistakes made…"
          onblur="saveNote(${day.day})">${escHtml(note)}</textarea>
      </div>
      <button class="btn-mark ${isDone ? 'is-complete' : ''}"
        onclick="toggleDayComplete(${day.day})">
        ${isDone ? '✓ Mark as Incomplete' : 'Mark Day Complete'}
      </button>
    </div>`;

  return card;
}

// ─── Card Interaction ─────────────────────────────────────────────────────────

function toggleCardBody(dayNumber) {
  const body   = document.getElementById('body-' + dayNumber);
  const icon   = document.getElementById('icon-' + dayNumber);
  const isOpen = body.classList.contains('open');
  body.classList.toggle('open', !isOpen);
  icon.textContent = isOpen ? '▶' : '▼';
}

function toggleQuestion(dayNumber, questionIndex) {
  if (!progress.completedQuestions[dayNumber]) {
    progress.completedQuestions[dayNumber] = [];
  }
  const arr = progress.completedQuestions[dayNumber];
  const idx = arr.indexOf(questionIndex);
  if (idx === -1) arr.push(questionIndex);
  else arr.splice(idx, 1);
  saveProgress();
  renderDashboard();
  const card = document.getElementById('day-' + dayNumber);
  if (card) {
    const span = card.querySelector('.day-header span[style]');
    if (span && !progress.completedDays[dayNumber]) {
      const cfg   = ROADMAPS[currentRoadmapKey];
      const dayObj = roadmapData.find(d => d.day === dayNumber);
      const total = dayObj && dayObj[cfg.itemsKey] ? dayObj[cfg.itemsKey].length : 0;
      span.textContent = arr.length + '/' + total + ' ' + cfg.itemsShort;
    }
  }
}

function toggleDayComplete(dayNumber) {
  progress.completedDays[dayNumber] = !progress.completedDays[dayNumber];
  saveProgress();
  renderDashboard();
  renderRoadmap();
}

function saveNote(dayNumber) {
  const ta = document.getElementById('notes-' + dayNumber);
  if (ta) {
    progress.notes[dayNumber] = ta.value;
    saveProgress();
  }
}

// ─── Export ───────────────────────────────────────────────────────────────────

function exportProgress() {
  const s   = calculateProgress();
  const cfg = ROADMAPS[currentRoadmapKey];
  const payload = {
    roadmap:            cfg.label,
    exportDate:         new Date().toISOString(),
    statistics:         { ...s, readinessScore: calculateReadiness() },
    startDate:          progress.startDate,
    completedDays:      progress.completedDays,
    completedQuestions: progress.completedQuestions,
    notes:              progress.notes,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = cfg.key + '_mastery_progress_' + new Date().toISOString().slice(0, 10) + '.json';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ─── Event Listeners ──────────────────────────────────────────────────────────

function setupEventListeners() {
  document.getElementById('search-input').addEventListener('input', searchRoadmap);
  document.getElementById('filter-select').addEventListener('change', filterRoadmap);
}

// ─── Utilities ────────────────────────────────────────────────────────────────

function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
