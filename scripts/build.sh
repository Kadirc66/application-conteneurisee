#!/bin/bash

docker compose build

docker compose up -d

echo "Application demarree"
echo "Frontend: http://localhost:8080"
echo "API: http://localhost:3000"
