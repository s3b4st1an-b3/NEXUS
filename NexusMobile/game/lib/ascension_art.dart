import 'dart:math' as math;
import 'dart:ui';
import 'package:flame/cache.dart';

// IDs stay stable so existing unlocks and equipped selections are preserved.
const skinNames = [
  'Clásico',
  'Gengar Venom',
  'Gengar Blanco',
  'Gengar Akatsuki',
  'Gengar Sombra',
  'Gengar Rapero',
];
const _skinFiles = [
  'gengar.webp',
  'gengar-venom.webp',
  'gengar-blanco.webp',
  'gengar-akatsuki.webp',
  'gengar-sombra.webp',
  'gengar-rapero.webp',
];

String skinFile(int skin) => _skinFiles[skin];
int skinColumns(int skin) => skin == 0 ? 3 : 4;

/// Runtime counterpart of import_ascension_art.py. Only the active biome's
/// ground, props and guardian are decoded; actors/effects share packed atlases.
class AscensionArt {
  final cache = Images();
  late Image hero, enemies, spells, effects, loot, light;
  late Image floor, props, boss;
  int biome = -1;
  bool disposed = false;

  Future<void> load(int world, int skin) async {
    final common = await cache.loadAll([
      skinFile(skin),
      for (final name in ['enemies', 'spells', 'effects', 'loot', 'glow'])
        'ascension/$name.png',
    ]);
    if (disposed) return;
    hero = common[0];
    enemies = common[1];
    spells = common[2];
    effects = common[3];
    loot = common[4];
    light = common[5];
    await loadBiome(world);
  }

  Future<void> loadBiome(int index) async {
    final keys = ['floor', 'props', 'boss'];
    final next = await cache.loadAll([
      for (final k in keys) 'ascension/${k}_$index.png',
    ]);
    if (disposed) return;
    final old = biome;
    floor = next[0];
    props = next[1];
    boss = next[2];
    biome = index;
    if (old >= 0 && old != index) {
      for (final k in keys) {
        cache.clear('ascension/${k}_$old.png');
      }
    }
  }

  void dispose() {
    disposed = true;
    cache.clearCache();
  }

  final _brush = Paint()..filterQuality = FilterQuality.none;
  void tile(
    Canvas c,
    Image im,
    int col,
    int row,
    int side,
    Rect rect, {
    double alpha = 1,
    ColorFilter? tint,
  }) {
    _brush.color = Color.fromARGB(
      (alpha.clamp(0.0, 1.0) * 255).round(),
      255,
      255,
      255,
    );
    _brush.colorFilter = tint;
    c.drawImageRect(
      im,
      Rect.fromLTWH(
        (col * side).toDouble(),
        (row * side).toDouble(),
        side.toDouble(),
        side.toDouble(),
      ),
      rect,
      _brush,
    );
    _brush.colorFilter = null;
  }

  void pose(
    Canvas c,
    Image im,
    int col,
    int row,
    int side,
    Offset p,
    double width, {
    double? height,
    double angle = 0,
    bool left = false,
    double alpha = 1,
    ColorFilter? tint,
  }) {
    final h = height ?? width;
    if (angle == 0 && !left) {
      tile(
        c,
        im,
        col,
        row,
        side,
        Rect.fromCenter(center: p, width: width, height: h),
        alpha: alpha,
        tint: tint,
      );
      return;
    }
    c.save();
    c.translate(p.dx, p.dy);
    if (left) c.scale(-1, 1);
    if (angle != 0) c.rotate(angle);
    tile(
      c,
      im,
      col,
      row,
      side,
      Rect.fromLTWH(-width / 2, -h / 2, width, h),
      alpha: alpha,
      tint: tint,
    );
    c.restore();
  }

  static int frame(double clock, int ms, int count, {bool loop = true}) {
    final i = (math.max(0, clock) * 1000 / ms).floor();
    return loop ? i % count : math.min(i, count - 1);
  }

  static const spellMs = [75, 60, 75, 75, 75, 60, 75];
  void spell(
    Canvas c,
    int id,
    int variant,
    Offset p,
    double width,
    double clock, {
    double angle = 0,
    double alpha = 1,
    double? progress,
  }) {
    final col = progress == null
        ? frame(clock, spellMs[id], 16)
        : (progress.clamp(0.0, .99999) * 16).floor();
    pose(
      c,
      spells,
      col,
      id * 3 + variant,
      72,
      p,
      width,
      angle: angle,
      alpha: alpha,
    );
  }

  void effect(
    Canvas c,
    int id,
    Offset p,
    double width,
    double clock, {
    double? progress,
    double alpha = 1,
  }) {
    final col = progress == null
        ? frame(clock, 65, 16)
        : (progress.clamp(0.0, .99999) * 16).floor();
    pose(c, effects, col, id, 64, p, width, alpha: alpha);
  }

  final _tints = <int, ColorFilter>{};
  void glow(
    Canvas c,
    Offset p,
    double width,
    int rgb,
    double alpha, {
    double? height,
  }) {
    if (alpha <= .004) return;
    final tint = _tints.putIfAbsent(
      rgb,
      () => ColorFilter.mode(Color(rgb), BlendMode.modulate),
    );
    pose(
      c,
      light,
      0,
      0,
      64,
      p,
      width,
      height: height,
      alpha: alpha,
      tint: tint,
    );
  }
}
