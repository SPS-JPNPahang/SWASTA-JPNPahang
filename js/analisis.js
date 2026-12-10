/* ===== ANALISIS.JS - DASHBOARD ANALISIS ===== */
whenReady(() => {
  
  const btnRefreshAnalysis = document.getElementById('btnRefreshAnalysis');
  
  if (btnRefreshAnalysis) {
    btnRefreshAnalysis.addEventListener('click', loadAnalysisData);
  }
  
  const btnTabAnalisis = document.querySelector('[data-tab="analisis"]');
  if (btnTabAnalisis) {
    btnTabAnalisis.addEventListener('click', () => {
      setTimeout(loadAnalysisData, 100);
    });
  }
  
  async function loadAnalysisData() {
    try {
      Swal.fire({
        title: 'Memuatkan analisis...',
        allowOutsideClick: false,
        didOpen: () => Swal.showLoading()
      });
      
      const response = await fetch(buildGET('listMaster'));
      const result = await response.json();
      
      Swal.close();
      
      if (result && result.success && result.data) {
        const data = result.data;
        
        displayStatsCards(data);
        displayCategoryBreakdown(data);
        displayDistrictBreakdown(data);
        displayStatusBreakdown(data);
        
      } else {
        Swal.fire({
          icon: 'error',
          title: 'Ralat',
          text: 'Tidak dapat memuatkan data analisis.',
          confirmButtonColor: '#D4AF37'
        });
      }
      
    } catch (error) {
      Swal.close();
      console.error('Load analysis error:', error);
      Swal.fire({
        icon: 'error',
        title: 'Ralat',
        text: 'Tidak dapat berhubung dengan server.',
        confirmButtonColor: '#D4AF37'
      });
    }
  }
  
  function displayStatsCards(data) {
    const total = data.length;
    const baru = data.filter(x => String(x.Status || '').toLowerCase() === 'baru').length;
    const query = data.filter(x => String(x.Status || '').toLowerCase() === 'query').length;
    const lulus = data.filter(x => String(x.Status || '').toLowerCase() === 'lulus').length;
    const disahkan = data.filter(x => String(x.Status || '').toLowerCase() === 'disahkan').length;
    const tolak = data.filter(x => {
      const s = String(x.Status || '').toLowerCase();
      return s === 'tolak' || s === 'ditolak';
    }).length;
    
    const statsCardsDiv = document.getElementById('statsCards');
    
    statsCardsDiv.innerHTML = `
      ${statCard(total, 'JUMLAH', '#1B1B1B')}
      ${statCard(baru, 'BARU', '#8A8170')}
      ${statCard(query, 'QUERY', '#E3A72F')}
      ${statCard(disahkan, 'DISAHKAN', '#2F5D8A')}
      ${statCard(lulus, 'LULUS', '#2F6B3B')}
      ${statCard(tolak, 'DITOLAK', '#B23A2A')}
    `;
  }

  function statCard(value, label, color) {
    return `
      <div class="stat-card" style="--stat-color:${color};">
        <div class="stat-num">${value}</div>
        <div class="stat-label">${label}</div>
      </div>
    `;
  }
  
  function displayCategoryBreakdown(data) {
    const kenamaan = data.filter(x => x.Kategori === 'Kenamaan').length;
    const agensi = data.filter(x => x.Kategori === 'Agensi').length;
    const premis = data.filter(x => x.Kategori === 'Premis').length;
    const total = data.length || 1;
    
    const categoryDiv = document.getElementById('categoryBreakdown');
    
    categoryDiv.innerHTML = `
      ${createBarChart('Kenamaan', kenamaan, total, '#B23A2A')}
      ${createBarChart('Agensi', agensi, total, '#E3A72F')}
      ${createBarChart('Premis', premis, total, '#1B1B1B')}
    `;
  }
  
  function displayDistrictBreakdown(data) {
    const districts = {};
    
    data.forEach(item => {
      const daerah = item.Daerah || 'Tidak Dinyatakan';
      districts[daerah] = (districts[daerah] || 0) + 1;
    });
    
    const sorted = Object.entries(districts).sort((a, b) => b[1] - a[1]);
    const total = data.length || 1;
    
    const districtDiv = document.getElementById('districtBreakdown');
    
    let html = '';
    const districtColors = ['#B23A2A', '#E3A72F', '#1B1B1B'];
    sorted.forEach(([daerah, count], i) => {
      html += createBarChart(daerah, count, total, districtColors[i % 3]);
    });
    
    districtDiv.innerHTML = html;
  }
  
  function displayStatusBreakdown(data) {
    const statuses = {};
    
    data.forEach(item => {
      const status = item.Status || 'Tidak Dinyatakan';
      statuses[status] = (statuses[status] || 0) + 1;
    });
    
    const total = data.length || 1;
    const statusDiv = document.getElementById('statusBreakdown');
    
    let html = '';
    Object.entries(statuses).forEach(([status, count]) => {
      const color = getStatusColor(status);
      html += createBarChart(status, count, total, color);
    });
    
    statusDiv.innerHTML = html;
  }
  
  function createBarChart(label, value, total, color) {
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
  }
  
  function getStatusColor(status) {
    const colorMap = {
      'Baru': '#8A8170',
      'Query': '#E3A72F',
      'Disahkan': '#2F5D8A',
      'Lulus': '#2F6B3B',
      'Tolak': '#B23A2A',
      'Ditolak': '#B23A2A'
    };
    return colorMap[status] || '#5A5346';
  }
  
  console.log('✅ analisis.js loaded');
});
