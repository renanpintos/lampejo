// Controlador do vídeo de fundo (.bg_video): play/pause, tempo atual,
// tempo restante, barra de progresso e som.
// A barra aparece quando o mouse chega perto da parte de baixo da tela.
(function () {
	var video = document.querySelector('.bg_video');
	if (!video) return;

	var barra = document.createElement('div');
	barra.className = 'controles';
	barra.innerHTML =
		'<button type="button" class="btn-play" title="Play/Pause"></button>' +
		'<span class="tempo tempo-atual">0:00</span>' +
		'<input type="range" class="progresso" min="0" max="100" step="any" value="0">' +
		'<span class="tempo tempo-restante">-0:00</span>' +
		'<button type="button" class="btn-som" title="Ativar/desativar som"></button>' +
		'<button type="button" class="btn-tela-cheia" title="Tela cheia"></button>';
	document.body.appendChild(barra);

	var btnPlay = barra.querySelector('.btn-play');
	var btnSom = barra.querySelector('.btn-som');
	var btnTelaCheia = barra.querySelector('.btn-tela-cheia');
	var progresso = barra.querySelector('.progresso');
	var tempoAtual = barra.querySelector('.tempo-atual');
	var tempoRestante = barra.querySelector('.tempo-restante');
	var arrastando = false;

	function formatar(segundos) {
		if (!isFinite(segundos) || segundos < 0) segundos = 0;
		var m = Math.floor(segundos / 60);
		var s = Math.floor(segundos % 60);
		return m + ':' + (s < 10 ? '0' : '') + s;
	}

	function atualizarPlay() {
		btnPlay.textContent = video.paused ? '\u25B6' : '\u275A\u275A';
	}

	function atualizarSom() {
		btnSom.textContent = video.muted ? '\uD83D\uDD07' : '\uD83D\uDD0A';
	}

	// Tela cheia na página inteira (vídeo + cena 3D + controles), não só no <video>.
	function elementoTelaCheia() {
		return document.fullscreenElement || document.webkitFullscreenElement || null;
	}

	function atualizarTelaCheia() {
		var ativa = !!elementoTelaCheia();
		btnTelaCheia.textContent = ativa ? '\u2921' : '\u26F6';
		btnTelaCheia.title = ativa ? 'Sair da tela cheia' : 'Tela cheia';
	}

	function alternarTelaCheia() {
		var raiz = document.documentElement;
		var resultado = elementoTelaCheia()
			? (document.exitFullscreen || document.webkitExitFullscreen).call(document)
			: (raiz.requestFullscreen || raiz.webkitRequestFullscreen).call(raiz);
		// O navegador pode recusar (ex.: sem clique real do usuário); só ignora.
		if (resultado && resultado.catch) resultado.catch(function () {});
	}

	function atualizarTempo() {
		var duracao = video.duration || 0;
		tempoAtual.textContent = formatar(video.currentTime);
		tempoRestante.textContent = '-' + formatar(duracao - video.currentTime);
		if (!arrastando) {
			progresso.max = duracao;
			progresso.value = video.currentTime;
		}
	}

	btnPlay.addEventListener('click', function () {
		if (video.paused) video.play(); else video.pause();
	});

	btnSom.addEventListener('click', function () {
		video.muted = !video.muted;
		if (!video.muted && video.paused) video.play();
	});

	btnTelaCheia.addEventListener('click', alternarTelaCheia);
	document.addEventListener('fullscreenchange', atualizarTelaCheia);
	document.addEventListener('webkitfullscreenchange', atualizarTelaCheia);

	progresso.addEventListener('input', function () {
		arrastando = true;
		video.currentTime = progresso.value;
		atualizarTempo();
	});
	progresso.addEventListener('change', function () {
		arrastando = false;
	});

	video.addEventListener('play', atualizarPlay);
	video.addEventListener('pause', atualizarPlay);
	video.addEventListener('volumechange', atualizarSom);
	video.addEventListener('timeupdate', atualizarTempo);
	video.addEventListener('loadedmetadata', atualizarTempo);

	// Mostra a barra com o mouse/toque perto da borda inferior; esconde depois de 2,5 s.
	var timer = null;
	var ZONA = 120;
	function mostrar(y) {
		if (window.innerHeight - y > ZONA && !barra.matches(':hover')) return;
		barra.classList.add('visivel');
		clearTimeout(timer);
		timer = setTimeout(function () {
			if (!barra.matches(':hover') && !arrastando) barra.classList.remove('visivel');
		}, 2500);
	}
	document.addEventListener('mousemove', function (e) { mostrar(e.clientY); });
	document.addEventListener('touchstart', function (e) { mostrar(e.touches[0].clientY); });

	atualizarPlay();
	atualizarSom();
	atualizarTelaCheia();
	atualizarTempo();
})();
