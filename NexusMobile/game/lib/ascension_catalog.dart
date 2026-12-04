part of 'run.dart';

const difficulties = ['Normal', 'Difícil', 'Pesadilla'];
const skillNames = [
  'Bola Sombra',
  'Garra Umbría',
  'Hipnosis',
  'Agujero Dimensional',
  'Pulso Umbrío',
  'Dash Fantasmal',
  'NEXUS RAGE',
];
const skillFinals = [
  'Cañón Espectral',
  'Garra del Vacío',
  'Dominio Mental',
  'Singularidad NEXUS',
  'Supernova Umbría',
  'Paso Dimensional',
  'Ascensión Espectral',
];
const skillDescriptions = [
  'Bola dirigida que impacta al primer enemigo.',
  'Cortes en abanico frente a Gengar.',
  'Inmoviliza enemigos y amplifica el daño que reciben.',
  'Atrae enemigos, hace daño periódico y colapsa.',
  'Una onda expansiva que daña y repele.',
  'Cruza una distancia corta bajo protección espectral.',
  'Transforma a Gengar; acelera sus pasos y multiplica sus ataques.',
];
const rarityNames = [
  'Común',
  'Poco común',
  'Rara',
  'Épica',
  'Legendaria',
  'Mítica',
];
const lootNames = [
  'Cristal de experiencia',
  'Moneda',
  'Cofre legendario',
  'Corazón espectral',
  'Escudo fantasmal',
  'Botas dimensionales',
  'Cristal de furia',
  'Imán espectral',
  'Reloj del vacío',
  'Bomba dimensional',
  'Rayo de energía',
  'Doble experiencia',
  'Bendición espectral',
  'Congelación',
];
const upgrades = [
  'Vitalidad',
  'Daño',
  'Velocidad',
  'Regeneración',
  'Recarga',
  'Fortuna',
  'Resistencia',
  'Alcance',
  'Crítico',
  'Multidisparo',
  'Magnetismo',
  'Escudo',
  'Explosión',
  'Perforación',
  'Persistencia',
  ...skillNames,
];
const descriptions = [
  '+12 de vida máxima',
  '+20 % de daño base',
  '+8 px/s de movimiento',
  'Recupera vida por segundo',
  'Reduce la espera entre ataques',
  'Aumenta la probabilidad de monedas',
  'Reduce el daño recibido',
  'Amplía el radio de los poderes',
  'Aumenta los golpes críticos',
  'Añade un proyectil',
  'Atrae cristales desde más lejos',
  'Absorbe el próximo impacto',
  'Hace daño alrededor del impacto',
  'Atravesar un objetivo adicional',
  'Alarga los efectos activos',
  ...skillDescriptions,
];
const skillOffset = 15;
const _catalyst = [9, 8, 7, 10, 12, 2, 1];
typedef PowerInfo = ({
  double damage,
  double reach,
  double cooldown,
  double duration,
  int count,
  int pierce,
});
const _rarities = [0, 1, 0, 2, 1, 1, 1, 0, 2, 3, 1, 2, 3, 3, 2];
int _cap(int i) => i >= skillOffset
    ? 5
    : const [10, 10, 8, 6, 8, 6, 7, 8, 8, 3, 6, 3, 4, 3, 4][i];

/// Values are derived from the same ranks used by the simulation and previews.
PowerInfo describePower(int id, List<int> ranks) {
  final level = 1 + ranks[skillOffset + id];
  final evolved = level >= 6;
  final area = 96.0 + ranks[7] * 9;
  final scale = 1 + .2 * ranks[1];
  final recovery = 1 / (1 + ranks[4] * .10);
  final duration = 1 + .12 * ranks[14];
  final n = level - 1;
  return switch (id) {
    0 => (
      damage: (10 + 3.0 * n) * scale,
      reach: 240 + ranks[7] * 12.0 + n * 8,
      cooldown: (.69 - .028 * n) * recovery,
      duration: 2.0,
      count: 1 + ranks[9] + (level >= 3 ? 1 : 0) + (level >= 5 ? 1 : 0),
      pierce: ranks[13] + (level >= 4 ? 1 : 0) + (evolved ? 2 : 0),
    ),
    1 => (
      damage: (27 + 6.0 * n) * scale,
      reach: area * 1.4 + 6 * n,
      cooldown: (4.8 - .22 * n) * recovery,
      duration: .35,
      count: 3 + (level >= 4 ? 1 : 0) + (evolved ? 2 : 0),
      pierce: 0,
    ),
    2 => (
      damage: evolved ? 12.0 * scale : 0.0,
      reach: area * 1.4 + 7 * n,
      cooldown: (6.4 - .25 * n) * recovery,
      duration: (3 + .3 * n) * duration,
      count: 1,
      pierce: 0,
    ),
    3 => (
      damage: (4 + 2.0 * n) * scale,
      reach: area + 8 * n,
      cooldown: (7.4 - .25 * n) * recovery,
      duration: (3.2 + .26 * n) * duration,
      count: 1,
      pierce: 0,
    ),
    4 => (
      damage: (26 + 6.0 * n) * scale,
      reach: area + 9 * n,
      cooldown: (6.5 - .28 * n) * recovery,
      duration: .6,
      count: evolved ? 2 : 1,
      pierce: 0,
    ),
    5 => (
      damage: evolved ? 14.0 * scale : 0.0,
      reach: 72 + 8.0 * n,
      cooldown: (2.4 - .14 * n) * recovery,
      duration: (.45 + .045 * n) * duration,
      count: level >= 4 ? 2 : 1,
      pierce: 0,
    ),
    _ => (
      damage: 1.8 + .12 * n,
      reach: 36.0 + 4 * n,
      cooldown: 0.0,
      duration: (8.0 + .55 * n) * duration,
      count: 2 + (level >= 4 ? 1 : 0),
      pierce: 0,
    ),
  };
}

class DropRates {
  const DropRates({this.normal = .035, this.special = .10, this.elite = .25});
  final double normal, special, elite;
}
