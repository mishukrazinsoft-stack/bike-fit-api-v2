# Bike Fit API v2

A full-stack Node.js Express MVC project with MongoDB/Mongoose for bike size and geometry recommendation.

Version 2 includes:

- REST API backend
- MongoDB/Mongoose models
- JWT authentication
- Admin-protected CRUD APIs
- Public bike-fit frontend
- Browser admin panel
- Dashboard stats API
- Recommendation history
- Bike comparison API
- Advanced geometry scoring engine
- Seed data
- Docker Compose MongoDB setup
- Postman/API examples

---

## Main URLs

After running the server:

```txt
Frontend:      http://localhost:5000
Admin Panel:   http://localhost:5000/admin.html
API Health:    http://localhost:5000/api/health
API Base URL:  http://localhost:5000/api
```

---

## Tech Stack

| Layer | Tool |
|---|---|
| Runtime | Node.js |
| Framework | Express.js |
| Pattern | MVC |
| Database | MongoDB |
| ODM | Mongoose |
| Auth | JWT |
| Validation | Joi |
| Security | helmet, cors, express-rate-limit |
| UI | Static HTML/CSS/JavaScript |
| Local DB | Docker Compose MongoDB |

---

## Project Structure

```txt
bike-fit-api/
├── public/
│   ├── index.html
│   ├── admin.html
│   └── assets/
│       ├── css/app.css
│       └── js/
│           ├── frontend.js
│           └── admin.js
├── src/
│   ├── config/
│   ├── controllers/
│   ├── middlewares/
│   ├── models/
│   ├── routes/
│   ├── seeders/
│   ├── services/
│   ├── utils/
│   ├── validators/
│   ├── app.js
│   └── server.js
├── docs/
├── .env.example
├── docker-compose.yml
├── package.json
└── README.md
```

---

## Installation

```bash
cd bike-fit-api
cp .env.example .env
npm install
```

For Windows PowerShell:

```powershell
copy .env.example .env
npm install
```

---

## Environment Variables

```env
NODE_ENV=development
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/bike_fit_api
JWT_SECRET=change_this_secret_key
JWT_EXPIRES_IN=7d
CORS_ORIGIN=*
```

---

## Start MongoDB

Using Docker:

```bash
docker compose up -d
```

Check container:

```bash
docker ps
```

MongoDB Compass URI:

```txt
mongodb://127.0.0.1:27017/bike_fit_api
```

---

## Seed Database

```bash
npm run seed
```

Seeded admin:

```json
{
  "email": "admin@bikefit.test",
  "password": "password123"
}
```

---

## Run Project

Development:

```bash
npm run dev
```

Production:

```bash
npm start
```

Open:

```txt
http://localhost:5000
```

---

## Admin Panel

Open:

```txt
http://localhost:5000/admin.html
```

Admin features:

- Login with JWT
- Dashboard counts
- Manage brands
- Manage bike types
- Manage bike models and geometry using JSON
- View recommendation history
- Copy API examples

Admin login:

```json
{
  "email": "admin@bikefit.test",
  "password": "password123"
}
```

---

## Public Frontend

Open:

```txt
http://localhost:5000
```

Frontend features:

- Height input
- Advanced body measurements
- Brand selection
- Bike family selection
- Discipline/category selection
- Recommendation result cards
- Fit score breakdown
- Safety warnings
- Recommended setup
- Bike model comparison

---

## API Endpoints

### Auth

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register user |
| POST | `/api/auth/login` | Login user/admin |
| GET | `/api/auth/me` | Get logged-in profile |

### Brands

| Method | Endpoint | Access |
|---|---|---|
| GET | `/api/brands` | Public |
| GET | `/api/brands/:id` | Public |
| POST | `/api/brands` | Admin |
| PUT | `/api/brands/:id` | Admin |
| DELETE | `/api/brands/:id` | Admin |

### Bike Types

| Method | Endpoint | Access |
|---|---|---|
| GET | `/api/bike-types` | Public |
| GET | `/api/bike-types/:id` | Public |
| POST | `/api/bike-types` | Admin |
| PUT | `/api/bike-types/:id` | Admin |
| DELETE | `/api/bike-types/:id` | Admin |

### Bike Models

| Method | Endpoint | Access |
|---|---|---|
| GET | `/api/bike-models` | Public |
| GET | `/api/bike-models/:id` | Public |
| POST | `/api/bike-models` | Admin |
| PUT | `/api/bike-models/:id` | Admin |
| DELETE | `/api/bike-models/:id` | Admin |

### Recommendations

| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/recommendations/calculate` | Public, optional JWT |
| POST | `/api/recommendations/compare` | Public, optional JWT |
| GET | `/api/recommendations` | Admin |
| GET | `/api/recommendations/my/history` | Logged-in user |
| GET | `/api/recommendations/:id` | Public |

### Dashboard

| Method | Endpoint | Access |
|---|---|---|
| GET | `/api/dashboard/stats` | Admin |

---

## Login Example

```http
POST /api/auth/login
Content-Type: application/json
```

```json
{
  "email": "admin@bikefit.test",
  "password": "password123"
}
```

Use token:

```txt
Authorization: Bearer YOUR_TOKEN_HERE
```

---

## Calculate Recommendation Example

```http
POST /api/recommendations/calculate
Content-Type: application/json
```

```json
{
  "height": 175,
  "heightUnit": "cm",
  "inseam": 82,
  "armLength": 60,
  "torsoLength": 58,
  "shoulderWidth": 42,
  "weight": 72,
  "brandSlug": "giant",
  "bikeFamily": "road",
  "discipline": "endurance-road",
  "experienceLevel": "intermediate",
  "ridingStyle": "comfort",
  "flexibility": "medium",
  "limit": 5
}
```

---

## Compare Bikes Example

```http
POST /api/recommendations/compare
Content-Type: application/json
```

```json
{
  "height": 175,
  "heightUnit": "cm",
  "inseam": 82,
  "modelIds": [
    "MODEL_ID_1",
    "MODEL_ID_2"
  ],
  "bikeFamily": "mountain",
  "discipline": "xc",
  "experienceLevel": "intermediate",
  "ridingStyle": "performance"
}
```

---

## Bike Model JSON Example

Use this in Admin Panel → Bike Models.

```json
{
  "brand": "PASTE_BRAND_ID",
  "type": "PASTE_BIKE_TYPE_ID",
  "name": "Demo Gravel Pro",
  "year": 2026,
  "bikeFamily": "gravel",
  "discipline": "gravel",
  "material": "carbon",
  "gender": "unisex",
  "priceRange": {
    "min": 1800,
    "max": 2600,
    "currency": "USD"
  },
  "sizes": [
    {
      "label": "M",
      "frameSizeCm": 54,
      "recommendedHeightMinCm": 170,
      "recommendedHeightMaxCm": 180,
      "wheelSize": "700c",
      "geometry": {
        "stackMm": 585,
        "reachMm": 386,
        "effectiveTopTubeMm": 555,
        "seatTubeLengthMm": 540,
        "seatTubeAngleDeg": 73.5,
        "headTubeAngleDeg": 71.5,
        "headTubeLengthMm": 165,
        "chainstayLengthMm": 425,
        "wheelbaseMm": 1045,
        "standoverHeightMm": 775,
        "bottomBracketDropMm": 75,
        "forkOffsetMm": 50
      },
      "defaultSetup": {
        "stemLengthMm": 90,
        "handlebarWidthMm": 440,
        "crankLengthMm": 172.5,
        "tireWidth": "42 mm"
      }
    }
  ],
  "isActive": true
}
```

---

## Fit Engine v2 Logic

The recommendation service calculates:

- Height range score
- Inseam and standover clearance score
- Estimated ideal reach
- Actual reach vs target reach
- Stack/reach ratio score
- Category-specific control score
- Beginner/aggressive geometry warning
- Between-size signal
- Overall fit score
- Comfort score
- Performance score
- Control score
- Safety score
- Geometry score
- Setup recommendation

Supported families:

```txt
road, gravel, mountain, hybrid, city, e-bike, kids, other
```

Supported disciplines:

```txt
road, race-road, endurance-road, aero-road, time-trial, touring,
gravel, adventure-gravel, cyclocross,
xc, trail, enduro, downhill, all-mountain, fat-bike,
hybrid, city, commuter, other
```

---

## Useful Commands

```bash
npm run dev
npm start
npm run seed
npm run test:syntax
```

Windows syntax check alternative:

```powershell
node --check src/server.js
node --check src/app.js
node --check public/assets/js/frontend.js
node --check public/assets/js/admin.js
```

---

## Important Disclaimer

This application gives software-based bike size recommendations. It is useful for initial selection, filtering, and comparison, but it does not replace a professional bike fitting session, especially for racing, injury history, or expensive bike purchases.
