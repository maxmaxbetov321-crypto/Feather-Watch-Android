import fs from 'node:fs'

// 1. Фиксируем горизонтальную ориентацию (sensorLandscape) и сетевые права
const manifestPath = 'android/app/src/main/AndroidManifest.xml'
let manifest = fs.readFileSync(manifestPath, 'utf8')
if (!manifest.includes('android:screenOrientation')) {
  manifest = manifest.replace(
    /<activity([\s\S]*?MainActivity[\s\S]*?)>/,
    '<activity$1 android:screenOrientation="sensorLandscape">',
  )
}
if (!manifest.includes('ACCESS_NETWORK_STATE')) {
  manifest = manifest.replace(
    '</manifest>',
    '  <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />\n</manifest>',
  )
}
fs.writeFileSync(manifestPath, manifest)

// 2. Полноэкранный режим без системных панелей + поддержка выреза камеры
const mainActPath = 'android/app/src/main/java/game/featherwatch/mobile/MainActivity.java'
const mainAct = `package game.featherwatch.mobile;

import android.os.Build;
import android.os.Bundle;
import android.view.WindowManager;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
  @Override
  public void onCreate(Bundle savedInstanceState) {
    super.onCreate(savedInstanceState);
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
      WindowManager.LayoutParams lp = getWindow().getAttributes();
      lp.layoutInDisplayCutoutMode =
          WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
      getWindow().setAttributes(lp);
    }
    hideSystemBars();
  }

  @Override
  public void onWindowFocusChanged(boolean hasFocus) {
    super.onWindowFocusChanged(hasFocus);
    if (hasFocus) hideSystemBars();
  }

  private void hideSystemBars() {
    WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
    WindowInsetsControllerCompat ctrl =
        WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
    if (ctrl != null) {
      ctrl.hide(WindowInsetsCompat.Type.systemBars());
      ctrl.setSystemBarsBehavior(
          WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
    }
  }
}
`
fs.writeFileSync(mainActPath, mainAct)

// 3. Копируем нарезанные иконки приложения (бордовая птица)
if (fs.existsSync('android-resources/res')) {
  fs.cpSync('android-resources/res', 'android/app/src/main/res', { recursive: true })
}
console.log('Android project patched: sensorLandscape, fullscreen, custom icons')
