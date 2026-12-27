/**
 * 日迹 DayMark · 核心领域逻辑
 *
 * 纯函数、零依赖，可在浏览器与 Node.js 中运行。
 * 设计原则：日期是本地日历日（YYYY-MM-DD），状态按「日期 × 待办」分别保存，
 * 所以今天打勾不会影响同一个循环待办明天的待办，也不会影响昨天留下的记录。
 */

export const SCHEMA_VERSION = 1;
export const STORAGE_KEY = 'daymark.v1';

export const REPEAT_OPTIONS = ['none', 'daily', 'weekly', 'monthly'];
export const STATUS = Object.freeze({ PENDING: 'pending', DONE: 'done', MISSED: 'missed' });

/** 星期一为一周的开始；0 表示星期日（与 Date#getDay 一致）。 */
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];
export const WEEKDAY_NAMES = { 0: '日', 1: '一', 2: '二', 3: '三', 4: '四', 5: '五', 6: '六' };
export const WEEKDAY_LONG = { 0: '星期日', 1: '星期一', 2: '星期二', 3: '星期三', 4: '星期四', 5: '星期五', 6: '星期六' };

export const LIMITS = Object.freeze({ title: 80, note: 240 });

const YMD_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MONTH_RE = /^(\d{4})-(\d{2})$/;
const ID_RE = /^[A-Za-z0-9_-]{1,80}$/;
const DAY_MS = 86_400_000;

function pad(value, length = 2) {
  return String(value).padStart(length, '0');
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function formatYmd(year, month, day) {
  return `${pad(year, 4)}-${pad(month)}-${pad(day)}`;
}

/** 严格解析 YYYY-MM-DD；不存在的日期（如 2026-02-30）返回 null。 */
export function parseYmd(value) {
  if (typeof value !== 'string') return null;
  const match = YMD_RE.exec(value);
  if (!match) return null;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  if (y < 1900 || y > 2200 || m < 1 || m > 12 || d < 1 || d > 31) return null;
  const probe = new Date(Date.UTC(y, m - 1, d));
  if (probe.getUTCFullYear() !== y || probe.getUTCMonth() !== m - 1 || probe.getUTCDate() !== d) return null;
  return { y, m, d };
}

export function isDateString(value) {
  return parseYmd(value) !== null;
}

/** 由 Date 对象取得「用户所在时区」的日历日。 */
export function todayString(now = new Date()) {
  return formatYmd(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

export function addDays(dateString, delta) {
  const p = parseYmd(dateString);
  if (!p) throw new Error('无效日期');
  const stamp = Date.UTC(p.y, p.m - 1, p.d) + delta * DAY_MS;
  const date = new Date(stamp);
  return formatYmd(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
}

export function weekdayOf(dateString) {
  const p = parseYmd(dateString);
  if (!p) throw new Error('无效日期');
  return new Date(Date.UTC(p.y, p.m - 1, p.d)).getUTCDay();
}

export function daysInMonth(year, month) {
  // month 为 1–12；Date.UTC 的第 0 天即上个月的最后一天。
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function monthOf(dateString) {
  return dateString.slice(0, 7);
}

export function parseMonth(monthString) {
  if (typeof monthString !== 'string') return null;
  const match = MONTH_RE.exec(monthString);
  if (!match) return null;
  const y = Number(match[1]);
  const m = Number(match[2]);
  if (y < 1900 || y > 2200 || m < 1 || m > 12) return null;
  return { y, m };
}

export function formatMonth(year, month) {
  return `${pad(year, 4)}-${pad(month)}`;
}

export function shiftMonth(monthString, delta) {
  const p = parseMonth(monthString);
  if (!p) throw new Error('无效月份');
  const index = p.y * 12 + (p.m - 1) + delta;
  return formatMonth(Math.floor(index / 12), (index % 12) + 1);
}

/** 返回该日期所在周的星期一。 */
export function startOfWeek(dateString) {
  const weekday = weekdayOf(dateString); // 星期一 = 1 ... 星期日 = 0
  return addDays(dateString, -((weekday + 6) % 7));
}

export function weekAround(dateString) {
  const monday = startOfWeek(dateString);
  return Array.from({ length: 7 }, (_, index) => addDays(monday, index));
}

/**
 * 返回某月的 42 个日历格（从周一开始，可能包含前后月份的补位日期）。
 * 每个格子：{ date, day, inMonth, isToday? 由 UI 计算 }
 */
export function monthGrid(monthString) {
  const p = parseMonth(monthString);
  if (!p) throw new Error('无效月份');
  const first = formatYmd(p.y, p.m, 1);
  const gridStart = startOfWeek(first);
  const total = daysInMonth(p.y, p.m);
  return Array.from({ length: 42 }, (_, index) => {
    const date = addDays(gridStart, index);
    return {
      date,
      day: Number(date.slice(8, 10)),
      inMonth: date.startsWith(monthString),
      weekday: index % 7,
      isMonthEdge: index === 0 || index === 41 || Number(date.slice(8, 10)) === total || Number(date.slice(8, 10)) === 1,
    };
  });
}

/** 按周一→周日排序、去重并过滤非法值。 */
export function normalizeWeekdays(input) {
  if (!Array.isArray(input)) return [];
  const set = new Set(input.map(Number).filter((n) => Number.isInteger(n) && n >= 0 && n <= 6));
  return WEEK_ORDER.filter((day) => set.has(day));
}

export function createEmptyState() {
  return { version: SCHEMA_VERSION, tasks: [], days: {} };
}

export function createId() {
  try {
    if (globalThis.crypto && typeof globalThis.crypto.randomUUID === 'function') {
      return globalThis.crypto.randomUUID();
    }
  } catch {
    // 忽略：某些非安全上下文会禁用 randomUUID。
  }
  return `t-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

function characterCount(text) {
  return Array.from(text).length;
}

function normalizeText(value, max, label) {
  const text = String(value ?? '').replace(/\r\n?/g, '\n').trim();
  if (characterCount(text) > max) throw new Error(`${label}不能超过 ${max} 个字符`);
  return text;
}

/** 将表单/外部输入整理为可存储的字段；遇到错误抛出带中文提示的 Error。 */
export function prepareTaskInput(input) {
  if (!isPlainObject(input)) throw new Error('待办内容无效');
  const title = normalizeText(input.title, LIMITS.title, '待办内容').replace(/\s+/g, ' ');
  if (!title) throw new Error('请写下一件想记录的事');
  const note = normalizeText(input.note, LIMITS.note, '备注');
  const date = String(input.date ?? '');
  if (!isDateString(date)) throw new Error('请选择一个有效的日期');
  const repeat = String(input.repeat ?? 'none');
  if (!REPEAT_OPTIONS.includes(repeat)) throw new Error('请选择有效的循环方式');

  let weekdays = [];
  if (repeat === 'weekly') {
    weekdays = normalizeWeekdays(input.weekdays);
    if (weekdays.length === 0) throw new Error('每周循环至少要选择一天');
  }

  let until = input.until ? String(input.until) : null;
  if (repeat === 'none') {
    until = null;
  } else if (until) {
    if (!isDateString(until)) throw new Error('结束日期无效');
    if (until < date) throw new Error('结束日期不能早于开始日期');
  }

  return { title, note, date, repeat, weekdays, until };
}

function normalizeStoredTask(raw) {
  if (!isPlainObject(raw)) throw new Error('待办条目格式错误');
  const id = String(raw.id ?? '');
  if (!ID_RE.test(id)) throw new Error('待办条目的标识无效');
  const fields = prepareTaskInput(raw);
  const createdAt = typeof raw.createdAt === 'string' && raw.createdAt ? raw.createdAt : new Date(0).toISOString();
  const updatedAt = typeof raw.updatedAt === 'string' && raw.updatedAt ? raw.updatedAt : createdAt;
  const archived = raw.archived === true;
  let archivedOn = null;
  if (archived) {
    if (!isDateString(raw.archivedOn)) throw new Error('归档日期无效');
    archivedOn = raw.archivedOn;
  }
  return { id, ...fields, createdAt, updatedAt, archived, archivedOn };
}

export function addTask(state, input, options = {}) {
  const fields = prepareTaskInput(input);
  const id = options.id ?? createId();
  if (!ID_RE.test(id)) throw new Error('无法生成待办标识');
  if (state.tasks.some((task) => task.id === id)) throw new Error('待办标识已存在');
  const now = options.now ?? new Date().toISOString();
  const task = { id, ...fields, createdAt: now, updatedAt: now, archived: false, archivedOn: null };
  return { ...state, tasks: [...state.tasks, task] };
}

export function updateTask(state, id, input, options = {}) {
  const fields = prepareTaskInput(input);
  const now = options.now ?? new Date().toISOString();
  let found = false;
  const tasks = state.tasks.map((task) => {
    if (task.id !== id) return task;
    found = true;
    if (task.archived) throw new Error('已删除的待办不能编辑');
    return { ...task, ...fields, updatedAt: now };
  });
  if (!found) throw new Error('这条待办已经不存在了');
  return { ...state, tasks };
}

/**
 * 软删除：待办从今天起不再出现，但归档前的日期与已经留下的勾/叉记录仍可回看。
 * archivedOn 当天默认不再显示尚未标记的条目；若当天已经打过勾或叉，记录本身仍保留可见。
 */
export function archiveTask(state, id, options = {}) {
  const archivedOn = options.today ?? todayString(options.now ?? new Date());
  if (!isDateString(archivedOn)) throw new Error('无效日期');
  const now = options.now ?? new Date().toISOString();
  let found = false;
  const tasks = state.tasks.map((task) => {
    if (task.id !== id) return task;
    found = true;
    return { ...task, archived: true, archivedOn, updatedAt: now };
  });
  if (!found) throw new Error('这条待办已经不存在了');
  return { ...state, tasks };
}

/**
 * 某条待办在指定日期是否出现。
 * - none：只在开始日期出现一次
 * - daily：从开始日期起每天（直到可选的结束日期）
 * - weekly：每周指定的星期几（从开始日期起）
 * - monthly：每月同一天；当月没有这一天时落在月末（如 1 月 31 日 → 2 月最后一天）
 */
export function occursOn(task, dateString) {
  if (!task || !isDateString(dateString) || !isDateString(task.date)) return false;
  if (dateString < task.date) return false;
  // 归档只是不再安排未来日期；历史可见性由 getDayItems 根据 archivedOn 判断。
  if (task.repeat === 'none') return dateString === task.date;
  if (task.until && dateString > task.until) return false;
  if (task.repeat === 'daily') return true;
  if (task.repeat === 'weekly') {
    return normalizeWeekdays(task.weekdays).includes(weekdayOf(dateString));
  }
  if (task.repeat === 'monthly') {
    const start = parseYmd(task.date);
    const target = parseYmd(dateString);
    if (!start || !target) return false;
    const last = daysInMonth(target.y, target.m);
    return target.d === Math.min(start.d, last);
  }
  return false;
}

export function repeatLabel(task) {
  if (!task || task.repeat === 'none') return '';
  if (task.repeat === 'daily') return '每天循环';
  if (task.repeat === 'monthly') return `每月 ${Number(task.date.slice(8, 10))} 日循环`;
  if (task.repeat === 'weekly') {
    const days = normalizeWeekdays(task.weekdays);
    if (days.length === 7) return '每天循环';
    if (days.length === 5 && [1, 2, 3, 4, 5].every((d) => days.includes(d))) return '工作日循环';
    if (days.length === 2 && days.includes(6) && days.includes(0)) return '周末循环';
    return `每周${days.map((d) => WEEKDAY_NAMES[d]).join('、')}循环`;
  }
  return '';
}

/**
 * 某一天展示的待办（含状态快照）。
 * 包含：
 *  1. 当前应出现的待办（包括已归档但归档日之前的日期）；
 *  2. 当天已经留下状态、即使之后被编辑/删除仍保留的历史记录。
 */
export function getDayItems(state, dateString) {
  if (!isDateString(dateString)) return [];
  const records = (state.days && state.days[dateString]) || {};
  const items = [];
  const seen = new Set();

  for (const task of state.tasks) {
    const record = records[task.id];
    const beforeArchive = !task.archived || (task.archivedOn && dateString < task.archivedOn);
    const scheduled = occursOn(task, dateString) && beforeArchive;
    if (!scheduled && !record) continue;
    seen.add(task.id);
    items.push({
      taskId: task.id,
      title: task.title,
      note: task.note ?? '',
      repeatText: repeatLabel(task),
      repeat: task.repeat,
      status: record ? record.status : STATUS.PENDING,
      markedAt: record ? record.at : null,
      createdAt: task.createdAt ?? '',
      editable: !task.archived,
      archived: !!task.archived,
    });
  }

  // 理论上任务不会被硬删除；若导入了只有记录没有任务的数据，也仍把历史显示出来。
  for (const [taskId, record] of Object.entries(records)) {
    if (seen.has(taskId)) continue;
    items.push({
      taskId,
      title: record.title || '已删除的待办',
      note: record.note ?? '',
      repeatText: record.repeatText ?? '',
      repeat: record.repeat ?? 'none',
      status: record.status,
      markedAt: record.at ?? null,
      createdAt: record.createdAt ?? '',
      editable: false,
      archived: true,
    });
  }

  return items.sort((a, b) => (a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : a.taskId.localeCompare(b.taskId)));
}

export function summarizeItems(items) {
  const summary = { done: 0, missed: 0, pending: 0, total: items.length };
  for (const item of items) {
    if (item.status === STATUS.DONE) summary.done += 1;
    else if (item.status === STATUS.MISSED) summary.missed += 1;
    else summary.pending += 1;
  }
  return summary;
}

export function getDaySummary(state, dateString) {
  return summarizeItems(getDayItems(state, dateString));
}

/**
 * 保存/切换一个「日期 × 待办」的状态。
 * status 为 done / missed。对同一个状态再点一次即撤销，恢复为待记录。
 */
export function setStatus(state, taskId, dateString, status, options = {}) {
  if (!isDateString(dateString)) throw new Error('无效日期');
  if (status !== STATUS.DONE && status !== STATUS.MISSED) throw new Error('无效状态');
  const task = state.tasks.find((entry) => entry.id === taskId);
  if (!task) throw new Error('这条待办已经不存在了');
  const currentDay = (state.days && state.days[dateString]) || {};
  const current = currentDay[taskId];
  const nextDay = { ...currentDay };
  if (current && current.status === status) {
    delete nextDay[taskId];
  } else {
    nextDay[taskId] = {
      status,
      at: options.now ?? new Date().toISOString(),
      // 保存快照：日后编辑或删除待办，仍能知道这一天记录过什么。
      title: task.title,
      note: task.note ?? '',
      repeat: task.repeat,
      repeatText: repeatLabel(task),
      createdAt: task.createdAt ?? '',
    };
  }
  const days = { ...(state.days || {}) };
  if (Object.keys(nextDay).length === 0) delete days[dateString];
  else days[dateString] = nextDay;
  return { ...state, days };
}

/** 按月汇总已完成/未完成/有印记的天数。 */
export function getMonthSummary(state, monthString) {
  const p = parseMonth(monthString);
  if (!p) return { done: 0, missed: 0, total: 0, markedDays: 0 };
  const total = daysInMonth(p.y, p.m);
  let done = 0;
  let missed = 0;
  let markedDays = 0;
  for (let d = 1; d <= total; d += 1) {
    const stats = getDaySummary(state, formatYmd(p.y, p.m, d));
    done += stats.done;
    missed += stats.missed;
    if (stats.done + stats.missed > 0) markedDays += 1;
  }
  return { done, missed, total: done + missed, markedDays };
}

/** 有印记的日期列表（倒序），用于「本月印记」时间轴。 */
export function getMarkedDays(state, monthString) {
  const p = parseMonth(monthString);
  if (!p) return [];
  const rows = [];
  const total = daysInMonth(p.y, p.m);
  for (let d = 1; d <= total; d += 1) {
    const date = formatYmd(p.y, p.m, d);
    const stats = getDaySummary(state, date);
    if (stats.done + stats.missed > 0) rows.push({ date, ...stats });
  }
  return rows.sort((a, b) => (a.date < b.date ? 1 : -1));
}

/**
 * 把可导入的 JSON 文字或对象还原为干净状态。
 * 接受 exportState 生成的带包装备份，也接受裸 state；遇到无效内容会抛出中文错误。
 */
export function parseImportedState(input) {
  let raw = input;
  if (typeof input === 'string') {
    try {
      raw = JSON.parse(input);
    } catch {
      throw new Error('这不是有效的 JSON 备份文件');
    }
  }
  if (isPlainObject(raw) && raw.app === 'DayMark' && raw.data) raw = raw.data;
  if (!isPlainObject(raw) || !Array.isArray(raw.tasks) || !isPlainObject(raw.days)) {
    throw new Error('这不是日迹的备份文件');
  }
  const tasks = [];
  const ids = new Set();
  for (const entry of raw.tasks) {
    const task = normalizeStoredTask(entry);
    if (ids.has(task.id)) throw new Error('备份中存在重复的待办标识');
    ids.add(task.id);
    tasks.push(task);
  }
  const days = {};
  for (const [date, records] of Object.entries(raw.days)) {
    if (!isDateString(date) || !isPlainObject(records)) throw new Error('备份中的每日记录无效');
    const cleanDay = {};
    for (const [taskId, record] of Object.entries(records)) {
      if (!ID_RE.test(taskId) || !isPlainObject(record)) throw new Error('备份中的每日记录无效');
      if (record.status !== STATUS.DONE && record.status !== STATUS.MISSED) throw new Error('备份中的记录状态无效');
      const known = tasks.find((task) => task.id === taskId);
      cleanDay[taskId] = {
        status: record.status,
        at: typeof record.at === 'string' && record.at ? record.at : new Date(0).toISOString(),
        title: typeof record.title === 'string' && record.title ? record.title : known?.title || '已删除的待办',
        note: typeof record.note === 'string' ? record.note : '',
        repeat: REPEAT_OPTIONS.includes(record.repeat) ? record.repeat : 'none',
        repeatText: typeof record.repeatText === 'string' ? record.repeatText : '',
        createdAt: typeof record.createdAt === 'string' ? record.createdAt : '',
      };
    }
    if (Object.keys(cleanDay).length) days[date] = cleanDay;
  }
  return { version: SCHEMA_VERSION, tasks, days };
}

export function exportState(state, now = new Date().toISOString()) {
  return JSON.stringify(
    {
      app: 'DayMark',
      schemaVersion: SCHEMA_VERSION,
      exportedAt: now,
      data: state,
    },
    null,
    2,
  );
}

/** 本地日期显示工具：12月27日 / 星期日 / 2026年12月。 */
export function dateLabel(dateString) {
  const p = parseYmd(dateString);
  if (!p) return '';
  return `${p.m}月${p.d}日`;
}

export function fullDateLabel(dateString) {
  const p = parseYmd(dateString);
  if (!p) return '';
  return `${p.y}年${p.m}月${p.d}日`;
}

export function monthLabel(monthString) {
  const p = parseMonth(monthString);
  return p ? `${p.y}年${p.m}月` : '';
}
