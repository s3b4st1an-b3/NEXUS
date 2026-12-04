import 'bindings.dart';
import 'dart:convert';
import 'package:shared_preferences/shared_preferences.dart';

class Profile {
  final SharedPreferences disk;
  Profile(this.disk);
  int coins = 0,
      crystals = 0,
      open = 1,
      kills = 0,
      record = 0,
      runs = 0,
      wins = 0,
      selectedPower = 0;
  Bindings bindings = Bindings.fromJson(null);
  bool tutorial = false;
  List<int> ranks = List.filled(9, 0), skins = [0];
  final options = <String, double>{
    'skin': 0,
    'music': .45,
    'sound': .6,
    'master': .8,
    'motion': 1,
    'smooth': 1,
    'shadows': 1,
    'numbers': 1,
    'fps': 1,
    'left': 0,
    'stick': .6,
    'buttons': .6,
    'alpha': .8,
    'haptic': 1,
    'dynamic': 0,
    'aim': 1,
    'brightness': 1,
    'quality': 1,
    'difficulty': 0,
    'ambient': .5,
    'comfort': 0,
    'particles': .6,
    'glow': .7,
    'lighting': .7,
    'fog': .5,
    'shake': 0,
    'effects': .8,
  };
  static Future<Profile> read() async {
    final disk = await SharedPreferences.getInstance();
    final p = Profile(disk);
    try {
      final raw = disk.getString('nexus.ghost.v1');
      if (raw == null) return p;
      final m = jsonDecode(raw) as Map;
      int n(String k, [int max = 1000000000]) =>
          ((m[k] as num?)?.toInt() ?? 0).clamp(0, max);
      p.coins = n('coins');
      p.crystals = n('crystals');
      p.open = n('open', 6).clamp(1, 6);
      p.kills = n('kills');
      p.record = n('record');
      p.runs = n('runs');
      p.wins = n('wins');
      p.selectedPower = n('power', 2);
      p.bindings = Bindings.fromJson(m['bindings']);
      p.tutorial = m['tutorial'] == true;
      final r = m['ranks'];
      if (r is List && r.length == 9) {
        p.ranks = r.map((v) => (v as int).clamp(0, 5)).toList();
      }
      final sk = m['skins'];
      if (sk is List) {
        p.skins = {
          0,
          ...sk.whereType<int>().where((i) => i >= 0 && i < 6),
        }.toList();
      }
      final opts = m['options'];
      if (opts is Map) {
        for (final k in p.options.keys) {
          final v = opts[k];
          if (v is num && v.isFinite) {
            p.options[k] = v.toDouble().clamp(
              0,
              k == 'skin'
                  ? 5
                  : k == 'quality'
                  ? 3
                  : k == 'difficulty'
                  ? 2
                  : 1,
            );
          }
        }
      }
      if (!p.skins.contains(p.options['skin']!.toInt())) p.options['skin'] = 0;
      return p;
    } catch (_) {
      return Profile(disk);
    }
  }

  Future<void> save() async {
    await disk.setString(
      'nexus.ghost.v1',
      jsonEncode({
        'coins': coins,
        'crystals': crystals,
        'open': open,
        'kills': kills,
        'runs': runs,
        'wins': wins,
        'record': record,
        'ranks': ranks,
        'skins': skins,
        'power': selectedPower,
        'tutorial': tutorial,
        'options': options,
        'bindings': bindings.toJson(),
      }),
    );
  }
}
