import 'dart:async';
import 'dart:math';
import 'package:flame/game.dart';
import 'ascension_ui.dart';
import 'bindings.dart';
import 'soundscape.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'arena.dart';
import 'ascension_art.dart' show skinNames, skinFile, skinColumns;
import 'run.dart';
import 'profile.dart';

const gold = Color(0xffebc16a),
    violet = Color(0xffc990ff),
    mint = Color(0xff75d6b2),
    ink = Color(0xff171222);
String clock(double seconds) =>
    '${seconds ~/ 60}:${(seconds.toInt() % 60).toString().padLeft(2, '0')}';
Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await SystemChrome.setPreferredOrientations([
    DeviceOrientation.landscapeLeft,
    DeviceOrientation.landscapeRight,
  ]);
  runApp(
    MaterialApp(
      debugShowCheckedModeBanner: false,
      title: 'NEXUS: Ghost Survivor',
      theme: ThemeData.dark(useMaterial3: true).copyWith(
        scaffoldBackgroundColor: ink,
        colorScheme: ColorScheme.fromSeed(
          seedColor: violet,
          brightness: Brightness.dark,
        ),
      ),
      home: GameHome(await Profile.read()),
    ),
  );
}

class GameHome extends StatefulWidget {
  const GameHome(this.profile, {super.key});
  final Profile profile;
  @override
  State<GameHome> createState() => _Home();
}

class _Home extends State<GameHome> with WidgetsBindingObserver {
  Profile get p => widget.profile;
  Map<String, double> get opts => p.options;
  String page = 'Inicio';
  int world = 0, mode = 0, face = 0, previewSkin = 0;
  Arena? arena;
  Run? run;
  bool banked = false, interacted = false;
  final pressed = <LogicalKeyboardKey>{};
  final stick = ValueNotifier(Offset.zero);
  Offset joystickOrigin = Offset.zero;
  int? joystickPointer;
  final focus = FocusNode();
  final audio = Soundscape();
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    HardwareKeyboard.instance.addHandler(key);
  }

  @override
  void dispose() {
    HardwareKeyboard.instance.removeHandler(key);
    WidgetsBinding.instance.removeObserver(this);
    focus.dispose();
    stick.dispose();
    audio.dispose();
    super.dispose();
  }

  void music(int track) => audio.enter(track, opts);
  void sound(String name) => audio.cue(name, opts);
  void click() {
    if (!interacted) {
      interacted = true;
      music(0);
    }
    sound('click');
  }

  void show(String next) {
    click();
    setState(() {
      if (next == 'Apariencias') previewSkin = equippedSkin;
      page = next;
    });
  }

  void start() {
    click();
    final r =
        Run(
            mode == 2 ? 0 : world,
            mode,
            p.open,
            p.ranks,
            difficulty: opts['difficulty']!.round(),
          )
          ..special = p.selectedPower
          ..autoAim = opts['aim'] == 1;
    banked = false;
    stick.value = Offset.zero;
    joystickPointer = null;
    pressed.clear();
    setState(() {
      run = r;
      arena = Arena(r, opts, refresh);
      page = 'Partida';
    });
    music(mode == 2 ? 7 : world + 1);
  }

  void refresh() {
    if (!mounted || run == null) return;
    final r = run!;
    for (final n in r.notes) {
      if (n == 'boss') {
        music(7);
      } else if (n == 'biome_music') {
        music(r.world + 1);
      } else {
        sound(n);
        if (n == 'player_hurt' && opts['haptic'] == 1) {
          unawaited(
            const MethodChannel(
              'nexus/haptics',
            ).invokeMethod<void>('impact').catchError((_) {}),
          );
        }
      }
    }
    r.notes.clear();
    if ((r.phase == Phase.defeat || r.phase == Phase.victory) && !banked) {
      settle();
      sound(r.phase == Phase.victory ? 'win' : 'lose');
      music(-1);
    }
    setState(() {});
  }

  void settle() {
    if (banked || run == null) return;
    banked = true;
    final r = run!;
    if (r.mode == 3) return;
    p.runs++;
    p.coins += r.coins;
    p.crystals += r.crystals;
    p.kills += r.kills;
    p.record = max(p.record, r.kills * 25 + r.elapsed.toInt() + r.coins * 5);
    if (r.phase == Phase.victory) {
      p.wins++;
      if (r.mode == 0) p.open = max(p.open, min(6, r.world + 2));
    }
    p.save();
  }

  void leave() {
    settle();
    setState(() {
      page = 'Inicio';
      arena = null;
      run = null;
    });
    music(0);
  }

  void pause() {
    final r = run;
    if (r == null) return;
    if (r.phase == Phase.playing || r.phase == Phase.paused) {
      setState(() {
        r.phase = r.phase == Phase.playing ? Phase.paused : Phase.playing;
        r.input = Offset.zero;
        stick.value = Offset.zero;
        joystickPointer = null;
        pressed.clear();
      });
      music(
        r.phase == Phase.paused
            ? -1
            : r.guardian != null
            ? 7
            : r.world + 1,
      );
    }
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state != AppLifecycleState.resumed && run?.phase == Phase.playing) {
      pause();
    }
  }

  bool key(KeyEvent event) {
    final r = run;
    if (r == null) return false;
    final kb = HardwareKeyboard.instance;
    final k = event.logicalKey;
    final action = p.bindings.action(k);
    if (event is KeyUpEvent) pressed.remove(k);
    if (action == null ||
        kb.isMetaPressed ||
        kb.isControlPressed ||
        kb.isAltPressed) {
      return false;
    }
    if (event is KeyDownEvent) {
      if (action == 8) {
        pause();
        return true;
      }
      if (r.phase != Phase.playing) return false;
      pressed.add(k);
      if (action >= 4) {
        r.cast(action - 4);
        refresh();
      }
    }
    final held = pressed.map(p.bindings.action).toSet();
    double axis(int pos, int neg) =>
        (held.contains(pos) ? 1.0 : 0) - (held.contains(neg) ? 1.0 : 0);
    if (r.phase == Phase.playing) r.input = Offset(axis(3, 2), axis(1, 0));
    return true;
  }

  Widget btn(String label, VoidCallback? fn, {bool major = false}) => Padding(
    padding: const EdgeInsets.all(3),
    child: TextButton(
      onPressed: fn,
      style: ButtonStyle(
        shape: const WidgetStatePropertyAll(
          BeveledRectangleBorder(
            borderRadius: BorderRadius.all(Radius.circular(6)),
          ),
        ),
        minimumSize: WidgetStatePropertyAll(Size(78, major ? 52 : 40)),
        padding: const WidgetStatePropertyAll(
          EdgeInsets.symmetric(horizontal: 14, vertical: 6),
        ),
        backgroundColor: WidgetStateProperty.resolveWith((states) {
          if (states.contains(WidgetState.disabled))
            return const Color(0xff191624);
          if (states.contains(WidgetState.pressed))
            return const Color(0xff512f87);
          return Color(major ? 0xff663cb1 : 0xff211a35);
        }),
        side: WidgetStateProperty.resolveWith(
          (states) => BorderSide(
            width: major ? 2 : 1,
            color: states.contains(WidgetState.disabled)
                ? const Color(0xff493c57)
                : major ||
                      states.contains(WidgetState.hovered) ||
                      states.contains(WidgetState.focused)
                ? violet
                : const Color(0xff7856a2),
          ),
        ),
        foregroundColor: const WidgetStatePropertyAll(Color(0xfff7edff)),
        textStyle: WidgetStatePropertyAll(
          TextStyle(
            fontFamily: pixelFont,
            fontSize: major ? 30 : 22,
            height: 1,
          ),
        ),
      ),
      child: Text(label, textAlign: TextAlign.center),
    ),
  );
  Widget title(String s, {double size = 25, Color color = Colors.white}) =>
      Text(
        s,
        style: TextStyle(
          fontFamily: pixelFont,
          fontSize: size,
          fontWeight: FontWeight.w900,
          height: 1.05,
          letterSpacing: -.6,
          color: color,
        ),
      );
  int get equippedSkin => opts['skin']!.round().clamp(0, skinNames.length - 1);

  Widget portrait(int cell, double size, {int? skin}) {
    final selected = skin ?? equippedSkin;
    final columns = skinColumns(selected);
    final frame = selected == 0
        ? cell
        : const [0, 4, 8, 13, 3, 12, 14, 15, 10][cell];
    final sheetSize = size * columns;
    return SizedBox(
      width: size,
      height: size,
      child: ClipRect(
        child: OverflowBox(
          maxHeight: sheetSize,
          maxWidth: sheetSize,
          alignment: Alignment(
            -1 + 2 * (frame % columns) / (columns - 1),
            -1 + 2 * (frame ~/ columns) / (columns - 1),
          ),
          child: Image.asset(
            'assets/images/${skinFile(selected)}',
            width: sheetSize,
            height: sheetSize,
            filterQuality: FilterQuality.none,
          ),
        ),
      ),
    );
  }

  Widget panel(Widget child) => DecoratedBox(
    decoration: BoxDecoration(
      color: ink.withAlpha(232),
      border: Border.all(color: const Color(0xff6d527b)),
      borderRadius: BorderRadius.circular(8),
    ),
    child: Padding(
      padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 7),
      child: child,
    ),
  );
  Widget get menu => LayoutBuilder(
    builder: (context, b) {
      final small = b.maxHeight < 440 || b.maxWidth < 700;
      return Stack(
        children: [
          Positioned.fill(
            child: AscensionBackdrop(
              motion: opts['motion'] == 1 && opts['comfort'] == 0,
            ),
          ),
          const Positioned.fill(
            child: DecoratedBox(
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  colors: [
                    Color(0xdc0c0819),
                    Color(0x660b0819),
                    Color(0x140d0819),
                  ],
                ),
              ),
            ),
          ),
          Center(
            child: SingleChildScrollView(
              padding: const EdgeInsets.symmetric(horizontal: 22, vertical: 8),
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 1040),
                child: Row(
                  children: [
                    Expanded(
                      flex: 3,
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'N E X U S   /   A S C E N S I O N',
                            style: TextStyle(
                              color: mint,
                              fontSize: small ? 11 : 15,
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                          const SizedBox(height: 9),
                          Text(
                            'GHOST\nSURVIVOR',
                            style: TextStyle(
                              fontFamily: pixelFont,
                              fontSize: small ? 45 : 78,
                              height: .94,
                              fontWeight: FontWeight.w900,
                              letterSpacing: 0,
                              shadows: const [
                                Shadow(
                                  color: Color(0xff64378e),
                                  offset: Offset(3, 4),
                                ),
                                Shadow(
                                  color: Color(0xff271638),
                                  offset: Offset(6, 7),
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(height: 8),
                          const Text(
                            'Despierta en el Bosque de las Sombras.',
                            style: TextStyle(
                              color: Color(0xffdfcddb),
                              fontStyle: FontStyle.italic,
                            ),
                          ),
                          const SizedBox(height: 12),
                          SizedBox(
                            width: 220,
                            child: btn(
                              'JUGAR',
                              () => show('Expedición'),
                              major: true,
                            ),
                          ),
                          const SizedBox(height: 10),
                          Wrap(
                            spacing: 3,
                            runSpacing: 3,
                            children: [
                              btn('Mundos', () => show('Expedición')),
                              btn('Arsenal', () => show('Arsenal')),
                              btn('Mejoras', () => show('Mejoras')),
                              btn('Apariencias', () => show('Apariencias')),
                              btn('Historial', () => show('Historial')),
                              btn('Logros', () => show('Logros')),
                              btn('Ajustes', () => show('Ajustes')),
                              btn('Guía', () => show('Guía')),
                              btn('Créditos', () => show('Créditos')),
                            ],
                          ),
                        ],
                      ),
                    ),
                    Expanded(
                      flex: 2,
                      child: Column(
                        children: [
                          GestureDetector(
                            onTap: () {
                              click();
                              setState(() => face = (face + 1) % 9);
                            },
                            child: TweenAnimationBuilder<double>(
                              key: ValueKey(face),
                              tween: Tween(begin: .92, end: 1),
                              duration: const Duration(milliseconds: 330),
                              builder: (c, v, w) =>
                                  Transform.scale(scale: v, child: w),
                              child: HeroDais(
                                portrait(face, small ? 108 : 180),
                                small ? 108 : 180,
                                opts['motion'] == 1 && opts['comfort'] == 0,
                              ),
                            ),
                          ),
                          panel(
                            Wrap(
                              alignment: WrapAlignment.center,
                              crossAxisAlignment: WrapCrossAlignment.center,
                              spacing: 5,
                              children: [
                                pixelImage('icons/cristal_xp', size: 19),
                                Text('${p.crystals}'),
                                pixelImage('icons/moneda', size: 19),
                                Text('${p.coins}'),
                                Text(
                                  '  Récord ${p.record}',
                                  style: const TextStyle(color: gold),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ],
      );
    },
  );
  Widget subpage() {
    final children = <Widget>[];
    switch (page) {
      case 'Expedición':
        children.addAll([
          Wrap(
            children: List.generate(
              4,
              (i) => btn(
                modes[i],
                () => setState(() => mode = i),
                major: i == mode,
              ),
            ),
          ),
          Text(
            [
              'Sobrevive a las oleadas y derrota al guardián.',
              'Resiste oleadas cada vez más densas.',
              'Enfrenta a los guardianes de los mundos abiertos.',
              'Ensaya los poderes sin perder vida ni gastar monedas.',
            ][mode],
          ),
          if (mode != 2)
            Wrap(
              children: List.generate(
                6,
                (i) => SizedBox(
                  width: 210,
                  height: 104,
                  child: RelicFrame(
                    'panel_${i == world ? 'epica_selected' : 'comun_normal'}',
                    TextButton(
                      onPressed: i < p.open
                          ? () => setState(() => world = i)
                          : null,
                      child: Row(
                        children: [
                          Opacity(
                            opacity: i < p.open ? 1 : .45,
                            child: pixelImage(
                              'icons/${['guardian_bosque', 'rey_muertos', 'caballero_sombras', 'coloso_cristal', 'senor_abismo', 'emperador_vacio'][i]}',
                              size: 50,
                            ),
                          ),
                          const SizedBox(width: 6),
                          Expanded(
                            child: Text(
                              '${i < p.open ? 'Mundo' : 'Bloqueado'} ${i + 1}\n${worlds[i]}',
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
            ),
          Text('Guardián · ${guardians[mode == 2 ? 0 : world]}'),
          Wrap(
            children: List.generate(
              3,
              (i) => btn(difficulties[i], () {
                setState(() => opts['difficulty'] = i.toDouble());
                p.save();
              }, major: opts['difficulty'] == i),
            ),
          ),
          btn('Entrar en la dimensión', start, major: true),
        ]);
      case 'Arsenal':
        children.add(
          ArsenalView(
            p.selectedPower,
            (v) {
              click();
              setState(() => p.selectedPower = v);
              p.save();
            },
            p.ranks,
            p.bindings.label(5),
          ),
        );
      case 'Mejoras':
        children.add(Text('Saldo · ${p.coins} monedas'));
        for (int i = 0; i < 9; i++) {
          final price = (p.ranks[i] + 1) * 42;
          children.add(
            btn(
              '${upgrades[i]}  ${p.ranks[i]}/5   ·   ${descriptions[i]}   ·   ◉ $price',
              p.ranks[i] < 5 && p.coins >= price
                  ? () {
                      setState(() {
                        p.coins -= price;
                        p.ranks[i]++;
                      });
                      p.save();
                    }
                  : null,
            ),
          );
        }
      case 'Apariencias':
        children.addAll([
          portrait(0, 90, skin: previewSkin),
          Wrap(
            children: List.generate(
              skinNames.length,
              (i) => btn(
                skinNames[i],
                () => setState(() => previewSkin = i),
                major: previewSkin == i,
              ),
            ),
          ),
          btn(
            previewSkin == equippedSkin
                ? 'Equipada'
                : p.skins.contains(previewSkin)
                ? 'Equipar ${skinNames[previewSkin]}'
                : 'Desbloquear · ◉ ${50 * previewSkin}',
            previewSkin != equippedSkin &&
                    (p.skins.contains(previewSkin) ||
                        p.coins >= 50 * previewSkin)
                ? () {
                    setState(() {
                      if (!p.skins.contains(previewSkin)) {
                        p.coins -= 50 * previewSkin;
                        p.skins.add(previewSkin);
                      }
                      opts['skin'] = previewSkin.toDouble();
                    });
                    p.save();
                  }
                : null,
          ),
          Text('Equipada · ${skinNames[equippedSkin]}'),
        ]);
      case 'Historial':
        children.addAll([
          title('${p.record} puntos', color: gold),
          Text(
            '${p.runs} partidas   ·   ${p.kills} bajas   ·   ${p.wins} victorias',
          ),
        ]);
      case 'Logros':
        children.addAll([
          Text(
            'Logros\n${p.kills >= 1 ? '◆' : '◇'} Primera sombra · elimina un enemigo\n${p.kills >= 100 ? '◆' : '◇'} Cazador · 100 bajas\n${p.wins > 0 ? '◆' : '◇'} Guardián caído · gana una partida\n${p.open == 6 ? '◆' : '◇'} Viajero dimensional · abre seis mundos',
          ),
        ]);
      case 'Controles':
        children.add(
          BindingsView(
            bindings: p.bindings,
            onChanged: () {
              setState(() {});
              p.save();
            },
          ),
        );
      case 'Ajustes':
        children.add(btn('Configurar teclado', () => show('Controles')));
        children.add(
          Wrap(
            children: List.generate(
              4,
              (i) => btn(['Baja', 'Media', 'Alta', 'Ultra'][i], () {
                setState(() => opts['quality'] = i.toDouble());
                p.save();
              }, major: opts['quality'] == i),
            ),
          ),
        );
        for (final e in {
          'master': 'Volumen general',
          'music': 'Música',
          'sound': 'Efectos',
          'ambient': 'Ambiente',
          'particles': 'Partículas',
          'glow': 'Resplandor',
          'fog': 'Niebla',
          'lighting': 'Iluminación',
          'brightness': 'Brillo',
          'alpha': 'Opacidad táctil',
          'buttons': 'Tamaño de botones',
          'stick': 'Tamaño del joystick',
        }.entries) {
          children.add(
            Row(
              children: [
                SizedBox(width: 140, child: Text(e.value)),
                Expanded(
                  child: Slider(
                    value: opts[e.key]!,
                    onChanged: (v) => setState(() => opts[e.key] = v),
                    onChangeEnd: (v) {
                      p.save();
                      if (['music', 'master', 'ambient'].contains(e.key)) {
                        music(0);
                      }
                    },
                  ),
                ),
              ],
            ),
          );
        }
        for (final e in {
          'comfort': 'Reducir movimiento',
          'motion': 'Animaciones ambientales',
          'smooth': 'Cámara suave',
          'shadows': 'Sombras',
          'numbers': 'Indicador de impacto',
          'fps': 'Hasta 60 FPS',
          'left': 'Controles para zurdos',
          'haptic': 'Vibración',
          'dynamic': 'Joystick dinámico',
          'aim': 'Apuntado automático',
        }.entries) {
          children.add(
            SwitchListTile(
              title: Text(e.value),
              value: opts[e.key] == 1,
              onChanged: (v) {
                setState(() => opts[e.key] = v ? 1 : 0);
                p.save();
              },
            ),
          );
        }
      case 'Guía':
        children.addAll([
          const Text(
            'Muévete con WASD, flechas o el joystick. Acércate a los cristales para subir de nivel. Los cofres dorados restauran vida y dan monedas. Los portales te transportan a un escondite.',
          ),
          const Text(
            'Espacio · Dash invulnerable     Q · Poder equipado\nE · Pulso de área     R · Furia al cargar 100 %     Escape · Pausa\nSal de las marcas carmesí antes del impacto del jefe.',
          ),
          btn(p.tutorial ? 'Volver al menú' : 'Entendido', () {
            p.tutorial = true;
            p.save();
            show('Inicio');
          }),
        ]);
      case 'Créditos':
        children.add(
          const Text(
            'NEXUS Arcade · Ghost Survivor 3.0 — Ascension\nCreado por Sebastian Bedoya Valencia\nProgramación en Dart y Flame. Escenarios, guardianes y banda sonora creados para esta edición. Gengar y Pokémon pertenecen a sus titulares. Proyecto independiente.',
          ),
        );
    }
    return Center(
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 760),
        child: ListView(
          padding: const EdgeInsets.all(20),
          children: [
            Row(
              children: [
                btn('‹ Menú', () => show('Inicio')),
                const SizedBox(width: 12),
                title(page),
              ],
            ),
            const Divider(color: Color(0xff754d93)),
            ...children.map(
              (w) => Padding(
                padding: const EdgeInsets.symmetric(vertical: 4),
                child: w,
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget bar(double value, Color color) {
    final kind = color == gold
        ? 'rage'
        : color == violet
        ? 'exp'
        : color == Colors.redAccent
        ? 'boss'
        : 'vida';
    Widget layer(String name) => Image.asset(
      '$artRoot/ui/barra_${kind}_$name.png',
      fit: BoxFit.fill,
      filterQuality: FilterQuality.none,
      excludeFromSemantics: true,
    );
    return SizedBox(
      height: 9,
      child: Stack(
        fit: StackFit.expand,
        children: [
          layer('base'),
          ClipRect(
            clipper: _MeterClip(value.clamp(0, 1)),
            child: layer('relleno'),
          ),
          if (kind == 'boss')
            for (final threshold in [.30, .64])
              Align(
                alignment: Alignment(threshold * 2 - 1, 0),
                child: Container(width: 1, height: 7, color: Colors.white70),
              ),
        ],
      ),
    );
  }

  Widget game() {
    final r = run!;
    final left = opts['left'] == 1;
    final j = 54 + opts['stick']! * 36;
    final viewport = MediaQuery.sizeOf(context);
    final insets = MediaQuery.paddingOf(context);
    final usableHeight = viewport.height - insets.vertical;
    final compact = usableHeight < 450;
    final requestedSize =
        ((compact ? 44.0 : 56.0) + opts['buttons']! * 14) * 1.5;
    final controlSize = min(requestedSize, usableHeight * .26);
    final waveText = TextStyle(fontSize: compact ? 11 : 12, height: 1.15);
    final mapSize = compact ? 85.0 : 128.0;
    final guardian = r.guardian;
    final moment = r.guardianMoment;
    final controls = CombatControls(
      run: r,
      size: controlSize,
      mirrored: left,
      bindings: List.generate(4, (index) => p.bindings.label(index + 4)),
      onCast: (index) {
        r.cast(index);
        refresh();
      },
    );
    void moveStick(Offset localPosition) {
      var displacement = localPosition - joystickOrigin;
      if (displacement.distance > j * .38) {
        displacement = displacement / displacement.distance * (j * .38);
      }
      r.input = displacement / (j * .38);
      stick.value = displacement;
    }

    void releaseStick(PointerEvent event) {
      if (event.pointer != joystickPointer) return;
      joystickPointer = null;
      r.input = Offset.zero;
      stick.value = Offset.zero;
    }

    final joy = Listener(
      behavior: HitTestBehavior.opaque,
      onPointerDown: (event) {
        if (joystickPointer != null || r.phase != Phase.playing) return;
        joystickPointer = event.pointer;
        joystickOrigin = opts['dynamic'] == 1
            ? event.localPosition
            : Offset(j / 2, j / 2);
        moveStick(event.localPosition);
      },
      onPointerMove: (event) {
        if (event.pointer == joystickPointer && r.phase == Phase.playing) {
          moveStick(event.localPosition);
        }
      },
      onPointerUp: releaseStick,
      onPointerCancel: releaseStick,
      child: Container(
        width: j,
        height: j,
        alignment: Alignment.center,
        decoration: BoxDecoration(
          shape: BoxShape.circle,
          color: ink.withAlpha(145),
          border: Border.all(color: violet),
        ),
        child: ValueListenableBuilder<Offset>(
          valueListenable: stick,
          builder: (context, offset, knob) =>
              Transform.translate(offset: offset, child: knob),
          child: Container(
            width: j * .4,
            height: j * .4,
            decoration: const BoxDecoration(
              shape: BoxShape.circle,
              color: Color(0xffab80d9),
            ),
          ),
        ),
      ),
    );
    return Stack(
      children: [
        Positioned.fill(child: GameWidget(game: arena!)),
        IgnorePointer(
          child: ColoredBox(
            color: Colors.black.withAlpha(
              ((1 - opts['brightness']!) * 75).toInt(),
            ),
            child: const SizedBox.expand(),
          ),
        ),
        Positioned.fill(
          child: SafeArea(
            child: Stack(
              children: [
                Positioned(
                  left: 10,
                  top: 14 + mapSize,
                  child: panel(
                    SizedBox(
                      width: 114,
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Nv. ${r.level}    ♥ ${r.hp.ceil()}/${r.maxHp.toInt()}',
                            style: const TextStyle(fontSize: 11),
                          ),
                          bar(r.hp / r.maxHp, const Color(0xffe34b60)),
                          const SizedBox(height: 3),
                          bar(r.xp / r.needed, violet),
                          const SizedBox(height: 3),
                          bar(r.energy / 100, gold),
                        ],
                      ),
                    ),
                  ),
                ),
                Positioned(
                  left: 10,
                  top: 8,
                  child: CombatMinimap(run: r, width: mapSize),
                ),
                Align(
                  alignment: Alignment.topCenter,
                  child: Padding(
                    padding: const EdgeInsets.only(top: 6),
                    child: panel(
                      Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text(
                            worlds[r.world].toUpperCase(),
                            style: const TextStyle(
                              fontFamily: pixelFont,
                              fontSize: 16,
                              letterSpacing: .5,
                              color: mint,
                            ),
                          ),
                          Text(
                            '${clock(r.elapsed)} · Oleada ${r.waveNumber}',
                            style: waveText,
                          ),
                          if (r.eventLabel.isNotEmpty)
                            Text(
                              r.eventLabel,
                              style: const TextStyle(color: gold),
                            ),
                          if (guardian != null)
                            SizedBox(
                              width: 140,
                              child: Column(
                                children: [
                                  Text(
                                    '${guardians[r.world]} · Fase ${guardian.bossPhase}/3',
                                    style: const TextStyle(
                                      fontSize: 11,
                                      color: gold,
                                    ),
                                  ),
                                  bar(
                                    guardian.hp / guardian.maxHp,
                                    Colors.redAccent,
                                  ),
                                ],
                              ),
                            ),
                        ],
                      ),
                    ),
                  ),
                ),
                Positioned(
                  top: 4,
                  right: 5,
                  child: Row(
                    children: [
                      Text(
                        '☠ ${r.kills}   ◉ ${r.coins}',
                        style: const TextStyle(fontSize: 12),
                      ),
                      IconButton(
                        tooltip: 'Pausa',
                        onPressed: pause,
                        icon: const Icon(Icons.pause_circle),
                      ),
                    ],
                  ),
                ),
                Positioned(
                  left: left ? null : 12,
                  right: left ? 12 : null,
                  bottom: 10,
                  child: Opacity(
                    opacity: .35 + .65 * opts['alpha']!,
                    child: joy,
                  ),
                ),
                Positioned(
                  right: left ? null : 8,
                  left: left ? 8 : null,
                  bottom: 10,
                  child: controls,
                ),
                if (moment != null && r.phase == Phase.playing)
                  Align(
                    alignment: Alignment(0, compact ? -.28 : -.38),
                    child: IgnorePointer(
                      child: Container(
                        margin: const EdgeInsets.symmetric(horizontal: 16),
                        padding: const EdgeInsets.symmetric(
                          horizontal: 18,
                          vertical: 9,
                        ),
                        decoration: BoxDecoration(
                          color: ink.withAlpha(235),
                          border: Border.symmetric(
                            horizontal: BorderSide(
                              color: Color(guardianColors[moment.world]),
                            ),
                          ),
                        ),
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Text(
                              switch (moment.beat) {
                                GuardianBeat.arrival => 'APARECE EL GUARDIÁN',
                                GuardianBeat.escalation =>
                                  'FASE ${guardian?.bossPhase ?? 2} / 3',
                                GuardianBeat.defeat => 'GUARDIÁN DERROTADO',
                              },
                              style: TextStyle(
                                color: Color(guardianColors[moment.world]),
                                fontFamily: pixelFont,
                                fontSize: compact ? 16 : 21,
                              ),
                            ),
                            Text(
                              guardians[moment.world],
                              style: const TextStyle(fontSize: 12),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                if (r.phase != Phase.playing)
                  Positioned.fill(
                    child: ColoredBox(
                      color: Colors.black.withAlpha(204),
                      child: Center(
                        child: SingleChildScrollView(
                          padding: const EdgeInsets.all(14),
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              title(
                                switch (r.phase) {
                                  Phase.level => 'SUBE DE NIVEL',
                                  Phase.victory => 'DIMENSIÓN CONQUISTADA',
                                  Phase.defeat => 'FIN DE LA PARTIDA',
                                  _ => 'PAUSA',
                                },
                                color: r.phase == Phase.victory ? gold : violet,
                              ),
                              const SizedBox(height: 8),
                              if (r.phase == Phase.level) ...[
                                const Text('Elige una mejora de poder'),
                                Wrap(
                                  alignment: WrapAlignment.center,
                                  children: r.offers
                                      .map(
                                        (i) => SizedBox(
                                          width: 185,
                                          child: RelicFrame(
                                            'panel_${rarityFiles[r.offerRarity(i)]}_normal',
                                            Padding(
                                              padding: const EdgeInsets.all(12),
                                              child: Column(
                                                children: [
                                                  pixelImage(
                                                    'icons/${powerFiles[r.offerPower(i)]}',
                                                    size: 42,
                                                  ),
                                                  Text(
                                                    rarityNames[r.offerRarity(
                                                      i,
                                                    )],
                                                    style: const TextStyle(
                                                      color: gold,
                                                    ),
                                                  ),
                                                  Text(
                                                    r.offerText(i),
                                                    textAlign: TextAlign.center,
                                                  ),
                                                  btn(upgrades[i], () {
                                                    r.choose(i);
                                                    refresh();
                                                  }),
                                                ],
                                              ),
                                            ),
                                          ),
                                        ),
                                      )
                                      .toList(),
                                ),
                              ] else if (r.phase == Phase.paused)
                                btn('Continuar', pause, major: true)
                              else ...[
                                Text(
                                  '${clock(r.elapsed)}   ·   Nv. ${r.level}   ·   ${r.kills} bajas   ·   ${r.dealt.round()} daño   ·   ◉ ${r.coins}',
                                ),
                                btn('Jugar de nuevo', start, major: true),
                              ],
                              if (r.phase != Phase.level)
                                btn('Volver al menú', leave),
                            ],
                          ),
                        ),
                      ),
                    ),
                  ),
              ],
            ),
          ),
        ),
      ],
    );
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    body: LayoutBuilder(
      builder: (context, bounds) {
        if (bounds.maxWidth < bounds.maxHeight && bounds.maxWidth < 700) {
          return SafeArea(
            child: Center(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  portrait(4, 120),
                  title('Gira tu dispositivo'),
                  const Text('Ghost Survivor se juega en horizontal.'),
                ],
              ),
            ),
          );
        }
        if (page == 'Partida') return game();
        return SafeArea(
          child: page == 'Inicio'
              ? menu
              : Stack(
                  fit: StackFit.expand,
                  children: [
                    AscensionBackdrop(motion: false),
                    ColoredBox(color: ink.withAlpha(195)),
                    subpage(),
                  ],
                ),
        );
      },
    ),
  );
}

class _MeterClip extends CustomClipper<Rect> {
  const _MeterClip(this.value);
  final double value;
  @override
  Rect getClip(Size size) =>
      Rect.fromLTWH(0, 0, size.width * value, size.height);
  @override
  bool shouldReclip(_MeterClip old) => value != old.value;
}
