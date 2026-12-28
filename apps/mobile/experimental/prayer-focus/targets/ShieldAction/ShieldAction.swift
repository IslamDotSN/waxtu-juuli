import ManagedSettings

/// Boutons de l'écran de restriction : fermer l'appli, ou faire une pause de 15 minutes.
/// Apple ne permet pas d'ouvrir Aflaha depuis ici.
final class FocusShieldAction: ShieldActionDelegate {
  override func handle(
    action: ManagedSettings.ShieldAction, for application: ApplicationToken,
    completionHandler: @escaping (ShieldActionResponse) -> Void
  ) {
    completionHandler(respond(to: action))
  }

  override func handle(
    action: ManagedSettings.ShieldAction, for category: ActivityCategoryToken,
    completionHandler: @escaping (ShieldActionResponse) -> Void
  ) {
    completionHandler(respond(to: action))
  }

  override func handle(
    action: ManagedSettings.ShieldAction, for webDomain: WebDomainToken,
    completionHandler: @escaping (ShieldActionResponse) -> Void
  ) {
    completionHandler(respond(to: action))
  }

  private func respond(to action: ManagedSettings.ShieldAction) -> ShieldActionResponse {
    guard action == .secondaryButtonPressed else { return .close }
    Focus.pause()
    return .none
  }
}
