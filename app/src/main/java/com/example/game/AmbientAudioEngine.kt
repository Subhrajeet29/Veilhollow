package com.example.game

import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioTrack
import java.util.concurrent.atomic.AtomicBoolean
import kotlin.math.PI
import kotlin.math.exp
import kotlin.math.sin
import kotlin.random.Random

/**
 * Pure-Kotlin procedural ambient & SFX synthesizer (native Android equivalent of Web Audio API):
 * - Wind wash & shifting twilight hum
 * - Stone-grinding rumble for gates, Ossuary monolith & fading illusory walls
 * - Melodic harmonic chimes for relics, inscriptions, shards & clockwork switches
 * - Rising horror heartbeat & eerie dissonance when The Hollow Warden stalks nearby
 */
class AmbientAudioEngine {
    private val sampleRate = 22050
    private val running = AtomicBoolean(false)
    private val muted = AtomicBoolean(false)
    private var thread: Thread? = null
    private var track: AudioTrack? = null

    private class ToneVoice(
        val freq: Float,
        var phase: Double = 0.0,
        var age: Double = 0.0,
        val duration: Double,
        val attack: Double,
        val gain: Float,
        val shimmer: Boolean = false,
        val noiseGrind: Boolean = false,
    )

    private val voices = ArrayList<ToneVoice>()
    private val voiceLock = Any()

    private var windFilter1 = 0.0
    private var windFilter2 = 0.0
    private var grindFilter = 0.0
    private var timeSec = 0.0
    private var beatAccum = 0.0

    @Volatile private var atmosphereProgress = 0f
    @Volatile private var horrorThreat = 0f

    fun setMuted(isMuted: Boolean) = muted.set(isMuted)
    fun setProgress(progress: Float) { atmosphereProgress = progress.coerceIn(0f, 1f) }
    fun setHorrorThreat(level: Float) { horrorThreat = level.coerceIn(0f, 1f) }

    fun start() {
        if (running.getAndSet(true)) return
        thread = Thread({
            runCatching {
                val minBuf = AudioTrack.getMinBufferSize(
                    sampleRate, AudioFormat.CHANNEL_OUT_MONO, AudioFormat.ENCODING_PCM_16BIT
                ).coerceAtLeast(2048)

                val audioTrack = AudioTrack.Builder()
                    .setAudioAttributes(
                        AudioAttributes.Builder()
                            .setUsage(AudioAttributes.USAGE_GAME)
                            .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                            .build()
                    )
                    .setAudioFormat(
                        AudioFormat.Builder()
                            .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                            .setSampleRate(sampleRate)
                            .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
                            .build()
                    )
                    .setBufferSizeInBytes(minBuf * 2)
                    .setTransferMode(AudioTrack.MODE_STREAM)
                    .build()

                track = audioTrack
                audioTrack.play()

                val chunkSize = 512
                val pcm = ShortArray(chunkSize)
                val dt = 1.0 / sampleRate
                val rng = Random(1337)

                while (running.get()) {
                    val isMuted = muted.get()
                    val prog = atmosphereProgress
                    val threat = horrorThreat

                    for (i in 0 until chunkSize) {
                        timeSec += dt
                        if (isMuted) {
                            pcm[i] = 0
                            continue
                        }

                        val white = rng.nextDouble(-1.0, 1.0)
                        val cutoff = 0.008 + 0.005 * sin(timeSec * 0.23) + threat * 0.012
                        windFilter1 += cutoff * (white - windFilter1)
                        windFilter2 += (cutoff * 1.4) * (windFilter1 - windFilter2)
                        val windGust = 0.55 + 0.45 * sin(timeSec * 0.14)
                        var mix = windFilter2 * (0.21 - prog * 0.04 + threat * 0.12) * windGust

                        // Harmonic twilight hum shifts subtly dissonant as the Warden approaches
                        val droneFreq = 110.0
                        val fifthFreq = when {
                            threat > 0.3f -> 116.54 // tense minor second dissonance
                            prog > 0.6f -> 164.81
                            else -> 146.83
                        }
                        val droneEnv = 0.016 + 0.007 * sin(timeSec * 0.19) + threat * 0.028
                        mix += sin(2.0 * PI * droneFreq * timeSec) * droneEnv
                        mix += sin(2.0 * PI * fifthFreq * timeSec) * (droneEnv * 0.65)

                        // Heartbeat pulse when The Hollow Warden draws close
                        if (threat > 0.12f) {
                            beatAccum += dt
                            val beatInterval = (1.18 - threat * 0.68).coerceIn(0.42, 1.2)
                            if (beatAccum >= beatInterval) {
                                beatAccum = 0.0
                                synchronized(voiceLock) {
                                    voices.add(ToneVoice(freq = 54f, duration = 0.18, attack = 0.015, gain = 0.11f * threat))
                                    voices.add(ToneVoice(freq = 46f, age = -0.15, duration = 0.22, attack = 0.015, gain = 0.085f * threat))
                                }
                            }
                        } else {
                            beatAccum = 0.0
                        }

                        // Active SFX & harmonic chime voices
                        synchronized(voiceLock) {
                            var idx = voices.size - 1
                            while (idx >= 0) {
                                val v = voices[idx]
                                v.age += dt
                                if (v.age >= v.duration) {
                                    voices.removeAt(idx)
                                    idx--
                                    continue
                                }
                                if (v.age < 0.0) { idx--; continue }
                                val env = if (v.age < v.attack) {
                                    v.age / v.attack
                                } else {
                                    val decayT = (v.age - v.attack) / (v.duration - v.attack).coerceAtLeast(0.01)
                                    exp(-decayT * if (v.noiseGrind) 1.45 else 3.6)
                                }
                                if (v.noiseGrind) {
                                    // Low bandpassed scraping rumble simulating heavy grinding stone
                                    grindFilter += 0.045 * (white - grindFilter)
                                    val rumble = sin(2.0 * PI * v.freq * v.age + sin(v.age * 18.0) * 1.4)
                                    mix += (grindFilter * 0.72 + rumble * 0.35) * env * v.gain
                                } else {
                                    v.phase += 2.0 * PI * v.freq * dt
                                    var s = sin(v.phase)
                                    if (v.shimmer) {
                                        s = s * 0.72 + sin(v.phase * 2.0) * 0.22 + sin(v.phase * 3.0) * 0.06
                                    }
                                    mix += s * env * v.gain
                                }
                                idx--
                            }
                        }

                        pcm[i] = (mix.coerceIn(-0.92, 0.92) * 32767.0).toInt().toShort()
                    }
                    audioTrack.write(pcm, 0, chunkSize)
                }

                audioTrack.stop()
                audioTrack.release()
                track = null
            }
        }, "VeilhollowAudio").apply {
            isDaemon = true
            start()
        }
    }

    fun stop() {
        running.set(false)
        thread?.join(250)
        thread = null
        synchronized(voiceLock) { voices.clear() }
    }

    fun playRelicChime() {
        if (muted.get()) return
        val chord = floatArrayOf(261.63f, 329.63f, 392.00f, 523.25f, 659.25f)
        synchronized(voiceLock) {
            chord.forEachIndexed { idx, freq ->
                voices.add(ToneVoice(freq = freq, age = -idx * 0.11, duration = 3.2, attack = 0.04, gain = 0.085f, shimmer = true))
            }
        }
    }

    fun playShardChime() {
        if (muted.get()) return
        val notes = floatArrayOf(587.33f, 880.0f, 1174.66f)
        synchronized(voiceLock) {
            notes.forEachIndexed { idx, f ->
                voices.add(ToneVoice(freq = f, age = -idx * 0.06, duration = 1.4, attack = 0.018, gain = 0.068f, shimmer = true))
            }
        }
    }

    fun playStoneGrind(durationSec: Double = 2.0) {
        if (muted.get()) return
        synchronized(voiceLock) {
            voices.add(ToneVoice(freq = 64f, duration = durationSec, attack = 0.12, gain = 0.22f, noiseGrind = true))
            voices.add(ToneVoice(freq = 108f, age = -0.1, duration = durationSec * 0.85, attack = 0.18, gain = 0.12f, noiseGrind = true))
        }
    }

    fun playSwitchTone(order: Int) {
        if (muted.get()) return
        val base = when (order) {
            1 -> 293.66f
            2 -> 369.99f
            else -> 440.0f
        }
        synchronized(voiceLock) {
            voices.add(ToneVoice(freq = base, duration = 1.5, attack = 0.02, gain = 0.09f, shimmer = true))
            voices.add(ToneVoice(freq = base * 1.5f, age = -0.05, duration = 1.7, attack = 0.02, gain = 0.06f, shimmer = true))
        }
    }

    fun playLoreTone() {
        if (muted.get()) return
        synchronized(voiceLock) {
            voices.add(ToneVoice(freq = 392f, duration = 1.7, attack = 0.03, gain = 0.065f, shimmer = true))
            voices.add(ToneVoice(freq = 493.88f, age = -0.09, duration = 1.9, attack = 0.03, gain = 0.055f, shimmer = true))
        }
    }

    fun playBeaconPulse() {
        if (muted.get()) return
        synchronized(voiceLock) {
            voices.add(ToneVoice(freq = 293.66f, duration = 1.4, attack = 0.08, gain = 0.075f, shimmer = true))
            voices.add(ToneVoice(freq = 440.00f, age = -0.06, duration = 1.5, attack = 0.09, gain = 0.06f, shimmer = true))
            voices.add(ToneVoice(freq = 587.33f, age = -0.14, duration = 1.7, attack = 0.12, gain = 0.045f, shimmer = true))
        }
    }

    fun playHorrorSting() {
        if (muted.get()) return
        synchronized(voiceLock) {
            voices.add(ToneVoice(freq = 92.5f, duration = 2.1, attack = 0.04, gain = 0.14f, shimmer = true))
            voices.add(ToneVoice(freq = 98.0f, age = -0.03, duration = 2.2, attack = 0.05, gain = 0.12f, shimmer = true))
            voices.add(ToneVoice(freq = 55f, duration = 1.8, attack = 0.06, gain = 0.18f, noiseGrind = true))
        }
    }

    fun playFootstep() {
        if (muted.get()) return
        synchronized(voiceLock) {
            val base = 78f + Random.nextFloat() * 18f
            voices.add(ToneVoice(freq = base, duration = 0.11, attack = 0.008, gain = 0.032f))
        }
    }

    fun playPiranhaBite() {
        if (muted.get()) return
        synchronized(voiceLock) {
            voices.add(ToneVoice(freq = 155f, duration = 0.22, attack = 0.008, gain = 0.16f, noiseGrind = true))
            voices.add(ToneVoice(freq = 320f, age = -0.02, duration = 0.14, attack = 0.005, gain = 0.09f))
            voices.add(ToneVoice(freq = 92f, duration = 0.28, attack = 0.01, gain = 0.14f, shimmer = true))
        }
    }

    fun playHuntStrike() {
        if (muted.get()) return
        synchronized(voiceLock) {
            voices.add(ToneVoice(freq = 190f, duration = 0.18, attack = 0.006, gain = 0.12f, noiseGrind = true))
            voices.add(ToneVoice(freq = 349.23f, age = -0.06, duration = 0.55, attack = 0.02, gain = 0.065f, shimmer = true))
            voices.add(ToneVoice(freq = 523.25f, age = -0.14, duration = 0.65, attack = 0.03, gain = 0.06f, shimmer = true))
        }
    }

    fun playDrinkWater() {
        if (muted.get()) return
        synchronized(voiceLock) {
            voices.add(ToneVoice(freq = 280f, duration = 0.22, attack = 0.03, gain = 0.065f, shimmer = true))
            voices.add(ToneVoice(freq = 420f, age = -0.12, duration = 0.24, attack = 0.03, gain = 0.06f, shimmer = true))
            voices.add(ToneVoice(freq = 560f, age = -0.24, duration = 0.30, attack = 0.04, gain = 0.05f, shimmer = true))
        }
    }

    fun playWaterSplash() {
        if (muted.get()) return
        synchronized(voiceLock) {
            voices.add(ToneVoice(freq = 240f, duration = 0.18, attack = 0.01, gain = 0.055f, noiseGrind = true))
        }
    }

    fun playCastLine() {
        if (muted.get()) return
        synchronized(voiceLock) {
            voices.add(ToneVoice(freq = 520f, duration = 0.12, attack = 0.008, gain = 0.045f))
            voices.add(ToneVoice(freq = 180f, age = -0.10, duration = 0.22, attack = 0.01, gain = 0.065f, noiseGrind = true))
        }
    }

    fun playFishBite() {
        if (muted.get()) return
        synchronized(voiceLock) {
            voices.add(ToneVoice(freq = 740f, duration = 0.18, attack = 0.01, gain = 0.095f, shimmer = true))
            voices.add(ToneVoice(freq = 987.77f, age = -0.07, duration = 0.24, attack = 0.01, gain = 0.09f, shimmer = true))
        }
    }

    fun playCatchFish() {
        if (muted.get()) return
        val notes = floatArrayOf(440f, 554.37f, 659.25f, 880f)
        synchronized(voiceLock) {
            notes.forEachIndexed { idx, f ->
                voices.add(ToneVoice(freq = f, age = -idx * 0.065, duration = 1.1, attack = 0.018, gain = 0.075f, shimmer = true))
            }
        }
    }

    fun playHealChime() {
        if (muted.get()) return
        val notes = floatArrayOf(329.63f, 440f, 523.25f, 659.25f)
        synchronized(voiceLock) {
            notes.forEachIndexed { idx, f ->
                voices.add(ToneVoice(freq = f, age = -idx * 0.07, duration = 1.5, attack = 0.06, gain = 0.07f, shimmer = true))
            }
        }
    }

    fun playCampfireCook() {
        if (muted.get()) return
        synchronized(voiceLock) {
            voices.add(ToneVoice(freq = 140f, duration = 0.65, attack = 0.05, gain = 0.08f, noiseGrind = true))
            voices.add(ToneVoice(freq = 392f, age = -0.15, duration = 1.2, attack = 0.04, gain = 0.07f, shimmer = true))
            voices.add(ToneVoice(freq = 493.88f, age = -0.25, duration = 1.4, attack = 0.04, gain = 0.065f, shimmer = true))
        }
    }

    fun playBellResonance() {
        if (muted.get()) return
        synchronized(voiceLock) {
            voices.add(ToneVoice(freq = 220f, duration = 3.8, attack = 0.015, gain = 0.14f, shimmer = true))
            voices.add(ToneVoice(freq = 440f, duration = 3.2, attack = 0.015, gain = 0.08f, shimmer = true))
            voices.add(ToneVoice(freq = 659.25f, duration = 2.6, attack = 0.02, gain = 0.06f, shimmer = true))
        }
    }

    fun playToolFound() {
        if (muted.get()) return
        val notes = floatArrayOf(392f, 523.25f, 659.25f, 783.99f)
        synchronized(voiceLock) {
            notes.forEachIndexed { idx, f ->
                voices.add(ToneVoice(freq = f, age = -idx * 0.08, duration = 1.6, attack = 0.02, gain = 0.085f, shimmer = true))
            }
        }
    }

    fun playVictorySwell() {
        if (muted.get()) return
        val freqs = floatArrayOf(196f, 246.94f, 293.66f, 392f, 493.88f, 587.33f, 783.99f)
        synchronized(voiceLock) {
            freqs.forEachIndexed { idx, f ->
                voices.add(ToneVoice(freq = f, age = -idx * 0.16, duration = 5.0, attack = 0.35, gain = 0.068f, shimmer = true))
            }
        }
    }
}
