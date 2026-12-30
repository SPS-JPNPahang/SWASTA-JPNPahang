/* ===== PEGAWAI.JS - PORTAL PEGAWAI (2 JENIS: SEMAK & LULUS) ===== */
whenReady(() => {
  safeRun('pegawai-login', () => {

let currentOfficerRole = null; // 'semak', 'lulus', or 'ppd'
let currentApplications = [];
let currentFilters = {
  kategori: 'Semua',
  daerah: 'Semua'
};
let currentPpdDaerah = null;
let ppdAllData = [];
let ppdFilteredData = [];
let ppdFilters = {
  kategori: 'Semua',
  status: 'Semua'
};

// DOM Elements
const pegawaiLoginDiv = document.getElementById('pegawai-login');
const pegawaiDashboardDiv = document.getElementById('pegawai-dashboard');
const pegawaiPasswordInput = document.getElementById('pegawaiPassword');
const btnPegawaiLogin = document.getElementById('btnPegawaiLogin');
const btnPegawaiLogout = document.getElementById('btnPegawaiLogout');
const btnRefreshDashboard = document.getElementById('btnRefreshDashboard');

// Login handler
btnPegawaiLogin.addEventListener('click', handleLogin);
pegawaiPasswordInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') handleLogin();
});

/* ========================= LOGIN ========================== */
async function handleLogin() {
  const password = pegawaiPasswordInput.value.trim();

  if (!password) {
    Swal.fire({
      icon: 'warning',
      title: 'Kata Laluan Diperlukan',
      text: 'Sila masukkan kata laluan.',
      confirmButtonColor: '#D4AF37'
    });
    return;
  }

  try {
    Swal.fire({
      title: 'Mengesahkan...',
      allowOutsideClick: false,
      didOpen: () => Swal.showLoading()
    });

    const response = await fetch(GAS_POST, {
      method: 'POST',
      body: JSON.stringify({
        action: 'login',
        password: password
      })
    });

    const result = await response.json();

    if (result && result.success) {
      currentOfficerRole = result.role; // 'semak', 'lulus', or 'ppd'
      window.PEGAWAI_TOKEN = result.token || null; // 🔒 simpan kunci
      
      if (result.role === 'ppd') {
        currentPpdDaerah = result.daerah;
        showPpdDashboard();
      } else {
        showDashboard();
      }
    } else {
      Swal.fire({
        icon: 'error',
        title: 'Kata Laluan Salah',
        text: 'Sila cuba lagi.',
        confirmButtonColor: '#D4AF37'
      });
      pegawaiPasswordInput.value = '';
    }

  } catch (error) {
    Swal.fire({
      icon: 'error',
      title: 'Ralat',
      text: 'Tidak dapat berhubung dengan server.',
      confirmButtonColor: '#D4AF37'
    });
  }
}

/* ========================= DASHBOARD ========================== */
function showDashboard() {
  pegawaiLoginDiv.style.display = 'none';
  pegawaiDashboardDiv.style.display = 'block';

  const dashboardTitle = document.querySelector('#pegawai-dashboard .dashboard-header h2');
  const dashboardRole = document.querySelector('#pegawai-dashboard .dash-role');

  if (currentOfficerRole === 'semak') {
    dashboardTitle.innerHTML = 'DASHBOARD PEGAWAI SEMAK';
    if (dashboardRole) dashboardRole.textContent = 'Pegawai Semak';
  } else {
    dashboardTitle.innerHTML = 'DASHBOARD TIMBALAN PENGARAH';
    if (dashboardRole) dashboardRole.textContent = 'Timbalan Pengarah · Kelulusan';
  }

  loadApplications();

  Swal.fire({
    icon: 'success',
    title: 'Berjaya Log Masuk',
    text: currentOfficerRole === 'semak' ? 'Pegawai Semak' : 'Timbalan Pengarah',
    toast: true,
    position: 'top-end',
    showConfirmButton: false,
    timer: 2000
  });
}

// Logout
btnPegawaiLogout.addEventListener('click', () => {
  currentOfficerRole = null;
  window.PEGAWAI_TOKEN = null; // 🔒 buang kunci
  currentApplications = [];
  pegawaiPasswordInput.value = '';
  pegawaiLoginDiv.style.display = 'flex';
  pegawaiDashboardDiv.style.display = 'none';

  Swal.fire({
    icon: 'info',
    title: 'Log Keluar Berjaya',
    toast: true,
    position: 'top-end',
    showConfirmButton: false,
    timer: 2000
  });
});

// PPD Logout
const btnPpdLogout = document.getElementById('btnPpdLogout');
if (btnPpdLogout) {
  btnPpdLogout.addEventListener('click', () => {
    currentOfficerRole = null;
    window.PEGAWAI_TOKEN = null; // 🔒 buang kunci
    currentApplications = [];
    currentPpdDaerah = null;
    ppdAllData = [];
    ppdFilteredData = [];
    pegawaiPasswordInput.value = '';
    pegawaiLoginDiv.style.display = 'flex';
    
    const ppdDashboard = document.getElementById('ppd-dashboard');
    if (ppdDashboard) ppdDashboard.style.display = 'none';

    Swal.fire({
      icon: 'info',
      title: 'Log Keluar Berjaya',
      toast: true,
      position: 'top-end',
      showConfirmButton: false,
      timer: 2000
    });
  });
}

// Refresh
btnRefreshDashboard.addEventListener('click', loadApplications);
// Pegawai Filter event listeners
const filterKategori = document.getElementById('filterKategori');
const filterDaerah = document.getElementById('filterDaerah');

if (filterKategori) {
  filterKategori.addEventListener('change', function() {
    currentFilters.kategori = this.value;
    applyFilters();
  });
}

if (filterDaerah) {
  filterDaerah.addEventListener('change', function() {
    currentFilters.daerah = this.value;
    applyFilters();
  });
}

// PPD Filter Listeners
const ppdFilterKategori = document.getElementById('ppdFilterKategori');
const ppdFilterStatus = document.getElementById('ppdFilterStatus');
const btnPpdRefresh = document.getElementById('btnPpdRefresh');

if (ppdFilterKategori) {
  ppdFilterKategori.addEventListener('change', function() {
    ppdFilters.kategori = this.value;
    applyPpdFilters();
  });
}

if (ppdFilterStatus) {
  ppdFilterStatus.addEventListener('change', function() {
    ppdFilters.status = this.value;
    applyPpdFilters();
  });
}

if (btnPpdRefresh) {
  btnPpdRefresh.addEventListener('click', () => {
    loadPpdData();
  });
}

/* ========================= LOAD APPLICATIONS ========================== */
function loadApplications() {
  Swal.fire({
    title: 'Memuatkan data...',
    allowOutsideClick: false,
    didOpen: () => Swal.showLoading()
  });

  /* ======================= PEGAWAI SEMAK (3 JADUAL) ======================= */
  if (currentOfficerRole === 'semak') {
    fetch(buildGET('listMaster'))
      .then(r => r.json())
      .then(res => {
        Swal.close();

        const data = res.data || [];
        const norm = s => String(s || '').trim().toLowerCase();
        
        // Helper function to sort by date
        const sortByDate = (arr) => {
          return arr.sort((a, b) => {
            const dateA = new Date(a.TarikhHantar || a.LastUpdated || 0);
            const dateB = new Date(b.TarikhHantar || b.LastUpdated || 0);
            return dateB - dateA; // Descending (newest first)
          });
        };
        
        const baru = sortByDate(data.filter(x => norm(x.Status) === 'baru'));
        currentApplications = data; // Store for filtering
        const query = sortByDate(data.filter(x => norm(x.Status) === 'query'));
        const disahkan = sortByDate(data.filter(x => 
          norm(x.Status) === 'disahkan' ||
          norm(x.Status) === 'ditolak' || 
          norm(x.Status) === 'lulus' || 
          norm(x.Status) === 'tolak'  
        ));
        
        const multiDiv = document.getElementById('pegawai-multi');
        const singleDiv = document.getElementById('pegawai-single');
        
        if (multiDiv) multiDiv.style.display = 'block';
        if (singleDiv) singleDiv.style.display = 'none';

        const baruDiv = document.getElementById('tbl-baru');
        const queryDiv = document.getElementById('tbl-query');
        const disahkanDiv = document.getElementById('tbl-disahkan');
        
        if (baruDiv) baruDiv.innerHTML = buildTableHtml(baru, 'semak', 'Baru');
        if (queryDiv) queryDiv.innerHTML = buildTableHtml(query, 'semak', 'Query');
        if (disahkanDiv) disahkanDiv.innerHTML = buildTableHtml(disahkan, 'semak', 'Disahkan/Ditolak/Lulus');
      })
      .catch(err => {
        Swal.close();
        Swal.fire('Ralat', 'Tidak dapat memuatkan data', 'error');
        console.error(err);
      });
  }

  /* ======================= TIMBALAN (1 JADUAL) ======================= */
  else {
    // TP should see both Disahkan AND Ditolak items
    fetch(buildGET('listMaster'))
      .then(r => r.json())
      .then(res => {
        Swal.close();

        const data = res.data || [];
        const norm = s => String(s || '').trim().toLowerCase();
        
        // Filter for both Disahkan and Ditolak
        const filtered = data.filter(x => 
          norm(x.Status) === 'disahkan' || norm(x.Status) === 'ditolak'
        );
        // ⭐ TAMBAH sorting
        const sortedFiltered = filtered.sort((a, b) => {
        const dateA = new Date(a.LastUpdated || a.TarikhHantar || 0);
        const dateB = new Date(b.LastUpdated || b.TarikhHantar || 0);
          return dateB - dateA; // Newest first
          });
        currentApplications = data; // Store ALL data for filtering

        const multiDiv = document.getElementById('pegawai-multi');
        const singleDiv = document.getElementById('pegawai-single');
        
        if (multiDiv) multiDiv.style.display = 'none';
        if (singleDiv) {
          singleDiv.style.display = 'block';
          singleDiv.innerHTML = buildTableHtml(sortedFiltered, 'lulus', 'Disahkan/Ditolak');
        }
      })
      .catch(err => {
        Swal.close();
        Swal.fire('Ralat', 'Tidak dapat memuatkan data', 'error');
        console.error(err);
      });
  }
}
/* ========================= APPLY FILTERS ========================== */
function applyFilters() {
  if (!currentApplications || currentApplications.length === 0) {
    return;
  }

  if (currentOfficerRole === 'semak') {
    const norm = s => String(s || '').trim().toLowerCase();
    
    let filtered = currentApplications;
    
    if (currentFilters.kategori !== 'Semua') {
      filtered = filtered.filter(x => x.Kategori === currentFilters.kategori);
    }
    
    if (currentFilters.daerah !== 'Semua') {
      filtered = filtered.filter(x => {
        const daerahUpper = String(x.Daerah || '').toUpperCase();
        return daerahUpper === currentFilters.daerah;
      });
    }
    
    const sortByDate = (arr) => {
      return arr.sort((a, b) => {
        const dateA = new Date(a.TarikhHantar || a.LastUpdated || 0);
        const dateB = new Date(b.TarikhHantar || b.LastUpdated || 0);
        return dateB - dateA;
      });
    };
    
    const baru = sortByDate(filtered.filter(x => norm(x.Status) === 'baru'));
    const query = sortByDate(filtered.filter(x => norm(x.Status) === 'query'));
    const disahkan = sortByDate(filtered.filter(x => 
      norm(x.Status) === 'disahkan' ||
      norm(x.Status) === 'ditolak' || 
      norm(x.Status) === 'lulus' || 
      norm(x.Status) === 'tolak'  
    ));
    
    const baruDiv = document.getElementById('tbl-baru');
    const queryDiv = document.getElementById('tbl-query');
    const disahkanDiv = document.getElementById('tbl-disahkan');
    
    if (baruDiv) baruDiv.innerHTML = buildTableHtml(baru, 'semak', 'Baru');
    if (queryDiv) queryDiv.innerHTML = buildTableHtml(query, 'semak', 'Query');
    if (disahkanDiv) disahkanDiv.innerHTML = buildTableHtml(disahkan, 'semak', 'Disahkan/Ditolak/Lulus');
  }
  
  else {
    const norm = s => String(s || '').trim().toLowerCase();
    
    let filtered = currentApplications.filter(x => 
      norm(x.Status) === 'disahkan' || norm(x.Status) === 'ditolak'
    );
    
    if (currentFilters.kategori !== 'Semua') {
      filtered = filtered.filter(x => x.Kategori === currentFilters.kategori);
    }
    
    if (currentFilters.daerah !== 'Semua') {
      filtered = filtered.filter(x => {
        const daerahUpper = String(x.Daerah || '').toUpperCase();
        return daerahUpper === currentFilters.daerah;
      });
    }
    
    const sortedFiltered = filtered.sort((a, b) => {
      const dateA = new Date(a.LastUpdated || a.TarikhHantar || 0);
      const dateB = new Date(b.LastUpdated || b.TarikhHantar || 0);
      return dateB - dateA;
    });
    
    const singleDiv = document.getElementById('pegawai-single');
    if (singleDiv) {
      singleDiv.innerHTML = buildTableHtml(sortedFiltered, 'lulus', 'Disahkan/Ditolak');
    }
  }
}
/* ========================= TABLE BUILDER ========================== */
function buildTableHtml(items, role, statusLabel) {
  if (!items || items.length === 0) {
    return `<p class="no-data">
      Tiada permohonan ${statusLabel || ''} ditemui.
    </p>`;
  }

  let html = `
    <table>
      <thead>
        <tr>
          <th>Request ID</th>
          <th>Kod Sekolah</th>
          <th>Nama Sekolah</th>
          <th>Kategori</th>
          <th>Tarikh</th>
          <th>Status</th>
          <th>Link Surat</th>
          <th>Tindakan</th>
        </tr>
      </thead>
      <tbody>
  `;

  items.forEach(app => {
    // Check for Link Surat - ONLY show for Lulus/Tolak status
    const statusLower = String(app.Status || '').toLowerCase();
    const showLinkSurat = (statusLower === 'lulus' || statusLower === 'tolak') && app.SuratURL;
    
    const linkSurat = showLinkSurat
      ? `<a href="${app.SuratURL}" target="_blank" class="btn-table btn-surat">
          <i class="fas fa-file-pdf"></i> LIHAT
         </a>`
      : '-';

    html += `
      <tr>
        <td><strong>${app.RequestID || '-'}</strong></td>
        <td>${app.KodSekolah || '-'}</td>
        <td>${app.NamaSekolah || '-'}</td>
        <td>${app.Kategori || '-'}</td>
        <td>${formatDate(app.TarikhHantar)}</td>
        <td><span class="status-badge ${getStatusClass(app.Status)}">${app.Status || 'Baru'}</span></td>
        <td>${linkSurat}</td>
        <td>${getActionButtons(app, role)}</td>
      </tr>
    `;
  });

  html += '</tbody></table>';

  // Bulk Approve (Timbalan) - only for Disahkan items
  if (role === 'lulus' && items.length > 1) {
  const approveCount = items.filter(x => {
    const s = String(x.Status || '').toLowerCase();
    return s === 'disahkan' || s === 'ditolak';
  }).length;
  
  if (approveCount > 0) {
    html += `
      <div class="bulk-bar">
        <button class="btn-primary" onclick="bulkApprove()">
          <i class="fas fa-check-double"></i> LULUS SEMUA (${approveCount})
        </button>
      </div>
    `;
  }
}

  return html;
}

/* ========================= BUTTON BUILDER ========================== */
function getActionButtons(app, role) {
  const status = String(app.Status || '').trim();
  const kategori = String(app.Kategori || '').trim();

  // PEGAWAI SEMAK
  if (role === 'semak') {
    let b = `<button class="btn-table btn-view" onclick="viewApplicationDetails('${app.RequestID}')">
      <i class="fas fa-eye"></i> Lihat
    </button>`;

    if (status === 'Baru') {
      b += `
      <button class="btn-table btn-query" onclick="sendQuery('${app.RequestID}')">
        <i class="fas fa-question-circle"></i> Query
      </button>
      <button class="btn-table btn-approve" onclick="sahkan('${app.RequestID}')">
        <i class="fas fa-check"></i> Sahkan
      </button>`;
      
      // Tambah butang TOLAK untuk Premis DAN Agensi
      if (kategori === 'Premis') {
        b += `
        <button class="btn-table btn-reject" onclick="tolakPremis('${app.RequestID}')">
          <i class="fas fa-times"></i> Tolak
        </button>`;
      } else if (kategori === 'Agensi') {
        b += `
        <button class="btn-table btn-reject" onclick="tolakAgensi('${app.RequestID}')">
          <i class="fas fa-times"></i> Tolak
        </button>`;
      }
    }

    return b;
  }

  // TIMBALAN PENGARAH
  else {
    return `
      <button class="btn-table btn-approve btn-lulus" onclick="approveLetter('${app.RequestID}', 'Lulus')">
        <i class="fas fa-check-circle"></i> Lulus
      </button>
    `;
  }
}

/* ========================= HELPERS ========================== */
function formatDate(dateStr) {
  if (!dateStr) return '-';
  const date = new Date(dateStr);
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return day + '/' + month + '/' + year;
}

function formatTarikhDetail(val) {
  const d = new Date(val);
  if (isNaN(d.getTime())) return val;
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kuala_Lumpur', day: '2-digit', month: '2-digit', year: 'numeric'
  }).format(d);
}

function formatMasaDetail(val) {
  const d = new Date(val);
  if (isNaN(d.getTime())) return val;
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kuala_Lumpur', hour: 'numeric', minute: '2-digit', hour12: false
  }).formatToParts(d);
  const h = parseInt(parts.find(p => p.type === 'hour').value, 10);
  const m = parts.find(p => p.type === 'minute').value;
  let period = 'PAGI', dh = h;
  if (h === 0) { dh = 12; period = 'TENGAH MALAM'; }
  else if (h === 12) { period = 'TENGAH HARI'; }
  else if (h > 12) { dh = h - 12; period = 'PETANG'; }
  return dh + ':' + m + ' ' + period;
}

function formatNilaiDetail(key, val) {
  if (typeof val !== 'string') return val;
  const isIso = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(val);
  if (!isIso) return val;
  if (key.indexOf('Masa') === 0) return formatMasaDetail(val);
  return formatTarikhDetail(val);
}

function getStatusClass(status) {
  const statusMap = {
    'Baru': 'baru',
    'Query': 'query', 
    'Disahkan': 'disahkan',
    'Ditolak': 'tolak',
    'Lulus': 'lulus',
    'Tolak': 'tolak'
  };
  return statusMap[status] || 'baru';
}

/* ========================= VIEW DETAILS ========================== */
async function viewApplicationDetails(requestId) {
  Swal.fire({
    title: 'Memuatkan...',
    allowOutsideClick: false,
    didOpen: () => Swal.showLoading()
  });

  try {
    const response = await fetch(buildGET('getRequest', { requestId }));
    const result = await response.json();

    if (result.success) {
      showFullDetails(result.data);
    } else {
      Swal.fire('Ralat', 'Tidak dapat memuatkan maklumat', 'error');
    }
  } catch (err) {
    Swal.fire('Ralat', 'Tidak dapat berhubung dengan server', 'error');
  }
}

function showFullDetails(data) {
  let html = '<div style="max-height:500px; overflow-y:auto; text-align:left;">';
  
  // ⭐ BASIC INFO TABLE
  html += '<div class="swal-sub" style="margin-top:0;">MAKLUMAT PERMOHONAN</div>';
  html += '<table class="swal-kv">';

  Object.keys(data).forEach(key => {
    // Skip file columns - akan display separate
    if (key.includes('File_') || key === 'SuratPermohonan' || key === 'BorangPermohonan' || key === 'KertasCadangan') {
      return;
    }
    
    const value = data[key] ? formatNilaiDetail(key, data[key]) : '-';
    html += `
      <tr>
        <td>${key}</td>
        <td>${value}</td>
      </tr>
    `;
  });

  html += '</table>';

  // ⭐ FILES SECTION - Ambil dari data terus
  html += '<div>';
  html += '<div class="swal-sub">DOKUMEN DIMUAT NAIK</div>';

  let hasFiles = false;
  let fileCount = 0;

  // Check for files in data
  const fileFields = [
    { key: 'File_Surat', alt: 'SuratPermohonan', label: 'Surat Permohonan' },
    { key: 'File_Borang', alt: 'BorangPermohonan', label: 'Borang Permohonan' },
    { key: 'File_KertaCadangan', alt: 'KertasCadangan', label: 'Kertas Cadangan' }
  ];

  fileFields.forEach(field => {
    const fileUrl = data[field.key] || data[field.alt] || '';
    
    if (fileUrl && fileUrl !== '-') {
      hasFiles = true;
      fileCount++;
      
      html += `
        <div class="swal-doc">
          <span>
            <i class="fas fa-file-pdf"></i>
            ${fileCount}. ${field.label}
          </span>
          <a href="${fileUrl}" target="_blank" class="btn-table btn-view">
            <i class="fas fa-external-link-alt"></i> BUKA
          </a>
        </div>
      `;
    }
  });

  if (!hasFiles) {
    html += '<p class="no-data" style="padding:1rem;">Tiada dokumen dimuat naik</p>';
  } else {
    html += `<p style="font-size:12px;">Jumlah: ${fileCount} dokumen</p>`;
  }

  html += '</div>'; // Close files section
  html += '</div>'; // Close main container

  Swal.fire({
    title: 'Request ID: ' + data.RequestID,
    html,
    width: '900px',
    showConfirmButton: true,
    confirmButtonText: 'Tutup',
    confirmButtonColor: '#D4AF37'
  });
}
/* ========================= SEMAK → QUERY ========================== */
async function sendQuery(requestId) {
  const { value: note } = await Swal.fire({
    title: 'Hantar Query',
    input: 'textarea',
    inputPlaceholder: 'Nyatakan isu yang perlu diperbaiki...',
    showCancelButton: true,
    confirmButtonText: 'Hantar Query',
    cancelButtonText: 'Batal',
    confirmButtonColor: '#E3A72F',
    customClass: { confirmButton: 'btn-swal-mustard' }
  });

  if (!note || !note.trim()) return;

  Swal.fire({
    title: 'Menghantar query...',
    allowOutsideClick: false,
    didOpen: () => Swal.showLoading()
  });

  try {
    const response = await fetch(GAS_POST, {
      method: 'POST',
      body: JSON.stringify({
        action: 'updateStatus',
        token: window.PEGAWAI_TOKEN, // 🔒
        requestId,
        newStatus: 'Query',
        note: note.trim()
      })
    });

    const res = await response.json();

    if (res.success) {
      Swal.fire({
        icon: 'success',
        title: 'Query Dihantar',
        text: 'Permohonan telah dikembalikan kepada sekolah',
        confirmButtonColor: '#D4AF37'
      });
      loadApplications();
    } else {
      Swal.fire('Ralat', res.message || 'Tidak dapat menghantar query', 'error');
    }
  } catch (err) {
    Swal.fire('Ralat', 'Tidak dapat berhubung dengan server', 'error');
  }
}

/* ========================= SEMAK → SAHKAN PREMIS - STEP 1 ========================== */
async function sahkan(requestId) {
  const { value: formValues } = await Swal.fire({
    title: 'Sahkan Permohonan',
    html: `
      <div class="swal-form">
        <label>Jilid <em>*</em></label>
        <input id="sjilid" class="swal2-input" type="text" placeholder="Contoh: 1">

        <label>Bil Surat <em>*</em></label>
        <input id="sbil" class="swal2-input" type="text" placeholder="Contoh: 100/2025">

        <label>Tarikh Surat <em>*</em></label>
        <input id="starikh" class="swal2-input" type="date">
      </div>
    `,
    showCancelButton: true,
    confirmButtonText: 'Sahkan',
    cancelButtonText: 'Batal',
    confirmButtonColor: '#2F5D8A',
    customClass: { confirmButton: 'btn-swal-blue' },
    preConfirm: () => {
      const jilid = document.getElementById('sjilid').value.trim();
      const bilSurat = document.getElementById('sbil').value.trim();
      const tarikhSurat = document.getElementById('starikh').value;

      if (!jilid || !bilSurat || !tarikhSurat) {
        Swal.showValidationMessage('Semua medan diperlukan!');
        return false;
      }

      return { jilid, bilSurat, tarikhSurat };
    }
  });

  if (!formValues) return;

  Swal.fire({
    title: 'Mengemaskini status...',
    allowOutsideClick: false,
    didOpen: () => Swal.showLoading()
  });

  try {
    const response = await fetch(GAS_POST, {
      method: 'POST',
      body: JSON.stringify({
        action: 'sahkan',
        token: window.PEGAWAI_TOKEN, // 🔒
        requestId,
        jilid: formValues.jilid,
        bilSurat: formValues.bilSurat,
        tarikhSurat: formValues.tarikhSurat
      })
    });

    const res = await response.json();

    if (res.success) {
      Swal.fire({
        icon: 'success',
        title: 'Berjaya Disahkan',
        text: 'Permohonan telah dihantar ke Timbalan Pengarah',
        confirmButtonColor: '#D4AF37'
      });
      loadApplications();
    } else {
      Swal.fire('Ralat', res.message || 'Gagal mengesahkan', 'error');
    }
  } catch (err) {
    Swal.fire('Ralat', 'Tidak dapat berhubung dengan server', 'error');
  }
}
/* ========================= STEP 2: PILIH KEPUTUSAN (TERIMA/TOLAK) ========================== */
async function pilihKeputusan(requestId, jilid, bilSurat, tarikhSurat) {
  const { value: keputusan } = await Swal.fire({
    title: 'Keputusan Permohonan',
    html: `
      <div class="swal-form">
        <table class="swal-kv">
          <tr><td>Jilid</td><td>${jilid}</td></tr>
          <tr><td>Bil Surat</td><td>${bilSurat}</td></tr>
          <tr><td>Tarikh</td><td>${tarikhSurat}</td></tr>
        </table>
        <p style="font-weight:700; margin-top:12px;">Pilih tindakan:</p>
      </div>
    `,
    showDenyButton: true,
    showCancelButton: true,
    confirmButtonText: '<i class="fas fa-check"></i> Terima',
    denyButtonText: '<i class="fas fa-times"></i> Tolak',
    cancelButtonText: 'Batal',
    confirmButtonColor: '#2F6B3B',
    denyButtonColor: '#B23A2A',
    cancelButtonColor: '#5A5346',
    customClass: { confirmButton: 'btn-swal-green' }
  });

  if (keputusan === true) {
    // TERIMA - Terus ke TP (tanpa sebab)
    prosesKeputusanPegawai(requestId, 'Terima', jilid, bilSurat, tarikhSurat, '');
  } else if (keputusan === false) {
    // TOLAK - Minta sebab dulu
    mintaSebabTolak(requestId, jilid, bilSurat, tarikhSurat);
  }
}

/* ========================= STEP 3: MINTA SEBAB TOLAK (JIKA TOLAK) ========================== */
async function mintaSebabTolak(requestId, jilid, bilSurat, tarikhSurat) {
  const { value: formValues } = await Swal.fire({
    title: 'Sebab Penolakan',
    html: `
      <div class="swal-form">
        <label>Nyatakan Sebab Penolakan <em>*</em></label>
        <textarea id="sebab_tolak" class="swal2-textarea" placeholder="Nyatakan sebab penolakan dengan jelas..."
          style="min-height:120px;"></textarea>
        <small>Sebab ini akan dimasukkan dalam surat penolakan</small>
      </div>
    `,
    showCancelButton: true,
    confirmButtonText: 'Hantar ke TP',
    cancelButtonText: 'Batal',
    confirmButtonColor: '#B23A2A',
    customClass: { confirmButton: 'btn-swal-red' },
    preConfirm: () => {
      const sebabPenolakan = document.getElementById('sebab_tolak').value.trim();

      if (!sebabPenolakan) {
        Swal.showValidationMessage('Sebab penolakan diperlukan!');
        return false;
      }

      if (sebabPenolakan.length < 10) {
        Swal.showValidationMessage('Sila nyatakan sebab penolakan dengan lebih jelas (minimum 10 aksara)');
        return false;
      }

      return { sebabPenolakan };
    }
  });

  if (!formValues) return;

  // Confirm rejection
  const confirm = await Swal.fire({
    title: 'Sahkan Penolakan?',
    text: 'Permohonan ini akan ditolak dan dihantar ke TP',
    icon: 'warning',
    showCancelButton: true,
    confirmButtonText: 'Ya, Tolak',
    cancelButtonText: 'Batal',
    confirmButtonColor: '#B23A2A',
    customClass: { confirmButton: 'btn-swal-red' }
  });

  if (!confirm.isConfirmed) return;

  // Proses penolakan dengan sebab
  prosesKeputusanPegawai(requestId, 'Tolak', jilid, bilSurat, tarikhSurat, formValues.sebabPenolakan);
}

/* ========================= STEP 4: PROSES KEPUTUSAN DAN HANTAR KE TP ========================== */
async function prosesKeputusanPegawai(requestId, keputusan, jilid, bilSurat, tarikhSurat, sebabTolak) {
  Swal.fire({
    title: 'Menghantar ke Timbalan Pengarah...',
    allowOutsideClick: false,
    didOpen: () => Swal.showLoading()
  });

  try {
    const response = await fetch(GAS_POST, {
      method: 'POST',
      body: JSON.stringify({
        action: 'prosesKeputusanPegawai',
        requestId,
        keputusan,
        jilid,
        bilSurat,
        tarikhSurat,
        sebabPenolakan: sebabTolak
      })
    });

    const res = await response.json();

    if (res.success) {
      Swal.fire({
        icon: 'success',
        title: keputusan === 'Terima' ? 'Permohonan Diterima' : 'Permohonan Ditolak',
        text: 'Telah dihantar ke Timbalan Pengarah untuk kelulusan',
        confirmButtonColor: '#D4AF37'
      });
      loadApplications();
    } else {
      Swal.fire('Ralat', res.message || 'Gagal memproses', 'error');
    }
  } catch (err) {
    Swal.fire('Ralat', 'Tidak dapat berhubung dengan server', 'error');
  }
}
/* ========================= SEMAK → TOLAK (PREMIS ONLY) ========================== */
async function tolakPremis(requestId) {
  const { value: formValues } = await Swal.fire({
    title: 'Tolak Permohonan Premis',
    html: `
      <div class="swal-form">
        <label>Jilid <em>*</em></label>
        <input id="tjilid" class="swal2-input" type="text" placeholder="Contoh: 1">

        <label>Bil Surat <em>*</em></label>
        <input id="tbil" class="swal2-input" type="text" placeholder="Contoh: 100/2025">

        <label>Tarikh Surat <em>*</em></label>
        <input id="ttarikh" class="swal2-input" type="date">

        <label>Sebab Penolakan <em>*</em></label>
        <textarea id="sebab_tolak" class="swal2-textarea" placeholder="Nyatakan sebab penolakan dengan jelas..."
          style="min-height:120px;"></textarea>
        <small>Sebab ini akan dimasukkan dalam surat penolakan</small>
      </div>
    `,
    showCancelButton: true,
    confirmButtonText: 'Tolak Permohonan',
    cancelButtonText: 'Batal',
    confirmButtonColor: '#B23A2A',
    customClass: { confirmButton: 'btn-swal-red' },
    preConfirm: () => {
      const jilid = document.getElementById('tjilid').value.trim();
      const bilSurat = document.getElementById('tbil').value.trim();
      const tarikhSurat = document.getElementById('ttarikh').value;
      const sebabPenolakan = document.getElementById('sebab_tolak').value.trim();

      if (!jilid || !bilSurat || !tarikhSurat) {
        Swal.showValidationMessage('Jilid, Bil Surat dan Tarikh Surat diperlukan!');
        return false;
      }

      if (!sebabPenolakan) {
        Swal.showValidationMessage('Sebab penolakan diperlukan!');
        return false;
      }

      if (sebabPenolakan.length < 10) {
        Swal.showValidationMessage('Sila nyatakan sebab penolakan dengan lebih jelas (minimum 10 aksara)');
        return false;
      }

      return { jilid, bilSurat, tarikhSurat, sebabPenolakan };
    }
  });

  if (!formValues) return;

  // Confirm rejection
  const confirm = await Swal.fire({
    title: 'Sahkan Penolakan?',
    text: 'Permohonan ini akan ditolak dan dihantar ke TP',
    icon: 'warning',
    showCancelButton: true,
    confirmButtonText: 'Ya, Tolak',
    cancelButtonText: 'Batal',
    confirmButtonColor: '#B23A2A',
    customClass: { confirmButton: 'btn-swal-red' }
  });

  if (!confirm.isConfirmed) return;

  Swal.fire({
    title: 'Memproses penolakan...',
    allowOutsideClick: false,
    didOpen: () => Swal.showLoading()
  });

  try {
    const response = await fetch(GAS_POST, {
      method: 'POST',
      body: JSON.stringify({
        action: 'tolakPremis',
        token: window.PEGAWAI_TOKEN, // 🔒
        requestId,
        jilid: formValues.jilid,
        bilSurat: formValues.bilSurat,
        tarikhSurat: formValues.tarikhSurat,
        sebabPenolakan: formValues.sebabPenolakan
      })
    });

    const res = await response.json();

    if (res.success) {
      Swal.fire({
        icon: 'success',
        title: 'Permohonan Ditolak',
        text: 'Telah dihantar ke Timbalan Pengarah untuk kelulusan',
        confirmButtonColor: '#D4AF37'
      });
      loadApplications();
    } else {
      Swal.fire('Ralat', res.message || 'Gagal menolak permohonan', 'error');
    }
  } catch (err) {
    Swal.fire('Ralat', 'Tidak dapat berhubung dengan server', 'error');
  }
}
/* ========================= SEMAK → TOLAK AGENSI ========================== */
async function tolakAgensi(requestId) {
  const { value: formValues } = await Swal.fire({
    title: 'Tolak Permohonan Agensi',
    html: `
      <div class="swal-form">
        <label>Jilid <em>*</em></label>
        <input id="tjilid" class="swal2-input" type="text" placeholder="Contoh: 1">

        <label>Bil Surat <em>*</em></label>
        <input id="tbil" class="swal2-input" type="text" placeholder="Contoh: 100/2025">

        <label>Tarikh Surat <em>*</em></label>
        <input id="ttarikh" class="swal2-input" type="date">

        <label>Sebab Penolakan <em>*</em></label>
        <textarea id="sebab_tolak" class="swal2-textarea" placeholder="Nyatakan sebab penolakan dengan jelas..."
          style="min-height:120px;"></textarea>
        <small>Sebab ini akan dimasukkan dalam surat penolakan</small>
      </div>
    `,
    showCancelButton: true,
    confirmButtonText: 'Tolak Permohonan',
    cancelButtonText: 'Batal',
    confirmButtonColor: '#B23A2A',
    customClass: { confirmButton: 'btn-swal-red' },
    preConfirm: () => {
      const jilid = document.getElementById('tjilid').value.trim();
      const bilSurat = document.getElementById('tbil').value.trim();
      const tarikhSurat = document.getElementById('ttarikh').value;
      const sebabPenolakan = document.getElementById('sebab_tolak').value.trim();

      if (!jilid || !bilSurat || !tarikhSurat) {
        Swal.showValidationMessage('Jilid, Bil Surat dan Tarikh Surat diperlukan!');
        return false;
      }

      if (!sebabPenolakan) {
        Swal.showValidationMessage('Sebab penolakan diperlukan!');
        return false;
      }

      if (sebabPenolakan.length < 10) {
        Swal.showValidationMessage('Sila nyatakan sebab penolakan dengan lebih jelas (minimum 10 aksara)');
        return false;
      }

      return { jilid, bilSurat, tarikhSurat, sebabPenolakan };
    }
  });

  if (!formValues) return;

  const confirm = await Swal.fire({
    title: 'Sahkan Penolakan?',
    text: 'Permohonan ini akan ditolak dan dihantar ke TP',
    icon: 'warning',
    showCancelButton: true,
    confirmButtonText: 'Ya, Tolak',
    cancelButtonText: 'Batal',
    confirmButtonColor: '#B23A2A',
    customClass: { confirmButton: 'btn-swal-red' }
  });

  if (!confirm.isConfirmed) return;

  Swal.fire({
    title: 'Memproses penolakan...',
    allowOutsideClick: false,
    didOpen: () => Swal.showLoading()
  });

  try {
    const response = await fetch(GAS_POST, {
      method: 'POST',
      body: JSON.stringify({
        action: 'tolakAgensi',
        token: window.PEGAWAI_TOKEN, // 🔒
        requestId,
        jilid: formValues.jilid,
        bilSurat: formValues.bilSurat,
        tarikhSurat: formValues.tarikhSurat,
        sebabPenolakan: formValues.sebabPenolakan
      })
    });

    const res = await response.json();

    if (res.success) {
      Swal.fire({
        icon: 'success',
        title: 'Permohonan Ditolak',
        text: 'Telah dihantar ke Timbalan Pengarah untuk kelulusan',
        confirmButtonColor: '#D4AF37'
      });
      loadApplications();
    } else {
      Swal.fire('Ralat', res.message || 'Gagal menolak permohonan', 'error');
    }
  } catch (err) {
    Swal.fire('Ralat', 'Tidak dapat berhubung dengan server', 'error');
  }
}
/* ========================= LULUS / TOLAK ========================== */
async function approveLetter(requestId, action) {
  const txt = action === 'Lulus' ? 'Luluskan' : 'Tolak';
  const color = action === 'Lulus' ? '#2F6B3B' : '#B23A2A';

  const confirm = await Swal.fire({
    title: `${txt} permohonan ini?`,
    text: action === 'Lulus' ? 'Surat kelulusan akan dijana dan dihantar' : 'Surat penolakan akan dijana',
    icon: 'question',
    showCancelButton: true,
    confirmButtonText: txt,
    cancelButtonText: 'Batal',
    confirmButtonColor: color,
    customClass: { confirmButton: action === 'Lulus' ? 'btn-swal-green' : 'btn-swal-red' }
  });

  if (!confirm.isConfirmed) return;

  Swal.fire({
    title: 'Memproses kelulusan...',
    allowOutsideClick: false,
    didOpen: () => Swal.showLoading()
  });

  try {
    const response = await fetch(GAS_POST, {
      method: 'POST',
      body: JSON.stringify({
        action: 'approveLetter',
        token: window.PEGAWAI_TOKEN, // 🔒
        requestId,
        status: action
      })
    });

    const res = await response.json();

    if (res.success) {
      Swal.fire({
        icon: 'success',
        title: `Permohonan Di${action}`,
        html: `Surat telah dijana dan email telah dihantar.<br><small>Letter URL: ${res.letterUrl || 'N/A'}</small>`,
        confirmButtonColor: '#D4AF37'
      });
      loadApplications();
    } else {
      Swal.fire('Ralat', res.message || 'Gagal memproses', 'error');
    }
  } catch (err) {
    Swal.fire('Ralat', 'Tidak dapat berhubung dengan server', 'error');
  }
}

/* ========================= BULK APPROVE ========================== */
async function bulkApprove() {
  if (!currentApplications || currentApplications.length === 0) {
    Swal.fire('Tiada Data', 'Tiada permohonan untuk diluluskan', 'warning');
    return;
  }

  // Include BOTH Disahkan and Ditolak
  const approveApps = currentApplications.filter(x => {
    const status = String(x.Status || '').toLowerCase();
    return status === 'disahkan' || status === 'ditolak';
  });

  if (approveApps.length === 0) {
    Swal.fire('Tiada Permohonan', 'Tiada permohonan untuk diluluskan', 'info');
    return;
  }

  const confirm = await Swal.fire({
    title: `Lulus ${approveApps.length} permohonan?`,
    html: `Termasuk:<br>
      - Disahkan: ${approveApps.filter(x => String(x.Status).toLowerCase() === 'disahkan').length}<br>
      - Ditolak: ${approveApps.filter(x => String(x.Status).toLowerCase() === 'ditolak').length}`,
    icon: 'question',
    showCancelButton: true,
    confirmButtonText: 'Ya, Lulus Semua',
    cancelButtonText: 'Batal',
    confirmButtonColor: '#2F6B3B',
    customClass: { confirmButton: 'btn-swal-green' }
  });

  if (!confirm.isConfirmed) return;

  Swal.fire({
    title: 'Meluluskan permohonan...',
    html: 'Ini mungkin mengambil sedikit masa...',
    allowOutsideClick: false,
    didOpen: () => Swal.showLoading()
  });

  try {
    const ids = approveApps.map(x => x.RequestID);

    const response = await fetch(GAS_POST, {
      method: 'POST',
      body: JSON.stringify({
        action: 'bulkApprove',
        token: window.PEGAWAI_TOKEN, // 🔒
        requestIds: ids
      })
    });

    const res = await response.json();

    if (res.success) {
      Swal.fire({
        icon: 'success',
        title: 'Selesai!',
        html: `${res.successCount || ids.length} permohonan berjaya diluluskan`,
        confirmButtonColor: '#D4AF37'
      });
      loadApplications();
    } else {
      Swal.fire('Ralat', res.message || 'Gagal bulk approve', 'error');
    }
  } catch (err) {
    Swal.fire('Ralat', 'Tidak dapat berhubung dengan server', 'error');
  }
}
    window.sahkan = sahkan;
    window.sendQuery = sendQuery;
    window.viewApplicationDetails = viewApplicationDetails;
    window.tolakPremis = tolakPremis;
    window.tolakAgensi = tolakAgensi;
    window.approveLetter = approveLetter;
    window.bulkApprove = bulkApprove;
/* ========================= PPD DASHBOARD ========================== */
function showPpdDashboard() {
  pegawaiLoginDiv.style.display = 'none';
  
  const ppdDashboard = document.getElementById('ppd-dashboard');
  if (ppdDashboard) {
    ppdDashboard.style.display = 'block';
  }
  
  const dashboardTitle = document.getElementById('ppd-dashboard-title');
  if (dashboardTitle) {
    if (currentPpdDaerah === 'NEGERI') {
      dashboardTitle.innerHTML = 'DASHBOARD PPD NEGERI PAHANG';
    } else {
      dashboardTitle.innerHTML = 'DASHBOARD PPD — ' + currentPpdDaerah;
    }
  }
  
  loadPpdData();
  
  Swal.fire({
    icon: 'success',
    title: 'Berjaya Log Masuk',
    text: currentPpdDaerah === 'NEGERI' ? 'PPD Negeri' : 'PPD ' + currentPpdDaerah,
    toast: true,
    position: 'top-end',
    showConfirmButton: false,
    timer: 2000
  });
}

async function loadPpdData() {
  try {
    Swal.fire({
      title: 'Memuatkan data...',
      allowOutsideClick: false,
      didOpen: () => Swal.showLoading()
    });
    
    const response = await fetch(buildGET('listMaster'));
    const result = await response.json();
    
    Swal.close();
    
    if (result && result.success && result.data) {
      let data = result.data;
      
      if (currentPpdDaerah !== 'NEGERI') {
        data = data.filter(app => {
          const daerahUpper = String(app.Daerah || '').toUpperCase();
          return daerahUpper === currentPpdDaerah;
        });
      }
      
      ppdAllData = data;
      
      ppdFilters.kategori = 'Semua';
      ppdFilters.status = 'Semua';
      
      const ppdFilterKategori = document.getElementById('ppdFilterKategori');
      const ppdFilterStatus = document.getElementById('ppdFilterStatus');
      if (ppdFilterKategori) ppdFilterKategori.value = 'Semua';
      if (ppdFilterStatus) ppdFilterStatus.value = 'Semua';
      
      applyPpdFilters();
      
    } else {
      Swal.fire({
        icon: 'error',
        title: 'Ralat',
        text: 'Tidak dapat memuatkan data',
        confirmButtonColor: '#D4AF37'
      });
    }
    
  } catch (error) {
    Swal.close();
    console.error('Load PPD data error:', error);
    Swal.fire({
      icon: 'error',
      title: 'Ralat',
      text: 'Tidak dapat berhubung dengan server',
      confirmButtonColor: '#D4AF37'
    });
  }
}

function applyPpdFilters() {
  if (!ppdAllData || ppdAllData.length === 0) {
    return;
  }
  
  let filtered = ppdAllData;
  
  if (ppdFilters.kategori !== 'Semua') {
    filtered = filtered.filter(app => app.Kategori === ppdFilters.kategori);
  }
  
  if (ppdFilters.status !== 'Semua') {
    filtered = filtered.filter(app => {
      const status = String(app.Status || '').toLowerCase();
      const filterStatus = ppdFilters.status.toLowerCase();
      return status === filterStatus || 
             (filterStatus === 'tolak' && (status === 'tolak' || status === 'ditolak'));
    });
  }
  
  ppdFilteredData = filtered;
  
  displayPpdStats(filtered);
  displayPpdCategoryBreakdown(filtered);
  displayPpdApplicationsTable(filtered);
}

function displayPpdStats(data) {
  const total = data.length;
  const baru = data.filter(x => String(x.Status || '').toLowerCase() === 'baru').length;
  const query = data.filter(x => String(x.Status || '').toLowerCase() === 'query').length;
  const disahkan = data.filter(x => String(x.Status || '').toLowerCase() === 'disahkan').length;
  const lulus = data.filter(x => String(x.Status || '').toLowerCase() === 'lulus').length;
  const tolak = data.filter(x => {
    const s = String(x.Status || '').toLowerCase();
    return s === 'tolak' || s === 'ditolak';
  }).length;
  
  const statsDiv = document.getElementById('ppd-stats-cards');
  if (!statsDiv) return;
  
  const card = (value, label, color) => `
    <div class="stat-card" style="--stat-color:${color};">
      <div class="stat-num">${value}</div>
      <div class="stat-label">${label}</div>
    </div>
  `;

  statsDiv.innerHTML = `
    ${card(total, 'JUMLAH', '#1B1B1B')}
    ${card(baru, 'BARU', '#8A8170')}
    ${card(query, 'QUERY', '#E3A72F')}
    ${card(disahkan, 'DISAHKAN', '#2F5D8A')}
    ${card(lulus, 'LULUS', '#2F6B3B')}
    ${card(tolak, 'DITOLAK', '#B23A2A')}
  `;
}

function displayPpdCategoryBreakdown(data) {
  const kenamaan = data.filter(x => x.Kategori === 'Kenamaan').length;
  const agensi = data.filter(x => x.Kategori === 'Agensi').length;
  const premis = data.filter(x => x.Kategori === 'Premis').length;
  const total = data.length || 1;
  
  const categoryDiv = document.getElementById('ppd-category-breakdown');
  if (!categoryDiv) return;
  
  const createBar = (label, value, total, color) => {
    const percentage = ((value / total) * 100).toFixed(1);
    return `
      <div class="bar-row">
        <div class="bar-top">
          <span>${label}</span>
          <span>${value} (${percentage}%)</span>
        </div>
        <div class="bar-track">
          <div class="bar-fill" style="background: ${color}; width: ${percentage}%;"></div>
        </div>
      </div>
    `;
  };
  
  categoryDiv.innerHTML = `
    ${createBar('Kenamaan', kenamaan, total, '#B23A2A')}
    ${createBar('Agensi', agensi, total, '#E3A72F')}
    ${createBar('Premis', premis, total, '#1B1B1B')}
  `;
}

function displayPpdApplicationsTable(data) {
  const tableDiv = document.getElementById('ppd-applications-table');
  if (!tableDiv) return;
  
  if (data.length === 0) {
    tableDiv.innerHTML = '<p class="no-data">Tiada permohonan ditemui.</p>';
    return;
  }
  
  const sorted = data.sort((a, b) => {
    const dateA = new Date(a.TarikhHantar || 0);
    const dateB = new Date(b.TarikhHantar || 0);
    return dateB - dateA;
  });
  
  let html = '<table>';
  html += '<thead>';
  html += '<tr>';
  html += '<th>Request ID</th>';
  html += '<th>Sekolah</th>';
  html += '<th>Kategori</th>';
  html += '<th>Tarikh</th>';
  html += '<th>Status</th>';
  html += '<th>Tindakan</th>';
  html += '</tr>';
  html += '</thead>';
  html += '<tbody>';
  
  sorted.forEach(app => {
    html += '<tr>';
    html += '<td><strong>' + (app.RequestID || '-') + '</strong></td>';
    html += '<td>' + (app.NamaSekolah || '-') + '</td>';
    html += '<td>' + (app.Kategori || '-') + '</td>';
    html += '<td>' + formatDate(app.TarikhHantar) + '</td>';
    html += '<td><span class="status-badge ' + getStatusClass(app.Status) + '">' + (app.Status || 'Baru') + '</span></td>';
    html += '<td><button class="btn-table btn-view" onclick="viewApplicationDetails(\'' + app.RequestID + '\')"><i class="fas fa-eye"></i> Lihat</button></td>';
    html += '</tr>';
  });
  
  html += '</tbody>';
  html += '</table>';
  
  tableDiv.innerHTML = html;
}


}); // End safeRun('pegawai-login')
}); // End whenReady
