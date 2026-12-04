import 'dart:math';
import 'dart:ui';
import 'ascension_art.dart';
import 'run.dart';

class ArenaScenery {
  ArenaScenery(this.art, this.run);
  final AscensionArt art;
  final Run run;
  final chunks = <int, Picture>{};
  late int salt;
  static const ink = [
    0xff163a32,
    0xff202d41,
    0xff352738,
    0xff193744,
    0xff432931,
    0xff302643,
  ];
  static const sparks = [
    0xffcdeba0,
    0xffaaceff,
    0xffffbe78,
    0xff8ce4f0,
    0xffff984f,
    0xffccafff,
  ];
  static const roads = [
    0xff584839,
    0xff535664,
    0xff703e49,
    0xff4c5366,
    0xff734637,
    0xff594b6e,
  ];
  final brush = Paint();

  void reset() {
    for (final pic in chunks.values) {
      pic.dispose();
    }
    chunks.clear();
    salt = run.portal.dx.floor() * 17 + run.portal.dy.floor();
  }

  int hash(int x, int y) =>
      ((x * 928371 + y * 689287 + salt) ^ (x * y * 283 + salt * 7)) &
      0x7fffffff;
  Picture chunk(int gx, int gy) {
    final rec = PictureRecorder();
    final c = Canvas(rec);
    for (int y = gy * 4; y < min(27, gy * 4 + 4); y++) {
      for (int x = gx * 4; x < min(32, gx * 4 + 4); x++) {
        final h = hash(x, y), way = run.terrainAt(x, y) == 3;
        final row = way ? 1 : (art.biome == 2 && h % 6 < 4 ? 2 : 0);
        final rect = Rect.fromLTWH(x * 48.0, y * 48.0, 48.03, 48.03);
        art.tile(c, art.floor, h % 8, row, 32, rect);
        // Patchiness and a chipped verge blend authored repeating floor cells.
        brush.color = Color(ink[art.biome]).withAlpha(way ? 31 : 36 + (h % 16));
        c.drawRect(rect, brush);
        if (way) {
          brush.color = Color(roads[art.biome]).withAlpha(74);
          for (var i = 0; i < 4; i++) {
            final n = (h >> (3 * i)) % 10;
            if (y > 0 && run.terrainAt(x, y - 1) != 3) {
              c.drawRect(
                Rect.fromLTWH(
                  rect.left + 12 * i,
                  rect.top,
                  8 + n * .3,
                  1 + n * .27,
                ),
                brush,
              );
            }
            if (x > 0 && run.terrainAt(x - 1, y) != 3) {
              c.drawRect(
                Rect.fromLTWH(
                  rect.left,
                  rect.top + i * 12,
                  1 + n * .25,
                  8 + n * .4,
                ),
                brush,
              );
            }
          }
        }
      }
    }
    return rec.endRecording();
  }

  void drawGround(Canvas c, Rect view) {
    for (
      int gy = max(0, view.top ~/ 192);
      gy <= min(6, view.bottom ~/ 192);
      gy++
    ) {
      for (
        int gx = max(0, view.left ~/ 192);
        gx <= min(7, view.right ~/ 192);
        gx++
      ) {
        c.drawPicture(chunks.putIfAbsent(gy * 8 + gx, () => chunk(gx, gy)));
      }
    }
  }

  void prop(Canvas c, int id, Offset ground, double size) {
    art.pose(
      c,
      art.props,
      id % 4,
      id ~/ 4,
      64,
      ground - Offset(0, size * .46),
      size,
    );
  }

  void drawProps(
    Canvas c,
    Rect view,
    double clock,
    double light,
    bool shadows,
  ) {
    for (int y = max(0, view.top ~/ 48); y <= min(26, view.bottom ~/ 48); y++) {
      for (
        int x = max(0, view.left ~/ 48);
        x <= min(31, view.right ~/ 48);
        x++
      ) {
        final index = y * 32 + x, h = hash(x, y);
        final block = run.blocks[index], landmark = run.landmarks[index];
        final ground = Offset(x * 48.0 + 24, y * 48.0 + 43);
        int? id;
        var sz = 48.0;
        if (block != null) {
          id = [0, 1, 2, 4, 5, 9, 10][(block + h) % 7];
          sz = id == 0 || id == 1 || id == 9 ? 54.0 : 47.0;
        } else if (landmark != null) {
          id = [4, 3, 6, 8][landmark % 4];
          sz = landmark == 0 ? 41 : 28;
        } else if (h % 10 == 2 && run.terrainAt(x, y) != 3) {
          id = [3, 8, 6][(h ~/ 10) % 3];
          sz = id == 6 ? 29 : 21;
        }
        if (id == null) continue;
        if (shadows) {
          brush.color = const Color(0x45120f21);
          c.drawOval(
            Rect.fromCenter(
              center: ground - const Offset(0, 3),
              width: sz * .64,
              height: sz * .13,
            ),
            brush,
          );
        }
        prop(c, id, ground, sz);
        if (light > .01 &&
            (id == 6 ||
                art.biome == 4 && id == 2 ||
                art.biome == 3 && id == 0)) {
          final p = ground - Offset(0, sz * .55);
          art.glow(
            c,
            p,
            sz * 1.4,
            sparks[art.biome],
            light * (.17 + .035 * sin(clock * 4 + x)),
          );
          if (art.biome == 2 || art.biome == 4) {
            art.effect(c, 12, p, sz * .4, clock + x * .22, alpha: light * .72);
          }
        }
      }
    }
  }

  void atmosphere(Canvas c, Rect screen, double t, int particles, double fog) {
    final rgb = sparks[art.biome];
    final drift = art.biome == 4 ? -1.0 : 1.0;
    for (var i = 0; i < particles; i++) {
      final seed = (i * 751 + salt) % 2000;
      final x =
          screen.left +
          ((seed * 1.83 + sin(t * .4 + i) * 9 - screen.left * .25) %
              (screen.width + 12)) -
          6;
      final y =
          screen.top +
          ((seed * .67 + t * (3 + i % 4) * drift - screen.top * .25) %
              (screen.height + 10)) -
          5;
      brush.color = Color(rgb).withAlpha((80 + 45 * sin(i + t * .8)).round());
      c.drawRect(Rect.fromLTWH(x, y, i % 6 == 0 ? 1.8 : 1.1, 1), brush);
    }
    if (fog < .01) return;
    for (int i = 0; i < 3; i++) {
      final x =
          screen.left + ((i * .37 + sin(t * .047 + i) * .06) * screen.width);
      final y = screen.top + (.12 + .35 * i) * screen.height;
      art.glow(
        c,
        Offset(x, y),
        screen.width * .84,
        rgb,
        fog * .06,
        height: 35 + i * 7.0,
      );
    }
  }
}
