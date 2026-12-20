// Kiểm thử runtime iOS Simulator (XCUITest) với backend THẬT (test stack + YOLO26n thật).
// Mật khẩu demo nhận qua biến môi trường TEST_RUNNER_AGRIGUARD_*_PASSWORD (xcodebuild bỏ tiền tố),
// không nằm trong mã nguồn. Ảnh chụp màn hình lưu dưới dạng attachment trong .xcresult.
import XCTest

final class AgriGuardUITests: XCTestCase {
  var app: XCUIApplication!

  override func setUp() {
    continueAfterFailure = false
    app = XCUIApplication()
    app.launch()
    addUIInterruptionMonitor(withDescription: "Quyền hệ thống") { alert in
      for label in ["Allow", "OK", "Cho phép", "Allow Full Access", "Allow Access to All Photos"] where alert.buttons[label].exists {
        alert.buttons[label].tap()
        return true
      }
      return false
    }
  }

  // MARK: helpers

  func el(_ id: String) -> XCUIElement { app.descendants(matching: .any)[id].firstMatch }

  @discardableResult
  func wait(_ id: String, _ timeout: TimeInterval = 20) -> XCUIElement {
    let e = el(id)
    if !e.waitForExistence(timeout: timeout) {
      shot("debug-missing-\(id)")
      print("=== UI TREE (missing \(id)) ===\n\(app.debugDescription)")
      XCTFail("Không thấy \(id)")
    }
    return e
  }

  func tap(_ id: String, _ timeout: TimeInterval = 20) {
    let e = wait(id, timeout)
    let deadline = Date().addingTimeInterval(5)
    while !e.isHittable && Date() < deadline { usleep(200_000) }
    e.tap()
  }

  /// Quay về màn gốc của tab (thanh tab hiển thị lại).
  func backToRoot() {
    for _ in 0..<5 {
      let back = app.navigationBars.buttons.firstMatch
      if !back.exists { return }
      back.tap()
      sleep(1)
    }
  }

  /// Chạm và xác nhận đã chuyển màn (thử lại nếu lần chạm rơi vào lúc đang chuyển cảnh).
  func tapExpect(_ id: String, expect: String) {
    for _ in 0..<4 {
      tap(id)
      if el(expect).waitForExistence(timeout: 4) { return }
    }
    wait(expect, 2)
  }

  /// Chạm tab và xác nhận đã chuyển màn (thử lại nếu lần chạm rơi vào lúc đang chuyển cảnh).
  func tapTab(_ id: String, expect: String) {
    backToRoot()
    for _ in 0..<4 {
      tap(id)
      if el(expect).waitForExistence(timeout: 4) { return }
    }
    wait(expect, 2)
  }

  func text(_ s: String, _ timeout: TimeInterval = 15) -> Bool {
    app.staticTexts.containing(NSPredicate(format: "label CONTAINS %@", s)).firstMatch.waitForExistence(timeout: timeout)
  }

  func shot(_ name: String) {
    let a = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
    a.name = name
    a.lifetime = .keepAlways
    add(a)
  }

  func scrollTo(_ id: String, in scrollId: String? = nil, max: Int = 8) {
    let target = el(id)
    var n = 0
    while !(target.exists && target.isHittable) && n < max {
      (scrollId.map { el($0) } ?? app).swipeUp()
      n += 1
    }
  }

  func password(_ role: String) -> String {
    ProcessInfo.processInfo.environment["AGRIGUARD_\(role.uppercased())_PASSWORD"] ?? ""
  }

  func ensureLoggedOut() {
    if el("login-submit").waitForExistence(timeout: 8) { return }
    tapTab("tab-more", expect: "more-scroll")
    scrollTo("logout")
    tap("logout")
    let alert = app.alerts.firstMatch
    XCTAssertTrue(alert.waitForExistence(timeout: 5))
    alert.buttons["Đăng xuất"].tap()
    wait("login-submit")
  }

  func login(_ role: String) {
    ensureLoggedOut()
    typeSlow(wait("login-identifier"), "\(role)@agriguard.demo")
    typeSlow(el("login-password"), password(role), verify: false)
    tap("login-submit")
    wait("greeting", 30)
  }

  /// Gõ từng ký tự: TextInput controlled của React Native có thể rơi ký tự khi XCUITest gõ quá nhanh.
  func typeSlow(_ e: XCUIElement, _ value: String, verify: Bool = true) {
    for attempt in 0..<3 {
      var n = 0
      while !e.isHittable && n < 4 { app.swipeUp(); n += 1 }
      e.tap()
      usleep(300_000)
      if let cur = e.value as? String, !cur.isEmpty, cur != e.placeholderValue {
        e.typeText(String(repeating: XCUIKeyboardKey.delete.rawValue, count: cur.count + 2))
      }
      for ch in value {
        e.typeText(String(ch))
        usleep(40_000)
      }
      if !verify || (e.value as? String) == value { return }
    }
    XCTFail("Không nhập được giá trị vào ô")
  }

  func dismissKeyboard() {
    if app.keyboards.count > 0 { app.keyboards.buttons.allElementsBoundByIndex.last?.tap() }
  }

  // MARK: tests

  func test01_LoginErrorsAndDashboard() {
    ensureLoggedOut()
    shot("01-login")
    tap("login-submit")
    XCTAssertTrue(text("Vui lòng nhập email"))
    typeSlow(el("login-identifier"), "farmer@agriguard.demo")
    typeSlow(el("login-password"), "sai-mat-khau-x", verify: false)
    tap("login-submit")
    XCTAssertTrue(text("không đúng", 15))
    shot("01b-login-invalid")
    login("farmer")
    XCTAssertTrue(text("Nguyễn Văn Hùng"))
    sleep(2)
    shot("02-dashboard")
    el("dashboard-scroll").swipeUp()
    shot("02b-dashboard-chart")
  }

  func test02_FarmsStationsDetail() {
    login("farmer")
    tapTab("tab-more", expect: "more-scroll")
    tapExpect("menu-farms", expect: "farm-list")
    wait("farm-FARM-CP-001")
    shot("03-farm-list")
    tap("farm-FARM-CP-001")
    XCTAssertTrue(text("Lô trồng"))
    shot("03b-farm-detail")
    tapTab("tab-stations", expect: "station-list")
    wait("station-card-CP-01")
    shot("04-station-list")
    tap("station-card-CP-01")
    wait("station-detail")
    sleep(1)
    shot("05-station-detail")
    tap("action-sessions")
    XCTAssertTrue(app.descendants(matching: .any).matching(NSPredicate(format: "identifier BEGINSWITH 'session-TS-'")).firstMatch.waitForExistence(timeout: 15))
    sleep(1)
    shot("05b-trap-sessions")
  }

  func pickPastDate(daysBack: Int) {
    tap("observed-at-date")
    let picker = app.datePickers.firstMatch
    XCTAssertTrue(picker.waitForExistence(timeout: 5))
    let date = Calendar(identifier: .gregorian).date(byAdding: .day, value: -daysBack, to: Date())!
    var cal = Calendar(identifier: .gregorian)
    cal.timeZone = TimeZone(identifier: "Asia/Ho_Chi_Minh")!
    let day = cal.component(.day, from: date)
    let month = cal.component(.month, from: date)
    let candidates = [
      NSPredicate(format: "label CONTAINS %@", " \(day) tháng \(month)"),
      NSPredicate(format: "label CONTAINS %@", "\(day) tháng \(month)"),
      NSPredicate(format: "label ENDSWITH %@", " \(day)"),
    ]
    var tapped = false
    for p in candidates {
      let b = picker.buttons.matching(p).firstMatch
      if b.exists { b.tap(); tapped = true; break }
    }
    if !tapped { print(picker.debugDescription) }
    XCTAssertTrue(tapped, "Không chọn được ngày \(day)/\(month)")
    shot("07-historical-date-picker")
    tap("observed-at-done")
  }

  func test03_SampleHistoricalInferenceAndVerification() {
    login("farmer")
    tapTab("tab-detect", expect: "detect-scroll")
    tap("detect-station")
    tap("detect-station-option-1")
    tap("time-custom")
    pickPastDate(daysBack: 9)
    XCTAssertTrue(text("9 ngày trước"))
    XCTAssertTrue(el("demo-mode-badge").exists)
    tap("source-sample")
    wait("sample-6")
    sleep(2)
    shot("08-sample-selection")
    tap("sample-6")
    wait("image-preview")
    sleep(1)
    shot("06-detection-input")
    tap("analyze-submit")
    wait("confirm-detection", 90)
    sleep(2)
    shot("10-detection-result")
    XCTAssertTrue(text("AI đếm (chưa xác minh)"))
    // Loại khung AI đầu tiên + vẽ một khung thủ công
    scrollTo("box-row-0")
    tap("box-row-0")
    el("result-scroll").swipeDown()
    tap("toggle-reject")
    tap("tool-draw")
    let canvas = wait("box-canvas-overlay")
    // Kéo trong vùng ảnh đang hiển thị (phần trên canvas có thể bị header che khi trang đã cuộn).
    let manualBefore = app.descendants(matching: .any).matching(NSPredicate(format: "identifier BEGINSWITH 'box-row-'")).count
    canvas.coordinate(withNormalizedOffset: CGVector(dx: 0.62, dy: 0.62))
      .press(forDuration: 0.3, thenDragTo: canvas.coordinate(withNormalizedOffset: CGVector(dx: 0.78, dy: 0.74)))
    sleep(1)
    let manualAfter = app.descendants(matching: .any).matching(NSPredicate(format: "identifier BEGINSWITH 'box-row-'")).count
    XCTAssertEqual(manualAfter, manualBefore + 1, "Phải thêm đúng 1 khung thủ công")
    shot("11-bounding-box-verification")
    XCTAssertTrue(el("confirm-detection").label.contains("đã hiệu chỉnh"), "Nút xác nhận phải báo ADJUSTED")
    tap("confirm-detection")
    wait("saved-result", 30)
    XCTAssertTrue(text("Đã hiệu chỉnh"))
    shot("11b-confirmed-adjusted")
  }

  func test04_GalleryUploadInference() {
    login("farmer")
    tapTab("tab-detect", expect: "detect-scroll")
    tap("detect-station")
    tap("detect-station-option-1")
    tap("time-now")
    tap("source-gallery")
    sleep(4)
    shot("09a-photo-picker")
    print("=== PICKER TREE ===\n\(app.debugDescription)")
    let photo = app.images.matching(NSPredicate(format: "label BEGINSWITH 'Photo' OR label BEGINSWITH 'Ảnh'")).firstMatch
    if photo.waitForExistence(timeout: 15) { photo.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap() } else {
      print(app.debugDescription)
      XCTFail("Không thấy ảnh trong thư viện")
    }
    wait("image-preview", 20)
    sleep(1)
    el("detect-scroll").swipeUp()
    shot("09-gallery-upload")
    tap("analyze-submit")
    let deadline = Date().addingTimeInterval(90)
    while Date() < deadline && !el("confirm-detection").exists && !el("inline-error").exists { sleep(1) }
    if el("inline-error").exists {
      let msg = el("inline-error").staticTexts.allElementsBoundByIndex.map { $0.label }.joined(separator: " | ")
      el("detect-scroll").swipeUp()
      shot("09-gallery-error")
      XCTFail("Lỗi phân tích ảnh thư viện: \(msg)")
    }
    wait("confirm-detection", 5)
    sleep(2)
    shot("09b-gallery-result")
    tap("confirm-detection")
    wait("saved-result", 30)
    XCTAssertTrue(text("Đã xác minh"))
    shot("09c-gallery-confirmed")
  }

  func test05_CameraPermissionOpenCancel() {
    login("farmer")
    tapTab("tab-detect", expect: "detect-scroll")
    tap("source-camera")
    let springboard = XCUIApplication(bundleIdentifier: "com.apple.springboard")
    let sysAlert = springboard.alerts.firstMatch
    if sysAlert.waitForExistence(timeout: 6) {
      shot("12c-camera-permission-prompt")
      for label in ["Allow", "OK", "Cho phép"] where sysAlert.buttons[label].exists {
        sysAlert.buttons[label].tap()
        break
      }
    }
    sleep(3)
    shot("12d-camera-open")
    // iOS 26 Simulator mở được giao diện camera nhưng không có khung hình (không chụp được ảnh thật).
    // Phạm vi kiểm thử trên Simulator: quyền → mở camera → hủy → quay lại ứng dụng an toàn.
    let cancel = app.buttons["DismissImagePickerButton"]
    if cancel.waitForExistence(timeout: 8) {
      XCTAssertTrue(app.buttons["PhotoCapture"].exists, "Giao diện chụp ảnh hệ thống đã mở")
      cancel.tap()
      XCTAssertTrue(el("detect-scroll").waitForExistence(timeout: 10), "Quay lại màn hình nhận diện sau khi hủy")
      XCTAssertFalse(el("image-preview").exists, "Hủy chụp không tạo ảnh")
      shot("12e-camera-cancelled")
    } else {
      XCTAssertTrue(el("pick-message").waitForExistence(timeout: 10), "Phải báo camera không khả dụng")
      shot("12e-camera-unavailable")
    }
    XCTAssertEqual(app.state, .runningForeground)
  }

  func test06_Monitoring() {
    login("farmer")
    tapTab("tab-more", expect: "more-scroll")
    tap("menu-monitoring")
    tap("range-14")
    wait("monitoring-chart", 30)
    sleep(1)
    shot("12-monitoring-chart")
    el("monitoring-scroll").swipeUp()
    shot("12b-monitoring-history")
  }

  func test07_AlertsLifecycle() {
    login("farmer")
    tapTab("tab-alerts", expect: "alert-list")
    wait("alert-list")
    sleep(1)
    shot("13-alert-list")
    let first = app.descendants(matching: .any).matching(NSPredicate(format: "identifier BEGINSWITH 'alert-card-'")).firstMatch
    XCTAssertTrue(first.waitForExistence(timeout: 10))
    first.tap()
    wait("alert-detail")
    sleep(1)
    shot("14-alert-detail")
    if el("alert-ack").exists { tap("alert-ack"); sleep(2) }
    if el("alert-note").exists {
      typeSlow(el("alert-note"), "Da kiem tra lo A (iOS)", verify: false)
      dismissKeyboard()
      tap("alert-note-submit")
      sleep(2)
    }
    if el("alert-status-open").exists {
      tap("alert-status-open")
      tap("alert-status-target")
      // Chọn trạng thái đích hợp lệ do app gợi ý (RESOLVED nếu có, nếu không thì mở lại IN_PROGRESS).
      let resolved = el("alert-status-target-option-RESOLVED")
      if resolved.waitForExistence(timeout: 5) { resolved.tap() } else {
        let any = app.descendants(matching: .any).matching(NSPredicate(format: "identifier BEGINSWITH 'alert-status-target-option-'")).firstMatch
        if any.waitForExistence(timeout: 5) { any.tap() }
      }
      sleep(1)
      typeSlow(el("alert-status-note"), "Da xu ly (iOS)", verify: false)
      dismissKeyboard()
      tap("alert-status-submit")
      sleep(2)
    }
    shot("14b-alert-processed")
  }

  func test08_Journals() {
    login("farmer")
    tapTab("tab-more", expect: "more-scroll")
    tap("menu-journals")
    wait("journal-list")
    sleep(1)
    shot("15-journal-list")
    tap("journal-new")
    let title = wait("journal-title")
    typeSlow(title, "Kiểm tra lộc non lô A (iOS)")
    dismissKeyboard()
    tap("journal-farm")
    tap("journal-farm-option-1")
    shot("16-journal-form")
    tap("journal-save")
    wait("journal-detail", 30)
    shot("16b-journal-detail")
  }

  func test09_Reports() {
    login("farmer")
    tapTab("tab-more", expect: "more-scroll")
    tap("menu-reports")
    wait("report-list")
    sleep(1)
    shot("18-report-list")
    tap("report-new")
    tap("report-preview")
    wait("report-view", 30)
    sleep(1)
    shot("17-report-preview")
    tap("report-generate")
    wait("report-detail", 30)
    tap("report-download")
    XCTAssertTrue(text("UTF-8 có BOM", 30))
    shot("17b-report-downloaded")
    tap("report-share")
    sleep(3)
    shot("17c-share-sheet")
    let close = app.buttons["Close"].exists ? app.buttons["Close"] : app.buttons["Đóng"]
    if close.exists { close.tap() } else { app.swipeDown() }
  }

  func test10_NotificationsAccount() {
    login("farmer")
    tapExpect("open-notifications", expect: "notification-list")
    sleep(1)
    shot("19-notifications")
    if el("mark-all-read").isEnabled { tap("mark-all-read"); sleep(2) }
    XCTAssertTrue(text("0 chưa đọc"))
    app.navigationBars.buttons.firstMatch.tap()
    tapTab("tab-more", expect: "more-scroll")
    shot("20b-more-menu-farmer")
    XCTAssertFalse(el("menu-new-maintenance").exists, "FARMER không có maintenance:write")
    tap("profile-card")
    wait("account-screen")
    shot("20-account")
  }

  func test11_RoleIsolationTechnicianAndSessionRestore() {
    login("technician")
    tapTab("tab-more", expect: "more-scroll")
    XCTAssertTrue(wait("menu-new-maintenance").exists, "TECHNICIAN có maintenance:write")
    shot("21-more-menu-technician")
    tap("menu-new-maintenance")
    let t = wait("maintenance-title")
    typeSlow(t, "Vệ sinh ống kính (iOS)")
    dismissKeyboard()
    tap("maintenance-form-station")
    tap("maintenance-form-station-option-2")
    tap("maintenance-save")
    XCTAssertTrue(text("Vệ sinh ống kính (iOS)", 30))
    shot("22-maintenance-history")
    // Khôi phục phiên: tắt và mở lại ứng dụng → vào thẳng ứng dụng, không cần đăng nhập
    app.terminate()
    app.launch()
    wait("greeting", 30)
    XCTAssertTrue(text("Lê Thị Mai"))
    shot("23-session-restored")
    // Đổi tài khoản: không lộ dữ liệu tài khoản trước
    login("admin")
    XCTAssertTrue(text("Trần Minh Quân"))
    XCTAssertFalse(app.staticTexts["Lê Thị Mai"].exists)
    shot("24-switched-admin")
  }
}
