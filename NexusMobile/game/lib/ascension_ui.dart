import 'dart:math' as math;
import 'package:material_ui/material_ui.dart';
import 'run.dart';
import 'arena.dart';
import 'package:flame/game.dart';

const artRoot = 'assets/images/ascension';
const powerFiles = [
  'bola_sombra',
  'garra_umbria',
  'hipnosis',
  'agujero_dimensional',
  'pulso_umbrio',
  'dash_fantasmal',
  'nexus_rage',
];
const rarityFiles = [
  'comun',
  'poco_comun',
  'rara',
  'epica',
  'legendaria',
  'mitica',
];

Widget pixelImage(String path, {double? size}) => Image.asset(
  '$artRoot/$path.png',
  width: size,
  height: size,
  filterQuality: FilterQuality.none,
  excludeFromSemantics: true,
);

class RelicFrame extends StatelessWidget {
  const RelicFrame(this.art, this.child, {super.key});
  final String art;
  final Widget child;
  @override
  Widget build(BuildContext context) => DecoratedBox(
    decoration: BoxDecoration(
      image: DecorationImage(
        image: AssetImage('$artRoot/ui/$art.png'),
        fit: BoxFit.fill,
        centerSlice: const Rect.fromLTRB(14, 14, 82, 82),
        filterQuality: FilterQuality.none,
      ),
    ),
    child: child,
  );
}

class Vista extends StatefulWidget {
  const Vista({
    super.key,
    required this.builder,
    this.seconds = 16,
    this.motion = true,
  });
  final Widget Function(double) builder;
  final int seconds;
  final bool motion;
  @override
  State<Vista> createState() => _VistaState();
}

class _VistaState extends State<Vista> with SingleTickerProviderStateMixin {
  late final controller = AnimationController(
    vsync: this,
    duration: Duration(seconds: widget.seconds),
  );
  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    sync();
  }

  @override
  void didUpdateWidget(Vista old) {
    super.didUpdateWidget(old);
    sync();
  }

  void sync() {
    if (widget.motion && !MediaQuery.disableAnimationsOf(context)) {
      if (!controller.isAnimating) controller.repeat();
    } else {
      controller.stop();
    }
  }

  @override
  void dispose() {
    controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => AnimatedBuilder(
    animation: controller,
    builder: (c, w) => widget.builder(controller.value),
  );
}

class AscensionBackdrop extends StatelessWidget {
  const AscensionBackdrop({super.key, this.motion = true});
  final bool motion;
  @override
  Widget build(BuildContext context) => ClipRect(
    child: Stack(
      fit: StackFit.expand,
      children: [
        for (final (i, name) in [
          'cielo',
          'montanas_2',
          'montanas_1',
          'bosque_2',
          'ruinas',
          'bosque_1',
        ].indexed)
          AnimatedScenery(name, i, motion),
        IgnorePointer(
          child: Vista(
            motion: motion,
            builder: (v) => CustomPaint(painter: _Motes(v)),
          ),
        ),
      ],
    ),
  );
}

class AnimatedScenery extends StatelessWidget {
  const AnimatedScenery(this.name, this.depth, this.motion, {super.key});
  final String name;
  final int depth;
  final bool motion;
  @override
  Widget build(BuildContext context) {
    final image = Image.asset(
      '$artRoot/backgrounds/menu_$name.png',
      fit: BoxFit.cover,
      filterQuality: FilterQuality.none,
      excludeFromSemantics: true,
    );
    return Vista(
      motion: motion,
      builder: (t) => Transform.scale(
        scale: 1.04,
        child: Transform.translate(
          offset: Offset(math.sin(2 * math.pi * t) * depth, 0),
          child: image,
        ),
      ),
    );
  }
}

class _Motes extends CustomPainter {
  _Motes(this.t);
  final double t;
  @override
  void paint(Canvas c, Size s) {
    for (int i = 0; i < 28; i++) {
      final a = t * 2 * math.pi + i * 1.8;
      final p = Offset(
        s.width * ((i * .618) % 1) + 9 * math.sin(a),
        s.height * (.36 + .59 * ((i * .414) % 1)) + 7 * math.cos(a),
      );
      final paint = Paint()
        ..color = Color.fromARGB(
          (115 + 85 * math.cos(a)).round(),
          242,
          206,
          135,
        );
      c.drawRect(
        Rect.fromCenter(center: p, width: i % 4 == 0 ? 3 : 1.6, height: 2),
        paint,
      );
    }
  }

  @override
  bool shouldRepaint(_Motes old) => old.t != t;
}

class PowerPreview extends StatelessWidget {
  const PowerPreview(this.id, {super.key, this.variant = '', this.size = 100});
  final int id;
  final String variant;
  final double size;
  @override
  Widget build(BuildContext context) {
    final sheet = Image.asset(
      '$artRoot/powers/${powerFiles[id]}$variant.png',
      width: size * 16,
      height: size,
      filterQuality: FilterQuality.none,
      excludeFromSemantics: true,
    );
    return Vista(
      seconds: 1,
      builder: (t) => SizedBox.square(
        dimension: size,
        child: ClipRect(
          child: OverflowBox(
            alignment: Alignment(-1 + 2 * (t * 16).floor() / 15, 0),
            minWidth: size * 16,
            maxWidth: size * 16,
            minHeight: size,
            maxHeight: size,
            child: sheet,
          ),
        ),
      ),
    );
  }
}

class ArsenalView extends StatefulWidget {
  const ArsenalView(
    this.equipped,
    this.equip,
    this.ranks,
    this.binding, {
    super.key,
  });
  final int equipped;
  final ValueChanged<int> equip;
  final List<int> ranks;
  final String binding;
  @override
  State<ArsenalView> createState() => _ArsenalState();
}

class _ArsenalState extends State<ArsenalView> {
  late int id = widget.equipped + 1;
  int tier = 0;
  @override
  Widget build(BuildContext context) {
    final levels = List<int>.generate(
      upgrades.length,
      (i) => i < widget.ranks.length ? widget.ranks[i] : 0,
    );
    levels[skillOffset + id] = [0, 2, 5][tier];
    final info = describePower(id, levels);
    return Column(
      children: [
        Wrap(
          alignment: WrapAlignment.center,
          children: [
            for (int i = 0; i < 7; i++)
              Semantics(
                button: true,
                label: skillNames[i],
                child: InkWell(
                  onTap: () => setState(() => id = i),
                  child: SizedBox(
                    width: 138,
                    height: 108,
                    child: RelicFrame(
                      'panel_${i == id ? 'epica_selected' : 'rara_normal'}',
                      Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          pixelImage('icons/${powerFiles[i]}', size: 48),
                          Text(skillNames[i], textAlign: TextAlign.center),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
          ],
        ),
        const SizedBox(height: 12),
        RelicFrame(
          'panel_epica_normal',
          Padding(
            padding: const EdgeInsets.all(24),
            child: Row(
              children: [
                PowerPreview(
                  id,
                  variant: ['', '_avanzado', '_evolucion'][tier],
                ),
                const SizedBox(width: 15),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        skillNames[id],
                        style: Theme.of(context).textTheme.headlineSmall,
                      ),
                      Text(skillDescriptions[id]),
                      Text(
                        'Daño ${info.damage.round()}   ·   Alcance ${info.reach.round()}   ·   Recarga ${info.cooldown.toStringAsFixed(1)} s',
                      ),
                      Text(
                        'Duración ${info.duration.toStringAsFixed(1)} s   ·   Nivel ${levels[skillOffset + id] + 1}/6',
                      ),
                      Text(
                        'Evolución · ${skillFinals[id]}',
                        style: const TextStyle(color: Color(0xffebc16a)),
                      ),
                      if (id >= 1 && id <= 3)
                        TextButton(
                          onPressed: widget.equipped == id - 1
                              ? null
                              : () => widget.equip(id - 1),
                          child: Text(
                            widget.equipped == id - 1
                                ? 'Equipado · ${widget.binding}'
                                : 'Equipar · ${widget.binding}',
                          ),
                        ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
        Wrap(
          alignment: WrapAlignment.center,
          children: [
            for (int n = 0; n < 3; n++)
              ChoiceChip(
                label: Text(['Base', 'Avanzado', 'Evolución'][n]),
                selected: tier == n,
                onSelected: (_) => setState(() => tier = n),
              ),
          ],
        ),
        if (!MediaQuery.disableAnimationsOf(context))
          SizedBox(
            height: 180,
            child: ClipRect(
              child: GameWidget.controlled(
                key: ValueKey((id, tier)),
                gameFactory: () => _TrainingDemo(id, levels),
              ),
            ),
          ),
      ],
    );
  }
}

class _TrainingDemo extends Arena {
  _TrainingDemo(this.power, List<int> levels)
    : super(Run(0, 3, 1, levels, seed: 17), {
        'quality': 0,
        'numbers': 1,
        'fps': 0,
      }, () {}) {
    run.stats.setAll(0, levels);
    run.foes.clear();
    run.drops.clear();
    run.special = power.clamp(1, 3) - 1;
    run.spawnTime = 10000;
    run.nextEvent = 10000;
  }
  final int power;
  double next = 0;
  @override
  void update(double dt) {
    if (artLoaded && run.elapsed >= next) {
      run.player = const Offset(792, 600);
      run.direction = const Offset(1, 0);
      run.foes.clear();
      run.drops.clear();
      run.foes.add(Unit(run.player + const Offset(63, 0), 0, 250, 250));
      run.fireTime = power == 0 ? 0 : 100;
      run.cooldown.fillRange(0, 4, 0);
      if (power != 0) {
        run.cast(
          power < 4
              ? 1
              : power == 4
              ? 2
              : power == 5
              ? 0
              : 3,
        );
      }
      next = run.elapsed + 3.5;
    }
    super.update(dt);
    run.notes.clear();
  }
}

class HeroDais extends StatelessWidget {
  const HeroDais(this.sprite, this.size, this.motion, {super.key});
  final Widget sprite;
  final double size;
  final bool motion;
  @override
  Widget build(BuildContext context) => SizedBox(
    width: size * 1.55,
    height: size * 1.5,
    child: Vista(
      motion: motion,
      seconds: 5,
      builder: (v) {
        final angle = v * math.pi * 2;
        return Stack(
          alignment: Alignment.center,
          children: [
            Positioned.fill(child: CustomPaint(painter: _DaisPainter(angle))),
            Transform.translate(
              // The sprite sheet has extra transparent space on the left.
              offset: Offset(-size * .19, -size * .025 + math.sin(angle) * 3),
              child: sprite,
            ),
          ],
        );
      },
    ),
  );
}

class _DaisPainter extends CustomPainter {
  _DaisPainter(this.angle);
  final double angle;
  @override
  void paint(Canvas c, Size size) {
    final center = Offset(size.width * .5, size.height * .82);
    final unit = size.width * .43;
    final brush = Paint();
    final bounds = Rect.fromCenter(
      center: center,
      width: unit * 2,
      height: unit * .47,
    );
    c.drawOval(
      bounds.shift(Offset(0, unit * .12)),
      brush..color = const Color(0xff211b30),
    );
    c.drawOval(
      bounds.shift(Offset(0, unit * .065)),
      brush..color = const Color(0xff594260),
    );
    c.drawOval(bounds, brush..color = const Color(0xff38283f));
    brush.style = PaintingStyle.stroke;
    brush.strokeWidth = 2;
    c.drawOval(bounds.deflate(3), brush..color = const Color(0xffbb80f0));
    for (int i = 0; i < 3; i++) {
      final ring = Rect.fromCenter(
        center: center.translate(0, -unit * .46),
        width: unit * (1.5 + i * .13),
        height: unit * (1.5 + i * .13),
      );
      for (int a = 0; a < 4; a++) {
        c.drawArc(
          ring,
          angle * (i.isEven ? 1 : -1) + a * math.pi / 2,
          1.05,
          false,
          brush..color = Color.fromARGB(100 - i * 18, 195, 113, 247),
        );
      }
    }
  }

  @override
  bool shouldRepaint(_DaisPainter old) => angle != old.angle;
}

const pixelFont = 'Jersey 10';

class CombatMinimap extends StatelessWidget {
  const CombatMinimap({super.key, required this.run, required this.width});
  final Run run;
  final double width;

  @override
  Widget build(BuildContext context) => IgnorePointer(
    child: Semantics(
      label: 'Minimapa. Gengar en verde, enemigos en rosa, guardián en dorado.',
      child: DecoratedBox(
        decoration: BoxDecoration(
          color: const Color(0xee100d1d),
          border: Border.all(color: const Color(0xff8865b5)),
        ),
        child: Padding(
          padding: const EdgeInsets.all(4),
          child: SizedBox(
            width: width,
            height: width * (1 / Run.extent.aspectRatio) - 10,
            child: CustomPaint(painter: _MinimapPainter(run)),
          ),
        ),
      ),
    ),
  );
}

class _MinimapPainter extends CustomPainter {
  _MinimapPainter(this.run);
  final Run run;

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint();
    final dx = size.width / Run.extent.width;
    final dy = size.height / Run.extent.height;
    Offset project(Offset world) => Offset(world.dx * dx, world.dy * dy);

    paint.color = const Color(0xff241c38);
    canvas.drawRect(Offset.zero & size, paint);
    paint.color = const Color(0xff45365d);
    canvas.save();
    canvas.scale(dx, dy);
    canvas.drawPath(run.obstacleOutline, paint);
    canvas.restore();
    paint.color = const Color(0xff9d78ff);
    canvas.drawCircle(project(run.portal), 2.5, paint);
    for (final enemy in run.foes) {
      if (enemy.hp <= 0) continue;
      paint.color = enemy.isBoss
          ? const Color(0xffffd383)
          : const Color(0xffff6e98);
      canvas.drawCircle(project(enemy.p), enemy.isBoss ? 3.5 : 1.45, paint);
    }
    paint.color = const Color(0xffa6ffdb);
    final player = project(run.player);
    canvas.drawRect(
      Rect.fromCenter(center: player, width: 5, height: 5),
      paint,
    );
  }

  @override
  bool shouldRepaint(_MinimapPainter oldDelegate) => true;
}

class CombatControls extends StatelessWidget {
  const CombatControls({
    super.key,
    required this.run,
    required this.size,
    required this.mirrored,
    required this.bindings,
    required this.onCast,
  });

  final Run run;
  final double size;
  final bool mirrored;
  final List<String> bindings;
  final ValueChanged<int> onCast;

  @override
  Widget build(BuildContext context) => SizedBox(
    width: size * 3.25,
    height: size * 2.3,
    child: Stack(
      children: [
        for (final (index, position) in const [
          Offset(0, 1.27),
          Offset(.77, .30),
          Offset(1.83, 0),
          Offset(2.0, 1.04),
        ].indexed)
          Positioned(
            left: mirrored ? null : position.dx * size,
            right: mirrored ? position.dx * size : null,
            top: position.dy * size,
            child: _power(index),
          ),
      ],
    ),
  );

  Widget _power(int index) {
    final ultimate = index == 3;
    final cooldown = run.cooldown[index];
    final charging = ultimate && run.energy < 100 && run.mode != 3;
    final locked = cooldown > 0 || charging;
    final diameter = size * (ultimate ? 1.25 : 1);
    final accent = ultimate ? const Color(0xffffc875) : const Color(0xffc99cff);
    final icon = powerFiles[[5, run.special + 1, 4, 6][index]];
    return SizedBox.square(
      dimension: diameter,
      child: IconButton(
        tooltip: ['Dash', 'Especial', 'Pulso', 'Furia'][index],
        onPressed: locked ? null : () => onCast(index),
        style: IconButton.styleFrom(
          backgroundColor: const Color(0xf0211635),
          disabledBackgroundColor: const Color(0xee160f25),
          foregroundColor: accent,
          side: BorderSide(
            color: locked ? accent.withAlpha(120) : accent,
            width: ultimate ? 2.5 : 1.5,
          ),
          padding: EdgeInsets.zero,
        ),
        icon: Stack(
          alignment: Alignment.center,
          children: [
            Opacity(
              opacity: locked ? .35 : 1,
              child: pixelImage('icons/$icon', size: diameter * .65),
            ),
            if (locked)
              Text(
                cooldown > 0
                    ? '${cooldown.ceil()} s'
                    : '${run.energy.floor()}%',
                style: const TextStyle(
                  fontFamily: pixelFont,
                  fontSize: 21,
                  color: Colors.white,
                  shadows: [Shadow(color: Colors.black, blurRadius: 3)],
                ),
              ),
            if (!locked)
              Positioned(
                bottom: 0,
                child: ColoredBox(
                  color: const Color(0xff201534),
                  child: Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 3),
                    child: Text(
                      bindings[index],
                      style: TextStyle(
                        fontFamily: pixelFont,
                        fontSize: 15,
                        color: accent,
                      ),
                    ),
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }
}
