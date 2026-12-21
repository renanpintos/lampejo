# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Lampejo: projeto de Arte e Tecnologia (UFCG, 2015) portado para a web. Cenas interativas em Three.js abertas a partir de um menu em React.

## Preferências

- Responder em português.
- Não fazer commit, push ou abrir PR sem o usuário pedir.

## Comandos

```bash
cd frontend && npm install && npm run dev   # http://localhost:5173/
cd frontend && npm run build                # gera frontend/dist (base /lampejo/)
cd frontend && npm run lint
cd backend && npm install && npm start      # http://localhost:3000
```

Não há testes automatizados.

O `eslint.config.js` só ignora `dist`, então o `npm run lint` também passa por `public/js/` (inclusive o Three.js vendorizado) e gera muito ruído. Para checar só o React, rode `npx eslint src`.

## Estrutura

- `frontend/src/App.jsx`: menu React. Tela inicial com o título, o botão Play e um link para a tela de testes (`#efeitos`), que lista os efeitos (`EFEITOS`); cada item abre `Lampejo_index.html?version=N`. O fundo animado das duas telas (constelação do efeito 6 e raios do efeito 3, em canvas 2D) fica em `frontend/src/Fundo.jsx`; cores e fonte (Syne, do Google Fonts) em `src/index.css`.
- `frontend/public/Lampejo_index.html`: carrega `js/build/three.js` e escolhe o script da cena pelo parâmetro `version`. O mapa versão → script fica em `js/efeitos.js` (`LAMPEJO_EFEITOS`).
- Botão "Play" da tela inicial → `Lampejo_sequencia.html`: vídeo + controlador (`js/videoControles.js`) + `js/sequenciador.js`, que liga e desliga efeitos conforme `video.currentTime` (lista `SEQUENCIA`). Cada efeito roda num iframe transparente (`efeito.html?version=N`), porque os scripts usam os mesmos globais e não têm como ser desligados. Os iframes têm `pointer-events: none` e o sequenciador repassa mouse/toque para eles como `mousemove`. Cada item aceita `fadeIn`/`fadeOut` (s). O iframe recebe `&inicio=&fim=` na URL: um efeito pode ler o `currentTime` do vídeo da página pai (`window.parent`) para sincronizar a própria animação (ver `objetoLines.js`).
- `frontend/public/js/*.js`: uma cena por arquivo, em JavaScript puro com `THREE` global (sem módulos nem React). A versão vendorizada do Three.js fica em `js/build/`; as libs auxiliares ficam em `js/libs/` e `js/renderers/`.
- `frontend/public/{images,videos,css}`: assets estáticos.
- `backend/`: esqueleto em Express (`GET /api/mensagem`). Nem o frontend nem o deploy usam.

O Three.js vendorizado é a **r69** (2014). As cenas usam essa API antiga (`THREE.Geometry`, `geometry.vertices`, materiais e construtores da época), então não aplique exemplos nem documentação do Three.js atual. O Vite copia `public/` sem bundling.

`custom_effects/`, `lib_examples/` e `js/teste/` não são referenciados pelo menu nem pelo `Lampejo_index.html`: são material de referência ou legado.

Para adicionar uma cena, crie `frontend/public/js/<cena>.js`, registre-a em `LAMPEJO_EFEITOS` (`js/efeitos.js`), e adicione a versão e um nome em `EFEITOS` no `App.jsx` (o item da tela de testes é gerado a partir dela).

## Caminhos e base

`vite.config.js` usa a base `/lampejo/` no build e `/` em dev. No React, monte URLs de assets com `import.meta.env.BASE_URL`. Dentro de `public/`, use caminhos relativos (ex.: `js/...`), nunca absolutos (`/js/...`), senão quebram no GitHub Pages.

## Git e deploy

- Fluxo: branches de feature → `development` → `master`.
- Todo push na `development` dispara `.github/workflows/deploy.yml`, que publica o frontend no GitHub Pages. O que está na `development` é o que está no ar.
- Usuário git deste repo: `renanpintos` (configurado localmente; o global é outro).
