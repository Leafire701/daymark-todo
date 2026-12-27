import {
  STORAGE_KEY,
  WEEKDAY_NAMES,
  WEEKDAY_LONG,
  WEEK_ORDER,
  STATUS,
  addDays,
  weekdayOf,
  todayString,
  monthOf,
  monthLabel,
  dateLabel,
  fullDateLabel,
  weekAround,
  monthGrid,
  shiftMonth,
  parseMonth,
  parseYmd,
  getDayItems,
  summarizeItems,
  getDaySummary,
  getMonthSummary,
  getMarkedDays,
  addTask,
  updateTask,
  archiveTask,
  setStatus,
  exportState,
  parseImportedState,
} from './core.js';

const APP_VERSION = '1.0.0';
const MONTHS_EN = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

/* ───────────────────────────── Icons ───────────────────────────── */

const ICON_PATHS = {
  prev: '<path d="M14.5 5.5 8 12l6.5 6.5"/>',
  next: '<path d="m9.5 5.5 6.5 6.5-6.5 6.5"/>',
  check: '<path d="m5 12.6 4.3 4.2L19 6.8"/>',
  cross: '<path d="M6.5 6.5 17.5 17.5M17.5 6.5 6.5 17.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17"/>',
  repeat: '<path d="M4 11a7 7 0 0 1 12.2-4.7L20 10M20 5v5h-5M20 13a7 7 0 0 1-12.2 4.7L4 14M4 19v-5h5"/>',
  sliders: '<path d="M5 7h14M5 17h14"/><circle cx="9" cy="7" r="2.2" fill="currentColor" stroke="none"/><circle cx="15" cy="17" r="2.2" fill="currentColor" stroke="none"/>',
  list: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="m8 9 1.4 1.4L12 7.8M8 15l1.4 1.4L12 13.8M14 9h3M14 15h3"/>',
  footprints: '<path d="M6.5 3.5c-1.4 1.5-2 3.6-1.6 5.6.4 1.9 2.2 2.5 3.6 1.4 1.3-1.2 1.3-3.9.5-5.3-.7-1.3-1.7-2.6-2.5-1.7ZM5.4 13.8c.3 1 .4 2 .2 3-.2 1.3.6 2.7 1.9 2.7 1.4 0 2-1.4 1.7-2.6-.4-1.2-.7-2.2-.7-3.3-.1-1.4-1.9-1.3-3.1.2ZM17.8 7c.8-1 1.6-2.4.8-3.1-.8-.6-1.9.6-2.6 1.8-.8 1.5-.8 4.1.5 5.3 1.5 1.2 3.3.4 3.7-1.4.4-1.9-.2-3.9-1.1-5.2-.4-.8-1.1-.6-1.3 2.6ZM18.7 13.8c-1.2-1.5-3-1.6-3.1-.2 0 1.1-.3 2.1-.7 3.3-.3 1.2.3 2.6 1.7 2.6 1.3 0 2.1-1.4 1.9-2.7-.2-1-.1-2 .2-3Z"/>',
  download: '<path d="M12 3.5v11M7.5 10.5 12 15l4.5-4.5M4.5 19.5h15"/>',
  upload: '<path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M4.5 19.5h15"/>',
  trash: '<path d="M4.5 7h15M9.5 7V4h5v3M7 7l.8 12h8.4L17 7M10 11v4.5M14 11v4.5"/>',
  shield: '<path d="M12 3.5 5 6v5.4c0 4.2 2.7 7.6 7 9.1 4.3-1.5 7-4.9 7-9.1V6l-7-2.5Z"/><path d="m8.8 12 2.2 2.2 4.2-4.4"/>',
  sparkle: '<path d="M12 3c.5 4.5 2.5 6.5 7 7-4.5.5-6.5 2.5-7 7-.5-4.5-2.5-6.5-7-7 4.5-.5 6.5-2.5 7-7ZM19 16c.2 1.7 1 2.5 2.7 2.7-1.7.2-2.5 1-2.7 2.7-.2-1.7-1-2.5-2.7-2.7 1.7-.2 2.5-1 2.7-2.7Z"/>',
  chevronDown: '<path d="m6 9 6 6 6-6"/>',
  arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
};

function icon(name, className = '') {
  return `<svg class="icon ${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICON_PATHS[name] || ''}</svg>`;
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

/* ───────────────────────────── Local state ───────────────────────────── */

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { version: 1, tasks: [], days: {} };
    return parseImportedState(raw);
  } catch (error) {
    console.warn('日迹：读取本地数据失败', error);
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) localStorage.setItem(`daymark.recovery.${Date.now()}`, raw);
    } catch {
      // 忽略备份原始值的失败。
    }
    return { version: 1, tasks: [], days: {} };
  }
}

let state = loadState();
let storageFailed = false;

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    storageFailed = false;
  } catch (error) {
    console.warn('日迹：写入本地数据失败', error);
    storageFailed = true;
    showToast('浏览器未能保存数据，请先导出备份', 'error');
  }
}

const todayAtStart = todayString();
const ui = {
  view: 'day',
  selectedDate: todayAtStart,
  month: monthOf(todayAtStart),
  modal: null,
  editingId: null,
  newTaskDate: todayAtStart,
  installAvailable: false,
};

let deferredInstallPrompt = null;
let toastTimer = null;
let lastFocusBeforeModal = null;

/* ───────────────────────────── Small UI helpers ───────────────────────────── */

function showToast(message, kind = '') {
  const root = document.getElementById('toast-root');
  if (!root) return;
  root.innerHTML = '';
  const toast = document.createElement('div');
  toast.className = `toast ${kind ? `toast-${kind}` : ''}`;
  toast.textContent = message;
  root.append(toast);
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toast.classList.add('toast-leave');
    window.setTimeout(() => root.replaceChildren(), 260);
  }, 2400);
}

function buzz(pattern = 8) {
  try {
    if (navigator.vibrate) navigator.vibrate(pattern);
  } catch {
    // 某些浏览器禁止在没有用户手势时震动，忽略即可。
  }
}

function isToday(date) {
  return date === todayString();
}

function dayWord(date) {
  if (date === todayString()) return '今天';
  if (date === addDays(todayString(), 1)) return '明天';
  if (date === addDays(todayString(), -1)) return '昨天';
  return WEEKDAY_LONG[weekdayOf(date)];
}

function relativeDateWord(date) {
  if (date === todayString()) return '今天';
  if (date === addDays(todayString(), 1)) return '明天';
  if (date === addDays(todayString(), -1)) return '昨天';
  return date < todayString() ? '那一天' : '这一天';
}

function greetingStats(stats) {
  if (stats.total === 0) return ['留一点空白', '今天还没有安排，先写下一件小事吧。'];
  if (stats.pending === 0 && stats.missed === 0) return ['漂亮收官', '每一件都打了勾，今天稳稳地完成了。'];
  if (stats.pending === 0 && stats.done === 0) return ['诚实记录', '没做完也没关系，愿意留下记号就很好。'];
  if (stats.pending === 0) return ['都有了下落', '打过勾，也打过叉。认真面对，就是收获。'];
  return ['慢慢来', '不必一次做完所有事，先完成眼前这一件。'];
}

function hasAnyData() {
  return state.tasks.length > 0 || Object.keys(state.days || {}).length > 0;
}

/* ───────────────────────────── Brand & navigation ───────────────────────────── */

function brandBar() {
  return `
    <header class="topbar">
      <button class="brand" type="button" data-action="go-today" aria-label="日迹，回到今天">
        <img class="brand-mark" src="./assets/icons/icon-64.png" width="40" height="40" alt="">
        <span class="brand-word">日迹<small>DAYMARK</small></span>
      </button>
      <button class="round-button" type="button" data-action="open-data" aria-label="数据与设置" title="数据与设置">
        ${icon('sliders')}
      </button>
    </header>`;
}

function dock(active) {
  return `
    <nav class="dock" aria-label="主要导航">
      <button class="dock-item ${active === 'day' ? 'is-active' : ''}" type="button" data-action="go-day" ${active === 'day' ? 'aria-current="page"' : ''}>
        ${icon('list')}<span>清单</span>
      </button>
      <button class="dock-add" type="button" data-action="add" aria-label="添加待办">
        ${icon('plus')}<span>添加</span>
      </button>
      <button class="dock-item ${active === 'history' ? 'is-active' : ''}" type="button" data-action="go-history" ${active === 'history' ? 'aria-current="page"' : ''}>
        ${icon('footprints')}<span>足迹</span>
      </button>
    </nav>`;
}

/* ───────────────────────────── Day view ───────────────────────────── */

function renderTask(task, index) {
  const status = task.status;
  const safeId = escapeHtml(task.taskId);
  const safeTitle = escapeHtml(task.title);
  const isActive = (value) => status === value;
  const bodyTag = task.editable ? 'button' : 'div';
  const bodyAttrs = task.editable
    ? `type="button" data-action="edit-task" data-id="${safeId}" aria-label="编辑待办：${safeTitle}"`
    : 'aria-label="这是一条保留的历史记录"';
  const meta = [];
  if (task.repeatText) meta.push(`<span class="tag tag-repeat">${icon('repeat')}${escapeHtml(task.repeatText)}</span>`);
  if (task.note) meta.push(`<span class="task-note">${escapeHtml(task.note)}</span>`);
  if (task.archived) meta.push('<span class="tag tag-archive">历史记录</span>');

  // 已归档的历史记录只读：状态仍清楚展示，但不能继续修改它。
  const doneControl = task.editable
    ? `<button class="mark mark-done ${isActive(STATUS.DONE) ? 'is-active' : ''}" type="button" data-action="mark" data-status="done" data-id="${safeId}" aria-pressed="${isActive(STATUS.DONE)}" aria-label="${isActive(STATUS.DONE) ? '取消打勾' : '打勾，标记为已完成'}：${safeTitle}" title="完成 · 打勾">${icon('check')}</button>`
    : `<span class="mark mark-done is-static ${isActive(STATUS.DONE) ? 'is-active' : ''}" role="img" aria-label="${isActive(STATUS.DONE) ? '历史记录：已完成' : '历史记录：未标记'}">${icon('check')}</span>`;
  const missedControl = task.editable
    ? `<button class="mark mark-missed ${isActive(STATUS.MISSED) ? 'is-active' : ''}" type="button" data-action="mark" data-status="missed" data-id="${safeId}" aria-pressed="${isActive(STATUS.MISSED)}" aria-label="${isActive(STATUS.MISSED) ? '取消打叉' : '打叉，标记为未完成'}：${safeTitle}" title="未完成 · 打叉">${icon('cross')}</button>`
    : `<span class="mark mark-missed is-static ${isActive(STATUS.MISSED) ? 'is-active' : ''}" role="img" aria-label="${isActive(STATUS.MISSED) ? '历史记录：未完成' : '历史记录：未标记'}">${icon('cross')}</span>`;

  return `
    <article class="task-card status-${status}${task.archived ? ' is-archived' : ''}" style="--i:${index}" data-task-id="${safeId}">
      ${doneControl}
      <${bodyTag} class="task-body" ${bodyAttrs}>
        <span class="task-title">${safeTitle}</span>
        ${meta.length ? `<span class="task-meta">${meta.join('')}</span>` : ''}
      </${bodyTag}>
      ${missedControl}
    </article>`;
}

function renderEmpty(date) {
  const word = relativeDateWord(date);
  return `
    <section class="empty-state" aria-label="这一天暂无待办">
      <svg class="empty-art" viewBox="0 0 260 160" fill="none" aria-hidden="true">
        <circle cx="130" cy="79" r="55" fill="#FBE8C7"/>
        <circle cx="130" cy="79" r="55" stroke="#DEAA56" stroke-width="1.5" stroke-dasharray="2 7" stroke-linecap="round"/>
        <path d="M131 48a31 31 0 0 0-30 24" stroke="#E4A95B" stroke-width="3" stroke-linecap="round"/>
        <path d="M48 117c25-13 45-12 66 0 21-14 53-16 97 8" stroke="#B1C3B1" stroke-width="2" stroke-linecap="round"/>
        <path d="M83 130c19-4 34-4 47 0 20-6 38-6 51 0" stroke="#D5D8C9" stroke-width="2" stroke-linecap="round"/>
        <rect x="24" y="39" width="42" height="42" rx="14" fill="#FFFFFF" stroke="#B8D6C4" stroke-width="1.5" transform="rotate(-11 24 39)"/>
        <path d="m36 59 6 7 12-15" stroke="#38896B" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" transform="rotate(-11 24 39)"/>
        <rect x="199" y="79" width="38" height="38" rx="13" fill="#FFFFFF" stroke="#EDC1B3" stroke-width="1.5" transform="rotate(11 199 79)"/>
        <path d="m210 91 14 14m0-14-14 14" stroke="#E4866F" stroke-width="3" stroke-linecap="round" transform="rotate(11 199 79)"/>
        <path d="M206 29c.5 4.5 2.5 6.5 7 7-4.5.5-6.5 2.5-7 7-.5-4.5-2.5-6.5-7-7 4.5-.5 6.5-2.5 7-7Z" fill="#E8B75C"/>
        <circle cx="37" cy="105" r="3" fill="#E4866F" opacity=".65"/>
        <circle cx="222" cy="43" r="2.5" fill="#63A88A" opacity=".75"/>
      </svg>
      <h3>${word}，留一点空白</h3>
      <p>写下一件想做的事。<br>做完打勾，没做完打叉，都是认真生活的痕迹。</p>
      <button class="primary-button" type="button" data-action="add">${icon('plus')}写下第一件待办</button>
    </section>`;
}

function renderDayView() {
  const date = ui.selectedDate;
  const now = todayString();
  const items = getDayItems(state, date);
  const stats = summarizeItems(items);
  const week = weekAround(date);
  const dateParts = parseYmd(date);
  const weekday = weekdayOf(date);
  const isCurrent = date === now;
  const ratio = stats.total === 0 ? 0 : stats.done / stats.total;
  const radius = 32;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - ratio);
  const [mood, note] = greetingStats(stats);

  const weekHtml = week
    .map((day) => {
      const selected = day === date;
      const today = day === now;
      const dayStats = getDaySummary(state, day);
      const dayNum = Number(day.slice(8, 10));
      const sameMonth = monthOf(day) === monthOf(date);
      const marks = `${dayStats.done ? '<i class="week-mark week-mark-done"></i>' : ''}${dayStats.missed ? '<i class="week-mark week-mark-missed"></i>' : ''}`;
      return `<button class="week-day ${selected ? 'is-selected' : ''} ${today ? 'is-today' : ''} ${sameMonth ? '' : 'is-other-month'}" type="button" role="listitem" data-action="pick-date" data-date="${day}" aria-pressed="${selected}" aria-label="${fullDateLabel(day)}，${dayWord(day)}，已完成${dayStats.done}项，未完成${dayStats.missed}项">
        <span class="week-day-name">${WEEKDAY_NAMES[weekdayOf(day)]}</span>
        <span class="week-day-num">${dayNum}</span>
        <span class="week-marks">${marks}</span><span class="week-today-dot"></span>
      </button>`;
    })
    .join('');

  return `
    <div class="page">
      ${brandBar()}
      <section class="hero" aria-labelledby="day-title">
        <span class="hero-orbit orbit-one" aria-hidden="true"></span>
        <span class="hero-orbit orbit-two" aria-hidden="true"></span>
        <div class="hero-top">
          <span class="hero-month">${dateParts.y} <i>·</i> ${MONTHS_EN[dateParts.m - 1]}</span>
          <div class="hero-tools">
            <button class="hero-arrow" type="button" data-action="prev-day" aria-label="前一天">${icon('prev')}</button>
            <button class="hero-arrow" type="button" data-action="next-day" aria-label="后一天">${icon('next')}</button>
            <button class="today-pill ${isCurrent ? 'is-current' : ''}" type="button" data-action="go-today">今天</button>
          </div>
        </div>

        <div class="hero-main">
          <label class="date-pick" title="点按选择日期">
            <span class="date-kicker">${WEEKDAY_LONG[weekday]}${isCurrent ? '<b> · 今天</b>' : ''}</span>
            <h1 id="day-title">${dateLabel(date)}</h1>
            <span class="date-hint">${icon('calendar')} 点按选择日期</span>
            <input id="date-picker" class="date-input" type="date" value="${date}" aria-label="选择要查看或安排的日期">
          </label>
          <div class="progress-ring" role="img" aria-label="今天共有 ${stats.total} 项待办，已完成 ${stats.done} 项">
            <svg viewBox="0 0 80 80" aria-hidden="true">
              <circle cx="40" cy="40" r="${radius}" class="ring-track"></circle>
              <circle cx="40" cy="40" r="${radius}" class="ring-value" style="stroke-dasharray:${circumference.toFixed(2)};stroke-dashoffset:${offset.toFixed(2)}"></circle>
            </svg>
            <div class="ring-label"><strong>${stats.done}</strong><span>/ ${stats.total}</span></div>
          </div>
        </div>

        <div class="hero-tally" aria-label="今日统计">
          <span><i class="tally-dot dot-done"></i>已打勾 <b>${stats.done}</b></span>
          <span><i class="tally-dot dot-missed"></i>已打叉 <b>${stats.missed}</b></span>
          <span><i class="tally-dot dot-pending"></i>待记录 <b>${stats.pending}</b></span>
        </div>

        <div class="week-strip" role="list">${weekHtml}</div>
      </section>

      <main id="main" class="content">
        <div class="section-head">
          <div>
            <p class="mini-eyebrow">${isCurrent ? 'TODAY' : 'DAILY LIST'} <span>·</span> ${mood}</p>
            <h2>${isCurrent ? '今天的清单' : `${dateLabel(date)}的清单`}</h2>
          </div>
          <span class="count-pill">${stats.total} 件</span>
        </div>
        ${items.length ? `<div class="task-list">${items.map(renderTask).join('')}</div>
          <p class="list-note">${note}</p>
          <button class="ghost-add" type="button" data-action="add">${icon('plus')}再添一件待办</button>` : renderEmpty(date)}
        <p class="privacy-line">${icon('shield')}数据只保存在这台设备上，无需登录</p>
      </main>
      ${dock('day')}
    </div>`;
}

/* ───────────────────────────── History view ───────────────────────────── */

function historyMood(summary) {
  if (summary.total === 0) return '这个月还没有印记，今天就是新的开始。';
  if (summary.missed === 0) return `这个月，你已经完成了 ${summary.done} 件小事。`;
  if (summary.done === 0) return `这个月留下了 ${summary.missed} 个叉。没关系，记录本身就是勇气。`;
  return `这个月，你留下了 ${summary.total} 个记号。每个都算数。`;
}

function renderHistoryView() {
  const month = ui.month;
  const parts = parseMonth(month) || parseMonth(monthOf(todayString()));
  const summary = getMonthSummary(state, month);
  const grid = monthGrid(month);
  const today = todayString();
  const marked = getMarkedDays(state, month);
  const isCurrentMonth = month === monthOf(today);
  const year = parts.y;
  const monthNumber = parts.m;

  const cells = grid
    .map((cell) => {
      const cellStats = getDaySummary(state, cell.date);
      const active = cellStats.done + cellStats.missed > 0;
      const cellToday = cell.date === today;
      const labelParts = [fullDateLabel(cell.date), cellToday ? '今天' : '', cellStats.done ? `已完成${cellStats.done}项` : '', cellStats.missed ? `未完成${cellStats.missed}项` : ''].filter(Boolean);
      return `<button class="cal-day ${cell.inMonth ? '' : 'is-outside'} ${cellToday ? 'is-today' : ''} ${active ? 'has-marks' : ''}" type="button" data-action="open-date" data-date="${cell.date}" aria-label="${escapeHtml(labelParts.join('，'))}" title="${escapeHtml(labelParts.join('，'))}">
        <span class="cal-num">${cell.day}</span>
        <span class="cal-marks">${cellStats.done ? '<i class="cal-dot done-dot"></i>' : ''}${cellStats.missed ? '<i class="cal-dot missed-dot"></i>' : ''}</span>
      </button>`;
    })
    .join('');

  const traceRows = marked
    .map((row) => {
      const wd = WEEKDAY_LONG[weekdayOf(row.date)].replace('星期', '周');
      return `<button class="trace-row" type="button" data-action="open-date" data-date="${row.date}" aria-label="查看 ${fullDateLabel(row.date)} 的记录">
        <span class="trace-date"><b>${Number(row.date.slice(8, 10))}</b><small>${wd}</small></span>
        <span class="trace-copy"><span class="trace-title">${Number(row.date.slice(5, 7))}月${Number(row.date.slice(8, 10))}日 · ${wd}</span><span class="trace-meta">${row.done ? `<em class="meta-done">✓ 完成 ${row.done}</em>` : ''}${row.missed ? `<em class="meta-missed">✕ 未完成 ${row.missed}</em>` : ''}</span></span>
        ${icon('arrowRight', 'trace-arrow')}
      </button>`;
    })
    .join('');

  return `
    <div class="page history-page">
      ${brandBar()}
      <main id="main">
      <header class="history-head">
        <p class="mini-eyebrow">YOUR LITTLE TRACES</p>
        <h1>足迹<span>。</span></h1>
        <p>那些被你认真对待的日子，都留在这里。</p>
      </header>

      <section class="month-card" aria-labelledby="month-title">
        <div class="month-head">
          <button class="month-arrow" type="button" data-action="prev-month" aria-label="上个月">${icon('prev')}</button>
          <div class="month-title-wrap">
            <h2 id="month-title">${year}年${monthNumber}月</h2>
            <button class="this-month ${isCurrentMonth ? 'is-hidden' : ''}" type="button" data-action="current-month">回到本月</button>
          </div>
          <button class="month-arrow" type="button" data-action="next-month" aria-label="下个月">${icon('next')}</button>
        </div>
        <p class="month-mood">${historyMood(summary)}</p>
        <div class="month-stats">
          <div class="month-stat"><span class="stat-symbol symbol-done">${icon('check')}</span><strong>${summary.done}</strong><span>已完成</span></div>
          <div class="month-stat"><span class="stat-symbol symbol-missed">${icon('cross')}</span><strong>${summary.missed}</strong><span>未完成</span></div>
          <div class="month-stat"><span class="stat-symbol symbol-days">${icon('sparkle')}</span><strong>${summary.markedDays}</strong><span>记录日</span></div>
        </div>
        <div class="calendar-weekheads" aria-hidden="true"><span>一</span><span>二</span><span>三</span><span>四</span><span>五</span><span>六</span><span>日</span></div>
        <div class="calendar-grid" role="group" aria-label="${year}年${monthNumber}月日历">${cells}</div>
        <div class="calendar-legend" aria-hidden="true"><span><i class="cal-dot done-dot"></i>已完成</span><span><i class="cal-dot missed-dot"></i>未完成</span><span><i class="legend-today"></i>今天</span></div>
      </section>

      <section class="traces-section" aria-labelledby="traces-title">
        <div class="section-head">
          <div><p class="mini-eyebrow">MEMORIES</p><h2 id="traces-title">本月印记</h2></div>
          <span class="count-pill">${marked.length} 天</span>
        </div>
        ${marked.length ? `<div class="trace-list">${traceRows}</div>` : `<div class="no-traces"><span>🌱</span><p>这个月还没有留下印记。<br>去写下一件小事，给它一个勾或叉吧。</p></div>`}
      </section>
      </main>
      ${dock('history')}
    </div>`;
}

/* ───────────────────────────── Modals ───────────────────────────── */

function taskFormModal() {
  const editing = ui.editingId ? state.tasks.find((task) => task.id === ui.editingId) : null;
  const defaultDate = editing ? editing.date : (ui.newTaskDate || ui.selectedDate || todayString());
  const title = editing?.title || '';
  const note = editing?.note || '';
  const repeat = editing?.repeat || 'none';
  const until = editing?.until || '';
  const weekdays = editing ? editing.weekdays : [weekdayOf(defaultDate)];
  const weeklyHidden = repeat !== 'weekly';
  const extraHidden = repeat === 'none';

  const repeatChoices = [
    ['none', '不循环', '仅这一天'],
    ['daily', '每天', '每天出现'],
    ['weekly', '每周', '选择星期'],
    ['monthly', '每月', '同日出现'],
  ]
    .map(
      ([value, label, short]) => `<label class="repeat-choice ${repeat === value ? 'is-checked' : ''}">
        <input type="radio" name="repeat" value="${value}" ${repeat === value ? 'checked' : ''}>
        <span class="repeat-choice-inner"><strong>${label}</strong><small>${short}</small></span>
      </label>`,
    )
    .join('');

  const weekdayChoices = WEEK_ORDER.map(
    (day) => `<label class="weekday-choice"><input type="checkbox" name="weekday" value="${day}" ${weekdays.includes(day) ? 'checked' : ''}><span>${WEEKDAY_NAMES[day]}</span></label>`,
  ).join('');

  return `
    <div class="overlay" id="modal-overlay">
      <section class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title">
        <div class="sheet-grip" aria-hidden="true"></div>
        <div class="sheet-head">
          <div><p class="mini-eyebrow">${editing ? 'EDIT NOTE' : 'NEW NOTE'}</p><h2 id="sheet-title">${editing ? '编辑待办' : '写下待办'}</h2></div>
          <button class="round-button sheet-close" type="button" data-action="close-modal" aria-label="关闭">${icon('close')}</button>
        </div>
        <form id="task-form" novalidate autocomplete="off">
          <label class="field">
            <span class="field-label">要做什么？</span>
            <input class="text-input" id="task-title" name="title" type="text" maxlength="80" required placeholder="例如：读 20 页书" value="${escapeHtml(title)}">
          </label>

          <div class="field-row">
            <label class="field field-date">
              <span class="field-label">日期</span>
              <input class="date-field" name="date" type="date" required value="${defaultDate}">
            </label>
            <label class="field field-note">
              <span class="field-label">备注 <small>可选</small></span>
              <input class="text-input" name="note" type="text" maxlength="240" placeholder="补充一点细节" value="${escapeHtml(note)}">
            </label>
          </div>

          <fieldset class="fieldset repeat-fieldset">
            <legend class="field-label">是否循环</legend>
            <div class="repeat-options">${repeatChoices}</div>
            <div id="repeat-extra" class="repeat-extra" ${extraHidden ? 'hidden' : ''}>
              <div id="weekday-field" class="weekday-field" ${weeklyHidden ? 'hidden' : ''}>
                <span class="mini-label">每周固定的日子</span>
                <div class="weekday-choices">${weekdayChoices}</div>
              </div>
              <label class="field until-field">
                <span class="field-label">结束日期 <small>可选 · 留空就一直循环</small></span>
                <input class="date-field" id="until-input" name="until" type="date" value="${until}" ${extraHidden ? 'disabled' : ''}>
              </label>
            </div>
          </fieldset>

          <p id="form-error" class="form-error" role="alert" hidden></p>

          <div class="sheet-actions">
            ${editing ? `<button class="btn btn-quiet-danger" type="button" data-action="delete-task">${icon('trash')}删除</button>` : ''}
            <button class="btn btn-primary" type="submit">${icon(editing ? 'check' : 'plus')}${editing ? '保存修改' : '添加待办'}</button>
          </div>
        </form>
      </section>
    </div>`;
}

function dataModal() {
  const activeTasks = state.tasks.filter((task) => !task.archived).length;
  const markedDays = new Set(
    Object.entries(state.days || {})
      .filter(([, records]) => Object.keys(records || {}).length > 0)
      .map(([date]) => date),
  ).size;
  const totalMarks = Object.values(state.days || {}).reduce((sum, records) => sum + Object.keys(records || {}).length, 0);
  const standalone = window.matchMedia && window.matchMedia('(display-mode: standalone)').matches;

  return `
    <div class="overlay" id="modal-overlay">
      <section class="sheet data-sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title">
        <div class="sheet-grip" aria-hidden="true"></div>
        <div class="sheet-head">
          <div><p class="mini-eyebrow">YOUR DATA</p><h2 id="sheet-title">数据与关于</h2></div>
          <button class="round-button sheet-close" type="button" data-action="close-modal" aria-label="关闭">${icon('close')}</button>
        </div>

        <div class="data-summary" aria-label="保存的数据概况">
          <div><strong>${activeTasks}</strong><span>件待办</span></div>
          <div><strong>${markedDays}</strong><span>个记录日</span></div>
          <div><strong>${totalMarks}</strong><span>个印记</span></div>
        </div>

        <div class="data-actions">
          <button class="data-action" type="button" data-action="export-data">
            <span class="data-icon">${icon('download')}</span>
            <span class="data-copy"><strong>导出备份</strong><small>把全部待办与每日记录打包成 JSON 文件，换手机也能恢复</small></span>
            ${icon('arrowRight', 'data-chevron')}
          </button>
          <button class="data-action" type="button" data-action="pick-import">
            <span class="data-icon">${icon('upload')}</span>
            <span class="data-copy"><strong>导入备份</strong><small>从之前导出的日迹备份恢复，会覆盖当前设备上的数据</small></span>
            ${icon('arrowRight', 'data-chevron')}
          </button>
          ${deferredInstallPrompt ? `<button class="data-action data-action-install" type="button" data-action="install-app"><span class="data-icon">${icon('sparkle')}</span><span class="data-copy"><strong>安装到手机</strong><small>把它放到主屏幕，像应用一样全屏、离线打开</small></span>${icon('arrowRight', 'data-chevron')}</button>` : ''}
          <button class="data-action data-action-danger" type="button" data-action="clear-data">
            <span class="data-icon">${icon('trash')}</span>
            <span class="data-copy"><strong>清空全部数据</strong><small>永久删除此设备上的全部待办和每日记录</small></span>
            ${icon('arrowRight', 'data-chevron')}
          </button>
        </div>
        <input id="import-file" class="visually-hidden" type="file" accept="application/json,.json">

        <div class="privacy-card">
          ${icon('shield')}
          <div><strong>只属于你的记录</strong><p>日迹不需要账号、不会上传数据，也没有广告。所有内容只保存在当前浏览器的本地存储中；清除浏览器站点数据前，请先导出备份。</p></div>
        </div>
        ${!standalone && !deferredInstallPrompt ? `<p class="install-tip">${icon('sparkle')} 在 Android Chrome 的菜单里选择「安装应用」或「添加到主屏幕」，即可离线使用。</p>` : ''}
        <p class="version-line">日迹 DayMark <span>v${APP_VERSION}</span> · MIT License · 开源</p>
      </section>
    </div>`;
}

function focusModal() {
  requestAnimationFrame(() => {
    const modal = ui.modal;
    if (modal === 'task') {
      const title = document.getElementById('task-title');
      if (title) {
        title.focus({ preventScroll: true });
        const length = title.value.length;
        try { title.setSelectionRange(length, length); } catch { /* date/unusual input */ }
      }
    } else if (modal === 'data') {
      document.querySelector('.sheet-close')?.focus({ preventScroll: true });
    }
  });
}

function closeModal() {
  ui.modal = null;
  ui.editingId = null;
  render();
  if (lastFocusBeforeModal && document.contains(lastFocusBeforeModal)) {
    try { lastFocusBeforeModal.focus({ preventScroll: true }); } catch { /* 忽略消失的按钮 */ }
  }
  lastFocusBeforeModal = null;
}

/* ───────────────────────────── Render loop ───────────────────────────── */

function render() {
  const root = document.getElementById('app');
  if (!root) return;
  const main = ui.view === 'history' ? renderHistoryView() : renderDayView();
  let modal = '';
  if (ui.modal === 'task') modal = taskFormModal();
  else if (ui.modal === 'data') modal = dataModal();
  root.innerHTML = main + modal;
  document.body.classList.toggle('modal-open', Boolean(ui.modal));
  if (ui.modal) focusModal();
  if (storageFailed) showToast('浏览器未能保存数据，请先导出备份', 'error');
}

/* ───────────────────────────── Actions ───────────────────────────── */

function selectDate(date) {
  if (!parseYmd(date)) return;
  ui.selectedDate = date;
  ui.month = monthOf(date);
  ui.view = 'day';
  render();
  window.scrollTo(0, 0);
}

function openTaskModal(editingId = null) {
  if (editingId) {
    const task = state.tasks.find((entry) => entry.id === editingId);
    if (!task || task.archived) {
      showToast('这条历史记录已不能编辑');
      return;
    }
    ui.editingId = editingId;
  } else {
    ui.editingId = null;
    ui.newTaskDate = ui.view === 'day' ? ui.selectedDate : todayString();
  }
  lastFocusBeforeModal = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  ui.modal = 'task';
  render();
}

function openDataModal() {
  lastFocusBeforeModal = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  ui.modal = 'data';
  render();
}

function toggleMark(taskId, status) {
  const date = ui.selectedDate;
  const before = state.days?.[date]?.[taskId]?.status || STATUS.PENDING;
  try {
    state = setStatus(state, taskId, date, status);
  } catch (error) {
    showToast(error.message || '操作失败', 'error');
    return;
  }
  persist();
  buzz(status === STATUS.DONE ? 10 : [7, 35, 7]);
  render();
  if (before === status) showToast('已撤销，恢复为待记录');
  else if (status === STATUS.DONE) showToast('已打勾，今天又完成了一件');
  else showToast('已打叉，记下没做完的也没关系');
}

function openHistory() {
  ui.month = monthOf(ui.view === 'day' ? ui.selectedDate : ui.month);
  ui.view = 'history';
  render();
  window.scrollTo(0, 0);
}

function handleExport() {
  try {
    const text = exportState(state, new Date().toISOString());
    const blob = new Blob([text], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `daymark-backup-${todayString()}.json`;
    document.body.append(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    showToast('备份已导出，请妥善保存这个 JSON 文件');
  } catch (error) {
    console.warn(error);
    showToast('导出失败，请重试', 'error');
  }
}

async function handleImport(file) {
  if (!file) return;
  try {
    if (file.size > 8 * 1024 * 1024) throw new Error('备份文件太大，无法读取');
    const text = await file.text();
    const next = parseImportedState(text);
    if (hasAnyData()) {
      const ok = window.confirm('导入备份会覆盖当前设备上的全部待办和每日记录。\n\n确定继续吗？');
      if (!ok) return;
    }
    state = next;
    persist();
    ui.view = 'day';
    ui.selectedDate = todayString();
    ui.month = monthOf(ui.selectedDate);
    ui.modal = null;
    ui.editingId = null;
    render();
    showToast('备份已导入，欢迎回来');
  } catch (error) {
    console.warn(error);
    showToast(error?.message || '导入失败，请确认文件来自日迹', 'error');
  }
}

function clearAllData() {
  if (!hasAnyData()) {
    showToast('现在没有需要清空的数据');
    return;
  }
  const ok = window.confirm('确定要清空全部待办和每日记录吗？\n\n此操作不可撤销。建议先导出备份。');
  if (!ok) return;
  state = { version: 1, tasks: [], days: {} };
  persist();
  ui.view = 'day';
  ui.selectedDate = todayString();
  ui.month = monthOf(ui.selectedDate);
  ui.modal = null;
  render();
  showToast('已清空，一切可以从这里重新开始');
}

function submitTaskForm(form) {
  const data = new FormData(form);
  const repeat = String(data.get('repeat') || 'none');
  const input = {
    title: data.get('title') ?? '',
    note: data.get('note') ?? '',
    date: String(data.get('date') || ''),
    repeat,
    weekdays: repeat === 'weekly' ? data.getAll('weekday').map(Number) : [],
    until: repeat === 'none' ? null : data.get('until') || null,
  };
  try {
    if (ui.editingId) {
      state = updateTask(state, ui.editingId, input, { now: new Date().toISOString() });
      persist();
      ui.modal = null;
      ui.editingId = null;
      render();
      if (lastFocusBeforeModal && document.contains(lastFocusBeforeModal)) {
        try { lastFocusBeforeModal.focus({ preventScroll: true }); } catch { /* 忽略 */ }
      }
      lastFocusBeforeModal = null;
      showToast('改动已保存');
    } else {
      state = addTask(state, input, { now: new Date().toISOString() });
      persist();
      ui.modal = null;
      ui.view = 'day';
      ui.selectedDate = input.date;
      ui.month = monthOf(input.date);
      render();
      window.scrollTo(0, 0);
      showToast('已添加，给这一天留个记号');
    }
  } catch (error) {
    const box = document.getElementById('form-error');
    if (box) {
      box.textContent = error.message || '保存失败，请检查输入';
      box.hidden = false;
      const title = document.getElementById('task-title');
      if (title) title.setAttribute('aria-invalid', 'true');
    }
    buzz(20);
  }
}

function syncRepeatFields(frequency) {
  const extra = document.getElementById('repeat-extra');
  const weekdays = document.getElementById('weekday-field');
  const until = document.getElementById('until-input');
  if (extra) extra.hidden = frequency === 'none';
  if (weekdays) weekdays.hidden = frequency !== 'weekly';
  if (until) {
    until.disabled = frequency === 'none';
    if (frequency === 'none') until.value = '';
  }
  document.querySelectorAll('.repeat-choice').forEach((label) => {
    const input = label.querySelector('input');
    label.classList.toggle('is-checked', Boolean(input?.checked));
  });
}

/* ───────────────────────────── Event wiring ───────────────────────────── */

document.addEventListener('click', (event) => {
  const target = event.target instanceof Element ? event.target : null;
  if (!target) return;

  if (target.classList.contains('overlay')) {
    closeModal();
    return;
  }
  const control = target.closest('[data-action]');
  if (!control) return;
  const action = control.dataset.action;

  switch (action) {
    case 'prev-day':
      selectDate(addDays(ui.selectedDate, -1));
      break;
    case 'next-day':
      selectDate(addDays(ui.selectedDate, 1));
      break;
    case 'pick-date':
      selectDate(control.dataset.date);
      break;
    case 'open-date':
      selectDate(control.dataset.date);
      break;
    case 'go-today':
      selectDate(todayString());
      break;
    case 'go-day':
      ui.view = 'day';
      render();
      window.scrollTo(0, 0);
      break;
    case 'go-history':
      openHistory();
      break;
    case 'prev-month':
      ui.month = shiftMonth(ui.month, -1);
      render();
      break;
    case 'next-month':
      ui.month = shiftMonth(ui.month, 1);
      render();
      break;
    case 'current-month':
      ui.month = monthOf(todayString());
      render();
      break;
    case 'add':
      openTaskModal();
      break;
    case 'edit-task':
      openTaskModal(control.dataset.id);
      break;
    case 'mark':
      toggleMark(control.dataset.id, control.dataset.status);
      break;
    case 'close-modal':
      closeModal();
      break;
    case 'delete-task': {
      const id = ui.editingId;
      const task = state.tasks.find((entry) => entry.id === id);
      if (!task) break;
      const ok = window.confirm(`确定删除「${task.title}」吗？\n\n过去已经打过的勾、叉会保留，之后不再出现。`);
      if (!ok) break;
      state = archiveTask(state, id, { today: todayString(), now: new Date().toISOString() });
      persist();
      ui.modal = null;
      ui.editingId = null;
      render();
      showToast('已删除，过去的记录仍然保留');
      break;
    }
    case 'open-data':
      openDataModal();
      break;
    case 'export-data':
      handleExport();
      break;
    case 'pick-import':
      document.getElementById('import-file')?.click();
      break;
    case 'clear-data':
      clearAllData();
      break;
    case 'install-app':
      if (deferredInstallPrompt) {
        deferredInstallPrompt.prompt();
        deferredInstallPrompt.userChoice.finally(() => {
          deferredInstallPrompt = null;
          if (ui.modal === 'data') render();
        });
      }
      break;
    default:
      break;
  }
});

document.addEventListener('change', async (event) => {
  const target = event.target;
  if (!(target instanceof HTMLInputElement)) return;
  if (target.id === 'date-picker') {
    if (parseYmd(target.value)) selectDate(target.value);
  } else if (target.name === 'repeat') {
    syncRepeatFields(target.value);
  } else if (target.id === 'import-file') {
    const file = target.files?.[0];
    target.value = '';
    await handleImport(file);
  }
});

document.addEventListener('submit', (event) => {
  if (!(event.target instanceof HTMLFormElement) || event.target.id !== 'task-form') return;
  event.preventDefault();
  submitTaskForm(event.target);
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && ui.modal) {
    event.preventDefault();
    closeModal();
    return;
  }
  if (ui.modal) return;
  const el = event.target instanceof HTMLElement ? event.target : null;
  if (el && el.closest('input, textarea, select, button, a')) return;
  if (ui.view !== 'day') return;
  if (event.key === 'ArrowLeft') selectDate(addDays(ui.selectedDate, -1));
  else if (event.key === 'ArrowRight') selectDate(addDays(ui.selectedDate, 1));
});

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  deferredInstallPrompt = event;
  if (ui.modal === 'data') render();
});

window.addEventListener('appinstalled', () => {
  deferredInstallPrompt = null;
  showToast('日迹已安装到主屏幕');
  if (ui.modal === 'data') render();
});

window.addEventListener('storage', (event) => {
  if (event.key === STORAGE_KEY && event.newValue) {
    try {
      state = parseImportedState(event.newValue);
      render();
    } catch {
      // 另一个标签页写入的内容不合法时忽略。
    }
  }
});

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((error) => console.warn('日迹：离线缓存注册失败', error));
  });
}

render();
