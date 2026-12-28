package app.aflaha.focus

import android.content.Context
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.drawable.Drawable
import android.util.Base64
import java.io.ByteArrayOutputStream

/** Applis proposées : une liste courte et nommée, à compléter ici et dans `<queries>` du manifeste. */
internal object ChoosableApps {
  private const val ICON_PX = 96

  val packages = listOf(
    "com.whatsapp",
    "com.whatsapp.w4b",
    "com.zhiliaoapp.musically",
    "com.ss.android.ugc.trill",
    "com.instagram.android",
    "com.facebook.katana",
    "com.facebook.lite",
    "com.facebook.orca",
    "com.linkedin.android",
    "com.google.android.youtube",
    "com.snapchat.android",
    "com.twitter.android",
    "com.instagram.barcelona",
    "org.telegram.messenger",
    "com.netflix.mediaclient",
  )

  /** Celles qui sont sur ce téléphone, avec leur nom et leur icône. */
  fun installed(context: Context): List<Map<String, String>> {
    val manager = context.packageManager
    return packages.mapNotNull { id ->
      val app = try {
        manager.getApplicationInfo(id, 0)
      } catch (_: PackageManager.NameNotFoundException) {
        return@mapNotNull null
      }
      if (!app.enabled) return@mapNotNull null
      mapOf(
        "id" to id,
        "label" to app.loadLabel(manager).toString(),
        "icon" to runCatching { icon(app.loadIcon(manager)) }.getOrDefault(""),
      )
    }
  }

  private fun icon(drawable: Drawable): String {
    val bitmap = Bitmap.createBitmap(ICON_PX, ICON_PX, Bitmap.Config.ARGB_8888)
    drawable.setBounds(0, 0, ICON_PX, ICON_PX)
    drawable.draw(Canvas(bitmap))
    val bytes = ByteArrayOutputStream().also { bitmap.compress(Bitmap.CompressFormat.PNG, 100, it) }.toByteArray()
    return "data:image/png;base64," + Base64.encodeToString(bytes, Base64.NO_WRAP)
  }
}
