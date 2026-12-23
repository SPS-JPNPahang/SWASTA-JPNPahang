/* ===== SEMAK.JS - SEMAK STATUS PERMOHONAN ===== */
whenReady(() => {
  safeRun('btnSemakStatus', () => {

const btnSemakStatus = document.getElementById('btnSemakStatus');
const semakKodSekolahInput = document.getElementById('semakKodSekolah');
const semakResultDiv = document.getElementById('semakResult');

/* ========================= SEARCH HANDLER ========================= */
btnSemakStatus.addEventListener('click', async () => {
  const searchValue = semakKodSekolahInput.value.trim().toUpperCase();
  
  if (!searchValue) {
    Swal.fire({
      icon: 'warning',
      title: 'Medan Kosong',
      text: 'Sila masukkan Kod Sekolah atau Request ID',
      confirmButtonColor: '#D4AF37'
    });
    return;
  }
  
  try {
    Swal.fire({
      title: 'Mencari permohonan...',
      text: 'Sila tunggu sebentar',
      allowOutsideClick: false,
      didOpen: () => {
        Swal.showLoading();
      }
    });
        
    // SEMAK STATUS SENTIASA GUNA MASTER
    const url = buildGET('listMaster');
    const response = await fetch(url);
    const result = await response.json();
     Swal.close();
    
    if (result && result.success) {
      // Handle both single result (getRequest) and array (listBySchool)
      const allApps = Array.isArray(result.data) ? result.data : [];

    const apps = allApps.filter(app =>
      String(app.RequestID || '').toUpperCase() === searchValue ||
      String(app.KodSekolah || '').toUpperCase() === searchValue
    );

      
      if (apps.length > 0) {
        displayResults(apps);
      } else {
        semakResultDiv.innerHTML = `
          <div class="content-card no-data">
            <i class="fas fa-search" style="font-size:2.5rem; color:#B23A2A;"></i>
            <p class="mt-2">Tiada permohonan ditemui</p>
          </div>
        `;
      }
    } else {
      semakResultDiv.innerHTML = `
        <div class="content-card no-data">
          <i class="fas fa-inbox" style="font-size:2.5rem; color:#B23A2A;"></i>
          <p class="mt-2">Tiada permohonan ditemui untuk ${searchValue}</p>
        </div>
      `;
    }
    
  } catch (error) {
    console.error('Semak error:', error);
    Swal.fire({
      icon: 'error',
      title: 'Ralat',
      text: 'Tidak dapat berhubung dengan server.',
      confirmButtonColor: '#D4AF37'
    });
  }
});

/* ========================= DISPLAY RESULTS ========================= */
function displayResults(applications) {
  if (applications.length === 0) {
    semakResultDiv.innerHTML = '<p class="no-data">Tiada permohonan dijumpai.</p>';
    return;
  }

  let html = `
    <div class="result-head">
      <h3>KEPUTUSAN CARIAN</h3>
      <span class="count">${applications.length}</span>
    </div>
    <div class="result-grid">
  `;

  // ⭐ CARD LAYOUT
  applications.forEach(app => {
    const status = String(app.Status || '').toLowerCase();
    const statusInfo = getStatusInfo(app.Status);

    // Check for letter URL
    const suratUrl = app.SuratKelulusan || app.SuratURL || '';

    // Kotak tindakan (Query) atau catatan biasa
    let bodyHtml = '';

    if (status === 'query') {
      bodyHtml += `
        <div class="action-box">
          <h5><i class="fas fa-exclamation-triangle"></i> TINDAKAN DIPERLUKAN</h5>

          ${app.CatatanPegawai ? `
            <div class="note-box">
              <small>Catatan Pegawai:</small>
              ${app.CatatanPegawai}
            </div>
          ` : ''}

          <strong><i class="fas fa-arrow-right"></i> Langkah seterusnya:</strong>
          <ol>
            <li>Pergi ke tab <strong>QUERY</strong></li>
            <li>Masukkan <strong>Request ID</strong> atau <strong>Kod Sekolah</strong></li>
            <li>Muat naik dokumen yang telah dikemaskini</li>
          </ol>

          <div class="action-mail">
            <i class="fas fa-envelope"></i>
            <span>Maklumat lengkap telah dihantar ke email. Sila semak folder spam jika perlu.</span>
          </div>
        </div>
      `;
    }

    if (app.CatatanPegawai && status !== 'query') {
      bodyHtml += `
        <div class="note-box plain">
          <strong><i class="fas fa-comment-dots"></i> Catatan Pegawai:</strong>
          ${app.CatatanPegawai}
        </div>
      `;
    }

    html += `
      <div class="application-card">
        <div class="app-head">
          <div>
            <div class="app-id">${app.RequestID}</div>
            <div class="app-school">${app.NamaSekolah || 'N/A'}</div>
          </div>
          <span class="status-badge ${statusInfo.class}">
            <i class="${statusInfo.icon}"></i> ${app.Status || 'Baru'}
          </span>
        </div>

        <div class="app-meta">
          <div><small>Kategori</small><b>${app.Kategori || '-'}</b></div>
          <div><small>Tarikh Hantar</small><b>${formatDate(app.TarikhHantar)}</b></div>
          <div><small>Kod Sekolah</small><b>${app.KodSekolah || '-'}</b></div>
        </div>

        ${bodyHtml ? `<div class="app-body">${bodyHtml}</div>` : ''}

        <div class="app-actions" ${bodyHtml ? '' : 'style="padding-top:18px;"'}>
          <button onclick="viewApplication('${app.RequestID}')" class="btn-table btn-view">
            <i class="fas fa-eye"></i> LIHAT DETAIL
          </button>

          ${suratUrl && suratUrl !== '' ? `
            <a href="${suratUrl}" target="_blank" class="btn-table btn-surat">
              <i class="fas fa-file-pdf"></i> MUAT TURUN SURAT
            </a>
          ` : ''}
        </div>
      </div>
    `;
  });

  html += '</div>';
  semakResultDiv.innerHTML = html;
}

/* ========================= HELPER FUNCTIONS ========================= */
function getStatusInfo(status) {
  const statusMap = {
    'Baru': { class: 'baru', icon: 'fas fa-paper-plane' },
    'Query': { class: 'query', icon: 'fas fa-question-circle' },
    'Disahkan': { class: 'disahkan', icon: 'fas fa-check-circle' },
    'Lulus': { class: 'lulus', icon: 'fas fa-check-double' },
    'Ditolak': { class: 'tolak', icon: 'fas fa-times-circle' },
    'Tolak': { class: 'tolak', icon: 'fas fa-times-circle' }
  };
  return statusMap[status] || statusMap['Baru'];
}

function getStatusClass(status) {
  const statusMap = {
    'Baru': 'baru',
    'Query': 'query',
    'Disahkan': 'disahkan',
    'Lulus': 'lulus',
    'Ditolak': 'tolak',
    'Tolak': 'tolak'
  };
  return statusMap[status] || 'baru';
}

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

/* ========================= VIEW APPLICATION DETAILS ========================= */
window.viewApplication = async function(requestId) {
  try {
    Swal.fire({
      title: 'Memuatkan maklumat...',
      allowOutsideClick: false,
      didOpen: () => {
        Swal.showLoading();
      }
    });
    
    const url = buildGET('getRequest', { requestId: requestId });
    const response = await fetch(url);
    const result = await response.json();
    
   if (result && result.success && result.data) {
  const app = Array.isArray(result.data)
    ? result.data[0]
    : result.data;

      showApplicationDetails(app);
    } else {
      Swal.fire({
        icon: 'error',
        title: 'Ralat',
        text: 'Tidak dapat memuatkan maklumat permohonan.',
        confirmButtonColor: '#D4AF37'
      });
    }

    
  } catch (error) {
    console.error('View error:', error);
    Swal.fire({
      icon: 'error',
      title: 'Ralat',
      text: 'Tidak dapat berhubung dengan server.',
      confirmButtonColor: '#D4AF37'
    });
  }
}

function showApplicationDetails(data) {
  let html = '<div style="max-height:500px; overflow-y:auto;">';
  html += '<div class="swal-sub" style="margin-top:0;">MAKLUMAT LENGKAP</div>';
  html += '<table class="swal-kv">';

  Object.keys(data).forEach(key => {
    if (key.startsWith('File_') && data[key]) {
      html += '<tr>';
      html += '<td>' + key.replace('File_', '') + '</td>';
      html += '<td><a href="' + data[key] + '" target="_blank" class="btn-table btn-view"><i class="fas fa-external-link-alt"></i> BUKA FAIL</a></td>';
      html += '</tr>';
    } else if (data[key] && !key.includes('URL') && key !== 'SuratKelulusan') {
      html += '<tr>';
      html += '<td>' + key + '</td>';
      html += '<td>' + formatNilaiDetail(key, data[key]) + '</td>';
      html += '</tr>';
    }
  });

  html += '</table>';
  html += '</div>';

  Swal.fire({
    title: 'Request ID: ' + data.RequestID,
    html: html,
    width: '900px',
    confirmButtonColor: '#D4AF37',
    confirmButtonText: 'Tutup'
  });
}

  }); // End safeRun
}); // End whenReady



