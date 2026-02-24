/* ─── Storage Key ─── */
const STORAGE_KEY = 'tennis_journal_v1';

/* ─── State ─── */
let currentYear  = new Date().getFullYear();
let currentMonth = new Date().getMonth();   // 0-indexed
let selectedDateKey = null;                 // 'YYYY-MM-DD'

/* ─── DOM Refs ─── */
const calGrid      = document.getElementById('calGrid');
const calTitle     = document.getElementById('calTitle');
const monthBadge   = document.getElementById('monthBadge');
const prevBtn      = document.getElementById('prevBtn');
const nextBtn      = document.getElementById('nextBtn');
const overlay      = document.getElementById('overlay');
const modal        = document.getElementById('modal');
const modalDate    = document.getElementById('modalDate');
const practiceInput = document.getElementById('practiceInput');
const improveInput  = document.getElementById('improveInput');
const saveBtn      = document.getElementById('saveBtn');
const closeBtn     = document.getElementById('closeBtn');
const cancelBtn    = document.getElementById('cancelBtn');
const toast        = document.getElementById('toast');
const recentList   = document.getElementById('recentList');
const statMonth    = document.getElementById('statMonth');
const statTotal    = document.getElementById('statTotal');
const statStreak   = document.getElementById('statStreak');

/* ─── Helpers ─── */
function pad(n) { return String(n).padStart(2, '0'); }
function dateKey(y, m, d) { return `${y}-${pad(m+1)}-${pad(d)}`; }
function parseKey(key) {
  const [y, m, d] = key.split('-').map(Number);
  return { y, m: m - 1, d };
}

function loadData() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {}; } 
  catch { return {}; }
}
function saveData(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

/* ─── Month name ─── */
const MONTHS_KO = ['1월','2월','3월','4월','5월','6월','7월','8월','9월','10월','11월','12월'];

/* ─── Build Calendar ─── */
function buildCalendar() {
  const data  = loadData();
  const today = new Date();
  const todayKey = dateKey(today.getFullYear(), today.getMonth(), today.getDate());

  calTitle.textContent  = `${currentYear}년 ${MONTHS_KO[currentMonth]}`;
  monthBadge.textContent = MONTHS_KO[currentMonth];

  calGrid.innerHTML = '';

  const firstDay = new Date(currentYear, currentMonth, 1).getDay();
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const daysInPrev  = new Date(currentYear, currentMonth, 0).getDate();

  // Previous month tail
  for (let i = 0; i < firstDay; i++) {
    const dayNum = daysInPrev - firstDay + 1 + i;
    const cell = makeCell(dayNum, currentYear, currentMonth - 1, dayNum, data, todayKey, true);
    calGrid.appendChild(cell);
  }

  // Current month
  for (let d = 1; d <= daysInMonth; d++) {
    const cell = makeCell(d, currentYear, currentMonth, d, data, todayKey, false);
    calGrid.appendChild(cell);
  }

  // Next month head
  const total = firstDay + daysInMonth;
  const remaining = total % 7 === 0 ? 0 : 7 - (total % 7);
  for (let d = 1; d <= remaining; d++) {
    const cell = makeCell(d, currentYear, currentMonth + 1, d, data, todayKey, true);
    calGrid.appendChild(cell);
  }

  updateStats(data);
  renderRecent(data);
}

function makeCell(dayNum, year, month, date, data, todayKey, otherMonth) {
  // Normalize month/year for key generation
  let y = year, m = month;
  if (m < 0)  { m = 11; y -= 1; }
  if (m > 11) { m = 0;  y += 1; }

  const key  = dateKey(y, m, date);
  const cell = document.createElement('div');
  cell.className = 'cal-cell';
  cell.dataset.key = key;

  // Day-of-week classes
  const dow = new Date(y, m, date).getDay();
  if (dow === 0) cell.classList.add('sunday');
  if (dow === 6) cell.classList.add('saturday');
  if (otherMonth)     cell.classList.add('other-month');
  if (key === todayKey) cell.classList.add('today');
  if (data[key])      cell.classList.add('has-record');

  cell.innerHTML = `<span>${date}</span>`;

  if (!otherMonth) {
    cell.addEventListener('click', () => openModal(key));
  }

  return cell;
}

/* ─── Stats ─── */
function updateStats(data) {
  const keys = Object.keys(data);
  const total = keys.length;

  // Month count
  const prefix = `${currentYear}-${pad(currentMonth + 1)}`;
  const month  = keys.filter(k => k.startsWith(prefix)).length;

  // Streak (from today backwards)
  let streak = 0;
  const today = new Date();
  for (let i = 0; i < 365; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const k = dateKey(d.getFullYear(), d.getMonth(), d.getDate());
    if (data[k]) streak++;
    else if (i > 0) break; // allow today to be missing
  }

  statMonth.textContent  = month;
  statTotal.textContent  = total;
  statStreak.textContent = streak;
}

/* ─── Recent Records ─── */
function renderRecent(data) {
  const sorted = Object.entries(data)
    .sort((a, b) => b[0].localeCompare(a[0]))
    .slice(0, 5);

  recentList.innerHTML = '';

  if (sorted.length === 0) {
    recentList.innerHTML = '<p class="recent-empty">아직 기록이 없어요 🎾<br>달력에서 날짜를 눌러 첫 기록을 남겨보세요!</p>';
    return;
  }

  sorted.forEach(([key, record]) => {
    const { y, m, d } = parseKey(key);
    const label = `${y}년 ${m + 1}월 ${d}일`;
    const card = document.createElement('div');
    card.className = 'recent-card';
    card.innerHTML = `
      <div class="recent-card-date">${label}</div>
      <div class="recent-card-practice">${record.practice || '(연습 내용 없음)'}</div>
    `;
    card.addEventListener('click', () => openModal(key));
    recentList.appendChild(card);
  });
}

/* ─── Modal ─── */
function openModal(key) {
  selectedDateKey = key;
  const { y, m, d } = parseKey(key);
  modalDate.textContent = `${y}년 ${m + 1}월 ${d}일`;

  const data   = loadData();
  const record = data[key] || {};
  practiceInput.value = record.practice || '';
  improveInput.value  = record.improve  || '';

  modal.classList.add('open');
  overlay.classList.add('active');
  document.body.style.overflow = 'hidden';

  // Slight delay to focus for keyboard
  setTimeout(() => practiceInput.focus(), 400);
}

function closeModal() {
  modal.classList.remove('open');
  overlay.classList.remove('active');
  document.body.style.overflow = '';
  selectedDateKey = null;
}

/* ─── Save ─── */
function saveRecord() {
  if (!selectedDateKey) return;
  const data   = loadData();
  data[selectedDateKey] = {
    practice: practiceInput.value.trim(),
    improve:  improveInput.value.trim(),
    updatedAt: new Date().toISOString(),
  };
  saveData(data);
  closeModal();
  buildCalendar();
  showToast('✅ 저장되었습니다!');
}

/* ─── Toast ─── */
let toastTimer;
function showToast(msg) {
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2500);
}

/* ─── Event Listeners ─── */
prevBtn.addEventListener('click', () => {
  currentMonth--;
  if (currentMonth < 0) { currentMonth = 11; currentYear--; }
  buildCalendar();
});

nextBtn.addEventListener('click', () => {
  currentMonth++;
  if (currentMonth > 11) { currentMonth = 0; currentYear++; }
  buildCalendar();
});

overlay.addEventListener('click', closeModal);
closeBtn.addEventListener('click', closeModal);
cancelBtn.addEventListener('click', closeModal);
saveBtn.addEventListener('click', saveRecord);

// Keyboard ESC
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeModal();
});

/* ─── Init ─── */
buildCalendar();
