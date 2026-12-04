import 'dart:math';
import 'dart:ui';
part 'ascension_catalog.dart';
part 'ascension_map.dart';
part 'encounters.dart';

const worlds = [
  'Bosque de las sombras',
  'Cementerio maldito',
  'Castillo olvidado',
  'Cavernas del vacío',
  'Reino infernal',
  'Dimensión NEXUS',
];
const guardians = [
  'Guardián del Bosque',
  'Rey de los Muertos',
  'Caballero de las Sombras',
  'Coloso de Cristal',
  'Señor del Abismo',
  'Emperador del Vacío',
];
const guardianColors = [
  0xff9de692,
  0xffefb669,
  0xffc69bff,
  0xff8ce8ff,
  0xffff9a68,
  0xfff579bd,
];
const minutes = [5, 7, 8, 10, 12, 15];
const modes = ['Aventura', 'Infinito', 'Boss Rush', 'Entrenamiento'];
const powers = ['Garra Umbría', 'Hipnosis', 'Agujero Dimensional'];

enum Phase { playing, paused, level, victory, defeat }

enum GuardianBeat { arrival, escalation, defeat }

class GuardianMoment {
  const GuardianMoment(this.beat, this.world, this.position, this.start);
  final GuardianBeat beat;
  final int world;
  final Offset position;
  final double start;

  double get duration => switch (beat) {
    GuardianBeat.arrival => 1.35,
    GuardianBeat.escalation => .85,
    GuardianBeat.defeat => 1.55,
  };

  double progress(double elapsed) =>
      ((elapsed - start) / duration).clamp(0.0, 1.0);
}

class Unit {
  Unit(this.p, this.kind, this.hp, this.maxHp);
  Offset p, charge = Offset.zero;
  int kind, attackCount = 0, lastDamage = 0;
  double hp,
      maxHp,
      stun = 0,
      timer = 2,
      flash = 0,
      attacking = 0,
      weakness = 0,
      chargeTime = 0,
      orbitSign = 1;
  bool split = false, elite = false, miniboss = false, guarding = false;
  bool get isBoss => kind >= 7 && kind <= 12;
  double get damageTaken => isBoss ? .84 - .08 * bossPhase : 1;
  double get controlTaken => isBoss ? .14 - .03 * bossPhase : 1;
  double get damageDealt => isBoss ? 1.25 + .15 * bossPhase : 1;
  int get bossPhase => hp > maxHp * .64
      ? 1
      : hp > maxHp * .30
      ? 2
      : 3;
}

class Shot {
  Shot(this.p, this.v, this.damage, this.hostile, {this.pierce = 0});
  Offset p, v;
  double damage, life = 2;
  bool hostile;
  int pierce;
  final hit = <Unit>{};
  void reset(
    Offset pos,
    Offset velocity,
    double value,
    bool enemy,
    int penetration,
    double lifetime,
  ) {
    p = pos;
    v = velocity;
    damage = value;
    hostile = enemy;
    pierce = penetration;
    life = lifetime;
    hit.clear();
  }
}

class Drop {
  Drop(this.p, this.type);
  Offset p;
  int type;
}

class Wave {
  Wave(
    this.p,
    this.radius,
    this.kind,
    this.life, {
    this.subject = -1,
    this.heading = 0,
    this.powerId = -1,
  }) : totalLife = life;
  Offset p;
  double radius, life, totalLife, heading;
  int kind, subject, powerId;
}

class Danger {
  Danger(
    this.p,
    this.radius,
    this.type, {
    this.from,
    this.delay = 1.15,
    this.owner,
  }) : windup = delay;
  Offset p;
  Offset? from;
  double radius, delay, windup;
  int type;
  Unit? owner;
}

class Run {
  Run(
    this.world,
    this.mode,
    this.limit,
    List<int> permanent, {
    int? seed,
    int difficulty = 0,
    int enemyLimit = 72,
    this.dropRates = const DropRates(),
  }) : difficulty = difficulty.clamp(0, 2),
       enemyLimit = enemyLimit.clamp(12, 120),
       random = Random(seed),
       stats = List.generate(
         upgrades.length,
         (i) =>
             i < 9 && i < permanent.length ? permanent[i].clamp(0, _cap(i)) : 0,
       ) {
    hp = maxHp;
    _buildWorld();
    if (mode == 2) {
      boss();
    } else {
      for (var i = 0; i < 5; i++) {
        spawn();
      }
    }
  }
  int world, mode, limit;
  final int difficulty, enemyLimit;
  final DropRates dropRates;
  final Random random;
  final List<int> stats;
  final _region = _Region();
  Map<int, int> get blocks => _region.blocks;
  Path get obstacleOutline => _region.obstacleOutline;
  Map<int, int> get landmarks => _region.landmarks;
  int terrainAt(int x, int y) => _region.terrain[(y * 32 + x).clamp(0, 863)];
  final foes = <Unit>[],
      shots = <Shot>[],
      _shotPool = <Shot>[],
      drops = <Drop>[],
      waves = <Wave>[],
      dangers = <Danger>[];
  final _grid = <int, List<Unit>>{}, _cells = <int>[];
  final cooldown = [0.0, 0.0, 0.0, 0.0];
  final buffs = <int, double>{};
  final notes = <String>[];
  static const spawnPoint = Offset(792, 600);
  Offset player = spawnPoint,
      input = Offset.zero,
      direction = const Offset(1, 0),
      vortexAt = Offset.zero;
  Offset get portal => _region.portal;
  double hp = 100,
      elapsed = 0,
      spawnTime = 0,
      fireTime = 0,
      immune = 0,
      rage = 0,
      energy = 0,
      dealt = 0,
      poseTime = 0,
      vortex = 0,
      vortexTick = 0,
      eventUntil = 0,
      nextEvent = 28,
      bossAt = 0,
      echo = 0,
      dashReserve = 0,
      shield = 0;
  int kills = 0,
      coins = 0,
      crystals = 0,
      chests = 0,
      pose = 0,
      special = 0,
      bosses = 0,
      level = 1,
      xp = 0,
      powerupsCollected = 0,
      minibosses = 0;
  String _event = '';
  String get eventLabel => elapsed < eventUntil ? _event : '';
  bool bossCalled = false, portalUsed = false, autoAim = true;
  GuardianMoment? guardianMoment;
  final _guardianLoot = <Drop>[];
  bool get guardianEnding => guardianMoment?.beat == GuardianBeat.defeat;
  Phase phase = Phase.playing;
  List<int> offers = [];
  int get evolutionCount => List.generate(7, (i) => i).where(evolved).length;
  int get waveNumber => 1 + elapsed ~/ 30;
  static const extent = Size(1536, 1296);
  double get maxHp => 100 + 12.0 * stats[0];
  int get needed => 6 + level * 4;
  double get range => 96.0 + stats[7] * 9;
  int powerLevel(int i) => 1 + stats[skillOffset + i];
  bool evolved(int i) => powerLevel(i) >= 6;
  PowerInfo powerInfo(int i) => describePower(i, stats);
  int statCap(int i) => _cap(i);
  int offerPower(int i) => i >= skillOffset
      ? i - skillOffset
      : const [4, 0, 5, 4, 1, 6, 4, 3, 1, 0, 3, 4, 4, 0, 2][i];
  int offerRarity(int i) =>
      i >= skillOffset ? powerLevel(i).clamp(0, 5) : _rarities[i];
  String offerText(int i) {
    if (i < skillOffset) {
      return '${stats[i]} → ${stats[i] + 1} · ${descriptions[i]}';
    }
    final k = i - skillOffset;
    final after = List.of(stats);
    after[i]++;
    final a = powerInfo(k), b = describePower(k, after);
    return switch (k) {
      0 =>
        'Daño ${a.damage.round()} → ${b.damage.round()} · Proyectiles ${a.count} → ${b.count}',
      2 || 5 || 6 =>
        'Duración ${a.duration.toStringAsFixed(1)} → ${b.duration.toStringAsFixed(1)} s · Alcance ${a.reach.round()} → ${b.reach.round()}',
      _ =>
        'Daño ${a.damage.round()} → ${b.damage.round()} · Recarga ${a.cooldown.toStringAsFixed(1)} → ${b.cooldown.toStringAsFixed(1)} s',
    };
  }

  bool _eligible(int i) =>
      stats[i] < _cap(i) &&
      (i < skillOffset ||
          stats[i] != 4 ||
          stats[_catalyst[i - skillOffset]] > 0);
  void _buildWorld() {
    _region.build(world, random, player);
    portalUsed = false;
    drops.clear();
    for (var i = 0; i < 9; i++) {
      drops.add(Drop(clearSpot(), 2));
    }
    drops.add(Drop(_region.secret, 2));
    bossAt = elapsed + minutes[world] * 60;
  }

  bool free(Offset p) => _clear(p, 0);

  bool _clear(Offset p, double radius) {
    if (p.dx < 8 + radius ||
        p.dy < 8 + radius ||
        p.dx >= extent.width - 8 - radius ||
        p.dy >= extent.height - 8 - radius) {
      return false;
    }
    final x = p.dx ~/ 48, y = p.dy ~/ 48;
    if (!blocks.containsKey(y * 32 + x)) return true;
    // Keep collision around the base of the prop, leaving its tile margins open.
    final dx = (p.dx - (x * 48 + 24)).abs();
    final dy = (p.dy - (y * 48 + 29)).abs();
    return dx >= 14 + radius || dy >= 10 + radius;
  }

  Offset clearSpot() => _region.pick(random);
  bool _fits(Offset p) => _clear(p, 5);

  Offset move(Offset from, Offset delta) {
    var position = from;
    final steps = max(1, (max(delta.dx.abs(), delta.dy.abs()) / 10).ceil());
    final stride = delta / steps.toDouble();
    for (var i = 0; i < steps; i++) {
      final horizontal = position + Offset(stride.dx, 0);
      if (_fits(horizontal)) position = horizontal;
      final vertical = position + Offset(0, stride.dy);
      if (_fits(vertical)) position = vertical;
    }
    return position;
  }

  Offset norm(Offset p) =>
      p.distanceSquared < .000001 ? Offset.zero : p / p.distance;
  void cue(String s) {
    if (!notes.contains(s) && notes.length < 16) notes.add(s);
  }

  void _fx(
    Offset p,
    double radius,
    int kind,
    double life, {
    int subject = -1,
    int power = -1,
  }) {
    if (waves.length >= 100) waves.removeAt(0);
    waves.add(
      Wave(
        p,
        radius,
        kind,
        life,
        subject: subject,
        heading: direction.direction,
        powerId: power,
      ),
    );
  }

  void _shoot(
    Offset p,
    Offset v,
    double damage,
    bool enemy, {
    int penetration = 0,
    double life = 2,
  }) {
    if (shots.length >= 170) return;
    final s = _shotPool.isNotEmpty
        ? _shotPool.removeLast()
        : Shot(p, v, damage, enemy);
    s.reset(p, v, damage, enemy, penetration, life);
    shots.add(s);
  }

  void spawn({int? type, Offset? near, bool elite = false, bool mini = false}) {
    if (foes.length >= enemyLimit) return;
    final a = random.nextDouble() * pi * 2;
    var p = near ?? player + Offset(cos(a) * 234, sin(a) * 193);
    if (!_fits(p)) {
      for (var i = 0; i < 35; i++) {
        p = clearSpot();
        if ((p - player).distance >= 145) break;
      }
    }
    final pool = const [
      [0, 1, 4],
      [2, 0, 3],
      [2, 6, 3],
      [5, 1, 0],
      [4, 13, 5],
      [13, 6, 3, 0],
    ][world];
    final k = type ?? pool[random.nextInt(pool.length)];
    final marked =
        elite ||
        mini ||
        (elapsed > 16 &&
            random.nextDouble() <
                .025 + difficulty * .032 + min(.045, elapsed / 7200));
    final h =
        (const [11, 8, 22, 14, 10, 35, 28][min(k, 6)] +
            world * 4 +
            elapsed ~/ 75) *
        (1 + .28 * difficulty) *
        (mini
            ? 5
            : marked
            ? 1.85
            : 1);
    foes.add(
      Unit(p, k, h, h)
        ..elite = marked
        ..miniboss = mini
        ..timer = 1.1 + random.nextDouble() * 1.7
        ..orbitSign = (random.nextBool() ? 1 : -1)
        ..guarding = k == 6,
    );
  }

  Unit? get guardian {
    for (final u in foes) {
      if (u.isBoss && u.hp > 0) return u;
    }
    return null;
  }

  void boss() {
    if (bossCalled) return;
    bossCalled = true;
    var spot = player + const Offset(150, -60);
    if (!_fits(spot)) {
      spot = _region.open
          .map(_Region.at)
          .firstWhere((p) => (p - player).distance > 145);
    }
    final h =
        (220.0 + world * 115) * (mode == 2 ? 5 : 7.5) * (1 + .45 * difficulty);
    foes.add(Unit(spot, 7 + world, h, h));
    guardianMoment = GuardianMoment(GuardianBeat.arrival, world, spot, elapsed);
    cue('boss');
    cue('boss_spawn');
  }

  void hurt(double damage) {
    if (immune > 0 || mode == 3 || phase != Phase.playing || guardianEnding)
      return;
    if (shield > 0 || stats[11] > 0) {
      if (shield > 0) {
        shield = 0;
        buffs.remove(4);
      } else {
        stats[11]--;
      }
      cue('shield');
    } else {
      hp = max(
        0,
        hp - max(1, damage * (1 + .18 * difficulty) - stats[6] * 1.5),
      );
      cue('player_hurt');
    }
    immune = .85;
    pose = 5;
    poseTime = .35;
    if (hp == 0) phase = Phase.defeat;
  }

  void hit(Unit u, double base) {
    if (u.hp <= 0 || phase != Phase.playing || guardianEnding) return;
    final previousPhase = u.bossPhase;
    final critical = random.nextDouble() < .06 + .045 * stats[8];
    final damage =
        base *
        (1 + .2 * stats[1]) *
        (rage > 0 ? powerInfo(6).damage : 1) *
        (buffs.containsKey(6) ? 1.5 : 1) *
        (u.weakness > 0 ? 1.28 : 1) *
        (critical ? 2 : 1) *
        (u.guarding && u.stun <= 0 ? 0.45 : 1) *
        u.damageTaken;
    u.lastDamage = damage.ceil();
    dealt += min(damage, u.hp);
    u.hp -= damage;
    u.flash = .17;
    if (critical) cue('critical');
    if (u.hp > 0) {
      if (u.isBoss && u.bossPhase > previousPhase) {
        guardianMoment = GuardianMoment(
          GuardianBeat.escalation,
          world,
          u.p,
          elapsed,
        );
        cue('guardian_escalation');
      }
      cue('enemy_hit');
      return;
    }
    if (!u.isBoss) {
      _fx(u.p, 15, 8, .45, subject: u.kind);
      cue('enemy_death');
    }
    kills++;
    energy = min(100.0, energy + 7);
    final rewardStart = drops.length;
    drops.add(Drop(u.p, 0));
    if (random.nextDouble() < .55 + stats[5] * .04) drops.add(Drop(u.p, 1));
    if (u.miniboss ||
        u.isBoss ||
        random.nextDouble() <
            (u.elite
                ? dropRates.elite
                : u.kind == 3 || u.kind == 13
                ? dropRates.special
                : dropRates.normal)) {
      drops.add(
        Drop(
          u.p + const Offset(3, 2),
          u.miniboss || u.isBoss ? 2 : 3 + random.nextInt(11),
        ),
      );
      if (!u.isBoss) cue('powerup_spawn');
    }
    if (u.kind == 4 && !u.split && foes.length < enemyLimit) {
      foes.add(Unit(move(u.p, const Offset(8, 0)), 4, 3, 3)..split = true);
    }
    if (u.miniboss) minibosses++;
    if (u.isBoss) {
      bosses++;
      coins += 40 * (1 + world) * (1 + difficulty);
      _guardianLoot.addAll(drops.skip(rewardStart));
      drops.removeRange(rewardStart, drops.length);
      guardianMoment = GuardianMoment(GuardianBeat.defeat, world, u.p, elapsed);
      cue('guardian_defeat');
    }
  }

  void _enterNextBossArena() {
    world++;
    player = spawnPoint;
    input = Offset.zero;
    bossCalled = false;
    foes.clear();
    dangers.clear();
    waves.clear();
    for (final shot in shots) {
      shot.hit.clear();
      _shotPool.add(shot);
    }
    shots.clear();
    vortex = echo = 0;
    _buildWorld();
    boss();
  }

  void gain(int amount) {
    xp += amount * (buffs.containsKey(11) ? 2 : 1);
    crystals++;
    _level();
  }

  void _level() {
    if (xp < needed || phase != Phase.playing) return;
    xp -= needed;
    level++;
    final available = List.generate(
      stats.length,
      (i) => i,
    ).where(_eligible).toList()..shuffle(random);
    offers = available.take(3).toList();
    if (offers.isEmpty) {
      coins += 10;
      return;
    }
    phase = Phase.level;
    input = Offset.zero;
    cue('level_up');
  }

  void choose(int i) {
    if (phase != Phase.level || !offers.contains(i) || !_eligible(i)) return;
    stats[i]++;
    if (i == 0) hp += 12;
    if (i >= skillOffset && evolved(i - skillOffset)) {
      cue('evolution');
      _fx(player, 46, 9, .75, subject: 6);
    }
    phase = Phase.playing;
  }

  void area(Offset p, double radius, double damage, {bool push = false}) {
    final n = foes.length;
    for (var i = 0; i < n; i++) {
      final u = foes[i];
      if ((u.p - p).distanceSquared < radius * radius) {
        hit(u, damage);
        if (push && u.hp > 0) {
          u.p = move(u.p, norm(u.p - p) * 18 * u.controlTaken);
        }
      }
    }
  }

  double _raw(double scaled) => scaled / (1 + .2 * stats[1]);
  void cast(int slot) {
    if (phase != Phase.playing ||
        guardianEnding ||
        slot < 0 ||
        slot > 3 ||
        cooldown[slot] > 0) {
      return;
    }
    if (slot == 3 && (rage > 0 || energy < 100 && mode != 3)) return;
    final id = [5, 1 + special.clamp(0, 2), 4, 6][slot];
    final power = powerInfo(id);
    cooldown[slot] = id == 6 ? power.duration : power.cooldown;
    pose = id == 6 ? 3 : 8;
    poseTime = .38;
    _fx(player, 20, 10, .19, power: id);
    switch (id) {
      case 5:
        for (var i = 0; i < 10; i++) {
          if (i.isEven) _fx(player, 12, 0, .30, power: 5);
          player = move(player, direction * power.reach / 10);
        }
        if (power.count > 1 && dashReserve <= 0) {
          dashReserve = power.cooldown;
          cooldown[0] = .25;
        }
        immune = power.duration;
        if (power.damage > 0) area(player, 35, _raw(power.damage));
        cue('dash_cast');
      case 1:
        _fx(player, power.reach, 1, .35, power: 1);
        for (final u in List<Unit>.of(foes)) {
          final v = u.p - player;
          if (v.distance < power.reach &&
              v.dx * direction.dx + v.dy * direction.dy >= -10) {
            hit(u, _raw(power.damage));
            u.stun = max(u.stun, .13 * u.controlTaken);
          }
        }
        cue('garra_umbria_cast');
      case 2:
        _fx(player, power.reach, 4, .85, power: 2);
        for (final u in List<Unit>.of(foes)) {
          if ((u.p - player).distance < power.reach) {
            u.stun = max(u.stun, power.duration * u.controlTaken);
            u.weakness = u.stun + .15 * powerLevel(2) * u.controlTaken;
            if (power.damage > 0) hit(u, _raw(power.damage));
          }
        }
        cue('hipnosis_cast');
      case 3:
        vortexAt = move(player, direction * 52);
        vortex = power.duration;
        vortexTick = 0;
        cue('agujero_dimensional_cast');
      case 4:
        _fx(player, power.reach, 2, .6, power: 4);
        area(player, power.reach, _raw(power.damage), push: true);
        if (evolved(4)) echo = .36;
        cue('pulso_umbrio_cast');
      case 6:
        energy = 0;
        rage = power.duration;
        _fx(player, power.reach, 3, .8, power: 6);
        cue('rage_activate');
    }
  }

  void collect(Drop g) {
    final k = g.type;
    if (k == 0) {
      gain(2);
      cue('xp');
      return;
    }
    if (k == 1) {
      coins += 1 + difficulty;
      cue('coin');
      return;
    }
    _fx(player, 26, 9, .42, subject: k);
    if (k == 2) {
      coins += 12 + 4 * difficulty;
      hp = min(maxHp, hp + 24);
      chests++;
      energy = min(100, energy + 10);
      cue('chest_open');
      return;
    }
    powerupsCollected++;
    cue('powerup_collect');
    switch (k) {
      case 3:
        hp = min(maxHp, hp + maxHp * .25);
        pose = 6;
        poseTime = .5;
        cue('heal');
      case 4:
        shield = 1;
        buffs[4] = 12;
        cue('shield');
      case 5:
        buffs[k] = 10;
      case 6:
        buffs[k] = 12;
      case 7:
        buffs[k] = 5;
      case 8:
        buffs[k] = 6;
      case 9:
        area(player, 152, 50);
        _fx(player, 152, 2, .6, power: 4);
      case 10:
        energy = min(100.0, energy + 35);
      case 11:
        buffs[k] = 12;
      case 12:
        buffs[k] = 8;
      case 13:
        buffs[k] = 2.5;
        for (final u in foes) {
          if (!u.isBoss) u.stun = max(2.5, u.stun);
        }
        cue('freeze');
    }
  }

  void _targets() {
    for (final k in _cells) {
      _grid[k]!.clear();
    }
    _cells.clear();
    for (final u in foes) {
      if (u.hp <= 0) continue;
      final k = (u.p.dy ~/ 48) * 32 + u.p.dx ~/ 48;
      final list = _grid.putIfAbsent(k, () => []);
      if (list.isEmpty) _cells.add(k);
      list.add(u);
    }
  }

  void _projectiles(double dt) {
    _targets();
    for (final s in shots) {
      if (s.life <= 0) continue;
      s.life -= dt;
      s.p += s.v * dt;
      if (!free(s.p)) {
        s.life = 0;
        continue;
      }
      if (s.hostile) {
        if ((player - s.p).distanceSquared < 100) {
          hurt(s.damage);
          s.life = 0;
        }
        continue;
      }
      final tx = s.p.dx ~/ 48, ty = s.p.dy ~/ 48;
      for (var y = max(ty - 1, 0); y <= min(26, ty + 1) && s.life > 0; y++) {
        for (var x = max(tx - 1, 0); x <= min(31, tx + 1) && s.life > 0; x++) {
          final cell = _grid[y * 32 + x];
          if (cell == null) continue;
          for (final u in cell) {
            final radius = u.isBoss || u.miniboss ? 21 : 11;
            if (u.hp <= 0 ||
                s.hit.contains(u) ||
                (s.p - u.p).distanceSquared > radius * radius) {
              continue;
            }
            hit(u, s.damage);
            s.hit.add(u);
            _fx(s.p, 12 + powerLevel(0) * 1.5, 7, .21, power: 0);
            cue('bola_sombra_impact');
            if (stats[12] > 0 || evolved(0)) {
              area(s.p, 25, 4.0 * (stats[12] + (evolved(0) ? 2 : 0)));
            }
            if (s.pierce-- <= 0) {
              s.life = 0;
              break;
            }
          }
        }
      }
    }
    for (var i = shots.length - 1; i >= 0; i--) {
      if (shots[i].life <= 0) {
        final s = shots.removeAt(i);
        s.hit.clear();
        _shotPool.add(s);
      }
    }
  }

  void tick(double dt) {
    if (phase != Phase.playing || !dt.isFinite || dt <= 0) return;
    elapsed += dt;
    final moment = guardianMoment;
    if (moment?.beat == GuardianBeat.defeat) {
      final progress = moment!.progress(elapsed);
      if (progress >= .62 && _guardianLoot.isNotEmpty) {
        drops.addAll(_guardianLoot);
        _guardianLoot.clear();
        cue('powerup_spawn');
      }
      if (progress >= 1) {
        guardianMoment = null;
        if (mode == 0 || (mode == 2 && world + 1 >= limit)) {
          phase = Phase.victory;
        } else if (mode == 2) {
          _enterNextBossArena();
        } else {
          bossCalled = false;
          bossAt = elapsed + minutes[world] * 60;
          cue('biome_music');
        }
      }
      return;
    }
    if (moment != null && moment.progress(elapsed) >= 1) guardianMoment = null;
    poseTime -= dt;
    immune -= dt;
    dashReserve -= dt;
    if (rage > 0) {
      rage -= dt;
      if (rage <= 0) cue('rage_end');
    }
    for (var i = 0; i < 4; i++) {
      cooldown[i] = max(0, cooldown[i] - dt);
    }
    buffs.updateAll((_, time) => time - dt);
    buffs.removeWhere((_, v) => v <= 0);
    if (!buffs.containsKey(4)) shield = 0;
    hp = min(
      maxHp,
      hp + (stats[3] * .55 + (buffs.containsKey(12) ? 3 : 0)) * dt,
    );
    if (input.distanceSquared > .005) {
      direction = norm(input);
      player = move(
        player,
        direction *
            (85 + stats[2] * 8) *
            (rage > 0 ? 1.35 : 1) *
            (buffs.containsKey(5) ? 1.45 : 1) *
            dt,
      );
    }
    _advanceWave(dt);
    final nearest = _enemies(dt);
    if (phase != Phase.playing) return;
    fireTime -= dt;
    if (nearest != null && fireTime <= 0) {
      _fire(nearest);
    }
    _projectiles(dt);
    if (phase != Phase.playing || guardianEnding) return;
    if (vortex > 0) {
      final p = powerInfo(3);
      vortex -= dt;
      vortexTick -= dt;
      for (final u in foes) {
        if ((u.p - vortexAt).distance < p.reach) {
          u.p = move(u.p, norm(vortexAt - u.p) * dt * 46 * u.controlTaken);
        }
      }
      if (vortexTick <= 0) {
        area(vortexAt, p.reach * .65, _raw(p.damage));
        vortexTick = .35;
      }
      if (vortex <= 0) {
        area(vortexAt, p.reach, _raw(p.damage) * 7);
        _fx(vortexAt, p.reach, 6, .68, power: 3);
        cue('agujero_dimensional_implosion');
      }
    }
    if (echo > 0) {
      echo -= dt;
      if (echo <= 0) {
        final p = powerInfo(4);
        area(player, p.reach, _raw(p.damage) * .5, push: true);
        _fx(player, p.reach, 2, .6, power: 4);
      }
    }
    if (phase != Phase.playing || guardianEnding) return;
    _resolveDangers(dt);
    if (phase != Phase.playing || guardianEnding) return;
    foes.removeWhere((u) => u.hp <= 0);
    for (final w in waves) {
      w.life -= dt;
    }
    waves.removeWhere((w) => w.life <= 0);
    for (var i = drops.length - 1; i >= 0 && phase == Phase.playing; i--) {
      final g = drops[i];
      final d = (g.p - player).distance;
      if (d < 15) {
        drops.removeAt(i);
        collect(g);
      } else if (g.type <= 1 &&
          d < (buffs.containsKey(7) ? 420 : 39 + stats[10] * 12)) {
        g.p +=
            norm(player - g.p) *
            min(d, dt * (buffs.containsKey(7) ? 270 : 120));
      }
    }
    if (!portalUsed && (portal - player).distanceSquared < 256) {
      portalUsed = true;
      player = _region.secret;
      coins += 20;
      cue('portal');
      _event = 'Santuario descubierto';
      eventUntil = elapsed + 3;
    }
    while (drops.length > 280) {
      final k = drops.indexWhere((d) => d.type < 2);
      drops.removeAt(k >= 0 ? k : 0);
    }
    _level();
  }

  void _fire(Unit target) {
    final p = powerInfo(0);
    final angle = (autoAim ? target.p - player : direction).direction;
    final count = p.count + (rage > 0 ? powerInfo(6).count : 0);
    final speed = 195 + powerLevel(0) * 7.0;
    for (var i = 0; i < count; i++) {
      final a = angle + (i - (count - 1) / 2) * .12;
      _shoot(
        player,
        Offset(cos(a), sin(a)) * speed,
        _raw(p.damage),
        false,
        penetration: p.pierce,
        life: p.reach / speed,
      );
    }
    fireTime = p.cooldown * (rage > 0 ? 0.68 : 1);
    if (poseTime <= 0) {
      pose = 8;
      poseTime = .16;
    }
    cue('bola_sombra_cast');
    if (rage > 0) {
      final r = powerInfo(6);
      _fx(player, r.reach, 2, .28, power: 6);
      area(player, r.reach, 5);
    }
  }
}
