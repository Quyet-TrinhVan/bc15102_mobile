#!/usr/bin/env bash
# Kiểm thử runtime iOS Simulator bằng XCUITest (có sẵn trong Xcode — không cần công cụ cài thêm).
# Build Release cho Simulator (JS nhúng sẵn), cài app, chạy AgriGuardUITests với backend thật,
# rồi xuất ảnh chụp màn hình từ .xcresult vào artifacts/mobile/screenshots/ios/.
#
#   scripts/ios-uitest.sh <SIMULATOR_UDID> [-only-testing:AgriGuardAIUITests/AgriGuardUITests/test03_...]
#
# Mật khẩu demo đọc từ tệp env của backend (AGRIGUARD_BACKEND_ENV_FILE, mặc định ../bc15102_be/.env.test)
# và truyền qua biến TEST_RUNNER_* — không ghi ra tệp, không in ra.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
UDID="${1:?Cần SIMULATOR_UDID}"; shift || true
BUILD_DIR="${AGRIGUARD_IOS_BUILD_DIR:-${TMPDIR:-/tmp}/agriguard-mobile-ios}"; BUILD_DIR="${BUILD_DIR%/}"
ENV_FILE="${AGRIGUARD_BACKEND_ENV_FILE:-$ROOT/../bc15102_be/.env.test}"
read_var() { grep -E "^$1=" "$ENV_FILE" | head -1 | cut -d= -f2- | sed -e 's/^"//' -e 's/"$//' -e "s/^'//" -e "s/'$//"; }
export LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8
# UI test GHI dữ liệu → luôn nhúng địa chỉ test stack vào bản build (không dựa vào .env.local).
export EXPO_PUBLIC_API_BASE_URL="${AGRIGUARD_UITEST_API_BASE_URL:-http://127.0.0.1:18000/api/v1}"
case "$EXPO_PUBLIC_API_BASE_URL" in *:8000*) [[ "${AGRIGUARD_ALLOW_DEV:-}" == 1 ]] || { echo "Từ chối chạy UI test trên backend dev (:8000)" >&2; exit 2; };; esac

"$ROOT/scripts/ios-native.sh" sync
[[ -d "$BUILD_DIR/ios" ]] || (cd "$BUILD_DIR" && CI=1 npx expo prebuild --platform ios)
GEM_HOME="$(dirname "$(dirname "$(readlink -f "$(command -v pod)")")")/libexec"
RUBY_BIN="$(head -1 "$GEM_HOME/bin/pod" | sed 's/^#!//' | awk '{print $1}')"
GEM_HOME="$GEM_HOME" "$RUBY_BIN" "$ROOT/e2e/ios/add_uitest_target.rb" "$BUILD_DIR/ios" "$ROOT/e2e/ios"

# Ảnh thật cho luồng thư viện ảnh (sao chép sang tên ASCII trước khi nạp vào Photos của Simulator).
# Xoay vòng ảnh theo lượt chạy: backend từ chối (409) ảnh trùng đã xác nhận trong cùng phiên bẫy.
IDX=$(printf "%02d" $(( ($(date +%s) / 60) % 10 + 1 )))
SAMPLE="${AGRIGUARD_GALLERY_IMAGE:-$ROOT/../bc15102_be/datasets/test/images/V1 B01 20260906 $IDX.jpg}"
echo "Ảnh thư viện cho lượt này: $(basename "$SAMPLE")"
cp "$SAMPLE" "$BUILD_DIR/gallery-sample.jpg"
xcrun simctl addmedia "$UDID" "$BUILD_DIR/gallery-sample.jpg"

STAMP="$(date +%Y%m%d-%H%M%S)"
RESULT="$BUILD_DIR/uitest-$STAMP.xcresult"
LOG="$ROOT/artifacts/mobile/test-results/ios-uitest-$STAMP.log"
mkdir -p "$ROOT/artifacts/mobile/test-results"
set +e
TEST_RUNNER_AGRIGUARD_ADMIN_PASSWORD="$(read_var DEMO_ADMIN_PASSWORD)" \
TEST_RUNNER_AGRIGUARD_FARMER_PASSWORD="$(read_var DEMO_FARMER_PASSWORD)" \
TEST_RUNNER_AGRIGUARD_TECHNICIAN_PASSWORD="$(read_var DEMO_TECHNICIAN_PASSWORD)" \
xcodebuild test -workspace "$BUILD_DIR/ios/AgriGuardAI.xcworkspace" -scheme AgriGuardAI -configuration Release \
  -destination "id=$UDID" -resultBundlePath "$RESULT" -derivedDataPath "$BUILD_DIR/ios/build-uitest" "$@" > "$LOG" 2>&1
CODE=$?
set -e
grep -E "Test Case .*(passed|failed)|TEST (SUCCEEDED|FAILED)|\*\* BUILD" "$LOG" | sed -E 's/^.*(Test Case)/\1/' | tail -40
OUT="$ROOT/artifacts/mobile/screenshots/ios/uitest-$STAMP"
mkdir -p "$OUT"
xcrun xcresulttool export attachments --path "$RESULT" --output-path "$OUT" > /dev/null 2>&1 || true
echo "Kết quả: $RESULT"; echo "Ảnh chụp: $OUT"; echo "Log: $LOG"
exit $CODE
