Pod::Spec.new do |s|
  s.name           = 'AflahaFocus'
  s.version        = '1.0.0'
  s.summary        = 'Mode Rendez-vous d’Aflaha (expérimental)'
  s.homepage       = 'https://github.com/islamdotsn/waxtu-juuli'
  s.license        = { :type => 'Proprietary' }
  s.author         = 'Aflaha'
  s.source         = { :path => '.' }
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.static_framework = true
  s.source_files   = '**/*.swift'
  s.frameworks     = 'FamilyControls', 'ManagedSettings', 'DeviceActivity', 'SwiftUI'
  s.dependency 'ExpoModulesCore'
end
