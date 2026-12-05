# Ajoute GoogleService-Info.plist aux ressources de l'appli iPhone (s'il n'y est pas déjà).
require 'xcodeproj'
path = File.expand_path('../ios/App/App.xcodeproj', __dir__)
project = Xcodeproj::Project.open(path)
target = project.targets.find { |t| t.name == 'App' }
group = project.main_group.find_subpath('App', false)
unless group.files.any? { |f| f.path == 'GoogleService-Info.plist' }
  ref = group.new_reference('GoogleService-Info.plist')
  target.resources_build_phase.add_file_reference(ref)
  project.save
  puts 'GoogleService-Info.plist ajouté au projet'
end
