#!/usr/bin/env bash
# Build native iOS cho AgriGuard AI Mobile.
#
# Vì sao có script này: CocoaPods/Ruby lỗi "incompatible character encodings" khi đường dẫn dự án chứa
# ký tự Unicode (ví dụ ".../Đối tác/..."). Script đồng bộ mã nguồn (một codebase duy nhất) sang một thư
# mục build có đường dẫn ASCII rồi chạy prebuild + pod install + xcodebuild ở đó. Không sửa node_modules.
# Nếu dự án nằm ở đường dẫn ASCII, có thể chạy trực tiếp: npx expo run:ios
#
# Dùng:
#   scripts/ios-native.sh debug   [SIMULATOR_UDID]   # dev client (cần Metro: npx expo start --dev-client)
#   scripts/ios-native.sh release [SIMULATOR_UDID]   # Release cho Simulator, JS nhúng sẵn (EXPO_PUBLIC_* lúc build)
#   scripts/ios-native.sh sync                       # chỉ đồng bộ mã nguồn sang thư mục build
#
# Biến môi trường: AGRIGUARD_IOS_BUILD_DIR (mặc định $TMPDIR/agriguard-mobile-ios), EXPO_PUBLIC_API_BASE_URL.
set -euo pipefail

SRC="$(cd "$(dirname "$0")/.." && pwd)"
BUILD_DIR="${AGRIGUARD_IOS_BUILD_DIR:-${TMPDIR:-/tmp}/agriguard-mobile-ios}"
BUILD_DIR="${BUILD_DIR%/}"
if LC_ALL=C grep -q '[^ -~]' <<<"$BUILD_DIR"; then
  echo "AGRIGUARD_IOS_BUILD_DIR phải là đường dẫn ASCII: $BUILD_DIR" >&2
  exit 2
fi

export LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8

sync_sources() {
  mkdir -p "$BUILD_DIR"
  rsync -a --delete \
    --exclude /ios --exclude /android --exclude /artifacts --exclude /.expo --exclude /coverage \
    --exclude /.env --exclude /.env.local \
    "$SRC/" "$BUILD_DIR/"
  # .env.local (nếu có) chỉ chứa EXPO_PUBLIC_* — sao chép để bundle Release dùng đúng địa chỉ backend.
  if [[ -f "$SRC/.env.local" ]]; then cp "$SRC/.env.local" "$BUILD_DIR/.env.local"; fi
  echo "Đã đồng bộ mã nguồn → $BUILD_DIR"
}

cmd="${1:-}"
udid="${2:-}"
case "$cmd" in
  sync)
    sync_sources
    ;;
  debug|release)
    sync_sources
    cd "$BUILD_DIR"
    args=(--no-bundler)
    [[ "$cmd" == release ]] && args=(--configuration Release --no-bundler)
    [[ -n "$udid" ]] && args+=(--device "$udid")
    npx expo run:ios "${args[@]}"
    echo "Thư mục build: $BUILD_DIR/ios/build"
    ;;
  *)
    sed -n '2,16p' "$0"
    exit 1
    ;;
esac
