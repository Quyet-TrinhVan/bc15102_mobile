/**
 * Nguồn ảnh cho nhận diện: CAMERA (camera của image picker), GALLERY (thư viện ảnh), SAMPLE (ảnh mẫu
 * của backend). Adapter nền tảng duy nhất cho chọn ảnh — logic dùng chung cho iOS và Android.
 *
 * Quy tắc:
 *  - Không tải ảnh lên ngay khi chọn; chỉ gửi khi người dùng bấm "Phân tích bằng AI".
 *  - JPEG/PNG: giữ nguyên bytes (quality 1, không chỉnh sửa, không resize).
 *  - HEIC/HEIF: chuyển sang JPEG (chất lượng 0,95, giữ nguyên kích thước) và báo rõ cho người dùng.
 *  - Định dạng xác định theo nội dung (magic bytes), không theo phần mở rộng.
 *  - Không xin quyền micro/vị trí; quyền camera chỉ xin khi người dùng bấm "Chụp ảnh".
 */
import { File } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

import { tempDir } from '@/services/files/tempFiles';
import type { SampleImage } from '@/types/api';
import {
  MIME_BY_FORMAT,
  sniffFormat,
  uploadError,
  uploadFileName,
  type SniffedFormat,
} from '@/utils/image';

export type InputMode = 'CAMERA' | 'GALLERY' | 'SAMPLE';

export interface LocalImage {
  kind: 'CAMERA' | 'GALLERY';
  uri: string;
  fileName: string;
  format: 'jpeg' | 'png';
  mimeType: 'image/jpeg' | 'image/png';
  sizeBytes: number | null;
  width: number | null;
  height: number | null;
  /** true nếu ảnh gốc HEIC/HEIF đã được chuyển sang JPEG trên thiết bị. */
  converted: boolean;
  originalFormat: SniffedFormat;
}

export interface SampleSelection {
  kind: 'SAMPLE';
  sample: SampleImage;
}

export type SelectedImage = LocalImage | SampleSelection;

export type PickOutcome =
  | { status: 'selected'; image: LocalImage }
  | { status: 'cancelled' }
  | { status: 'permission-denied'; canAskAgain: boolean }
  | { status: 'unavailable'; message: string }
  | { status: 'invalid'; message: string };

const PICKER_OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: 'images',
  allowsEditing: false,
  allowsMultipleSelection: false,
  quality: 1,
  exif: false,
  // Giữ biểu diễn gốc (không để iOS âm thầm chuyển mã); HEIC được chuyển tường minh bên dưới.
  preferredAssetRepresentationMode:
    ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Current,
};

/** Đọc 16 byte đầu để nhận dạng định dạng thực tế. */
export function readHeader(uri: string): Uint8Array {
  const file = new File(uri);
  const handle = file.open();
  try {
    return handle.readBytesSync(16);
  } finally {
    handle.close();
  }
}

function fileSize(uri: string): number | null {
  try {
    const f = new File(uri);
    return f.exists ? f.size : null;
  } catch {
    return null;
  }
}

async function convertHeicToJpeg(
  uri: string,
): Promise<{ uri: string; width: number; height: number }> {
  const ref = await ImageManipulator.manipulate(uri).renderAsync();
  const saved = await ref.saveAsync({ format: SaveFormat.JPEG, compress: 0.95 });
  const target = new File(tempDir('agriguard-images'), `converted-${Date.now()}.jpg`);
  new File(saved.uri).moveSync(target);
  return { uri: target.uri, width: saved.width, height: saved.height };
}

/** Chuẩn hóa một asset của picker thành ảnh gửi được (hoặc lý do không hợp lệ). */
export async function prepareAsset(
  asset: ImagePicker.ImagePickerAsset,
  kind: LocalImage['kind'],
): Promise<PickOutcome> {
  let format: SniffedFormat;
  try {
    format = sniffFormat(readHeader(asset.uri));
  } catch {
    return {
      status: 'invalid',
      message: 'Không đọc được tệp ảnh đã chọn. Vui lòng chọn ảnh khác.',
    };
  }
  const sizeBytes = asset.fileSize ?? fileSize(asset.uri);
  const facts = { format, sizeBytes, width: asset.width || null, height: asset.height || null };
  const error = uploadError(facts);
  if (error) return { status: 'invalid', message: error };

  if (format === 'heic') {
    try {
      const jpeg = await convertHeicToJpeg(asset.uri);
      const convertedSize = fileSize(jpeg.uri);
      const err = uploadError({
        format: 'jpeg',
        sizeBytes: convertedSize,
        width: jpeg.width,
        height: jpeg.height,
      });
      if (err) return { status: 'invalid', message: err };
      return {
        status: 'selected',
        image: {
          kind,
          uri: jpeg.uri,
          fileName: uploadFileName(asset.fileName, 'jpeg'),
          format: 'jpeg',
          mimeType: 'image/jpeg',
          sizeBytes: convertedSize,
          width: jpeg.width,
          height: jpeg.height,
          converted: true,
          originalFormat: 'heic',
        },
      };
    } catch {
      return {
        status: 'invalid',
        message: 'Không chuyển được ảnh HEIC sang JPEG. Vui lòng chọn ảnh JPEG/PNG.',
      };
    }
  }

  const f = format as 'jpeg' | 'png';
  return {
    status: 'selected',
    image: {
      kind,
      uri: asset.uri,
      fileName: uploadFileName(asset.fileName, f),
      format: f,
      mimeType: MIME_BY_FORMAT[f]!,
      sizeBytes,
      width: asset.width || null,
      height: asset.height || null,
      converted: false,
      originalFormat: format,
    },
  };
}

export async function pickFromLibrary(): Promise<PickOutcome> {
  try {
    const result = await ImagePicker.launchImageLibraryAsync(PICKER_OPTIONS);
    if (result.canceled || !result.assets?.[0]) return { status: 'cancelled' };
    return await prepareAsset(result.assets[0], 'GALLERY');
  } catch (e) {
    return {
      status: 'unavailable',
      message: `Không mở được thư viện ảnh${e instanceof Error && e.message ? ` (${e.message})` : ''}.`,
    };
  }
}

export async function takePhoto(): Promise<PickOutcome> {
  let permission = await ImagePicker.getCameraPermissionsAsync();
  if (!permission.granted) {
    if (!permission.canAskAgain) return { status: 'permission-denied', canAskAgain: false };
    permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted)
      return { status: 'permission-denied', canAskAgain: permission.canAskAgain };
  }
  try {
    const result = await ImagePicker.launchCameraAsync(PICKER_OPTIONS);
    if (result.canceled || !result.assets?.[0]) return { status: 'cancelled' };
    return await prepareAsset(result.assets[0], 'CAMERA');
  } catch {
    // iOS Simulator không có camera; thiết bị thật có thể bị hạn chế bởi chính sách.
    return {
      status: 'unavailable',
      message: 'Camera không khả dụng trên thiết bị này (iOS Simulator không có camera).',
    };
  }
}
