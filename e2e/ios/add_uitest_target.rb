# Thêm UI test target (XCUITest) vào project Xcode do `expo prebuild` sinh ra (thư mục build ASCII).
# Không sửa mã nguồn ứng dụng; chạy lại an toàn (idempotent).
require 'xcodeproj'

ios_dir = ARGV[0] or abort('usage: add_uitest_target.rb <ios_dir> <swift_dir>')
swift_dir = ARGV[1]
project_path = Dir[File.join(ios_dir, '*.xcodeproj')].first
project = Xcodeproj::Project.open(project_path)
app = project.targets.find { |t| t.product_type == 'com.apple.product-type.application' }
name = 'AgriGuardAIUITests'

target = project.targets.find { |t| t.name == name }
unless target
  target = project.new_target(:ui_test_bundle, name, :ios, '15.1')
  target.add_dependency(app)
end
group = project.main_group[name] || project.main_group.new_group(name, name)
Dir[File.join(swift_dir, '*.swift')].each do |src|
  dest = File.join(ios_dir, name, File.basename(src))
  FileUtils.mkdir_p(File.dirname(dest))
  FileUtils.cp(src, dest)
  next if group.files.any? { |f| f.path == File.basename(src) }
  ref = group.new_file(File.basename(src))
  target.add_file_references([ref])
end
target.build_configurations.each do |c|
  c.build_settings['TEST_TARGET_NAME'] = app.name
  c.build_settings['PRODUCT_NAME'] = '$(TARGET_NAME)'
  c.build_settings['PRODUCT_MODULE_NAME'] = name
  c.build_settings['PRODUCT_BUNDLE_IDENTIFIER'] = 'com.agriguardai.mobile.uitests'
  c.build_settings['SWIFT_VERSION'] = '5.0'
  c.build_settings['GENERATE_INFOPLIST_FILE'] = 'YES'
  c.build_settings['CODE_SIGNING_ALLOWED'] = 'NO'
  c.build_settings['IPHONEOS_DEPLOYMENT_TARGET'] = '15.1'
end
project.save

scheme_path = File.join(project_path, 'xcshareddata', 'xcschemes', "#{app.name}.xcscheme")
scheme = Xcodeproj::XCScheme.new(scheme_path)
unless scheme.test_action.testables.any? { |t| t.buildable_references.any? { |b| b.target_name == name } }
  scheme.test_action.add_testable(Xcodeproj::XCScheme::TestAction::TestableReference.new(target))
end
scheme.save_as(project_path, app.name, true)
puts "UI test target #{name} sẵn sàng trong #{File.basename(project_path)}"
