var mouseX = 0, mouseY = 0;

var windowHalfX = window.innerWidth / 2;
var windowHalfY = window.innerHeight / 2;

var camera, scene, renderer;

var obj = new THREE.Object3D();

var branco = 0xffffff;
var materialLinha = new THREE.LineBasicMaterial( { color: branco } );

// Limite de linhas na tela: as mais antigas saem quando novas entram
var MAX_LINHAS = 1000;
var ultimoMouseX = null, ultimoMouseY = null;

init();
animate();

function init() {
	camera = new THREE.PerspectiveCamera( 80, window.innerWidth / window.innerHeight, 1, 4000 );
	camera.position.z = 1000;

	scene = new THREE.Scene();
	scene.add(camera);

	obj.position.y = 0;
	obj.position.x = -180;
	scene.add( obj );

	renderer = new THREE.WebGLRenderer({ alpha: true });
	renderer.setSize( window.innerWidth, window.innerHeight );
	renderer.setClearColor( 0x000000, 0);

	document.body.appendChild( renderer.domElement );

	document.addEventListener( 'mousemove', onDocumentMouseMove, false );
	document.addEventListener( 'touchstart', onDocumentTouchStart, false );
	document.addEventListener( 'touchmove', onDocumentTouchMove, false );
	window.addEventListener( 'resize', onWindowResize, false );
}

function linhas() {
	// Mouse parado geraria uma linha idêntica à anterior
	if ( mouseX === ultimoMouseX && mouseY === ultimoMouseY ) return;
	ultimoMouseX = mouseX;
	ultimoMouseY = mouseY;

	var geometry = new THREE.Geometry();
	geometry.vertices.push(
		new THREE.Vector3( 0, 0, 0 ),
		new THREE.Vector3( mouseX, -mouseY*1.5, 500 )
	);
	obj.add( new THREE.Line( geometry, materialLinha ) );

	if ( obj.children.length > MAX_LINHAS ) {
		var antiga = obj.children[ 0 ];
		obj.remove( antiga );
		antiga.geometry.dispose();
	}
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
	linhas();

	obj.rotateOnAxis((new THREE.Vector3(0, 0, 1)).normalize(), degInRad(0.3));
}

function degInRad(deg) {
	return deg * Math.PI / 180;
}
