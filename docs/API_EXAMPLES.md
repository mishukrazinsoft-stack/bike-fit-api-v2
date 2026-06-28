# Bike Fit API v2 Examples

Base URL:

```txt
http://localhost:5000/api
```

## Health

```http
GET /api/health
```

## Login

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

## Get Dashboard Stats

```http
GET /api/dashboard/stats
Authorization: Bearer YOUR_TOKEN
```

## Calculate Road Endurance Recommendation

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

## Calculate MTB XC Recommendation

```http
POST /api/recommendations/calculate
Content-Type: application/json
```

```json
{
  "height": 173,
  "heightUnit": "cm",
  "inseam": 80,
  "brandSlug": "trek",
  "bikeFamily": "mountain",
  "discipline": "xc",
  "experienceLevel": "intermediate",
  "ridingStyle": "performance",
  "flexibility": "medium",
  "limit": 5
}
```

## Compare Bikes

```http
POST /api/recommendations/compare
Content-Type: application/json
```

```json
{
  "height": 175,
  "heightUnit": "cm",
  "inseam": 82,
  "modelIds": ["MODEL_ID_1", "MODEL_ID_2"],
  "bikeFamily": "mountain",
  "discipline": "xc",
  "experienceLevel": "intermediate",
  "ridingStyle": "performance"
}
```

## List Bike Models

```http
GET /api/bike-models?brandSlug=trek&bikeFamily=mountain&discipline=xc&limit=20
```

## Admin Create Brand

```http
POST /api/brands
Authorization: Bearer YOUR_TOKEN
Content-Type: application/json
```

```json
{
  "name": "Orbea",
  "country": "Spain",
  "website": "https://www.orbea.com"
}
```
