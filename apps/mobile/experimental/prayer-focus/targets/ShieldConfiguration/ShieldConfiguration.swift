import ManagedSettings
import ManagedSettingsUI
import UIKit

/// Texte et couleurs de l'écran de restriction. Les textes viennent d'Aflaha, déjà traduits.
final class FocusShieldConfiguration: ShieldConfigurationDataSource {
  override func configuration(shielding application: Application) -> ManagedSettingsUI.ShieldConfiguration { content() }

  override func configuration(
    shielding application: Application, in category: ActivityCategory
  ) -> ManagedSettingsUI.ShieldConfiguration { content() }

  override func configuration(shielding webDomain: WebDomain) -> ManagedSettingsUI.ShieldConfiguration { content() }

  override func configuration(
    shielding webDomain: WebDomain, in category: ActivityCategory
  ) -> ManagedSettingsUI.ShieldConfiguration { content() }

  private func content() -> ManagedSettingsUI.ShieldConfiguration {
    let texts = Focus.plan?.texts ?? [:]
    let lines = [texts["subtitle"], Focus.active(at: Focus.now).last?.body, texts["back"]].compactMap { $0 }
    // Mêmes couleurs que src/constants/theme.ts.
    let night = UIColor(red: 0.059, green: 0.239, blue: 0.169, alpha: 1)
    let muted = UIColor(red: 0.725, green: 0.843, blue: 0.776, alpha: 1)
    let gold = UIColor(red: 0.961, green: 0.71, blue: 0.29, alpha: 1)
    let green = UIColor(red: 0.008, green: 0.478, blue: 0.188, alpha: 1)
    return ManagedSettingsUI.ShieldConfiguration(
      backgroundColor: night,
      icon: UIImage(systemName: "moon.stars.fill")?.withTintColor(gold, renderingMode: .alwaysOriginal),
      title: .init(text: texts["title"] ?? "Aflaha", color: .white),
      subtitle: .init(text: lines.joined(separator: "\n\n"), color: muted),
      primaryButtonLabel: .init(text: texts["close"] ?? "OK", color: .white),
      primaryButtonBackgroundColor: green,
      secondaryButtonLabel: texts["pause"].map { .init(text: $0, color: muted) }
    )
  }
}
