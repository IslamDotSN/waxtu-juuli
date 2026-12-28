package app.aflaha.focus

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.content.res.ColorStateList
import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.Bundle
import android.util.TypedValue
import android.view.Gravity
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.view.ViewGroup.LayoutParams.WRAP_CONTENT
import android.widget.Button
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.window.OnBackInvokedDispatcher

/** Écran affiché par-dessus une appli choisie, pendant une session. Il met aussi l'appli en pause (vidéo, son). */
class RestrictionActivity : Activity() {
  override fun onCreate(state: Bundle?) {
    super.onCreate(state)
    // Un retour montrerait l'appli un instant : on va plutôt à l'écran d'accueil.
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      onBackInvokedDispatcher.registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT) { leave() }
    }
  }

  override fun onResume() {
    super.onResume()
    val plan = FocusStore.plan(this)
    val session = plan?.activeAt(System.currentTimeMillis(), FocusStore.releases(this))?.lastOrNull()
    // La prière vient d'être cochée, ou la session est finie.
    if (session == null) finish() else setContentView(content(plan, session))
  }

  @Deprecated("Utilisé avant Android 13")
  override fun onBackPressed() = leave()

  private fun leave() {
    startActivity(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    finish()
  }

  private fun openAflaha() {
    packageManager.getLaunchIntentForPackage(packageName)?.let(::startActivity)
    finish()
  }

  /** Rend l'appli à la personne, sans rien demander et sans cocher la prière. */
  private fun release(untilEnd: Boolean) {
    FocusStore.release(this, untilEnd)
    FocusService.sync(this)
    FocusService.onChange?.invoke()
    finish()
  }

  private fun content(plan: FocusPlan, session: Occurrence): ScrollView {
    val column = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      gravity = Gravity.CENTER
      setPadding(dp(32), dp(64), dp(32), dp(64))
      addView(
        ImageView(context).apply {
          setImageResource(R.drawable.aflaha_focus_lock)
          imageTintList = ColorStateList.valueOf(GOLD)
        },
        LinearLayout.LayoutParams(dp(56), dp(56)),
      )
      addView(text(plan.text("title"), 28f, Color.WHITE), spaced(24))
      addView(text(plan.text("subtitle"), 19f, GOLD), spaced(12))
      addView(text(session.body, 17f, NIGHT_MUTED), spaced(20))
      addView(text(plan.text("back"), 17f, NIGHT_MUTED), spaced(8))
      addView(button(plan.text("open"), GREEN) { openAflaha() }, spaced(32))
      addView(button(plan.text("leave"), Color.TRANSPARENT) { leave() }, spaced(8))
      addView(button(plan.text("pause"), Color.TRANSPARENT) { release(untilEnd = false) }, spaced(8))
      addView(button(plan.text("end"), Color.TRANSPARENT) { release(untilEnd = true) }, spaced(8))
    }
    return ScrollView(this).apply {
      setBackgroundColor(NIGHT)
      isFillViewport = true
      addView(column, MATCH_PARENT, WRAP_CONTENT)
    }
  }

  private fun text(value: String, size: Float, color: Int) = TextView(this).apply {
    text = value
    setTextSize(TypedValue.COMPLEX_UNIT_SP, size)
    setTextColor(color)
    gravity = Gravity.CENTER
  }

  private fun button(label: String, color: Int, onClick: () -> Unit) = Button(this).apply {
    text = label
    isAllCaps = false
    setTextSize(TypedValue.COMPLEX_UNIT_SP, 17f)
    setTextColor(Color.WHITE)
    stateListAnimator = null
    minHeight = dp(52)
    background = GradientDrawable().apply {
      setColor(color)
      cornerRadius = dp(14).toFloat()
    }
    setOnClickListener { onClick() }
  }

  private fun spaced(top: Int) = LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT).apply { topMargin = dp(top) }

  private fun dp(value: Int) = (value * resources.displayMetrics.density).toInt()

  companion object {
    // Mêmes couleurs que src/constants/theme.ts.
    private val NIGHT = Color.parseColor("#0F3D2B")
    private val NIGHT_MUTED = Color.parseColor("#B9D7C6")
    private val GOLD = Color.parseColor("#F5B54A")
    private val GREEN = Color.parseColor("#027A30")

    /** Possible depuis l'arrière-plan grâce à l'autorisation « Afficher par-dessus les autres applis ». */
    fun show(context: Context) {
      context.startActivity(
        Intent(context, RestrictionActivity::class.java)
          .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_NO_ANIMATION),
      )
    }
  }
}
