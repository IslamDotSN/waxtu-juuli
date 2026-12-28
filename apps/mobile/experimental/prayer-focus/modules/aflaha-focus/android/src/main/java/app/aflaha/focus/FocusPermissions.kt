package app.aflaha.focus

import android.app.AppOpsManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Process
import android.provider.Settings

/** Les deux autorisations se donnent dans les réglages du téléphone, pas dans une fenêtre. */
internal object FocusPermissions {
  const val USAGE = "usage"
  private const val OVERLAY = "overlay"

  private fun hasUsageAccess(context: Context): Boolean {
    val ops = context.getSystemService(AppOpsManager::class.java) ?: return false
    val mode = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      ops.unsafeCheckOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), context.packageName)
    } else {
      @Suppress("DEPRECATION")
      ops.checkOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), context.packageName)
    }
    return mode == AppOpsManager.MODE_ALLOWED
  }

  private fun hasOverlay(context: Context): Boolean = Settings.canDrawOverlays(context)

  fun missing(context: Context): List<String> = listOfNotNull(
    USAGE.takeUnless { hasUsageAccess(context) },
    OVERLAY.takeUnless { hasOverlay(context) },
  )

  fun openSettings(context: Context, permission: String) = open(
    context,
    if (permission == OVERLAY) Settings.ACTION_MANAGE_OVERLAY_PERMISSION else Settings.ACTION_USAGE_ACCESS_SETTINGS,
  )

  /** Ouvre la page de l'app, ou la liste de toutes les applis si le téléphone n'a pas de page dédiée. */
  private fun open(context: Context, action: String) {
    val direct = Intent(action, Uri.parse("package:${context.packageName}")).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    if (runCatching { context.startActivity(direct) }.isSuccess) return
    context.startActivity(Intent(action).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
  }
}
