import { buildPlayers } from './playerFactory.js';

export const PLAYERS_KINGS_LEAGUE = buildPlayers('kings_league', [
  // G3X FC
  ['kl-1', 'Kelvin Oliveira', 'kl-g3x', 'Brasil', 92, 'ATA', 9, 178],
  ['kl-2', 'Andreas Vaz', 'kl-g3x', 'Brasil', 86, 'MEI', 10, 175],
  ['kl-3', 'Rufino', 'kl-g3x', 'Brasil', 84, 'ZAG', 4, 183],
  ['kl-4', 'Barata', 'kl-g3x', 'Brasil', 85, 'GOL', 1, 188],
  ['kl-5', 'Wembley', 'kl-g3x', 'Brasil', 81, 'MC', 8, 176],
  ['kl-6', 'Ton', 'kl-g3x', 'Brasil', 80, 'ZAG', 3, 181],
  ['kl-7', 'Gabriel Mendes', 'kl-g3x', 'Brasil', 79, 'PD', 7, 173],
  ['kl-8', 'Maicon', 'kl-g3x', 'Brasil', 78, 'LE', 6, 177],

  // Furia FC
  ['kl-9', 'Lipão', 'kl-fur', 'Brasil', 90, 'ATA', 10, 177],
  ['kl-10', 'Leleti', 'kl-fur', 'Brasil', 88, 'MEI', 7, 174],
  ['kl-11', 'Jeffinho', 'kl-fur', 'Brasil', 85, 'PD', 11, 172],
  ['kl-12', 'Victão', 'kl-fur', 'Brasil', 84, 'GOL', 12, 190],
  ['kl-13', 'Matheus Dedo', 'kl-fur', 'Brasil', 83, 'ZAG', 5, 182],
  ['kl-14', 'Murillo', 'kl-fur', 'Brasil', 81, 'MC', 8, 176],
  ['kl-15', 'Caio Catroppa', 'kl-fur', 'Brasil', 80, 'VOL', 15, 180],
  ['kl-16', 'Ryan', 'kl-fur', 'Brasil', 79, 'LD', 2, 175],

  // Dendele FC
  ['kl-17', 'Totonho', 'kl-den', 'Brasil', 86, 'ATA', 9, 179],
  ['kl-18', 'Lyncoln', 'kl-den', 'Brasil', 85, 'MEI', 10, 173],
  ['kl-19', 'Canhoto', 'kl-den', 'Brasil', 83, 'PE', 11, 171],
  ['kl-20', 'Guilherme G.', 'kl-den', 'Brasil', 82, 'GOL', 1, 189],
  ['kl-21', 'Cristhian', 'kl-den', 'Brasil', 80, 'ZAG', 4, 185],
  ['kl-22', 'Lucas Bueno', 'kl-den', 'Brasil', 79, 'MC', 6, 176],
  ['kl-23', 'Kaká Dendele', 'kl-den', 'Brasil', 79, 'ZAG', 3, 182],
  ['kl-24', 'Maranhão', 'kl-den', 'Brasil', 78, 'ATA', 19, 177],

  // LOUD SC
  ['kl-25', 'Riquelme', 'kl-loud', 'Brasil', 85, 'MEI', 10, 174],
  ['kl-26', 'Davi Ilario', 'kl-loud', 'Brasil', 83, 'ATA', 9, 180],
  ['kl-27', 'Vitor Hugo', 'kl-loud', 'Brasil', 82, 'GOL', 1, 191],
  ['kl-28', 'Luan Mestre', 'kl-loud', 'Brasil', 81, 'ZAG', 5, 184],
  ['kl-29', 'Pedro Henrique', 'kl-loud', 'Brasil', 80, 'MC', 8, 177],
  ['kl-30', 'Caio Henrique', 'kl-loud', 'Brasil', 79, 'PD', 7, 173],
  ['kl-31', 'Breno', 'kl-loud', 'Brasil', 78, 'LE', 6, 176],
  ['kl-32', 'Gustavo KL', 'kl-loud', 'Brasil', 78, 'VOL', 14, 180],

  // Nyvelados FC
  ['kl-33', 'Léo Gol', 'kl-nyv', 'Brasil', 85, 'ATA', 9, 178],
  ['kl-34', 'Bruninho NY', 'kl-nyv', 'Brasil', 84, 'MEI', 10, 172],
  ['kl-35', 'João Pedro', 'kl-nyv', 'Brasil', 81, 'GOL', 1, 188],
  ['kl-36', 'Fábio ZAG', 'kl-nyv', 'Brasil', 80, 'ZAG', 4, 186],
  ['kl-37', 'Dudu NY', 'kl-nyv', 'Brasil', 79, 'PE', 11, 174],
  ['kl-38', 'Danilo MC', 'kl-nyv', 'Brasil', 79, 'MC', 8, 178],
  ['kl-39', 'Tiago LD', 'kl-nyv', 'Brasil', 77, 'LD', 2, 175],

  // Fluxo FC
  ['kl-40', 'Chaveirinho', 'kl-flux', 'Brasil', 86, 'PD', 7, 169],
  ['kl-41', 'Vini Alves', 'kl-flux', 'Brasil', 83, 'ATA', 9, 180],
  ['kl-42', 'Júlio César KL', 'kl-flux', 'Brasil', 82, 'GOL', 1, 190],
  ['kl-43', 'Igor ZAG', 'kl-flux', 'Brasil', 80, 'ZAG', 3, 184],
  ['kl-44', 'Kauã Fluxo', 'kl-flux', 'Brasil', 80, 'MEI', 10, 175],
  ['kl-45', 'Rafa VOL', 'kl-flux', 'Brasil', 78, 'VOL', 5, 179],
  ['kl-46', 'Matheus LE', 'kl-flux', 'Brasil', 78, 'LE', 6, 177],

  // Capim FC
  ['kl-47', 'Paulinho Capim', 'kl-cap', 'Brasil', 84, 'MEI', 10, 174],
  ['kl-48', 'Wanderson', 'kl-cap', 'Brasil', 83, 'ATA', 9, 181],
  ['kl-49', 'Goleiro Guto', 'kl-cap', 'Brasil', 81, 'GOL', 1, 189],
  ['kl-50', 'Lucas ZAG', 'kl-cap', 'Brasil', 80, 'ZAG', 4, 185],
  ['kl-51', 'Vitinho Capim', 'kl-cap', 'Brasil', 79, 'MC', 8, 176],
  ['kl-52', 'Fagner KL', 'kl-cap', 'Brasil', 78, 'LD', 2, 172],
  ['kl-53', 'Renan PE', 'kl-cap', 'Brasil', 78, 'PE', 11, 173],

  // Desimpedidos Goti
  ['kl-54', 'Toguro Jr.', 'kl-des', 'Brasil', 83, 'ATA', 9, 182],
  ['kl-55', 'Nando MEI', 'kl-des', 'Brasil', 82, 'MEI', 10, 175],
  ['kl-56', 'Marcelo GOL', 'kl-des', 'Brasil', 81, 'GOL', 1, 190],
  ['kl-57', 'Léo ZAG', 'kl-des', 'Brasil', 79, 'ZAG', 4, 184],
  ['kl-58', 'Caíque MC', 'kl-des', 'Brasil', 79, 'MC', 8, 177],
  ['kl-59', 'Diego PD', 'kl-des', 'Brasil', 78, 'PD', 7, 174],
  ['kl-60', 'Yuri VOL', 'kl-des', 'Brasil', 77, 'VOL', 5, 180],

  // Real Elite
  ['kl-61', 'Wellinton', 'kl-real', 'Brasil', 84, 'ATA', 9, 179],
  ['kl-62', 'Juninho Elite', 'kl-real', 'Brasil', 83, 'MEI', 10, 173],
  ['kl-63', 'Kleberson GOL', 'kl-real', 'Brasil', 80, 'GOL', 1, 188],
  ['kl-64', 'Bruno ZAG', 'kl-real', 'Brasil', 80, 'ZAG', 3, 185],
  ['kl-65', 'André MC', 'kl-real', 'Brasil', 79, 'MC', 8, 178],
  ['kl-66', 'Gui PE', 'kl-real', 'Brasil', 78, 'PE', 11, 175],
  ['kl-67', 'Henrique LE', 'kl-real', 'Brasil', 77, 'LE', 6, 176],

  // FC Funkbol
  ['kl-68', 'Natanzinho', 'kl-fcm', 'Brasil', 84, 'PD', 7, 171],
  ['kl-69', 'Biel Funk', 'kl-fcm', 'Brasil', 82, 'ATA', 9, 179],
  ['kl-70', 'Vagner GOL', 'kl-fcm', 'Brasil', 81, 'GOL', 1, 189],
  ['kl-71', 'Théo ZAG', 'kl-fcm', 'Brasil', 79, 'ZAG', 4, 183],
  ['kl-72', 'Mikael MEI', 'kl-fcm', 'Brasil', 80, 'MEI', 10, 174],
  ['kl-73', 'Pietro VOL', 'kl-fcm', 'Brasil', 78, 'VOL', 5, 181],
  ['kl-74', 'Cauan LD', 'kl-fcm', 'Brasil', 77, 'LD', 2, 175],

  // Wildcards / Estrelas Convidadas
  ['kl-75', 'Falcão 12', 'kl-g3x', 'Brasil', 89, 'MEI', 12, 178],
  ['kl-76', 'Maicon Douglas', 'kl-fur', 'Brasil', 82, 'ZAG', 23, 186],
  ['kl-77', 'Zé Roberto KL', 'kl-real', 'Brasil', 85, 'MC', 11, 172],
  ['kl-78', 'Alessandro GOL', 'kl-den', 'Brasil', 80, 'GOL', 12, 187],
  ['kl-79', 'Jorginho KL', 'kl-loud', 'Brasil', 83, 'VOL', 20, 180],
  ['kl-80', 'Lúcio KL', 'kl-cap', 'Brasil', 82, 'ZAG', 3, 188],
]);
