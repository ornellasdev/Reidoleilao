import { buildPlayers } from './playerFactory.js';

export const PLAYERS_AMERICAS = buildPlayers('americas', [
  // Inter Miami
  ['am-1', 'Lionel Messi', 'am-mia', 'Argentina', 89, 'MEI', 10, 170],
  ['am-2', 'Luis Suárez', 'am-mia', 'Uruguai', 83, 'ATA', 9, 182],
  ['am-3', 'Jordi Alba', 'am-mia', 'Espanha', 81, 'LE', 18, 170],
  ['am-4', 'Busquets', 'am-mia', 'Espanha', 81, 'VOL', 5, 189],
  ['am-5', 'Ustari', 'am-mia', 'Argentina', 76, 'GOL', 19, 184],

  // LAFC & LA Galaxy & Columbus Crew
  ['am-6', 'Lloris', 'am-lafc', 'França', 81, 'GOL', 1, 188],
  ['am-7', 'Son Heung-min LA', 'am-lafc', 'Coreia do Sul', 86, 'PE', 7, 183],
  ['am-8', 'Bouanga', 'am-lafc', 'Gabão', 82, 'PE', 99, 180],
  ['am-9', 'Riqui Puig', 'am-lag', 'Espanha', 82, 'MEI', 10, 169],
  ['am-10', 'Marco Reus', 'am-lag', 'Alemanha', 80, 'MEI', 18, 180],
  ['am-11', 'Cucho Hernández', 'am-clb', 'Colômbia', 82, 'ATA', 9, 175],

  // River Plate
  ['am-12', 'Armani', 'am-riv', 'Argentina', 81, 'GOL', 1, 189],
  ['am-13', 'Pezzella', 'am-riv', 'Argentina', 81, 'ZAG', 6, 187],
  ['am-14', 'Acuña', 'am-riv', 'Argentina', 81, 'LE', 24, 172],
  ['am-15', 'Mastantuono', 'am-riv', 'Argentina', 81, 'MEI', 30, 177],
  ['am-16', 'Borja', 'am-riv', 'Colômbia', 80, 'ATA', 9, 183],

  // Boca Juniors & Racing
  ['am-17', 'Marchesín', 'am-boc', 'Argentina', 79, 'GOL', 1, 188],
  ['am-18', 'Rojo', 'am-boc', 'Argentina', 79, 'ZAG', 6, 187],
  ['am-19', 'Ander Herrera', 'am-boc', 'Espanha', 80, 'MC', 21, 182],
  ['am-20', 'Cavani', 'am-boc', 'Uruguai', 81, 'ATA', 10, 184],
  ['am-21', 'Juanfer Quintero', 'am-rac', 'Colômbia', 81, 'MEI', 8, 168],
  ['am-22', 'Maravilla Martínez', 'am-rac', 'Argentina', 80, 'ATA', 9, 180],
  ['am-23', 'Gabriel Arias', 'am-rac', 'Chile', 79, 'GOL', 21, 188],

  // Brasil na Libertadores (Flamengo, Palmeiras, Botafogo)
  ['am-24', 'Arrascaeta AM', 'am-fla', 'Uruguai', 87, 'MEI', 14, 174],
  ['am-25', 'Pedro AM', 'am-fla', 'Brasil', 86, 'ATA', 9, 185],
  ['am-26', 'Gerson AM', 'am-fla', 'Brasil', 85, 'MC', 8, 184],
  ['am-27', 'Rossi AM', 'am-fla', 'Argentina', 82, 'GOL', 1, 193],
  ['am-28', 'Estêvão AM', 'am-pal', 'Brasil', 86, 'PD', 41, 176],
  ['am-29', 'Gustavo Gómez AM', 'am-pal', 'Paraguai', 85, 'ZAG', 15, 185],
  ['am-30', 'Weverton AM', 'am-pal', 'Brasil', 84, 'GOL', 21, 189],
  ['am-31', 'Raphael Veiga AM', 'am-pal', 'Brasil', 86, 'MEI', 23, 178],
  ['am-32', 'Igor Jesus AM', 'am-bot', 'Brasil', 83, 'ATA', 99, 179],
  ['am-33', 'Savarino AM', 'am-bot', 'Venezuela', 83, 'MEI', 10, 169],
  ['am-34', 'John AM', 'am-bot', 'Brasil', 82, 'GOL', 12, 196],

  // Peñarol, Nacional, Atl Nacional, IDV, LDU, Colo-Colo
  ['am-35', 'Leo Fernández', 'am-pen', 'Uruguai', 81, 'MEI', 8, 166],
  ['am-36', 'Aguerre', 'am-pen', 'Uruguai', 77, 'GOL', 12, 185],
  ['am-37', 'Sebastián Coates', 'am-nac', 'Uruguai', 80, 'ZAG', 4, 196],
  ['am-38', 'Diente López', 'am-nac', 'Uruguai', 79, 'ATA', 7, 179],
  ['am-39', 'Ospina', 'am-atn', 'Colômbia', 79, 'GOL', 1, 183],
  ['am-40', 'Marino Hinestroza', 'am-atn', 'Colômbia', 78, 'PD', 18, 174],
  ['am-41', 'Kendry Páez', 'am-idv', 'Equador', 80, 'MEI', 16, 177],
  ['am-42', 'Moisés Ramírez', 'am-idv', 'Equador', 77, 'GOL', 1, 186],
  ['am-43', 'Alex Arce', 'am-ldu', 'Paraguai', 80, 'ATA', 19, 187],
  ['am-44', 'Alexander Domínguez', 'am-ldu', 'Equador', 78, 'GOL', 22, 195],
  ['am-45', 'Arturo Vidal', 'am-col', 'Chile', 80, 'MC', 23, 180],
  ['am-46', 'Brayan Cortés', 'am-col', 'Chile', 78, 'GOL', 1, 186],

  // Liga MX (América, Monterrey, Tigres, Cruz Azul)
  ['am-47', 'Malagón', 'am-ame', 'México', 80, 'GOL', 1, 182],
  ['am-48', 'Fidalgo', 'am-ame', 'Espanha', 81, 'MC', 8, 175],
  ['am-49', 'Henry Martín', 'am-ame', 'México', 80, 'ATA', 21, 177],
  ['am-50', 'Sergio Canales', 'am-mty', 'Espanha', 83, 'MEI', 10, 176],
  ['am-51', 'Ocampos', 'am-mty', 'Argentina', 80, 'PE', 29, 187],
  ['am-52', 'Andrada', 'am-mty', 'Argentina', 79, 'GOL', 1, 193],
  ['am-53', 'Gignac', 'am-tig', 'França', 81, 'ATA', 10, 187],
  ['am-54', 'Nahuel Guzmán', 'am-tig', 'Argentina', 80, 'GOL', 1, 192],
  ['am-55', 'Brunetta', 'am-tig', 'Argentina', 80, 'MEI', 11, 177],
  ['am-56', 'Kevin Mier', 'am-cru', 'Colômbia', 80, 'GOL', 23, 188],
  ['am-57', 'Charly Rodríguez', 'am-cru', 'México', 79, 'MC', 19, 171],
  ['am-58', 'Giakoumakis', 'am-cru', 'Grécia', 79, 'ATA', 11, 185],
]);
