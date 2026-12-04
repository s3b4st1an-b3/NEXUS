import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';

const bindingActions = [
  'Mover arriba',
  'Mover abajo',
  'Mover izquierda',
  'Mover derecha',
  'Dash fantasmal',
  'Poder especial',
  'Pulso Umbrío',
  'NEXUS RAGE',
  'Pausa',
];
typedef BindingSlot = ({int action, int column});

class Bindings {
  Bindings() : _keys = _defaults();
  factory Bindings.fromJson(dynamic data) {
    final result = Bindings();
    if (data is! List || data.length != 9) return result;
    final seen = <int>{};
    final parsed = <List<int?>>[];
    for (final row in data) {
      if (row is! List || row.length != 2) return result;
      final mapped = <int?>[];
      for (final id in row) {
        if (id == null) {
          mapped.add(null);
          continue;
        }
        if (id is! int || id <= 0 || id > 0x1fffffffffffff || !seen.add(id)) {
          return result;
        }
        mapped.add(id);
      }
      if (mapped.every((id) => id == null)) return result;
      parsed.add(mapped);
    }
    result._keys = parsed;
    return result;
  }
  List<List<int?>> _keys;
  static List<List<int?>> _defaults() {
    final keys = <List<LogicalKeyboardKey?>>[
      [LogicalKeyboardKey.keyW, LogicalKeyboardKey.arrowUp],
      [LogicalKeyboardKey.keyS, LogicalKeyboardKey.arrowDown],
      [LogicalKeyboardKey.keyA, LogicalKeyboardKey.arrowLeft],
      [LogicalKeyboardKey.keyD, LogicalKeyboardKey.arrowRight],
      [LogicalKeyboardKey.space, LogicalKeyboardKey.gameButtonA],
      [LogicalKeyboardKey.keyQ, LogicalKeyboardKey.gameButtonX],
      [LogicalKeyboardKey.keyE, LogicalKeyboardKey.gameButtonY],
      [LogicalKeyboardKey.keyR, LogicalKeyboardKey.gameButtonB],
      [LogicalKeyboardKey.escape, LogicalKeyboardKey.gameButtonStart],
    ];
    return keys.map((row) => row.map((k) => k?.keyId).toList()).toList();
  }

  List<List<int?>> toJson() => _keys.map((row) => List<int?>.of(row)).toList();
  void reset() => _keys = _defaults();
  int? action(LogicalKeyboardKey key) => find(key)?.action;
  BindingSlot? find(LogicalKeyboardKey key) {
    for (var i = 0; i < _keys.length; i++) {
      final c = _keys[i].indexOf(key.keyId);
      if (c >= 0) return (action: i, column: c);
    }
    return null;
  }

  String label(int action) =>
      slotLabel(action, _keys[action][0] != null ? 0 : 1);
  String slotLabel(int action, int col) {
    final id = _keys[action][col];
    if (id == null) return 'Asignar';
    final key = LogicalKeyboardKey.findKeyByKeyId(id) ?? LogicalKeyboardKey(id);
    if (key == LogicalKeyboardKey.space) return 'Espacio';
    if (key == LogicalKeyboardKey.escape) return 'Esc';
    if (key == LogicalKeyboardKey.arrowUp) return '↑';
    if (key == LogicalKeyboardKey.arrowDown) return '↓';
    if (key == LogicalKeyboardKey.arrowLeft) return '←';
    if (key == LogicalKeyboardKey.arrowRight) return '→';
    return key.keyLabel.replaceFirst('Game Button ', 'Mando ').toUpperCase();
  }

  /// Moves a bound key by exchanging the displaced binding. Both actions keep
  /// a usable key even when the requested destination was originally empty.
  bool assign(int a, int col, LogicalKeyboardKey key, {bool replace = false}) {
    if (a < 0 || a >= 9 || col < 0 || col >= 2 || reserved(key)) return false;
    final existing = find(key);
    if (existing != null) {
      if (existing.action == a && existing.column == col) return true;
      if (!replace) return false;
      final previous = _keys[a][col];
      if (previous == null &&
          _keys[existing.action][1 - existing.column] == null) {
        final backup = _keys[a][1 - col];
        if (backup == null) return false;
        _keys[a][1 - col] = null;
        _keys[existing.action][existing.column] = backup;
      } else {
        _keys[existing.action][existing.column] = previous;
      }
    }
    _keys[a][col] = key.keyId;
    return true;
  }

  static bool reserved(LogicalKeyboardKey key) {
    return {
      LogicalKeyboardKey.meta,
      LogicalKeyboardKey.metaLeft,
      LogicalKeyboardKey.metaRight,
      LogicalKeyboardKey.control,
      LogicalKeyboardKey.controlLeft,
      LogicalKeyboardKey.controlRight,
      LogicalKeyboardKey.alt,
      LogicalKeyboardKey.altLeft,
      LogicalKeyboardKey.altRight,
      LogicalKeyboardKey.shift,
      LogicalKeyboardKey.shiftLeft,
      LogicalKeyboardKey.shiftRight,
      LogicalKeyboardKey.f5,
      LogicalKeyboardKey.f11,
      LogicalKeyboardKey.f12,
      LogicalKeyboardKey.tab,
      LogicalKeyboardKey.browserBack,
      LogicalKeyboardKey.browserForward,
      LogicalKeyboardKey.browserRefresh,
      LogicalKeyboardKey.power,
      LogicalKeyboardKey.printScreen,
      LogicalKeyboardKey.unidentified,
    }.contains(key);
  }
}

class BindingsView extends StatefulWidget {
  const BindingsView({
    super.key,
    required this.bindings,
    required this.onChanged,
  });
  final Bindings bindings;
  final VoidCallback onChanged;
  @override
  State<BindingsView> createState() => _BindingsViewState();
}

class _BindingsViewState extends State<BindingsView> {
  Future<void> capture(int a, int col) async {
    String? status;
    final k = await showDialog<LogicalKeyboardKey>(
      context: context,
      builder: (dialog) => StatefulBuilder(
        builder: (context, change) => Focus(
          autofocus: true,
          onKeyEvent: (node, event) {
            if (event is! KeyDownEvent) return KeyEventResult.ignored;
            final raw = HardwareKeyboard.instance;
            if (raw.isControlPressed ||
                raw.isMetaPressed ||
                raw.isAltPressed ||
                Bindings.reserved(event.logicalKey)) {
              change(
                () =>
                    status = 'La combinación está reservada. Elige otra tecla.',
              );
              return KeyEventResult.ignored;
            }
            if (event.logicalKey == LogicalKeyboardKey.escape && a != 8) {
              Navigator.pop(dialog);
              return KeyEventResult.handled;
            }
            Navigator.pop(dialog, event.logicalKey);
            return KeyEventResult.handled;
          },
          child: AlertDialog(
            title: Text(bindingActions[a]),
            content: Text(
              status ?? 'Pulsa la nueva tecla o un botón de mando compatible.',
            ),
            actions: [
              TextButton(
                onPressed: () => Navigator.pop(dialog),
                child: const Text('Cancelar'),
              ),
            ],
          ),
        ),
      ),
    );
    if (k == null || !mounted) return;
    final model = widget.bindings;
    final occupied = model.find(k);
    if (occupied != null && (occupied.action != a || occupied.column != col)) {
      final ok = await showDialog<bool>(
        context: context,
        builder: (c) => AlertDialog(
          title: const Text('Tecla ocupada'),
          content: Text(
            'Ya está asignada a «${bindingActions[occupied.action]}». ¿Intercambiar las asignaciones?',
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(c, false),
              child: const Text('Cancelar'),
            ),
            FilledButton(
              onPressed: () => Navigator.pop(c, true),
              child: const Text('Intercambiar'),
            ),
          ],
        ),
      );
      if (ok != true || !mounted) return;
    }
    if (model.assign(a, col, k, replace: true)) {
      setState(() {});
      widget.onChanged();
    }
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text(
          'CONTROLES Y TECLAS',
          style: TextStyle(fontWeight: FontWeight.w900, letterSpacing: 1.6),
        ),
        const Text('Selecciona una tecla principal o alternativa.'),
        for (var a = 0; a < bindingActions.length; a++)
          Wrap(
            crossAxisAlignment: WrapCrossAlignment.center,
            spacing: 6,
            children: [
              SizedBox(width: 140, child: Text(bindingActions[a])),
              for (var col = 0; col < 2; col++)
                OutlinedButton(
                  onPressed: () => capture(a, col),
                  child: Text(widget.bindings.slotLabel(a, col)),
                ),
            ],
          ),
        TextButton(
          onPressed: () {
            widget.bindings.reset();
            setState(() {});
            widget.onChanged();
          },
          child: const Text('Restaurar teclas predeterminadas'),
        ),
      ],
    );
  }
}
