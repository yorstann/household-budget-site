// data.js — the household's money, seeded and deterministic.
// Every figure is fixed in this file: the same load always shows the same
// numbers, and switching months always shows the same month. Nothing here
// is fetched; the site works fully offline.

export const HOUSEHOLD = 'Keluarga Raiyulistian';
export const HOUSEHOLD_PLACE = 'Banjar, Jawa Barat';

// Eight budget categories. `limit` is the monthly budget limit; `color`
// is the slice colour used by the donut chart and the legend.
export const CATEGORIES = [
  { id: 'harian',    name: 'Belanja Harian',    color: '#c96a3b', limit: 2500000 },
  { id: 'makan',     name: 'Makan di Luar',     color: '#e0a030', limit: 1200000 },
  { id: 'transport', name: 'Transportasi',      color: '#2f6f6a', limit: 900000 },
  { id: 'tagihan',   name: 'Tagihan & Utilitas', color: '#7a5ba6', limit: 1500000 },
  { id: 'hiburan',   name: 'Hiburan',           color: '#d77a9a', limit: 600000 },
  { id: 'pendidikan',name: 'Pendidikan',        color: '#4a7a4a', limit: 800000 },
  { id: 'kesehatan', name: 'Kesehatan',         color: '#5b8dbf', limit: 500000 },
  { id: 'tabungan',  name: 'Tabungan',          color: '#3f6b4f', limit: 2000000 },
];

// Six months of real, consistent figures. `spent` is per category id, in
// the same order as CATEGORIES. November is the current month.
export const MONTHS = [
  {
    key: '2026-06', label: 'Juni 2026', short: 'Jun',
    income: { gaji: 12000000, lain: 50000 },
    spent: { harian: 2220000, makan: 1310000, transport: 680000, tagihan: 1640000, hiburan: 490000, pendidikan: 665000, kesehatan: 337000, tabungan: 2070000 },
  },
  {
    key: '2026-07', label: 'Juli 2026', short: 'Jul',
    income: { gaji: 12000000, lain: 120000 },
    spent: { harian: 2180000, makan: 1290000, transport: 670000, tagihan: 1610000, hiburan: 480000, pendidikan: 660000, kesehatan: 330000, tabungan: 2060000 },
  },
  {
    key: '2026-08', label: 'Agustus 2026', short: 'Agu',
    income: { gaji: 12000000, lain: 300000 },
    spent: { harian: 2140000, makan: 1260000, transport: 665000, tagihan: 1590000, hiburan: 470000, pendidikan: 655000, kesehatan: 320000, tabungan: 2050000 },
  },
  {
    key: '2026-09', label: 'September 2026', short: 'Sep',
    income: { gaji: 12000000, lain: 450000 },
    spent: { harian: 1980000, makan: 1090000, transport: 620000, tagihan: 1520000, hiburan: 390000, pendidikan: 615000, kesehatan: 295000, tabungan: 2049500 },
  },
  {
    key: '2026-10', label: 'Oktober 2026', short: 'Okt',
    income: { gaji: 12000000, lain: 200000 },
    spent: { harian: 2010000, makan: 1175000, transport: 640000, tagihan: 1540000, hiburan: 430000, pendidikan: 640000, kesehatan: 302000, tabungan: 1942500 },
  },
  {
    key: '2026-11', label: 'November 2026', short: 'Nov',
    income: { gaji: 12000000, lain: 450000 },
    spent: { harian: 2079000, makan: 1218000, transport: 650000, tagihan: 1563500, hiburan: 453000, pendidikan: 649500, kesehatan: 313000, tabungan: 1797500 },
  },
];

// Savings goals.
export const GOALS = [
  { id: 'darurat', name: 'Dana Darurat', note: 'Target 6x pengeluaran bulanan', current: 18750000, target: 50000000 },
  { id: 'liburan', name: 'Liburan Keluarga', note: 'Pantai Pangandaran, Desember', current: 5200000, target: 8000000 },
  { id: 'motor', name: 'DP Motor Baru', note: 'Honda Beat 2027', current: 3000000, target: 15000000 },
];

// Everyday descriptions, one pool per category. The generator below picks
// from them in a seeded order, so the transaction list never changes
// between loads unless the household edits it.
const DESCRIPTIONS = {
  harian: ['Belanja pasar pagi', 'Beras 10 kg', 'Minyak & bumbu dapur', 'Sayur & buah pasar', 'Belanja mingguan supermarket', 'Daging & ayam potong', 'Sabun & kebutuhan rumah', 'Air galon & gas LPG'],
  makan: ['Ayam geprek', 'Nasi Padang Sederhana', 'Bakso & es teh', 'Makan malam keluarga', 'Soto ayam Banjar', 'Kopi & roti pagi', 'Pecel lele', 'Mie ayam bakso'],
  transport: ['Bensin motor', 'Servis motor bulanan', 'Parkir & tol', 'Ojek online', 'Bensin mobil', 'Cuci motor'],
  tagihan: ['Listrik PLN', 'Air PDAM', 'Internet & TV kabel', 'Pulsa & paket data', 'Iuran RT & kebersihan', 'BPJS Kesehatan'],
  hiburan: ['Nonton bioskop', 'Langganan streaming', 'Jalan sore ke taman', 'Buku & majalah', 'Karaoke keluarga'],
  pendidikan: ['SPP anak', 'Buku & alat tulis', 'Kursus bahasa Inggris', 'Seragam sekolah', 'Les privat matematika'],
  kesehatan: ['Pijat refleksi', 'Obat & vitamin', 'Periksa ke puskesmas', 'Masker & hand sanitizer', 'Dokter gigi'],
  tabungan: ['Setoran tabungan', 'Tabungan pendidikan anak', 'Dana darurat bulanan'],
};

// Tiny deterministic PRNG (mulberry32) so generated rows are identical on
// every load and every machine.
export function seededRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function round500(n) {
  return Math.max(500, Math.round(n / 500) * 500);
}

// Split a category's monthly total into a few realistic transactions.
// The parts always add back up to the total exactly.
function splitTransactions(monthIndex, category, total) {
  const rand = seededRandom(monthIndex * 97 + categoryIndex(category) * 13 + 7);
  const pool = [...DESCRIPTIONS[category.id]];
  // Seeded shuffle so each month shows different, non-repeating items.
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const count = 3;
  const weights = [0.42 + rand() * 0.1, 0.33 + rand() * 0.08, 0];
  weights[2] = 1 - weights[0] - weights[1];
  const days = [1 + Math.floor(rand() * 27), 1 + Math.floor(rand() * 27), 1 + Math.floor(rand() * 27)]
    .sort((a, b) => b - a);
  const rows = [];
  let assigned = 0;
  for (let i = 0; i < count; i += 1) {
    const amount = i === count - 1 ? total - assigned : round500(total * weights[i]);
    assigned += amount;
    rows.push({
      id: `${MONTHS[monthIndex].key}-${category.id}-${i}`,
      desc: pool[i % pool.length],
      category: category.id,
      amount,
      day: days[i],
      type: 'out',
    });
  }
  return rows;
}

function categoryIndex(category) {
  return CATEGORIES.findIndex((c) => c.id === category.id);
}

// Build the full transaction list for one month from its category totals.
// Income rows come first in the month: payday on the 1st, extra income
// a few days later.
export function buildMonthTransactions(monthIndex) {
  const month = MONTHS[monthIndex];
  const rows = [];
  rows.push({
    id: `${month.key}-gaji`, desc: 'Gaji bulanan', category: null,
    amount: month.income.gaji, day: 1, type: 'in',
  });
  if (month.income.lain > 0) {
    rows.push({
      id: `${month.key}-lain`, desc: 'Jualan online', category: null,
      amount: month.income.lain, day: 8 + (monthIndex % 5), type: 'in',
    });
  }
  for (const category of CATEGORIES) {
    rows.push(...splitTransactions(monthIndex, category, month.spent[category.id]));
  }
  // Newest first, so the summary always shows the latest spending.
  rows.sort((a, b) => (b.day - a.day) || (b.amount - a.amount));
  return rows;
}

// The whole seeded dataset, built once: one transaction list per month.
export function buildSeedState() {
  const transactions = {};
  MONTHS.forEach((month, i) => { transactions[month.key] = buildMonthTransactions(i); });
  return {
    limits: Object.fromEntries(CATEGORIES.map((c) => [c.id, c.limit])),
    goals: GOALS.map((g) => ({ ...g })),
    transactions,
  };
}

// --- Formatting helpers (Indonesian Rupiah) -------------------------------
export function fmtRp(n) {
  return 'Rp' + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function fmtJt(n) {
  const jt = n / 1000000;
  return (Math.round(jt * 10) / 10).toString().replace('.', ',') + ' jt';
}

export function fmtPct(n) {
  return Math.round(n) + '%';
}
