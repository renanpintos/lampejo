# Lampejo
Projeto de Arte e Tecnologia - UFCG 2015


## Deploy
A página publicada no GitHub Pages é gerada a partir da branch **`development`**, não da `master`.
Todo push no `development` dispara o workflow `.github/workflows/deploy.yml`, que faz o build do `frontend` e publica o resultado.
Ou seja: o que está no `development` é o que está no ar.

Fluxo de branches: branches de feature → `development` (vai ao ar) → `master`.

## Project structure
![alt text](image.png)

## Running 
Access the project directory (e.g., `lampejo/`) and run:

### Frontend Project

Run:
```bash
cd frontend
```

```bash
npm install
```

```bash
npm run dev
```


### Backend Project
O backend é um esqueleto em Express (uma rota, `GET /api/mensagem`) e ainda não é usado pelo frontend nem pelo deploy.

Run: 
```bash
cd backend
```

```bash
npm install
```

```bash
npm start
```


## Access the page:
Frontend: http://localhost:5173/

Backend: http://localhost:3000