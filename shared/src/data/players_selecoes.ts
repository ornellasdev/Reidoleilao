import { buildPlayers } from './playerFactory.js';

export const PLAYERS_SELECOES = buildPlayers('selecoes', [
  // Brasil
  ['sel-1', 'Alisson', 'sel-bra', 'Brasil', 89, 'GOL', 1, 193],
  ['sel-2', 'Marquinhos', 'sel-bra', 'Brasil', 87, 'ZAG', 4, 183],
  ['sel-3', 'Gabriel Magalhães', 'sel-bra', 'Brasil', 87, 'ZAG', 14, 190],
  ['sel-4', 'Bruno Guimarães', 'sel-bra', 'Brasil', 85, 'VOL', 5, 182],
  ['sel-5', 'Raphinha', 'sel-bra', 'Brasil', 87, 'PD', 11, 176],
  ['sel-6', 'Vinícius Jr.', 'sel-bra', 'Brasil', 91, 'PE', 7, 176],

  // Argentina
  ['sel-7', 'Dibu Martínez', 'sel-arg', 'Argentina', 88, 'GOL', 23, 195],
  ['sel-8', 'Cuti Romero', 'sel-arg', 'Argentina', 86, 'ZAG', 13, 185],
  ['sel-9', 'Mac Allister', 'sel-arg', 'Argentina', 86, 'MC', 20, 176],
  ['sel-10', 'Enzo Fernández', 'sel-arg', 'Argentina', 84, 'MC', 24, 178],
  ['sel-11', 'Messi', 'sel-arg', 'Argentina', 89, 'MEI', 10, 170],
  ['sel-12', 'Lautaro Martínez', 'sel-arg', 'Argentina', 89, 'ATA', 22, 174],

  // França
  ['sel-13', 'Maignan', 'sel-fra', 'França', 87, 'GOL', 16, 191],
  ['sel-14', 'Saliba', 'sel-fra', 'França', 88, 'ZAG', 17, 192],
  ['sel-15', 'Theo Hernández', 'sel-fra', 'França', 87, 'LE', 22, 184],
  ['sel-16', 'Tchouaméni', 'sel-fra', 'França', 85, 'VOL', 8, 188],
  ['sel-17', 'Dembélé', 'sel-fra', 'França', 88, 'PD', 11, 178],
  ['sel-18', 'Mbappé', 'sel-fra', 'França', 92, 'ATA', 10, 178],

  // Espanha
  ['sel-19', 'Unai Simón', 'sel-esp', 'Espanha', 84, 'GOL', 23, 190],
  ['sel-20', 'Cucurella', 'sel-esp', 'Espanha', 83, 'LE', 24, 173],
  ['sel-21', 'Rodri', 'sel-esp', 'Espanha', 91, 'VOL', 16, 191],
  ['sel-22', 'Pedri', 'sel-esp', 'Espanha', 88, 'MC', 20, 174],
  ['sel-23', 'Lamine Yamal', 'sel-esp', 'Espanha', 88, 'PD', 19, 180],
  ['sel-24', 'Nico Williams', 'sel-esp', 'Espanha', 86, 'PE', 17, 181],

  // Inglaterra
  ['sel-25', 'Pickford', 'sel-ing', 'Inglaterra', 83, 'GOL', 1, 185],
  ['sel-26', 'John Stones', 'sel-ing', 'Inglaterra', 85, 'ZAG', 5, 188],
  ['sel-27', 'Declan Rice', 'sel-ing', 'Inglaterra', 87, 'VOL', 4, 188],
  ['sel-28', 'Bellingham', 'sel-ing', 'Inglaterra', 90, 'MEI', 10, 186],
  ['sel-29', 'Saka', 'sel-ing', 'Inglaterra', 88, 'PD', 7, 178],
  ['sel-30', 'Harry Kane', 'sel-ing', 'Inglaterra', 90, 'ATA', 9, 188],

  // Alemanha
  ['sel-31', 'Ter Stegen', 'sel-ale', 'Alemanha', 88, 'GOL', 1, 187],
  ['sel-32', 'Rüdiger', 'sel-ale', 'Alemanha', 88, 'ZAG', 2, 190],
  ['sel-33', 'Kimmich', 'sel-ale', 'Alemanha', 87, 'LD', 6, 177],
  ['sel-34', 'Wirtz', 'sel-ale', 'Alemanha', 89, 'MEI', 17, 177],
  ['sel-35', 'Musiala', 'sel-ale', 'Alemanha', 88, 'MEI', 10, 184],
  ['sel-36', 'Havertz', 'sel-ale', 'Alemanha', 84, 'ATA', 7, 193],

  // Portugal
  ['sel-37', 'Diogo Costa', 'sel-por', 'Portugal', 85, 'GOL', 22, 186],
  ['sel-38', 'Rúben Dias', 'sel-por', 'Portugal', 88, 'ZAG', 4, 187],
  ['sel-39', 'Vitinha', 'sel-por', 'Portugal', 87, 'MC', 23, 172],
  ['sel-40', 'Bruno Fernandes', 'sel-por', 'Portugal', 87, 'MEI', 8, 179],
  ['sel-41', 'Rafael Leão', 'sel-por', 'Portugal', 86, 'PE', 17, 188],
  ['sel-42', 'Cristiano Ronaldo', 'sel-por', 'Portugal', 86, 'ATA', 7, 187],

  // Holanda & Itália & Bélgica
  ['sel-43', 'Verbruggen', 'sel-hol', 'Holanda', 81, 'GOL', 1, 193],
  ['sel-44', 'Van Dijk', 'sel-hol', 'Holanda', 90, 'ZAG', 4, 195],
  ['sel-45', 'Frenkie de Jong', 'sel-hol', 'Holanda', 87, 'MC', 21, 181],
  ['sel-46', 'Gakpo', 'sel-hol', 'Holanda', 84, 'PE', 11, 193],
  ['sel-47', 'Donnarumma', 'sel-ita', 'Itália', 89, 'GOL', 1, 196],
  ['sel-48', 'Bastoni', 'sel-ita', 'Itália', 87, 'ZAG', 23, 190],
  ['sel-49', 'Barella', 'sel-ita', 'Itália', 87, 'MC', 18, 175],
  ['sel-50', 'Retegui', 'sel-ita', 'Itália', 82, 'ATA', 9, 186],
  ['sel-51', 'Courtois', 'sel-bel', 'Bélgica', 90, 'GOL', 1, 200],
  ['sel-52', 'De Bruyne', 'sel-bel', 'Bélgica', 89, 'MEI', 7, 181],
  ['sel-53', 'Lukaku', 'sel-bel', 'Bélgica', 84, 'ATA', 10, 191],

  // Uruguai, Colômbia, Croácia, Marrocos, Japão, EUA, México, Senegal, Coreia, Equador, Nigéria, Turquia, Suíça, Dinamarca
  ['sel-54', 'Rochet', 'sel-uru', 'Uruguai', 82, 'GOL', 1, 190],
  ['sel-55', 'Araújo', 'sel-uru', 'Uruguai', 86, 'ZAG', 4, 188],
  ['sel-56', 'Valverde', 'sel-uru', 'Uruguai', 89, 'MC', 15, 182],
  ['sel-57', 'Darwin Núñez', 'sel-uru', 'Uruguai', 83, 'ATA', 9, 187],
  ['sel-58', 'Luis Díaz', 'sel-col', 'Colômbia', 85, 'PE', 7, 178],
  ['sel-59', 'James Rodríguez', 'sel-col', 'Colômbia', 83, 'MEI', 10, 181],
  ['sel-60', 'Modrić', 'sel-cro', 'Croácia', 86, 'MC', 10, 172],
  ['sel-61', 'Gvardiol', 'sel-cro', 'Croácia', 85, 'LE', 4, 185],
  ['sel-62', 'Livaković', 'sel-cro', 'Croácia', 82, 'GOL', 1, 188],
  ['sel-63', 'Bono', 'sel-mar', 'Marrocos', 84, 'GOL', 1, 192],
  ['sel-64', 'Hakimi', 'sel-mar', 'Marrocos', 86, 'LD', 2, 181],
  ['sel-65', 'Kubo', 'sel-jap', 'Japão', 82, 'PD', 20, 173],
  ['sel-66', 'Mitoma', 'sel-jap', 'Japão', 82, 'PE', 7, 178],
  ['sel-67', 'Pulisic', 'sel-eua', 'EUA', 84, 'PE', 10, 177],
  ['sel-68', 'Edson Álvarez', 'sel-mex', 'México', 81, 'VOL', 4, 187],
  ['sel-69', 'Koulibaly', 'sel-sen', 'Senegal', 84, 'ZAG', 3, 186],
  ['sel-70', 'Mendy', 'sel-sen', 'Senegal', 82, 'GOL', 16, 194],
  ['sel-71', 'Son Heung-min', 'sel-cor', 'Coreia do Sul', 87, 'PE', 7, 183],
  ['sel-72', 'Kim Min-jae', 'sel-cor', 'Coreia do Sul', 84, 'ZAG', 4, 190],
  ['sel-73', 'Hincapié', 'sel-equ', 'Equador', 83, 'ZAG', 3, 184],
  ['sel-74', 'Caicedo', 'sel-equ', 'Equador', 84, 'VOL', 23, 178],
  ['sel-75', 'Osimhen', 'sel-nig', 'Nigéria', 87, 'ATA', 9, 186],
  ['sel-76', 'Lookman', 'sel-nig', 'Nigéria', 84, 'PE', 7, 174],
  ['sel-77', 'Arda Güler', 'sel-tur', 'Turquia', 82, 'MEI', 8, 175],
  ['sel-78', 'Çalhanoğlu', 'sel-tur', 'Turquia', 86, 'VOL', 10, 178],
  ['sel-79', 'Sommer', 'sel-sui', 'Suíça', 86, 'GOL', 1, 183],
  ['sel-80', 'Xhaka', 'sel-sui', 'Suíça', 85, 'VOL', 10, 186],
  ['sel-81', 'Schmeichel DIN', 'sel-din', 'Dinamarca', 81, 'GOL', 1, 189],
  ['sel-82', 'Højlund', 'sel-din', 'Dinamarca', 81, 'ATA', 9, 191],
]);
