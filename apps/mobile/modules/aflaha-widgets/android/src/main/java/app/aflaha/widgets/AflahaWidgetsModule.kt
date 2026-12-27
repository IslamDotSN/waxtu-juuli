package app.aflaha.widgets

import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/** Reçoit de l'app la suite des moments à afficher (voir `src/lib/widgetTimeline.ts`). */
class AflahaWidgetsModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("AflahaWidgets")

    Function("setTimeline") { json: String ->
      val context = appContext.reactContext ?: throw Exceptions.ReactContextLost()
      WidgetTimeline.save(context, json)
      Widgets.updateAll(context)
    }
  }
}
