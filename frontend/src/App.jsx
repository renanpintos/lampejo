import { useEffect, useState } from 'react'
import './App.css'

const PLAY_IMG = `${import.meta.env.BASE_URL}images/play_branco.jpg`;
const VERSOES = ['1', '2', '3', '4', '5', '6', '7'];
const HASH_EFEITOS = '#efeitos';

function TelaInicial() {
  const irParaEfeitos = () => { window.location.hash = HASH_EFEITOS; };

  // Abre a apresentação completa: vídeo + sequência de efeitos (js/sequenciador.js).
  const iniciarSequencia = () => {
    window.location.href = `${import.meta.env.BASE_URL}Lampejo_sequencia.html`;
  };

  return (
    <div className="tela-inicial">
      <div className="header">
        <h1>Lampejo</h1>
      </div>

      <div className="tela-inicial-centro">
        <button id="play-button" className="play-button" onClick={iniciarSequencia}>
          <img src={PLAY_IMG} alt="Play"/>
          Play
        </button>
      </div>

      <button className="play-button botao-teste-efeitos" onClick={irParaEfeitos}>
        Teste todos os efeitos
      </button>
    </div>
  );
}

function TesteEfeitos() {
  const iniciarLampejo = (version) => {
    window.location.href = `${import.meta.env.BASE_URL}Lampejo_index.html?version=${version}`;
  };

  return (
    <>
    <div className="header">
      <h1>Teste de efeitos visuais</h1>
    </div>

    <div className="card">
      {VERSOES.map((v) => (
        <button key={v} id={`play-button${v}`} className="play-button" onClick={() => iniciarLampejo(v)}>
          <img src={PLAY_IMG} alt={`Play Lampejo 0${v}`}/>
          Play Lampejo {v}
        </button>
      ))}
    </div>
    </>
  );
}

function App() {
  const [hash, setHash] = useState(window.location.hash);

  useEffect(() => {
    const onHashChange = () => setHash(window.location.hash);
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  if (hash === HASH_EFEITOS) {
    return <TesteEfeitos />;
  }

  return <TelaInicial />;
}

export default App
