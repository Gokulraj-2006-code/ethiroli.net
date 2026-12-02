const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * Normalizes a Date or date-string to local YYYY-MM-DD without UTC day drift.
 */
export function toDateKey(value) {
  if (!value) return null;
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;
    const y = value.getFullYear();
    const m = String(value.getMonth() + 1).padStart(2, '0');
    const d = String(value.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/);
  return match ? match[0] : null;
}

export function formatMonthLabel(monthKey) {
  const [year, month] = String(monthKey || '').split('-');
  const monthIdx = Number(month) - 1;
  if (!year || monthIdx < 0 || monthIdx > 11) return monthKey;
  return `${MONTH_NAMES[monthIdx]} ${year}`;
}

function buildRecentMonths(nowDate, count = 12) {
  const todayKey = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(nowDate);
  const currentYear = Number(todayKey.slice(0, 4));
  const currentMonth = Number(todayKey.slice(5, 7)); // 1..12
  const keys = [];
  for (let offset = count - 1; offset >= 0; offset -= 1) {
    const totalMonths = (currentYear * 12) + (currentMonth - 1) - offset;
    const y = Math.floor(totalMonths / 12);
    const m = (totalMonths % 12) + 1;
    keys.push(`${y}-${String(m).padStart(2, '0')}`);
  }
  return keys;
}

function buildRecentYears(nowDate, count = 5) {
  const todayKey = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(nowDate);
  const currentYear = Number(todayKey.slice(0, 4));
  const years = [];
  for (let offset = count - 1; offset >= 0; offset -= 1) {
    years.push(String(currentYear - offset));
  }
  return years;
}

function computeDelta(current, previous) {
  const cur = Number(current || 0);
  const prev = Number(previous || 0);
  const delta = cur - prev;
  const pct = prev > 0 ? Math.round((delta / prev) * 100) : (cur > 0 ? 100 : 0);
  return { current: cur, previous: prev, delta, growthPct: pct, hasBaseline: prev > 0 };
}

function createEmptyBucket(period, label) {
  return {
    period,
    label,
    newEmployees: 0,
    newInterns: 0,
    newHires: 0,
    cumulativeHeadcount: 0,
    tasksCreated: 0,
    tasksCompleted: 0,
    projectsStarted: 0,
    projectsCompleted: 0,
    projectValue: 0,
    ordersCount: 0,
    orderRevenue: 0,
    attendancePresent: 0,
    leavesApproved: 0,
    approvedExpenses: 0,
  };
}

/**
 * Computes monthly (last 12 months) and yearly (last 5 years) company growth
 * statistics strictly from persisted workforce, task, project, order,
 * attendance, leave, expense, and annual budget records.
 */
export function buildGrowthReport({
  now = new Date(),
  employeeEvents = [],
  internEvents = [],
  taskEvents = [],
  projectEvents = [],
  orderEvents = [],
  attendanceEvents = [],
  leaveEvents = [],
  expenseEvents = [],
  budgetRows = [],
} = {}) {
  const monthKeys = buildRecentMonths(now, 12);
  const yearKeys = buildRecentYears(now, 5);
  const monthMap = new Map(monthKeys.map((k) => [k, createEmptyBucket(k, formatMonthLabel(k))]));
  const yearMap = new Map(yearKeys.map((k) => [k, createEmptyBucket(k, k)]));

  const firstMonthKey = monthKeys[0];
  const firstYearKey = yearKeys[0];
  let headcountBeforeMonths = 0;
  let headcountBeforeYears = 0;

  const tallyPerson = (dateValue, kind) => {
    const dk = toDateKey(dateValue);
    if (!dk) return;
    const mKey = dk.slice(0, 7);
    const yKey = dk.slice(0, 4);
    if (mKey < firstMonthKey) {
      headcountBeforeMonths += 1;
    } else if (monthMap.has(mKey)) {
      const bucket = monthMap.get(mKey);
      if (kind === 'EMPLOYEE') bucket.newEmployees += 1;
      else bucket.newInterns += 1;
      bucket.newHires += 1;
    }
    if (yKey < firstYearKey) {
      headcountBeforeYears += 1;
    } else if (yearMap.has(yKey)) {
      const bucket = yearMap.get(yKey);
      if (kind === 'EMPLOYEE') bucket.newEmployees += 1;
      else bucket.newInterns += 1;
      bucket.newHires += 1;
    }
  };

  for (const row of employeeEvents) tallyPerson(row.joined_at, 'EMPLOYEE');
  for (const row of internEvents) tallyPerson(row.joined_at, 'INTERN');

  let runningMonths = headcountBeforeMonths;
  for (const key of monthKeys) {
    const bucket = monthMap.get(key);
    runningMonths += bucket.newHires;
    bucket.cumulativeHeadcount = runningMonths;
  }

  let runningYears = headcountBeforeYears;
  for (const key of yearKeys) {
    const bucket = yearMap.get(key);
    runningYears += bucket.newHires;
    bucket.cumulativeHeadcount = runningYears;
  }

  for (const t of taskEvents) {
    const createdDk = toDateKey(t.created_at);
    if (createdDk) {
      const cm = createdDk.slice(0, 7);
      const cy = createdDk.slice(0, 4);
      if (monthMap.has(cm)) monthMap.get(cm).tasksCreated += 1;
      if (yearMap.has(cy)) yearMap.get(cy).tasksCreated += 1;
    }
    if (String(t.status || '').toUpperCase() === 'COMPLETED') {
      const doneDk = toDateKey(t.completed_at || t.updated_at || t.created_at);
      if (doneDk) {
        const dm = doneDk.slice(0, 7);
        const dy = doneDk.slice(0, 4);
        if (monthMap.has(dm)) monthMap.get(dm).tasksCompleted += 1;
        if (yearMap.has(dy)) yearMap.get(dy).tasksCompleted += 1;
      }
    }
  }

  for (const p of projectEvents) {
    const startDk = toDateKey(p.started_at || p.created_at);
    const val = Number(p.project_value || 0);
    if (startDk) {
      const sm = startDk.slice(0, 7);
      const sy = startDk.slice(0, 4);
      if (monthMap.has(sm)) {
        monthMap.get(sm).projectsStarted += 1;
        if (Number.isFinite(val)) monthMap.get(sm).projectValue += val;
      }
      if (yearMap.has(sy)) {
        yearMap.get(sy).projectsStarted += 1;
        if (Number.isFinite(val)) yearMap.get(sy).projectValue += val;
      }
    }
    if (String(p.status || '').toUpperCase() === 'COMPLETED') {
      const compDk = toDateKey(p.completed_at || p.updated_at || startDk);
      if (compDk) {
        const cm = compDk.slice(0, 7);
        const cy = compDk.slice(0, 4);
        if (monthMap.has(cm)) monthMap.get(cm).projectsCompleted += 1;
        if (yearMap.has(cy)) yearMap.get(cy).projectsCompleted += 1;
      }
    }
  }

  for (const o of orderEvents) {
    const orderDk = toDateKey(o.order_date || o.created_at);
    const val = Number(o.order_value || 0);
    if (orderDk) {
      const om = orderDk.slice(0, 7);
      const oy = orderDk.slice(0, 4);
      if (monthMap.has(om)) {
        monthMap.get(om).ordersCount += 1;
        if (Number.isFinite(val)) monthMap.get(om).orderRevenue += val;
      }
      if (yearMap.has(oy)) {
        yearMap.get(oy).ordersCount += 1;
        if (Number.isFinite(val)) yearMap.get(oy).orderRevenue += val;
      }
    }
  }

  for (const a of attendanceEvents) {
    if (!['PRESENT', 'ON_TIME', 'LATE', 'HALF_DAY'].includes(String(a.status || '').toUpperCase())) continue;
    const dk = toDateKey(a.date);
    if (!dk) continue;
    const am = dk.slice(0, 7);
    const ay = dk.slice(0, 4);
    if (monthMap.has(am)) monthMap.get(am).attendancePresent += 1;
    if (yearMap.has(ay)) yearMap.get(ay).attendancePresent += 1;
  }

  for (const l of leaveEvents) {
    if (String(l.status || '').toUpperCase() !== 'APPROVED') continue;
    const dk = toDateKey(l.start_date || l.created_at);
    if (!dk) continue;
    const lm = dk.slice(0, 7);
    const ly = dk.slice(0, 4);
    if (monthMap.has(lm)) monthMap.get(lm).leavesApproved += 1;
    if (yearMap.has(ly)) yearMap.get(ly).leavesApproved += 1;
  }

  for (const ex of expenseEvents) {
    if (String(ex.status || '').toUpperCase() !== 'APPROVED') continue;
    const dk = toDateKey(ex.expense_date || ex.created_at);
    const val = Number(ex.amount || 0);
    if (!dk || !Number.isFinite(val)) continue;
    const em = dk.slice(0, 7);
    const ey = dk.slice(0, 4);
    if (monthMap.has(em)) monthMap.get(em).approvedExpenses += val;
    if (yearMap.has(ey)) yearMap.get(ey).approvedExpenses += val;
  }

  const monthly = monthKeys.map((k) => monthMap.get(k));
  const yearly = yearKeys.map((k) => yearMap.get(k));

  const curMonth = monthly[monthly.length - 1] || createEmptyBucket('', '');
  const prevMonth = monthly[monthly.length - 2] || createEmptyBucket('', '');
  const curYear = yearly[yearly.length - 1] || createEmptyBucket('', '');
  const prevYear = yearly[yearly.length - 2] || createEmptyBucket('', '');

  const currentYearBudgetTotal = budgetRows
    .filter((b) => String(b.fiscal_year) === curYear.period)
    .reduce((sum, b) => sum + Number(b.total_amount || 0), 0);

  return {
    monthly,
    yearly,
    summary: {
      currentMonthLabel: curMonth.label,
      previousMonthLabel: prevMonth.label,
      currentYearLabel: curYear.label,
      previousYearLabel: prevYear.label,
      monthlyWorkforce: computeDelta(curMonth.cumulativeHeadcount, prevMonth.cumulativeHeadcount),
      monthlyNewHires: computeDelta(curMonth.newHires, prevMonth.newHires),
      monthlyTasksCompleted: computeDelta(curMonth.tasksCompleted, prevMonth.tasksCompleted),
      monthlyRevenueAndValue: computeDelta(
        curMonth.projectValue + curMonth.orderRevenue,
        prevMonth.projectValue + prevMonth.orderRevenue
      ),
      yearlyWorkforce: computeDelta(curYear.cumulativeHeadcount, prevYear.cumulativeHeadcount),
      yearlyNewHires: computeDelta(curYear.newHires, prevYear.newHires),
      yearlyTasksCompleted: computeDelta(curYear.tasksCompleted, prevYear.tasksCompleted),
      yearlyRevenueAndValue: computeDelta(
        curYear.projectValue + curYear.orderRevenue,
        prevYear.projectValue + prevYear.orderRevenue
      ),
      monthlyAttendance: computeDelta(curMonth.attendancePresent, prevMonth.attendancePresent),
      yearlyAttendance: computeDelta(curYear.attendancePresent, prevYear.attendancePresent),
      monthlyApprovedExpenses: computeDelta(curMonth.approvedExpenses, prevMonth.approvedExpenses),
      yearlyApprovedExpenses: computeDelta(curYear.approvedExpenses, prevYear.approvedExpenses),
      currentYearBudgetTotal,
    },
  };
}
