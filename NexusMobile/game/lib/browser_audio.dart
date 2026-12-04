import 'dart:js_interop';

@JS('nexusAudio.scene')
external void _scene(
  JSString name,
  JSNumber track,
  JSNumber music,
  JSNumber ambient,
);
@JS('nexusAudio.cue')
external void _cue(JSString key, JSNumber gain, JSNumber limit);

void scene(String name, int track, double music, double ambient) =>
    _scene(name.toJS, track.toJS, music.toJS, ambient.toJS);

void cue(String key, double gain, int limit) =>
    _cue(key.toJS, gain.toJS, limit.toJS);
