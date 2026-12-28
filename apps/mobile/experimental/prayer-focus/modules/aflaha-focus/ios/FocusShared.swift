// Moteur commun à l'app et aux trois extensions. `plugin.js` le copie dans chaque extension.
// Rien ici n'utilise le réseau, et aucune appli choisie n'est écrite dans un journal.
import DeviceActivity
import FamilyControls
import Foundation
import ManagedSettings

struct FocusOccurrence: Codable {
  let prayerId: String
  /// Millisecondes depuis 1970, comme en JavaScript.
  let startsAt: Double
  let expiresAt: Double
  let body: String
}

struct FocusPlan: Codable {
  let occurrences: [FocusOccurrence]
  let texts: [String: String]
}

enum Focus {
  static let pauseMinutes = 15.0

  /// Réglages propres à Aflaha : les autres restrictions de Temps d'écran ne sont jamais touchées.
  private static let store = ManagedSettingsStore(named: ManagedSettingsStore.Name("aflaha.rendez-vous"))
  private static let center = DeviceActivityCenter()
  private static let defaults = UserDefaults(suiteName: "group.app.aflaha")

  private static let minute = 60_000.0
  /// iOS refuse une surveillance plus courte.
  private static let minimumInterval = 15 * minute
  /// iOS accepte 20 surveillances : deux par session, plus celle de la pause.
  private static let maximumSessions = 9

  private enum Key {
    static let plan = "focus.plan"
    static let selection = "focus.selection"
    static let releases = "focus.releases"
    static let failed = "focus.failed"
  }

  // MARK: - Ce qui est enregistré sur le téléphone

  static var plan: FocusPlan? {
    guard let data = defaults?.data(forKey: Key.plan) else { return nil }
    return try? JSONDecoder().decode(FocusPlan.self, from: data)
  }

  static func save(planJSON: String) {
    defaults?.set(Data(planJSON.utf8), forKey: Key.plan)
  }

  static var selection: FamilyActivitySelection {
    get {
      guard let data = defaults?.data(forKey: Key.selection) else { return FamilyActivitySelection() }
      return (try? JSONDecoder().decode(FamilyActivitySelection.self, from: data)) ?? FamilyActivitySelection()
    }
    set { defaults?.set(try? JSONEncoder().encode(newValue), forKey: Key.selection) }
  }

  /// Sessions suspendues par la personne : identifiant de la prière → fin de la suspension.
  static var releases: [String: Double] {
    get { defaults?.dictionary(forKey: Key.releases) as? [String: Double] ?? [:] }
    set { defaults?.set(newValue, forKey: Key.releases) }
  }

  static var failed: Bool {
    get { defaults?.bool(forKey: Key.failed) ?? false }
    set { defaults?.set(newValue, forKey: Key.failed) }
  }

  static var now: Double { Date().timeIntervalSince1970 * 1000 }

  // MARK: - Sessions

  static func active(at time: Double) -> [FocusOccurrence] {
    let paused = releases
    return (plan?.occurrences ?? []).filter {
      $0.startsAt <= time && time < $0.expiresAt && (paused[$0.prayerId] ?? 0) <= time
    }
  }

  static var isApplied: Bool {
    store.shield.applications != nil || store.shield.applicationCategories != nil || store.shield.webDomains != nil
  }

  /// Pose ou lève les restrictions, puis programme la suite. Peut être rappelé à tout moment.
  ///
  /// `tolerance` : iOS peut réveiller une extension un peu avant l'heure prévue.
  static func reconcile(tolerance: Double = 0) {
    let time = now + tolerance
    guard plan != nil else {
      clear()
      return
    }
    failed = !schedule(at: time)
    // Sans fin programmée, on ne pose rien : une appli ne doit jamais rester bloquée.
    if active(at: time).isEmpty || failed {
      store.clearAllSettings()
    } else {
      shield(selection)
    }
  }

  /// Pause demandée depuis l'écran de restriction. Elle ne coche aucune prière.
  static func pause() {
    let time = now
    var next = releases.filter { $0.value > time }
    for occurrence in active(at: time) {
      next[occurrence.prayerId] = min(occurrence.expiresAt, time + pauseMinutes * minute)
    }
    releases = next
    reconcile()
  }

  static func clear() {
    store.clearAllSettings()
    center.stopMonitoring()
    defaults?.removeObject(forKey: Key.plan)
    defaults?.removeObject(forKey: Key.releases)
    failed = false
  }

  private static func shield(_ selection: FamilyActivitySelection) {
    store.shield.applications = selection.applicationTokens.isEmpty ? nil : selection.applicationTokens
    store.shield.applicationCategories =
      selection.categoryTokens.isEmpty ? nil : .specific(selection.categoryTokens)
    store.shield.webDomains = selection.webDomainTokens.isEmpty ? nil : selection.webDomainTokens
  }

  // MARK: - Réveils

  /// Deux réveils par session : sa propre fin, et un second une minute plus tard si le premier ne vient pas.
  /// Renvoie faux si la fin d'une session en cours n'a pas pu être programmée.
  private static func schedule(at time: Double) -> Bool {
    let sessions = (plan?.occurrences ?? []).filter { $0.expiresAt > time }.prefix(maximumSessions)
    var wanted: [(name: DeviceActivityName, from: Double, to: Double)] = []
    var guards: Set<DeviceActivityName> = []
    for session in sessions {
      let end = max(session.expiresAt, session.startsAt + minimumInterval)
      wanted.append((name("session", session.startsAt, end), session.startsAt, end))
      let guardStart = session.expiresAt + minute
      let guardName = name("fin", guardStart, guardStart + minimumInterval)
      wanted.append((guardName, guardStart, guardStart + minimumInterval))
      if session.startsAt <= time { guards.insert(guardName) }
    }
    if let resume = releases.values.filter({ $0 > time }).min() {
      wanted.append((name("reprise", resume, resume + minimumInterval), resume, resume + minimumInterval))
    }

    // Relancer une surveillance déjà en place rappellerait l'extension en boucle.
    let running = Set(center.activities)
    let names = Set(wanted.map(\.name))
    let outdated = running.subtracting(names)
    if !outdated.isEmpty { center.stopMonitoring(Array(outdated)) }

    var missing: Set<DeviceActivityName> = []
    for activity in wanted where !running.contains(activity.name) {
      let schedule = DeviceActivitySchedule(
        intervalStart: components(activity.from),
        intervalEnd: components(activity.to),
        repeats: false
      )
      do {
        try center.startMonitoring(activity.name, during: schedule)
      } catch {
        missing.insert(activity.name)
      }
    }
    return missing.isDisjoint(with: guards)
  }

  /// Les heures et le fuseau font partie du nom : un changement donne une nouvelle surveillance.
  private static func name(_ kind: String, _ from: Double, _ to: Double) -> DeviceActivityName {
    let offset = TimeZone.current.secondsFromGMT(for: Date(timeIntervalSince1970: from / 1000))
    return DeviceActivityName("\(kind)|\(Int(from / 1000))|\(Int(to / 1000))|\(offset)")
  }

  private static func components(_ time: Double) -> DateComponents {
    var calendar = Calendar(identifier: .gregorian)
    calendar.timeZone = .current
    return calendar.dateComponents(
      [.year, .month, .day, .hour, .minute, .second],
      from: Date(timeIntervalSince1970: time / 1000)
    )
  }
}
