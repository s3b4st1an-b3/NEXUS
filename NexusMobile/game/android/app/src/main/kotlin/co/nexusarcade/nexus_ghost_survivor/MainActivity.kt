package co.nexusarcade.nexus_ghost_survivor

import android.view.HapticFeedbackConstants
import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel

class MainActivity : FlutterActivity() {
    override fun configureFlutterEngine(engine: FlutterEngine) {
        super.configureFlutterEngine(engine)
        MethodChannel(engine.dartExecutor.binaryMessenger, "nexus/haptics").setMethodCallHandler { call, result ->
            if (call.method == "impact") {
                window.decorView.performHapticFeedback(HapticFeedbackConstants.LONG_PRESS)
                result.success(null)
            } else result.notImplemented()
        }
    }
}
