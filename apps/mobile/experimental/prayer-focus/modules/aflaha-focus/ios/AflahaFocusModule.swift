import ExpoModulesCore
import FamilyControls

/// Même contrat que le module Android (voir `src/focus/native.ts`).
public final class AflahaFocusModule: Module {
  private var isAuthorized: Bool {
    AuthorizationCenter.shared.authorizationStatus == .approved
  }

  public func definition() -> ModuleDefinition {
    Name("AflahaFocus")

    Events("onChange")

    Function("isSupported") { true }

    Function("missingPermissions") { () -> [String] in
      self.isAuthorized ? [] : ["screenTime"]
    }

    AsyncFunction("requestPermission") { (_: String) in
      try await AuthorizationCenter.shared.requestAuthorization(for: .individual)
    }

    AsyncFunction("revokePermissions") { (promise: Promise) in
      Focus.clear()
      AuthorizationCenter.shared.revokeAuthorization { result in
        switch result {
        case .success: promise.resolve()
        case .failure(let error): promise.reject(error)
        }
      }
    }

    // Apple ne donne pas la liste des applis : la personne choisit dans `selectApps`.
    AsyncFunction("listApps") { () -> [[String: String]] in [] }

    AsyncFunction("selectApps") { (promise: Promise) in
      guard let screen = self.appContext?.utilities?.currentViewController() else {
        promise.reject(Exception(name: "NoScreen", description: "Aucun écran ouvert"))
        return
      }
      let picker = AppPicker(selection: Focus.selection) { chosen in
        if let chosen {
          Focus.selection = chosen
          self.reconcile()
        }
        promise.resolve(Self.count(Focus.selection))
      }
      screen.present(picker, animated: true)
    }.runOnQueue(.main)

    Function("clearSelection") {
      Focus.selection = FamilyActivitySelection()
      self.reconcile()
    }

    Function("configure") { (plan: String) in
      Focus.save(planJSON: plan)
      self.reconcile()
    }

    Function("reconcile") { self.reconcile() }

    Function("releases") { () -> [String: Double] in Focus.releases }

    Function("setReleases") { (releases: [String: Double]) in
      Focus.releases = releases
      self.reconcile()
    }

    Function("disableAndClear") { Focus.clear() }

    Function("status") { () -> [String: Any] in
      ["applied": Focus.isApplied, "failed": Focus.failed]
    }
  }

  /// Accord retiré dans les réglages : on nettoie au lieu de laisser croire que le mode marche.
  private func reconcile() {
    if isAuthorized { Focus.reconcile() } else { Focus.clear() }
  }

  private static func count(_ selection: FamilyActivitySelection) -> Int {
    selection.applicationTokens.count + selection.categoryTokens.count + selection.webDomainTokens.count
  }
}
