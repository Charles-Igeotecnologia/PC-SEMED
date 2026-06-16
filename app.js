/**
 * SIGRural - Controlador Geral da Aplicação (app.js)
 * 
 * Orquestra as interações da interface do usuário, alternância de telas,
 * geolocalização por GPS, integração com dois mapas Leaflet, cliques de coleta,
 * filtros avançados, exportações completas (CSV, GeoJSON, KML, Shapefile) e
 * simulação de sincronização centralizada.
 */

document.addEventListener('DOMContentLoaded', () => {
  
  // Elementos do DOM - Navegação
  const menuItems = document.querySelectorAll('.sidebar-menu .menu-item');
  const bottomNavItems = document.querySelectorAll('.bottom-nav .bottom-nav-item');
  const viewPanels = document.querySelectorAll('.view-panel');
  const tituloTelaAtual = document.getElementById('titulo-tela-atual');
  
  // Elementos do DOM - Cadastro
  const formCadastro = document.getElementById('form-cadastro-local');
  const campoNome = document.getElementById('campo-nome');
  const campoTipo = document.getElementById('campo-tipo');
  const campoData = document.getElementById('campo-data');
  const campoCadastrador = document.getElementById('campo-cadastrador');
  const campoProjeto = document.getElementById('campo-projeto');
  const campoReferencia = document.getElementById('campo-referencia');
  const campoLatitude = document.getElementById('campo-latitude');
  const campoLongitude = document.getElementById('campo-longitude');
  const campoPluscode = document.getElementById('campo-pluscode');
  const campoObservacoes = document.getElementById('campo-observacoes');
  
  // Elementos do DOM - Geolocalização
  const btnCapturarGPS = document.getElementById('btn-capturar-gps');
  const gpsStatusIndicator = document.getElementById('gps-status-indicator');
  const gpsStatusText = document.getElementById('gps-status-text');
  const gpsAccuracyInfo = document.getElementById('gps-accuracy-info');
  const gpsAccuracyValue = document.getElementById('gps-accuracy-value');
  
  // Elementos do DOM - Tabela
  const corpoTabelaRegistros = document.getElementById('corpo-tabela-registros');
  const filtroBusca = document.getElementById('filtro-busca');
  const filtroTipo = document.getElementById('filtro-tipo');
  const btnTabelaExportarCSV = document.getElementById('btn-tabela-exportar-csv');
  
  // Elementos do DOM - Aba de Exportação
  const exportarItensContagem = document.getElementById('exportar-itens-contagem');
  const btnExportCsvAba = document.getElementById('btn-export-csv-aba');
  const btnExportGeojsonAba = document.getElementById('btn-export-geojson-aba');
  const btnExportKmlAba = document.getElementById('btn-export-kml-aba');
  const btnExportShpAba = document.getElementById('btn-export-shp-aba');
  
  // Elementos do DOM - Dashboard e Sincronização
  const metricTotal = document.getElementById('metric-total');
  const metricSincronizados = document.getElementById('metric-sincronizados');
  const metricPendentes = document.getElementById('metric-pendentes');
  const pendentesContador = document.getElementById('pendentes-contador');
  const btnSincronizar = document.getElementById('btn-sincronizar');
  const statusRedeBadge = document.getElementById('status-rede');
  const btnToggleTema = document.getElementById('btn-toggle-tema');
  
  // Elementos do DOM - Upload de Fotos
  const areaUploadFoto = document.getElementById('area-upload-foto');
  const inputUploadFoto = document.getElementById('input-upload-foto');
  const containerPreviewFoto = document.getElementById('container-preview-foto');
  const previewImgFoto = document.getElementById('preview-img-foto');
  const previewNomeFoto = document.getElementById('preview-nome-foto');
  const previewTamanhoFoto = document.getElementById('preview-tamanho-foto');
  const btnRemoverAnexoFoto = document.getElementById('btn-remover-anexo-foto');

  // Elementos do DOM - Lightbox
  const lightboxAnexo = document.getElementById('lightbox-anexo');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxCaptionTitulo = document.getElementById('lightbox-caption-titulo');
  const lightboxCaptionSub = document.getElementById('lightbox-caption-sub');
  const btnLightboxFechar = document.getElementById('btn-lightbox-fechar');
  const lightboxOverlayFechar = document.getElementById('lightbox-overlay-fechar');

  // NOVO: Elementos do DOM - Backup e Restauração Local
  const btnCriarBackupJson = document.getElementById('btn-criar-backup-json');
  const areaUploadBackup = document.getElementById('area-upload-backup');
  const inputUploadBackup = document.getElementById('input-upload-backup');
  const textoUploadBackup = document.getElementById('texto-upload-backup');

  // Estado local para Foto Anexada
  let fotoAnexada = null;

  // Estado Geral da Aplicação
  let activeTab = 'cadastro';
  let mapGeral = null;
  let markersLayer = null;
  
  // Estado do Mapa de Cadastro
  let mapaCadastro = null;
  let marcadorCadastro = null;
  
  // Estado do Mapa Downloader
  let mapaDownloader = null;
  let marcadorDownloader = null;
  
  let localCoordinates = { lat: -3.1190275, lng: -60.0217314 }; // Centro de Manaus por padrão

  // ==========================================================================
  // Funções Utilitárias de Classificação e Estilização de Marcadores
  // ==========================================================================
  
  function obterClasseTipo(tipo) {
    if (!tipo) return 'outro';
    const mapeamento = {
      'Residência': 'residencia',
      'Escola': 'escola',
      'Posto de Saúde': 'saude',
      'Igreja': 'igreja',
      'Comércio': 'comercio',
      'Porto': 'porto',
      'Ponto de Interesse': 'interesse',
      'Outro': 'outro'
    };
    return mapeamento[tipo] || 'outro';
  }

  function criarIconeRedondo(tipo, isActive = false) {
    const classeTipo = obterClasseTipo(tipo);
    const activeClass = isActive ? 'pin-cadastro-ativo pin-cadastro-pulsing' : '';
    
    return L.divIcon({
      html: `<div class="custom-map-pin pin-${classeTipo} ${activeClass}"><div class="custom-map-pin-inner"></div></div>`,
      className: 'leaflet-custom-marker-container', 
      iconSize: [30, 30],
      iconAnchor: [15, 30],
      popupAnchor: [0, -30]
    });
  }

  // ==========================================================================
  // 1. Controle de Navegação (Rotas Virtuais)
  // ==========================================================================
  
  function switchTab(targetTab) {
    activeTab = targetTab;
    
    // Atualiza classes ativas nos menus lateral e inferior
    menuItems.forEach(item => {
      if (item.dataset.target === targetTab) {
        item.classList.add('active');
      } else {
        item.classList.remove('active');
      }
    });

    bottomNavItems.forEach(item => {
      if (item.dataset.target === targetTab) {
        item.classList.add('active');
      } else {
        item.classList.remove('active');
      }
    });

    // Alterna visualização dos painéis
    viewPanels.forEach(panel => {
      const panelId = panel.id.replace('view-', '');
      if (panelId === targetTab) {
        panel.classList.add('active');
      } else {
        panel.classList.remove('active');
      }
    });

    // Atualiza o título superior e recarrega dados específicos da aba
    if (targetTab === 'cadastro') {
      tituloTelaAtual.textContent = 'Novo Endereço Rural';
      configurarDataAtualFormulario();
      inicializarMapaCadastro();
    } else if (targetTab === 'dashboard') {
      tituloTelaAtual.textContent = 'Dashboard Rural';
      atualizarDashboard();
    } else if (targetTab === 'mapa-view') {
      tituloTelaAtual.textContent = 'Mapeamento Geral';
      inicializarMapaGeral();
      recarregarMarcadoresMapaGeral();
    } else if (targetTab === 'tabela-view') {
      tituloTelaAtual.textContent = 'Banco de Registros Locais';
      recarregarTabelaRegistros();
    } else if (targetTab === 'exportar-view') {
      tituloTelaAtual.textContent = 'Geoprocessamento e Exportações';
      atualizarContadorExportador();
    } else if (targetTab === 'sobre-view') {
      tituloTelaAtual.textContent = 'Sobre o Projeto & Plus Code';
    } else if (targetTab === 'config-mapa-view') {
      tituloTelaAtual.textContent = 'Configurar Mapas Offline';
      atualizarStatusCacheMapa();
      inicializarMapaDownloader();
    }
  }

  // Event Listeners para botões de navegação
  menuItems.forEach(item => {
    item.addEventListener('click', () => switchTab(item.dataset.target));
  });

  bottomNavItems.forEach(item => {
    item.addEventListener('click', () => switchTab(item.dataset.target));
  });

  // Atalho do Cabeçalho Superior para Configurações de Mapas
  const btnConfigMapaHeader = document.getElementById('btn-config-mapa-header');
  if (btnConfigMapaHeader) {
    btnConfigMapaHeader.addEventListener('click', () => switchTab('config-mapa-view'));
  }

  // Configura a data do formulário para o momento do carregamento
  function configurarDataAtualFormulario() {
    const agora = new Date();
    agora.setMinutes(agora.getMinutes() - agora.getTimezoneOffset());
    campoData.value = agora.toISOString().slice(0, 16);
  }

  // ==========================================================================
  // 2. Modo Escuro / Claro
  // ==========================================================================
  
  function inicializarTema() {
    const temaSalvo = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', temaSalvo);
    atualizarBotaoTema(temaSalvo);
  }

  function atualizarBotaoTema(tema) {
    const svgIcon = btnToggleTema.querySelector('svg');
    const spanText = btnToggleTema.querySelector('span');
    
    if (tema === 'dark') {
      svgIcon.innerHTML = '<path d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m0-12.728l.707.707m11.314 11.314l.707.707M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14z"/>';
      spanText.textContent = 'Modo Claro';
    } else {
      svgIcon.innerHTML = '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>';
      spanText.textContent = 'Modo Escuro';
    }
  }

  btnToggleTema.addEventListener('click', () => {
    const temaAtual = document.documentElement.getAttribute('data-theme');
    const novoTema = temaAtual === 'dark' ? 'light' : 'dark';
    
    document.documentElement.setAttribute('data-theme', novoTema);
    localStorage.setItem('theme', novoTema);
    atualizarBotaoTema(novoTema);
    
    if (mapaCadastro) setTimeout(() => mapaCadastro.invalidateSize(), 100);
    if (mapGeral) setTimeout(() => mapGeral.invalidateSize(), 100);
  });

  // ==========================================================================
  // 3. Monitoramento de Rede (Online/Offline)
  // ==========================================================================
  
  function atualizarStatusRede() {
    const isOnline = navigator.onLine;
    const badgeText = statusRedeBadge.querySelector('.badge-text');
    
    if (isOnline) {
      statusRedeBadge.className = 'network-badge online';
      badgeText.textContent = 'Online';
    } else {
      statusRedeBadge.className = 'network-badge offline';
      badgeText.textContent = 'Offline';
    }
  }

  window.addEventListener('online', atualizarStatusRede);
  window.addEventListener('offline', atualizarStatusRede);

  // ==========================================================================
  // 4. Lógica de Geração de Coordenadas e Plus Code
  // ==========================================================================

  function atualizarPlusCodeAutomatico() {
    const lat = parseFloat(campoLatitude.value);
    const lng = parseFloat(campoLongitude.value);

    if (!isNaN(lat) && !isNaN(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
      const pCode = OpenLocationCode.encode(lat, lng);
      campoPluscode.value = pCode;
    } else {
      campoPluscode.value = '';
    }
  }

  function atualizarMarcadorPorInputs() {
    const lat = parseFloat(campoLatitude.value);
    const lng = parseFloat(campoLongitude.value);
    if (!isNaN(lat) && !isNaN(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
      if (mapaCadastro) {
        atualizarPosicaoMapaCadastro(lat, lng, false);
      }
    }
  }

  campoLatitude.addEventListener('input', () => {
    atualizarPlusCodeAutomatico();
    atualizarMarcadorPorInputs();
  });
  campoLongitude.addEventListener('input', () => {
    atualizarPlusCodeAutomatico();
    atualizarMarcadorPorInputs();
  });
  campoTipo.addEventListener('change', () => {
    const lat = parseFloat(campoLatitude.value);
    const lng = parseFloat(campoLongitude.value);
    if (!isNaN(lat) && !isNaN(lng) && marcadorCadastro) {
      marcadorCadastro.setIcon(criarIconeRedondo(campoTipo.value, true));
    }
  });

  btnCapturarGPS.addEventListener('click', () => {
    if (!navigator.geolocation) {
      alert('Seu dispositivo não oferece suporte para capturar localização por GPS.');
      return;
    }

    gpsStatusIndicator.className = 'gps-indicator active';
    gpsStatusText.textContent = 'Buscando satélites...';
    btnCapturarGPS.disabled = true;
    btnCapturarGPS.textContent = 'Obtendo sinal GPS...';

    const geoOptions = {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 0
    };

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        const accuracy = position.coords.accuracy;

        campoLatitude.value = lat.toFixed(7);
        campoLongitude.value = lng.toFixed(7);
        atualizarPlusCodeAutomatico();

        if (mapaCadastro) {
          atualizarPosicaoMapaCadastro(lat, lng, true);
        }

        gpsAccuracyInfo.style.display = 'block';
        gpsAccuracyValue.textContent = accuracy.toFixed(1) + ' metros';
        
        gpsStatusText.textContent = 'Localizado';
        btnCapturarGPS.disabled = false;
        btnCapturarGPS.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><circle cx="12" cy="12" r="3"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line></svg> Capturar Coordenadas GPS`;
        
        if (accuracy > 30) {
          alert(`Sinal de GPS fraco (${accuracy.toFixed(0)}m). Se possível, vá para um ambiente aberto para melhor precisão.`);
        }
      },
      (error) => {
        console.error('Erro GPS:', error);
        gpsStatusIndicator.className = 'gps-indicator inactive';
        gpsStatusText.textContent = 'Falha / Inativo';
        gpsAccuracyInfo.style.display = 'none';
        btnCapturarGPS.disabled = false;
        btnCapturarGPS.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><circle cx="12" cy="12" r="3"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line></svg> Capturar Coordenadas GPS`;
        alert('Não foi possível obter sua geolocalização. Certifique-se de ativar o GPS do aparelho.');
      },
      geoOptions
    );
  });

  // ==========================================================================
  // 5. Novo Recurso: Mapa Interativo na Aba de Cadastro
  // ==========================================================================
  
  function inicializarMapaCadastro() {
    if (mapaCadastro) {
      setTimeout(() => mapaCadastro.invalidateSize(), 50);
      return;
    }
    
    const osm = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 20, attribution: '© OpenStreetMap'
    });
    
    const googleSat = L.tileLayer('https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}', {
      maxZoom: 20, attribution: '© Google Satélite'
    });
    
    const googleHybrid = L.tileLayer('https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}', {
      maxZoom: 20, attribution: '© Google Híbrido'
    });
    
    const esriSat = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 20, attribution: '© Esri Satellite'
    });

    const esriTopo = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 20, attribution: '© Esri Topographic'
    });

    const cartoDark = L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      maxZoom: 20, attribution: '© OpenStreetMap, © CARTO'
    });

    mapaCadastro = L.map('mapa-cadastro', {
      center: [localCoordinates.lat, localCoordinates.lng],
      zoom: 12,
      layers: [googleHybrid]
    });

    const baseLayers = {
      "Google Híbrido 🛰️": googleHybrid,
      "Google Satélite 🛰️": googleSat,
      "Esri Satélite 🛰️": esriSat,
      "OpenStreetMap 🗺️": osm,
      "Esri Topográfico ⛰️": esriTopo,
      "Tema Escuro (CartoDB) 🌑": cartoDark
    };

    L.control.layers(baseLayers, null, { position: 'topright' }).addTo(mapaCadastro);

    mapaCadastro.on('click', (e) => {
      const lat = e.latlng.lat;
      const lng = e.latlng.lng;
      
      atualizarPosicaoMapaCadastro(lat, lng, false);
      
      campoLatitude.value = lat.toFixed(7);
      campoLongitude.value = lng.toFixed(7);
      
      atualizarPlusCodeAutomatico();
    });
  }

  function atualizarPosicaoMapaCadastro(lat, lng, recentralizar = false) {
    if (!mapaCadastro) return;

    const pCode = OpenLocationCode.encode(lat, lng);
    const iconeRedondo = criarIconeRedondo(campoTipo.value || 'Outro', true);

    if (marcadorCadastro) {
      marcadorCadastro.setLatLng([lat, lng]);
      marcadorCadastro.setIcon(iconeRedondo);
    } else {
      marcadorCadastro = L.marker([lat, lng], {
        icon: iconeRedondo,
        draggable: true
      }).addTo(mapaCadastro);

      marcadorCadastro.on('dragend', () => {
        const pos = marcadorCadastro.getLatLng();
        campoLatitude.value = pos.lat.toFixed(7);
        campoLongitude.value = pos.lng.toFixed(7);
        atualizarPlusCodeAutomatico();
        
        const dragCode = OpenLocationCode.encode(pos.lat, pos.lng);
        marcadorCadastro.setTooltipContent(`Plus Code: ${dragCode}`).openTooltip();
      });
    }

    marcadorCadastro.bindTooltip(`Plus Code: ${pCode}`, {
      permanent: true,
      direction: 'top',
      offset: [0, -10]
    }).openTooltip();

    if (recentralizar) {
      mapaCadastro.setView([lat, lng], 17);
    }
  }

  // ==========================================================================
  // 5B. Novo Recurso: Mapa de Pré-download Geográfico na Aba de Configurações
  // ==========================================================================
  
  function inicializarMapaDownloader() {
    if (mapaDownloader) {
      atualizarCentroMapaDownloader();
      setTimeout(() => mapaDownloader.invalidateSize(), 100);
      return;
    }
    
    const googleHybrid = L.tileLayer('https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}', {
      maxZoom: 20, attribution: '© Google Satélite Híbrido'
    });

    mapaDownloader = L.map('mapa-downloader', {
      center: [localCoordinates.lat, localCoordinates.lng],
      zoom: 13,
      layers: [googleHybrid]
    });

    // Eventos de movimento do mapa para recalcular dinamicamente os tiles
    mapaDownloader.on('moveend', calcularTilesPorAreaVisivel);
    mapaDownloader.on('zoomend', calcularTilesPorAreaVisivel);

    atualizarCentroMapaDownloader();
  }

  async function atualizarCentroMapaDownloader() {
    if (!mapaDownloader) return;
    
    let centralLat = localCoordinates.lat;
    let centralLng = localCoordinates.lng;

    // Tenta pegar as coordenadas do último local cadastrado
    try {
      const todos = await RuralStorage.listarTodos();
      if (todos && todos.length > 0) {
        const ultimo = todos[0];
        if (ultimo.latitude && ultimo.longitude) {
          centralLat = ultimo.latitude;
          centralLng = ultimo.longitude;
        }
      }
    } catch (err) {
      console.warn('Erro ao carregar centro inicial para o downloader:', err);
    }

    mapaDownloader.setView([centralLat, centralLng], 14);
    
    // Plota um marcador visual pontual apenas para referência da área
    if (marcadorDownloader) {
      marcadorDownloader.setLatLng([centralLat, centralLng]);
    } else {
      marcadorDownloader = L.marker([centralLat, centralLng], {
        icon: L.divIcon({
          html: `<div class="custom-map-pin pin-cadastro-ativo pin-cadastro-pulsing"><div class="custom-map-pin-inner"></div></div>`,
          className: 'leaflet-custom-marker-container', 
          iconSize: [30, 30],
          iconAnchor: [15, 30]
        })
      }).addTo(mapaDownloader);
    }
    
    // Calcula imediatamente após centralizar
    setTimeout(calcularTilesPorAreaVisivel, 200);
  }

  function calcularTilesPorAreaVisivel() {
    if (!mapaDownloader) return;

    const bounds = mapaDownloader.getBounds();
    const north = bounds.getNorth();
    const south = bounds.getSouth();
    const west = bounds.getWest();
    const east = bounds.getEast();

    const zooms = [12, 13, 14, 15, 16];
    let totalEstimatedTiles = 0;

    zooms.forEach(zoom => {
      const nw = latLngParaTileXY(north, west, zoom);
      const se = latLngParaTileXY(south, east, zoom);

      const minX = Math.min(nw.x, se.x);
      const maxX = Math.max(nw.x, se.x);
      const minY = Math.min(nw.y, se.y);
      const maxY = Math.max(nw.y, se.y);

      const count = (maxX - minX + 1) * (maxY - minY + 1);
      totalEstimatedTiles += count;
    });

    // Multiplica por 2 porque baixamos o Google Híbrido E o OpenStreetMap
    totalEstimatedTiles = totalEstimatedTiles * 2;

    const dlMapaEstimativaTiles = document.getElementById('dl-mapa-estimativa-tiles');
    const dlMapaStatusTamanhoBadge = document.getElementById('dl-mapa-status-tamanho-badge');
    const btnPreBaixarMapa = document.getElementById('btn-pre-baixar-mapa');

    if (dlMapaEstimativaTiles) {
      dlMapaEstimativaTiles.textContent = `${totalEstimatedTiles} tiles`;
    }

    if (dlMapaStatusTamanhoBadge) {
      // Limpa classes de status anteriores
      dlMapaStatusTamanhoBadge.className = '';
      
      if (totalEstimatedTiles <= 2000) {
        dlMapaStatusTamanhoBadge.classList.add('badge-status-safe');
        dlMapaStatusTamanhoBadge.textContent = 'Seguro (Ideal)';
        if (btnPreBaixarMapa) btnPreBaixarMapa.disabled = false;
      } else if (totalEstimatedTiles <= 4500) {
        dlMapaStatusTamanhoBadge.classList.add('badge-status-warning');
        dlMapaStatusTamanhoBadge.textContent = 'Atenção';
        if (btnPreBaixarMapa) btnPreBaixarMapa.disabled = false;
      } else {
        dlMapaStatusTamanhoBadge.classList.add('badge-status-danger');
        dlMapaStatusTamanhoBadge.textContent = 'Área Muito Grande';
        if (btnPreBaixarMapa) btnPreBaixarMapa.disabled = true;
      }
    }
  }

  // ==========================================================================
  // 6. Integração e Controle do Mapa Geral
  // ==========================================================================
  
  function inicializarMapaGeral() {
    if (mapGeral) {
      setTimeout(() => mapGeral.invalidateSize(), 50);
      return;
    }

    const osm = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 20, attribution: '© OpenStreetMap'
    });

    const googleSat = L.tileLayer('https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}', {
      maxZoom: 20, attribution: '© Google Satélite'
    });
    
    const googleHybrid = L.tileLayer('https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}', {
      maxZoom: 20, attribution: '© Google Híbrido'
    });

    const esriSat = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 20, attribution: '© Esri Satellite'
    });

    const esriTopo = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 20, attribution: '© Esri Topographic'
    });

    const cartoDark = L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      maxZoom: 20, attribution: '© OpenStreetMap, © CARTO'
    });

    mapGeral = L.map('map', {
      center: [localCoordinates.lat, localCoordinates.lng],
      zoom: 11,
      layers: [googleHybrid]
    });

    const baseLayers = {
      "Google Híbrido 🛰️": googleHybrid,
      "Google Satélite 🛰️": googleSat,
      "Esri Satélite 🛰️": esriSat,
      "OpenStreetMap 🗺️": osm,
      "Esri Topográfico ⛰️": esriTopo,
      "Tema Escuro (CartoDB) 🌑": cartoDark
    };

    L.control.layers(baseLayers, null, { position: 'topright' }).addTo(mapGeral);

    markersLayer = L.layerGroup().addTo(mapGeral);
  }

  async function recarregarMarcadoresMapaGeral() {
    if (!markersLayer) return;
    
    markersLayer.clearLayers();
    const cadastros = await RuralStorage.listarTodos();

    cadastros.forEach(c => {
      if (c.latitude && c.longitude) {
        const markerIcon = criarIconeRedondo(c.tipo, false);
        const marker = L.marker([c.latitude, c.longitude], { icon: markerIcon });
        
        let popupFotoHtml = '';
        if (c.foto && c.foto.dados) {
          popupFotoHtml = `
            <div style="margin-top:8px; margin-bottom:8px; width:100%; height:100px; border-radius:6px; overflow:hidden; border:1px solid var(--border-color); background-color:var(--bg-primary); cursor:pointer;" class="popup-foto-clique" data-id="${c.id}" title="Clique para ampliar">
              <img src="${c.foto.dados}" style="width:100%; height:100%; object-fit:cover;" alt="Foto do local">
            </div>
          `;
        }

        const popupContent = `
          <div style="font-family: var(--font-body); font-size: 0.85rem; min-width: 180px;">
            <h4 style="font-family: var(--font-display); font-size: 0.95rem; margin-bottom: 2px; color: var(--text-primary); font-weight:700;">
              ${c.nome || 'Sem Nome'}
            </h4>
            <div style="margin-bottom: 6px; border-bottom: 1px solid var(--border-color); padding-bottom: 4px;">
              <span class="badge-tipo badge-${obterClasseTipo(c.tipo)}" style="transform: scale(0.85); transform-origin: left center;">${c.tipo}</span>
            </div>
            ${popupFotoHtml}
            <p style="margin: 3px 0;"><strong>Plus Code:</strong> <span style="font-weight: 600; color: var(--color-primary); font-family: var(--font-display);">${c.plusCode}</span></p>
            <p style="margin: 3px 0;"><strong>Referência:</strong> ${c.referencia}</p>
            <p style="margin: 3px 0; font-size: 0.75rem; color: var(--text-secondary);"><strong>Cadastrador:</strong> ${c.cadastrador}</p>
            <div style="display: flex; gap: 8px; margin-top: 10px; width: 100%;">
              <button type="button" class="btn-popup-editar" data-id="${c.id}" style="width: 100%; background:var(--color-primary-light); color:var(--color-primary); border:none; padding:6px 12px; border-radius:4px; font-weight:600; cursor:pointer; font-size:0.8rem; text-align:center;">Editar Cadastro</button>
            </div>
          </div>
        `;
        
        marker.bindPopup(popupContent);
        markersLayer.addLayer(marker);
      }
    });

    mapGeral.on('popupopen', () => {
      const btnEditar = document.querySelector('.btn-popup-editar');
      if (btnEditar) {
        btnEditar.addEventListener('click', async (e) => {
          const id = e.target.dataset.id;
          mapGeral.closePopup();
          await carregarCadastroNoFormulario(id);
        });
      }

      const fotoPopup = document.querySelector('.popup-foto-clique');
      if (fotoPopup) {
        fotoPopup.addEventListener('click', async (e) => {
          const id = e.currentTarget.dataset.id;
          const registro = await RuralStorage.obterPorId(id);
          if (registro && registro.foto) {
            abrirLightbox(registro.foto.dados, registro.nome, registro.tipo, registro.cadastrador);
          }
        });
      }
    });
  }

  // ==========================================================================
  // 7. Processamento de Cadastro e Edições
  // ==========================================================================
  
  formCadastro.addEventListener('submit', async (e) => {
    e.preventDefault();

    const lat = parseFloat(campoLatitude.value);
    const lng = parseFloat(campoLongitude.value);

    if (isNaN(lat) || lat < -90 || lat > 90 || isNaN(lng) || lng < -180 || lng > 180) {
      alert('Coordenadas geográficas inválidas. A latitude deve estar entre -90 e 90 e a longitude entre -180 e 180.');
      return;
    }

    const generatedPlusCode = OpenLocationCode.encode(lat, lng);

    const dataObj = {
      nome: campoNome.value.trim(),
      tipo: campoTipo.value,
      dataCadastro: campoData.value ? new Date(campoData.value).toISOString() : new Date().toISOString(),
      cadastrador: campoCadastrador.value.trim(),
      projeto: campoProjeto.value.trim(),
      referencia: campoReferencia.value.trim(),
      latitude: lat,
      longitude: lng,
      plusCode: generatedPlusCode,
      observacoes: campoObservacoes.value.trim(),
      foto: fotoAnexada,
      sincronizado: false
    };

    const editId = formCadastro.dataset.editId;
    if (editId) {
      dataObj.id = editId;
    }

    try {
      await RuralStorage.salvar(dataObj);
      
      alert(editId ? 'Cadastro rural atualizado localmente!' : 'Endereço rural cadastrado localmente com sucesso!');
      
      limparFormulario();
      
      await atualizarContadoresInterface();
      
      switchTab('tabela-view');
    } catch (err) {
      console.error('Falha ao salvar dados:', err);
      alert('Erro técnico ao gravar dados no banco offline.');
    }
  });

  async function carregarCadastroNoFormulario(id) {
    try {
      const cadastro = await RuralStorage.obterPorId(id);
      if (!cadastro) return;

      switchTab('cadastro');

      campoNome.value = cadastro.nome || '';
      campoTipo.value = cadastro.tipo;
      
      const date = new Date(cadastro.dataCadastro);
      date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
      campoData.value = date.toISOString().slice(0, 16);

      campoCadastrador.value = cadastro.cadastrador;
      campoProjeto.value = cadastro.projeto || '';
      campoReferencia.value = cadastro.referencia;
      campoLatitude.value = cadastro.latitude;
      campoLongitude.value = cadastro.longitude;
      campoPluscode.value = cadastro.plusCode;
      campoObservacoes.value = cadastro.observacoes || '';

      removerFotoPreview(); // Limpa estado anterior
      if (cadastro.foto && cadastro.foto.dados) {
        fotoAnexada = cadastro.foto;
        previewImgFoto.src = cadastro.foto.dados;
        previewNomeFoto.textContent = cadastro.foto.nome;
        const tamanhoKB = (cadastro.foto.tamanho / 1024).toFixed(1);
        previewTamanhoFoto.textContent = `${tamanhoKB} KB (Otimizado)`;
        areaUploadFoto.style.display = 'none';
        containerPreviewFoto.style.display = 'block';
      }

      formCadastro.dataset.editId = id;
      document.querySelector('.btn-submit').textContent = 'Atualizar Cadastro';
      
      localCoordinates = { lat: cadastro.latitude, lng: cadastro.longitude };
      
      if (mapaCadastro) {
        atualizarPosicaoMapaCadastro(cadastro.latitude, cadastro.longitude, true);
      } else {
        inicializarMapaCadastro();
        setTimeout(() => {
          atualizarPosicaoMapaCadastro(cadastro.latitude, cadastro.longitude, true);
        }, 150);
      }
    } catch (err) {
      console.error('Erro ao carregar cadastro para edição:', err);
    }
  }

  function limparFormulario() {
    formCadastro.reset();
    delete formCadastro.dataset.editId;
    document.querySelector('.btn-submit').textContent = 'Salvar Cadastro';
    configurarDataAtualFormulario();
    gpsAccuracyInfo.style.display = 'none';
    removerFotoPreview();
    
    if (marcadorCadastro && mapaCadastro) {
      mapaCadastro.removeLayer(marcadorCadastro);
      marcadorCadastro = null;
    }
  }

  document.getElementById('btn-limpar-formulario').addEventListener('click', limparFormulario);

  // ==========================================================================
  // 8. Tabela de Registros, Busca
  // ==========================================================================
  
  async function recarregarTabelaRegistros() {
    const cadastros = await RuralStorage.listarTodos();
    renderizarTabela(cadastros);
  }

  function renderizarTabela(cadastros) {
    corpoTabelaRegistros.innerHTML = '';
    
    const buscaVal = filtroBusca.value.toLowerCase().trim();
    const tipoVal = filtroTipo.value;

    const dadosFiltrados = cadastros.filter(c => {
      const matchesTipo = !tipoVal || c.tipo === tipoVal;
      
      const searchString = `${c.nome || ''} ${c.cadastrador} ${c.referencia} ${c.plusCode} ${c.projeto}`.toLowerCase();
      const matchesBusca = !buscaVal || searchString.includes(buscaVal);

      return matchesTipo && matchesBusca;
    });

    if (dadosFiltrados.length === 0) {
      corpoTabelaRegistros.innerHTML = `
        <tr>
          <td colspan="7" class="empty-state">
            <div class="empty-state-icon">🔎</div>
            Nenhum endereço rural corresponde aos filtros atuais.
          </td>
        </tr>
      `;
      return;
    }

    dadosFiltrados.forEach(c => {
      const tr = document.createElement('tr');
      
      const dataFormatada = new Date(c.dataCadastro).toLocaleString('pt-BR', {
        day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'
      });

      const statusClass = c.sincronizado ? 'sync' : 'pending';
      const statusText = c.sincronizado ? 'Sincronizado' : 'Offline';
      const classeTipo = obterClasseTipo(c.tipo);

      let fotoTd = '';
      if (c.foto && c.foto.dados) {
        fotoTd = `
          <td>
            <div class="td-foto-thumbnail btn-tabela-ver-foto" data-id="${c.id}" title="Ampliar Foto">
              <img src="${c.foto.dados}" alt="Miniatura">
            </div>
          </td>
        `;
      } else {
        fotoTd = `
          <td>
            <div class="td-no-foto" title="Sem Foto">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="opacity:0.45;"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path><circle cx="12" cy="13" r="4"></circle></svg>
            </div>
          </td>
        `;
      }

      tr.innerHTML = `
        ${fotoTd}
        <td>
          <div style="font-weight:600; font-size:0.95rem; color:var(--text-primary); max-width:180px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;" title="${c.nome || 'Sem Nome'}">${c.nome || 'Sem Nome'}</div>
          <span style="font-size:0.75rem; color:var(--text-muted);">ID: ${c.id.substring(0, 8)}...</span>
        </td>
        <td>
          <span class="badge-tipo badge-${classeTipo}">${c.tipo}</span>
        </td>
        <td>
          <span class="td-pluscode">${c.plusCode}</span>
          <div style="font-size:0.75rem; color:var(--text-secondary); margin-top:4px;">Lat: ${c.latitude.toFixed(5)}, Lng: ${c.longitude.toFixed(5)}</div>
        </td>
        <td>
          <div>${dataFormatada}</div>
          <div style="font-size:0.75rem; color:var(--text-secondary); font-weight:500;">Por: ${c.cadastrador}</div>
        </td>
        <td>
          <div style="font-weight:500; font-size:0.85rem; color:var(--text-primary); max-width:200px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;" title="${c.referencia}">${c.referencia}</div>
          <div style="font-size:0.75rem; color:var(--text-muted);">${c.projeto || 'Sem projeto'}</div>
        </td>
        <td>
          <span class="status-indicator ${statusClass}">
            <span class="badge-dot" style="background-color:currentColor;"></span>
            ${statusText}
          </span>
        </td>
        <td>
          <div class="actions-cell">
            <button class="action-btn view btn-tabela-editar" data-id="${c.id}" title="Editar Cadastro">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
            </button>
            <button class="action-btn delete btn-tabela-excluir" data-id="${c.id}" title="Excluir Registro">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>
            </button>
          </div>
        </td>
      `;

      corpoTabelaRegistros.appendChild(tr);
    });

    document.querySelectorAll('.btn-tabela-editar').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = e.currentTarget.dataset.id;
        carregarCadastroNoFormulario(id);
      });
    });

    document.querySelectorAll('.btn-tabela-excluir').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const id = e.currentTarget.dataset.id;
        if (confirm('Tem certeza absoluta de que deseja remover permanentemente este cadastro localmente?')) {
          await RuralStorage.excluir(id);
          await atualizarContadoresInterface();
          await recarregarTabelaRegistros();
        }
      });
    });

    document.querySelectorAll('.btn-tabela-ver-foto').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const id = e.currentTarget.dataset.id;
        const registro = await RuralStorage.obterPorId(id);
        if (registro && registro.foto) {
          abrirLightbox(registro.foto.dados, registro.nome, registro.tipo, registro.cadastrador);
        }
      });
    });
  }

  filtroBusca.addEventListener('input', recarregarTabelaRegistros);
  filtroTipo.addEventListener('change', recarregarTabelaRegistros);

  // ==========================================================================
  // 9. NOVO RECURSO: Aba de Exportação Multiformato (CSV, GeoJSON, KML, Shapefile)
  // ==========================================================================

  async function atualizarContadorExportador() {
    const stats = await RuralStorage.obterEstatisticas();
    if (exportarItensContagem) {
      exportarItensContagem.textContent = stats.total;
    }
  }

  // Função central de geração do CSV com vírgula no separador decimal das coordenadas
  function baixarCSV(cadastros) {
    let csvContent = '\uFEFF'; // UTF-8 BOM
    const headers = ['ID', 'Nome do Local', 'Tipo de Local', 'Data de Cadastro', 'Cadastrador', 'Projeto', 'Referência', 'Latitude', 'Longitude', 'Plus Code', 'Tem Foto', 'Sincronizado', 'Observações'];
    csvContent += headers.join(';') + '\r\n';

    cadastros.forEach(c => {
      // Converte latitude e longitude de ponto para vírgula decimal
      const latFormatada = c.latitude.toString().replace('.', ',');
      const lngFormatada = c.longitude.toString().replace('.', ',');

      const row = [
        c.id,
        `"${(c.nome || 'Sem Nome').replace(/"/g, '""')}"`,
        c.tipo,
        new Date(c.dataCadastro).toLocaleString('pt-BR'),
        `"${(c.cadastrador || '').replace(/"/g, '""')}"`,
        `"${(c.projeto || '').replace(/"/g, '""')}"`,
        `"${(c.referencia || '').replace(/"/g, '""')}"`,
        latFormatada,
        lngFormatada,
        c.plusCode,
        c.foto ? 'Sim' : 'Não',
        c.sincronizado ? 'Sim' : 'Não',
        `"${(c.observacoes || '').replace(/"/g, '""')}"`
      ];
      csvContent += row.join(';');
      csvContent += '\r\n';
    });

    dispararDownloadLocal(csvContent, `edr_semed_manaus_${obterDataCompacta()}.csv`, 'text/csv;charset=utf-8;');
  }


  // Função central de geração do GeoJSON
  function baixarGeoJSON(cadastros) {
    const geojson = {
      type: "FeatureCollection",
      features: cadastros.map(c => ({
        type: "Feature",
        geometry: {
          type: "Point",
          coordinates: [c.longitude, c.latitude] // Lng, Lat padrão GeoJSON
        },
        properties: {
          id: c.id,
          nome: c.nome || 'Sem Nome',
          tipo: c.tipo,
          dataCadastro: c.dataCadastro,
          cadastrador: c.cadastrador,
          projeto: c.projeto,
          referencia: c.referencia,
          latitude_c: c.latitude.toString().replace('.', ','),   // Representação textual com vírgula
          longitude_c: c.longitude.toString().replace('.', ','), // Representação textual com vírgula
          plusCode: c.plusCode,
          foto: c.foto ? { nome: c.foto.nome, tipo: c.foto.tipo, tamanho: c.foto.tamanho, dados: c.foto.dados } : null,
          observacoes: c.observacoes,
          sincronizado: c.sincronizado
        }
      }))
    };

    const strContent = JSON.stringify(geojson, null, 2);
    dispararDownloadLocal(strContent, `edr_semed_manaus_${obterDataCompacta()}.geojson`, 'application/geo+json;charset=utf-8;');
  }

  // Função central de geração do KML
  function baixarKML(cadastros) {
    let kml = `<?xml version="1.0" encoding="UTF-8"?>\r\n`;
    kml += `<kml xmlns="http://www.opengis.net/kml/2.2">\r\n`;
    kml += `  <Document>\r\n`;
    kml += `    <name>Endereço Digital Rural - SEMED - Manaus</name>\r\n`;
    kml += `    <description>Pontos de endereçamento cadastrados pelo Endereço Digital Rural - SEMED usando Plus Code</description>\r\n`;
    
    // Estilo do Marcador
    kml += `    <Style id="ruralStyle">\r\n`;
    kml += `      <IconStyle>\r\n`;
    kml += `        <color>ffea5b3b</color>\r\n`; // Azul / Laranja
    kml += `        <scale>1.1</scale>\r\n`;
    kml += `        <Icon>\r\n`;
    kml += `          <href>http://maps.google.com/mapfiles/kml/paddle/blu-circle.png</href>\r\n`;
    kml += `        </Icon>\r\n`;
    kml += `      </IconStyle>\r\n`;
    kml += `    </Style>\r\n`;

    cadastros.forEach(c => {
      const escapedNome = (c.nome || 'Sem Nome').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      
      let kmlFoto = '';
      if (c.foto && c.foto.dados) {
        kmlFoto = `<br/><br/><img src="${c.foto.dados}" width="300" style="border-radius:6px; border:2px solid #ffffff; box-shadow:0 2px 6px rgba(0,0,0,0.3);"/><br/>`;
      }

      kml += `    <Placemark>\r\n`;
      kml += `      <name>${escapedNome} (${c.tipo})</name>\r\n`;
      kml += `      <styleUrl>#ruralStyle</styleUrl>\r\n`;
      kml += `      <description><![CDATA[\r\n`;
      kml += `        <p><strong>Nome:</strong> ${c.nome || 'Sem Nome'}</p>\r\n`;
      kml += `        <p><strong>Tipo:</strong> ${c.tipo}</p>\r\n`;
      kml += `        <p><strong>Plus Code:</strong> ${c.plusCode}</p>\r\n`;
      kml += `        <p><strong>Referência:</strong> ${c.referencia}</p>\r\n`;
      kml += `        <p><strong>Coordenadas:</strong> ${c.latitude.toString().replace('.', ',')}, ${c.longitude.toString().replace('.', ',')}</p>\r\n`;
      kml += `        <p><strong>Cadastrador:</strong> ${c.cadastrador}</p>\r\n`;
      kml += `        <p><strong>Projeto:</strong> ${c.projeto || 'Nenhum'}</p>\r\n`;
      kml += `        <p><strong>Observações:</strong> ${c.observacoes || 'Nenhuma'}</p>\r\n`;
      kml += `        ${kmlFoto}\r\n`;
      kml += `      ]]></description>\r\n`;
      kml += `      <Point>\r\n`;
      kml += `        <coordinates>${c.longitude},${c.latitude},0</coordinates>\r\n`;
      kml += `      </Point>\r\n`;
      kml += `    </Placemark>\r\n`;
    });
    
    kml += `  </Document>\r\n`;
    kml += `</kml>\r\n`;

    dispararDownloadLocal(kml, `edr_semed_manaus_${obterDataCompacta()}.kml`, 'application/vnd.google-earth.kml+xml;charset=utf-8;');
  }

  // Geração de Shapefile 100% Offline via shpwrite & download em ZIP!
  function baixarShapefile(cadastros) {
    if (typeof shpwrite === 'undefined') {
      alert('A biblioteca de exportação do Shapefile está sendo carregada ou você está offline sem cache prévio do arquivo shpwrite.js.');
      return;
    }

    // Estrutura um GeoJSON limpo e com propriedades curtas (máximo 10 caracteres para DBF do Shapefile!)
    const geojson = {
      type: "FeatureCollection",
      features: cadastros.map(c => ({
        type: "Feature",
        geometry: {
          type: "Point",
          coordinates: [c.longitude, c.latitude]
        },
        properties: {
          id: c.id.substring(0, 8),     // ID curto
          nome: (c.nome || 'Sem Nome').substring(0, 50), // Nome do Local
          tipo: c.tipo,                 // Tipo de Local
          data: c.dataCadastro.slice(0, 10), // Data compactada YYYY-MM-DD
          agente: c.cadastrador,        // Cadastrador
          proj: c.projeto || '',        // Projeto
          ref: c.referencia,            // Ponto de Referência
          lat_c: c.latitude.toString().replace('.', ','),   // Latitude em formato texto com vírgula para DBF
          lng_c: c.longitude.toString().replace('.', ','),  // Longitude em formato texto com vírgula para DBF
          plus: c.plusCode,             // Plus Code
          foto: c.foto ? 'Sim' : 'Não', // Se tem foto
          obs: c.observacoes || ''      // Observações
        }
      }))
    };

    try {
      // Para garantir máxima compatibilidade com as versões síncronas antigas e assíncronas novas do shp-write
      // que dependem de JSZip 3.0+ no navegador, geramos o zip e disparamos o download de forma controlada.
      const zipResult = shpwrite.zip(geojson, {
        outputType: 'blob',
        folder: 'edr_semed_manaus_shp',
        types: {
          point: 'pontos_edr_semed_manaus'
        }
      });

      if (zipResult && typeof zipResult.then === 'function') {
        // Suporte assíncrono (JSZip moderno / Promises)
        zipResult.then(function(zipBlob) {
          dispararDownloadLocal(zipBlob, `edr_semed_manaus_${obterDataCompacta()}.zip`, 'application/zip');
        }).catch(function(err) {
          console.error('Erro assíncrono ao gerar Shapefile:', err);
          alert('Houve um erro técnico ao compactar os dados do Shapefile (Promise).');
        });
      } else {
        // Suporte síncrono (legado)
        dispararDownloadLocal(zipResult, `edr_semed_manaus_${obterDataCompacta()}.zip`, 'application/zip');
      }
    } catch (err) {
      console.error('Erro ao gerar Shapefile:', err);
      alert('Houve um erro técnico ao empacotar os arquivos binários do Shapefile. Tente usar o GeoJSON ou KML como alternativa direta.');
    }
  }

  // Utilitários de download local cliente-side
  function dispararDownloadLocal(content, filename, contentType) {
    // Se o conteúdo já for um Blob, usamos ele diretamente. Caso contrário, criamos um novo Blob
    const blob = content instanceof Blob ? content : new Blob([content], { type: contentType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  function obterDataCompacta() {
    return new Date().toISOString().slice(0, 10).replace(/-/g, '');
  }

  // Acopladores de Eventos dos botões de exportações da aba
  btnExportCsvAba.addEventListener('click', async () => {
    const cadastros = await RuralStorage.listarTodos();
    if (cadastros.length === 0) return alert('Nenhum dado cadastrado para exportar.');
    baixarCSV(cadastros);
  });

  btnExportGeojsonAba.addEventListener('click', async () => {
    const cadastros = await RuralStorage.listarTodos();
    if (cadastros.length === 0) return alert('Nenhum dado cadastrado para exportar.');
    baixarGeoJSON(cadastros);
  });

  btnExportKmlAba.addEventListener('click', async () => {
    const cadastros = await RuralStorage.listarTodos();
    if (cadastros.length === 0) return alert('Nenhum cadastrado disponível para exportar.');
    baixarKML(cadastros);
  });

  btnExportShpAba.addEventListener('click', async () => {
    const cadastros = await RuralStorage.listarTodos();
    if (cadastros.length === 0) return alert('Nenhum cadastro gravado para exportar.');
    baixarShapefile(cadastros);
  });

  // Também liga o botão "Exportar CSV" da tabela convencional
  if (btnTabelaExportarCSV) {
    btnTabelaExportarCSV.addEventListener('click', async () => {
      const cadastros = await RuralStorage.listarTodos();
      if (cadastros.length === 0) return alert('Nenhum registro para exportar.');
      baixarCSV(cadastros);
    });
  }

  // ==========================================================================
  // 10. Dashboard - Métricas & Gráficos
  // ==========================================================================
  
  async function atualizarDashboard() {
    const cadastros = await RuralStorage.listarTodos();
    const stats = await RuralStorage.obterEstatisticas();

    metricTotal.textContent = stats.total;
    metricSincronizados.textContent = stats.sincronizados;
    metricPendentes.textContent = stats.pendentes;

    renderizarGraficoTipos(cadastros);
    renderizarUltimosCadastros(cadastros);
  }

  function renderizarGraficoTipos(cadastros) {
    const graficoContainer = document.getElementById('distribuicao-tipos-grafico');
    
    if (cadastros.length === 0) {
      graficoContainer.innerHTML = `<div class="empty-state">Sem dados de tipos de local cadastrados.</div>`;
      return;
    }

    const contagemTipos = {};
    cadastros.forEach(c => {
      contagemTipos[c.tipo] = (contagemTipos[c.tipo] || 0) + 1;
    });

    const ordenados = Object.entries(contagemTipos).sort((a, b) => b[1] - a[1]);
    const maxVal = ordenados[0][1];

    graficoContainer.innerHTML = '';
    
    ordenados.forEach(([tipo, quantidade]) => {
      const pct = (quantidade / maxVal) * 100;
      
      const barRow = document.createElement('div');
      barRow.className = 'bar-row';
      barRow.innerHTML = `
        <div class="bar-label" title="${tipo}">${tipo}</div>
        <div class="bar-wrapper">
          <div class="bar-fill" style="width: 0%"></div>
        </div>
        <div class="bar-value">${quantidade}</div>
      `;
      
      graficoContainer.appendChild(barRow);
      
      setTimeout(() => {
        const fill = barRow.querySelector('.bar-fill');
        if (fill) fill.style.width = pct + '%';
      }, 50);
    });
  }

  function renderizarUltimosCadastros(cadastros) {
    const listaRecentes = document.getElementById('lista-recentes');
    
    if (cadastros.length === 0) {
      listaRecentes.innerHTML = `<div class="empty-state">Nenhum cadastro recente realizado.</div>`;
      return;
    }

    const recentes = cadastros.slice(0, 4);
    
    listaRecentes.innerHTML = '';
    
    recentes.forEach(c => {
      const div = document.createElement('div');
      div.className = 'recent-item';
      div.innerHTML = `
        <div class="recent-item-info">
          <h4>${c.tipo}</h4>
          <p title="${c.referencia}">${c.referencia.substring(0, 30)}${c.referencia.length > 30 ? '...' : ''}</p>
        </div>
        <span class="recent-item-pluscode">${c.plusCode}</span>
      `;
      listaRecentes.appendChild(div);
    });
  }

  // ==========================================================================
  // 11. Sincronização Online Simulada
  // ==========================================================================
  
  async function atualizarContadoresInterface() {
    const stats = await RuralStorage.obterEstatisticas();
    pendentesContador.textContent = stats.pendentes;
    
    if (stats.pendentes === 0) {
      btnSincronizar.style.opacity = '0.6';
      btnSincronizar.title = 'Todos os registros sincronizados';
    } else {
      btnSincronizar.style.opacity = '1';
      btnSincronizar.title = `Sincronizar ${stats.pendentes} cadastros pendentes`;
    }
  }

  btnSincronizar.addEventListener('click', async () => {
    const stats = await RuralStorage.obterEstatisticas();
    
    if (stats.pendentes === 0) {
      alert('Nenhum cadastro rural pendente de sincronização no momento. Tudo atualizado!');
      return;
    }

    if (!navigator.onLine) {
      alert('A sincronização requer conexão ativa com a internet. Verifique sua rede e tente novamente.');
      return;
    }

    btnSincronizar.classList.add('syncing');
    btnSincronizar.querySelector('span').textContent = 'Sincronizando...';
    btnSincronizar.disabled = true;

    try {
      await new Promise(resolve => setTimeout(resolve, 2000));

      const todos = await RuralStorage.listarTodos();
      const pendentesIds = todos.filter(c => !c.sincronizado).map(c => c.id);

      await RuralStorage.marcarComoSincronizados(pendentesIds);

      alert(`Sucesso! ${pendentesIds.length} endereços rurais foram transmitidos e sincronizados com a base centralizada de Manaus.`);
      
      await atualizarContadoresInterface();
      if (activeTab === 'dashboard') {
        atualizarDashboard();
      } else if (activeTab === 'tabela-view') {
        recarregarTabelaRegistros();
      }
    } catch (err) {
      console.error('Falha de sincronização:', err);
      alert('Erro técnico na transmissão dos dados para o servidor central.');
    } finally {
      btnSincronizar.classList.remove('syncing');
      btnSincronizar.querySelector('span').textContent = 'Sincronizar';
      btnSincronizar.disabled = false;
    }
  });

  // ==========================================================================
  // Funções Otimizadoras, Handlers de Upload e Lógica de Lightbox (Offline)
  // ==========================================================================
  
  function otimizarERedimensionarImagem(file) {
    return new Promise((resolve, reject) => {
      if (!file.type.startsWith('image/')) {
        return reject(new Error('O arquivo selecionado não é uma foto ou imagem válida.'));
      }

      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target.result;
        img.onload = () => {
          const maxDim = 800; // Resolução otimizada para campo rural
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > maxDim) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            }
          } else {
            if (height > maxDim) {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }

          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);

          // Comprime offline para JPEG com qualidade balanceada
          const base64Data = canvas.toDataURL('image/jpeg', 0.75);
          
          // Calcula o tamanho estimado do base64 em bytes
          const tamanhoBytes = Math.round((base64Data.length * 3) / 4);

          resolve({
            dados: base64Data,
            nome: file.name,
            tipo: 'image/jpeg',
            tamanho: tamanhoBytes
          });
        };
        img.onerror = () => reject(new Error('Falha ao processar arquivo gráfico.'));
      };
      reader.onerror = () => reject(new Error('Falha ao ler o arquivo local.'));
    });
  }

  // Event Listeners de drag over e clicks da zona de fotos
  areaUploadFoto.addEventListener('click', () => inputUploadFoto.click());

  inputUploadFoto.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (file) {
      await processarEExibirFoto(file);
    }
  });

  areaUploadFoto.addEventListener('dragover', (e) => {
    e.preventDefault();
    areaUploadFoto.classList.add('dragover');
  });

  areaUploadFoto.addEventListener('dragleave', () => {
    areaUploadFoto.classList.remove('dragover');
  });

  areaUploadFoto.addEventListener('drop', async (e) => {
    e.preventDefault();
    areaUploadFoto.classList.remove('dragover');
    const file = e.dataTransfer.files[0];
    if (file) {
      await processarEExibirFoto(file);
    }
  });

  btnRemoverAnexoFoto.addEventListener('click', (e) => {
    e.stopPropagation(); // Impede de ativar clique na zona ao excluir
    removerFotoPreview();
  });

  async function processarEExibirFoto(file) {
    try {
      areaUploadFoto.querySelector('span').innerHTML = 'Processando e otimizando imagem...';
      
      const fotoOtimizada = await otimizarERedimensionarImagem(file);
      fotoAnexada = fotoOtimizada;

      previewImgFoto.src = fotoOtimizada.dados;
      previewNomeFoto.textContent = fotoOtimizada.nome;
      
      const tamanhoKB = (fotoOtimizada.tamanho / 1024).toFixed(1);
      previewTamanhoFoto.textContent = `${tamanhoKB} KB (Otimizado para o IndexedDB)`;

      areaUploadFoto.style.display = 'none';
      containerPreviewFoto.style.display = 'block';
    } catch (err) {
      console.error('Erro no upload de foto:', err);
      alert(err.message || 'Erro ao processar imagem.');
      areaUploadFoto.querySelector('span').innerHTML = 'Arraste uma foto aqui ou <strong>clique para selecionar</strong>';
    }
  }

  function removerFotoPreview() {
    fotoAnexada = null;
    inputUploadFoto.value = '';
    previewImgFoto.src = '';
    areaUploadFoto.style.display = 'flex';
    areaUploadFoto.querySelector('span').innerHTML = 'Arraste uma foto aqui ou <strong>clique para selecionar</strong>';
    containerPreviewFoto.style.display = 'none';
  }

  // Controle de Lightbox em Modal Glassmorphic
  function abrirLightbox(src, titulo, tipo, cadastrador) {
    lightboxImg.src = src;
    lightboxCaptionTitulo.textContent = titulo || 'Sem Nome';
    lightboxCaptionSub.textContent = `${tipo} | Cadastrado por: ${cadastrador || 'Desconhecido'}`;
    lightboxAnexo.style.display = 'flex';
  }

  function fecharLightbox() {
    lightboxAnexo.style.display = 'none';
    lightboxImg.src = '';
  }

  btnLightboxFechar.addEventListener('click', fecharLightbox);
  lightboxOverlayFechar.addEventListener('click', fecharLightbox);

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') fecharLightbox();
  });





  // ==========================================================================
  // 11.3. Lógica de Backup e Restauração local (.JSON)
  // ==========================================================================

  // Criar Backup JSON
  btnCriarBackupJson.addEventListener('click', async () => {
    try {
      const cadastros = await RuralStorage.listarTodos();
      if (cadastros.length === 0) {
        alert('Não há cadastros locais no banco de dados para exportar backup.');
        return;
      }

      const backupObj = {
        app: "Endereço Digital Rural - SEMED",
        versaoBackup: "1.0",
        dataCriacao: new Date().toISOString(),
        totalRegistros: cadastros.length,
        dados: cadastros
      };

      const jsonStr = JSON.stringify(backupObj, null, 2);
      dispararDownloadLocal(jsonStr, `edr_backup_${obterDataCompacta()}.json`, 'application/json');
    } catch (err) {
      console.error('Erro ao gerar backup:', err);
      alert('Erro técnico ao compilar arquivo de backup.');
    }
  });

  // Eventos de Restauração de Backup JSON
  areaUploadBackup.addEventListener('click', () => inputUploadBackup.click());

  inputUploadBackup.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (file) {
      await processarBackupJson(file);
    }
  });

  areaUploadBackup.addEventListener('dragover', (e) => {
    e.preventDefault();
    areaUploadBackup.classList.add('dragover');
  });

  areaUploadBackup.addEventListener('dragleave', () => {
    areaUploadBackup.classList.remove('dragover');
  });

  areaUploadBackup.addEventListener('drop', async (e) => {
    e.preventDefault();
    areaUploadBackup.classList.remove('dragover');
    const file = e.dataTransfer.files[0];
    if (file) {
      await processarBackupJson(file);
    }
  });

  async function processarBackupJson(file) {
    if (!file.name.endsWith('.json')) {
      alert('Por favor, carregue apenas arquivos de backup no formato .JSON.');
      return;
    }

    textoUploadBackup.textContent = 'Lendo e validando arquivo...';

    const reader = new FileReader();
    reader.readAsText(file);
    reader.onload = async (e) => {
      try {
        const backupObj = JSON.parse(e.target.result);
        
        // Validação de integridade aceitando marca antiga e nova para compatibilidade retroativa sênior!
        const isValidApp = backupObj.app === "SIGRural Manaus" || backupObj.app === "Endereço Digital Rural - SEMED";
        if (!isValidApp || !Array.isArray(backupObj.dados)) {
          alert('Arquivo de backup inválido ou incompatível com o Endereço Digital Rural - SEMED.');
          textoUploadBackup.textContent = 'Clique para importar Backup';
          return;
        }

        const registros = backupObj.dados;
        if (registros.length === 0) {
          alert('O arquivo de backup selecionado está vazio e não contém cadastros.');
          textoUploadBackup.textContent = 'Clique para importar Backup';
          return;
        }

        if (confirm(`Deseja importar e mesclar ${registros.length} cadastros de endereçamento deste backup com os seus registros locais atuais?`)) {
          textoUploadBackup.textContent = 'Gravando registros offline...';
          
          let importadosCount = 0;
          for (const item of registros) {
            // Garante campos cruciais antes de salvar para evitar sujeira no IndexedDB
            if (item.id && item.plusCode && item.latitude && item.longitude) {
              await RuralStorage.salvar(item);
              importadosCount++;
            }
          }

          alert(`Sucesso! ${importadosCount} cadastros rurais foram importados/mesclados no banco de dados IndexedDB com êxito!`);
          
          await atualizarContadoresInterface();
          await recarregarTabelaRegistros();
          if (mapGeral) recarregarMarcadoresMapaGeral();
          atualizarContadorExportador();
        }

        textoUploadBackup.textContent = 'Clique para importar Backup';
        inputUploadBackup.value = '';

      } catch (err) {
        console.error('Erro ao ler JSON de backup:', err);
        alert('Não foi possível ler o arquivo JSON. Certifique-se de que ele está bem estruturado e não corrompido.');
        textoUploadBackup.textContent = 'Clique para importar Backup';
      }
    };
    reader.onerror = () => {
      alert('Falha ao ler arquivo local.');
      textoUploadBackup.textContent = 'Clique para importar Backup';
    };
  }

  // ==========================================================================
  // 11. Central de Gerenciamento de Mapas Offline & Armazenamento (Map Cache)
  // ==========================================================================
  const MAP_CACHE_NAME = 'sigrural-map-tiles';
  
  // Elementos do DOM do Gerenciamento de Mapas
  const chkCacheAutomatico = document.getElementById('chk-cache-automatico');
  const btnLimparCacheMapa = document.getElementById('btn-limpar-cache-mapa');
  const cacheTilesCount = document.getElementById('cache-tiles-count');
  const cacheTilesSize = document.getElementById('cache-tiles-size');
  
  const storageCircleFill = document.getElementById('storage-circle-fill');
  const storagePercentTxt = document.getElementById('storage-percent-txt');
  const storageBarProgress = document.getElementById('storage-bar-progress');
  const storageUsedVal = document.getElementById('storage-used-val');
  const storageQuotaVal = document.getElementById('storage-quota-val');
  
  const btnDlIrGps = document.getElementById('btn-dl-ir-gps');
  const btnDlIrUltimo = document.getElementById('btn-dl-ir-ultimo');
  const dlProgressBox = document.getElementById('dl-progress-box');
  const dlProgressStatus = document.getElementById('dl-progress-status');
  const dlProgressPercent = document.getElementById('dl-progress-percent');
  const dlProgressBarFill = document.getElementById('dl-progress-bar-fill');
  const btnPreBaixarMapa = document.getElementById('btn-pre-baixar-mapa');

  // Inicializa preferências salvas
  if (chkCacheAutomatico) {
    const prefCacheAuto = localStorage.getItem('pref_mapa_cache_auto') !== 'false';
    chkCacheAutomatico.checked = prefCacheAuto;
    
    // Sincroniza com o Service Worker na inicialização
    setTimeout(() => comunicarServiceWorkerAutoCache(prefCacheAuto), 1000);
    
    chkCacheAutomatico.addEventListener('change', (e) => {
      const isChecked = e.target.checked;
      localStorage.setItem('pref_mapa_cache_auto', isChecked);
      comunicarServiceWorkerAutoCache(isChecked);
    });
  }

  // Notifica o Service Worker do estado da chave
  function comunicarServiceWorkerAutoCache(active) {
    if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
      navigator.serviceWorker.controller.postMessage({
        type: 'SET_AUTO_CACHE',
        value: active
      });
    }
  }

  // Vincula ações rápidas de posicionamento do Downloader
  if (btnDlIrGps) {
    btnDlIrGps.addEventListener('click', () => {
      if (!navigator.geolocation) {
        alert('Seu dispositivo não oferece suporte para capturar localização por GPS.');
        return;
      }
      
      btnDlIrGps.disabled = true;
      btnDlIrGps.innerHTML = `Acessando...`;
      
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const lat = position.coords.latitude;
          const lng = position.coords.longitude;
          if (mapaDownloader) {
            mapaDownloader.setView([lat, lng], 14);
            if (marcadorDownloader) {
              marcadorDownloader.setLatLng([lat, lng]);
            }
            calcularTilesPorAreaVisivel();
          }
          btnDlIrGps.disabled = false;
          btnDlIrGps.innerHTML = `
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><circle cx="12" cy="12" r="3"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></svg>
            GPS
          `;
        },
        (error) => {
          console.error(error);
          alert('Não foi possível obter sua localização via GPS.');
          btnDlIrGps.disabled = false;
          btnDlIrGps.innerHTML = `
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><circle cx="12" cy="12" r="3"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></svg>
            GPS
          `;
        },
        { enableHighAccuracy: true, timeout: 8000 }
      );
    });
  }

  if (btnDlIrUltimo) {
    btnDlIrUltimo.addEventListener('click', async () => {
      try {
        const todos = await RuralStorage.listarTodos();
        if (todos && todos.length > 0) {
          const ultimo = todos[0];
          if (ultimo.latitude && ultimo.longitude && mapaDownloader) {
            mapaDownloader.setView([ultimo.latitude, ultimo.longitude], 14);
            if (marcadorDownloader) {
              marcadorDownloader.setLatLng([ultimo.latitude, ultimo.longitude]);
            }
            calcularTilesPorAreaVisivel();
          } else {
            alert('Nenhum cadastro válido com coordenadas encontrado.');
          }
        } else {
          alert('Nenhum registro local cadastrado ainda.');
        }
      } catch (err) {
        console.error(err);
        alert('Erro ao buscar o último cadastro.');
      }
    });
  }

  // Atualiza as estatísticas reais de Armazenamento e Caches de Mapas
  async function atualizarStatusCacheMapa() {
    if (!cacheTilesCount) return;

    // 1. Contagem e Tamanho dos Tiles no Cache Storage
    try {
      if ('caches' in window) {
        const cache = await caches.open(MAP_CACHE_NAME);
        const keys = await cache.keys();
        const totalTiles = keys.length;
        
        // Estimativa aproximada de tamanho (tiles costumam ter média de 25KB)
        const totalSizeMB = (totalTiles * 25) / 1024;
        
        cacheTilesCount.textContent = `${totalTiles} tiles`;
        cacheTilesSize.textContent = `${totalSizeMB.toFixed(2)} MB`;
      } else {
        cacheTilesCount.textContent = 'Não suportado';
        cacheTilesSize.textContent = '0.00 MB';
      }
    } catch (err) {
      console.error('Erro ao ler cache de mapas:', err);
    }

    // 2. Cota de Armazenamento do Dispositivo (Web Storage Estimate API)
    try {
      if (navigator.storage && navigator.storage.estimate) {
        const estimate = await navigator.storage.estimate();
        const usedMB = estimate.usage / (1024 * 1024);
        const quotaMB = estimate.quota / (1024 * 1024);
        const percent = Math.min(Math.round((estimate.usage / estimate.quota) * 100) || 0, 100);

        if (storageCircleFill) {
          // Dasharray do círculo SVG (Dasharray de 2 * PI * R ~100 para R=15.91)5
          storageCircleFill.style.strokeDasharray = `${percent}, 100`;
        }
        if (storagePercentTxt) storagePercentTxt.textContent = `${percent}%`;
        if (storageBarProgress) storageBarProgress.style.width = `${percent}%`;
        if (storageUsedVal) storageUsedVal.textContent = `${usedMB.toFixed(1)} MB`;
        if (storageQuotaVal) storageQuotaVal.textContent = `${quotaMB.toFixed(0)} MB`;
      } else {
        if (storagePercentTxt) storagePercentTxt.textContent = 'N/D';
        if (storageUsedVal) storageUsedVal.textContent = 'N/D';
        if (storageQuotaVal) storageQuotaVal.textContent = 'N/D';
      }
    } catch (err) {
      console.error('Erro ao ler estatísticas de armazenamento:', err);
    }
  }

  // Event Listener para Limpar o Cache
  if (btnLimparCacheMapa) {
    btnLimparCacheMapa.addEventListener('click', async () => {
      const confirmar = confirm('Deseja realmente limpar TODO o cache offline de imagens de mapas? Você precisará de conexão à internet para visualizá-los novamente.');
      if (!confirmar) return;

      try {
        if ('caches' in window) {
          const deletado = await caches.delete(MAP_CACHE_NAME);
          if (deletado) {
            alert('Cache de mapas esvaziado com sucesso!');
          } else {
            alert('O cache de mapas já estava vazio ou não existia.');
          }
          atualizarStatusCacheMapa();
        }
      } catch (err) {
        alert('Erro ao limpar cache de mapas: ' + err.message);
      }
    });
  }

  // ==========================================================================
  // MOTOR DE CÁLCULO E DOWNLOAD DE TILES EM LOTE (OFFLINE MAP DOWNLOADER)
  // ==========================================================================
  
  // Conversão de Lat/Lng para X/Y do grid do OpenStreetMap/Google Maps
  function latLngParaTileXY(lat, lng, zoom) {
    const x = Math.floor(((lng + 180) / 360) * Math.pow(2, zoom));
    const y = Math.floor(
      ((1 - Math.log(Math.tan((lat * Math.PI) / 180) + 1 / Math.cos((lat * Math.PI) / 180)) / Math.PI) / 2) *
        Math.pow(2, zoom)
    );
    return { x, y };
  }

  // Inicia o processo de pré-carregamento dinâmico
  if (btnPreBaixarMapa) {
    btnPreBaixarMapa.addEventListener('click', async () => {
      if (!navigator.onLine) {
        alert('Você precisa estar ONLINE para pré-carregar novas áreas de mapas de satélite!');
        return;
      }

      if (!mapaDownloader) {
        alert('O mapa downloader não está inicializado.');
        return;
      }

      const bounds = mapaDownloader.getBounds();
      const north = bounds.getNorth();
      const south = bounds.getSouth();
      const west = bounds.getWest();
      const east = bounds.getEast();

      // 2. Calcula os tiles necessários nos zooms de trabalho (12 a 16)
      const zooms = [12, 13, 14, 15, 16];
      const urlsParaBaixar = [];

      zooms.forEach(zoom => {
        const noroeste = latLngParaTileXY(north, west, zoom);
        const sudeste = latLngParaTileXY(south, east, zoom);

        const minX = Math.min(noroeste.x, sudeste.x);
        const maxX = Math.max(noroeste.x, sudeste.x);
        const minY = Math.min(noroeste.y, sudeste.y);
        const maxY = Math.max(noroeste.y, sudeste.y);

        for (let x = minX; x <= maxX; x++) {
          for (let y = minY; y <= maxY; y++) {
            // Google Híbrido (lyrs=y)
            urlsParaBaixar.push({
              url: `https://mt1.google.com/vt/lyrs=y&x=${x}&y=${y}&z=${zoom}`,
              cacheKey: `https://mt1.google.com/vt/lyrs=y&x=${x}&y=${y}&z=${zoom}`
            });
            // OpenStreetMap Base (opcional, incluímos para manter as bases offline)
            urlsParaBaixar.push({
              url: `https://tile.openstreetmap.org/${zoom}/${x}/${y}.png`,
              cacheKey: `https://tile.openstreetmap.org/${zoom}/${x}/${y}.png`
            });
          }
        }
      });

      const totalUrls = urlsParaBaixar.length;
      if (totalUrls === 0) {
        alert('Nenhum bloco de mapa encontrado para a área visível atual.');
        return;
      }

      // Se exceder a quota, barramos
      if (totalUrls > 4500) {
        alert(`A área enquadrada é excessivamente grande (${totalUrls} tiles). Por favor, aproxime o mapa (zoom in) para salvar uma área menor e proteger o armazenamento do seu dispositivo.`);
        return;
      }

      // 3. Executa o download assíncrono controlado em lotes (concorrência controlada)
      dlProgressBox.style.display = 'block';
      btnPreBaixarMapa.disabled = true;
      const dlBtnText = btnPreBaixarMapa.querySelector('span');
      const dlBtnIcon = btnPreBaixarMapa.querySelector('.dl-btn-icon');
      if (dlBtnText) dlBtnText.textContent = 'Baixando mapas...';
      if (dlBtnIcon) dlBtnIcon.classList.add('spin-anim');

      const cache = await caches.open(MAP_CACHE_NAME);
      let baixados = 0;
      const concurrency = 6; // Baixa 6 imagens por vez para estabilidade de conexão
      
      async function baixarLote(urls) {
        const promessas = urls.map(async (item) => {
          try {
            const response = await fetch(item.url, { mode: 'cors', credentials: 'omit' });
            if (response && response.status === 200) {
              await cache.put(item.cacheKey, response);
            }
          } catch (err) {
            // Silencia falhas de download individuais
          } finally {
            baixados++;
            const pct = Math.round((baixados / totalUrls) * 100);
            dlProgressStatus.textContent = `Baixando tiles: ${baixados} de ${totalUrls}`;
            dlProgressPercent.textContent = `${pct}%`;
            dlProgressBarFill.style.width = `${pct}%`;
          }
        });
        await Promise.all(promessas);
      }

      // Varia o array em chunks de tamanho 6 e executa sequencialmente
      for (let i = 0; i < totalUrls; i += concurrency) {
        const lote = urlsParaBaixar.slice(i, i + concurrency);
        await baixarLote(lote);
      }

      // Finalização
      dlProgressStatus.textContent = 'Mapeamento concluído offline!';
      dlProgressPercent.textContent = '100%';
      dlProgressBarFill.style.width = '100%';
      btnPreBaixarMapa.disabled = false;
      if (dlBtnText) dlBtnText.textContent = 'Pré-baixar Imagens da Área Visível';
      if (dlBtnIcon) dlBtnIcon.classList.remove('spin-anim');
      
      alert(`Área rural mapeada com sucesso! Foram salvas ${baixados} imagens aéreas prontas para uso 100% offline nos ramais de Manaus.`);
      atualizarStatusCacheMapa();
    });
  }

  // ==========================================================================
  // ==========================================================================
  // 12. Inicialização da Aplicação
  // ==========================================================================
  
  async function inicializarApp() {
    inicializarTema();
    atualizarStatusRede();
    configurarDataAtualFormulario();
    
    try {
      await RuralStorage.init();
      await atualizarContadoresInterface();
      
      // Força a exibição inicial da tela de cadastro
      switchTab('cadastro');
    } catch (err) {
      console.error('Falha crítica na inicialização do banco offline:', err);
    }
  }

  inicializarApp();
});
