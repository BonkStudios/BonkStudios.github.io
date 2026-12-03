// Remove /index.html da barra de endereços sem recarregar a página
if (location.protocol !== 'file:' && location.pathname.endsWith('/index.html')) {
  const cleanUrl = location.pathname.replace(/index\.html$/, '') + location.search + location.hash;
  history.replaceState(null, '', cleanUrl);
}

// Impede que links com href="#" adicionem "#" ao URL e sobe suavemente ao topo
document.querySelectorAll('a[href="#"]').forEach(link => {
  if (link.textContent.trim().toLowerCase() === 'procurar') return;
  link.addEventListener('click', e => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
});

// Menu Mobile (funciona em todas as páginas)
const hamburger = document.querySelector('.hamburger');
const navLinks = document.querySelector('.nav-links');

if (hamburger && navLinks) {
  hamburger.addEventListener('click', () => {
    navLinks.classList.toggle('active');
  });
}

// Banner Carousel (só corre se existir na página)
const slides = document.querySelectorAll('.banner-slide');
const dots = document.querySelectorAll('.dot');
const prevBtn = document.querySelector('.carousel-btn.prev');
const nextBtn = document.querySelector('.carousel-btn.next');

if (slides.length > 0 && prevBtn && nextBtn) {
  let currentSlide = 0;

  function showSlide(index) {
    slides.forEach((slide, i) => {
      slide.classList.toggle('active', i === index);
      if (dots[i]) dots[i].classList.toggle('active', i === index);
    });
    currentSlide = index;
  }

  prevBtn.addEventListener('click', () => {
    const newIndex = (currentSlide - 1 + slides.length) % slides.length;
    showSlide(newIndex);
  });

  nextBtn.addEventListener('click', () => {
    const newIndex = (currentSlide + 1) % slides.length;
    showSlide(newIndex);
  });

  dots.forEach((dot, i) => {
    dot.addEventListener('click', () => showSlide(i));
  });

  setInterval(() => {
    const newIndex = (currentSlide + 1) % slides.length;
    showSlide(newIndex);
  }, 10000);
}

// Scroll das thumbs com botões
document.querySelectorAll('.thumb-carousel').forEach(carousel => {
  const thumbs = carousel.querySelector('.thumbs');
  const leftBtn = carousel.querySelector('.thumb-btn.left');
  const rightBtn = carousel.querySelector('.thumb-btn.right');

  if (!thumbs || !leftBtn || !rightBtn) return;

  function getThumbWidth() {
    const thumb = thumbs.querySelector('.thumb');
    if (!thumb) return 300;
    const style = getComputedStyle(thumb);
    const margin = parseFloat(style.marginLeft) + parseFloat(style.marginRight);
    return thumb.offsetWidth + margin;
  }

  function scrollToThumb(direction) {
    const thumbWidth = getThumbWidth();
    const currentIndex = Math.round(thumbs.scrollLeft / thumbWidth);
    const newIndex = direction === 'right' ? currentIndex + 1 : currentIndex - 1;
    thumbs.scrollTo({ left: newIndex * thumbWidth, behavior: 'smooth' });
  }

  leftBtn.addEventListener('click', () => scrollToThumb('left'));
  rightBtn.addEventListener('click', () => scrollToThumb('right'));
});

function formatarData(dataISO) {
  if (!dataISO) return '';
  const partes = dataISO.split('-');
  if (partes.length === 3) {
    const [ano, mes, dia] = partes;
    return `${dia}/${mes}/${ano}`;
  }
  return partes[0]; // Caso tenha apenas o ano (ex: "2026")
}

// Carregar carrosséis da Home a partir dos JSONs de cada canal
async function carregarCarrosselHome(containerId, jsonPath, { limite = 12, ordenarPorData = true, tipoCanal = 'show' } = {}) {
  const container = document.getElementById(containerId);
  if (!container) return;

  try {
    const response = await fetch(jsonPath, { cache: 'no-store' });
    if (!response.ok) return;

    const dados = await response.json();
    let lista = [];

    if (Array.isArray(dados)) {
      lista = [...dados];
    } else {
      const albuns = (dados.albuns || []).map(a => ({ ...a, _ehAlbum: true }));
      const faixas = dados.faixas || [];
      lista = [...albuns, ...faixas];
    }

    if (ordenarPorData) {
      // Ordena do mais recente para o mais antigo (funciona com "YYYY-MM-DD" e "YYYY")
      lista.sort((a, b) => (b.data || '').localeCompare(a.data || ''));
    }

    // Filtra Shorts e Lives (no Bonk Show) e limita a quantidade
    const lancamentos = lista
      .filter(v => !['short', 'live'].includes(v.categoria))
      .slice(0, limite);

    if (lancamentos.length === 0) return;

    const nomesCategorias = {
      episodio: 'Episódio',
      trailer: 'Teaser / Trailer',
      live: 'Live',
      especial: 'Extras'
    };

    const nomesUniversos = {
      fnaf: 'FNAF',
      hazbin: 'Hazbin Hotel',
      tcoaal: 'TCOAAL',
      anatema: 'Anátema',
      outros: 'Bonk Music'
    };

    container.innerHTML = '';

    lancamentos.forEach(item => {
      const videoId = item.id || item.youtube_id;
      const urlDestino = item.youtube_url || (videoId ? `https://www.youtube.com/watch?v=${videoId}` : item.spotify_url);
      if (!urlDestino) return;

      const thumbUrl = item.thumb || item.capa || (videoId
        ? `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`
        : 'images/thumbs/bonk_sharecard_thumb.jpg');
      const fallbackThumb = videoId
        ? `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`
        : 'images/thumbs/bonk_sharecard_thumb.jpg';

      const ehRecente = item.data && item.data.length === 10 &&
        (Date.now() - new Date(item.data)) / (1000 * 60 * 60 * 24) <= 30;

      let badgeTopo = '';
      if (item.membros) {
        badgeTopo = '<span class="badge-membros">★ Membros</span>';
      } else if (item.novo || ehRecente) {
        badgeTopo = '<span class="badge-novo">★ Novo</span>';
      }

      // Etiqueta de categoria adaptada a cada canal
      let nomeBadge = '';
      let classeBadge = '';
      if (item._ehAlbum) {
        nomeBadge = 'Álbum';
        classeBadge = 'cat-music';
      } else if (tipoCanal === 'music') {
        nomeBadge = nomesUniversos[item.universo] || 'Bonk Music';
        classeBadge = 'cat-music';
      } else if (tipoCanal === 'play') {
        nomeBadge = item.tipo || 'Gameplay';
        classeBadge = 'cat-play';
      } else if (nomesCategorias[item.categoria]) {
        nomeBadge = nomesCategorias[item.categoria];
        classeBadge = `cat-${item.categoria}`;
      }

      const badgeCategoria = nomeBadge
        ? `<span class="badge-categoria ${classeBadge}">${nomeBadge}</span>`
        : '';

      const descricao = item.descricao || item.artistas || item.subtitulo || '';
      const rodapeInfo = [formatarData(item.data), item.duracao].filter(Boolean).join(' • ');
      const dataHtml = rodapeInfo ? `<span class="thumb-date">${rodapeInfo}</span>` : '';

      const card = document.createElement('a');
      card.href = urlDestino;
      card.target = '_blank';
      card.rel = 'noopener noreferrer';
      card.className = 'thumb';

      card.innerHTML = `
        ${badgeTopo}
        ${badgeCategoria}
        <img src="${thumbUrl}" alt="${item.titulo}" loading="lazy"
          onerror="this.onerror=null; this.src='${fallbackThumb}';" />
        <div class="thumb-overlay">
          <h3>${item.titulo}</h3>
          <p>${descricao}</p>
          ${dataHtml}
        </div>
      `;

      container.appendChild(card);
    });
  } catch (erro) {
    console.warn(`Erro ao carregar carrossel de ${jsonPath}:`, erro);
  }
}

// Ativar na Home
carregarCarrosselHome('home-bonk-show', 'bonk-show/videos.json', { tipoCanal: 'show' });
carregarCarrosselHome('home-bonk-music', 'bonk-music/musicas.json', { tipoCanal: 'music', ordenarPorData: true });
carregarCarrosselHome('home-bonk-play', 'bonk-play/videos.json', { tipoCanal: 'play', ordenarPorData: true });

// Modal de Trailer nas páginas de Séries (suporta 1 ou vários trailers)
const trailerBtns = document.querySelectorAll('[data-trailer], [data-trailers]');

if (trailerBtns.length > 0) {
  const modal = document.createElement('div');
  modal.className = 'trailer-modal';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.innerHTML = `
    <div class="trailer-modal-content">
      <button type="button" class="trailer-modal-close" aria-label="Fechar trailer">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <line x1="18" y1="6" x2="6" y2="18"></line>
          <line x1="6" y1="6" x2="18" y2="18"></line>
        </svg>
      </button>
      <div class="trailer-tabs"></div>
      <div class="trailer-video-wrap">
        <iframe allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  const modalContent = modal.querySelector('.trailer-modal-content');
  const tabsContainer = modal.querySelector('.trailer-tabs');
  const iframe = modal.querySelector('iframe');
  const closeBtn = modal.querySelector('.trailer-modal-close');

  function carregarVideo(videoId) {
    iframe.src = `https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0`;
  }

  function abrirTrailers(lista) {
    tabsContainer.innerHTML = '';

    if (lista.length > 1) {
      tabsContainer.style.display = 'flex';
      modalContent.classList.remove('single-trailer');

      lista.forEach((item, index) => {
        const tab = document.createElement('button');
        tab.type = 'button';
        tab.className = `trailer-tab${index === 0 ? ' active' : ''}`;
        tab.textContent = item.titulo;
        tab.addEventListener('click', () => {
          tabsContainer.querySelectorAll('.trailer-tab').forEach(t => t.classList.remove('active'));
          tab.classList.add('active');
          carregarVideo(item.id);
        });
        tabsContainer.appendChild(tab);
      });
    } else {
      tabsContainer.style.display = 'none';
      modalContent.classList.add('single-trailer');
    }

    carregarVideo(lista[0].id);
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
    closeBtn.focus();
  }

  function fecharTrailer() {
    modal.classList.remove('active');
    iframe.src = '';
    document.body.style.overflow = '';
  }

  trailerBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const rawLista = btn.getAttribute('data-trailers');
      const singleId = btn.getAttribute('data-trailer');

      if (rawLista) {
        const lista = rawLista
          .split(',')
          .map(par => {
            const [titulo, id] = par.split('|').map(s => s.trim());
            return { titulo, id };
          })
          .filter(item => item.id);

        if (lista.length > 0) abrirTrailers(lista);
      } else if (singleId) {
        abrirTrailers([{ titulo: 'Trailer', id: singleId.trim() }]);
      }
    });
  });

  closeBtn.addEventListener('click', fecharTrailer);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) fecharTrailer();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('active')) {
      fecharTrailer();
    }
  });
}

// Carregamento dinâmico do Elenco de Vozes e Produção da Dublagem via cast.json
async function carregarElenco() {
  const section = document.getElementById('cast-section');
  if (!section) return;

  const jsonPath = section.getAttribute('data-cast-src');
  if (!jsonPath) return;

  const tabsContainer = section.querySelector('.lang-tabs');
  const grid = section.querySelector('.cast-grid');
  const dubProdCard = document.getElementById('dub-production-card');

  function gerarIniciais(nome) {
    const partes = nome.trim().split(/\s+/);
    if (partes.length >= 2) {
      return (partes[0][0] + partes[1][0]).toUpperCase();
    }
    return nome.slice(0, 2).toUpperCase();
  }

  function renderizarProducaoDub(info, codigo) {
    if (!dubProdCard) return;

    const lista = info.producao || [];
    if (lista.length === 0) {
      dubProdCard.hidden = true;
      dubProdCard.innerHTML = '';
      return;
    }

    const label = info.label || codigo.toUpperCase();
    dubProdCard.hidden = false;
    dubProdCard.innerHTML = `<h4>Produção da Dublagem (${label})</h4>`;

    lista.forEach(item => {
      const p = document.createElement('p');
      let valorHtml = item.valor;

      if (item.links && item.links.length > 0) {
        const linksHtml = item.links
          .map(l => `<a href="${l.url}" target="_blank" rel="noopener noreferrer">${l.label}</a>`)
          .join(' • ');
        valorHtml += ` (${linksHtml})`;
      }

      p.innerHTML = `<strong>${item.funcao}:</strong> ${valorHtml}`;
      dubProdCard.appendChild(p);
    });
  }

  function renderizarIdioma(info, codigo) {
    grid.innerHTML = '';

    (info.elenco || []).forEach(membro => {
      const temLink = Boolean(membro.link);
      const card = document.createElement(temLink ? 'a' : 'div');
      card.className = 'cast-card';

      if (temLink) {
        card.href = membro.link;
        card.target = '_blank';
        card.rel = 'noopener noreferrer';
      }

      const avatarHtml = membro.avatar
        ? `<img src="${membro.avatar}" alt="${membro.nome}" class="cast-avatar" loading="lazy">`
        : `<div class="cast-avatar cast-placeholder" aria-hidden="true">${gerarIniciais(membro.nome)}</div>`;

      card.innerHTML = `
        ${avatarHtml}
        <div class="cast-info">
          <h4>${membro.nome}</h4>
          <span>${membro.personagem}</span>
        </div>
      `;

      grid.appendChild(card);
    });

    renderizarProducaoDub(info, codigo);
  }

  try {
    const response = await fetch(jsonPath, { cache: 'no-store' });
    if (!response.ok) throw new Error('Não foi possível carregar o elenco');

    const dados = await response.json();
    const codigos = Object.keys(dados.idiomas || {});
    if (codigos.length === 0) return;

    tabsContainer.innerHTML = '';

    if (codigos.length > 1) {
      codigos.forEach((codigo, index) => {
        const info = dados.idiomas[codigo];
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `lang-tab${index === 0 ? ' active' : ''}`;
        btn.textContent = info.label || codigo.toUpperCase();

        btn.addEventListener('click', () => {
          tabsContainer.querySelectorAll('.lang-tab').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          renderizarIdioma(info, codigo);
        });

        tabsContainer.appendChild(btn);
      });
    }

    const primeiro = codigos[0];
    renderizarIdioma(dados.idiomas[primeiro], primeiro);
  } catch (erro) {
    console.error('Erro ao carregar elenco:', erro);
  }
}

carregarElenco();

// ===== Modal de Pesquisa Global (Procurar) =====
(function iniciarPesquisaGlobal() {
  const scriptAtual = Array.from(document.scripts).find(s => s.src && s.src.includes('js/index.js'));
  const siteRoot = scriptAtual ? new URL('../', scriptAtual.src).href : '/';

  let indice = null;
  let filtroAtual = 'tudo';
  let selectedIndex = -1;

  function normalizar(texto) {
    return (texto || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }

  function resolverUrl(caminho) {
    if (!caminho) return '';
    if (/^https?:\/\//i.test(caminho)) return caminho;
    return new URL(caminho, siteRoot).href;
  }

  function obterIniciais(nome) {
    return (nome || '?')
      .replace(/\[.*?\]/g, '')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map(p => p[0] || '')
      .join('')
      .toUpperCase();
  }

  const overlay = document.createElement('div');
  overlay.className = 'search-overlay';
  overlay.setAttribute('aria-hidden', 'true');
  overlay.innerHTML = `
    <div class="search-modal" role="dialog" aria-modal="true" aria-label="Procurar no Bonk Studios">
      <div class="search-input-wrap">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="11" cy="11" r="8"></circle>
          <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
        </svg>
        <input type="text" id="global-search-input" placeholder="Procurar séries, episódios, trailers, elenco..." autocomplete="off">
        <button type="button" class="search-close-btn" aria-label="Fechar pesquisa">ESC</button>
      </div>
      <div class="search-filters">
        <button type="button" class="search-filter-btn active" data-filter="tudo">Tudo</button>
        <button type="button" class="search-filter-btn" data-filter="serie">Séries</button>
        <button type="button" class="search-filter-btn" data-filter="episodio">Episódios</button>
        <button type="button" class="search-filter-btn" data-filter="trailer">Trailers</button>
        <button type="button" class="search-filter-btn" data-filter="short">Shorts</button>
        <button type="button" class="search-filter-btn" data-filter="live">Lives</button>
        <button type="button" class="search-filter-btn" data-filter="especial">Extras</button>
        <button type="button" class="search-filter-btn" data-filter="musica">Músicas</button>
        <button type="button" class="search-filter-btn" data-filter="album">Álbuns</button>
        <button type="button" class="search-filter-btn" data-filter="gameplay">Gameplays</button>
        <button type="button" class="search-filter-btn" data-filter="react">Reacts</button>
        <button type="button" class="search-filter-btn" data-filter="membros">Membros</button>
        <button type="button" class="search-filter-btn" data-filter="elenco">Elenco</button>
      </div>
      <div class="search-results" id="global-search-results"></div>
    </div>
  `;
  document.body.appendChild(overlay);

  const input = overlay.querySelector('#global-search-input');
  const resultsBox = overlay.querySelector('#global-search-results');
  const closeBtn = overlay.querySelector('.search-close-btn');
  const filterBtns = overlay.querySelectorAll('.search-filter-btn');

  const labelsTipo = {
    serie: 'Série',
    episodio: 'Episódio',
    trailer: 'Trailer',
    short: 'Short',
    live: 'Live',
    especial: 'Extra',
    musica: 'Música',
    album: 'Álbum',
    gameplay: 'Gameplay',
    react: 'React / Comentário',
    elenco: 'Elenco'
  };

  async function carregarIndice() {
    if (indice !== null) return indice;
    try {
      const res = await fetch(`${siteRoot}data/search.json`, { cache: 'no-store' });
      if (!res.ok) throw new Error('Falha ao carregar search.json');
      indice = await res.json();
    } catch (e) {
      console.error('Erro na pesquisa:', e);
      indice = [];
    }
    return indice;
  }

  function atualizarSelecao(itens) {
    itens.forEach((el, idx) => el.classList.toggle('selected', idx === selectedIndex));
    if (selectedIndex >= 0 && itens[selectedIndex]) {
      itens[selectedIndex].scrollIntoView({ block: 'nearest' });
    }
  }

  function renderizarResultados() {
    if (!indice) return;
    const termo = normalizar(input.value.trim());
    selectedIndex = -1;

    let filtrados = indice.filter(item => {
      if (filtroAtual === 'tudo') {
        if (item.tipo === 'short') return false;
        if (!termo) {
          return item.tipo === 'serie' || item.tipo === 'episodio' || item.tipo === 'trailer';
        }
      } else if (filtroAtual === 'membros') {
        if (!item.membros) return false;
      } else if (item.tipo !== filtroAtual) {
        return false;
      }

      if (!termo) return true;
      const textoBusca = normalizar(`${item.titulo} ${item.subtitulo} ${item.tags || ''}`);
      return textoBusca.includes(termo);
    });

    if (!termo && filtroAtual === 'tudo') {
      filtrados = filtrados.slice(0, 12);
    }

    if (filtrados.length === 0) {
      resultsBox.innerHTML = `<div class="search-empty">Nenhum resultado encontrado para "${input.value}".</div>`;
      return;
    }

    resultsBox.innerHTML = filtrados.map(item => {
      const href = resolverUrl(item.url);
      const thumb = resolverUrl(item.thumb);
      const attrs = item.externo ? ' target="_blank" rel="noopener noreferrer"' : '';
      const thumbHtml = thumb
        ? `<img src="${thumb}" alt="${item.titulo}" class="search-item-thumb${item.tipo === 'elenco' ? ' is-cast' : ''}" loading="lazy">`
        : `<div class="search-item-placeholder" aria-hidden="true">${obterIniciais(item.titulo)}</div>`;

      const badgePrincipal = item.badge || labelsTipo[item.tipo] || item.tipo;
      const badgeMembros = item.membros ? `<span class="search-badge is-member">Membros</span>` : '';

      return `
        <a href="${href}" class="search-item"${attrs}>
          ${thumbHtml}
          <div class="search-item-info">
            <h4>${item.titulo}</h4>
            <span>${item.subtitulo}</span>
          </div>
          <div class="search-badges">
            ${badgeMembros}
            <span class="search-badge">${badgePrincipal}</span>
          </div>
        </a>
      `;
    }).join('');
  }

  async function abrirModal() {
    overlay.classList.add('open');
    overlay.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    await carregarIndice();
    renderizarResultados();
    setTimeout(() => input.focus(), 50);
  }

  function fecharModal() {
    overlay.classList.remove('open');
    overlay.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  document.querySelectorAll('.nav-links a').forEach(link => {
    if (link.textContent.trim().toLowerCase() === 'procurar') {
      link.addEventListener('click', e => {
        e.preventDefault();
        abrirModal();
      });
    }
  });

  input.addEventListener('input', renderizarResultados);
  closeBtn.addEventListener('click', fecharModal);
  overlay.addEventListener('click', e => {
    if (e.target === overlay) fecharModal();
  });

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      filtroAtual = btn.dataset.filter;
      renderizarResultados();
      input.focus();
    });
  });

  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      overlay.classList.contains('open') ? fecharModal() : abrirModal();
      return;
    }

    if (!overlay.classList.contains('open')) return;

    if (e.key === 'Escape') {
      fecharModal();
      return;
    }

    const itens = resultsBox.querySelectorAll('.search-item');
    if (!itens.length) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      selectedIndex = (selectedIndex + 1) % itens.length;
      atualizarSelecao(itens);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      selectedIndex = (selectedIndex - 1 + itens.length) % itens.length;
      atualizarSelecao(itens);
    } else if (e.key === 'Enter' && selectedIndex >= 0) {
      e.preventDefault();
      itens[selectedIndex].click();
    }
  });
})();

// ===== Footer Global Dinâmico =====
(function initFooter() {
  const footer = document.querySelector('footer');
  if (!footer) return;

  const indexScript = document.querySelector('script[src*="js/index.js"]');
  const basePath = indexScript
    ? indexScript.getAttribute('src').replace(/js\/index\.js.*$/, '')
    : '';

  // Preenche aqui os links reais das redes
  const SOCIAL_LINKS = {
    spotify: 'https://open.spotify.com/artist/5WNhmgflhs7oxUPLmRC7YZ',
    discord: 'https://discord.com/invite/3fTVZMQe3c',
    twitter: 'https://x.com/Bonk_Studios',
    instagram: 'https://www.instagram.com/bonk_studios',
    tiktok: 'https://www.tiktok.com/@bonkstudios_br'
  };

  const CHANNEL_LINKS = {
    show: 'https://www.youtube.com/@BonkShow',
    music: 'https://www.youtube.com/@BonkMusic_',
    play: 'https://www.youtube.com/@BonkPlay',
    expo: 'https://www.bonkstudios.com.br/bonk-expo/'
  };

  footer.innerHTML = `
    <div class="footer-grid">
      <div class="footer-brand">
        <a href="${basePath || './'}" class="footer-brand-title">Bonk Studios</a>
        <p>Estúdio independente de animação, música, jogos e eventos originais.</p>
        <div class="footer-socials" aria-label="Redes sociais">
          <a href="${SOCIAL_LINKS.spotify}" target="_blank" rel="noopener noreferrer" class="footer-social-link" aria-label="Spotify | Bonk Music" title="Spotify | Bonk Music">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.72 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z"/></svg>
          </a>
          <a href="${SOCIAL_LINKS.discord}" target="_blank" rel="noopener noreferrer" class="footer-social-link" aria-label="Discord | Bonk Community" title="Discord | Bonk Community">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/></svg>
          </a>
          <a href="${SOCIAL_LINKS.twitter}" target="_blank" rel="noopener noreferrer" class="footer-social-link" aria-label="X / Twitter" title="X / Twitter">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
          </a>
          <a href="${SOCIAL_LINKS.instagram}" target="_blank" rel="noopener noreferrer" class="footer-social-link" aria-label="Instagram" title="Instagram">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/></svg>
          </a>
          <a href="${SOCIAL_LINKS.tiktok}" target="_blank" rel="noopener noreferrer" class="footer-social-link" aria-label="TikTok" title="TikTok">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/></svg>
          </a>
        </div>
      </div>

      <div class="footer-col">
        <h4>Canais & Expo</h4>
        <ul>
          <li><a href="${CHANNEL_LINKS.show}" target="_blank" rel="noopener noreferrer">Bonk Show</a></li>
          <li><a href="${CHANNEL_LINKS.music}" target="_blank" rel="noopener noreferrer">Bonk Music</a></li>
          <li><a href="${CHANNEL_LINKS.play}" target="_blank" rel="noopener noreferrer">Bonk Play</a></li>
          <li><a href="${CHANNEL_LINKS.expo}" target="_blank" rel="noopener noreferrer">Bonk Expo</a></li>
        </ul>
      </div>

      <div class="footer-col">
        <h4>Estúdio</h4>
        <ul>
          <li><a href="${basePath}sobre/">Sobre Nós</a></li>
          <li>
            <a href="https://www.youtube.com/@BonkShow/join" target="_blank" rel="noopener noreferrer">Apoie a Bonk</a>
          </li>
          <li><a href="${basePath}faq/">FAQ</a></li>
          <li><a href="${basePath}aviso-legal/">Aviso Legal</a></li>
        </ul>
      </div>

      <div class="footer-col">
        <h4>Contacto</h4>
        <ul>
          <li><a href="mailto:contact@bonkstudios.com.br">contact@bonkstudios.com.br</a></li>
          <li><a href="${SOCIAL_LINKS.discord}" target="_blank" rel="noopener noreferrer">Discord | Bonk Community</a></li>
        </ul>
      </div>
    </div>

    <div class="footer-bottom">
      <p>&copy; 2026 Bonk Studios. Todos os direitos reservados.</p>
      <p>Produções independentes feitas de fãs para fãs.</p>
    </div>
  `;
})();