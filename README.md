# TP Redis – API Express + MongoDB + cache Redis

API Express qui importe les produits de [dummyjson.com](https://dummyjson.com/products) dans MongoDB et met en cache les réponses de `/products` avec Redis.

Auteur : Nassim BAKKAS

## Endpoints

| Méthode | URL | Rôle |
|---|---|---|
| GET | `/seed/products` | Ajoute dans MongoDB tous les produits de dummyjson.com qui n'y sont pas encore |
| GET | `/products?limit=30&skip=0` | Renvoie les produits stockés dans MongoDB (pagination avec `limit` et `skip`) |

Chaque réponse d'une URL qui commence par `/products` contient en plus :
- `cache` : `"MISS"` si la réponse vient de MongoDB, `"HIT"` si elle vient de Redis ;
- `duration` : la durée de traitement de la requête.

La clé de cache est l'URL complète (par exemple `/products?limit=5&skip=10`), et une entrée expire après 60 secondes.

## Prérequis

- Node.js 18 ou plus (pour `fetch`)
- Docker (pour MongoDB et Redis)

## Installation et lancement

```bash
# 0. Récupérer le projet
git clone https://github.com/nassim-bakkas/nassim-bakkas-tp-redis.git
cd nassim-bakkas-tp-redis

# 1. Démarrer MongoDB et Redis
docker compose up -d

# 2. Installer les dépendances
npm install

# 3. Lancer l'API
npm start
```

L'API écoute sur `http://localhost:3000`. Les adresses peuvent être changées avec les variables `PORT`, `MONGO_URL` et `REDIS_URL`.

## Exemple

```bash
curl http://localhost:3000/seed/products
# {"total":194,"inserted":194,"alreadyPresent":0,"duration":"896ms"}

curl "http://localhost:3000/products?limit=2&skip=0"
# {"products":[...],"total":194,"skip":0,"limit":2,"cache":"MISS","duration":"21ms"}

curl "http://localhost:3000/products?limit=2&skip=0"
# {"products":[...],"total":194,"skip":0,"limit":2,"cache":"HIT","duration":"1ms"}
```

## Packages utilisés

- `express` : serveur HTTP
- `mongodb` : driver officiel MongoDB
- `redis` : client Redis
