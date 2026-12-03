document.addEventListener('DOMContentLoaded', () => {
  const backdrop = document.getElementById('console-backdrop');
  const infoBox = document.getElementById('console-info');
  const stageMeta = document.getElementById('stage-meta');
  const stageTitle = document.getElementById('stage-title');
  const stageDesc = document.getElementById('stage-desc');
  const stageWatchBtn = document.getElementById('stage-watch-btn');
  const tilesContainer = document.getElementById('console-tiles');

  let listaVideos = [];
  let indiceAtivo = 0;

  async function carregarVideos() {
    try {
      const response = await fetch('videos.json', { cache: 'no-store' });
      if (!response.ok) throw new Error('Não foi possível carregar videos.json');

      listaVideos = await response.json();
      if (!listaVideos.length) return;

      renderizarTiles();
      selecionarVideo(0, false);
    } catch (erro) {
      console.error('Erro ao carregar Bonk Play:', erro);
      stageTitle.textContent = 'Erro ao carregar vídeos';
    }
  }

  function obterThumb(video) {
    return video.thumb || `https://img.youtube.com/vi/${video.youtube_id}/maxresdefault.jpg`;
  }

  function formatarData(dataStr) {
    if (!dataStr) return '';
    const partes = dataStr.split('-');
    if (partes.length === 3) {
      const dataObj = new Date(Number(partes[0]), Number(partes[1]) - 1, Number(partes[2]));
      return dataObj.toLocaleDateString('pt-BR', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      });
    }
    return partes[0];
  }

  function selecionarVideo(index, animar = true) {
    const video = listaVideos[index];
    if (!video) return;

    indiceAtivo = index;
    const ytUrl = `https://www.youtube.com/watch?v=${video.youtube_id}`;
    const thumbUrl = obterThumb(video);

    // Atualiza estado ativo nos cartões
    tilesContainer.querySelectorAll('.console-tile').forEach((tile, i) => {
      tile.classList.toggle('active', i === index);
    });

    const aplicar = () => {
      backdrop.style.backgroundImage = `url('${thumbUrl}')`;
      stageMeta.textContent = [
        video.tipo || 'Gameplay',
        video.duracao,
        formatarData(video.data)
      ].filter(Boolean).join(' • ');
      stageTitle.textContent = video.titulo;
      stageDesc.textContent = video.descricao || 'Assiste ao vídeo completo no canal oficial Bonk Play.';
      stageWatchBtn.href = ytUrl;
    };

    if (animar) {
      infoBox.classList.add('switching');
      setTimeout(() => {
        aplicar();
        infoBox.classList.remove('switching');
      }, 120);
    } else {
      aplicar();
    }
  }

  function renderizarTiles() {
    tilesContainer.innerHTML = '';

    listaVideos.forEach((video, index) => {
      const ytUrl = `https://www.youtube.com/watch?v=${video.youtube_id}`;
      const thumbUrl = obterThumb(video);

      const tile = document.createElement('a');
      tile.href = ytUrl;
      tile.target = '_blank';
      tile.rel = 'noopener noreferrer';
      tile.className = 'console-tile';
      tile.innerHTML = `
        <img src="${thumbUrl}" alt="${video.titulo}" loading="lazy"
          onerror="this.onerror=null; this.src='https://img.youtube.com/vi/${video.youtube_id}/hqdefault.jpg';" />
        ${video.duracao ? `<span class="tile-duration">${video.duracao}</span>` : ''}
        <div class="tile-overlay">
          <span class="tile-type">${video.tipo || 'Gameplay'}</span>
          <span class="tile-title">${video.titulo}</span>
        </div>
      `;

      // Troca o palco ao passar o rato ou focar com Tab
      tile.addEventListener('mouseenter', () => {
        if (indiceAtivo !== index) selecionarVideo(index);
      });
      tile.addEventListener('focus', () => {
        if (indiceAtivo !== index) selecionarVideo(index);
      });

      tilesContainer.appendChild(tile);
    });
  }

  // Navegação por setas do teclado (estilo consola)
  document.addEventListener('keydown', (e) => {
    if (!listaVideos.length) return;
    if (e.key === 'ArrowRight') {
      selecionarVideo((indiceAtivo + 1) % listaVideos.length);
    } else if (e.key === 'ArrowLeft') {
      selecionarVideo((indiceAtivo - 1 + listaVideos.length) % listaVideos.length);
    }
  });

  carregarVideos();
});