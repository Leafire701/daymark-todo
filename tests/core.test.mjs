import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SCHEMA_VERSION,
  createEmptyState,
  addDays,
  weekdayOf,
  startOfWeek,
  weekAround,
  monthGrid,
  shiftMonth,
  parseYmd,
  addTask,
  updateTask,
  archiveTask,
  occursOn,
  repeatLabel,
  getDayItems,
  getDaySummary,
  setStatus,
  getMonthSummary,
  getMarkedDays,
  exportState,
  parseImportedState,
  STATUS,
  SCHEMA_VERSION as VERSION,
} from '../assets/js/core.js';

const NOW = '2026-12-27T05:30:00.000Z';

function fresh() {
  return createEmptyState();
}

function add(state, overrides = {}) {
  return addTask(
    state,
    {
      title: overrides.title ?? '读二十页书',
      note: overrides.note ?? '',
      date: overrides.date ?? '2026-12-27',
      repeat: overrides.repeat ?? 'none',
      weekdays: overrides.weekdays,
      until: overrides.until ?? null,
    },
    { id: overrides.id ?? 'task-1', now: overrides.now ?? NOW },
  );
}

test('日期工具：严格校验、跨月跨年、周与月网格', () => {
  assert.deepEqual(parseYmd('2026-12-27'), { y: 2026, m: 12, d: 27 });
  assert.equal(parseYmd('2026-02-29'), null);
  assert.equal(parseYmd('2026-13-01'), null);
  assert.equal(parseYmd('2026-2-1'), null);
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2028-03-01', -1), '2028-02-29');
  assert.equal(weekdayOf('2026-12-27'), 0); // 星期日
  assert.equal(startOfWeek('2026-12-27'), '2026-12-21');
  assert.deepEqual(weekAround('2026-12-27'), [
    '2026-12-21',
    '2026-12-22',
    '2026-12-23',
    '2026-12-24',
    '2026-12-25',
    '2026-12-26',
    '2026-12-27',
  ]);
  assert.equal(shiftMonth('2026-01', -1), '2025-12');
  assert.equal(shiftMonth('2026-12', 1), '2027-01');
  const grid = monthGrid('2026-12');
  assert.equal(grid.length, 42);
  assert.equal(grid[0].date, '2026-11-30'); // 星期一
  assert.equal(grid[0].inMonth, false);
  assert.equal(grid.find((day) => day.date === '2026-12-01').inMonth, true);
  assert.equal(grid.filter((day) => day.inMonth).length, 31);
});

test('新建待办：校验输入、默认每周循环日、修剪文字', () => {
  let state = addTask(
    fresh(),
    {
      title: '  每天  喝水  ',
      note: '  八杯水\n别忘记  ',
      date: '2026-12-27',
      repeat: 'weekly',
      weekdays: [0],
      until: null,
    },
    { id: 'water', now: NOW },
  );
  const task = state.tasks[0];
  assert.equal(task.title, '每天 喝水');
  assert.equal(task.note, '八杯水\n别忘记');
  assert.deepEqual(task.weekdays, [0]);
  assert.equal(task.createdAt, NOW);
  assert.equal(task.archived, false);

  assert.throws(() => addTask(fresh(), { title: ' ', date: '2026-12-27', repeat: 'none' }), /写下一件/);
  assert.throws(() => addTask(fresh(), { title: 'x', date: '2026-02-30', repeat: 'none' }), /有效.*日期/);
  assert.throws(() => addTask(fresh(), { title: 'x', date: '2026-12-27', repeat: 'weekly', weekdays: [] }), /至少.*一天/);
  assert.throws(() => addTask(fresh(), { title: 'x', date: '2026-12-27', repeat: 'daily', until: '2026-12-01' }), /不能早于/);
  assert.throws(() => addTask(fresh(), { title: 'x'.repeat(81), date: '2026-12-27', repeat: 'none' }), /不能超过/);
});

test('循环规则：每天、每周选日、每月月末、结束日期', () => {
  let state = add(fresh(), { id: 'daily', repeat: 'daily', date: '2026-12-30', until: '2027-01-01' });
  let task = state.tasks[0];
  assert.equal(occursOn(task, '2026-12-29'), false);
  assert.equal(occursOn(task, '2026-12-30'), true);
  assert.equal(occursOn(task, '2027-01-01'), true);
  assert.equal(occursOn(task, '2027-01-02'), false);

  state = add(fresh(), { id: 'weekly', repeat: 'weekly', date: '2026-12-27', weekdays: [1, 3, 0] });
  task = state.tasks[0];
  assert.equal(occursOn(task, '2026-12-27'), true); // 星期日
  assert.equal(occursOn(task, '2026-12-28'), true); // 星期一
  assert.equal(occursOn(task, '2026-12-29'), false); // 星期二
  assert.equal(occursOn(task, '2026-12-30'), true); // 星期三
  assert.equal(repeatLabel(task), '每周一、三、日循环');

  state = add(fresh(), { id: 'monthly', repeat: 'monthly', date: '2026-01-31' });
  task = state.tasks[0];
  assert.equal(occursOn(task, '2026-02-28'), true);
  assert.equal(occursOn(task, '2026-02-27'), false);
  assert.equal(occursOn(task, '2026-03-31'), true);
  assert.equal(occursOn(task, '2026-04-30'), true);
  assert.equal(occursOn(task, '2026-04-29'), false);
  assert.equal(repeatLabel(task), '每月 31 日循环');

  state = add(fresh(), { id: 'one', repeat: 'none', date: '2026-12-27' });
  assert.equal(occursOn(state.tasks[0], '2026-12-27'), true);
  assert.equal(occursOn(state.tasks[0], '2026-12-28'), false);
  assert.equal(repeatLabel(state.tasks[0]), '');
});

test('每天循环的待办每天只记录一次；勾、叉、撤销分别保存', () => {
  let state = add(fresh(), { id: 'daily', repeat: 'daily', date: '2026-12-26' });
  assert.equal(getDaySummary(state, '2026-12-27').pending, 1);

  state = setStatus(state, 'daily', '2026-12-26', STATUS.DONE, { now: '2026-12-26T14:00:00.000Z' });
  state = setStatus(state, 'daily', '2026-12-27', STATUS.MISSED, { now: '2026-12-27T14:00:00.000Z' });
  assert.deepEqual(getDaySummary(state, '2026-12-26'), { done: 1, missed: 0, pending: 0, total: 1 });
  assert.deepEqual(getDaySummary(state, '2026-12-27'), { done: 0, missed: 1, pending: 0, total: 1 });
  assert.equal(getDaySummary(state, '2026-12-28').pending, 1);
  assert.equal(state.days['2026-12-27'].daily.status, 'missed');

  // 再点一次同一个叉：撤销为待记录，其他日期的状态不受影响。
  state = setStatus(state, 'daily', '2026-12-27', STATUS.MISSED);
  assert.equal(getDaySummary(state, '2026-12-27').pending, 1);
  assert.equal(state.days['2026-12-27'], undefined);
  assert.equal(state.days['2026-12-26'].daily.status, 'done');

  // 由叉改勾：覆盖，而非新增一条。
  state = setStatus(state, 'daily', '2026-12-27', STATUS.MISSED);
  state = setStatus(state, 'daily', '2026-12-27', STATUS.DONE);
  assert.equal(getDaySummary(state, '2026-12-27').done, 1);
  assert.equal(getDaySummary(state, '2026-12-27').missed, 0);
  assert.equal(getDayItems(state, '2026-12-27').length, 1);
});

test('每次标记都带有当时的内容快照；编辑待办不改写已经打过的日期状态', () => {
  let state = add(fresh(), { id: 'read', title: '读《边城》', note: '第一章', date: '2026-12-27' });
  state = setStatus(state, 'read', '2026-12-27', STATUS.DONE, { now: '2026-12-27T13:00:00.000Z' });
  state = updateTask(state, 'read', { title: '读《边城》第 1–3 章', note: '重读', date: '2026-12-27', repeat: 'daily' }, { now: '2026-12-27T15:00:00.000Z' });
  const task = state.tasks[0];
  assert.equal(task.createdAt, NOW);
  assert.equal(task.updatedAt, '2026-12-27T15:00:00.000Z');
  assert.equal(state.days['2026-12-27'].read.status, 'done');
  assert.equal(state.days['2026-12-27'].read.title, '读《边城》'); // 快照保留
  assert.equal(getDayItems(state, '2026-12-27')[0].title, '读《边城》第 1–3 章'); // 任务仍存在时显示最新标题
  assert.equal(getDaySummary(state, '2026-12-28').pending, 1); // 编辑为每天循环后，下一天出现
  assert.equal(state.days['2026-12-28'], undefined);
});

test('删除待办：归档前的日期仍可回看，今天未标记的消失、已标记的保留，未来不再出现', () => {
  let state = add(fresh(), { id: 'walk', date: '2026-12-25', repeat: 'daily' });
  state = setStatus(state, 'walk', '2026-12-26', STATUS.DONE);
  state = setStatus(state, 'walk', '2026-12-27', STATUS.MISSED);
  state = archiveTask(state, 'walk', { today: '2026-12-27', now: '2026-12-27T15:00:00.000Z' });
  assert.equal(state.tasks[0].archived, true);
  assert.equal(state.tasks[0].archivedOn, '2026-12-27');
  assert.equal(getDaySummary(state, '2026-12-24').total, 0);
  assert.equal(getDaySummary(state, '2026-12-25').pending, 1); // 历史仍可回看
  assert.equal(getDaySummary(state, '2026-12-26').done, 1);
  assert.equal(getDaySummary(state, '2026-12-27').missed, 1); // 已标记的记录不因删除而消失
  assert.equal(getDaySummary(state, '2026-12-28').total, 0);

  // 删除今天尚未标记的待办：今天不应再出现，但过去保留。
  let state2 = add(fresh(), { id: 'pending', date: '2026-12-26', repeat: 'daily' });
  state2 = archiveTask(state2, 'pending', { today: '2026-12-27' });
  assert.equal(getDaySummary(state2, '2026-12-26').pending, 1);
  assert.equal(getDaySummary(state2, '2026-12-27').total, 0);
  assert.throws(() => updateTask(state2, 'pending', { title: 'x', date: '2026-12-27', repeat: 'none' }), /不能编辑/);
  assert.throws(() => archiveTask(state2, 'missing', { today: '2026-12-27' }), /不存在/);
});

test('每日留存与月历汇总：跨月、完成/未完成次数、有印记的天数', () => {
  let state = add(fresh(), { id: 'a', title: '晨跑', date: '2026-12-01', repeat: 'daily', until: '2026-12-03' });
  state = setStatus(state, 'a', '2026-12-01', STATUS.DONE);
  state = setStatus(state, 'a', '2026-12-02', STATUS.MISSED);
  state = setStatus(state, 'a', '2026-12-03', STATUS.DONE);
  state = add(state, { id: 'b', title: '寄明信片', date: '2026-12-31' });
  assert.deepEqual(getMonthSummary(state, '2026-12'), { done: 2, missed: 1, total: 3, markedDays: 3 });
  assert.deepEqual(getMarkedDays(state, '2026-12').map((row) => [row.date, row.done, row.missed]), [
    ['2026-12-03', 1, 0],
    ['2026-12-02', 0, 1],
    ['2026-12-01', 1, 0],
  ]);
  assert.deepEqual(getMonthSummary(state, '2027-01'), { done: 0, missed: 0, total: 0, markedDays: 0 });

  // 循环任务在一月的出现由结束日期控制；月历跨年显示正常。
  assert.equal(getDaySummary(state, '2026-12-31').pending, 1);
  assert.equal(getDaySummary(state, '2027-01-01').pending, 0);
});

test('导出后可完整导入：任务、每周选日、归档、每日状态与中文内容', () => {
  let state = add(fresh(), { id: 'week', title: '练吉他 🎸', note: '和弦 + 扫弦', date: '2026-12-20', repeat: 'weekly', weekdays: [1, 3, 5], until: '2027-01-31' });
  state = setStatus(state, 'week', '2026-12-21', STATUS.DONE, { now: '2026-12-21T12:00:00.000Z' });
  state = setStatus(state, 'week', '2026-12-23', STATUS.MISSED);
  state = add(state, { id: 'old', title: '旧任务', date: '2026-12-01' });
  state = archiveTask(state, 'old', { today: '2026-12-27' });
  const text = exportState(state, NOW);
  const parsed = JSON.parse(text);
  assert.equal(parsed.app, 'DayMark');
  assert.equal(parsed.schemaVersion, SCHEMA_VERSION);
  const restored = parseImportedState(text);
  assert.deepEqual(restored, state);
  assert.equal(VERSION, 1);
  assert.equal(restored.tasks[0].title, '练吉他 🎸');
  assert.equal(restored.tasks[0].until, '2027-01-31');
  assert.deepEqual(restored.tasks[0].weekdays, [1, 3, 5]);
  assert.equal(restored.days['2026-12-21'].week.status, 'done');
});

test('导入容错：接受裸 state；拒绝坏 JSON、错误结构、重复 ID 和非法状态', () => {
  assert.throws(() => parseImportedState('not json'), /JSON/);
  assert.throws(() => parseImportedState('{}'), /备份/);
  assert.throws(() => parseImportedState({ tasks: [{ id: 'x', title: 'a', date: '2026-12-27', repeat: 'none' }, { id: 'x', title: 'b', date: '2026-12-27', repeat: 'none' }], days: {} }), /重复/);
  assert.throws(() => parseImportedState({ tasks: [{ id: 'x', title: 'a', date: '2026-12-27', repeat: 'none' }], days: { '2026-12-27': { x: { status: 'weird' } } } }), /状态/);
  const bare = parseImportedState({ tasks: [], days: {} });
  assert.deepEqual(bare, createEmptyState());
  // 孤儿记录仍然展示，历史不因缺少模板而消失。
  const orphan = parseImportedState({ tasks: [], days: { '2026-12-01': { gone: { status: 'done', title: '曾经的一件事' } } } });
  assert.equal(getDayItems(orphan, '2026-12-01')[0].title, '曾经的一件事');
  assert.equal(getDayItems(orphan, '2026-12-01')[0].editable, false);
  assert.equal(getDaySummary(orphan, '2026-12-01').done, 1);
});

test('删除与归档不影响后续其他日期的循环；修改循环规则会即时反映到尚未留下记录的日期', () => {
  let state = add(fresh(), { id: 't', date: '2026-12-27', repeat: 'weekly', weekdays: [0] });
  state = setStatus(state, 't', '2026-12-27', STATUS.DONE);
  state = updateTask(state, 't', { title: '周末整理', date: '2026-12-27', repeat: 'weekly', weekdays: [0, 6] });
  assert.equal(getDaySummary(state, '2027-01-02').pending, 1); // 星期六
  assert.equal(getDaySummary(state, '2027-01-03').pending, 1); // 星期日
  assert.equal(getDaySummary(state, '2026-12-27').done, 1); // 原记录保留
  assert.equal(state.days['2027-01-02'], undefined);
});
