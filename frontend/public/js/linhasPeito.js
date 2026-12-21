// Efeito 3 (linhasPeito): linhas que saem do peito da pessoa do vídeo.
//
// Linha do tempo, em segundos desde o início do efeito (0:28.5 no vídeo):
//   0 a ~1.5        um núcleo pulsa no peito, como um batimento, e as linhas
//                   crescem enquanto a pessoa abre os braços.
//   até fim-RECOLHE cada movimento do mouse dispara um raio do peito até o
//                   cursor; os raios giram em volta do peito e somem com a
//                   idade. Se ninguém mexer o mouse, um cursor "fantasma" vai
//                   de uma mão à outra e desenha um leque entre os braços.
//   últimos RECOLHE os raios voltam para o peito.
//
// Cor: vermelho escuro na base (peito) até cinza claro na ponta, a mesma
// paleta do efeito 6.
//
// Na sequência (Lampejo_sequencia.html), o tempo vem do vídeo da página e o
// sequenciador passa `inicio` e `fim` na URL. Fora dela usa um relógio próprio
// em loop.

var params = new URLSearchParams(window.location.search);

var FOV = 80, CAM_Z = 1000;

var DURACAO_PADRAO = 12;   // s: ciclo fora da sequência
var INICIO_PADRAO = 28.5;  // s do vídeo usado para posicionar fora da sequência
var NASCE_INICIO = 0.2;    // s: as linhas começam a crescer
var NASCE_DURACAO = 1.3;   // s: até estarem no tamanho cheio (braços abertos)
var RECOLHE = 1.5;         // s antes do fim: as linhas voltam para o peito
var FANTASMA_APOS = 1.5;   // s: o cursor fantasma começa (se ninguém mexeu)
var FANTASMA_PERIODO = 6;  // s: ida e volta de uma mão à outra
var BATIMENTO = 1;         // s entre batidas (60 bpm)

// Posições no quadro do vídeo (0 a 1), medidas no lampejo.II.menor.mp4.
// Centro do peito (estampa da camiseta): [segundo do vídeo, x, y].
var PEITO_TRAJETO = [
	[28.5, 0.429, 0.511],
	[29,   0.431, 0.510],
	[29.5, 0.430, 0.523],
	[31,   0.432, 0.523],
	[31.5, 0.421, 0.522],
	[32,   0.420, 0.520],
	[33,   0.432, 0.517],
	[34,   0.437, 0.513],
	[35,   0.443, 0.516],
	[36,   0.434, 0.514],
	[37,   0.433, 0.527],
	[38,   0.430, 0.528],
	[39,   0.433, 0.522],
	[40,   0.435, 0.515],
	[41,   0.432, 0.511],
];
var ABAIXO_DO_PEITO = 0.035; // desloca a origem para baixo (fração da altura do vídeo)
// Mãos com os braços abertos (a partir de ~0:29.5): o fantasma vai de uma à outra.
var MAO_DISTANCIA = 0.30;  // distância horizontal do peito até cada mão
var MAO_Y = 0.74;
var FANTASMA_ARCO = 0.28;  // quanto o fantasma sobe ao passar pela frente do corpo

var COR_BASE = new THREE.Color(0x7a0010);   // vermelho escuro
var COR_PONTA = new THREE.Color(0xbbbbbb);  // cinza claro

// Núcleo: raios curtos que pulsam no peito.
var NUCLEO = { N: 24, BASE: 0.02, PULSO: 0.03 }; // comprimentos: fração da altura do vídeo

// Raios guiados pelo mouse
var FEIXE = {
	MAX: 240,       // raios no ar ao mesmo tempo
	VIDA: 3.5,      // s até o raio sumir
	DISPARO: 0.15,  // s para o raio ir do peito até o cursor
	PASSO: 6,       // px que o cursor anda entre um raio e outro
	GIRO: 0.18,     // rad/s: os raios giram em volta do peito
	Z_MAX: 350,     // a ponta fica entre o plano do vídeo e mais perto da câmera
	OPACIDADE: 0.7,
	ESPESSURA: 2,   // px
};

var mouseX = 0, mouseY = 0;  // px relativos ao centro da tela (y para baixo)
var mouseReal = false;       // o usuário já mexeu o mouse/toque

var windowHalfX = window.innerWidth / 2;
var windowHalfY = window.innerHeight / 2;

var camera, scene, renderer;
var layout = {};

// --- Tempo -----------------------------------------------------------------

var inicioSeq = parseFloat(params.get('inicio'));
var fimSeq = parseFloat(params.get('fim'));
var naSequencia = isFinite(inicioSeq) && isFinite(fimSeq);
var duracao = naSequencia ? fimSeq - inicioSeq : DURACAO_PADRAO;

function videoDaPagina() {
	try {
		if (window.parent !== window) {
			var v = window.parent.document.querySelector('.bg_video');
			if (v) return v;
		}
	} catch (e) {}
	return document.querySelector('.bg_video');
}

var video = videoDaPagina();
var relogio0 = performance.now();

function tempoLocal() {
	if (naSequencia && video) return video.currentTime - inicioSeq;
	return ((performance.now() - relogio0) / 1000) % (duracao + 1);
}

// Segundo do vídeo que define onde está o peito.
function tempoVideo() {
	if (naSequencia && video) return video.currentTime;
	return INICIO_PADRAO + tempoLocal();
}

function posicaoPeito(tv) {
	var T = PEITO_TRAJETO;
	if (tv <= T[0][0]) return { x: T[0][1], y: T[0][2] };
	for (var i = 1; i < T.length; i++) {
		if (tv < T[i][0]) {
			var a = T[i - 1], b = T[i];
			var p = (tv - a[0]) / (b[0] - a[0]);
			p = p * p * (3 - 2 * p);
			return { x: a[1] + (b[1] - a[1]) * p, y: a[2] + (b[2] - a[2]) * p };
		}
	}
	var ultimo = T[T.length - 1];
	return { x: ultimo[1], y: ultimo[2] };
}

// --- Layout: converte posições do vídeo para o mundo 3D (plano z = 0) ------

function calcularLayout() {
	var W = window.innerWidth, H = window.innerHeight;
	var aspecto = (video && video.videoWidth) ? video.videoWidth / video.videoHeight : 853 / 480;

	// O <video> usa o object-fit padrão (contain): pode ter faixas pretas.
	var vw = Math.min(W, H * aspecto), vh = vw / aspecto;
	var ox = (W - vw) / 2, oy = (H - vh) / 2;
	var k = 2 * CAM_Z * Math.tan(FOV / 2 * Math.PI / 180) / H; // unidades do mundo por px

	layout.W = W;
	layout.H = H;
	layout.k = k;
	layout.altura = vh * k; // altura do vídeo em unidades do mundo
	layout.mundo = function (nx, ny, alvo) {
		return alvo.set((ox + nx * vw - W / 2) * k, -(oy + ny * vh - H / 2) * k, 0);
	};
	layout.peitoNorm = posicaoPeito(tempoVideo());
	layout.peito = layout.mundo(layout.peitoNorm.x, layout.peitoNorm.y + ABAIXO_DO_PEITO, layout.peito || new THREE.Vector3());
}

// Ponto do mundo na profundidade z que aparece na posição (cx, cy) da tela.
function telaParaMundo(cx, cy, z, alvo) {
	var s = layout.k * (CAM_Z - z) / CAM_Z;
	return alvo.set(cx * s, cy * s, z);
}

// --- Utilidades --------------------------------------------------------------

function limitar(v) { return Math.max(0, Math.min(1, v)); }
function suave(v) { return v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2; }

// Batimento "tum-tum": dois pulsos curtos a cada BATIMENTO segundos (0 a ~1).
function batida(u) {
	var f = ((u % BATIMENTO) + BATIMENTO) % BATIMENTO / BATIMENTO;
	return Math.exp(-Math.pow((f - 0.1) / 0.06, 2)) + 0.6 * Math.exp(-Math.pow((f - 0.32) / 0.06, 2));
}

// 0 a 1: as linhas crescem no começo e voltam para o peito no fim.
function envelope(u) {
	var nasce = suave(limitar((u - NASCE_INICIO) / NASCE_DURACAO));
	var recolhe = 1 - suave(limitar((u - (duracao - RECOLHE)) / RECOLHE));
	return nasce * recolhe;
}

function direcaoAleatoria() {
	return new THREE.Vector3(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1).normalize();
}

// Geometria de segmentos soltos (LinePieces) com cor por vértice.
function criarLinhas(numVertices, opacidade) {
	var geometry = new THREE.Geometry();
	for (var i = 0; i < numVertices; i++) {
		geometry.vertices.push(new THREE.Vector3());
		geometry.colors.push(new THREE.Color());
	}
	var linhas = new THREE.Line(geometry, new THREE.LineBasicMaterial({
		vertexColors: THREE.VertexColors,
		transparent: true,
		opacity: opacidade,
		depthWrite: false,
	}), THREE.LinePieces);
	linhas.frustumCulled = false; // os vértices se movem; a caixa calculada no início não vale
	scene.add(linhas);
	return linhas;
}

function atualizarLinhas(linhas) {
	linhas.geometry.verticesNeedUpdate = true;
	linhas.geometry.colorsNeedUpdate = true;
}

// --- Cena --------------------------------------------------------------------

function init() {
	camera = new THREE.PerspectiveCamera( FOV, window.innerWidth / window.innerHeight, 1, 4000 );
	camera.position.z = CAM_Z;

	scene = new THREE.Scene();
	scene.add(camera);

	calcularLayout();
	criarNucleo();
	criarFeixe();

	renderer = new THREE.WebGLRenderer({ alpha: true });
	renderer.setSize( window.innerWidth, window.innerHeight );
	renderer.setClearColor( 0x000000, 0);

	document.body.appendChild( renderer.domElement );

	document.addEventListener( 'mousemove', onDocumentMouseMove, false );
	document.addEventListener( 'touchstart', onDocumentTouchStart, false );
	document.addEventListener( 'touchmove', onDocumentTouchMove, false );
	window.addEventListener( 'resize', onWindowResize, false );
}

function onWindowResize() {
	windowHalfX = window.innerWidth / 2;
	windowHalfY = window.innerHeight / 2;

	camera.aspect = window.innerWidth / window.innerHeight;
	camera.updateProjectionMatrix();
	renderer.setSize( window.innerWidth, window.innerHeight );
}

function onDocumentMouseMove(event) {
	mouseX = event.clientX - windowHalfX;
	mouseY = event.clientY - windowHalfY;
	mouseReal = true;
}

function onDocumentTouchStart( event ) {
	if ( event.touches.length > 1 ) {
		event.preventDefault();

		mouseX = event.touches[ 0 ].pageX - windowHalfX;
		mouseY = event.touches[ 0 ].pageY - windowHalfY;
		mouseReal = true;
	}
}

function onDocumentTouchMove( event ) {
	if ( event.touches.length == 1 ) {
		event.preventDefault();

		mouseX = event.touches[ 0 ].pageX - windowHalfX;
		mouseY = event.touches[ 0 ].pageY - windowHalfY;
		mouseReal = true;
	}
}

function animate() {
	requestAnimationFrame( animate );
	render();
	renderer.render( scene, camera );
}

// --- Cursor ------------------------------------------------------------------

var auxCursor = new THREE.Vector3();

// O real ou, se ninguém mexeu, um fantasma que vai de uma mão à outra passando
// pela frente do corpo. Em px relativos ao centro da tela, y para cima.
function cursorAtual(u) {
	if (mouseReal) return { x: mouseX, y: -mouseY };
	if (u < FANTASMA_APOS) return null;
	var fase = 2 * Math.PI * (u - FANTASMA_APOS) / FANTASMA_PERIODO;
	var a = Math.PI * (0.5 - 0.5 * Math.cos(fase)); // 0 (mão direita da tela) a PI (esquerda)
	layout.mundo(
		layout.peitoNorm.x + MAO_DISTANCIA * Math.cos(a),
		MAO_Y - FANTASMA_ARCO * Math.sin(a),
		auxCursor
	);
	return { x: auxCursor.x / layout.k, y: auxCursor.y / layout.k };
}

// --- Núcleo ------------------------------------------------------------------

var nucleo;

function criarNucleo() {
	nucleo = { dirs: [], linhas: criarLinhas(NUCLEO.N * 2, 0.7) };
	for (var i = 0; i < NUCLEO.N; i++) nucleo.dirs.push(direcaoAleatoria());
}

function renderNucleo(u, bat) {
	var g = nucleo.linhas.geometry;
	var aparece = limitar(u / 0.4) * (1 - limitar((u - duracao + RECOLHE) / RECOLHE) * 0.5);
	var comp = (NUCLEO.BASE + NUCLEO.PULSO * bat) * layout.altura * aparece;
	var o = layout.peito;
	for (var i = 0; i < NUCLEO.N; i++) {
		var d = nucleo.dirs[i];
		g.vertices[2 * i].copy(o);
		g.vertices[2 * i + 1].set(o.x + d.x * comp, o.y + d.y * comp, o.z + d.z * comp);
		g.colors[2 * i].copy(COR_BASE);
		g.colors[2 * i + 1].copy(COR_PONTA);
	}
	atualizarLinhas(nucleo.linhas);
}

// --- Feixe -----------------------------------------------------------

var feixe;

function criarFeixe() {
	feixe = { raios: [], proximo: 0, ultimo: null };
	for (var i = 0; i < FEIXE.MAX; i++) {
		// Cada raio é uma faixa fina (2 triângulos), não uma THREE.Line: a
		// espessura de linha do WebGL é ignorada no Windows (sempre 1 px).
		// Vértices: 0 e 1 na base (peito), 2 e 3 na ponta.
		var geometry = new THREE.Geometry();
		geometry.vertices.push(new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3());
		geometry.faces.push(
			new THREE.Face3(0, 1, 2, null, [COR_BASE, COR_BASE, COR_PONTA]),
			new THREE.Face3(2, 1, 3, null, [COR_PONTA, COR_BASE, COR_PONTA])
		);
		var linha = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
			vertexColors: THREE.VertexColors,
			side: THREE.DoubleSide,
			transparent: true,
			opacity: 0,
			depthWrite: false,
		}));
		linha.frustumCulled = false;
		linha.visible = false;
		scene.add(linha);
		feixe.raios.push({ linha: linha, rel: new THREE.Vector3(), nasceu: 0, vivo: false });
	}
}

var auxPonta = new THREE.Vector3();

function renderFeixe(u, cursor, env) {
	// Dispara um raio novo quando o cursor anda o bastante.
	if (cursor && env > 0) {
		var ult = feixe.ultimo;
		if (!ult || Math.abs(cursor.x - ult.x) + Math.abs(cursor.y - ult.y) >= FEIXE.PASSO) {
			var r = feixe.raios[feixe.proximo];
			feixe.proximo = (feixe.proximo + 1) % FEIXE.MAX;
			telaParaMundo(cursor.x, cursor.y, Math.random() * FEIXE.Z_MAX, auxPonta);
			r.rel.copy(auxPonta).sub(layout.peito);
			r.nasceu = u;
			r.vivo = true;
			feixe.ultimo = { x: cursor.x, y: cursor.y };
		}
	}

	var recolhe = 1 - suave(limitar((u - (duracao - RECOLHE)) / RECOLHE));
	var o = layout.peito;
	for (var i = 0; i < FEIXE.MAX; i++) {
		var raio = feixe.raios[i];
		var idade = u - raio.nasceu;
		// Voltar o vídeo (idade negativa) ou passar da vida apaga o raio.
		if (!raio.vivo || idade < 0 || idade > FEIXE.VIDA) {
			raio.vivo = false;
			raio.linha.visible = false;
			continue;
		}
		var ang = FEIXE.GIRO * idade;
		var cos = Math.cos(ang), sin = Math.sin(ang);
		var esticado = suave(limitar(idade / FEIXE.DISPARO)) * recolhe;
		var rx = raio.rel.x * cos - raio.rel.y * sin;
		var ry = raio.rel.x * sin + raio.rel.y * cos;
		var px = rx * esticado, py = ry * esticado, pz = raio.rel.z * esticado;

		// Perpendicular ao raio na tela, com a espessura em px: na ponta (mais
		// perto da câmera) a largura no mundo diminui para dar os mesmos px.
		var comp = Math.sqrt(px * px + py * py) || 1;
		var nx = -py / comp, ny = px / comp;
		var meiaBase = FEIXE.ESPESSURA / 2 * layout.k;
		var meiaPonta = meiaBase * (CAM_Z - (o.z + pz)) / CAM_Z;

		var g = raio.linha.geometry;
		g.vertices[0].set(o.x + nx * meiaBase, o.y + ny * meiaBase, o.z);
		g.vertices[1].set(o.x - nx * meiaBase, o.y - ny * meiaBase, o.z);
		g.vertices[2].set(o.x + px + nx * meiaPonta, o.y + py + ny * meiaPonta, o.z + pz);
		g.vertices[3].set(o.x + px - nx * meiaPonta, o.y + py - ny * meiaPonta, o.z + pz);
		g.verticesNeedUpdate = true;
		raio.linha.material.opacity = FEIXE.OPACIDADE * Math.pow(1 - idade / FEIXE.VIDA, 1.5);
		raio.linha.visible = true;
	}
}

// --- Animação ----------------------------------------------------------------

function render() {
	calcularLayout();
	var u = tempoLocal();
	var env = envelope(u);
	var cursor = cursorAtual(u);

	renderNucleo(u, batida(u));
	renderFeixe(u, cursor, env);
}

// Só no fim: render() usa variáveis declaradas acima.
init();
animate();
