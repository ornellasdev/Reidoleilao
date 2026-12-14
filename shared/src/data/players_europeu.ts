import { buildPlayers } from './playerFactory.js';

export const PLAYERS_EUROPEU = buildPlayers('europeu', [
  // Real Madrid
  ['eu-1', 'Courtois', 'eu-rma', 'Bélgica', 90, 'GOL', 1, 200],
  ['eu-2', 'Rüdiger', 'eu-rma', 'Alemanha', 88, 'ZAG', 22, 190],
  ['eu-3', 'Éder Militão', 'eu-rma', 'Brasil', 86, 'ZAG', 3, 186],
  ['eu-4', 'Carvajal', 'eu-rma', 'Espanha', 86, 'LD', 2, 173],
  ['eu-5', 'Valverde', 'eu-rma', 'Uruguai', 89, 'MC', 8, 182],
  ['eu-6', 'Bellingham', 'eu-rma', 'Inglaterra', 90, 'MEI', 5, 186],
  ['eu-7', 'Vinícius Jr.', 'eu-rma', 'Brasil', 91, 'PE', 7, 176],
  ['eu-8', 'Mbappé', 'eu-rma', 'França', 92, 'ATA', 9, 178],
  ['eu-9', 'Rodrygo', 'eu-rma', 'Brasil', 86, 'PD', 11, 174],

  // Barcelona
  ['eu-10', 'Ter Stegen', 'eu-bar', 'Alemanha', 88, 'GOL', 1, 187],
  ['eu-11', 'Cubarsí', 'eu-bar', 'Espanha', 83, 'ZAG', 2, 184],
  ['eu-12', 'Araújo', 'eu-bar', 'Uruguai', 86, 'ZAG', 4, 188],
  ['eu-13', 'Koundé', 'eu-bar', 'França', 86, 'LD', 23, 180],
  ['eu-14', 'Pedri', 'eu-bar', 'Espanha', 88, 'MC', 8, 174],
  ['eu-15', 'Dani Olmo', 'eu-bar', 'Espanha', 85, 'MEI', 20, 179],
  ['eu-16', 'Lamine Yamal', 'eu-bar', 'Espanha', 88, 'PD', 19, 180],
  ['eu-17', 'Raphinha', 'eu-bar', 'Brasil', 87, 'PE', 11, 176],
  ['eu-18', 'Lewandowski', 'eu-bar', 'Polônia', 88, 'ATA', 9, 185],

  // Atlético Madrid
  ['eu-19', 'Oblak', 'eu-atm', 'Eslovênia', 88, 'GOL', 13, 188],
  ['eu-20', 'Giménez', 'eu-atm', 'Uruguai', 84, 'ZAG', 2, 185],
  ['eu-21', 'De Paul', 'eu-atm', 'Argentina', 85, 'MC', 5, 180],
  ['eu-22', 'Griezmann', 'eu-atm', 'França', 87, 'MEI', 7, 176],
  ['eu-23', 'Julián Álvarez', 'eu-atm', 'Argentina', 87, 'ATA', 19, 170],

  // Man City
  ['eu-24', 'Ederson', 'eu-mci', 'Brasil', 88, 'GOL', 31, 188],
  ['eu-25', 'Rúben Dias', 'eu-mci', 'Portugal', 88, 'ZAG', 3, 187],
  ['eu-26', 'Gvardiol', 'eu-mci', 'Croácia', 85, 'LE', 24, 185],
  ['eu-27', 'Rodri', 'eu-mci', 'Espanha', 91, 'VOL', 16, 191],
  ['eu-28', 'De Bruyne', 'eu-mci', 'Bélgica', 89, 'MEI', 17, 181],
  ['eu-29', 'Bernardo Silva', 'eu-mci', 'Portugal', 88, 'MC', 20, 173],
  ['eu-30', 'Foden', 'eu-mci', 'Inglaterra', 88, 'PD', 47, 171],
  ['eu-31', 'Haaland', 'eu-mci', 'Noruega', 91, 'ATA', 9, 195],

  // Arsenal
  ['eu-32', 'David Raya', 'eu-ars', 'Espanha', 85, 'GOL', 22, 183],
  ['eu-33', 'Saliba', 'eu-ars', 'França', 88, 'ZAG', 2, 192],
  ['eu-34', 'Gabriel Magalhães', 'eu-ars', 'Brasil', 87, 'ZAG', 6, 190],
  ['eu-35', 'Declan Rice', 'eu-ars', 'Inglaterra', 87, 'VOL', 41, 188],
  ['eu-36', 'Ødegaard', 'eu-ars', 'Noruega', 89, 'MEI', 8, 178],
  ['eu-37', 'Saka', 'eu-ars', 'Inglaterra', 88, 'PD', 7, 178],

  // Liverpool
  ['eu-38', 'Alisson', 'eu-liv', 'Brasil', 89, 'GOL', 1, 193],
  ['eu-39', 'Van Dijk', 'eu-liv', 'Holanda', 90, 'ZAG', 4, 195],
  ['eu-40', 'Alexander-Arnold', 'eu-liv', 'Inglaterra', 87, 'LD', 66, 180],
  ['eu-41', 'Mac Allister', 'eu-liv', 'Argentina', 86, 'MC', 10, 176],
  ['eu-42', 'Salah', 'eu-liv', 'Egito', 90, 'PD', 11, 175],
  ['eu-43', 'Luis Díaz', 'eu-liv', 'Colômbia', 85, 'PE', 7, 178],

  // Chelsea, Man United, Tottenham
  ['eu-44', 'Cole Palmer', 'eu-che', 'Inglaterra', 87, 'MEI', 20, 189],
  ['eu-45', 'Caicedo', 'eu-che', 'Equador', 84, 'VOL', 25, 178],
  ['eu-46', 'Enzo Fernández', 'eu-che', 'Argentina', 84, 'MC', 8, 178],
  ['eu-47', 'Bruno Fernandes', 'eu-mun', 'Portugal', 87, 'MEI', 8, 179],
  ['eu-48', 'Lisandro Martínez', 'eu-mun', 'Argentina', 84, 'ZAG', 6, 175],
  ['eu-49', 'Onana', 'eu-mun', 'Camarões', 84, 'GOL', 24, 190],
  ['eu-50', 'Son Heung-min', 'eu-tot', 'Coreia do Sul', 87, 'PE', 7, 183],
  ['eu-51', 'Romero', 'eu-tot', 'Argentina', 85, 'ZAG', 17, 185],

  // Bayern, Dortmund, Leverkusen
  ['eu-52', 'Neuer', 'eu-bay', 'Alemanha', 86, 'GOL', 1, 193],
  ['eu-53', 'Kim Min-jae', 'eu-bay', 'Coreia do Sul', 84, 'ZAG', 3, 190],
  ['eu-54', 'Davies', 'eu-bay', 'Canadá', 84, 'LE', 19, 183],
  ['eu-55', 'Kimmich', 'eu-bay', 'Alemanha', 87, 'VOL', 6, 177],
  ['eu-56', 'Musiala', 'eu-bay', 'Alemanha', 88, 'MEI', 42, 184],
  ['eu-57', 'Olise', 'eu-bay', 'França', 85, 'PD', 17, 184],
  ['eu-58', 'Harry Kane', 'eu-bay', 'Inglaterra', 90, 'ATA', 9, 188],
  ['eu-59', 'Kobel', 'eu-bvb', 'Suíça', 87, 'GOL', 1, 195],
  ['eu-60', 'Guirassy', 'eu-bvb', 'Guiné', 85, 'ATA', 9, 187],
  ['eu-61', 'Wirtz', 'eu-lev', 'Alemanha', 89, 'MEI', 10, 177],
  ['eu-62', 'Grimaldo', 'eu-lev', 'Espanha', 86, 'LE', 20, 171],
  ['eu-63', 'Frimpong', 'eu-lev', 'Holanda', 85, 'LD', 30, 172],
  ['eu-64', 'Xhaka', 'eu-lev', 'Suíça', 85, 'VOL', 34, 186],

  // PSG
  ['eu-65', 'Donnarumma', 'eu-psg', 'Itália', 89, 'GOL', 1, 196],
  ['eu-66', 'Marquinhos', 'eu-psg', 'Brasil', 87, 'ZAG', 5, 183],
  ['eu-67', 'Hakimi', 'eu-psg', 'Marrocos', 86, 'LD', 2, 181],
  ['eu-68', 'Vitinha', 'eu-psg', 'Portugal', 87, 'MC', 17, 172],
  ['eu-69', 'Dembélé', 'eu-psg', 'França', 88, 'PD', 10, 178],
  ['eu-70', 'Kvaratskhelia', 'eu-psg', 'Geórgia', 86, 'PE', 7, 183],

  // Inter, Milan, Juventus, Napoli
  ['eu-71', 'Sommer', 'eu-int', 'Suíça', 86, 'GOL', 1, 183],
  ['eu-72', 'Bastoni', 'eu-int', 'Itália', 87, 'ZAG', 95, 190],
  ['eu-73', 'Barella', 'eu-int', 'Itália', 87, 'MC', 23, 175],
  ['eu-74', 'Lautaro Martínez', 'eu-int', 'Argentina', 89, 'ATA', 10, 174],
  ['eu-75', 'Maignan', 'eu-mil', 'França', 87, 'GOL', 16, 191],
  ['eu-76', 'Theo Hernández', 'eu-mil', 'França', 87, 'LE', 19, 184],
  ['eu-77', 'Rafael Leão', 'eu-mil', 'Portugal', 86, 'PE', 10, 188],
  ['eu-78', 'Bremer', 'eu-juv', 'Brasil', 86, 'ZAG', 3, 188],
  ['eu-79', 'Vlahović', 'eu-juv', 'Sérvia', 84, 'ATA', 9, 190],
  ['eu-80', 'Diogo Costa', 'eu-por', 'Portugal', 85, 'GOL', 99, 186],
  ['eu-81', 'Gyökeres', 'eu-spo', 'Suécia', 87, 'ATA', 9, 189],
  ['eu-82', 'Otamendi', 'eu-ben', 'Argentina', 82, 'ZAG', 30, 183],
  ['eu-83', 'Di María', 'eu-ben', 'Argentina', 84, 'PD', 11, 180],
  ['eu-84', 'Lukaku', 'eu-nap', 'Bélgica', 84, 'ATA', 11, 191],
  ['eu-85', 'McTominay', 'eu-nap', 'Escócia', 83, 'MC', 8, 193],
]);
