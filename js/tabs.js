/* ===== TABS.JS - TAB NAVIGATION HANDLER ===== */

// Buka tab utama ikut nama (sekolah, pegawai, query, download, analisis, utama)
function openTab(tabName) {
  document.querySelectorAll('.tab-btn').forEach(b => {
    b.classList.toggle('active', b.getAttribute('data-tab') === tabName);
  });
  document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));

  const target = document.getElementById('tab-' + tabName);
  if (target) target.classList.add('active');

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Buka sub-tab dalam SEKOLAH (borang, semak)
function openSubTab(subtabName) {
  document.querySelectorAll('.sub-tab-btn').forEach(b => {
    b.classList.toggle('active', b.getAttribute('data-subtab') === subtabName);
  });
  document.querySelectorAll('.subtab-content').forEach(c => c.classList.remove('active'));

  const target = document.getElementById('subtab-' + subtabName);
  if (target) target.classList.add('active');
}

// Main Tab Switching (Sekolah, Pegawai, Query, Muat Turun, Analisis)
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', function() {
    openTab(this.getAttribute('data-tab'));
  });
});

// Sub-Tab Switching (Borang, Semak Status)
document.querySelectorAll('.sub-tab-btn').forEach(btn => {
  btn.addEventListener('click', function() {
    openSubTab(this.getAttribute('data-subtab'));
  });
});

// Logo → kembali ke Laman Utama
const brandHome = document.getElementById('brandHome');
if (brandHome) {
  brandHome.addEventListener('click', function(e) {
    e.preventDefault();
    openTab('utama');
  });
}

// Butang & senarai di Laman Utama → terus ke SEKOLAH (borang / semak)
document.querySelectorAll('#tab-utama [data-go]').forEach(el => {
  el.addEventListener('click', function() {
    const go = this.getAttribute('data-go');
    const kategori = this.getAttribute('data-kategori');

    openTab('sekolah');
    openSubTab(go);

    // Pilih kategori jika diberi (Kenamaan / Agensi / Premis)
    if (kategori) {
      const kategoriEl = document.getElementById('kategori');
      if (kategoriEl) {
        kategoriEl.value = kategori;
        kategoriEl.dispatchEvent(new Event('change'));
      }
    }
  });
});
