#!/usr/bin/env bash
# Chạy REAL API integration tests với isolated test stack của backend.
# Mật khẩu demo đọc từ tệp env của backend (mặc định ../bc15102_be/.env.test) vào biến môi trường của
# tiến trình test — KHÔNG in ra, KHÔNG ghi vào repository.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
ENV_FILE="${AGRIGUARD_BACKEND_ENV_FILE:-$ROOT/../bc15102_be/.env.test}"
read_var() { grep -E "^$1=" "$ENV_FILE" | head -1 | cut -d= -f2- | sed -e 's/^"//' -e 's/"$//' -e "s/^'//" -e "s/'$//"; }
export AGRIGUARD_ADMIN_PASSWORD="$(read_var DEMO_ADMIN_PASSWORD)"
export AGRIGUARD_FARMER_PASSWORD="$(read_var DEMO_FARMER_PASSWORD)"
export AGRIGUARD_TECHNICIAN_PASSWORD="$(read_var DEMO_TECHNICIAN_PASSWORD)"
export AGRIGUARD_API_BASE_URL="${AGRIGUARD_API_BASE_URL:-http://127.0.0.1:18000/api/v1}"
export AGRIGUARD_SAMPLE_FILE="${AGRIGUARD_SAMPLE_FILE:-$ROOT/../bc15102_be/datasets/test/images/V1 B01 20260906 07.jpg}"
STAMP="$(date +%Y%m%d-%H%M%S)"
mkdir -p "$ROOT/artifacts/mobile/api-evidence" "$ROOT/artifacts/mobile/test-results"
export AGRIGUARD_EVIDENCE_FILE="$ROOT/artifacts/mobile/api-evidence/integration-$STAMP.json"
node --test --test-reporter=spec --test-reporter-destination=stdout \
  --test-reporter=junit --test-reporter-destination="$ROOT/artifacts/mobile/test-results/integration-$STAMP.xml" \
  "$ROOT/tests/integration/api.integration.test.mjs"
