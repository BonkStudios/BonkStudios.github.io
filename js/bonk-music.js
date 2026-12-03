document.addEventListener('DOMContentLoaded', () => {
  const albumsCarousel = document.getElementById('albums-carousel');
  const albumsControls = document.getElementById('albums-controls');
  const musicGrid = document.getElementById('music-grid');
  const filterBtns = document.querySelectorAll('.filter-btn');
  
  // Elementos do Modal
  const modal = document.getElementById('spotify-modal');
  const closeModalBtn = document.getElementById('close-modal');
  const playerContainer = document.getElementById('modal-player-container');

  document.getElementById('albums-prev')?.addEventListener('click', () => {
    albumsCarousel.scrollBy({ left: -500, behavior: 'smooth' });
  });
  document.getElementById('albums-next')?.addEventListener('click', () => {
    albumsCarousel.scrollBy({ left: 500, behavior: 'smooth' });
  });

  function renderizarAnoComTooltip(dataStr) {
    if (!dataStr) return '';
    const partes = dataStr.split('-');
    const ano = partes[0];

    // Se tiver data completa (YYYY-MM-DD), mostra tooltip formatado em PT
    if (partes.length === 3) {
      const dataObj = new Date(Number(partes[0]), Number(partes[1]) - 1, Number(partes[2]));
      const dataCompleta = dataObj.toLocaleDateString('pt-BR', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      });
      return `<span class="release-year" data-tooltip="${dataCompleta}">${ano}</span>`;
    }

    return `<span class="release-year">${ano}</span>`;
  }

  async function carregarMusicas() {
    try {
      const response = await fetch('musicas.json', { cache: 'no-store' });
      if (!response.ok) throw new Error('Não foi possível carregar musicas.json');

      const data = await response.json();
      renderizarAlbuns(data.albuns || []);
      renderizarFaixas(data.faixas || []);
    } catch (erro) {
      console.error('Erro ao carregar Bonk Music:', erro);
      musicGrid.innerHTML = '<p style="color: #888;">Erro ao carregar o catálogo musical.</p>';
    }
  }

  function renderizarAlbuns(albuns) {
    if (!albumsCarousel) return;
    albumsCarousel.innerHTML = '';

    if (albuns.length <= 4 && albumsControls) {
      albumsControls.style.display = 'none';
    }

    albuns.forEach(album => {
      const embedUrl = album.spotify_url
        ? album.spotify_url
            .replace('/album/', '/embed/album/')
            .replace('/playlist/', '/embed/playlist/')
            .replace('/show/', '/embed/show/')
        : '';

      const anoHtml = renderizarAnoComTooltip(album.data);
      const subtituloPartes = [album.subtitulo, album.duracao, anoHtml].filter(Boolean);

      const card = document.createElement('article');
      card.className = 'album-card';
      card.innerHTML = `
        <div class="album-cover">
          <img src="${album.capa}" alt="${album.titulo}" loading="lazy">
        </div>
        <h3>${album.titulo}</h3>
        <span class="album-meta">${subtituloPartes.join(' • ')}</span>
        <div class="track-links">
          ${album.youtube_url ? `<a href="${album.youtube_url}" target="_blank" rel="noopener noreferrer" class="track-link yt">YouTube</a>` : ''}
          ${embedUrl ? `<button type="button" class="track-link sp btn-play-spotify" data-embed="${embedUrl}">Spotify</button>` : ''}
        </div>
      `;

      card.querySelector('.btn-play-spotify')?.addEventListener('click', () => {
        abrirModal(embedUrl);
      });

      albumsCarousel.appendChild(card);
    });
  }

  function renderizarFaixas(faixas) {
    musicGrid.innerHTML = '';

    const nomesUniversos = {
      fnaf: 'FNAF',
      hazbin: 'Hazbin Hotel',
      tcoaal: 'TCOAAL',
      anatema: 'Anátema',
      outros: 'Bonk Music'
    };

    faixas.forEach(faixa => {
      const ytUrl = faixa.youtube_id
        ? `https://www.youtube.com/watch?v=${faixa.youtube_id}`
        : '';
      const linkPrincipal = ytUrl || faixa.spotify_url || 'https://open.spotify.com/artist/5WNhmgflhs7oxUPLmRC7YZ';
      const thumbUrl = faixa.thumb || (faixa.youtube_id
        ? `https://img.youtube.com/vi/${faixa.youtube_id}/maxresdefault.jpg`
        : '../images/thumbs/bonk_sharecard_thumb.jpg');
      const fallbackThumb = faixa.youtube_id
        ? `https://img.youtube.com/vi/${faixa.youtube_id}/hqdefault.jpg`
        : '../images/thumbs/bonk_sharecard_thumb.jpg';

      const card = document.createElement('article');
      card.className = 'track-card';
      card.setAttribute('data-category', faixa.universo || 'outros');

      const anoHtml = renderizarAnoComTooltip(faixa.data);
      const duracaoHtml = faixa.duracao
        ? `<span class="track-duration">${faixa.duracao}</span>`
        : '';

      card.innerHTML = `
        <a href="${linkPrincipal}" target="_blank" rel="noopener noreferrer" class="track-thumb">
          <img src="${thumbUrl}" alt="${faixa.titulo}" loading="lazy"
            onerror="this.onerror=null; this.src='${fallbackThumb}';" />
          ${duracaoHtml}
        </a>
        <div class="track-body">
          <span class="track-meta">
            ${nomesUniversos[faixa.universo] || 'Bonk Music'}${anoHtml ? ` • ${anoHtml}` : ''}
          </span>
          <h3>${faixa.titulo}</h3>
          <p>${faixa.artistas || 'Bonk Music'}</p>
          <div class="track-links">
            ${ytUrl ? `<a href="${ytUrl}" target="_blank" rel="noopener noreferrer" class="track-link yt">YouTube</a>` : ''}
            ${faixa.spotify_url ? `<button type="button" class="track-link sp btn-play-spotify" data-embed="${faixa.spotify_url.replace('/track/', '/embed/track/').replace('/album/', '/embed/album/')}">Spotify</button>` : ''}
          </div>
        </div>
      `;
      musicGrid.appendChild(card);
    });

    // Adiciona evento de clique aos botões do Spotify para abrir o modal
    musicGrid.querySelectorAll('.btn-play-spotify').forEach(btn => {
      btn.addEventListener('click', () => {
        const embedUrl = btn.getAttribute('data-embed');
        if (embedUrl) abrirModal(embedUrl);
      });
    });
  }

  // Lógica do Modal
  function abrirModal(embedUrl) {
    if (!modal || !playerContainer) return;
    
    // Adiciona utm_source para o widget carregar e renderizar sem erros de cross-origin
    const urlComOrigem = embedUrl.includes('?') ? `${embedUrl}&utm_source=generator&theme=0` : `${embedUrl}?utm_source=generator&theme=0`;
    
    playerContainer.innerHTML = `
      <iframe
        style="border-radius: 12px;"
        src="${urlComOrigem}"
        width="100%"
        height="352"
        frameborder="0"
        allowfullscreen=""
        allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
        loading="lazy"
        title="Player Spotify">
      </iframe>
    `;
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden'; // Evita scroll do fundo
  }

  function fecharModal() {
    if (!modal || !playerContainer) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    
    // Pequeno delay para remover o iframe para a animação de fecho correr sem interrupções
    setTimeout(() => {
      playerContainer.innerHTML = '';
    }, 300);
  }

  closeModalBtn?.addEventListener('click', fecharModal);

  // Fecha ao carregar fora do modal
  modal?.addEventListener('click', (e) => {
    if (e.target === modal) fecharModal();
  });

  // Fecha com a tecla ESC
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal?.classList.contains('open')) {
      fecharModal();
    }
  });

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const filtro = btn.getAttribute('data-filter');
      const cards = musicGrid.querySelectorAll('.track-card');

      cards.forEach(card => {
        const cat = card.getAttribute('data-category');
        card.style.display = (filtro === 'todos' || cat === filtro) ? 'flex' : 'none';
      });
    });
  });

  carregarMusicas();
});