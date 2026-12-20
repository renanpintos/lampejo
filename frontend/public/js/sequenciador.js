// Sequenciador: liga e desliga efeitos conforme o tempo do vídeo de fundo.
//
// Cada efeito roda isolado num <iframe> (efeito.html?version=N), porque os
// scripts dos efeitos usam os mesmos nomes globais e não têm como ser desligados.
// Remover o iframe encerra o efeito por completo.
//
// O tempo é lido do próprio vídeo a cada quadro, então pausar, arrastar a barra
// de progresso ou o vídeo recomeçar (loop) já liga/desliga os efeitos certos.
(function () {
	// Ordem dos efeitos. Tempos em segundos do vídeo; o efeito fica no ar de
	// `inicio` até `fim` (sem incluir). Itens podem se sobrepor: o que vem
	// depois na lista fica por cima.
	// Exemplo: { efeito: '3', inicio: 12.5, fim: 30 }
	var SEQUENCIA = [
		{ efeito: '3', inicio: 28.5, fim: 40.5 }, // 0:28.5 – 0:40.5  linhasPeito
		{ efeito: '7', inicio: 76, fim: 98 },     // 1:16   – 1:38    objetoCabeca
		{ efeito: '2', inicio: 100, fim: 120 },   // 1:40   – 2:00    aprisionado
	];

	// Cria o iframe um pouco antes do início, escondido, para o efeito já
	// estar carregado quando precisar aparecer.
	var PRE_CARGA = 1.5;

	var video = document.querySelector('.bg_video');
	if (!video) return;

	var iframes = {}; // índice na SEQUENCIA -> iframe
	var mouse = null; // última posição do mouse/toque, para repassar aos efeitos

	function repassarMouse(iframe) {
		if (!mouse) return;
		var win = iframe.contentWindow;
		if (!win || !win.document) return;
		win.document.dispatchEvent(new win.MouseEvent('mousemove', {
			clientX: mouse.x,
			clientY: mouse.y,
		}));
	}

	function criarIframe(i) {
		var iframe = document.createElement('iframe');
		iframe.className = 'efeito';
		iframe.src = 'efeito.html?version=' + encodeURIComponent(SEQUENCIA[i].efeito);
		iframe.tabIndex = -1;
		iframe.setAttribute('aria-hidden', 'true');
		iframe.style.zIndex = i + 1; // abaixo do controlador (z-index 1000)
		iframe.addEventListener('load', function () { repassarMouse(iframe); });
		document.body.appendChild(iframe);
		return iframe;
	}

	function atualizar() {
		var t = video.currentTime;

		for (var i = 0; i < SEQUENCIA.length; i++) {
			var item = SEQUENCIA[i];
			var carregado = t >= item.inicio - PRE_CARGA && t < item.fim;
			var visivel = t >= item.inicio && t < item.fim;

			if (carregado && !iframes[i]) {
				iframes[i] = criarIframe(i);
			} else if (!carregado && iframes[i]) {
				iframes[i].remove();
				delete iframes[i];
			}

			if (iframes[i]) iframes[i].classList.toggle('visivel', visivel);
		}

		requestAnimationFrame(atualizar);
	}

	// Os iframes não recebem eventos (pointer-events: none), então o mouse e o
	// toque chegam aqui e são repassados como mousemove para todos os efeitos.
	// O controlador do vídeo continua recebendo os eventos normalmente.
	function moverPara(x, y) {
		mouse = { x: x, y: y };
		for (var i in iframes) repassarMouse(iframes[i]);
	}

	document.addEventListener('mousemove', function (e) {
		moverPara(e.clientX, e.clientY);
	});

	function onToque(e) {
		var toque = e.touches[0];
		if (toque) moverPara(toque.clientX, toque.clientY);
	}
	document.addEventListener('touchstart', onToque, { passive: true });
	document.addEventListener('touchmove', onToque, { passive: true });

	atualizar();
})();
