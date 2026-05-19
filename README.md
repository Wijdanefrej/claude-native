# Claude + Express.js: produits cosmetiques

Projet simple avec Express.js pour consommer l'API Claude.

Quand tu cliques sur le bouton dans la page web, Express appelle Claude et affiche une liste de produits cosmetiques.

## Lancer avec Docker

Crée un fichier `.env` :

```env
ANTHROPIC_API_KEY=ta_cle_api_claude
PORT=3000
```

Puis lance le projet :

```bash
docker compose up --build
```

Ouvre ensuite :

```text
http://localhost:3000
```

Pour arrêter le projet :

```bash
docker compose down
```

## Lancer sans Docker

### Installation

```bash
cd C:\Users\hafss\backend\claude-express-api
npm install
```

### Configuration

Crée un fichier `.env` :

```env
ANTHROPIC_API_KEY=ta_cle_api_claude
PORT=3000
```

Tu peux aussi copier `.env.example` puis modifier la valeur de `ANTHROPIC_API_KEY`.

### Lancer le projet

```bash
npm run dev
```

Puis ouvre :

```text
http://localhost:3000
```

## Route utilisee par le bouton

```http
GET /api/cosmetics
```

Cette route demande a Claude une liste de produits cosmetiques et retourne :

```json
{
  "products": "1. Creme hydratante...",
  "usage": {
    "input_tokens": 35,
    "output_tokens": 250
  }
}
```

## Route bonus

Tu peux aussi envoyer ton propre message a Claude :

```http
POST /api/chat
```

Body :

```json
{
  "message": "Donne moi 5 produits pour une routine skincare."
}
```
