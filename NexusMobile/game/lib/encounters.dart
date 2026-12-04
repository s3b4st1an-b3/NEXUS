part of 'run.dart';

extension _Encounters on Run {
  void _advanceWave(double dt) {
    spawnTime -= dt;
    if (spawnTime <= 0 && mode != 2) {
      spawn();
      if (difficulty == 2 && waveNumber % 3 == 0) spawn();
      spawnTime = max(
        .25,
        (1.48 - world * .1 - min(.8, elapsed * .0017)) / (1 + difficulty * .26),
      );
    }
    if (mode != 3 && mode != 2 && !bossCalled && elapsed >= bossAt) boss();
    if (mode != 2 && elapsed >= nextEvent && guardian == null) {
      nextEvent = elapsed + 27 + random.nextInt(12) - difficulty * 3;
      final variant = (waveNumber + world + random.nextInt(4)) % 4;
      eventUntil = elapsed + 4;
      switch (variant) {
        case 0:
          _event = 'Emboscada';
          for (var i = 0; i < 3 + difficulty; i++) {
            spawn(type: world == 4 ? 13 : 1);
          }
        case 1:
          _event = 'Cacería de élite';
          spawn(elite: true);
          if (difficulty > 0) spawn(elite: true);
        case 2:
          _event = 'Guardián menor';
          spawn(mini: true, type: world == 4 ? 13 : [5, 2, 6, 5, 13, 6][world]);
          cue('boss_spawn');
        case 3:
          _event = [
            'El bosque despierta',
            'Procesión espectral',
            'Trampas del castillo',
            'Lluvia de cristal',
            'Erupción de brasas',
            'Fractura dimensional',
          ][world];
          for (var i = 0; i < 2 + difficulty; i++) {
            final a = i * 2.4 + elapsed;
            _warn(
              player + Offset(cos(a), sin(a)) * (30 + i * 27),
              22,
              world == 3 ? 1 : 0,
            );
          }
      }
    }
  }

  void _warn(
    Offset target,
    double radius,
    int type, {
    Unit? owner,
    Offset? from,
    double delay = 1.15,
  }) {
    if (!free(target) || dangers.length >= 18) return;
    dangers.add(
      Danger(target, radius, type, owner: owner, from: from, delay: delay),
    );
    cue('telegraph');
  }

  void _bossAttack(Unit u) {
    final stage = u.bossPhase;
    final n = u.attackCount++;
    final worldId = u.kind - 7;
    u.attacking = 1.1;
    cue('boss_attack');
    final target = player;
    final forward = norm(target - u.p);
    void ring([double radius = 23]) => _warn(target, radius, 0, owner: u);
    void barrage() => _warn(target, 20 + stage * 2.0, 1, owner: u, delay: 1.3);
    void charge() => _warn(
      target,
      11 + stage.toDouble(),
      3,
      owner: u,
      from: u.p,
      delay: 1.05,
    );
    void summon() {
      if (foes.length >= enemyLimit) return;
      final a = random.nextDouble() * pi * 2;
      final pos = u.p + Offset(cos(a), sin(a)) * 16;
      spawn(
        type: const [4, 2, 6, 1, 13, 0][worldId],
        near: pos,
        elite: stage == 3 && difficulty > 0,
      );
    }

    switch (worldId) {
      case 0:
        ring(26);
        if (n.isEven) summon();
        if (stage > 1) _warn(target + forward * 52, 20, 0, owner: u);
      case 1:
        if (n.isEven) {
          barrage();
        } else {
          summon();
          summon();
          ring();
        }
        if (stage == 3) {
          _warn(target - forward * 63, 22, 1, owner: u, delay: 1.55);
        }
      case 2:
        if (n % 3 == 1) {
          ring(39);
        } else {
          charge();
        }
        if (stage > 1) {
          _warn(
            target + Offset(-forward.dy, forward.dx) * 58,
            21,
            0,
            owner: u,
            delay: 1.45,
          );
        }
      case 3:
        if (n.isEven) {
          barrage();
        } else {
          ring(35);
        }
        if (stage >= 2) {
          _warn(target + forward * 60, 22, 1, owner: u, delay: 1.7);
        }
      case 4:
        ring(28);
        _warn(
          target - Offset(-forward.dy, forward.dx) * 52,
          22,
          0,
          owner: u,
          delay: 1.4,
        );
        if (n % 3 == 0) summon();
        if (stage > 1 && n.isOdd) barrage();
      case 5:
        switch (n % 3) {
          case 0:
            charge();
          case 1:
            barrage();
          case 2:
            ring(32);
            summon();
        }
        if (stage >= 2) {
          _warn(target + forward * 54, 18, 1, owner: u, delay: 1.5);
        }
        if (stage == 3) {
          _warn(target - forward * 54, 18, 0, owner: u, delay: 1.75);
        }
    }
  }

  Unit? _enemies(double dt) {
    Unit? nearest;
    double closest = powerInfo(0).reach;
    final slowed = buffs.containsKey(8) ? 0.55 : 1.0;
    final n = foes.length;
    for (var i = 0; i < n; i++) {
      final u = foes[i];
      if (u.hp <= 0) continue;
      if (u.isBoss && guardianMoment?.beat == GuardianBeat.arrival) continue;
      final v = player - u.p;
      final d = v.distance;
      final front = norm(v);
      if (d < closest) {
        nearest = u;
        closest = d;
      }
      u.flash -= dt;
      u.weakness -= dt;
      u.attacking -= dt;
      u.stun -= dt;
      if (u.stun > 0) continue;
      u.timer -= dt * slowed;
      if (u.chargeTime > 0) {
        u.chargeTime -= dt;
        u.p = move(u.p, u.charge * dt * slowed);
        continue;
      }
      var heading = front;
      var speed =
          (const [22, 45, 23, 26, 18, 16, 28][min(u.kind, 6)] +
              world * 2 +
              min(14.0, elapsed * .013)) *
          (1 + .12 * difficulty) *
          (u.elite ? 1.13 : 1) *
          slowed;
      if (u.isBoss) {
        speed *= .85 + .10 * u.bossPhase;
        if (u.timer <= 0) {
          _bossAttack(u);
          u.timer = 3.8 - .5 * u.bossPhase - .22 * difficulty;
        }
        if (d < 84 || u.attacking > 0) speed = 0;
      } else {
        switch (u.kind) {
          case 0:
            if (u.elite && u.timer <= 0 && d > 68) {
              final destination =
                  player - front * 78 + Offset(-front.dy, front.dx) * 30;
              if (_fits(destination)) {
                _fx(u.p, 15, 0, .25, power: 5);
                u.p = destination;
                _fx(u.p, 15, 0, .25, power: 5);
              }
              u.timer = 6;
            }
          case 1:
            if (d > 38 && d < 180) {
              final side = Offset(-front.dy, front.dx);
              heading = norm(front * .62 + side * (u.orbitSign * .83));
            }
            if (u.timer <= 0 && d < 92) {
              _warn(player, 8, 3, owner: u, from: u.p, delay: .75);
              u.attacking = .75;
              u.timer = 4;
            }
            if (u.attacking > 0) speed = 0;
          case 2:
            if (d < 42 && u.timer <= 0) {
              _warn(player, 10, 3, from: u.p, owner: u, delay: .8);
              u.attacking = .8;
              u.timer = 3.5;
            }
            if (u.attacking > 0) speed = 0;
          case 3:
            if (d < 126) {
              heading = d < 60
                  ? -front
                  : Offset(-front.dy, front.dx) * u.orbitSign;
              speed *= .65;
            }
            if (u.timer <= 0 && d < 220) {
              _shoot(u.p, front * (76.0 + 5 * difficulty), 8, true, life: 2.9);
              u.attacking = .35;
              u.timer = 3.35 - difficulty * .29;
              if (u.miniboss && foes.length < enemyLimit) {
                spawn(type: 0, near: u.p);
              }
            }
          case 4:
            speed *= .52 + .68 * sin(elapsed * 4 + i).abs();
          case 5:
            if (d < 63 && u.timer <= 0) {
              _warn(u.p, 34, 0, owner: u, delay: 1);
              u.attacking = 1;
              u.timer = 3.8;
            }
            if (u.attacking > 0) speed = 0;
          case 6:
            u.guarding = u.timer > 1.25;
            if (u.guarding) speed *= .53;
            if (u.timer <= 0) {
              if (d < 92) {
                _warn(player, 10, 3, owner: u, from: u.p);
                u.attacking = 1.15;
              }
              u.timer = 4;
            }
            if (u.attacking > 0) speed = 0;
          case 13:
            if (d < 48 && u.timer <= 0) {
              _warn(u.p, 37, 4, owner: u, delay: .95);
              u.attacking = .95;
              u.timer = 3;
            }
            if (u.attacking > 0) speed = 0;
        }
        if (u.miniboss && u.timer <= 0 && u.kind != 3) {
          barrageMinion(u);
          u.timer = 3.5;
        }
      }
      final delta = heading * speed * dt;
      if (delta.distanceSquared > 0) {
        final next = move(u.p, delta);
        u.p = (next - u.p).distanceSquared < delta.distanceSquared * .1
            ? move(u.p, Offset(-delta.dy, delta.dx) * u.orbitSign)
            : next;
      }
      if (d < (u.isBoss ? 20 : 12) && u.attacking <= 0) {
        hurt((8 + world * 2.0 + (u.elite ? 3 : 0)) * u.damageDealt);
      }
    }
    return nearest;
  }

  void barrageMinion(Unit u) {
    _warn(player, 22, 1, owner: u, delay: 1.3);
    u.attacking = .8;
  }

  void _resolveDangers(double dt) {
    for (final z in dangers) {
      if (z.owner != null && z.owner!.hp <= 0) {
        z.delay = 0;
        continue;
      }
      z.delay -= dt;
      if (z.delay > 0) continue;
      final source = z.from;
      bool struck;
      if (source != null) {
        final v = z.p - source;
        final rel = player - source;
        final t =
            ((rel.dx * v.dx + rel.dy * v.dy) / max(.001, v.distanceSquared))
                .clamp(0.0, 1.0);
        struck = (source + v * t - player).distance < z.radius;
        if (z.type == 3 && z.owner != null) {
          z.owner!.charge = norm(v) * 180;
          z.owner!.chargeTime = min(.5, v.distance / 180);
        }
      } else {
        struck = (player - z.p).distance < z.radius;
      }
      final guardian = z.owner?.isBoss == true;
      final power = z.owner?.damageDealt ?? 1;
      if (struck) hurt((15 + world * 2.5 + (guardian ? 10 : 0)) * power);
      _fx(z.p, z.radius, 5, .5);
      if (z.type == 1) {
        final count = 6 + difficulty * 2 + (z.owner?.bossPhase ?? 1) - 1;
        for (var i = 0; i < count; i++) {
          final a = i * 2 * pi / count;
          _shoot(
            z.p,
            Offset(cos(a), sin(a)) * (65 + difficulty * 8),
            8 * power,
            true,
            life: 2.8,
          );
        }
      }
      if (z.type == 4 && z.owner != null) {
        hit(z.owner!, z.owner!.maxHp * .4);
      }
    }
    dangers.removeWhere((z) => z.delay <= 0);
  }
}
