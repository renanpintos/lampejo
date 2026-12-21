import { useEffect, useRef, useState } from 'react'
import Fundo from './Fundo.jsx'
import './App.css'

const BASE = import.meta.env.BASE_URL;
const HASH_EFEITOS = '#efeitos';

// Efeitos da página de teste: `versao` é o parâmetro de Lampejo_index.html
// (mapa em public/js/efeitos.js).
const EFEITOS = [
  { versao: '1', nome: 'Linhas da mão' },
  { versao: '2', nome: 'Aprisionado' },
  { versao: '3', nome: 'Raios do peito' },
  { versao: '4', nome: 'Objeto na mão' },
  { versao: '5', nome: 'Linhas do mouse' },
  { versao: '6', nome: 'Constelação' },
  { versao: '7', nome: 'Objeto na cabeça' },
];

function TelaInicial() {
  const playRef = useRef(null);

  // Abre a apresentação completa: vídeo + sequência de efeitos (js/sequenciador.js).
  const iniciarSequencia = () => {
    window.location.href = `${BASE}Lampejo_sequencia.html`;
  };

  return (
    <>
      <Fundo centroRef={playRef} raios />
      <main className="inicio">
        <h1 className="titulo">LAMPEJO.II</h1>

        <div className="centro">
          <button ref={playRef} id="play-button" className="play" onClick={iniciarSequencia}>
            <svg viewBox="0 0 120 120" aria-hidden="true">
              <circle className="anel" cx="60" cy="60" r="57" />
              <circle className="nucleo" cx="60" cy="60" r="44" />
              <path className="seta" d="M51 42 L79 60 L51 78 Z" />
            </svg>
            <span className="play-rotulo">Assistir</span>
          </button>
          <p className="dica">Durante o vídeo, mova o mouse: os efeitos respondem a você.</p>
        </div>

        <footer className="rodape">
          <p>Arte e Tecnologia, UFCG, 2015</p>
          <a className="link" href={HASH_EFEITOS}>Testar os efeitos</a>
        </footer>
      </main>
    </>
  );
}

function TesteEfeitos() {
  return (
    <>
      <Fundo cx={0.78} cy={0.5} className="fundo--discreto" />
      <main className="efeitos">
        <a className="link" href="#">Voltar ao início</a>
        <h1>Efeitos</h1>
        <p className="intro">
          Cada efeito abre sozinho sobre o vídeo, em loop, para ver como ele está
          sem assistir à sequência inteira.
        </p>

        <ol className="lista">
          {EFEITOS.map(({ versao, nome }) => (
            <li key={versao}>
              <a id={`play-button${versao}`} href={`${BASE}Lampejo_index.html?version=${versao}`}>
                <span className="num">{versao.padStart(2, '0')}</span>
                <span className="nome">{nome}</span>
                <span className="abrir">Abrir</span>
              </a>
            </li>
          ))}
        </ol>
      </main>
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
