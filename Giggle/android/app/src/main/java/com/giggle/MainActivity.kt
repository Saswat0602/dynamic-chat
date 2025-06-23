package com.giggle

import android.os.Bundle
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate

class MainActivity : ReactActivity() {

  override fun getMainComponentName(): String = "Giggle"

  override fun createReactActivityDelegate(): ReactActivityDelegate =
      DefaultReactActivityDelegate(this, mainComponentName, fabricEnabled)

  // 👇 Add this to switch to AppTheme when the app is ready
  override fun onCreate(savedInstanceState: Bundle?) {
    setTheme(R.style.AppTheme)  // Switch from splash theme to normal app theme
    super.onCreate(savedInstanceState)
  }
}
