var mouseX = 0, mouseY = 0;

var windowHalfX = window.innerWidth / 2;
var windowHalfY = window.innerHeight / 2;

var camera, scene, renderer;

var lines = [];

init();
animate();

function init() {
	camera = new THREE.PerspectiveCamera( 80, window.innerWidth / window.innerHeight, 1, 4000 );
	camera.position.z = 1000;

	scene = new THREE.Scene();
	scene.add(camera);

	linhas();

	renderer = new THREE.WebGLRenderer({ alpha: true });
	renderer.setSize( window.innerWidth, window.innerHeight );
	renderer.setClearColor( 0x000000, 0);

	document.body.appendChild( renderer.domElement );

	document.addEventListener( 'mousemove', onDocumentMouseMove, false );
	document.addEventListener( 'touchstart', onDocumentTouchStart, false );
	document.addEventListener( 'touchmove', onDocumentTouchMove, false );
	window.addEventListener( 'resize', onWindowResize, false );
}

// Quatro linhas, uma saindo de cada canto da tela, que se encontram no mouse
function linhas() {
	var branco = 0xffffff;
	var material = new THREE.LineBasicMaterial( { color: branco } );

	for ( var i = 0; i < 4; i ++ ) {
		var geometry = new THREE.Geometry();
		geometry.vertices.push(
			new THREE.Vector3( 0, 0, 0 ),
			new THREE.Vector3( 0, 0, 0 )
		);

		var line = new THREE.Line( geometry, material );
		lines.push( line );
		scene.add( line );
	}
}

// Converte uma posição em pixels (relativa ao centro da tela) para o plano z = 0
function telaParaMundo( x, y, alvo ) {
	var meiaAltura = camera.position.z * Math.tan( degInRad( camera.fov / 2 ) );
	var escala = meiaAltura / windowHalfY;
	return alvo.set( x * escala, -y * escala, 0 );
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
}

function onDocumentTouchStart( event ) {
	if ( event.touches.length > 1 ) {
		event.preventDefault();

		mouseX = event.touches[ 0 ].pageX - windowHalfX;
		mouseY = event.touches[ 0 ].pageY - windowHalfY;
	}
}

function onDocumentTouchMove( event ) {
	if ( event.touches.length == 1 ) {
		event.preventDefault();

		mouseX = event.touches[ 0 ].pageX - windowHalfX;
		mouseY = event.touches[ 0 ].pageY - windowHalfY;
	}
}

function animate() {
	requestAnimationFrame( animate );
	render();
	renderer.render( scene, camera );
}

function render() {
	var cantos = [
		[ -windowHalfX, -windowHalfY ],
		[  windowHalfX, -windowHalfY ],
		[  windowHalfX,  windowHalfY ],
		[ -windowHalfX,  windowHalfY ]
	];

	for ( var i = 0; i < lines.length; i ++ ) {
		var geometry = lines[ i ].geometry;
		telaParaMundo( cantos[ i ][ 0 ], cantos[ i ][ 1 ], geometry.vertices[ 0 ] );
		telaParaMundo( mouseX, mouseY, geometry.vertices[ 1 ] );
		geometry.verticesNeedUpdate = true;
	}
}

function degInRad(deg) {
	return deg * Math.PI / 180;
}
