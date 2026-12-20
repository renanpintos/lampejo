// Efeito 6 (objetoLines): constelação de abertura.
//
// Linha do tempo, em segundos desde o início do efeito:
//   0 a FORMACAO          as bolinhas nascem sobre o título "LAMPEJO.II" e voam
//                         até formar uma esfera em volta da cabeça.
//   até INICIO_EXPLOSAO   a esfera gira devagar, inclina na direção do mouse e
//                         as bolinhas fogem do cursor. Se ninguém mexer o mouse,
//                         um cursor "fantasma" demonstra a interação.
//   INICIO_EXPLOSAO ao fim  a esfera explode (abre rápido em ESTOURO segundos)
//                         e continua crescendo até o efeito sumir.
//
// Cor por profundidade: bolinhas da frente cinza claro, as do fundo vermelho escuro.
//
// Na sequência (Lampejo_sequencia.html), o tempo vem do vídeo da página e o
// sequenciador passa `inicio` e `fim` na URL, então pausa e seek mantêm a
// coreografia em sincronia. Fora dela (página de teste) usa um relógio próprio
// em loop.

var NUM_BOLINHAS = 200;
var FOV = 80, CAM_Z = 1000;

var FORMACAO = 2.5;        // s: voo do título até a esfera
var ATRASO_MAX = 0.8;      // s: atraso aleatório de cada bolinha no voo
var INICIO_EXPLOSAO = 16;  // s desde o início do efeito (efeito entra em 0:01 -> explode em 0:17)
var ESTOURO = 1.5;         // s: abertura rápida do começo da explosão
var ABRE_ESTOURO = 1.5;    // quanto o raio cresce no estouro (+150%)
var ABRE_FINAL = 4.5;      // quanto mais cresce até o fim do efeito (+450%)
var DURACAO_PADRAO = 22;   // s: ciclo fora da sequência

// Posições no quadro do vídeo (0 a 1), medidas no lampejo.II.menor.mp4.
var TITULO = { x0: 0.29, x1: 0.65, y0: 0.11, y1: 0.19 };
// Centro do pano branco da cabeça ao longo do vídeo: [segundo do vídeo, x, y].
// Medido pelos pixels claros na faixa da cabeça; a esfera segue estes pontos.
var CABECA_TRAJETO = [
	[0,    0.485, 0.277],
	[7.5,  0.489, 0.275],
	[8,    0.493, 0.280],
	[8.5,  0.460, 0.281],
	[9,    0.408, 0.293],
	[10,   0.393, 0.294],
	[10.5, 0.394, 0.293],
	[11,   0.423, 0.284],
	[11.5, 0.451, 0.284],
	[12.5, 0.463, 0.287],
	[13.5, 0.455, 0.295],
	[14.5, 0.440, 0.290],
	[15.5, 0.420, 0.290],
	[16.5, 0.390, 0.300],
	[17,   0.390, 0.300],
	[17.5, 0.430, 0.280],
	[18.5, 0.460, 0.280],
	[20,   0.470, 0.290],
	[21,   0.410, 0.280],
	[22,   0.400, 0.280],
	[23,   0.450, 0.280],
	[24,   0.410, 0.280],
	[25,   0.440, 0.280],
	[29,   0.430, 0.280],
];
var ABAIXO_DA_CABECA = 0.04; // desloca a esfera para baixo (fração da altura do vídeo)
var RAIO_ESFERA = 0.17;      // fração da altura do vídeo (0.2 já encosta no topo da tela)
var RAIO_BOLINHA = 0.005;    // fração da altura da tela
var RAIO_REPULSAO = 0.12;    // fração da altura da tela
var FORCA_REPULSAO = 0.35;   // quanto a bolinha se afasta do centro (fração do raio)

var COR_FRENTE = new THREE.Color(0xbbbbbb); // cinza claro
var COR_FUNDO = new THREE.Color(0x7a0010);  // vermelho escuro

var mouseX = 0, mouseY = 0;  // px relativos ao centro da tela (y para baixo)
var mouseReal = false;       // o usuário já mexeu o mouse/toque

var windowHalfX = window.innerWidth / 2;
var windowHalfY = window.innerHeight / 2;

var camera, scene, renderer;
var pontos = [];
var linha;
var layout = {};

// --- Tempo -----------------------------------------------------------------

var params = new URLSearchParams(window.location.search);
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

// Posição da cabeça (0 a 1 no quadro) no segundo tv do vídeo, interpolando
// suavemente entre os pontos de CABECA_TRAJETO.
function posicaoCabeca(tv) {
	var T = CABECA_TRAJETO;
	if (tv <= T[0][0]) return { x: T[0][1], y: T[0][2] };
	for (var i = 1; i < T.length; i++) {
		if (tv < T[i][0]) {
			var a = T[i - 1], b = T[i];
			var p = (tv - a[0]) / (b[0] - a[0]);
			p = p * p * (3 - 2 * p); // suaviza a entrada e a saída de cada trecho
			return { x: a[1] + (b[1] - a[1]) * p, y: a[2] + (b[2] - a[2]) * p };
		}
	}
	var ultimo = T[T.length - 1];
	return { x: ultimo[1], y: ultimo[2] };
}

// Segundo atual do vídeo (a cabeça depende do vídeo, não do relógio do efeito).
function tempoVideo() {
	if (video) return video.currentTime;
	return tempoLocal() + (naSequencia ? inicioSeq : 1);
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
	layout.mundo = function (nx, ny, alvo) {
		return alvo.set((ox + nx * vw - W / 2) * k, -(oy + ny * vh - H / 2) * k, 0);
	};
	var cabeca = posicaoCabeca(tempoVideo());
	layout.centro = layout.mundo(cabeca.x, cabeca.y + ABAIXO_DA_CABECA, layout.centro || new THREE.Vector3());
	layout.raio = RAIO_ESFERA * vh * k;
	layout.escalaBolinha = RAIO_BOLINHA * H * k;
}

// Posição na tela (px, y para cima, relativa ao centro) de um ponto do mundo.
function paraTela(p, alvo) {
	var s = CAM_Z / (layout.k * (CAM_Z - p.z));
	alvo.x = p.x * s;
	alvo.y = p.y * s;
	return alvo;
}

// --- Cena --------------------------------------------------------------------

function init() {
	camera = new THREE.PerspectiveCamera( FOV, window.innerWidth / window.innerHeight, 1, 4000 );
	camera.position.z = CAM_Z;

	scene = new THREE.Scene();
	scene.add(camera);

	calcularLayout();
	bolinhas();

	renderer = new THREE.WebGLRenderer({ alpha: true });
	renderer.setSize( window.innerWidth, window.innerHeight );
	renderer.setClearColor( 0x000000, 0);

	document.body.appendChild( renderer.domElement );

	document.addEventListener( 'mousemove', onDocumentMouseMove, false );
	document.addEventListener( 'touchstart', onDocumentTouchStart, false );
	document.addEventListener( 'touchmove', onDocumentTouchMove, false );
	window.addEventListener( 'resize', onWindowResize, false );
}

function bolinhas() {
	var circulo = new THREE.CircleGeometry( 1, 32 );
	var geometry = new THREE.Geometry();

	for ( var i = 0; i < NUM_BOLINHAS; i ++ ) {
		var dir = new THREE.Vector3( Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1 ).normalize();
		var mesh = new THREE.Mesh( circulo, new THREE.MeshBasicMaterial( { color: COR_FRENTE } ) );
		scene.add( mesh );

		var cor = COR_FRENTE.clone();
		geometry.vertices.push( mesh.position );
		geometry.colors.push( cor );

		pontos.push({
			dir: dir,
			jitter: 1 + Math.random() * 0.02,
			origem: {
				x: TITULO.x0 + Math.random() * (TITULO.x1 - TITULO.x0),
				y: TITULO.y0 + Math.random() * (TITULO.y1 - TITULO.y0),
			},
			atraso: Math.random() * ATRASO_MAX,
			empurrao: 0,
			mesh: mesh,
			cor: cor,
		});
	}

	linha = new THREE.Line( geometry, new THREE.LineBasicMaterial({
		vertexColors: THREE.VertexColors,
		opacity: 0.35,
		transparent: true,
	}) );
	linha.frustumCulled = false; // os vértices se movem; a caixa calculada no início não vale
	scene.add( linha );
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

// --- Animação ----------------------------------------------------------------

var giro = 0, inclinaX = 0, inclinaY = 0;
var anterior = performance.now();
var euler = new THREE.Euler();
var dirAtual = new THREE.Vector3();
var naEsfera = new THREE.Vector3();
var noTitulo = new THREE.Vector3();
var tela = { x: 0, y: 0 };

function limitar(v) { return Math.max(0, Math.min(1, v)); }
function suave(v) { return v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2; }

function render() {
	var agora = performance.now();
	var dt = Math.min(0.1, (agora - anterior) / 1000);
	anterior = agora;

	calcularLayout();
	var u = tempoLocal();
	var centro = layout.centro, raio = layout.raio;

	// Cursor que move a esfera: o real ou, se ninguém mexeu, um fantasma
	// circulando a esfera (só depois que ela se formou).
	var cursor = null;
	if (mouseReal) {
		cursor = { x: mouseX, y: -mouseY };
	} else if (u > FORMACAO + 1) {
		var a = (u - FORMACAO - 1) * 1.3;
		var raioPx = raio / layout.k;
		cursor = {
			x: centro.x / layout.k + Math.cos(a) * raioPx * 1.1,
			y: centro.y / layout.k + Math.sin(a) * raioPx * 0.8,
		};
	}

	// Giro lento + inclinação suave na direção do cursor.
	giro += dt * 0.15;
	var alvoX = cursor ? -cursor.y / (layout.H / 2) * 0.5 : 0;
	var alvoY = cursor ? cursor.x / (layout.W / 2) * 0.7 : 0;
	var f = Math.min(1, dt * 3);
	inclinaX += (alvoX - inclinaX) * f;
	inclinaY += (alvoY - inclinaY) * f;
	euler.set(inclinaX, giro + inclinaY, 0);

	// Explosão: um estouro rápido e depois crescimento contínuo até o fim.
	var explodindo = u >= INICIO_EXPLOSAO;
	var estouro = 1 - Math.pow(1 - limitar((u - INICIO_EXPLOSAO) / ESTOURO), 3);
	var cresce = limitar((u - INICIO_EXPLOSAO) / Math.max(0.001, duracao - INICIO_EXPLOSAO));
	var abre = 1 + ABRE_ESTOURO * estouro + ABRE_FINAL * cresce;
	var raioRepulsao = RAIO_REPULSAO * layout.H;
	var aparece = limitar(u / 0.4); // as bolinhas crescem ao nascer

	for (var i = 0; i < pontos.length; i++) {
		var p = pontos[i];

		dirAtual.copy(p.dir).applyEuler(euler);
		naEsfera.copy(dirAtual).multiplyScalar(raio * p.jitter).add(centro);

		// Repulsão: perto do cursor (na tela), a bolinha se afasta do centro.
		var alvoEmpurrao = 0;
		if (cursor && !explodindo) {
			paraTela(naEsfera, tela);
			var d = Math.sqrt((tela.x - cursor.x) * (tela.x - cursor.x) + (tela.y - cursor.y) * (tela.y - cursor.y));
			if (d < raioRepulsao) alvoEmpurrao = 1 - d / raioRepulsao;
		}
		p.empurrao += (alvoEmpurrao - p.empurrao) * Math.min(1, dt * 6);

		var r = raio * p.jitter * (1 + FORCA_REPULSAO * p.empurrao);
		naEsfera.set(
			centro.x + dirAtual.x * r * abre,
			centro.y + dirAtual.y * r * abre,
			dirAtual.z * r * (1 + 0.2 * (abre - 1)) // menos em z, para não passar da câmera
		);

		// Formação: do título até a esfera.
		var pf = limitar((u - p.atraso) / (FORMACAO - ATRASO_MAX));
		var e = suave(pf);
		layout.mundo(p.origem.x, p.origem.y, noTitulo);
		p.mesh.position.copy(noTitulo).lerp(naEsfera, e);

		var s = layout.escalaBolinha * aparece;
		p.mesh.scale.set(s, s, s);

		// Cor por profundidade; cor da frente enquanto ainda está no título.
		var frente = (dirAtual.z + 1) / 2;
		p.cor.copy(COR_FUNDO).lerp(COR_FRENTE, 1 - e + e * frente);
		p.mesh.material.color.copy(p.cor);
	}

	linha.geometry.verticesNeedUpdate = true;
	linha.geometry.colorsNeedUpdate = true;
}

// Só no fim: render() usa variáveis declaradas acima.
init();
animate();
