var mouseX = 0, mouseY = 0;

var windowHalfX = window.innerWidth / 2;
var windowHalfY = window.innerHeight / 2;

var rotationCamera, camera, scene, renderer;

var obj = new THREE.Object3D();

init();
animate();

function init() {
	camera = new THREE.PerspectiveCamera( 80, window.innerWidth / window.innerHeight, 1, 4000 );
	camera.position.z = 3000;

	scene = new THREE.Scene();
	scene.add(camera);

	bolinhas();

	obj.position.y = 1900;
	obj.position.x = -650;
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

function bolinhas() {
	var particle;
	var branco = 0xffffff;
	var numeroBolinhas = 20;
	var raio = 2.5;

	var circulo = new THREE.CircleGeometry( raio, 64 );
	var material = new THREE.MeshBasicMaterial( { color: branco } );

	var geometry = new THREE.Geometry();

	for ( var i = 0; i < numeroBolinhas; i ++ ) {
		particle = new THREE.Mesh( circulo, material );
		particle.position.x = Math.random() * 2 - 1;
		particle.position.y = Math.random() * 2 - 1;
		particle.position.z = Math.random() * 2 - 1;
		particle.position.normalize();
		particle.position.multiplyScalar( Math.random() * 10 + 450 );
		particle.scale.x = particle.scale.y = 10;

		obj.add(particle);
		geometry.vertices.push( particle.position );
	}

	var line = new THREE.Line( geometry, new THREE.LineBasicMaterial( { color: branco, opacity: 0.5, transparent: true } ) );
	obj.add( line );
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
	rotationCamera = mouseX + mouseY;

	obj.rotateOnAxis((new THREE.Vector3(0, 0, 1)).normalize(), degInRad(rotationCamera*.005));
}

function degInRad(deg) {
	return deg * Math.PI / 180;
}
