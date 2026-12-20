// Mapa versão -> script do efeito. Usado por Lampejo_index.html e efeito.html.
var LAMPEJO_EFEITOS = {
	'1': 'js/linhasMao.js',
	'2': 'js/aprisionado.js',
	'3': 'js/linhasPeito.js',
	'4': 'js/objetoMao.js',
	'5': 'js/linhasMouse.js',
	'6': 'js/objetoLines.js',
	'7': 'js/objetoCabeca.js',
};

// Carrega no <body> o script do efeito pedido (versão inválida ou ausente -> 1).
function carregarEfeito(version) {
	var script = document.createElement('script');
	script.src = LAMPEJO_EFEITOS[version] || LAMPEJO_EFEITOS['1'];
	document.body.appendChild(script);
}
