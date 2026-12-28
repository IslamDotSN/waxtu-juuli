package app.aflaha.focus

import android.content.Context
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/** Même contrat que le module iPhone (voir `src/focus/native.ts`). */
class AflahaFocusModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("AflahaFocus")

    Events("onChange")

    OnCreate { FocusService.onChange = { sendEvent("onChange") } }

    OnDestroy { FocusService.onChange = null }

    Function("isSupported") { true }

    Function("missingPermissions") { FocusPermissions.missing(context) }

    AsyncFunction("requestPermission") { permission: String -> FocusPermissions.openSettings(context, permission) }

    // Android ne laisse pas une appli retirer ces accès : on ouvre la page où la personne peut le faire.
    AsyncFunction("revokePermissions") { FocusPermissions.openSettings(context, FocusPermissions.USAGE) }

    AsyncFunction("listApps") { ChoosableApps.installed(context) }

    // Le choix se fait dans l'app, à partir de `listApps`.
    AsyncFunction("selectApps") { 0 }

    Function("clearSelection") { FocusService.disable(context) }

    Function("configure") { plan: String ->
      FocusStore.save(context, plan)
      FocusService.sync(context)
    }

    Function("reconcile") { FocusService.sync(context) }

    Function("releases") { FocusStore.releases(context) }

    Function("setReleases") { releases: Map<String, Double> ->
      FocusStore.setReleases(context, releases.mapValues { it.value.toLong() })
      FocusService.sync(context)
    }

    Function("disableAndClear") { FocusService.disable(context) }

    Function("status") { FocusService.status(context) }
  }
}
