import FamilyControls
import SwiftUI
import UIKit

/// Sélecteur d'Apple. Aflaha ne voit que des jetons opaques : ni le nom, ni l'identifiant des applis.
final class AppPicker: UINavigationController, UIAdaptivePresentationControllerDelegate {
  private final class Choice: ObservableObject {
    @Published var selection: FamilyActivitySelection
    init(_ selection: FamilyActivitySelection) { self.selection = selection }
  }

  private struct Content: View {
    @ObservedObject var choice: Choice
    var body: some View { FamilyActivityPicker(selection: $choice.selection) }
  }

  private let choice: Choice
  private var onClose: ((FamilyActivitySelection?) -> Void)?

  /// `onClose` reçoit `nil` si la personne ferme sans valider.
  init(selection: FamilyActivitySelection, onClose: @escaping (FamilyActivitySelection?) -> Void) {
    choice = Choice(selection)
    self.onClose = onClose
    super.init(nibName: nil, bundle: nil)
    let page = UIHostingController(rootView: Content(choice: choice))
    page.navigationItem.leftBarButtonItem = UIBarButtonItem(
      systemItem: .cancel, primaryAction: UIAction { [weak self] _ in self?.close(keep: false) })
    page.navigationItem.rightBarButtonItem = UIBarButtonItem(
      systemItem: .done, primaryAction: UIAction { [weak self] _ in self?.close(keep: true) })
    setViewControllers([page], animated: false)
    presentationController?.delegate = self
  }

  @available(*, unavailable)
  required init?(coder: NSCoder) { fatalError("init(coder:)") }

  private func close(keep: Bool) {
    dismiss(animated: true)
    finish(keep ? choice.selection : nil)
  }

  private func finish(_ selection: FamilyActivitySelection?) {
    onClose?(selection)
    onClose = nil
  }

  func presentationControllerDidDismiss(_ presentationController: UIPresentationController) {
    finish(nil)
  }
}
