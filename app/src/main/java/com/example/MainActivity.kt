package com.example

import android.opengl.GLSurfaceView
import android.os.Bundle
import android.view.KeyEvent
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.viewModels
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.viewinterop.AndroidView
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.example.game.FishingPhase
import com.example.game.GameMode
import com.example.game.GameViewModel
import com.example.ui.CaughtOverlay
import com.example.ui.CodexOverlay
import com.example.ui.FishingOverlay
import com.example.ui.GameHud
import com.example.ui.LoreOverlay
import com.example.ui.PackOverlay
import com.example.ui.PauseOverlay
import com.example.ui.RelicDiscoveryOverlay
import com.example.ui.TitleOverlay
import com.example.ui.VictoryOverlay
import com.example.ui.WorldMapOverlay
import com.example.ui.theme.NightAbyss
import com.example.ui.theme.VeilhollowTheme

class MainActivity : ComponentActivity() {

    private val viewModel: GameViewModel by viewModels()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()

        setContent {
            VeilhollowTheme {
                VeilhollowGameRoot(viewModel = viewModel)
            }
        }
    }

    // Hardware keyboard shortcut support: J/Tab for Codices, I/B for Field Pack!
    override fun onKeyDown(keyCode: Int, event: KeyEvent?): Boolean {
        if (viewModel.uiState.value.mode == GameMode.PLAYING) {
            if (keyCode == KeyEvent.KEYCODE_J || keyCode == KeyEvent.KEYCODE_TAB) {
                viewModel.toggleCodex()
                return true
            }
            if (keyCode == KeyEvent.KEYCODE_I || keyCode == KeyEvent.KEYCODE_B) {
                viewModel.togglePack()
                return true
            }
        }
        return super.onKeyDown(keyCode, event)
    }
}

@Composable
private fun VeilhollowGameRoot(viewModel: GameViewModel) {
    val state by viewModel.uiState.collectAsStateWithLifecycle()
    val context = LocalContext.current
    val lifecycleOwner = LocalLifecycleOwner.current

    val glSurfaceView = remember {
        GLSurfaceView(context).apply {
            setEGLContextClientVersion(2)
            preserveEGLContextOnPause = true
            setRenderer(viewModel.renderer)
            renderMode = GLSurfaceView.RENDERMODE_CONTINUOUSLY
        }
    }

    DisposableEffect(lifecycleOwner, glSurfaceView) {
        val observer = LifecycleEventObserver { _, event ->
            when (event) {
                Lifecycle.Event.ON_RESUME -> {
                    glSurfaceView.onResume()
                    viewModel.onAppResume()
                }
                Lifecycle.Event.ON_PAUSE -> {
                    viewModel.onAppPause()
                    glSurfaceView.onPause()
                }
                else -> Unit
            }
        }
        lifecycleOwner.lifecycle.addObserver(observer)
        onDispose {
            lifecycleOwner.lifecycle.removeObserver(observer)
            viewModel.onAppPause()
        }
    }

    BackHandler(enabled = state.mode != GameMode.TITLE && state.mode != GameMode.VICTORY) {
        viewModel.handleBackPressed()
    }

    Box(modifier = Modifier.fillMaxSize().background(NightAbyss)) {
        AndroidView(factory = { glSurfaceView }, modifier = Modifier.fillMaxSize())

        when (state.mode) {
            GameMode.TITLE -> TitleOverlay(
                hasSavedProgress = state.hasSavedProgress,
                audioEnabled = state.settings.audioEnabled,
                onContinue = viewModel::continueGame,
                onNewGame = viewModel::startNewGame,
                onToggleAudio = viewModel::toggleAudio,
            )

            GameMode.PLAYING -> {
                val modalOpen = state.activeRelicOverlay != null ||
                    state.activeLoreOverlay != null ||
                    state.showCodex ||
                    state.showPack ||
                    state.showMap ||
                    state.fishing.phase != FishingPhase.IDLE

                if (!modalOpen) {
                    GameHud(
                        state = state,
                        onJoystickChange = viewModel::setJoystickInput,
                        onLookDrag = viewModel::addLookDelta,
                        onInteract = viewModel::triggerInteract,
                        onJump = viewModel::triggerJump,
                        onToggleSprint = viewModel::toggleSprint,
                        onBeaconPulse = viewModel::triggerBeaconPulse,
                        onOpenCodex = viewModel::toggleCodex,
                        onOpenPack = viewModel::togglePack,
                        onOpenMap = viewModel::toggleMap,
                        onToggleAudio = viewModel::toggleAudio,
                        onOpenPause = viewModel::openPause,
                    )
                }

                state.activeRelicOverlay?.let { relic ->
                    RelicDiscoveryOverlay(
                        relic = relic,
                        collectedCount = state.relicsCollected,
                        totalCount = state.totalRelics,
                        onContinue = viewModel::dismissRelicOverlay,
                    )
                }
                state.activeLoreOverlay?.let { note ->
                    LoreOverlay(note = note, onClose = viewModel::dismissLoreOverlay)
                }
                if (state.showCodex) {
                    CodexOverlay(state = state, onClose = viewModel::toggleCodex)
                }
                if (state.showPack) {
                    PackOverlay(
                        state = state,
                        onUseMedicine = viewModel::useMedicine,
                        onEatRaw = viewModel::eatRawProvision,
                        onClose = viewModel::togglePack,
                    )
                }
                if (state.showMap) {
                    WorldMapOverlay(state = state, onClose = viewModel::toggleMap)
                }
                if (state.fishing.phase != FishingPhase.IDLE) {
                    FishingOverlay(
                        state = state.fishing,
                        onReel = viewModel::reelFishing,
                        onRetry = viewModel::startFishing,
                        onClose = viewModel::cancelFishing,
                    )
                }
            }

            GameMode.PAUSED -> PauseOverlay(
                state = state,
                onResume = viewModel::resumeGame,
                onReturnSanctuary = viewModel::returnToSanctuary,
                onRestart = viewModel::startNewGame,
                onToggleAudio = viewModel::toggleAudio,
                onSensitivityChange = viewModel::updateSensitivity,
                onQualityChange = viewModel::updateQuality,
            )

            GameMode.CAUGHT -> CaughtOverlay(
                state = state,
                onRetry = viewModel::retryAfterCaught,
                onRestart = viewModel::startNewGame,
            )

            GameMode.VICTORY -> VictoryOverlay(
                state = state,
                onKeepExploring = viewModel::keepExploringAfterVictory,
                onPlayAgain = viewModel::startNewGame,
            )
        }
    }
}
