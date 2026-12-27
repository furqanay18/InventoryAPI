# Inventory API

A small REST API built with Node.js and Express.js for the CSC418 DevOps final lab exam. It reports its own health and calculates remaining stock from the quantity held and the quantity sold. It uses no database and runs on port 3000.

## Prerequisites

- Node.js 22 or later (includes npm)
- Docker, to build and run the container

## Installation

From the project folder:

```bash
npm install
```

## Start the application

```bash
npm start
```

The API is then available at `http://localhost:3000`. Press `Ctrl+C` to stop it.

## Run the automated tests

```bash
npm test
```

The tests use the built-in Node.js test runner, so no test library is needed. The server does not have to be running.

## Docker

Build the image:

```bash
docker build -t inventory-api .
```

Run the container:

```bash
docker run -d -p 3000:3000 --name inventory-container inventory-api
```

Check it, view its logs, then stop and remove it:

```bash
docker ps
docker logs inventory-container
docker stop inventory-container
docker rm inventory-container
```

If port 3000 is already in use, stop the application started with `npm start` first.

## API endpoints

### GET /health

Confirms that the application is running.

```bash
curl http://localhost:3000/health
```

Response, `200 OK`:

```json
{ "status": "running" }
```

### POST /stock

Calculates `remaining = quantity - sold`.

Linux, macOS or Git Bash:

```bash
curl -X POST http://localhost:3000/stock -H "Content-Type: application/json" -d '{"quantity": 100, "sold": 30}'
```

Windows PowerShell:

```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:3000/stock -ContentType "application/json" -Body '{"quantity": 100, "sold": 30}'
```

Response, `200 OK`:

```json
{ "quantity": 100, "sold": 30, "remaining": 70 }
```

Invalid input returns `400 Bad Request`. For example, `{"quantity": 10, "sold": 15}` returns:

```json
{ "error": "sold cannot exceed quantity" }
```

| Problem | Error message |
| --- | --- |
| A field is missing | `quantity is required` or `sold is required` |
| A field is a decimal, string, null or negative number | `quantity must be a non-negative integer` or `sold must be a non-negative integer` |
| `sold` is greater than `quantity` | `sold cannot exceed quantity` |
| The body is not valid JSON | `Request body must be valid JSON` |

Any other route returns `404 Not Found` with `{ "error": "Route not found" }`.

## Project structure

```text
InventoryAPI/
├── server.js           Express app, routes and error handling
├── stock.js            Stock calculation and validation
├── package.json        Dependencies and npm scripts
├── package-lock.json   Exact dependency versions
├── Dockerfile          Instructions for building the image
├── .dockerignore       Files left out of the Docker build
├── .gitignore          Files left out of Git
├── README.md           This document
└── tests/
    └── stock.test.js   Automated tests
```
