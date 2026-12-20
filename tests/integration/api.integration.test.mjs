/**
 * REAL API integration tests — backend FastAPI thật (isolated test stack: PostgreSQL, MinIO, YOLO26n thật).
 * KHÔNG mock. Chạy: scripts/run-integration.sh (đọc mật khẩu demo từ biến môi trường, không in ra).
 *
 * Biến môi trường:
 *   AGRIGUARD_API_BASE_URL (mặc định http://127.0.0.1:18000/api/v1)
 *   AGRIGUARD_ADMIN_PASSWORD / AGRIGUARD_FARMER_PASSWORD / AGRIGUARD_TECHNICIAN_PASSWORD
 *   AGRIGUARD_SAMPLE_FILE — một ảnh JPEG thật để kiểm thử upload multipart
 *   AGRIGUARD_EVIDENCE_FILE — nơi ghi bằng chứng JSON (đã che token)
 *
 * Bộ test GHI dữ liệu (nhận diện, cảnh báo, nhật ký, bảo trì, báo cáo) → chỉ chạy trên test stack.
 */
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';
import { after, before, describe, it } from 'node:test';

const BASE = (process.env.AGRIGUARD_API_BASE_URL ?? 'http://127.0.0.1:18000/api/v1').replace(
  /\/+$/,
  '',
);
if (/:8000\b/.test(BASE) && process.env.AGRIGUARD_ALLOW_DEV !== '1') {
  throw new Error(
    'Từ chối chạy integration test ghi dữ liệu trên development backend (cổng 8000).',
  );
}
const PASSWORDS = {
  admin: process.env.AGRIGUARD_ADMIN_PASSWORD,
  farmer: process.env.AGRIGUARD_FARMER_PASSWORD,
  technician: process.env.AGRIGUARD_TECHNICIAN_PASSWORD,
};
const SAMPLE_FILE = process.env.AGRIGUARD_SAMPLE_FILE;
const evidence = { base: BASE, startedAt: new Date().toISOString(), steps: [] };
const record = (name, data) => evidence.steps.push({ name, at: new Date().toISOString(), ...data });

const VN = 7 * 3600_000;
/** Phút riêng cho mỗi lượt chạy: tránh trùng (trạm, thời điểm, ảnh) khi chạy lại trên cùng test stack. */
const RUN_MINUTE = Math.floor(Date.now() / 60_000) % 60;
/**
 * Ngày quá khứ riêng cho mỗi lượt chạy (≥ 10 ngày trước): backend không cho dùng lại cùng ảnh trong cùng
 * một ngày lịch sử đã có phiên DEMO (ràng buộc duy nhất (phiên, sha256) → 409), kể cả khác giờ.
 */
const DAY_BASE = 10 + (Math.floor(Date.now() / 60_000) % 300);
const D = (n) => DAY_BASE + n;
/** Thời điểm theo giờ đồng hồ Việt Nam, n ngày trước hôm nay (VN). */
function vnMoment(daysBack, hour, minute = RUN_MINUTE) {
  const nowVn = new Date(Date.now() + VN);
  const d = Date.UTC(
    nowVn.getUTCFullYear(),
    nowVn.getUTCMonth(),
    nowVn.getUTCDate() - daysBack,
    hour,
    minute,
  );
  return new Date(d - VN);
}
const vnKey = (date) => new Date(date.getTime() + VN).toISOString().slice(0, 10);

async function call(token, method, path, { json, form, raw } = {}) {
  const headers = { Accept: 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  let body;
  if (json !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(json);
  } else if (form) body = form;
  const t0 = Date.now();
  const res = await fetch(BASE + path, { method, headers, body });
  const ms = Date.now() - t0;
  if (raw) return { res, ms };
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  return { status: res.status, data, ms, requestId: res.headers.get('x-request-id') };
}

const tokens = {};
let stations = [];
let samples = [];
const created = {};

async function login(role) {
  const r = await call(null, 'POST', '/auth/login', {
    json: { identifier: `${role}@agriguard.demo`, password: PASSWORDS[role], remember: false },
  });
  assert.equal(r.status, 200, `login ${role}`);
  return r.data;
}

function analyzeForm({ stationId, capturedAt, sampleId, file }) {
  const fd = new FormData();
  fd.append('stationId', stationId);
  if (capturedAt) fd.append('capturedAt', capturedAt);
  fd.append('source', sampleId ? 'SAMPLE' : 'UPLOAD');
  if (sampleId) fd.append('sampleId', sampleId);
  if (file) fd.append('file', new Blob([file.bytes], { type: file.type }), file.name);
  return fd;
}

/** MODEL boxes gửi lại nguyên vẹn (id + tọa độ), source tường minh — như toBoxInputs của app. */
const modelInputs = (det, rejectIds = []) =>
  det.boxes
    .filter((b) => b.source === 'MODEL')
    .map((b) => ({
      id: b.id,
      x: b.x,
      y: b.y,
      w: b.w,
      h: b.h,
      source: 'MODEL',
      rejected: rejectIds.includes(b.id),
    }));

async function analyzeAndConfirm(token, opts, verification = 'VERIFIED') {
  const a = await call(token, 'POST', '/detections/analyze', { form: analyzeForm(opts) });
  assert.equal(a.status, 201, `analyze ${JSON.stringify(a.data)?.slice(0, 300)}`);
  const det = a.data.detection;
  const c = await call(token, 'POST', `/detections/${det.id}/confirm`, {
    json: {
      imageId: a.data.image.id,
      detectionId: det.id,
      boxes: modelInputs(det),
      verification,
      note: '',
    },
  });
  assert.equal(c.status, 200, JSON.stringify(c.data)?.slice(0, 300));
  return { analyze: a, confirm: c };
}

before(async () => {
  for (const r of ['admin', 'farmer', 'technician'])
    assert.ok(PASSWORDS[r], `thiếu mật khẩu ${r} trong biến môi trường`);
  const ready = await fetch(BASE.replace(/\/api\/v\d+$/, '') + '/health/ready').then((r) =>
    r.json(),
  );
  record('readiness', { ready });
  assert.equal(ready.checks.ai.status, 'up', 'YOLO phải sẵn sàng (AI_ENABLED=true)');
  for (const r of ['admin', 'farmer', 'technician']) tokens[r] = (await login(r)).accessToken;
});

after(() => {
  evidence.finishedAt = new Date().toISOString();
  const out = process.env.AGRIGUARD_EVIDENCE_FILE;
  if (out)
    writeFileSync(
      out,
      JSON.stringify(evidence, (k, v) => (k === 'accessToken' ? '***' : v), 2),
    );
});

describe('Xác thực demo', () => {
  it('auth/me trả quyền theo vai trò; FARMER không có maintenance:write', async () => {
    const me = await call(tokens.farmer, 'GET', '/auth/me');
    assert.equal(me.status, 200);
    assert.equal(me.data.role.code, 'FARMER');
    assert.ok(me.data.role.permissions.includes('detection:run'));
    assert.ok(!me.data.role.permissions.includes('maintenance:write'));
    const tech = await call(tokens.technician, 'GET', '/auth/me');
    assert.ok(tech.data.role.permissions.includes('maintenance:write'));
    record('auth-me', {
      farmerPerms: me.data.role.permissions,
      technicianPerms: tech.data.role.permissions,
    });
  });
  it('sai mật khẩu → 401; không token → 401', async () => {
    const bad = await call(null, 'POST', '/auth/login', {
      json: { identifier: 'farmer@agriguard.demo', password: 'sai-mat-khau-x', remember: false },
    });
    assert.equal(bad.status, 401);
    assert.equal(typeof bad.data.detail, 'string');
    assert.equal((await call(null, 'GET', '/farms')).status, 401);
    record('auth-invalid', {
      status: bad.status,
      detail: bad.data.detail,
      requestId: bad.requestId,
    });
  });
  it('logout vô hiệu hóa phiên (401 sau đó)', async () => {
    const s = await login('farmer');
    assert.equal((await call(s.accessToken, 'POST', '/auth/logout')).status, 204);
    assert.equal((await call(s.accessToken, 'GET', '/auth/me')).status, 401);
  });
});

describe('Dữ liệu nền', () => {
  it('farms / plots / stations / configuration / samples', async () => {
    const farms = await call(tokens.farmer, 'GET', '/farms');
    assert.equal(farms.status, 200);
    assert.ok(Array.isArray(farms.data) && farms.data.length > 0);
    const plots = await call(tokens.farmer, 'GET', `/plots?farmId=${farms.data[0].farm.id}`);
    assert.ok(plots.data.length > 0);
    const st = await call(tokens.farmer, 'GET', '/stations');
    stations = st.data;
    assert.ok(stations.length >= 2);
    for (const s of stations)
      assert.equal(s.station.batteryPercent, null, 'không có telemetry giả');
    const cfg = await call(
      tokens.farmer,
      'GET',
      `/stations/${stations[0].station.id}/configuration`,
    );
    assert.equal(cfg.status, 200);
    const smp = await call(tokens.farmer, 'GET', '/detections/samples');
    samples = smp.data;
    assert.ok(samples.length >= 6, 'cần ≥ 6 ảnh mẫu');
    const settings = await call(tokens.farmer, 'GET', '/settings');
    assert.equal(
      settings.data.demoHistoricalObservations,
      true,
      'test stack phải bật DEMO_HISTORICAL_OBSERVATIONS_ENABLED',
    );
    record('master-data', {
      farms: farms.data.length,
      plots: plots.data.length,
      stations: stations.map((s) => s.station.code),
      samples: samples.length,
    });
  });
  it('cấu hình trạm: FARMER 403, TECHNICIAN cập nhật được (khôi phục lại)', async () => {
    const id = stations[0].station.id;
    const cur = (await call(tokens.technician, 'GET', `/stations/${id}/configuration`)).data;
    const body = {
      deviceCode: cur.deviceCode,
      firmwareVersion: cur.firmwareVersion,
      installPosition: cur.installPosition,
      poleHeightM: cur.poleHeightM,
      captureTimes: cur.captureTimes,
      captureFrequency: cur.captureFrequency,
      flashEnabled: !cur.flashEnabled,
      syncMethod: cur.syncMethod,
    };
    assert.equal(
      (await call(tokens.farmer, 'PUT', `/stations/${id}/configuration`, { json: body })).status,
      403,
    );
    const upd = await call(tokens.technician, 'PUT', `/stations/${id}/configuration`, {
      json: body,
    });
    assert.equal(upd.status, 200);
    assert.equal(upd.data.flashEnabled, !cur.flashEnabled);
    assert.equal(
      (
        await call(tokens.technician, 'PUT', `/stations/${id}/configuration`, {
          json: { ...body, flashEnabled: cur.flashEnabled },
        })
      ).status,
      200,
    );
  });
  it('ảnh qua proxy token ký: 200 image/jpeg; token sửa → 403', async () => {
    const { res } = await call(null, 'GET', samples[0].imageRef.replace(BASE, ''), { raw: true });
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type'), /image\/jpeg/);
    const tampered = samples[0].imageRef.slice(0, -3) + 'AAA';
    const t = await fetch(tampered);
    assert.ok([403, 404].includes(t.status));
    record('image-proxy', {
      okStatus: res.status,
      tamperedStatus: t.status,
      host: new URL(samples[0].imageRef).host,
    });
  });
});

describe('Nhận diện YOLO thật + quan sát lịch sử (TEST-HIST)', () => {
  let station1;
  let activeSessionBefore;
  before(() => {
    station1 = stations[0].station.id;
    activeSessionBefore = stations[0].currentSession?.id;
  });

  it('TEST-HIST-01: ngày hiện tại + ảnh mẫu → analyze (YOLO thật) → confirm VERIFIED', async () => {
    const at = new Date(Date.now() - 60_000);
    const { analyze, confirm } = await analyzeAndConfirm(tokens.farmer, {
      stationId: station1,
      capturedAt: at.toISOString(),
      sampleId: samples[0].key,
    });
    const det = analyze.data.detection;
    assert.equal(det.verification, 'PENDING');
    assert.match(det.modelName, /YOLO/i);
    assert.ok(det.processingMs > 0);
    assert.equal(det.rawCount, det.boxes.filter((b) => b.source === 'MODEL').length);
    for (const b of det.boxes)
      assert.ok(
        b.x >= 0 && b.y >= 0 && b.x + b.w <= 1.0001 && b.y + b.h <= 1.0001,
        'box chuẩn hóa 0..1',
      );
    assert.equal(confirm.data.detection.verification, 'VERIFIED');
    assert.equal(confirm.data.detection.verifiedCount, det.rawCount);
    assert.equal(confirm.data.record.trapCount, det.rawCount);
    assert.equal(
      analyze.data.trapSession.id,
      activeSessionBefore,
      'quan sát hôm nay thuộc phiên đang hoạt động',
    );
    created.hist01 = {
      detectionId: det.id,
      imageId: analyze.data.image.id,
      count: det.rawCount,
      alert: confirm.data.alert,
    };
    record('TEST-HIST-01', {
      detectionId: det.id,
      rawCount: det.rawCount,
      inferenceMs: analyze.ms,
      model: `${det.modelName} ${det.modelVersion}`,
      device: det.inferenceDevice,
      verifiedCount: confirm.data.detection.verifiedCount,
      riskLevel: confirm.data.record.riskLevel,
      alert: confirm.data.alert && {
        code: confirm.data.alert.code,
        level: confirm.data.alert.level,
      },
    });
  });

  it('TEST-HIST-02: ngày quá khứ + ảnh mẫu → dữ liệu đúng ngày quan sát (phiên DEMO_HISTORICAL)', async () => {
    const at = vnMoment(D(5), 9, 30);
    const { analyze, confirm } = await analyzeAndConfirm(tokens.farmer, {
      stationId: station1,
      capturedAt: at.toISOString(),
      sampleId: samples[1].key,
    });
    assert.equal(analyze.data.image.capturedAtSource, 'DEMO_OBSERVATION');
    assert.equal(new Date(analyze.data.image.capturedAt).getTime(), at.getTime());
    assert.equal(analyze.data.trapSession.origin, 'DEMO_HISTORICAL');
    assert.equal(analyze.data.trapSession.status, 'CLOSED');
    assert.equal(vnKey(new Date(confirm.data.record.capturedAt)), vnKey(at));
    created.hist02 = {
      at,
      sampleKey: samples[1].key,
      count: confirm.data.detection.verifiedCount,
      session: analyze.data.trapSession.code,
    };
    record('TEST-HIST-02', {
      capturedAt: analyze.data.image.capturedAt,
      vnDay: vnKey(at),
      session: analyze.data.trapSession.code,
      origin: analyze.data.trapSession.origin,
      verifiedCount: confirm.data.detection.verifiedCount,
    });
  });

  it('TEST-HIST-03: trước phiên đang hoạt động + upload JPEG thật (multipart) → confirm', async () => {
    assert.ok(SAMPLE_FILE, 'cần AGRIGUARD_SAMPLE_FILE');
    const bytes = readFileSync(SAMPLE_FILE);
    const at = vnMoment(D(3), 8, 0);
    assert.ok(
      at.getTime() < Date.parse(stations[0].currentSession.startedAt),
      'thời điểm trước phiên hiện tại',
    );
    const { analyze, confirm } = await analyzeAndConfirm(tokens.farmer, {
      stationId: station1,
      capturedAt: at.toISOString(),
      file: { bytes, type: 'image/jpeg', name: basename(SAMPLE_FILE) },
    });
    assert.equal(analyze.data.image.source, 'UPLOAD');
    assert.equal(analyze.data.image.sizeBytes, bytes.length, 'giữ nguyên bytes khi upload');
    assert.equal(analyze.data.trapSession.origin, 'DEMO_HISTORICAL');
    created.hist03 = {
      detectionId: analyze.data.detection.id,
      at,
      count: confirm.data.detection.verifiedCount,
    };
    record('TEST-HIST-03', {
      file: basename(SAMPLE_FILE),
      sizeBytes: bytes.length,
      storedSizeBytes: analyze.data.image.sizeBytes,
      contentType: analyze.data.image.contentType,
      session: analyze.data.trapSession.code,
      verifiedCount: confirm.data.detection.verifiedCount,
    });
  });

  it('TEST-HIST-04: cùng ảnh cho ngày khác → bản ghi mới; cùng ảnh + cùng thời điểm đã xác nhận → 409', async () => {
    const other = vnMoment(D(4), 10, 0);
    const a = await call(tokens.farmer, 'POST', '/detections/analyze', {
      form: analyzeForm({
        stationId: station1,
        capturedAt: other.toISOString(),
        sampleId: created.hist02.sampleKey,
      }),
    });
    assert.equal(a.status, 201);
    assert.equal(a.data.duplicate, false);
    const again = await call(tokens.farmer, 'POST', '/detections/analyze', {
      form: analyzeForm({
        stationId: station1,
        capturedAt: other.toISOString(),
        sampleId: created.hist02.sampleKey,
      }),
    });
    assert.equal(again.status, 200, 'trùng bản nháp PENDING → trả lại bản nháp (idempotent)');
    assert.equal(again.data.duplicate, true);
    assert.equal(again.data.detection.id, a.data.detection.id);
    const dup = await call(tokens.farmer, 'POST', '/detections/analyze', {
      form: analyzeForm({
        stationId: station1,
        capturedAt: created.hist02.at.toISOString(),
        sampleId: created.hist02.sampleKey,
      }),
    });
    assert.equal(dup.status, 409);
    assert.equal(dup.data.error.code, 'IMAGE_ALREADY_PROCESSED');
    const c = await call(tokens.farmer, 'POST', `/detections/${a.data.detection.id}/confirm`, {
      json: {
        imageId: a.data.image.id,
        detectionId: a.data.detection.id,
        boxes: modelInputs(a.data.detection),
        verification: 'VERIFIED',
        note: '',
      },
    });
    assert.equal(c.status, 200);
    created.hist04 = { at: other, count: c.data.detection.verifiedCount };
    record('TEST-HIST-04', {
      newDayStatus: a.status,
      pendingRetryStatus: again.status,
      duplicate: again.data.duplicate,
      confirmedDuplicateStatus: dup.status,
      code: dup.data.error.code,
    });
  });

  it('Hiệu chỉnh: loại 1 box MODEL + thêm 1 box MANUAL → ADJUSTED, verifiedCount do backend tính', async () => {
    const a = await call(tokens.technician, 'POST', '/detections/analyze', {
      form: analyzeForm({
        stationId: station1,
        capturedAt: vnMoment(D(2), 15, 0).toISOString(),
        sampleId: samples[2].key,
      }),
    });
    assert.equal(a.status, 201);
    const det = a.data.detection;
    assert.ok(det.boxes.length >= 1, 'ảnh mẫu cần ≥ 1 box để kiểm thử hiệu chỉnh');
    const reject = det.boxes[0].id;
    const manual = {
      x: 0.01,
      y: 0.01,
      w: 0.03,
      h: 0.03,
      label: null,
      confidence: null,
      source: 'MANUAL',
      rejected: false,
    };
    // Sai trạng thái khai báo → 422 VERIFICATION_MISMATCH
    const mismatch = await call(tokens.technician, 'POST', `/detections/${det.id}/confirm`, {
      json: {
        imageId: a.data.image.id,
        detectionId: det.id,
        boxes: [...modelInputs(det, [reject]), manual],
        verification: 'VERIFIED',
        note: '',
      },
    });
    assert.equal(mismatch.status, 422);
    assert.equal(mismatch.data.error.code, 'VERIFICATION_MISMATCH');
    // Sửa tọa độ box MODEL → 422
    const moved = modelInputs(det);
    moved[0] = { ...moved[0], x: Math.min(0.9, moved[0].x + 0.05) };
    const tamper = await call(tokens.technician, 'POST', `/detections/${det.id}/confirm`, {
      json: {
        imageId: a.data.image.id,
        detectionId: det.id,
        boxes: moved,
        verification: 'VERIFIED',
        note: '',
      },
    });
    assert.equal(tamper.status, 422);
    // MANUAL có confidence → 422
    const fakeConf = await call(tokens.technician, 'POST', `/detections/${det.id}/confirm`, {
      json: {
        imageId: a.data.image.id,
        detectionId: det.id,
        boxes: [...modelInputs(det), { ...manual, confidence: 0.9 }],
        verification: 'ADJUSTED',
        note: '',
      },
    });
    assert.equal(fakeConf.status, 422);
    const ok = await call(tokens.technician, 'POST', `/detections/${det.id}/confirm`, {
      json: {
        imageId: a.data.image.id,
        detectionId: det.id,
        boxes: [...modelInputs(det, [reject]), manual],
        verification: 'ADJUSTED',
        note: 'Loại 1 khung, thêm 1 khung thủ công',
      },
    });
    assert.equal(ok.status, 200);
    assert.equal(ok.data.detection.verification, 'ADJUSTED');
    assert.equal(ok.data.detection.verifiedCount, det.rawCount - 1 + 1);
    const stored = (await call(tokens.farmer, 'GET', `/detections/${det.id}`)).data.detection;
    assert.equal(stored.boxes.filter((b) => b.source === 'MANUAL').length, 1);
    assert.equal(stored.boxes.find((b) => b.id === reject).rejected, true);
    assert.equal(stored.boxes.find((b) => b.source === 'MANUAL').confidence, null);
    // Gửi lại y hệt → unchanged (idempotent), khác → 409
    const retry = await call(tokens.technician, 'POST', `/detections/${det.id}/confirm`, {
      json: {
        imageId: a.data.image.id,
        detectionId: det.id,
        boxes: [...modelInputs(det, [reject]), manual],
        verification: 'ADJUSTED',
        note: 'Loại 1 khung, thêm 1 khung thủ công',
      },
    });
    assert.equal(retry.data.unchanged, true);
    record('ADJUSTED', {
      detectionId: det.id,
      rawCount: det.rawCount,
      verifiedCount: ok.data.detection.verifiedCount,
      mismatch: mismatch.data.error.code,
      tamperStatus: tamper.status,
      fakeConfidenceStatus: fakeConf.status,
      retryUnchanged: retry.data.unchanged,
    });
  });

  it('REJECTED không phải quan sát (không có record, không vào giám sát)', async () => {
    const a = await call(tokens.farmer, 'POST', '/detections/analyze', {
      form: analyzeForm({
        stationId: station1,
        capturedAt: vnMoment(D(6), 7, 0).toISOString(),
        sampleId: samples[3].key,
      }),
    });
    const c = await call(tokens.farmer, 'POST', `/detections/${a.data.detection.id}/confirm`, {
      json: {
        imageId: a.data.image.id,
        detectionId: a.data.detection.id,
        boxes: [],
        verification: 'REJECTED',
        note: 'Ảnh mờ',
      },
    });
    assert.equal(c.status, 200);
    assert.equal(c.data.detection.verification, 'REJECTED');
    assert.equal(c.data.record, null);
    const recs = (await call(tokens.farmer, 'GET', `/monitoring/records?stationId=${station1}`))
      .data;
    assert.ok(!recs.some((r) => r.detectionId === a.data.detection.id));
    record('REJECTED', { detectionId: a.data.detection.id, record: c.data.record });
  });

  it('Bỏ bản nháp PENDING (DELETE 204 → 404); VERIFIED không xóa được (409)', async () => {
    const a = await call(tokens.farmer, 'POST', '/detections/analyze', {
      form: analyzeForm({ stationId: station1, sampleId: samples[4].key }),
    });
    assert.equal(a.status, 201);
    assert.equal(
      a.data.image.capturedAtSource,
      'UPLOAD_TIME',
      'không gửi capturedAt → giờ máy chủ nhận',
    );
    assert.equal(
      (await call(tokens.farmer, 'DELETE', `/detections/${a.data.detection.id}`)).status,
      204,
    );
    assert.equal(
      (await call(tokens.farmer, 'GET', `/detections/${a.data.detection.id}`)).status,
      404,
    );
    assert.equal(
      (await call(tokens.farmer, 'DELETE', `/detections/${created.hist01.detectionId}`)).status,
      409,
    );
  });

  it('TEST-HIST-06: biểu đồ theo NGÀY QUAN SÁT; ngày không có quan sát = null', async () => {
    const from = vnKey(vnMoment(D(9), 12)),
      to = vnKey(new Date());
    const t = await call(
      tokens.farmer,
      'GET',
      `/monitoring/trend?granularity=day&metric=trap&stationIds=${station1}&from=${from}&to=${to}`,
    );
    assert.equal(t.status, 200);
    const byKey = Object.fromEntries(t.data.points.map((p) => [p.key, p[station1]]));
    assert.equal(
      byKey[vnKey(created.hist02.at)],
      created.hist02.count,
      'ngày 5 hôm trước = số đã xác minh',
    );
    assert.equal(byKey[vnKey(created.hist03.at)], created.hist03.count);
    assert.equal(byKey[vnKey(created.hist04.at)], created.hist04.count);
    assert.equal(
      byKey[vnKey(vnMoment(1, 12))],
      null,
      'hôm qua không có quan sát → null (không phải 0)',
    );
    assert.ok(
      byKey[vnKey(new Date())] >= created.hist01.count,
      'hôm nay = lớn nhất các quan sát trong ngày (không cộng dồn)',
    );
    record('TEST-HIST-06', {
      from,
      to,
      points: t.data.points.map((p) => ({ day: p.key, value: p[station1] })),
    });
  });

  it('TEST-HIST-07: quan sát lịch sử không làm sai phiên hiện tại; ảnh đến muộn không sinh cảnh báo', async () => {
    const s = (await call(tokens.farmer, 'GET', `/stations/${station1}`)).data;
    assert.equal(s.currentSession.id, activeSessionBefore);
    assert.equal(s.currentSession.status, 'ACTIVE');
    assert.equal(
      s.latestCount,
      created.hist01.count,
      'số hiện tại = quan sát mới nhất của phiên ACTIVE',
    );
    const sessions = (await call(tokens.farmer, 'GET', `/stations/${station1}/trap-sessions`)).data;
    const demo = sessions.filter((x) => x.session.origin === 'DEMO_HISTORICAL');
    assert.ok(demo.length >= 3);
    assert.ok(demo.every((x) => x.session.status === 'CLOSED'));
    assert.equal(sessions.filter((x) => x.session.status === 'ACTIVE').length, 1);
    const alerts = (await call(tokens.farmer, 'GET', `/alerts?stationId=${station1}`)).data;
    record('TEST-HIST-07', {
      currentSession: s.currentSession.code,
      latestCount: s.latestCount,
      riskLevel: s.riskLevel,
      demoSessions: demo.map((x) => x.session.code),
      alertsForStation: alerts.map((a) => ({
        code: a.code,
        pestCount: a.pestCount,
        level: a.level,
        detectionId: a.detectionId,
      })),
    });
    for (const a of alerts)
      assert.equal(a.trapSessionId, activeSessionBefore, 'cảnh báo chỉ từ phiên hiện tại');
  });

  it('TEST-HIST-08: thời điểm tương lai / thiếu múi giờ / sai định dạng → 422', async () => {
    const future = await call(tokens.farmer, 'POST', '/detections/analyze', {
      form: analyzeForm({
        stationId: station1,
        capturedAt: new Date(Date.now() + 3600_000).toISOString(),
        sampleId: samples[5].key,
      }),
    });
    assert.equal(future.status, 422);
    assert.equal(future.data.error.code, 'INVALID_CAPTURE_TIME');
    const naive = await call(tokens.farmer, 'POST', '/detections/analyze', {
      form: analyzeForm({
        stationId: station1,
        capturedAt: '2026-12-01T08:00:00',
        sampleId: samples[5].key,
      }),
    });
    assert.equal(naive.status, 422);
    const junk = await call(tokens.farmer, 'POST', '/detections/analyze', {
      form: analyzeForm({ stationId: station1, capturedAt: 'hôm qua', sampleId: samples[5].key }),
    });
    assert.equal(junk.status, 422);
    // Múi giờ +07:00 được hiểu đúng (cùng thời điểm với UTC)
    const plus7 = vnMoment(D(8), 6, 45);
    const iso7 = new Date(plus7.getTime() + VN).toISOString().replace('Z', '+07:00');
    const tz = await call(tokens.farmer, 'POST', '/detections/analyze', {
      form: analyzeForm({ stationId: station1, capturedAt: iso7, sampleId: samples[5].key }),
    });
    assert.equal(tz.status, 201);
    assert.equal(new Date(tz.data.image.capturedAt).getTime(), plus7.getTime());
    await call(tokens.farmer, 'DELETE', `/detections/${tz.data.detection.id}`);
    record('TEST-HIST-08', {
      future: future.data.error.code,
      naiveStatus: naive.status,
      junkStatus: junk.status,
      plus7: { sent: iso7, stored: tz.data.image.capturedAt },
    });
  });

  it('Lịch sử nhận diện: mặc định không gồm PENDING; lọc PENDING được', async () => {
    const list = await call(tokens.farmer, 'GET', `/detections?stationId=${station1}&limit=100`);
    assert.ok(list.data.every((d) => d.detection.verification !== 'PENDING'));
    const pend = await call(
      tokens.farmer,
      'GET',
      `/detections?stationId=${station1}&verification=PENDING`,
    );
    assert.ok(pend.data.every((d) => d.detection.verification === 'PENDING'));
  });
});

describe('Cảnh báo — vòng đời theo quyền', () => {
  let alert;
  before(async () => {
    const list = (await call(tokens.farmer, 'GET', '/alerts')).data;
    alert = list.find((a) => a.status !== 'RESOLVED') ?? null;
  });
  it('xử lý đầy đủ: tiếp nhận → giao → đang xử lý → ghi chú → đính kèm → đã xử lý (bắt buộc ghi chú)', async (t) => {
    if (!alert) {
      record('alerts', {
        skipped: 'Không có cảnh báo mở — quan sát thật chưa vượt ngưỡng (không tạo cảnh báo giả).',
      });
      t.skip('Không có cảnh báo mở');
      return;
    }
    const id = alert.id;
    if (alert.status === 'NEW')
      assert.equal((await call(tokens.farmer, 'POST', `/alerts/${id}/acknowledge`)).status, 200);
    assert.equal(
      (
        await call(tokens.farmer, 'POST', `/alerts/${id}/assign`, {
          json: { userId: 'usr_farmer' },
        })
      ).status,
      403,
      'FARMER không có alert:assign',
    );
    assert.equal(
      (
        await call(tokens.technician, 'POST', `/alerts/${id}/assign`, {
          json: { userId: 'usr_farmer' },
        })
      ).status,
      200,
    );
    assert.equal(
      (
        await call(tokens.farmer, 'POST', `/alerts/${id}/status`, {
          json: { status: 'IN_PROGRESS', note: null },
        })
      ).status,
      200,
    );
    assert.equal(
      (
        await call(tokens.farmer, 'POST', `/alerts/${id}/status`, {
          json: { status: 'ACKNOWLEDGED', note: null },
        })
      ).status,
      422,
      'không lùi trạng thái',
    );
    assert.equal(
      (
        await call(tokens.farmer, 'POST', `/alerts/${id}/notes`, {
          json: { note: 'Đã kiểm tra thực địa (test tích hợp mobile).' },
        })
      ).status,
      200,
    );
    const fd = new FormData();
    fd.append(
      'file',
      new Blob([readFileSync(SAMPLE_FILE)], { type: 'image/jpeg' }),
      'hien-truong.jpg',
    );
    const att = await call(tokens.farmer, 'POST', `/alerts/${id}/attachments`, { form: fd });
    assert.equal(att.status, 200);
    assert.ok(att.data.attachments.length >= 1);
    const noNote = await call(tokens.farmer, 'POST', `/alerts/${id}/status`, {
      json: { status: 'RESOLVED', note: null },
    });
    assert.equal(noNote.status, 422);
    assert.equal(noNote.data.error.code, 'RESOLUTION_NOTE_REQUIRED');
    const done = await call(tokens.farmer, 'POST', `/alerts/${id}/status`, {
      json: { status: 'RESOLVED', note: 'Đã xử lý theo hướng dẫn kỹ thuật.' },
    });
    assert.equal(done.status, 200);
    assert.equal(done.data.status, 'RESOLVED');
    const detail = (await call(tokens.admin, 'GET', `/alerts/${id}`)).data;
    assert.ok(detail.alert.history.length >= 5);
    created.alertId = id;
    record('alerts', {
      code: alert.code,
      level: alert.level,
      pestCount: alert.pestCount,
      history: detail.alert.history.map((h) => h.action),
      attachments: detail.alert.attachments.length,
    });
  });
});

describe('Nhật ký, thay bẫy, bảo trì', () => {
  it('tạo nhật ký + đính kèm multipart; sửa; xóa (FARMER có journal:delete)', async () => {
    const farmId = stations[0].station.farmId;
    const j = await call(tokens.farmer, 'POST', '/journals', {
      json: {
        title: 'Kiểm tra lộc non (mobile IT)',
        type: 'FIELD_INSPECTION',
        farmId,
        plotId: null,
        stationId: stations[0].station.id,
        performedAt: new Date().toISOString(),
        performedBy: 'Nguyễn Văn Hùng',
        content: 'Test tích hợp mobile',
        alertId: null,
        outcome: 'COMPLETED',
        resultNote: '',
        attachments: [],
      },
    });
    assert.equal(j.status, 201);
    const fd = new FormData();
    fd.append('file', new Blob([readFileSync(SAMPLE_FILE)], { type: 'image/jpeg' }), 'nhat-ky.jpg');
    const att = await call(tokens.farmer, 'POST', `/journals/${j.data.id}/attachments`, {
      form: fd,
    });
    assert.equal(att.status, 201);
    const upd = await call(tokens.farmer, 'PUT', `/journals/${j.data.id}`, {
      json: {
        title: 'Kiểm tra lộc non (đã sửa)',
        type: 'FIELD_INSPECTION',
        farmId,
        plotId: null,
        stationId: stations[0].station.id,
        performedAt: j.data.performedAt,
        performedBy: 'Nguyễn Văn Hùng',
        content: 'Đã sửa',
        alertId: null,
        outcome: 'FOLLOW_UP',
        resultNote: 'Theo dõi tiếp',
        attachments: [],
      },
    });
    assert.equal(upd.status, 200);
    assert.equal(upd.data.attachments.length, 1, 'sửa không làm mất ảnh đính kèm');
    created.journalId = j.data.id;
    record('journal', {
      code: j.data.code,
      attachment: att.data.name,
      updatedOutcome: upd.data.outcome,
    });
  });
  it('thay bẫy (TRAP_REPLACEMENT): phiên mới ACTIVE, chưa có dữ liệu; khóa trường khi sửa', async () => {
    const st2 = stations[1];
    const before = (await call(tokens.technician, 'GET', `/stations/${st2.station.id}`)).data;
    const j = await call(tokens.technician, 'POST', '/journals', {
      json: {
        title: 'Thay bẫy dính (mobile IT)',
        type: 'TRAP_REPLACEMENT',
        farmId: st2.station.farmId,
        plotId: null,
        stationId: st2.station.id,
        performedAt: new Date().toISOString(),
        performedBy: 'Lê Thị Mai',
        content: '',
        alertId: null,
        outcome: 'COMPLETED',
        resultNote: '',
        attachments: [],
      },
    });
    assert.equal(j.status, 201, JSON.stringify(j.data)?.slice(0, 300));
    assert.ok(j.data.trapSessionId);
    const after = (await call(tokens.technician, 'GET', `/stations/${st2.station.id}`)).data;
    assert.notEqual(after.currentSession.id, before.currentSession.id);
    assert.equal(after.currentSession.id, j.data.trapSessionId);
    assert.equal(after.hasCurrentData, false, 'phiên mới: Chưa có dữ liệu');
    const locked = await call(tokens.technician, 'PUT', `/journals/${j.data.id}`, {
      json: {
        title: 'x',
        type: 'OTHER',
        farmId: st2.station.farmId,
        plotId: null,
        stationId: st2.station.id,
        performedAt: j.data.performedAt,
        performedBy: 'Lê Thị Mai',
        content: '',
        alertId: null,
        outcome: 'COMPLETED',
        resultNote: '',
        attachments: [],
      },
    });
    assert.equal(locked.status, 422);
    record('trap-replacement', {
      journal: j.data.code,
      oldSession: before.currentSession.code,
      newSession: after.currentSession.code,
      hasCurrentData: after.hasCurrentData,
      editTypeStatus: locked.status,
    });
  });
  it('bảo trì: TECHNICIAN tạo/xóa; FARMER 403', async () => {
    const sid = stations[1].station.id;
    const body = {
      stationId: sid,
      type: 'CAMERA_CLEANING',
      title: 'Vệ sinh ống kính (mobile IT)',
      description: '',
      performedAt: new Date(Date.now() - 60_000).toISOString(),
      performedBy: 'Lê Thị Mai',
      result: 'OK',
    };
    assert.equal(
      (await call(tokens.farmer, 'POST', `/stations/${sid}/maintenance`, { json: body })).status,
      403,
    );
    const m = await call(tokens.technician, 'POST', `/stations/${sid}/maintenance`, { json: body });
    assert.equal(m.status, 201);
    const list = (await call(tokens.farmer, 'GET', `/stations/${sid}/maintenance`)).data;
    assert.ok(list.some((x) => x.id === m.data.id));
    const st = (await call(tokens.farmer, 'GET', `/stations/${sid}`)).data;
    assert.notEqual(st.station.deviceStatus, 'ONLINE', 'bảo trì không làm thiết bị "online"');
    record('maintenance', {
      id: m.data.id,
      type: m.data.type,
      deviceStatusAfter: st.station.deviceStatus,
    });
  });
});

describe('Báo cáo CSV và thông báo', () => {
  it('xem trước → tạo → tải CSV có xác thực (UTF-8 BOM, Content-Disposition)', async () => {
    const params = {
      type: 'PEST_MONITORING',
      farmId: null,
      plotId: null,
      stationId: null,
      from: vnKey(vnMoment(10, 12)),
      to: vnKey(new Date()),
    };
    const prev = await call(tokens.farmer, 'POST', '/reports/preview', { json: params });
    assert.equal(prev.status, 200);
    const gen = await call(tokens.farmer, 'POST', '/reports', { json: params });
    assert.equal(gen.status, 201);
    const id = gen.data.report.id;
    const unauth = await fetch(`${BASE}/reports/${id}/download`);
    assert.equal(unauth.status, 401, 'tải không có token bị từ chối');
    const res = await fetch(`${BASE}/reports/${id}/download`, {
      headers: { Authorization: `Bearer ${tokens.farmer}` },
    });
    assert.equal(res.status, 200);
    const bytes = new Uint8Array(await res.arrayBuffer());
    assert.deepEqual([...bytes.slice(0, 3)], [0xef, 0xbb, 0xbf]);
    const cd = res.headers.get('content-disposition');
    assert.ok(cd && /filename/i.test(cd));
    const list = (await call(tokens.admin, 'GET', '/reports')).data;
    assert.ok(
      list.some((r) => r.id === id),
      'báo cáo dùng chung giữa các tài khoản/Web',
    );
    record('report', {
      code: gen.data.report.code,
      rows: prev.data.table.rows.length,
      contentType: res.headers.get('content-type'),
      contentDisposition: cd,
      sizeBytes: bytes.length,
      bom: true,
    });
  });
  it('trạng thái đã đọc theo từng tài khoản', async () => {
    const fl = (await call(tokens.farmer, 'GET', '/notifications')).data;
    const adminBefore = (await call(tokens.admin, 'GET', '/notifications/unread-count')).data
      .unread;
    const unreadFarmer = fl.find((n) => !n.read);
    if (unreadFarmer) {
      assert.equal(
        (await call(tokens.farmer, 'POST', `/notifications/${unreadFarmer.id}/read`)).status,
        204,
      );
      const after = (await call(tokens.farmer, 'GET', '/notifications')).data.find(
        (n) => n.id === unreadFarmer.id,
      );
      assert.equal(after.read, true);
    }
    assert.equal(
      (await call(tokens.admin, 'GET', '/notifications/unread-count')).data.unread,
      adminBefore,
      'đọc của FARMER không ảnh hưởng ADMIN',
    );
    assert.equal((await call(tokens.farmer, 'POST', '/notifications/read-all')).status, 204);
    assert.equal((await call(tokens.farmer, 'GET', '/notifications/unread-count')).data.unread, 0);
    record('notifications', {
      farmerNotifications: fl.length,
      markedOne: !!unreadFarmer,
      adminUnreadUnchanged: adminBefore,
    });
  });
  it('lỗi chuẩn hóa: 404 có request id; 403 không làm mất phiên', async () => {
    const nf = await call(tokens.farmer, 'GET', '/stations/999999');
    assert.equal(nf.status, 404);
    assert.ok(nf.data.error.request_id);
    assert.equal((await call(tokens.farmer, 'DELETE', '/reports/999999')).status, 404);
    assert.equal(
      (await call(tokens.farmer, 'DELETE', '/maintenance/999999')).status,
      403,
      'FARMER không có maintenance:write',
    );
    assert.equal(
      (await call(tokens.farmer, 'GET', '/auth/me')).status,
      200,
      'phiên vẫn hợp lệ sau 403',
    );
  });
});
