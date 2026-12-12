#!/bin/sh
# Writes config.json from environment variables at container start, so one image serves every environment.
#   API_BASE_URL          "" to call the API on the same origin (nginx proxies /api), or e.g. https://api.hospital.example
#   HOSPITAL_NAME         shown in the toolbar and on printed invoices
#   IDLE_TIMEOUT_MINUTES  sign-out after this much inactivity
set -eu
escape() { printf '%s' "$1" | sed 's/\\/\\\\/g; s/"/\\"/g'; }
cat > /usr/share/nginx/html/config.json <<JSON
{
  "apiBaseUrl": "$(escape "${API_BASE_URL:-}")",
  "hospitalName": "$(escape "${HOSPITAL_NAME:-Hospital Management System}")",
  "idleTimeoutMinutes": ${IDLE_TIMEOUT_MINUTES:-30}
}
JSON
