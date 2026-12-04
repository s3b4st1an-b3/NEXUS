import 'dart:async';
import 'dart:math';
import 'dart:ui';
import 'package:flame/game.dart';
import 'arena_scenery.dart';
import 'ascension_art.dart';
import 'run.dart';

class Arena extends FlameGame {
  Arena(this.run, this.options, this.notify);
  final Run run;
  final Map<String, double> options;
  late final int _skin = (options['skin'] ?? 0).round().clamp(
    0,
    skinNames.length - 1,
  );
  final void Function() notify;
  final _art = AscensionArt();
  late final _scenery = ArenaScenery(_art, run);
  final _paint = Paint();
  final _labels = <int, Paragraph>{};
  final _clocks = Map<Unit, _ActorClock>.identity();
  final _hits = <_DamageLabel>[];
  Offset cam = Offset.zero;
  double acc = 0, hud = 0;
  bool artLoaded = false, _loading = false, _closed = false;
  int _world = -1;
  int _qualityCap = 2, _samples = 0, _slow = 0, _steadyWindows = 0;
  Picture? _lastFrame;
  Size? _lastFrameSize;
  double _lastFrameAt = -1;

  @override
  Future<void> onLoad() async {
    await _art.load(run.world, _skin);
    if (_closed) return;
    _world = run.world;
    _scenery.reset();
    cam = run.player;
    artLoaded = true;
  }

  Future<void> _swapBiome() async {
    _loading = true;
    try {
      _scenery.reset();
      await _art.loadBiome(run.world);
      if (!_closed) {
        _world = _art.biome;
        cam = run.player;
        _clocks.clear();
        _hits.clear();
        _lastFrame?.dispose();
        _lastFrame = null;
      }
    } finally {
      _loading = false;
    }
  }

  @override
  void onRemove() {
    _closed = true;
    _lastFrame?.dispose();
    if (artLoaded) _scenery.reset();
    for (final p in _labels.values) {
      p.dispose();
    }
    _labels.clear();
    _art.dispose();
    super.onRemove();
  }

  bool get _comfort => options['comfort'] == 1;
  bool get _moving => options['motion'] != 0 && !_comfort;
  int get _quality =>
      min((options['quality'] ?? 1).round().clamp(0, 3), _qualityCap);
  double opt(String key, [double otherwise = 1]) =>
      (options[key] ?? otherwise).clamp(0.0, 1.0);
  double get _glow => opt('glow') * opt('lighting') * (_comfort ? 0.36 : 1);
  double get _fx => opt('effects') * (_comfort ? 0.65 : 1);
  int variant(int power) => run.evolved(power)
      ? 2
      : run.powerLevel(power) >= 3
      ? 1
      : 0;
  @override
  Color backgroundColor() => const Color(0xff171622);

  @override
  void update(double dt) {
    super.update(dt);
    if (!artLoaded || _closed || _loading) return;
    if (_world != run.world) {
      unawaited(_swapBiome());
      return;
    }
    if (run.phase != Phase.playing) return;
    // Admit Ultra only after sustained frame headroom. Two seconds of missed
    // frames dial back secondary particles/fog before gameplay responsiveness.
    if (dt > 0 && dt < .24) {
      _samples++;
      if (dt > (options['fps'] == 0 ? .045 : .023)) _slow++;
      if (_samples == 90) {
        if (_slow >= 12) {
          _qualityCap = max(0, _qualityCap - 1);
          _steadyWindows = 0;
        } else if (_slow <= 2) {
          if (++_steadyWindows >= 2) {
            _qualityCap = min(3, _qualityCap + 1);
            _steadyWindows = 0;
          }
        } else {
          _steadyWindows = 0;
        }
        _slow = 0;
        _samples = 0;
      }
    }
    final interval = options['fps'] == 0 ? 1 / 30 : 1 / 60;
    acc = min(acc + dt, interval * 4);
    var simulated = 0.0;
    final world = run.world;
    while (acc + 1e-9 >= interval && run.phase == Phase.playing) {
      acc = max(0.0, acc - interval);
      run.tick(interval);
      simulated += interval;
      if (run.world != world) {
        acc = 0;
        break;
      }
    }
    if (simulated == 0) return;
    cam = Offset.lerp(
      cam,
      run.player,
      options['smooth'] == 0 ? 1 : min(1, simulated * 10),
    )!;
    _syncUnits(simulated);
    hud += simulated;
    if (hud > .09 || run.phase != Phase.playing || run.world != world) {
      hud = 0;
      notify();
    }
  }

  void _syncUnits(double dt) {
    _clocks.removeWhere(
      (unit, clock) => clock.lastSeen < run.elapsed - dt - .001,
    );
    for (final u in run.foes) {
      final a = _clocks.putIfAbsent(
        u,
        () => _ActorClock(u.p, u.hp, run.elapsed),
      );
      final delta = u.p - a.p;
      final hurt = u.hp < a.hp;
      if (hurt) {
        if (options['numbers'] != 0) {
          if (_hits.length >= 28) _hits.removeAt(0);
          _hits.add(
            _DamageLabel(u.p, (a.hp - max(0, u.hp)).round(), run.elapsed),
          );
        }
      }
      final boss = u.kind >= 7 && u.kind <= 12;
      final state = u.flash > 0
          ? 3
          : u.attacking > 0
          ? 2
          : delta.distanceSquared > .0005 && !boss
          ? 1
          : 0;
      if (delta.dx.abs() > .03) a.left = delta.dx < 0;
      if (state != a.state || hurt) {
        a.state = state;
        a.started = run.elapsed;
      }
      a.p = u.p;
      a.hp = u.hp;
      a.lastSeen = run.elapsed;
    }
    _hits.removeWhere((h) => run.elapsed - h.time > .62);
  }

  void disc(Canvas c, Offset p, double r, int argb, {double stroke = 0}) {
    _paint
      ..color = Color(argb)
      ..style = stroke == 0 ? PaintingStyle.fill : PaintingStyle.stroke
      ..strokeWidth = stroke;
    c.drawCircle(p, r, _paint);
    _paint.style = PaintingStyle.fill;
  }

  @override
  void render(Canvas canvas) {
    super.render(canvas);
    if (!artLoaded ||
        _closed ||
        _loading ||
        _world != run.world ||
        size.x <= 0 ||
        size.y <= 0) {
      return;
    }
    if (options['fps'] == 0) {
      final frameSize = Size(size.x, size.y);
      if (_lastFrameAt != run.elapsed ||
          _lastFrameSize != frameSize ||
          _lastFrame == null) {
        _lastFrame?.dispose();
        final recorder = PictureRecorder();
        _paintScene(Canvas(recorder));
        _lastFrame = recorder.endRecording();
        _lastFrameSize = frameSize;
        _lastFrameAt = run.elapsed;
      }
      canvas.drawPicture(_lastFrame!);
    } else {
      _lastFrame?.dispose();
      _lastFrame = null;
      _paintScene(canvas);
    }
  }

  void _paintScene(Canvas c) {
    final scale = min(size.x / 520, size.y / 305);
    final width = size.x / scale, height = size.y / scale;
    final origin = cam - Offset(width / 2, height / 2);
    final screen = origin & Size(width, height), view = screen.inflate(58);
    c.save();
    c.scale(scale);
    c.translate(-origin.dx, -origin.dy);
    if (_moving && opt('shake', 0) > 0 && run.immune > .68 && run.pose == 5) {
      final amount = opt('shake') * (run.immune - .68) * 6;
      c.translate(
        sin(run.elapsed * 55) * amount,
        cos(run.elapsed * 48) * amount,
      );
    }
    _scenery.drawGround(c, view);
    _scenery.drawProps(
      c,
      view,
      _moving ? run.elapsed : 0,
      _glow,
      options['shadows'] != 0,
    );
    if (!run.portalUsed && view.contains(run.portal)) {
      _scenery.prop(c, 7, run.portal + const Offset(0, 13), 48);
      _art.effect(
        c,
        8,
        run.portal - const Offset(0, 9),
        34,
        _moving ? run.elapsed : 0,
        alpha: .88,
      );
      _art.glow(c, run.portal, 45, 0xffb38dff, .14 * _glow);
    }
    _drawLoot(c, view);
    _drawWarnings(c, view);
    if (run.vortex > 0 && view.contains(run.vortexAt)) {
      _art.spell(
        c,
        3,
        variant(3),
        run.vortexAt,
        run.range * 1.08,
        run.elapsed,
        alpha: .65 + _fx * .35,
      );
    }
    for (final u in run.foes) {
      if ((u.hp > 0 || !u.isBoss) && view.contains(u.p)) _unit(c, u);
    }
    final moment = run.guardianMoment;
    if (moment != null && view.contains(moment.position)) {
      _drawGuardianMoment(c, moment);
    }
    _player(c);
    _shots(c, view);
    _waves(c, view);
    _drawLabels(c, view);
    final budget = [8, 18, 30, 42][_quality];
    _scenery.atmosphere(
      c,
      screen,
      _moving ? run.elapsed : 0,
      (budget * opt('particles') * (_comfort ? 0.25 : 1)).round(),
      opt('fog', .55) * (_comfort ? 0.25 : 1),
    );
    c.restore();
  }

  void _drawLoot(Canvas c, Rect view) {
    for (final d in run.drops) {
      if (!view.contains(d.p)) continue;
      final id = d.type.clamp(0, 13), rare = id >= 3;
      final clock = _moving ? run.elapsed + d.p.dx * .007 : 0.0;
      final p =
          d.p + Offset(0, _moving ? sin(clock * 2.3) * (rare ? 1.5 : .6) : 0);
      final s = rare
          ? 19.0
          : id == 2
          ? 24.0
          : id == 1
          ? 11.5
          : 13.0;
      if (rare && _quality > 0) _art.glow(c, p, 23, 0xffddcba4, .13 * _glow);
      _art.pose(c, _art.loot, AscensionArt.frame(clock, 85, 12), id, 32, p, s);
    }
  }

  void _drawWarnings(Canvas c, Rect view) {
    for (final d in run.dangers) {
      final start = d.from;
      if (start != null) {
        if (!view.overlaps(Rect.fromPoints(start, d.p).inflate(d.radius))) {
          continue;
        }
        final dir = run.norm(d.p - start),
            side = Offset(-dir.dy, dir.dx) * d.radius;
        final lane = Path()
          ..moveTo((start + side).dx, (start + side).dy)
          ..lineTo((d.p + side).dx, (d.p + side).dy)
          ..lineTo((d.p - side).dx, (d.p - side).dy)
          ..lineTo((start - side).dx, (start - side).dy)
          ..close();
        c.drawPath(lane, _paint..color = const Color(0x44770425));
        c.drawPath(
          lane,
          _paint
            ..style = PaintingStyle.stroke
            ..strokeWidth = 1.4
            ..color = const Color(0xfffd9a88),
        );
        _paint.style = PaintingStyle.fill;
      } else {
        if (!view.inflate(d.radius).contains(d.p)) continue;
        disc(c, d.p, d.radius, 0x54ac3454);
        disc(c, d.p, d.radius, 0xfffa9f84, stroke: 1.3);
        disc(
          c,
          d.p,
          d.radius * (1 - d.delay / 1.2).clamp(.04, 1),
          0xffffc5a1,
          stroke: 1,
        );
      }
      // The solid outline and reticle are independent of all visual settings.
      _art.effect(c, 7, d.p, min(2 * d.radius, 52), run.elapsed, alpha: .75);
    }
  }

  void _unit(Canvas c, Unit u) {
    final boss = u.kind >= 7 && u.kind <= 12;
    final a = _clocks[u];
    final state = a?.state ?? 0;
    final clock =
        max(0.0, run.elapsed - (a?.started ?? 0)) +
        (state <= 1 ? u.kind * .071 : 0);
    final s = boss
        ? 76.0
        : u.miniboss
        ? 47.0
        : u.elite
        ? 36.0
        : 31.0;
    if (options['shadows'] != 0) {
      c.drawOval(
        Rect.fromCenter(
          center: u.p + Offset(0, s * .32),
          width: s * .58,
          height: s * .13,
        ),
        _paint..color = const Color(0x68100d19),
      );
    }
    final p = u.p - Offset(0, s * .075);
    final stun = u.stun > 0;
    const frozen = ColorFilter.mode(Color(0xff99d4ff), BlendMode.modulate);
    if (!boss) {
      final kind = u.kind == 13 ? 7 : u.kind.clamp(0, 6);
      _art.pose(
        c,
        _art.enemies,
        AscensionArt.frame(clock, state <= 1 ? 100 : 75, 12, loop: state <= 1),
        kind * 5 + state,
        48,
        p,
        s,
        left: a?.left ?? false,
        tint: stun ? frozen : null,
      );
    } else {
      final moment = run.guardianMoment;
      final entering = _moving && moment?.beat == GuardianBeat.arrival;
      final reveal = entering ? moment!.progress(run.elapsed) : 1.0;
      final row = state == 3
          ? 2
          : state == 2
          ? 1
          : 0;
      _art.pose(
        c,
        _art.boss,
        AscensionArt.frame(clock, row == 0 ? 90 : 65, 16, loop: row == 0),
        row,
        96,
        p,
        s * (.76 + .24 * reveal),
        left: a?.left ?? false,
        tint: stun ? frozen : null,
        alpha: min(1, .18 + reveal * 1.2),
      );
    }
    if (u.guarding) {
      _art.effect(c, 3, p, s * 1.2, run.elapsed, alpha: .70);
    }
    if (boss && u.bossPhase > 1) {
      _art.glow(
        c,
        p + Offset(0, s * .25),
        s,
        0xffdc6687,
        _glow * .14 * (u.bossPhase - 1),
        height: s * .25,
      );
    }
    if (stun) {
      _art.effect(c, 10, p - Offset(0, s * .32), 19, run.elapsed, alpha: .9);
    }
    if (u.hp > 0) {
      final y = p.dy - s * .52, width = s * .62;
      c.drawRect(
        Rect.fromLTWH(p.dx - width / 2 - 1, y - 1, width + 2, 5),
        _paint..color = const Color(0xff29192b),
      );
      c.drawRect(
        Rect.fromLTWH(
          p.dx - width / 2,
          y,
          width * u.hp.clamp(0, u.maxHp) / u.maxHp,
          3,
        ),
        _paint
          ..color = Color(
            boss
                ? 0xfff78e90
                : u.elite
                ? 0xffe9bc77
                : 0xffda6a7d,
          ),
      );
    }
  }

  void _drawGuardianMoment(Canvas c, GuardianMoment moment) {
    final p = moment.position;
    final t = moment.progress(run.elapsed);
    final color = Color(guardianColors[moment.world]);
    final defeat = moment.beat == GuardianBeat.defeat;
    if (defeat) {
      _art.pose(
        c,
        _art.boss,
        _moving ? (t * 19).floor().clamp(0, 15) : 9,
        3,
        96,
        p,
        76,
        alpha: _moving ? min(1, (1 - t) * 2) : .8,
      );
    }
    if (!_moving) return;
    final spread = defeat ? t : 1 - t;
    final fade = min(1.0, (1 - t) * 2);
    final radius = 13 + 53 * spread;
    _art.glow(
      c,
      p,
      radius * 2.5,
      guardianColors[moment.world],
      .30 * fade * _glow,
    );
    disc(
      c,
      p,
      radius,
      color.withValues(alpha: .67 * fade).toARGB32(),
      stroke: 1.4,
    );
    final count = _quality == 0 ? 8 : 16;
    for (var i = 0; i < count; i++) {
      final angle = i * pi * 2 / count + (moment.world * .31);
      final distance = radius * (.65 + (i % 4) * .16);
      final point = p + Offset(cos(angle), sin(angle) * .72) * distance;
      final length = (i.isEven ? 7.0 : 4.0) * fade;
      _paint
        ..color = color.withValues(alpha: (.55 + (i % 3) * .14) * fade)
        ..strokeWidth = 1.4;
      if (moment.world == 3) {
        // Crystal fragments rotate outward and catch the cyan light.
        c.save();
        c.translate(point.dx, point.dy);
        c.rotate(angle + t * 3);
        c.drawRect(
          Rect.fromCenter(
            center: Offset.zero,
            width: length,
            height: length * .48,
          ),
          _paint,
        );
        c.restore();
      } else if (moment.world.isEven) {
        c.drawLine(
          point,
          point + Offset(cos(angle), sin(angle)) * length,
          _paint,
        );
      } else {
        c.drawCircle(point - Offset(0, t * (5 + i % 4)), length * .28, _paint);
      }
    }
  }

  void _player(Canvas c) {
    final t = run.elapsed, p = run.player;
    final expr = run.rage > 0
        ? 3
        : run.poseTime > 0
        ? run.pose
        : run.hp < run.maxHp * .22
        ? 5
        : run.input.distanceSquared > .01
        ? 1
        : t % 4 > .0 && t % 4 < .2
        ? 4
        : 0;
    final columns = skinColumns(_skin);
    final frame = _skin == 0
        ? expr
        : switch (expr) {
            1 => 4 + (_moving ? (t * 9).floor() % 4 : 0),
            3 => 13,
            4 => 3,
            5 => 12,
            6 => 9,
            8 =>
              8 +
                  (_moving
                      ? ((.38 - run.poseTime) * 10).floor().clamp(0, 3)
                      : 0),
            _ => _moving ? (t * 4).floor() % 4 : 0,
          };
    final left = run.direction.dx < 0;
    if (options['shadows'] != 0) {
      c.drawOval(
        Rect.fromCenter(center: p + const Offset(0, 11), width: 26, height: 5),
        _paint..color = const Color(0x68150e22),
      );
    }
    if (run.rage > 0) {
      _art.spell(c, 6, variant(6), p, 57, t, alpha: .48 + _fx * .52);
      _art.glow(c, p, 65, 0xffd173f8, .2 * _glow);
    }
    if (run.immune > 0 || run.buffs.containsKey(4)) {
      _art.effect(c, 3, p, 49, t, alpha: .70);
    }
    final bob = _moving
        ? sin(t * (run.input.distance > .1 ? 11 : 3)) * 1.25
        : 0.0;
    _art.pose(
      c,
      _art.hero,
      frame % columns,
      frame ~/ columns,
      144,
      p + Offset(0, bob - 3),
      _skin == 0 ? 37 : 43,
      left: left,
    );
  }

  void _shots(Canvas c, Rect view) {
    for (final s in run.shots) {
      if (!view.contains(s.p)) continue;
      final dir = run.norm(s.v);
      if (s.hostile) {
        c.drawLine(
          s.p - dir * 7,
          s.p,
          _paint
            ..strokeWidth = 3
            ..color = const Color(0xff8a4653),
        );
        disc(c, s.p, 3.7, 0xfff9866e);
        disc(c, s.p, 1.7, 0xffffdba2);
      } else {
        if (_fx > .1) {
          c.drawLine(
            s.p - dir * 12,
            s.p - dir * 2,
            _paint
              ..strokeWidth = 2
              ..color = const Color(0x8aa66ce0),
          );
        }
        _art.spell(
          c,
          0,
          variant(0),
          s.p - dir * 3,
          25 + variant(0) * 3.0,
          run.elapsed,
          angle: s.v.direction,
        );
      }
    }
  }

  void _waves(Canvas c, Rect view) {
    final t = run.elapsed;
    int accents = 0;
    for (final w in run.waves) {
      if (!view.inflate(w.radius).contains(w.p)) continue;
      final f = (1 - w.life / max(.001, w.totalLife)).clamp(0.0, 1.0);
      final a = (.5 + _fx * .5) * (1 - f * .65);
      final p = w.p;
      switch (w.kind) {
        case 0:
          // Seven dashes can overlap during a single tick. Limit secondary
          // afterimages; always leave a visible displacement marker.
          if (accents++ > 2 + _quality) continue;
          _art.pose(
            c,
            _art.hero,
            _skin == 0 ? 1 : 0,
            _skin == 0 ? 0 : 1,
            144,
            p,
            31,
            left: run.direction.dx < 0,
            tint: const ColorFilter.mode(Color(0xffa9ffd5), BlendMode.modulate),
            alpha: (1 - f) * .32,
          );
          _art.spell(
            c,
            5,
            variant(5),
            p,
            32,
            t,
            angle: w.heading,
            alpha: a * .7,
            progress: f,
          );
          break;
        case 1:
          final d = Offset(cos(w.heading), sin(w.heading));
          _art.spell(
            c,
            1,
            variant(1),
            p + d * w.radius * .36,
            w.radius * 1.37,
            t,
            angle: w.heading,
            alpha: a,
            progress: f,
          );
          break;
        case 2:
          disc(
            c,
            p,
            w.radius * (.08 + .92 * f),
            Color(0xffb984e7).withAlpha((155 * (1 - f)).round()).toARGB32(),
            stroke: 1.3,
          );
          _art.spell(
            c,
            4,
            variant(4),
            p,
            w.radius * (.6 + 1.4 * f),
            t,
            alpha: a,
            progress: f,
          );
          break;
        case 3:
          _art.spell(
            c,
            6,
            variant(6),
            p,
            min(125, w.radius * 1.5),
            t,
            alpha: a,
            progress: f,
          );
          break;
        case 4:
          _art.spell(
            c,
            2,
            variant(2),
            p,
            w.radius * (.35 + 1.55 * f),
            t,
            alpha: a,
            progress: f,
          );
          break;
        case 5:
          _art.effect(c, 4, p, w.radius * 1.7, t, alpha: a, progress: f);
          break;
        case 6:
          _art.effect(c, 1, p, w.radius * 1.7, t, alpha: a, progress: f);
          break;
        case 7:
          _art.effect(
            c,
            0,
            p,
            min(35, w.radius * 2 + 9),
            t,
            alpha: a,
            progress: f,
          );
          break;
        case 8:
          final id = w.subject;
          if (id >= 0) {
            if (id < 7 || id == 13) {
              _art.pose(
                c,
                _art.enemies,
                (f * 11).floor(),
                (id == 13 ? 7 : id) * 5 + 4,
                48,
                p,
                31,
                alpha: 1 - f,
              );
            }
          }
          if (_quality > 0 && _fx > .2) {
            _art.effect(c, 11, p, 27, t, alpha: a, progress: f);
          }
          break;
        case 9:
          final e = switch (w.subject) {
            2 => 9,
            3 || 12 => 2,
            4 => 3,
            9 => 4,
            13 => 6,
            _ => 0,
          };
          _art.effect(c, e, p, e == 0 ? 19 : 38, t, alpha: a, progress: f);
          break;
        case 10:
          _art.spell(
            c,
            w.powerId.clamp(0, 6),
            variant(w.powerId.clamp(0, 6)),
            p,
            18 + 11 * f,
            t,
            alpha: a * .75,
            progress: f * .28,
          );
          break;
      }
    }
  }

  void _drawLabels(Canvas c, Rect view) {
    if (options['numbers'] == 0) return;
    for (final h in _hits) {
      if (!view.contains(h.p)) continue;
      final v = h.value.clamp(1, 9999);
      var label = _labels[v];
      if (label == null) {
        if (_labels.length == 96) {
          _labels.remove(_labels.keys.first)?.dispose();
        }
        final builder = ParagraphBuilder(ParagraphStyle(fontSize: 8))
          ..pushStyle(
            TextStyle(
              color: const Color(0xffffdca1),
              fontWeight: FontWeight.bold,
              shadows: const [
                Shadow(color: Color(0xff2d192c), offset: Offset(1, 1)),
              ],
            ),
          )
          ..addText(v.toString());
        label = builder.build()..layout(const ParagraphConstraints(width: 27));
        _labels[v] = label;
      }
      c.drawParagraph(
        label,
        h.p - Offset(3, 17 + (_moving ? (run.elapsed - h.time) * 17 : 0)),
      );
    }
  }
}

class _ActorClock {
  _ActorClock(this.p, this.hp, this.started);
  Offset p;
  double hp, started, lastSeen = 0;
  bool left = false;
  int state = 0;
}

class _DamageLabel {
  const _DamageLabel(this.p, this.value, this.time);
  final Offset p;
  final int value;
  final double time;
}
