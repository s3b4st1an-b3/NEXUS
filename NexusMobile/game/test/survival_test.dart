import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:nexus_ghost_survivor/run.dart';
import 'package:nexus_ghost_survivor/profile.dart';

void main() {
  Run make([int w = 0, int m = 0]) => Run(w, m, 6, List.filled(9, 0), seed: 83);
  test('Obstacle margins are walkable but a long dash stops at the base', () {
    final run = make(3);
    final id = run.blocks.keys.firstWhere(
      (id) => id % 32 > 1 && id % 32 < 30 && id ~/ 32 > 0,
    );
    final edge = Offset((id % 32) * 48.0, (id ~/ 32) * 48.0);
    final passage = edge + const Offset(0, 11);
    final across = run.move(passage, const Offset(48, 0));
    expect(across.dx, closeTo(passage.dx + 48, .001));
    expect(across.dy, passage.dy);
    final approach = edge + const Offset(0, 29);
    final stop = run.move(approach, const Offset(48, 0));
    expect(stop.dx, lessThan(edge.dx + 10));
    expect(run.free(edge + const Offset(24, 29)), isFalse);
  });

  test('Guardians survive several major hits across all worlds', () {
    for (var world = 0; world < 6; world++) {
      final run = make(world);
      run.boss();
      final guardian = run.guardian!;
      final formerHealth = 220.0 + world * 115;
      expect(guardian.maxHp, formerHealth * 7.5);
      for (var i = 0; i < 3; i++) {
        run.hit(guardian, formerHealth);
      }
      expect(run.guardian, same(guardian));
      expect(guardian.hp, greaterThan(guardian.maxHp * .5));
    }
  });
  test(
    'Guardians resist attacks and crowd control, and hit harder in phase 3',
    () {
      final run = make();
      run.foes.clear();
      final guardian = Unit(run.player + const Offset(0, 12), 7, 250, 1000);
      run.foes.add(guardian);
      run.special = 1;
      run.cast(1);
      expect(guardian.stun, lessThan(run.powerInfo(2).duration * .1));
      final before = guardian.p;
      run.area(run.player, 50, 1, push: true);
      expect((guardian.p - before).distance, closeTo(.9, .001));
      run.dangers.add(Danger(run.player, 30, 0, owner: guardian, delay: .01));
      run.tick(.02);
      expect(run.hp, closeTo(57.5, .01));
    },
  );
  test(
    'Six seeded worlds preserve traversable lanes and a safe starting point',
    () {
      for (int w = 0; w < 6; w++) {
        final r = make(w);
        expect(r.free(r.player), isTrue);
        final visited = <int>{};
        final queue = [(r.player.dy ~/ 48) * 32 + r.player.dx ~/ 48];
        while (queue.isNotEmpty) {
          final id = queue.removeLast();
          if (!visited.add(id)) continue;
          for (final delta in [1, -1, 32, -32]) {
            final next = id + delta;
            if (next < 0 ||
                next >= 32 * 27 ||
                (next % 32 - id % 32).abs() > 1 ||
                r.blocks.containsKey(next) ||
                visited.contains(next))
              continue;
            queue.add(next);
          }
        }
        for (final d in r.drops) {
          expect(visited.contains(d.p.dy ~/ 48 * 32 + d.p.dx ~/ 48), isTrue);
        }
        final obstacle = r.blocks.keys.first;
        final blocked = Offset(
          (obstacle % 32) * 48 + 24,
          (obstacle ~/ 32) * 48 + 24,
        );
        expect(r.free(blocked), isFalse);
      }
    },
  );
  test('Input, cooldown, hit, progression, pause and finish states', () {
    final r = make();
    final start = r.player;
    r.input = const Offset(1, 0);
    r.tick(.02);
    expect(r.player.dx, greaterThan(start.dx));
    r.cast(0);
    final after = r.player;
    r.cast(0);
    expect(r.player, after);
    expect(r.immune, greaterThan(0));
    r.immune = 0;
    r.hurt(5);
    expect(r.hp, 95);
    r.gain(20);
    expect(r.phase, Phase.level);
    expect(r.offers.toSet().length, 3);
    final k = r.offers.first;
    r.choose(k);
    expect(r.stats[k], 1);
    r.phase = Phase.paused;
    final t = r.elapsed;
    r.tick(.5);
    expect(r.elapsed, t);
    r.phase = Phase.playing;
    r.energy = 100;
    r.cast(3);
    expect(r.rage, r.powerInfo(6).duration);
    r.boss();
    r.hit(r.guardian!, 100000);
    expect(r.guardianEnding, isTrue);
    r.tick(1.6);
    expect(r.phase, Phase.victory);
    final lost = make();
    lost.hurt(10000);
    expect(lost.phase, Phase.defeat);
  });
  test('Specials, training, ranged combat, rewards and consecutive bosses', () {
    for (int i = 0; i < 3; i++) {
      final r = make(0, 3);
      r.foes.clear();
      r.spawn(near: r.player + const Offset(18, 0));
      r.special = i;
      r.cast(1);
      expect(r.cooldown[1], greaterThan(0));
      r.hurt(99999);
      expect(r.hp, r.maxHp);
      r.cast(2);
      r.tick(.02);
      expect(r.kills, greaterThan(0));
    }
    final r = make(0, 2);
    for (int i = 0; i < 6; i++) {
      expect(r.guardian!.kind, 7 + i);
      r.hit(r.guardian!, 100000);
      r.tick(1.6);
    }
    expect(r.bosses, 6);
    expect(r.phase, Phase.victory);
  });
  test(
    'Boss Rush clears old attacks and safely respawns at the next arena',
    () {
      final run = make(0, 2);
      final guardian = run.guardian!;
      run.boss();
      expect(run.foes.where((unit) => unit.isBoss), hasLength(1));
      run.player = run.clearSpot();
      run.shots.add(Shot(run.player, Offset.zero, 100, true));
      run.shots.add(Shot(run.player, Offset.zero, 100, false));
      run.vortex = 2;
      run.hit(guardian, 100000);
      run.tick(1.6);
      expect(run.world, 1);
      expect(run.player, Run.spawnPoint);
      expect(run.free(run.player), isTrue);
      expect(run.shots, isEmpty);
      expect(run.vortex, 0);
      expect(run.guardian!.kind, 8);
      expect(run.guardian!.hp, run.guardian!.maxHp);
    },
  );
  test('All worlds spawn their own guardian at the adventure deadline', () {
    for (var world = 0; world < 6; world++) {
      for (var seed = 0; seed < 15; seed++) {
        final run = Run(
          world,
          0,
          6,
          List.filled(9, 0),
          seed: seed,
          difficulty: seed % 3,
        );
        run.elapsed = run.bossAt - .01;
        run.tick(1 / 60);
        expect(run.guardian!.kind, 7 + world);
        expect(run.free(run.guardian!.p), isTrue);
        run.hit(run.guardian!, 100000);
        run.tick(1.6);
        expect(run.phase, Phase.victory);
      }
    }
  });
  test(
    'Guardian arrival, phase changes and defeat announce once and reveal loot',
    () {
      final run = make(3);
      run.boss();
      final guardian = run.guardian!;
      expect(run.guardianMoment?.beat, GuardianBeat.arrival);
      expect(run.notes, contains('boss_spawn'));
      guardian.hp = guardian.maxHp * .641;
      run.hit(guardian, guardian.maxHp * .015);
      expect(guardian.bossPhase, 2);
      expect(run.guardianMoment?.beat, GuardianBeat.escalation);
      final before = run.drops.length;
      run.hit(guardian, 100000);
      expect(run.notes, contains('guardian_defeat'));
      expect(run.drops, hasLength(before));
      run.tick(.8);
      expect(run.drops, hasLength(before));
      expect(run.phase, Phase.playing);
      run.tick(.3);
      expect(run.drops.length, greaterThan(before));
      run.tick(.5);
      expect(run.guardianMoment, isNull);
      expect(run.phase, Phase.victory);
    },
  );
  test('Long survival simulation bounds projectiles, enemies and pickups', () {
    final r = make(0, 3);
    for (int i = 0; i < 36000; i++) {
      if (r.phase == Phase.level) r.choose(r.offers.first);
      r.tick(1 / 30);
    }
    expect(r.elapsed, closeTo(1200, .01));
    expect(r.foes.length, lessThanOrEqualTo(72));
    expect(r.drops.length, lessThanOrEqualTo(280));
    expect(r.kills, greaterThan(0));
  });
  test('Local profile survives reopen and corrupted data', () async {
    SharedPreferences.setMockInitialValues({'nexus.ghost.v1': 'not JSON'});
    final p = await Profile.read();
    expect(p.open, 1);
    p.open = 4;
    p.coins = 42;
    p.ranks[1] = 3;
    await p.save();
    final q = await Profile.read();
    expect([q.open, q.coins, q.ranks[1]], [4, 42, 3]);
  });
}
