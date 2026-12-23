/* Financial Planning Pribadi — Constants & Dynamic Demo Data */
(function () {
  window.FP = window.FP || {};

  const STORAGE_KEY = 'ruang_finansial_state_v1';

  const MONTHS_ID = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];

  const MONTHS_SHORT_ID = [
    'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
    'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'
  ];

  const INCOME_SOURCES = [
    'Gaji Bulanan',
    'Fee Project/Fasilitasi',
    'Bonus',
    'Penjualan',
    'Dividen',
    'Lainnya'
  ];

  const EXPENSE_CATEGORIES = [
    'Belanja Barang',
    'Makanan & Minuman',
    'Travelling',
    'Transportasi',
    'Tagihan',
    'Hiburan',
    'Lainnya'
  ];

  const PLAN_CATEGORIES = [
    'Travelling',
    'Belanja Barang',
    'Gadget & Elektronik',
    'Acara & Nikah',
    'Pendidikan',
    'Kesehatan',
    'Investasi',
    'Lainnya'
  ];

  const PAYMENT_METHODS = ['QRIS', 'Transfer', 'E-Wallet', 'Tunai'];

  const JOB_OPTIONS = [
    'Karyawan Swasta',
    'ASN/BUMN',
    'Freelancer',
    'Wirausaha',
    'Mahasiswa',
    'Lainnya'
  ];

  const CATEGORY_COLORS = {
    'Belanja Barang': '#0F766E',
    'Makanan & Minuman': '#D97706',
    'Travelling': '#2563EB',
    'Transportasi': '#0284C7',
    'Tagihan': '#C2410C',
    'Hiburan': '#7C3AED',
    'Gadget & Elektronik': '#4F46E5',
    'Acara & Nikah': '#BE185D',
    'Pendidikan': '#0D9488',
    'Kesehatan': '#15803D',
    'Investasi': '#0F766E',
    'Lainnya': '#64748B'
  };

  const CATEGORY_BG = {
    'Belanja Barang': '#CCFBF1',
    'Makanan & Minuman': '#FEF3C7',
    'Travelling': '#DBEAFE',
    'Transportasi': '#E0F2FE',
    'Tagihan': '#FFEDD5',
    'Hiburan': '#F3E8FF',
    'Gadget & Elektronik': '#E0E7FF',
    'Acara & Nikah': '#FCE7F3',
    'Pendidikan': '#CCFBF1',
    'Kesehatan': '#DCFCE7',
    'Investasi': '#ECFDF5',
    'Lainnya': '#F1F5F9'
  };

  const PRIORITIES = {
    Tinggi: { label: 'Tinggi', bg: '#FFEDD5', color: '#C2410C', border: '#FED7AA', rank: 3 },
    Sedang: { label: 'Sedang', bg: '#FEF3C7', color: '#B45309', border: '#FDE68A', rank: 2 },
    Rendah: { label: 'Rendah', bg: '#EFF6FF', color: '#2563EB', border: '#BFDBFE', rank: 1 }
  };

  // Currency display configuration (ledger stored in IDR for precision)
  const CURRENCIES = {
    IDR: { code: 'IDR', label: 'Rupiah (IDR)', locale: 'id-ID', symbol: 'Rp', rate: 1, decimals: 0 },
    USD: { code: 'USD', label: 'US Dollar (USD)', locale: 'en-US', symbol: '$', rate: 1 / 16000, decimals: 2 },
    SGD: { code: 'SGD', label: 'Singapore Dollar (SGD)', locale: 'en-SG', symbol: 'S$', rate: 1 / 12000, decimals: 2 },
    MYR: { code: 'MYR', label: 'Ringgit (MYR)', locale: 'ms-MY', symbol: 'RM', rate: 1 / 3600, decimals: 2 }
  };

  function pad(n) {
    return String(n).padStart(2, '0');
  }

  function makeDateStr(year, monthIndex, day) {
    const maxDay = new Date(year, monthIndex + 1, 0).getDate();
    const safeDay = Math.min(Math.max(1, day), maxDay);
    return `${year}-${pad(monthIndex + 1)}-${pad(safeDay)}`;
  }

  function shiftMonth(baseDate, deltaMonths) {
    return new Date(baseDate.getFullYear(), baseDate.getMonth() + deltaMonths, 1);
  }

  function uid(prefix) {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function buildDemoState() {
    const now = new Date();
    const curDay = now.getDate();

    const m = (delta, day) => {
      const d = shiftMonth(now, delta);
      const clampedDay = delta === 0 ? Math.min(day, Math.max(1, curDay)) : day;
      return makeDateStr(d.getFullYear(), d.getMonth(), clampedDay);
    };

    const futureDate = (deltaMonths, day) => {
      const d = shiftMonth(now, deltaMonths);
      return makeDateStr(d.getFullYear(), d.getMonth(), day);
    };

    const plans = [
      {
        id: 'plan_shopping',
        name: 'Shopping Akhir Tahun',
        category: 'Belanja Barang',
        targetAmount: 8000000,
        targetDate: futureDate(1, 25),
        priority: 'Sedang',
        status: 'active',
        notes: 'Outfit kerja, sepatu lari, dan kado untuk keluarga.',
        createdAt: m(-3, 2)
      },
      {
        id: 'plan_travel',
        name: 'Travelling ke Luar Negeri',
        category: 'Travelling',
        targetAmount: 22000000,
        targetDate: futureDate(8, 15),
        priority: 'Tinggi',
        status: 'active',
        notes: 'Rencana liburan 6 hari ke Jepang/Korea (tiket, hotel, JR Pass).',
        createdAt: m(-5, 10)
      },
      {
        id: 'plan_gadget',
        name: 'Upgrade Gadget',
        category: 'Gadget & Elektronik',
        targetAmount: 15000000,
        targetDate: futureDate(4, 10),
        priority: 'Sedang',
        status: 'active',
        notes: 'Laptop kerja baru / tablet pendukung produktivitas & desain.',
        createdAt: m(-4, 6)
      },
      {
        id: 'plan_event',
        name: 'Dana Nikah/Event',
        category: 'Acara & Nikah',
        targetAmount: 45000000,
        targetDate: futureDate(14, 20),
        priority: 'Tinggi',
        status: 'active',
        notes: 'Tabungan jangka menengah untuk acara keluarga / pernikahan.',
        createdAt: m(-5, 1)
      }
    ];

    // All balances are derived strictly from transactions so edits/deletes are 100% consistent.
    const transactions = [
      // Month -5 (opening & history)
      {
        id: 'tx_m5_inc1',
        type: 'income',
        amount: 14500000,
        date: m(-5, 2),
        source: 'Gaji Bulanan',
        destination: 'split',
        savingsAmount: 3000000,
        notes: 'Gaji bulanan kantor (auto-sisih ke TabunganKu)',
        createdAt: m(-5, 2) + 'T09:00:00'
      },
      {
        id: 'tx_m5_exp1',
        type: 'expense',
        amount: 2150000,
        date: m(-5, 6),
        category: 'Tagihan',
        paymentMethod: 'Transfer',
        fundingSource: 'main',
        notes: 'Sewa tempat tinggal, listrik, dan internet',
        createdAt: m(-5, 6) + 'T11:20:00'
      },
      {
        id: 'tx_m5_exp2',
        type: 'expense',
        amount: 1850000,
        date: m(-5, 14),
        category: 'Makanan & Minuman',
        paymentMethod: 'QRIS',
        fundingSource: 'main',
        notes: 'Belanja dapur & makan harian',
        createdAt: m(-5, 14) + 'T18:10:00'
      },
      {
        id: 'tx_m5_exp3',
        type: 'expense',
        amount: 950000,
        date: m(-5, 22),
        category: 'Transportasi',
        paymentMethod: 'E-Wallet',
        fundingSource: 'main',
        notes: 'BBM, tol, dan ojek online',
        createdAt: m(-5, 22) + 'T16:40:00'
      },
      {
        id: 'tx_m5_pf1',
        type: 'plan_fund',
        amount: 2500000,
        date: m(-5, 25),
        planId: 'plan_event',
        planNameSnapshot: 'Dana Nikah/Event',
        fundingSource: 'main',
        notes: 'Setoran awal dana event keluarga',
        createdAt: m(-5, 25) + 'T10:00:00'
      },

      // Month -4
      {
        id: 'tx_m4_inc1',
        type: 'income',
        amount: 14500000,
        date: m(-4, 2),
        source: 'Gaji Bulanan',
        destination: 'split',
        savingsAmount: 2500000,
        notes: 'Gaji bulanan reguler',
        createdAt: m(-4, 2) + 'T09:05:00'
      },
      {
        id: 'tx_m4_inc2',
        type: 'income',
        amount: 4200000,
        date: m(-4, 18),
        source: 'Fee Project/Fasilitasi',
        destination: 'main',
        savingsAmount: 0,
        notes: 'Workshop & fasilitasi desain sistem',
        createdAt: m(-4, 18) + 'T14:30:00'
      },
      {
        id: 'tx_m4_exp1',
        type: 'expense',
        amount: 2200000,
        date: m(-4, 5),
        category: 'Tagihan',
        paymentMethod: 'Transfer',
        fundingSource: 'main',
        notes: 'Listrik, air, internet, dan langganan cloud',
        createdAt: m(-4, 5) + 'T10:12:00'
      },
      {
        id: 'tx_m4_exp2',
        type: 'expense',
        amount: 2300000,
        date: m(-4, 13),
        category: 'Makanan & Minuman',
        paymentMethod: 'QRIS',
        fundingSource: 'main',
        notes: 'Groceries bulanan dan kopi kerja',
        createdAt: m(-4, 13) + 'T19:00:00'
      },
      {
        id: 'tx_m4_exp3',
        type: 'expense',
        amount: 1400000,
        date: m(-4, 21),
        category: 'Belanja Barang',
        paymentMethod: 'E-Wallet',
        fundingSource: 'main',
        notes: 'Perlengkapan meja kerja & buku',
        createdAt: m(-4, 21) + 'T15:15:00'
      },
      {
        id: 'tx_m4_pf1',
        type: 'plan_fund',
        amount: 2000000,
        date: m(-4, 24),
        planId: 'plan_travel',
        planNameSnapshot: 'Travelling ke Luar Negeri',
        fundingSource: 'main',
        notes: 'Alokasi bulanan tiket liburan',
        createdAt: m(-4, 24) + 'T12:00:00'
      },
      {
        id: 'tx_m4_pf2',
        type: 'plan_fund',
        amount: 2000000,
        date: m(-4, 26),
        planId: 'plan_gadget',
        planNameSnapshot: 'Upgrade Gadget',
        fundingSource: 'main',
        notes: 'Sisihan dari fee project',
        createdAt: m(-4, 26) + 'T13:00:00'
      },

      // Month -3
      {
        id: 'tx_m3_inc1',
        type: 'income',
        amount: 14500000,
        date: m(-3, 2),
        source: 'Gaji Bulanan',
        destination: 'split',
        savingsAmount: 2500000,
        notes: 'Gaji bulanan kantor',
        createdAt: m(-3, 2) + 'T09:10:00'
      },
      {
        id: 'tx_m3_inc2',
        type: 'income',
        amount: 1850000,
        date: m(-3, 19),
        source: 'Dividen',
        destination: 'savings',
        savingsAmount: 1850000,
        notes: 'Dividen kuartalan langsung ke TabunganKu',
        createdAt: m(-3, 19) + 'T10:45:00'
      },
      {
        id: 'tx_m3_exp1',
        type: 'expense',
        amount: 2180000,
        date: m(-3, 6),
        category: 'Tagihan',
        paymentMethod: 'Transfer',
        fundingSource: 'main',
        notes: 'Sewa, utilitas, dan paket data',
        createdAt: m(-3, 6) + 'T09:30:00'
      },
      {
        id: 'tx_m3_exp2',
        type: 'expense',
        amount: 2100000,
        date: m(-3, 15),
        category: 'Makanan & Minuman',
        paymentMethod: 'QRIS',
        fundingSource: 'main',
        notes: 'Makan siang kantor & makan malam keluarga',
        createdAt: m(-3, 15) + 'T18:30:00'
      },
      {
        id: 'tx_m3_exp3',
        type: 'expense',
        amount: 1650000,
        date: m(-3, 23),
        category: 'Travelling',
        paymentMethod: 'Transfer',
        fundingSource: 'main',
        notes: 'Short getaway akhir pekan ke Bandung',
        createdAt: m(-3, 23) + 'T20:15:00'
      },
      {
        id: 'tx_m3_exp4',
        type: 'expense',
        amount: 540000,
        date: m(-3, 27),
        category: 'Hiburan',
        paymentMethod: 'E-Wallet',
        fundingSource: 'main',
        notes: 'Bioskop, musik streaming, dan gym',
        createdAt: m(-3, 27) + 'T17:10:00'
      },
      {
        id: 'tx_m3_pf1',
        type: 'plan_fund',
        amount: 1500000,
        date: m(-3, 28),
        planId: 'plan_shopping',
        planNameSnapshot: 'Shopping Akhir Tahun',
        fundingSource: 'main',
        notes: 'Mulai cicil dana belanja akhir tahun',
        createdAt: m(-3, 28) + 'T11:00:00'
      },
      {
        id: 'tx_m3_pf2',
        type: 'plan_fund',
        amount: 3000000,
        date: m(-3, 28),
        planId: 'plan_event',
        planNameSnapshot: 'Dana Nikah/Event',
        fundingSource: 'main',
        notes: 'Alokasi bulanan dana nikah',
        createdAt: m(-3, 28) + 'T11:05:00'
      },

      // Month -2
      {
        id: 'tx_m2_inc1',
        type: 'income',
        amount: 15000000,
        date: m(-2, 2),
        source: 'Gaji Bulanan',
        destination: 'split',
        savingsAmount: 3000000,
        notes: 'Gaji bulanan (penyesuaian kinerja)',
        createdAt: m(-2, 2) + 'T09:00:00'
      },
      {
        id: 'tx_m2_inc2',
        type: 'income',
        amount: 3100000,
        date: m(-2, 16),
        source: 'Penjualan',
        destination: 'main',
        savingsAmount: 0,
        notes: 'Penjualan kamera bekas & aksesori',
        createdAt: m(-2, 16) + 'T15:40:00'
      },
      {
        id: 'tx_m2_exp1',
        type: 'expense',
        amount: 2250000,
        date: m(-2, 5),
        category: 'Tagihan',
        paymentMethod: 'Transfer',
        fundingSource: 'main',
        notes: 'Tagihan bulanan rutin & asuransi kesehatan',
        createdAt: m(-2, 5) + 'T09:50:00'
      },
      {
        id: 'tx_m2_exp2',
        type: 'expense',
        amount: 1980000,
        date: m(-2, 12),
        category: 'Makanan & Minuman',
        paymentMethod: 'QRIS',
        fundingSource: 'main',
        notes: 'Belanja mingguan & kebutuhan dapur',
        createdAt: m(-2, 12) + 'T18:05:00'
      },
      {
        id: 'tx_m2_exp3',
        type: 'expense',
        amount: 880000,
        date: m(-2, 19),
        category: 'Transportasi',
        paymentMethod: 'QRIS',
        fundingSource: 'main',
        notes: 'Servis ringan motor & isi bensin',
        createdAt: m(-2, 19) + 'T14:20:00'
      },
      {
        id: 'tx_m2_exp4',
        type: 'expense',
        amount: 690000,
        date: m(-2, 24),
        category: 'Hiburan',
        paymentMethod: 'E-Wallet',
        fundingSource: 'main',
        notes: 'Konser akustik & ngopi bareng teman',
        createdAt: m(-2, 24) + 'T21:00:00'
      },
      {
        id: 'tx_m2_pf1',
        type: 'plan_fund',
        amount: 2500000,
        date: m(-2, 25),
        planId: 'plan_travel',
        planNameSnapshot: 'Travelling ke Luar Negeri',
        fundingSource: 'main',
        notes: 'Tabungan liburan luar negeri',
        createdAt: m(-2, 25) + 'T11:30:00'
      },
      {
        id: 'tx_m2_pf2',
        type: 'plan_fund',
        amount: 2500000,
        date: m(-2, 26),
        planId: 'plan_gadget',
        planNameSnapshot: 'Upgrade Gadget',
        fundingSource: 'main',
        notes: 'Tambahan dari hasil penjualan kamera',
        createdAt: m(-2, 26) + 'T10:15:00'
      },

      // Month -1
      {
        id: 'tx_m1_inc1',
        type: 'income',
        amount: 15000000,
        date: m(-1, 2),
        source: 'Gaji Bulanan',
        destination: 'split',
        savingsAmount: 3000000,
        notes: 'Gaji bulanan reguler',
        createdAt: m(-1, 2) + 'T08:55:00'
      },
      {
        id: 'tx_m1_inc2',
        type: 'income',
        amount: 6500000,
        date: m(-1, 14),
        source: 'Bonus',
        destination: 'split',
        savingsAmount: 2000000,
        notes: 'Bonus pencapaian kuartal',
        createdAt: m(-1, 14) + 'T13:25:00'
      },
      {
        id: 'tx_m1_exp1',
        type: 'expense',
        amount: 2300000,
        date: m(-1, 5),
        category: 'Tagihan',
        paymentMethod: 'Transfer',
        fundingSource: 'main',
        notes: 'Tagihan rutin rumah & internet fiber',
        createdAt: m(-1, 5) + 'T10:00:00'
      },
      {
        id: 'tx_m1_exp2',
        type: 'expense',
        amount: 2450000,
        date: m(-1, 11),
        category: 'Makanan & Minuman',
        paymentMethod: 'QRIS',
        fundingSource: 'main',
        notes: 'Belanja supermarket & makan luar keluarga',
        createdAt: m(-1, 11) + 'T19:40:00'
      },
      {
        id: 'tx_m1_exp3',
        type: 'expense',
        amount: 1850000,
        date: m(-1, 18),
        category: 'Belanja Barang',
        paymentMethod: 'Transfer',
        fundingSource: 'main',
        notes: 'Peralatan rumah tangga & perlengkapan olahraga',
        createdAt: m(-1, 18) + 'T16:20:00'
      },
      {
        id: 'tx_m1_exp4',
        type: 'expense',
        amount: 920000,
        date: m(-1, 22),
        category: 'Transportasi',
        paymentMethod: 'E-Wallet',
        fundingSource: 'main',
        notes: 'Komuter, tol, dan BBM',
        createdAt: m(-1, 22) + 'T17:45:00'
      },
      {
        id: 'tx_m1_tr1',
        type: 'transfer',
        amount: 1500000,
        date: m(-1, 24),
        direction: 'main_to_savings',
        reason: 'Top up dana darurat dari surplus bonus',
        notes: 'Menjaga rasio tabungan di atas 25%',
        createdAt: m(-1, 24) + 'T09:15:00'
      },
      {
        id: 'tx_m1_pf1',
        type: 'plan_fund',
        amount: 3500000,
        date: m(-1, 25),
        planId: 'plan_event',
        planNameSnapshot: 'Dana Nikah/Event',
        fundingSource: 'main',
        notes: 'Setoran rutin bulan lalu',
        createdAt: m(-1, 25) + 'T10:30:00'
      },
      {
        id: 'tx_m1_pf2',
        type: 'plan_fund',
        amount: 2000000,
        date: m(-1, 26),
        planId: 'plan_shopping',
        planNameSnapshot: 'Shopping Akhir Tahun',
        fundingSource: 'main',
        notes: 'Alokasi dana belanja promo',
        createdAt: m(-1, 26) + 'T14:00:00'
      },

      // Current Month (visible by default on Dashboard)
      {
        id: 'tx_m0_inc1',
        type: 'income',
        amount: 15000000,
        date: m(0, 1),
        source: 'Gaji Bulanan',
        destination: 'split',
        savingsAmount: 3000000,
        notes: 'Gaji bulanan (sisih otomatis ke TabunganKu)',
        createdAt: m(0, 1) + 'T09:00:00'
      },
      {
        id: 'tx_m0_inc2',
        type: 'income',
        amount: 5500000,
        date: m(0, 8),
        source: 'Fee Project/Fasilitasi',
        destination: 'main',
        savingsAmount: 0,
        notes: 'Fee fasilitasi pelatihan manajemen keuangan tim',
        createdAt: m(0, 8) + 'T14:15:00'
      },
      {
        id: 'tx_m0_inc3',
        type: 'income',
        amount: 1250000,
        date: m(0, 14),
        source: 'Penjualan',
        destination: 'main',
        savingsAmount: 0,
        notes: 'Penjualan template & produk digital',
        createdAt: m(0, 14) + 'T11:30:00'
      },
      {
        id: 'tx_m0_exp1',
        type: 'expense',
        amount: 2350000,
        date: m(0, 3),
        category: 'Tagihan',
        paymentMethod: 'Transfer',
        fundingSource: 'main',
        notes: 'Sewa tempat tinggal, listrik, air & internet',
        createdAt: m(0, 3) + 'T09:40:00'
      },
      {
        id: 'tx_m0_exp2',
        type: 'expense',
        amount: 1620000,
        date: m(0, 7),
        category: 'Makanan & Minuman',
        paymentMethod: 'QRIS',
        fundingSource: 'main',
        notes: 'Groceries bulanan, buah segar, dan kopi',
        createdAt: m(0, 7) + 'T17:20:00'
      },
      {
        id: 'tx_m0_exp3',
        type: 'expense',
        amount: 780000,
        date: m(0, 10),
        category: 'Transportasi',
        paymentMethod: 'E-Wallet',
        fundingSource: 'main',
        notes: 'BBM, parkir bulanan, dan transportasi harian',
        createdAt: m(0, 10) + 'T08:15:00'
      },
      {
        id: 'tx_m0_exp4',
        type: 'expense',
        amount: 1450000,
        date: m(0, 12),
        category: 'Belanja Barang',
        paymentMethod: 'QRIS',
        fundingSource: 'main',
        notes: 'Jaket hujan & perlengkapan kerja harian',
        createdAt: m(0, 12) + 'T15:05:00'
      },
      {
        id: 'tx_m0_exp5',
        type: 'expense',
        amount: 640000,
        date: m(0, 16),
        category: 'Hiburan',
        paymentMethod: 'E-Wallet',
        fundingSource: 'main',
        notes: 'Makan malam bareng sahabat & langganan hiburan',
        createdAt: m(0, 16) + 'T20:10:00'
      },
      {
        id: 'tx_m0_exp6',
        type: 'expense',
        amount: 850000,
        date: m(0, 19),
        category: 'Travelling',
        paymentMethod: 'Transfer',
        fundingSource: 'main',
        notes: 'Tiket kereta untuk kunjungan keluarga',
        createdAt: m(0, 19) + 'T10:30:00'
      },
      {
        id: 'tx_m0_exp7',
        type: 'expense',
        amount: 420000,
        date: m(0, 21),
        category: 'Makanan & Minuman',
        paymentMethod: 'Tunai',
        fundingSource: 'main',
        notes: 'Jajan pasar, sarapan, dan makan siang tunai',
        createdAt: m(0, 21) + 'T12:45:00'
      },
      {
        id: 'tx_m0_tr1',
        type: 'transfer',
        amount: 2000000,
        date: m(0, 15),
        direction: 'main_to_savings',
        reason: 'Alokasi tambahan dana darurat bulan ini',
        notes: 'Disisihkan dari fee project',
        createdAt: m(0, 15) + 'T09:50:00'
      },
      {
        id: 'tx_m0_pf1',
        type: 'plan_fund',
        amount: 2000000,
        date: m(0, 17),
        planId: 'plan_travel',
        planNameSnapshot: 'Travelling ke Luar Negeri',
        fundingSource: 'main',
        notes: 'Alokasi rutin dana liburan',
        createdAt: m(0, 17) + 'T11:10:00'
      },
      {
        id: 'tx_m0_pf2',
        type: 'plan_fund',
        amount: 1750000,
        date: m(0, 18),
        planId: 'plan_gadget',
        planNameSnapshot: 'Upgrade Gadget',
        fundingSource: 'main',
        notes: 'Cicilan tabungan laptop baru',
        createdAt: m(0, 18) + 'T13:05:00'
      },
      {
        id: 'tx_m0_pf3',
        type: 'plan_fund',
        amount: 1500000,
        date: m(0, 20),
        planId: 'plan_shopping',
        planNameSnapshot: 'Shopping Akhir Tahun',
        fundingSource: 'main',
        notes: 'Tambahan mendekati target belanja',
        createdAt: m(0, 20) + 'T16:00:00'
      },
      {
        id: 'tx_m0_pf4',
        type: 'plan_fund',
        amount: 3000000,
        date: m(0, 20),
        planId: 'plan_event',
        planNameSnapshot: 'Dana Nikah/Event',
        fundingSource: 'main',
        notes: 'Setoran komitmen bulanan',
        createdAt: m(0, 20) + 'T16:10:00'
      }
    ];

    return {
      version: 1,
      settings: {
        currency: 'IDR',
        compactNumbers: false,
        emergencyFundTarget: 35000000
      },
      plans,
      transactions,
      customIncomeSources: [],
      customExpenseCategories: [],
      updatedAt: new Date().toISOString()
    };
  }

  function buildEmptyState(profile) {
    return {
      version: 1,
      profile: profile || null,
      settings: {
        currency: 'IDR',
        compactNumbers: false,
        emergencyFundTarget: 0
      },
      plans: [],
      transactions: [],
      customIncomeSources: [],
      customExpenseCategories: [],
      updatedAt: new Date().toISOString()
    };
  }

  window.FP.data = {
    STORAGE_KEY,
    MONTHS_ID,
    MONTHS_SHORT_ID,
    INCOME_SOURCES,
    EXPENSE_CATEGORIES,
    PLAN_CATEGORIES,
    PAYMENT_METHODS,
    JOB_OPTIONS,
    CATEGORY_COLORS,
    CATEGORY_BG,
    PRIORITIES,
    CURRENCIES,
    uid,
    buildDemoState,
    buildEmptyState
  };
})();
