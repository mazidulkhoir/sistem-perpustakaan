document.addEventListener('DOMContentLoaded', () => {
  const publicMenuBtn = document.getElementById('publicMenuBtn');
  const publicNavLinks = document.getElementById('publicNavLinks');
  if (publicMenuBtn && publicNavLinks) {
    publicMenuBtn.addEventListener('click', () => {
      publicNavLinks.classList.toggle('open');
    });
  }

  const sidebar = document.getElementById('appSidebar');
  const backdrop = document.getElementById('sidebarBackdrop');
  const toggleBtn = document.getElementById('sidebarToggleBtn');
  const closeBtn = document.getElementById('sidebarCloseBtn');

  const closeSidebar = () => {
    sidebar?.classList.remove('open');
    backdrop?.classList.remove('open');
  };

  toggleBtn?.addEventListener('click', () => {
    sidebar?.classList.add('open');
    backdrop?.classList.add('open');
  });
  closeBtn?.addEventListener('click', closeSidebar);
  backdrop?.addEventListener('click', closeSidebar);

  const DB_KEY = 'perpus_db_go_live';

  const todayISO = () => new Date().toISOString().slice(0, 10);
  const addDaysISO = (days) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d.toISOString().slice(0, 10);
  };

  const initialDb = {
    anggota: [
      { id: 1, nama: 'Rina Kusuma', email: 'rina.kusuma@kampus.ac.id', status: 'aktif', tipe: 'Mahasiswa', nim: '2301001' },
      { id: 2, nama: 'Dr. Hendra Wijaya', email: 'hendra.wijaya@kampus.ac.id', status: 'aktif', tipe: 'Dosen', nip: '19850412' },
    ],
    books: [
      { id: 1, judul: 'Pemrograman Berorientasi Objek dengan Python', penulis: 'Budi Santoso', penerbit: 'Informatika Press', kategori: 'Pemrograman', stok: 5 },
      { id: 2, judul: 'Perancangan Basis Data Relasional', penulis: 'Siti Rahmawati', penerbit: 'Pustaka Akademik', kategori: 'Basis Data', stok: 2 },
      { id: 3, judul: 'Dasar Jaringan Komputer & TCP/IP', penulis: 'Andi Wijaya', penerbit: 'Media Teknologi', kategori: 'Jaringan', stok: 0 },
    ],
    loans: [
      {
        id: 101,
        anggota_id: 1,
        tanggal_pinjam: addDaysISO(-9),
        tanggal_jatuh_tempo: addDaysISO(-2),
        status: 'dipinjam',
      },
    ],
    loan_details: [
      { id: 1, loan_id: 101, book_id: 1, jumlah_buku: 1 },
    ],
    returns: [],
  };

  let db = JSON.parse(localStorage.getItem(DB_KEY) || 'null');
  if (!db || !Array.isArray(db.books)) {
    db = initialDb;
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  }

  const saveDb = () => localStorage.setItem(DB_KEY, JSON.stringify(db));

  const catalogGrid = document.getElementById('publicCatalogGrid');
  if (!catalogGrid) return;

  const sessionData = JSON.parse(localStorage.getItem('perpus_session') || 'null');
  const isAnggota = Boolean(sessionData && sessionData.loginType === 'anggota');

  const heroSection = document.getElementById('beranda');
  const layananSection = document.getElementById('layanan');
  const navBerandaLink = document.getElementById('navBerandaLink');
  const navLayananLink = document.getElementById('navLayananLink');
  const navLoginBtn = document.getElementById('navLoginBtn');

  if (isAnggota) {
    document.body.classList.add('anggota-workspace');
    if (heroSection) heroSection.hidden = true;
    if (layananSection) layananSection.hidden = true;
    if (navBerandaLink) {
      navBerandaLink.textContent = 'Peminjaman & Kembali';
      navBerandaLink.href = '#portalAnggota';
    }
    if (navLayananLink) navLayananLink.hidden = true;
    if (navLoginBtn) {
      navLoginBtn.textContent = `${sessionData.tipe}: ${sessionData.nama}`;
      navLoginBtn.href = '#portalAnggota';
    }
  }

  const emptyState = document.getElementById('catalogEmptyState');
  const filterForm = document.getElementById('publicCatalogFilterForm');
  const searchInput = document.getElementById('publicSearchInput');
  const categorySelect = document.getElementById('publicCategorySelect');
  const resetBtn = document.getElementById('resetCatalogBtn');

  const portalSection = document.getElementById('portalAnggota');
  const anggotaGreeting = document.getElementById('anggotaGreeting');
  const anggotaKuotaInfo = document.getElementById('anggotaKuotaInfo');
  const anggotaAlert = document.getElementById('anggotaAlert');
  const pinjamanBody = document.getElementById('pinjamanAnggotaBody');
  const logoutAnggotaBtn = document.getElementById('logoutAnggotaBtn');

  const showAlert = (msg, type = 'info') => {
    if (!anggotaAlert) return;
    anggotaAlert.hidden = false;
    anggotaAlert.className = `alert alert-${type}`;
    anggotaAlert.textContent = msg;
  };

  const hitungKeterlambatanDanDenda = (jatuhTempoStr, tarifPerHari = 200) => {
    const today = new Date(`${todayISO()}T00:00:00`);
    const due = new Date(`${jatuhTempoStr}T00:00:00`);
    const selisihHari = Math.floor((today - due) / (1000 * 60 * 60 * 24));
    const hariTerlambat = Math.max(0, selisihHari);
    return { hariTerlambat, totalDenda: hariTerlambat * tarifPerHari };
  };

  const updateSummary = () => {
    const statTotalBuku = document.getElementById('statTotalBuku');
    const statTotalTersedia = document.getElementById('statTotalTersedia');
    const statTotalAnggota = document.getElementById('statTotalAnggota');
    const statPeminjamanAktif = document.getElementById('statPeminjamanAktif');

    if (statTotalBuku) statTotalBuku.textContent = String(db.books.length);
    if (statTotalTersedia) {
      statTotalTersedia.textContent = String(db.books.reduce((sum, b) => sum + (b.stok || 0), 0));
    }
    if (statTotalAnggota) {
      statTotalAnggota.textContent = String(db.anggota.filter((a) => a.status === 'aktif').length);
    }
    if (statPeminjamanAktif) {
      statPeminjamanAktif.textContent = String(db.loans.filter((l) => l.status === 'dipinjam').length);
    }
  };

  const renderBadge = (stok) => {
    if (stok > 2) return `<span class="badge badge-success">Tersedia (${stok})</span>`;
    if (stok > 0) return `<span class="badge badge-warning">Terbatas (${stok})</span>`;
    return `<span class="badge badge-danger">Habis</span>`;
  };

  const renderPortalAnggota = () => {
    if (!isAnggota || !portalSection || !pinjamanBody) return;
    portalSection.hidden = false;

    if (anggotaGreeting) {
      anggotaGreeting.textContent = `Ruang Anggota — ${sessionData.nama} (${sessionData.tipe} • ${sessionData.kode_identitas})`;
    }

    const myLoans = db.loans.filter((l) => l.anggota_id === sessionData.anggota_id);
    const aktifCount = myLoans.filter((l) => l.status === 'dipinjam').length;

    if (anggotaKuotaInfo) {
      anggotaKuotaInfo.textContent = `Loans aktif: ${aktifCount}/2 • Durasi 7 hari • Denda Rp200/hari`;
    }

    pinjamanBody.innerHTML = '';
    if (!myLoans.length) {
      pinjamanBody.innerHTML = `<tr><td colspan="5" style="text-align:center;color:var(--text-muted);">Belum ada data loans untuk anggota ini. Pilih buku di katalog di bawah untuk meminjam.</td></tr>`;
      return;
    }

    myLoans.forEach((loan) => {
      const detail = db.loan_details.find((d) => d.loan_id === loan.id);
      const book = db.books.find((b) => b.id === (detail ? detail.book_id : null));
      const retRecord = db.returns.find((r) => r.loan_id === loan.id);

      const isAktif = loan.status === 'dipinjam';
      const liveCalc = hitungKeterlambatanDanDenda(loan.tanggal_jatuh_tempo, 200);

      let statusHtml = '';
      if (!isAktif && retRecord) {
        statusHtml = `<span class="badge badge-success">selesai</span> <small class="cell-sub">Denda: Rp${Number(retRecord.total_denda || 0).toLocaleString('id-ID')} (${retRecord.hari_terlambat} hr)</small>`;
      } else if (liveCalc.hariTerlambat > 0) {
        statusHtml = `<span class="badge badge-danger">Terlambat ${liveCalc.hariTerlambat} hr (Rp${liveCalc.totalDenda.toLocaleString('id-ID')})</span>`;
      } else {
        statusHtml = `<span class="badge badge-warning">dipinjam</span>`;
      }

      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>#${loan.id}</td>
        <td><strong>${book ? book.judul : `Book #${detail ? detail.book_id : '-'}`}</strong></td>
        <td>${loan.tanggal_pinjam} s/d ${loan.tanggal_jatuh_tempo}</td>
        <td>${statusHtml}</td>
        <td>
          ${
            isAktif
              ? `<button type="button" class="btn btn-primary btn-sm btn-kembalikan" data-loan-id="${loan.id}">Kembalikan</button>`
              : `<span class="cell-sub">Tercatat di returns</span>`
          }
        </td>
      `;
      pinjamanBody.appendChild(tr);
    });

    pinjamanBody.querySelectorAll('.btn-kembalikan').forEach((btn) => {
      btn.addEventListener('click', () => {
        const loanId = Number(btn.getAttribute('data-loan-id'));
        const loan = db.loans.find((l) => l.id === loanId);
        if (!loan || loan.status !== 'dipinjam') return;

        if (db.returns.some((r) => r.loan_id === loanId)) return;

        const { hariTerlambat, totalDenda } = hitungKeterlambatanDanDenda(loan.tanggal_jatuh_tempo, 200);
        loan.status = 'selesai';

        const nextReturnId = Math.max(0, ...db.returns.map((r) => Number(r.id) || 0)) + 1;
        db.returns.push({
          id: nextReturnId,
          loan_id: loan.id,
          tanggal_kembali: todayISO(),
          hari_terlambat: hariTerlambat,
          total_denda: totalDenda,
        });

        const detail = db.loan_details.find((d) => d.loan_id === loan.id);
        const book = db.books.find((b) => b.id === (detail ? detail.book_id : null));
        if (book) {
          book.stok += (detail ? detail.jumlah_buku : 1);
        }

        saveDb();
        showAlert(
          totalDenda > 0
            ? `Loan #${loan.id} selesai. Terlambat ${hariTerlambat} hari — total denda Rp${totalDenda.toLocaleString('id-ID')}.`
            : `Loan #${loan.id} berhasil dikembalikan tepat waktu. Stok buku dipulihkan.`,
          totalDenda > 0 ? 'danger' : 'success'
        );

        updateSummary();
        renderPortalAnggota();
        applyFilter();
      });
    });
  };

  const handlePinjamBuku = (bookId) => {
    if (!isAnggota) {
      window.location.href = 'login.html';
      return;
    }

    const activeLoans = db.loans.filter((l) => l.anggota_id === sessionData.anggota_id && l.status === 'dipinjam');
    if (activeLoans.length >= 2) {
      showAlert('Batas maksimal 2 buku aktif per anggota telah tercapai.', 'danger');
      portalSection?.scrollIntoView({ behavior: 'smooth' });
      return;
    }

    const sudahPinjamJudulSama = activeLoans.some((l) => {
      const det = db.loan_details.find((d) => d.loan_id === l.id);
      return det && det.book_id === bookId;
    });
    if (sudahPinjamJudulSama) {
      showAlert('Anda sedang meminjam judul buku yang sama pada loans aktif.', 'danger');
      portalSection?.scrollIntoView({ behavior: 'smooth' });
      return;
    }

    const book = db.books.find((b) => b.id === bookId);
    if (!book || book.stok <= 0) {
      showAlert('Stok pada tabel books sedang habis.', 'danger');
      return;
    }

    book.stok -= 1;
    const nextLoanId = Math.max(100, ...db.loans.map((l) => Number(l.id) || 100)) + 1;
    const nextDetailId = Math.max(0, ...db.loan_details.map((d) => Number(d.id) || 0)) + 1;

    db.loans.push({
      id: nextLoanId,
      anggota_id: sessionData.anggota_id,
      tanggal_pinjam: todayISO(),
      tanggal_jatuh_tempo: addDaysISO(7),
      status: 'dipinjam',
    });

    db.loan_details.push({
      id: nextDetailId,
      loan_id: nextLoanId,
      book_id: book.id,
      jumlah_buku: 1,
    });

    saveDb();
    showAlert(`Berhasil meminjam "${book.judul}" (Loan #${nextLoanId}, jatuh tempo ${addDaysISO(7)}).`, 'success');
    updateSummary();
    renderPortalAnggota();
    applyFilter();
    portalSection?.scrollIntoView({ behavior: 'smooth' });
  };

  const renderBooks = (items) => {
    catalogGrid.innerHTML = '';
    if (!items.length) {
      if (emptyState) emptyState.hidden = false;
      return;
    }
    if (emptyState) emptyState.hidden = true;

    items.forEach((book) => {
      const article = document.createElement('article');
      article.className = 'book-card';

      const actionHtml = isAnggota
        ? book.stok > 0
          ? `<button type="button" class="btn btn-primary btn-sm btn-pinjam" data-book-id="${book.id}" style="margin-top:0.5rem;">Pinjam Buku</button>`
          : `<button type="button" class="btn btn-secondary btn-sm" disabled style="margin-top:0.5rem;opacity:0.65;">Stok Habis</button>`
        : '';

      article.innerHTML = `
        <div class="book-card-top">
          <span class="badge badge-neutral">${book.kategori}</span>
          ${renderBadge(book.stok)}
        </div>
        <h3 class="book-title">${book.judul}</h3>
        <p class="book-meta"><strong>Penulis:</strong> ${book.penulis}</p>
        <p class="book-meta"><strong>Penerbit:</strong> ${book.penerbit}</p>
        ${actionHtml}
      `;
      catalogGrid.appendChild(article);
    });

    catalogGrid.querySelectorAll('.btn-pinjam').forEach((btn) => {
      btn.addEventListener('click', () => {
        handlePinjamBuku(Number(btn.getAttribute('data-book-id')));
      });
    });
  };

  const applyFilter = () => {
    const q = (searchInput?.value || '').trim().toLowerCase();
    const cat = categorySelect?.value || '';
    const filtered = db.books.filter((b) => {
      const matchCat = !cat || b.kategori === cat;
      const haystack = `${b.judul} ${b.penulis} ${b.penerbit} ${b.kategori}`.toLowerCase();
      const matchQ = !q || haystack.includes(q);
      return matchCat && matchQ;
    });
    renderBooks(filtered);
  };

  logoutAnggotaBtn?.addEventListener('click', () => {
    localStorage.removeItem('perpus_session');
    document.body.classList.remove('anggota-workspace');
    window.location.href = 'login.html';
  });

  filterForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    applyFilter();
  });

  searchInput?.addEventListener('input', applyFilter);
  categorySelect?.addEventListener('change', applyFilter);

  resetBtn?.addEventListener('click', () => {
    if (searchInput) searchInput.value = '';
    if (categorySelect) categorySelect.value = '';
    applyFilter();
  });

  updateSummary();
  renderPortalAnggota();
  renderBooks(db.books);
});