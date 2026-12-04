part of 'run.dart';

/// Each biome reserves paths first. Flood filling after decoration guarantees
/// every exit, drop and spawn tile belongs to the player's connected component.
class _Region {
  final blocks = <int, int>{}, landmarks = <int, int>{};
  final terrain = List<int>.filled(32 * 27, 0);
  final open = <int>[];
  Path? _obstacleOutline;
  Path get obstacleOutline => _obstacleOutline ??= _traceObstacles();

  Path _traceObstacles() {
    final path = Path();
    for (final cell in blocks.keys) {
      path.addRect(
        Rect.fromLTWH((cell % 32) * 48.0, (cell ~/ 32) * 48.0, 48, 48),
      );
    }
    return path;
  }

  late Offset portal, secret;
  void build(int world, Random random, Offset origin) {
    blocks.clear();
    _obstacleOutline = null;
    landmarks.clear();
    open.clear();
    final phase = random.nextDouble() * pi;
    final center = (origin.dy ~/ 48) * 32 + origin.dx ~/ 48;
    for (var y = 0; y < 27; y++) {
      for (var x = 0; x < 32; x++) {
        final id = y * 32 + x;
        final dx = x - 16, dy = y - 12;
        final radial = sqrt(dx * dx + dy * dy);
        final path = switch (world) {
          0 =>
            (y - 12 - 4 * sin(x * .35 + phase)).abs() < 1.4 ||
                (x - 15 - 4 * cos(y * .28)).abs() < 1.5,
          1 => x % 7 == 2 || y % 6 == 2,
          2 => x % 8 == 0 || y % 8 == 4,
          3 =>
            (y - 11 - 6 * cos(x * .28 + phase)).abs() < 2 ||
                (x - 16 - 5 * sin(y * .37)).abs() < 2,
          4 =>
            (dy - dx * .55 - 2 * sin(y * .33)).abs() < 1.9 ||
                (dy + dx * .6).abs() < 1.8,
          _ =>
            (radial - 7).abs() < 1.25 ||
                (radial - 12).abs() < 1 ||
                dx.abs() < 2 ||
                dy.abs() < 2,
        };
        terrain[id] = path ? 3 : random.nextInt(3);
        if (path || (dx.abs() + dy.abs() < 4)) continue;
        final obstacle = switch (world) {
          0 => random.nextDouble() < .23 + .13 * sin(x * .44) * cos(y * .55),
          1 => (x % 3 == 0 && y.isEven) || random.nextDouble() < .05,
          2 =>
            (x % 8 == 2 && y % 8 != 1) ||
                (y % 8 == 6 && x % 8 != 4) ||
                random.nextDouble() < .035,
          3 =>
            sin(x * .56 + phase) + cos(y * .62) > .95 ||
                random.nextDouble() < .055,
          4 =>
            (sin(x * .42 + y * .26 + phase)).abs() < .22 ||
                random.nextDouble() < .09,
          _ =>
            (radial.floor() % 6 == 3 && x % 5 != 0) ||
                random.nextDouble() < .095,
        };
        if (obstacle) blocks[id] = 4 + random.nextInt(3);
      }
    }
    final frontier = [center];
    final seen = {center};
    for (var n = 0; n < frontier.length; n++) {
      final k = frontier[n];
      for (final step in [-32, 32, -1, 1]) {
        final v = k + step;
        if (v < 0 ||
            v >= 864 ||
            ((k % 32) - (v % 32)).abs() > 1 ||
            blocks.containsKey(v) ||
            !seen.add(v)) {
          continue;
        }
        frontier.add(v);
      }
    }
    for (var k = 0; k < 864; k++) {
      if (!seen.contains(k)) {
        blocks.putIfAbsent(k, () => 6);
      } else {
        open.add(k);
      }
    }
    final far = open.where((k) => (at(k) - origin).distance > 235).toList()
      ..shuffle(random);
    portal = at(far.first);
    secret = at(far.last);
    for (var i = 1; i < min(far.length - 1, 20); i++) {
      landmarks[far[i]] = i % 3;
    }
    landmarks[far.last] = 3;
  }

  static Offset at(int k) =>
      Offset((k % 32) * 48 + 24.0, (k ~/ 32) * 48 + 24.0);
  Offset pick(Random rng) => at(open[rng.nextInt(open.length)]);
}
