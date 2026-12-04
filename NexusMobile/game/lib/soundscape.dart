import 'dart:async';
import 'package:flutter/foundation.dart' show kIsWeb;
import 'browser_audio_stub.dart'
    if (dart.library.js_interop) 'browser_audio.dart'
    as browser;
import 'package:flame_audio/flame_audio.dart';
import 'package:flutter/widgets.dart';

/// One music and one ambient stem per scene. Voices and simultaneous event
/// rates are bounded independently of enemy density.
class Soundscape with WidgetsBindingObserver {
  Soundscape() {
    WidgetsBinding.instance.addObserver(this);
  }
  static const themes = [
    'menu',
    'bosque',
    'cementerio',
    'castillo',
    'cavernas',
    'infernal',
    'dimension',
    'jefe',
  ];
  static const events = {
    'agujero_dimensional_cast',
    'agujero_dimensional_implosion',
    'bola_sombra_cast',
    'bola_sombra_impact',
    'boss_attack',
    'boss_spawn',
    'guardian_escalation',
    'guardian_defeat',
    'chest_open',
    'coin',
    'critical',
    'dash_cast',
    'dash_reappear',
    'defeat',
    'enemy_death',
    'evolution',
    'freeze',
    'garra_umbria_cast',
    'garra_umbria_impact',
    'heal',
    'hipnosis_cast',
    'hipnosis_impact',
    'level_up',
    'player_hurt',
    'powerup_collect',
    'powerup_spawn',
    'pulso_umbrio_cast',
    'pulso_umbrio_impact',
    'purchase',
    'rage_activate',
    'rage_end',
    'shield',
    'telegraph',
    'ui_back',
    'ui_error',
    'ui_hover',
    'ui_select',
    'victory',
    'xp',
    'portal',
    'enemy_hit',
  };
  static const _aliases = {
    'click': 'ui_select',
    'cast': 'bola_sombra_cast',
    'hit': 'player_hurt',
    'rage': 'rage_activate',
    'dash': 'dash_cast',
    'level': 'level_up',
    'loot': 'coin',
    'win': 'victory',
    'lose': 'defeat',
  };
  static const _alerts = {
    'boss_attack',
    'boss_spawn',
    'guardian_escalation',
    'guardian_defeat',
    'telegraph',
    'player_hurt',
    'evolution',
    'level_up',
    'victory',
    'defeat',
    'rage_activate',
  };
  final _clock = Stopwatch()..start();
  final _last = <String, int>{};
  final _voices = <AudioPlayer>{};
  final _audioContext = AudioContext(
    android: const AudioContextAndroid(
      audioFocus: AndroidAudioFocus.none,
      usageType: AndroidUsageType.game,
    ),
    iOS: AudioContextIOS(category: AVAudioSessionCategory.ambient),
  );
  List<AudioPlayer> _stems = [];
  List<double> _gains = [];
  Future<void> _queue = Future.value();
  int _track = -1, _serial = 0;
  bool _closed = false;
  bool _suspended = false;
  int _requested = -1;
  Map<String, double> _options = const {};

  double _volume(Map<String, double> options, String key, double fallback) =>
      options['mute'] == 1
      ? 0
      : ((options['master'] ?? .8) * (options[key] ?? fallback))
            .clamp(0.0, 1.0)
            .toDouble();

  void enter(int track, Map<String, double> options) {
    if (_closed) return;
    _requested = track;
    _options = Map.of(options);
    _transition(_suspended ? -1 : track, options);
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    final suspend = state != AppLifecycleState.resumed;
    if (_closed || suspend == _suspended) return;
    _suspended = suspend;
    _transition(suspend ? -1 : _requested, _options);
  }

  void _transition(int track, Map<String, double> options) {
    final id = ++_serial;
    final gains = [
      _volume(options, 'music', .45),
      _volume(options, 'ambient', .6),
    ];
    if (kIsWeb) {
      browser.scene(track >= 0 ? themes[track] : '', track, gains[0], gains[1]);
      return;
    }
    _queue = _queue
        .then((_) async {
          if (_closed || id != _serial) return;
          if (track == _track && _stems.isNotEmpty && gains.any((v) => v > 0)) {
            await _levels(_stems, gains, 1);
            _gains = gains;
            return;
          }
          final next = <AudioPlayer>[];
          try {
            if (track >= 0 &&
                track < themes.length &&
                gains.any((v) => v > 0)) {
              for (final file in ['${themes[track]}.mp3', 'air$track.m4a']) {
                final p = AudioPlayer()..audioCache = FlameAudio.audioCache;
                next.add(p);
                await p.setReleaseMode(ReleaseMode.loop);
                await p.play(AssetSource(file), volume: 0, ctx: _audioContext);
              }
            }
            for (var step = 1; step <= 5; step++) {
              if (_closed || id != _serial) return;
              await Future.wait([
                _levels(_stems, _gains, 1 - step / 5),
                _levels(next, gains, step / 5),
              ]);
              await Future<void>.delayed(const Duration(milliseconds: 36));
            }
            await Future.wait(_stems.map((p) => p.dispose()));
            _stems = List.of(next);
            next.clear();
            _track = track;
            _gains = gains;
          } finally {
            await Future.wait(next.map((p) => p.dispose()));
          }
        })
        .catchError((Object e) => debugPrint('Soundscape music: $e'));
  }

  Future<void> _levels(
    List<AudioPlayer> players,
    List<double> gains,
    double mix,
  ) async {
    await Future.wait([
      for (var i = 0; i < players.length; i++)
        players[i].setVolume(gains[i] * mix),
    ]);
  }

  void cue(String name, Map<String, double> options) {
    final key = _aliases[name] ?? name;
    final now = _clock.elapsedMilliseconds;
    final volume = _volume(options, 'sound', .6);
    if (_closed || _suspended || volume == 0 || !events.contains(key)) return;
    final limit = _alerts.contains(key) ? 8 : 5;
    final cooldown =
        key == 'xp' || key.endsWith('impact') || key == 'enemy_death'
        ? 165
        : 65;
    if (_voices.length >= limit || now - (_last[key] ?? -9999) < cooldown) {
      return;
    }
    _last[key] = now;
    if (kIsWeb) {
      browser.cue(key, volume * .80, limit);
      return;
    }
    final player = AudioPlayer()..audioCache = FlameAudio.audioCache;
    _voices.add(player);
    unawaited(_playCue(player, key, volume));
  }

  Future<void> _playCue(AudioPlayer p, String key, double gain) async {
    final finished = Completer<void>();
    final listener = p.onPlayerComplete.listen((_) {
      if (!finished.isCompleted) finished.complete();
    });
    try {
      await p.play(
        AssetSource('$key.wav'),
        volume: gain * .80,
        ctx: _audioContext,
      );
      await finished.future.timeout(
        const Duration(seconds: 3),
        onTimeout: () {},
      );
    } catch (e) {
      if (!_closed) debugPrint('Soundscape $key: $e');
    } finally {
      await listener.cancel();
      if (_voices.remove(p)) await p.dispose();
    }
  }

  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _closed = true;
    _serial++;
    if (kIsWeb) browser.scene('', -1, 0, 0);
    final voices = _voices.toList();
    _voices.clear();
    _queue = _queue
        .then(
          (_) => Future.wait([..._stems, ...voices].map((p) => p.dispose())),
        )
        .then((_) {})
        .catchError((Object e) => debugPrint('Soundscape dispose: $e'));
  }
}
