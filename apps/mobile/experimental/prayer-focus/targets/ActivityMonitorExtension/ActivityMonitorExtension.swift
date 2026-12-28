import DeviceActivity

/// iOS réveille cette extension au début et à la fin de chaque session, même si Aflaha est fermée.
final class FocusActivityMonitor: DeviceActivityMonitor {
  /// Un réveil un peu en avance compte comme à l'heure.
  private let tolerance = 5_000.0

  override func intervalDidStart(for activity: DeviceActivityName) {
    super.intervalDidStart(for: activity)
    Focus.reconcile(tolerance: tolerance)
  }

  override func intervalDidEnd(for activity: DeviceActivityName) {
    super.intervalDidEnd(for: activity)
    Focus.reconcile(tolerance: tolerance)
  }
}
