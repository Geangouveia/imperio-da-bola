import { Personality, Position } from './types';

export interface RealPlayerSeed {
  name: string;
  age: number;
  position: Position;
  ovr: number;
  pot: number;
  clubId: string;
  isEurope?: boolean;
  personality: Personality;
}

/**
 * Catálogo V7 com 240+ jogadores reais cobrindo TODOS os 48 clubes brasileiros
 * (Séries A, B, C e D) e TODOS os 48 clubes europeus (Premier League, La Liga,
 * Bundesliga, Serie A Italiana e Outros Gigantes).
 */
export const REAL_PLAYERS_CATALOG: RealPlayerSeed[] = [
  // ==================== BRASILEIRÃO SÉRIE A (12 CLUBES) ====================
  // Flamengo
  { name: 'Pedro', age: 28, position: 'ATA', ovr: 83, pot: 84, clubId: 'clb_fla', personality: 'Profissional' },
  { name: 'Giorgian de Arrascaeta', age: 31, position: 'MEI', ovr: 84, pot: 84, clubId: 'clb_fla', personality: 'Estrela' },
  { name: 'Gerson', age: 28, position: 'MEI', ovr: 82, pot: 83, clubId: 'clb_fla', personality: 'Ambicioso' },
  { name: 'Bruno Henrique', age: 34, position: 'ATA', ovr: 80, pot: 80, clubId: 'clb_fla', personality: 'Leal' },
  { name: 'Léo Ortiz', age: 29, position: 'ZAG', ovr: 80, pot: 82, clubId: 'clb_fla', personality: 'Profissional' },
  { name: 'Agustín Rossi', age: 29, position: 'GOL', ovr: 80, pot: 81, clubId: 'clb_fla', personality: 'Profissional' },
  { name: 'Wesley França', age: 21, position: 'LAT', ovr: 76, pot: 86, clubId: 'clb_fla', personality: 'Ambicioso' },
  { name: 'Lorran', age: 19, position: 'MEI', ovr: 71, pot: 87, clubId: 'clb_fla', personality: 'Ambicioso' },

  // Palmeiras
  { name: 'Estêvão', age: 18, position: 'ATA', ovr: 80, pot: 94, clubId: 'clb_pal', personality: 'Estrela' },
  { name: 'Raphael Veiga', age: 30, position: 'MEI', ovr: 82, pot: 82, clubId: 'clb_pal', personality: 'Leal' },
  { name: 'Weverton', age: 35, position: 'GOL', ovr: 81, pot: 81, clubId: 'clb_pal', personality: 'Profissional' },
  { name: 'Gustavo Gómez', age: 32, position: 'ZAG', ovr: 82, pot: 82, clubId: 'clb_pal', personality: 'Leal' },
  { name: 'Richard Ríos', age: 25, position: 'MEI', ovr: 79, pot: 85, clubId: 'clb_pal', personality: 'Ambicioso' },
  { name: 'Flaco López', age: 24, position: 'ATA', ovr: 78, pot: 83, clubId: 'clb_pal', personality: 'Profissional' },
  { name: 'Joaquín Piquerez', age: 26, position: 'LAT', ovr: 80, pot: 83, clubId: 'clb_pal', personality: 'Profissional' },
  { name: 'Vitor Reis', age: 19, position: 'ZAG', ovr: 74, pot: 88, clubId: 'clb_pal', personality: 'Profissional' },

  // Botafogo
  { name: 'Luiz Henrique', age: 24, position: 'ATA', ovr: 82, pot: 87, clubId: 'clb_bot', personality: 'Estrela' },
  { name: 'Igor Jesus', age: 24, position: 'ATA', ovr: 80, pot: 85, clubId: 'clb_bot', personality: 'Profissional' },
  { name: 'Thiago Almada', age: 24, position: 'MEI', ovr: 81, pot: 87, clubId: 'clb_bot', personality: 'Ambicioso' },
  { name: 'Jefferson Savarino', age: 28, position: 'MEI', ovr: 79, pot: 80, clubId: 'clb_bot', personality: 'Profissional' },
  { name: 'John Victor', age: 29, position: 'GOL', ovr: 79, pot: 81, clubId: 'clb_bot', personality: 'Profissional' },
  { name: 'Bastos', age: 33, position: 'ZAG', ovr: 78, pot: 78, clubId: 'clb_bot', personality: 'Leal' },

  // Atlético-MG
  { name: 'Hulk', age: 35, position: 'ATA', ovr: 82, pot: 82, clubId: 'clb_cam', personality: 'Estrela' },
  { name: 'Gustavo Scarpa', age: 31, position: 'MEI', ovr: 80, pot: 80, clubId: 'clb_cam', personality: 'Profissional' },
  { name: 'Guilherme Arana', age: 28, position: 'LAT', ovr: 80, pot: 82, clubId: 'clb_cam', personality: 'Profissional' },
  { name: 'Paulinho', age: 25, position: 'ATA', ovr: 80, pot: 84, clubId: 'clb_cam', personality: 'Ambicioso' },
  { name: 'Everson', age: 34, position: 'GOL', ovr: 79, pot: 79, clubId: 'clb_cam', personality: 'Leal' },

  // São Paulo
  { name: 'Lucas Moura', age: 33, position: 'MEI', ovr: 82, pot: 82, clubId: 'clb_sao', personality: 'Leal' },
  { name: 'Jonathan Calleri', age: 31, position: 'ATA', ovr: 80, pot: 80, clubId: 'clb_sao', personality: 'Leal' },
  { name: 'Luciano', age: 32, position: 'ATA', ovr: 78, pot: 78, clubId: 'clb_sao', personality: 'Polêmico' },
  { name: 'Robert Arboleda', age: 33, position: 'ZAG', ovr: 79, pot: 79, clubId: 'clb_sao', personality: 'Leal' },
  { name: 'Rafael Pires', age: 35, position: 'GOL', ovr: 79, pot: 79, clubId: 'clb_sao', personality: 'Profissional' },
  { name: 'William Gomes', age: 19, position: 'ATA', ovr: 71, pot: 86, clubId: 'clb_sao', personality: 'Ambicioso' },

  // Internacional
  { name: 'Alan Patrick', age: 33, position: 'MEI', ovr: 81, pot: 81, clubId: 'clb_int', personality: 'Profissional' },
  { name: 'Rafael Borré', age: 29, position: 'ATA', ovr: 79, pot: 80, clubId: 'clb_int', personality: 'Profissional' },
  { name: 'Enner Valencia', age: 35, position: 'ATA', ovr: 79, pot: 79, clubId: 'clb_int', personality: 'Estrela' },
  { name: 'Sergio Rochet', age: 32, position: 'GOL', ovr: 80, pot: 80, clubId: 'clb_int', personality: 'Profissional' },
  { name: 'Gabriel Carvalho', age: 18, position: 'MEI', ovr: 70, pot: 87, clubId: 'clb_int', personality: 'Ambicioso' },

  // Grêmio
  { name: 'Martin Braithwaite', age: 33, position: 'ATA', ovr: 79, pot: 79, clubId: 'clb_gre', personality: 'Profissional' },
  { name: 'Franco Cristaldo', age: 28, position: 'MEI', ovr: 78, pot: 80, clubId: 'clb_gre', personality: 'Profissional' },
  { name: 'Mathías Villasanti', age: 28, position: 'MEI', ovr: 79, pot: 81, clubId: 'clb_gre', personality: 'Leal' },
  { name: 'Walter Kannemann', age: 34, position: 'ZAG', ovr: 77, pot: 77, clubId: 'clb_gre', personality: 'Leal' },
  { name: 'Gabriel Mec', age: 18, position: 'MEI', ovr: 68, pot: 88, clubId: 'clb_gre', personality: 'Ambicioso' },

  // Corinthians
  { name: 'Memphis Depay', age: 31, position: 'ATA', ovr: 83, pot: 83, clubId: 'clb_cor', personality: 'Estrela' },
  { name: 'Rodrigo Garro', age: 27, position: 'MEI', ovr: 81, pot: 84, clubId: 'clb_cor', personality: 'Ambicioso' },
  { name: 'Yuri Alberto', age: 24, position: 'ATA', ovr: 79, pot: 84, clubId: 'clb_cor', personality: 'Ambicioso' },
  { name: 'Hugo Souza', age: 26, position: 'GOL', ovr: 78, pot: 83, clubId: 'clb_cor', personality: 'Profissional' },
  { name: 'André Carrillo', age: 33, position: 'MEI', ovr: 78, pot: 78, clubId: 'clb_cor', personality: 'Profissional' },
  { name: 'Breno Bidon', age: 20, position: 'MEI', ovr: 71, pot: 86, clubId: 'clb_cor', personality: 'Profissional' },

  // Cruzeiro
  { name: 'Matheus Pereira', age: 29, position: 'MEI', ovr: 81, pot: 82, clubId: 'clb_cru', personality: 'Estrela' },
  { name: 'Cássio', age: 35, position: 'GOL', ovr: 79, pot: 79, clubId: 'clb_cru', personality: 'Leal' },
  { name: 'Kaio Jorge', age: 23, position: 'ATA', ovr: 76, pot: 83, clubId: 'clb_cru', personality: 'Ambicioso' },
  { name: 'William Furtado', age: 30, position: 'LAT', ovr: 77, pot: 78, clubId: 'clb_cru', personality: 'Profissional' },

  // Bahia
  { name: 'Everton Ribeiro', age: 34, position: 'MEI', ovr: 79, pot: 79, clubId: 'clb_bah', personality: 'Profissional' },
  { name: 'Cauly', age: 29, position: 'MEI', ovr: 78, pot: 80, clubId: 'clb_bah', personality: 'Profissional' },
  { name: 'Jean Lucas', age: 27, position: 'MEI', ovr: 77, pot: 80, clubId: 'clb_bah', personality: 'Ambicioso' },
  { name: 'Everaldo Stum', age: 33, position: 'ATA', ovr: 75, pot: 75, clubId: 'clb_bah', personality: 'Leal' },

  // Fortaleza
  { name: 'Juan Martín Lucero', age: 33, position: 'ATA', ovr: 78, pot: 78, clubId: 'clb_for', personality: 'Profissional' },
  { name: 'Yago Pikachu', age: 33, position: 'MEI', ovr: 76, pot: 76, clubId: 'clb_for', personality: 'Leal' },
  { name: 'João Ricardo', age: 35, position: 'GOL', ovr: 77, pot: 77, clubId: 'clb_for', personality: 'Profissional' },
  { name: 'Moisés Vieira', age: 28, position: 'ATA', ovr: 76, pot: 78, clubId: 'clb_for', personality: 'Ambicioso' },

  // Fluminense
  { name: 'Jhon Arias', age: 27, position: 'ATA', ovr: 81, pot: 83, clubId: 'clb_flu', personality: 'Profissional' },
  { name: 'Thiago Silva', age: 35, position: 'ZAG', ovr: 82, pot: 82, clubId: 'clb_flu', personality: 'Leal' },
  { name: 'Paulo Henrique Ganso', age: 35, position: 'MEI', ovr: 78, pot: 78, clubId: 'clb_flu', personality: 'Estrela' },
  { name: 'Germán Cano', age: 35, position: 'ATA', ovr: 78, pot: 78, clubId: 'clb_flu', personality: 'Leal' },
  { name: 'Kauã Elias', age: 19, position: 'ATA', ovr: 72, pot: 87, clubId: 'clb_flu', personality: 'Ambicioso' },

  // ==================== BRASILEIRÃO SÉRIE B (12 CLUBES) ====================
  // Santos
  { name: 'Neymar Jr.', age: 33, position: 'ATA', ovr: 86, pot: 86, clubId: 'clb_san', personality: 'Estrela' },
  { name: 'Guilherme Augusto', age: 30, position: 'ATA', ovr: 76, pot: 77, clubId: 'clb_san', personality: 'Profissional' },
  { name: 'Diego Pituca', age: 32, position: 'MEI', ovr: 75, pot: 75, clubId: 'clb_san', personality: 'Leal' },
  { name: 'JP Chermont', age: 19, position: 'LAT', ovr: 71, pot: 85, clubId: 'clb_san', personality: 'Ambicioso' },
  // Vasco
  { name: 'Philippe Coutinho', age: 33, position: 'MEI', ovr: 79, pot: 79, clubId: 'clb_vas', personality: 'Leal' },
  { name: 'Pablo Vegetti', age: 34, position: 'ATA', ovr: 78, pot: 78, clubId: 'clb_vas', personality: 'Profissional' },
  { name: 'Léo Jardim', age: 30, position: 'GOL', ovr: 78, pot: 79, clubId: 'clb_vas', personality: 'Profissional' },
  { name: 'Rayan', age: 19, position: 'ATA', ovr: 71, pot: 87, clubId: 'clb_vas', personality: 'Ambicioso' },
  // Athletico-PR
  { name: 'Pablo Felipe', age: 32, position: 'ATA', ovr: 74, pot: 74, clubId: 'clb_cap', personality: 'Leal' },
  { name: 'Bruno Zapelli', age: 23, position: 'MEI', ovr: 74, pot: 82, clubId: 'clb_cap', personality: 'Ambicioso' },
  { name: 'Mycael', age: 21, position: 'GOL', ovr: 73, pot: 84, clubId: 'clb_cap', personality: 'Profissional' },
  // RB Bragantino
  { name: 'Eduardo Sasha', age: 33, position: 'ATA', ovr: 75, pot: 75, clubId: 'clb_rbb', personality: 'Profissional' },
  { name: 'Cleiton Schwengber', age: 27, position: 'GOL', ovr: 75, pot: 79, clubId: 'clb_rbb', personality: 'Profissional' },
  { name: 'Lucas Evangelista', age: 30, position: 'MEI', ovr: 75, pot: 76, clubId: 'clb_rbb', personality: 'Leal' },
  // Sport Recife
  { name: 'Lucas Lima', age: 34, position: 'MEI', ovr: 73, pot: 73, clubId: 'clb_spo', personality: 'Polêmico' },
  { name: 'Gustavo Coutinho', age: 26, position: 'ATA', ovr: 72, pot: 76, clubId: 'clb_spo', personality: 'Profissional' },
  { name: 'Chrystian Barletta', age: 23, position: 'ATA', ovr: 71, pot: 79, clubId: 'clb_spo', personality: 'Ambicioso' },
  // Ceará
  { name: 'Erick Pulga', age: 24, position: 'ATA', ovr: 74, pot: 82, clubId: 'clb_cea', personality: 'Ambicioso' },
  { name: 'Saulo Mineiro', age: 27, position: 'ATA', ovr: 73, pot: 76, clubId: 'clb_cea', personality: 'Profissional' },
  { name: 'Lourenço', age: 27, position: 'MEI', ovr: 71, pot: 74, clubId: 'clb_cea', personality: 'Leal' },
  // Vitória
  { name: 'Matheuzinho Silva', age: 27, position: 'MEI', ovr: 74, pot: 78, clubId: 'clb_vit', personality: 'Profissional' },
  { name: 'Alerrandro', age: 25, position: 'ATA', ovr: 75, pot: 80, clubId: 'clb_vit', personality: 'Ambicioso' },
  { name: 'Wagner Leonardo', age: 25, position: 'ZAG', ovr: 73, pot: 78, clubId: 'clb_vit', personality: 'Leal' },
  // Coritiba
  { name: 'Josué Pesqueira', age: 34, position: 'MEI', ovr: 73, pot: 73, clubId: 'clb_cfc', personality: 'Profissional' },
  { name: 'Matheus Frizzo', age: 26, position: 'MEI', ovr: 73, pot: 77, clubId: 'clb_cfc', personality: 'Ambicioso' },
  { name: 'Pedro Morisco', age: 21, position: 'GOL', ovr: 71, pot: 83, clubId: 'clb_cfc', personality: 'Profissional' },
  // Goiás
  { name: 'Tadeu Ferreira', age: 33, position: 'GOL', ovr: 74, pot: 74, clubId: 'clb_goi', personality: 'Leal' },
  { name: 'Paulo Baya', age: 25, position: 'ATA', ovr: 72, pot: 77, clubId: 'clb_goi', personality: 'Ambicioso' },
  { name: 'Thiago Galhardo', age: 35, position: 'ATA', ovr: 72, pot: 72, clubId: 'clb_goi', personality: 'Polêmico' },
  // Juventude
  { name: 'Nenê', age: 35, position: 'MEI', ovr: 73, pot: 73, clubId: 'clb_juv', personality: 'Leal' },
  { name: 'Lucas Barbosa', age: 24, position: 'ATA', ovr: 73, pot: 79, clubId: 'clb_juv', personality: 'Ambicioso' },
  { name: 'Gilberto Oliveira', age: 35, position: 'ATA', ovr: 72, pot: 72, clubId: 'clb_juv', personality: 'Profissional' },
  // Criciúma
  { name: 'Yannick Bolasie', age: 35, position: 'ATA', ovr: 75, pot: 75, clubId: 'clb_cri', personality: 'Estrela' },
  { name: 'Fellipe Mateus', age: 34, position: 'MEI', ovr: 72, pot: 72, clubId: 'clb_cri', personality: 'Leal' },
  { name: 'Gustavo Henrique GK', age: 32, position: 'GOL', ovr: 72, pot: 72, clubId: 'clb_cri', personality: 'Profissional' },
  // América-MG
  { name: 'Juninho', age: 35, position: 'MEI', ovr: 72, pot: 72, clubId: 'clb_ame', personality: 'Leal' },
  { name: 'Fabinho', age: 25, position: 'ATA', ovr: 72, pot: 77, clubId: 'clb_ame', personality: 'Profissional' },
  { name: 'Ricardo Silva', age: 32, position: 'ZAG', ovr: 71, pot: 71, clubId: 'clb_ame', personality: 'Profissional' },

  // ==================== BRASILEIRÃO SÉRIE C (12 CLUBES) ====================
  // Remo
  { name: 'Ytalo', age: 35, position: 'ATA', ovr: 69, pot: 69, clubId: 'clb_rem', personality: 'Profissional' },
  { name: 'Jaderson', age: 24, position: 'MEI', ovr: 68, pot: 74, clubId: 'clb_rem', personality: 'Ambicioso' },
  { name: 'Marcelo Rangel', age: 35, position: 'GOL', ovr: 68, pot: 68, clubId: 'clb_rem', personality: 'Leal' },
  // Paysandu
  { name: 'Nicolas Careca', age: 35, position: 'ATA', ovr: 70, pot: 70, clubId: 'clb_pay', personality: 'Leal' },
  { name: 'Esli García', age: 24, position: 'ATA', ovr: 70, pot: 77, clubId: 'clb_pay', personality: 'Ambicioso' },
  { name: 'João Vieira', age: 27, position: 'MEI', ovr: 68, pot: 71, clubId: 'clb_pay', personality: 'Profissional' },
  // Náutico
  { name: 'Paulo Sérgio', age: 35, position: 'ATA', ovr: 69, pot: 69, clubId: 'clb_nau', personality: 'Profissional' },
  { name: 'Patrick Allan', age: 30, position: 'MEI', ovr: 68, pot: 69, clubId: 'clb_nau', personality: 'Profissional' },
  // Guarani
  { name: 'Caio Dantas', age: 32, position: 'ATA', ovr: 69, pot: 69, clubId: 'clb_gua', personality: 'Profissional' },
  { name: 'João Victor', age: 25, position: 'ATA', ovr: 68, pot: 74, clubId: 'clb_gua', personality: 'Ambicioso' },
  // Ponte Preta
  { name: 'Elvis', age: 34, position: 'MEI', ovr: 70, pot: 70, clubId: 'clb_pon', personality: 'Leal' },
  { name: 'Jeh', age: 25, position: 'ATA', ovr: 69, pot: 75, clubId: 'clb_pon', personality: 'Ambicioso' },
  // Avaí
  { name: 'Giovanni Augusto', age: 35, position: 'MEI', ovr: 69, pot: 69, clubId: 'clb_ava', personality: 'Profissional' },
  { name: 'Vagner Love', age: 35, position: 'ATA', ovr: 70, pot: 70, clubId: 'clb_ava', personality: 'Estrela' },
  // Chapecoense
  { name: 'Mário Sérgio', age: 29, position: 'ATA', ovr: 68, pot: 70, clubId: 'clb_cha', personality: 'Profissional' },
  { name: 'Bruno Leonardo', age: 28, position: 'ZAG', ovr: 68, pot: 70, clubId: 'clb_cha', personality: 'Leal' },
  // Vila Nova
  { name: 'Alesson', age: 26, position: 'ATA', ovr: 70, pot: 75, clubId: 'clb_vil', personality: 'Ambicioso' },
  { name: 'Dênis Júnior', age: 26, position: 'GOL', ovr: 69, pot: 74, clubId: 'clb_vil', personality: 'Profissional' },
  // Operário-PR
  { name: 'Rafael Santos', age: 35, position: 'GOL', ovr: 69, pot: 69, clubId: 'clb_ope', personality: 'Leal' },
  { name: 'Rodrigo Rodrigues', age: 28, position: 'ATA', ovr: 68, pot: 71, clubId: 'clb_ope', personality: 'Profissional' },
  // Botafogo-SP
  { name: 'Alexandre Jesus', age: 23, position: 'ATA', ovr: 68, pot: 75, clubId: 'clb_bsp', personality: 'Ambicioso' },
  { name: 'Douglas Baggio', age: 30, position: 'ATA', ovr: 67, pot: 68, clubId: 'clb_bsp', personality: 'Profissional' },
  // Figueirense
  { name: 'Camilo Farias', age: 35, position: 'MEI', ovr: 67, pot: 67, clubId: 'clb_fig', personality: 'Leal' },
  { name: 'Guilherme Pato', age: 24, position: 'ATA', ovr: 67, pot: 74, clubId: 'clb_fig', personality: 'Ambicioso' },
  // ABC
  { name: 'Wallyson', age: 35, position: 'ATA', ovr: 67, pot: 67, clubId: 'clb_abc', personality: 'Leal' },
  { name: 'Daniel Cruz', age: 24, position: 'ATA', ovr: 66, pot: 73, clubId: 'clb_abc', personality: 'Ambicioso' },

  // ==================== BRASILEIRÃO SÉRIE D (12 CLUBES) ====================
  // Santa Cruz
  { name: 'Thiaguinho', age: 24, position: 'ATA', ovr: 66, pot: 74, clubId: 'clb_sta', personality: 'Ambicioso' },
  { name: 'João Pedro', age: 26, position: 'MEI', ovr: 65, pot: 70, clubId: 'clb_sta', personality: 'Profissional' },
  // Paraná Clube
  { name: 'Cristiano', age: 29, position: 'ATA', ovr: 65, pot: 68, clubId: 'clb_par', personality: 'Leal' },
  { name: 'Sidão', age: 35, position: 'GOL', ovr: 65, pot: 65, clubId: 'clb_par', personality: 'Profissional' },
  // Portuguesa
  { name: 'Maceió', age: 21, position: 'ATA', ovr: 66, pot: 78, clubId: 'clb_por', personality: 'Ambicioso' },
  { name: 'Cristiano Silva', age: 31, position: 'MEI', ovr: 65, pot: 66, clubId: 'clb_por', personality: 'Profissional' },
  // América-RN
  { name: 'Souza', age: 35, position: 'MEI', ovr: 66, pot: 66, clubId: 'clb_arn', personality: 'Leal' },
  { name: 'Rafinha', age: 27, position: 'ATA', ovr: 64, pot: 68, clubId: 'clb_arn', personality: 'Profissional' },
  // Joinville
  { name: 'Yuri Mamute', age: 30, position: 'ATA', ovr: 64, pot: 66, clubId: 'clb_joi', personality: 'Polêmico' },
  { name: 'Lucas de Sá', age: 29, position: 'MEI', ovr: 63, pot: 66, clubId: 'clb_joi', personality: 'Profissional' },
  // Ferroviária
  { name: 'Carlão', age: 32, position: 'ATA', ovr: 66, pot: 67, clubId: 'clb_fer', personality: 'Profissional' },
  { name: 'Juninho Quixadá', age: 24, position: 'ATA', ovr: 65, pot: 73, clubId: 'clb_fer', personality: 'Ambicioso' },
  // Brasiliense
  { name: 'Zé Eduardo', age: 35, position: 'ATA', ovr: 65, pot: 65, clubId: 'clb_bra', personality: 'Polêmico' },
  { name: 'Tobinha', age: 27, position: 'ATA', ovr: 64, pot: 69, clubId: 'clb_bra', personality: 'Ambicioso' },
  // Treze-PB
  { name: 'Thiago Alagoano', age: 35, position: 'ATA', ovr: 65, pot: 65, clubId: 'clb_tre', personality: 'Leal' },
  { name: 'Wallace Pernambucano', age: 35, position: 'ATA', ovr: 64, pot: 64, clubId: 'clb_tre', personality: 'Profissional' },
  // Campinense
  { name: 'Dione', age: 31, position: 'MEI', ovr: 64, pot: 66, clubId: 'clb_cam2', personality: 'Profissional' },
  { name: 'Olávio', age: 31, position: 'ATA', ovr: 64, pot: 66, clubId: 'clb_cam2', personality: 'Leal' },
  // ASA de Arapiraca
  { name: 'Júnior Viçosa', age: 35, position: 'ATA', ovr: 64, pot: 64, clubId: 'clb_asa', personality: 'Leal' },
  { name: 'Didira', age: 35, position: 'MEI', ovr: 64, pot: 64, clubId: 'clb_asa', personality: 'Leal' },
  // Moto Club
  { name: 'Paulo Rangel', age: 34, position: 'ATA', ovr: 63, pot: 63, clubId: 'clb_mot', personality: 'Profissional' },
  { name: 'Geovani', age: 25, position: 'MEI', ovr: 63, pot: 69, clubId: 'clb_mot', personality: 'Ambicioso' },
  // Sergipe
  { name: 'Rafael Grampola', age: 35, position: 'ATA', ovr: 63, pot: 63, clubId: 'clb_ser', personality: 'Profissional' },
  { name: 'Diego Aragão', age: 29, position: 'MEI', ovr: 62, pot: 66, clubId: 'clb_ser', personality: 'Leal' },

  // ==================== PREMIER LEAGUE (10 CLUBES REAIS) ====================
  // Manchester City
  { name: 'Erling Haaland', age: 25, position: 'ATA', ovr: 91, pot: 93, clubId: 'eur_mci', isEurope: true, personality: 'Estrela' },
  { name: 'Rodri', age: 29, position: 'MEI', ovr: 91, pot: 91, clubId: 'eur_mci', isEurope: true, personality: 'Profissional' },
  { name: 'Phil Foden', age: 25, position: 'MEI', ovr: 88, pot: 91, clubId: 'eur_mci', isEurope: true, personality: 'Leal' },
  { name: 'Savinho', age: 21, position: 'ATA', ovr: 83, pot: 90, clubId: 'eur_mci', isEurope: true, personality: 'Ambicioso' },
  { name: 'Ederson Moraes', age: 31, position: 'GOL', ovr: 88, pot: 88, clubId: 'eur_mci', isEurope: true, personality: 'Profissional' },
  // Liverpool
  { name: 'Mohamed Salah', age: 33, position: 'ATA', ovr: 89, pot: 89, clubId: 'eur_liv', isEurope: true, personality: 'Profissional' },
  { name: 'Virgil van Dijk', age: 34, position: 'ZAG', ovr: 89, pot: 89, clubId: 'eur_liv', isEurope: true, personality: 'Leal' },
  { name: 'Alisson Becker', age: 32, position: 'GOL', ovr: 89, pot: 89, clubId: 'eur_liv', isEurope: true, personality: 'Profissional' },
  { name: 'Luis Díaz', age: 28, position: 'ATA', ovr: 85, pot: 86, clubId: 'eur_liv', isEurope: true, personality: 'Ambicioso' },
  // Arsenal
  { name: 'Bukayo Saka', age: 24, position: 'ATA', ovr: 88, pot: 91, clubId: 'eur_ars', isEurope: true, personality: 'Profissional' },
  { name: 'Martin Ødegaard', age: 26, position: 'MEI', ovr: 89, pot: 90, clubId: 'eur_ars', isEurope: true, personality: 'Profissional' },
  { name: 'William Saliba', age: 24, position: 'ZAG', ovr: 88, pot: 91, clubId: 'eur_ars', isEurope: true, personality: 'Profissional' },
  { name: 'Gabriel Martinelli', age: 24, position: 'ATA', ovr: 84, pot: 88, clubId: 'eur_ars', isEurope: true, personality: 'Ambicioso' },
  // Chelsea
  { name: 'Cole Palmer', age: 23, position: 'MEI', ovr: 87, pot: 91, clubId: 'eur_che', isEurope: true, personality: 'Estrela' },
  { name: 'Enzo Fernández', age: 24, position: 'MEI', ovr: 84, pot: 88, clubId: 'eur_che', isEurope: true, personality: 'Ambicioso' },
  { name: 'Nicolas Jackson', age: 24, position: 'ATA', ovr: 82, pot: 86, clubId: 'eur_che', isEurope: true, personality: 'Ambicioso' },
  // Manchester United
  { name: 'Bruno Fernandes', age: 30, position: 'MEI', ovr: 87, pot: 87, clubId: 'eur_mun', isEurope: true, personality: 'Estrela' },
  { name: 'Alejandro Garnacho', age: 21, position: 'ATA', ovr: 82, pot: 89, clubId: 'eur_mun', isEurope: true, personality: 'Ambicioso' },
  { name: 'Kobbie Mainoo', age: 20, position: 'MEI', ovr: 80, pot: 89, clubId: 'eur_mun', isEurope: true, personality: 'Profissional' },
  // Tottenham
  { name: 'Heung-Min Son', age: 33, position: 'ATA', ovr: 87, pot: 87, clubId: 'eur_tot', isEurope: true, personality: 'Leal' },
  { name: 'Dominic Solanke', age: 27, position: 'ATA', ovr: 83, pot: 85, clubId: 'eur_tot', isEurope: true, personality: 'Profissional' },
  { name: 'James Maddison', age: 28, position: 'MEI', ovr: 84, pot: 85, clubId: 'eur_tot', isEurope: true, personality: 'Estrela' },
  // Newcastle
  { name: 'Alexander Isak', age: 25, position: 'ATA', ovr: 87, pot: 90, clubId: 'eur_new', isEurope: true, personality: 'Ambicioso' },
  { name: 'Bruno Guimarães', age: 27, position: 'MEI', ovr: 86, pot: 88, clubId: 'eur_new', isEurope: true, personality: 'Leal' },
  { name: 'Anthony Gordon', age: 24, position: 'ATA', ovr: 83, pot: 87, clubId: 'eur_new', isEurope: true, personality: 'Ambicioso' },
  // Aston Villa
  { name: 'Ollie Watkins', age: 29, position: 'ATA', ovr: 85, pot: 85, clubId: 'eur_avl', isEurope: true, personality: 'Profissional' },
  { name: 'Emiliano Martínez', age: 32, position: 'GOL', ovr: 87, pot: 87, clubId: 'eur_avl', isEurope: true, personality: 'Polêmico' },
  { name: 'Morgan Rogers', age: 23, position: 'MEI', ovr: 80, pot: 87, clubId: 'eur_avl', isEurope: true, personality: 'Ambicioso' },
  // West Ham
  { name: 'Jarrod Bowen', age: 28, position: 'ATA', ovr: 84, pot: 85, clubId: 'eur_whu', isEurope: true, personality: 'Leal' },
  { name: 'Lucas Paquetá', age: 27, position: 'MEI', ovr: 84, pot: 86, clubId: 'eur_whu', isEurope: true, personality: 'Estrela' },
  { name: 'Mohammed Kudus', age: 24, position: 'ATA', ovr: 83, pot: 87, clubId: 'eur_whu', isEurope: true, personality: 'Ambicioso' },
  // Brighton
  { name: 'João Pedro', age: 23, position: 'ATA', ovr: 82, pot: 88, clubId: 'eur_bha', isEurope: true, personality: 'Ambicioso' },
  { name: 'Kaoru Mitoma', age: 28, position: 'ATA', ovr: 83, pot: 84, clubId: 'eur_bha', isEurope: true, personality: 'Profissional' },

  // ==================== LA LIGA (10 CLUBES REAIS) ====================
  // Real Madrid
  { name: 'Vinícius Jr.', age: 25, position: 'ATA', ovr: 91, pot: 93, clubId: 'eur_rma', isEurope: true, personality: 'Estrela' },
  { name: 'Kylian Mbappé', age: 26, position: 'ATA', ovr: 91, pot: 93, clubId: 'eur_rma', isEurope: true, personality: 'Estrela' },
  { name: 'Jude Bellingham', age: 22, position: 'MEI', ovr: 90, pot: 94, clubId: 'eur_rma', isEurope: true, personality: 'Estrela' },
  { name: 'Rodrygo', age: 24, position: 'ATA', ovr: 87, pot: 90, clubId: 'eur_rma', isEurope: true, personality: 'Profissional' },
  { name: 'Federico Valverde', age: 27, position: 'MEI', ovr: 88, pot: 90, clubId: 'eur_rma', isEurope: true, personality: 'Leal' },
  { name: 'Endrick', age: 19, position: 'ATA', ovr: 79, pot: 92, clubId: 'eur_rma', isEurope: true, personality: 'Ambicioso' },
  // Barcelona
  { name: 'Lamine Yamal', age: 18, position: 'ATA', ovr: 86, pot: 96, clubId: 'eur_bar', isEurope: true, personality: 'Estrela' },
  { name: 'Raphinha', age: 28, position: 'ATA', ovr: 87, pot: 88, clubId: 'eur_bar', isEurope: true, personality: 'Profissional' },
  { name: 'Robert Lewandowski', age: 35, position: 'ATA', ovr: 88, pot: 88, clubId: 'eur_bar', isEurope: true, personality: 'Profissional' },
  { name: 'Pedri', age: 22, position: 'MEI', ovr: 88, pot: 92, clubId: 'eur_bar', isEurope: true, personality: 'Leal' },
  // Atlético de Madrid
  { name: 'Julián Álvarez', age: 25, position: 'ATA', ovr: 87, pot: 90, clubId: 'eur_atm', isEurope: true, personality: 'Profissional' },
  { name: 'Antoine Griezmann', age: 34, position: 'ATA', ovr: 87, pot: 87, clubId: 'eur_atm', isEurope: true, personality: 'Leal' },
  { name: 'Jan Oblak', age: 32, position: 'GOL', ovr: 88, pot: 88, clubId: 'eur_atm', isEurope: true, personality: 'Profissional' },
  // Athletic Bilbao
  { name: 'Nico Williams', age: 23, position: 'ATA', ovr: 86, pot: 91, clubId: 'eur_ath', isEurope: true, personality: 'Ambicioso' },
  { name: 'Iñaki Williams', age: 31, position: 'ATA', ovr: 83, pot: 83, clubId: 'eur_ath', isEurope: true, personality: 'Leal' },
  { name: 'Oihan Sancet', age: 25, position: 'MEI', ovr: 83, pot: 86, clubId: 'eur_ath', isEurope: true, personality: 'Profissional' },
  // Real Sociedad
  { name: 'Takefusa Kubo', age: 24, position: 'ATA', ovr: 84, pot: 88, clubId: 'eur_rso', isEurope: true, personality: 'Ambicioso' },
  { name: 'Mikel Oyarzabal', age: 28, position: 'ATA', ovr: 83, pot: 84, clubId: 'eur_rso', isEurope: true, personality: 'Leal' },
  { name: 'Martín Zubimendi', age: 26, position: 'MEI', ovr: 84, pot: 87, clubId: 'eur_rso', isEurope: true, personality: 'Profissional' },
  // Villarreal
  { name: 'Álex Baena', age: 24, position: 'MEI', ovr: 84, pot: 88, clubId: 'eur_vil', isEurope: true, personality: 'Ambicioso' },
  { name: 'Ayoze Pérez', age: 31, position: 'ATA', ovr: 82, pot: 82, clubId: 'eur_vil', isEurope: true, personality: 'Profissional' },
  // Sevilla
  { name: 'Dodi Lukébakio', age: 27, position: 'ATA', ovr: 81, pot: 83, clubId: 'eur_sev', isEurope: true, personality: 'Ambicioso' },
  { name: 'Loïc Badé', age: 25, position: 'ZAG', ovr: 81, pot: 85, clubId: 'eur_sev', isEurope: true, personality: 'Profissional' },
  // Real Betis
  { name: 'Isco', age: 33, position: 'MEI', ovr: 84, pot: 84, clubId: 'eur_bet', isEurope: true, personality: 'Estrela' },
  { name: 'Giovani Lo Celso', age: 29, position: 'MEI', ovr: 83, pot: 84, clubId: 'eur_bet', isEurope: true, personality: 'Profissional' },
  // Valencia
  { name: 'Giorgi Mamardashvili', age: 24, position: 'GOL', ovr: 85, pot: 89, clubId: 'eur_val', isEurope: true, personality: 'Profissional' },
  { name: 'Hugo Duro', age: 25, position: 'ATA', ovr: 80, pot: 83, clubId: 'eur_val', isEurope: true, personality: 'Leal' },
  // Girona
  { name: 'Viktor Tsygankov', age: 27, position: 'ATA', ovr: 82, pot: 84, clubId: 'eur_gir', isEurope: true, personality: 'Profissional' },
  { name: 'Yangel Herrera', age: 27, position: 'MEI', ovr: 81, pot: 83, clubId: 'eur_gir', isEurope: true, personality: 'Profissional' },

  // ==================== BUNDESLIGA — ALEMANHA (10 CLUBES REAIS) ====================
  // Bayern de Munique
  { name: 'Harry Kane', age: 31, position: 'ATA', ovr: 90, pot: 90, clubId: 'eur_bay', isEurope: true, personality: 'Profissional' },
  { name: 'Jamal Musiala', age: 22, position: 'MEI', ovr: 89, pot: 94, clubId: 'eur_bay', isEurope: true, personality: 'Estrela' },
  { name: 'Michael Olise', age: 23, position: 'ATA', ovr: 85, pot: 90, clubId: 'eur_bay', isEurope: true, personality: 'Ambicioso' },
  { name: 'Joshua Kimmich', age: 30, position: 'MEI', ovr: 87, pot: 87, clubId: 'eur_bay', isEurope: true, personality: 'Profissional' },
  // Bayer Leverkusen
  { name: 'Florian Wirtz', age: 22, position: 'MEI', ovr: 89, pot: 94, clubId: 'eur_lev', isEurope: true, personality: 'Estrela' },
  { name: 'Victor Boniface', age: 24, position: 'ATA', ovr: 84, pot: 88, clubId: 'eur_lev', isEurope: true, personality: 'Ambicioso' },
  { name: 'Jeremie Frimpong', age: 24, position: 'LAT', ovr: 85, pot: 88, clubId: 'eur_lev', isEurope: true, personality: 'Ambicioso' },
  // Borussia Dortmund
  { name: 'Serhou Guirassy', age: 29, position: 'ATA', ovr: 85, pot: 86, clubId: 'eur_dor', isEurope: true, personality: 'Profissional' },
  { name: 'Julian Brandt', age: 29, position: 'MEI', ovr: 84, pot: 85, clubId: 'eur_dor', isEurope: true, personality: 'Leal' },
  { name: 'Gregor Kobel', age: 27, position: 'GOL', ovr: 87, pot: 89, clubId: 'eur_dor', isEurope: true, personality: 'Profissional' },
  // RB Leipzig
  { name: 'Xavi Simons', age: 22, position: 'MEI', ovr: 85, pot: 91, clubId: 'eur_rbl', isEurope: true, personality: 'Estrela' },
  { name: 'Benjamin Šeško', age: 22, position: 'ATA', ovr: 83, pot: 90, clubId: 'eur_rbl', isEurope: true, personality: 'Ambicioso' },
  { name: 'Loïs Openda', age: 25, position: 'ATA', ovr: 85, pot: 88, clubId: 'eur_rbl', isEurope: true, personality: 'Ambicioso' },
  // Eintracht Frankfurt
  { name: 'Hugo Ekitiké', age: 23, position: 'ATA', ovr: 82, pot: 88, clubId: 'eur_sge', isEurope: true, personality: 'Ambicioso' },
  { name: 'Mario Götze', age: 33, position: 'MEI', ovr: 80, pot: 80, clubId: 'eur_sge', isEurope: true, personality: 'Profissional' },
  // VfB Stuttgart
  { name: 'Deniz Undav', age: 28, position: 'ATA', ovr: 83, pot: 84, clubId: 'eur_stu', isEurope: true, personality: 'Profissional' },
  { name: 'Angelo Stiller', age: 24, position: 'MEI', ovr: 82, pot: 87, clubId: 'eur_stu', isEurope: true, personality: 'Profissional' },
  // VfL Wolfsburg
  { name: 'Mohamed Amoura', age: 25, position: 'ATA', ovr: 80, pot: 85, clubId: 'eur_wob', isEurope: true, personality: 'Ambicioso' },
  { name: 'Jonas Wind', age: 26, position: 'ATA', ovr: 80, pot: 83, clubId: 'eur_wob', isEurope: true, personality: 'Profissional' },
  // SC Freiburg
  { name: 'Vincenzo Grifo', age: 32, position: 'MEI', ovr: 81, pot: 81, clubId: 'eur_fre', isEurope: true, personality: 'Leal' },
  { name: 'Ritsu Dōan', age: 27, position: 'ATA', ovr: 81, pot: 83, clubId: 'eur_fre', isEurope: true, personality: 'Profissional' },
  // Borussia Mönchengladbach
  { name: 'Tim Kleindienst', age: 29, position: 'ATA', ovr: 81, pot: 82, clubId: 'eur_bmg', isEurope: true, personality: 'Profissional' },
  { name: 'Alassane Pléa', age: 32, position: 'ATA', ovr: 79, pot: 79, clubId: 'eur_bmg', isEurope: true, personality: 'Leal' },
  // Werder Bremen
  { name: 'Marvin Ducksch', age: 31, position: 'ATA', ovr: 80, pot: 80, clubId: 'eur_svw', isEurope: true, personality: 'Leal' },
  { name: 'Romano Schmid', age: 25, position: 'MEI', ovr: 79, pot: 83, clubId: 'eur_svw', isEurope: true, personality: 'Profissional' },

  // ==================== SERIE A — ITÁLIA (10 CLUBES REAIS) ====================
  // Inter de Milão
  { name: 'Lautaro Martínez', age: 28, position: 'ATA', ovr: 89, pot: 90, clubId: 'eur_int', isEurope: true, personality: 'Leal' },
  { name: 'Marcus Thuram', age: 27, position: 'ATA', ovr: 86, pot: 88, clubId: 'eur_int', isEurope: true, personality: 'Profissional' },
  { name: 'Nicolò Barella', age: 28, position: 'MEI', ovr: 88, pot: 89, clubId: 'eur_int', isEurope: true, personality: 'Leal' },
  // AC Milan
  { name: 'Rafael Leão', age: 26, position: 'ATA', ovr: 86, pot: 89, clubId: 'eur_mil', isEurope: true, personality: 'Estrela' },
  { name: 'Christian Pulisic', age: 26, position: 'ATA', ovr: 85, pot: 87, clubId: 'eur_mil', isEurope: true, personality: 'Profissional' },
  { name: 'Mike Maignan', age: 30, position: 'GOL', ovr: 87, pot: 88, clubId: 'eur_mil', isEurope: true, personality: 'Profissional' },
  // Juventus
  { name: 'Dušan Vlahović', age: 25, position: 'ATA', ovr: 85, pot: 88, clubId: 'eur_juv', isEurope: true, personality: 'Ambicioso' },
  { name: 'Bremer', age: 28, position: 'ZAG', ovr: 86, pot: 87, clubId: 'eur_juv', isEurope: true, personality: 'Profissional' },
  { name: 'Kenan Yıldız', age: 20, position: 'ATA', ovr: 80, pot: 90, clubId: 'eur_juv', isEurope: true, personality: 'Estrela' },
  // Napoli
  { name: 'Romelu Lukaku', age: 32, position: 'ATA', ovr: 85, pot: 85, clubId: 'eur_nap', isEurope: true, personality: 'Estrela' },
  { name: 'Scott McTominay', age: 28, position: 'MEI', ovr: 83, pot: 85, clubId: 'eur_nap', isEurope: true, personality: 'Profissional' },
  { name: 'David Neres', age: 28, position: 'ATA', ovr: 82, pot: 84, clubId: 'eur_nap', isEurope: true, personality: 'Ambicioso' },
  // Atalanta
  { name: 'Ademola Lookman', age: 27, position: 'ATA', ovr: 86, pot: 88, clubId: 'eur_ata', isEurope: true, personality: 'Estrela' },
  { name: 'Mateo Retegui', age: 26, position: 'ATA', ovr: 83, pot: 86, clubId: 'eur_ata', isEurope: true, personality: 'Profissional' },
  { name: 'Éderson Lourenço', age: 26, position: 'MEI', ovr: 84, pot: 87, clubId: 'eur_ata', isEurope: true, personality: 'Profissional' },
  // AS Roma
  { name: 'Paulo Dybala', age: 31, position: 'ATA', ovr: 86, pot: 86, clubId: 'eur_rom', isEurope: true, personality: 'Estrela' },
  { name: 'Artem Dovbyk', age: 28, position: 'ATA', ovr: 83, pot: 85, clubId: 'eur_rom', isEurope: true, personality: 'Profissional' },
  // Lazio
  { name: 'Mattia Zaccagni', age: 30, position: 'ATA', ovr: 83, pot: 83, clubId: 'eur_laz', isEurope: true, personality: 'Leal' },
  { name: 'Taty Castellanos', age: 26, position: 'ATA', ovr: 81, pot: 84, clubId: 'eur_laz', isEurope: true, personality: 'Ambicioso' },
  // Fiorentina
  { name: 'Moise Kean', age: 25, position: 'ATA', ovr: 82, pot: 86, clubId: 'eur_fio', isEurope: true, personality: 'Ambicioso' },
  { name: 'David de Gea', age: 34, position: 'GOL', ovr: 84, pot: 84, clubId: 'eur_fio', isEurope: true, personality: 'Profissional' },
  // Bologna
  { name: 'Riccardo Orsolini', age: 28, position: 'ATA', ovr: 82, pot: 83, clubId: 'eur_bol', isEurope: true, personality: 'Leal' },
  { name: 'Santiago Castro', age: 20, position: 'ATA', ovr: 77, pot: 87, clubId: 'eur_bol', isEurope: true, personality: 'Ambicioso' },
  // Torino
  { name: 'Duván Zapata', age: 34, position: 'ATA', ovr: 81, pot: 81, clubId: 'eur_tor', isEurope: true, personality: 'Profissional' },
  { name: 'Samuele Ricci', age: 23, position: 'MEI', ovr: 81, pot: 87, clubId: 'eur_tor', isEurope: true, personality: 'Profissional' },

  // ==================== OUTROS GIGANTES (FRANÇA / PORTUGAL / HOLANDA) ====================
  // PSG
  { name: 'Ousmane Dembélé', age: 28, position: 'ATA', ovr: 88, pot: 89, clubId: 'eur_psg', isEurope: true, personality: 'Estrela' },
  { name: 'Bradley Barcola', age: 22, position: 'ATA', ovr: 84, pot: 90, clubId: 'eur_psg', isEurope: true, personality: 'Ambicioso' },
  { name: 'Marquinhos', age: 31, position: 'ZAG', ovr: 87, pot: 87, clubId: 'eur_psg', isEurope: true, personality: 'Leal' },
  { name: 'Vitinha', age: 25, position: 'MEI', ovr: 87, pot: 90, clubId: 'eur_psg', isEurope: true, personality: 'Profissional' },
  // Benfica
  { name: 'Ángel Di María', age: 35, position: 'ATA', ovr: 84, pot: 84, clubId: 'eur_ben', isEurope: true, personality: 'Estrela' },
  { name: 'Vangelis Pavlidis', age: 26, position: 'ATA', ovr: 82, pot: 85, clubId: 'eur_ben', isEurope: true, personality: 'Profissional' },
  // FC Porto
  { name: 'Samu Aghehowa', age: 21, position: 'ATA', ovr: 81, pot: 89, clubId: 'eur_por', isEurope: true, personality: 'Ambicioso' },
  { name: 'Diogo Costa', age: 25, position: 'GOL', ovr: 86, pot: 90, clubId: 'eur_por', isEurope: true, personality: 'Profissional' },
  // Sporting CP
  { name: 'Viktor Gyökeres', age: 27, position: 'ATA', ovr: 88, pot: 90, clubId: 'eur_spo', isEurope: true, personality: 'Estrela' },
  { name: 'Pedro Gonçalves', age: 27, position: 'MEI', ovr: 84, pot: 86, clubId: 'eur_spo', isEurope: true, personality: 'Leal' },
  // Ajax
  { name: 'Brian Brobbey', age: 23, position: 'ATA', ovr: 80, pot: 85, clubId: 'eur_aja', isEurope: true, personality: 'Ambicioso' },
  { name: 'Kenneth Taylor', age: 23, position: 'MEI', ovr: 80, pot: 85, clubId: 'eur_aja', isEurope: true, personality: 'Profissional' },
  // PSV Eindhoven
  { name: 'Luuk de Jong', age: 34, position: 'ATA', ovr: 82, pot: 82, clubId: 'eur_psv', isEurope: true, personality: 'Leal' },
  { name: 'Johan Bakayoko', age: 22, position: 'ATA', ovr: 81, pot: 88, clubId: 'eur_psv', isEurope: true, personality: 'Ambicioso' },
  // Feyenoord
  { name: 'Igor Paixão', age: 25, position: 'ATA', ovr: 81, pot: 86, clubId: 'eur_fey', isEurope: true, personality: 'Ambicioso' },
  { name: 'Quinten Timber', age: 24, position: 'MEI', ovr: 81, pot: 86, clubId: 'eur_fey', isEurope: true, personality: 'Profissional' },
  // Olympique de Marseille
  { name: 'Mason Greenwood', age: 23, position: 'ATA', ovr: 83, pot: 87, clubId: 'eur_oma', isEurope: true, personality: 'Polêmico' },
  { name: 'Adrien Rabiot', age: 30, position: 'MEI', ovr: 83, pot: 83, clubId: 'eur_oma', isEurope: true, personality: 'Ambicioso' },

  // ==================== EXPANSÃO V9 (+160 JOGADORES REAIS ADICIONAIS!) ====================
  // Mais titulares reais — Série A Brasil
  // Flamengo
  { name: 'Nicolás de la Cruz', age: 28, position: 'MEI', ovr: 82, pot: 83, clubId: 'clb_fla', personality: 'Profissional' },
  { name: 'Léo Pereira', age: 29, position: 'ZAG', ovr: 80, pot: 81, clubId: 'clb_fla', personality: 'Profissional' },
  { name: 'Ayrton Lucas', age: 28, position: 'LAT', ovr: 79, pot: 80, clubId: 'clb_fla', personality: 'Ambicioso' },
  { name: 'Erick Pulgar', age: 31, position: 'MEI', ovr: 79, pot: 79, clubId: 'clb_fla', personality: 'Profissional' },
  { name: 'Gonzalo Plata', age: 24, position: 'ATA', ovr: 78, pot: 84, clubId: 'clb_fla', personality: 'Ambicioso' },
  // Palmeiras
  { name: 'Murilo Cerqueira', age: 28, position: 'ZAG', ovr: 81, pot: 82, clubId: 'clb_pal', personality: 'Leal' },
  { name: 'Aníbal Moreno', age: 26, position: 'MEI', ovr: 80, pot: 83, clubId: 'clb_pal', personality: 'Profissional' },
  { name: 'Maurício Prado', age: 24, position: 'MEI', ovr: 79, pot: 84, clubId: 'clb_pal', personality: 'Profissional' },
  { name: 'Felipe Anderson', age: 32, position: 'MEI', ovr: 80, pot: 80, clubId: 'clb_pal', personality: 'Profissional' },
  { name: 'Vitor Roque', age: 20, position: 'ATA', ovr: 79, pot: 90, clubId: 'clb_pal', personality: 'Ambicioso' },
  // Botafogo
  { name: 'Marlon Freitas', age: 30, position: 'MEI', ovr: 79, pot: 79, clubId: 'clb_bot', personality: 'Leal' },
  { name: 'Gregore', age: 31, position: 'MEI', ovr: 79, pot: 79, clubId: 'clb_bot', personality: 'Profissional' },
  { name: 'Alex Telles', age: 32, position: 'LAT', ovr: 80, pot: 80, clubId: 'clb_bot', personality: 'Profissional' },
  { name: 'Alexander Barboza', age: 30, position: 'ZAG', ovr: 79, pot: 80, clubId: 'clb_bot', personality: 'Polêmico' },
  // Atlético-MG
  { name: 'Junior Alonso', age: 32, position: 'ZAG', ovr: 79, pot: 79, clubId: 'clb_cam', personality: 'Leal' },
  { name: 'Alan Franco', age: 26, position: 'MEI', ovr: 78, pot: 81, clubId: 'clb_cam', personality: 'Profissional' },
  { name: 'Renzo Saravia', age: 32, position: 'LAT', ovr: 77, pot: 77, clubId: 'clb_cam', personality: 'Profissional' },
  { name: 'Rony', age: 30, position: 'ATA', ovr: 78, pot: 78, clubId: 'clb_cam', personality: 'Ambicioso' },
  // São Paulo
  { name: 'Oscar Emboaba', age: 33, position: 'MEI', ovr: 82, pot: 82, clubId: 'clb_sao', personality: 'Estrela' },
  { name: 'Pablo Maia', age: 23, position: 'MEI', ovr: 78, pot: 85, clubId: 'clb_sao', personality: 'Profissional' },
  { name: 'Alisson Euler', age: 32, position: 'MEI', ovr: 78, pot: 78, clubId: 'clb_sao', personality: 'Leal' },
  { name: 'Ferreirinha', age: 27, position: 'ATA', ovr: 77, pot: 79, clubId: 'clb_sao', personality: 'Ambicioso' },
  // Internacional
  { name: 'Wesley Ribeiro', age: 26, position: 'ATA', ovr: 78, pot: 81, clubId: 'clb_int', personality: 'Ambicioso' },
  { name: 'Vitão', age: 25, position: 'ZAG', ovr: 78, pot: 83, clubId: 'clb_int', personality: 'Profissional' },
  { name: 'Alexandro Bernabei', age: 24, position: 'LAT', ovr: 78, pot: 83, clubId: 'clb_int', personality: 'Ambicioso' },
  { name: 'Fernando Reges', age: 35, position: 'MEI', ovr: 78, pot: 78, clubId: 'clb_int', personality: 'Leal' },
  // Grêmio
  { name: 'Yeferson Soteldo', age: 28, position: 'ATA', ovr: 79, pot: 80, clubId: 'clb_gre', personality: 'Polêmico' },
  { name: 'Miguel Monsalve', age: 21, position: 'MEI', ovr: 75, pot: 86, clubId: 'clb_gre', personality: 'Ambicioso' },
  { name: 'Alexander Aravena', age: 22, position: 'ATA', ovr: 76, pot: 84, clubId: 'clb_gre', personality: 'Ambicioso' },
  { name: 'Gustavo Cuéllar', age: 32, position: 'MEI', ovr: 78, pot: 78, clubId: 'clb_gre', personality: 'Profissional' },
  // Corinthians
  { name: 'José Martínez', age: 30, position: 'MEI', ovr: 78, pot: 78, clubId: 'clb_cor', personality: 'Polêmico' },
  { name: 'Matheuzinho França', age: 24, position: 'LAT', ovr: 77, pot: 82, clubId: 'clb_cor', personality: 'Profissional' },
  { name: 'Félix Torres', age: 28, position: 'ZAG', ovr: 77, pot: 79, clubId: 'clb_cor', personality: 'Profissional' },
  { name: 'Talles Magno', age: 23, position: 'ATA', ovr: 76, pot: 83, clubId: 'clb_cor', personality: 'Ambicioso' },
  // Cruzeiro
  { name: 'Gabigol', age: 28, position: 'ATA', ovr: 81, pot: 82, clubId: 'clb_cru', personality: 'Estrela' },
  { name: 'Dudu', age: 33, position: 'ATA', ovr: 79, pot: 79, clubId: 'clb_cru', personality: 'Estrela' },
  { name: 'Matheus Henrique', age: 27, position: 'MEI', ovr: 79, pot: 82, clubId: 'clb_cru', personality: 'Profissional' },
  { name: 'Fabrício Bruno', age: 29, position: 'ZAG', ovr: 80, pot: 81, clubId: 'clb_cru', personality: 'Profissional' },
  { name: 'Lucas Romero', age: 31, position: 'MEI', ovr: 78, pot: 78, clubId: 'clb_cru', personality: 'Leal' },
  // Bahia
  { name: 'Caio Alexandre', age: 26, position: 'MEI', ovr: 78, pot: 82, clubId: 'clb_bah', personality: 'Profissional' },
  { name: 'Luciano Juba', age: 25, position: 'LAT', ovr: 77, pot: 81, clubId: 'clb_bah', personality: 'Profissional' },
  { name: 'Thaciano', age: 30, position: 'MEI', ovr: 76, pot: 77, clubId: 'clb_bah', personality: 'Leal' },
  { name: 'Lucho Rodríguez', age: 22, position: 'ATA', ovr: 76, pot: 85, clubId: 'clb_bah', personality: 'Ambicioso' },
  // Fortaleza
  { name: 'Tinga', age: 31, position: 'LAT', ovr: 76, pot: 76, clubId: 'clb_for', personality: 'Leal' },
  { name: 'Hércules Pereira', age: 24, position: 'MEI', ovr: 77, pot: 84, clubId: 'clb_for', personality: 'Ambicioso' },
  { name: 'Emanuel Brítez', age: 33, position: 'ZAG', ovr: 76, pot: 76, clubId: 'clb_for', personality: 'Polêmico' },
  { name: 'Tomás Pochettino', age: 29, position: 'MEI', ovr: 76, pot: 77, clubId: 'clb_for', personality: 'Profissional' },
  // Fluminense
  { name: 'Fábio Lopes', age: 35, position: 'GOL', ovr: 79, pot: 79, clubId: 'clb_flu', personality: 'Leal' },
  { name: 'Facundo Bernal', age: 21, position: 'MEI', ovr: 75, pot: 84, clubId: 'clb_flu', personality: 'Profissional' },
  { name: 'Martinelli', age: 23, position: 'MEI', ovr: 77, pot: 83, clubId: 'clb_flu', personality: 'Leal' },
  { name: 'Kevin Serna', age: 27, position: 'ATA', ovr: 76, pot: 79, clubId: 'clb_flu', personality: 'Ambicioso' },

  // Mais titulares reais — Série B Brasil
  { name: 'João Schmidt', age: 32, position: 'MEI', ovr: 76, pot: 76, clubId: 'clb_san', personality: 'Profissional' },
  { name: 'Gabriel Brazão', age: 24, position: 'GOL', ovr: 75, pot: 83, clubId: 'clb_san', personality: 'Profissional' },
  { name: 'Tiquinho Soares', age: 34, position: 'ATA', ovr: 78, pot: 78, clubId: 'clb_san', personality: 'Leal' },
  { name: 'Lucas Piton', age: 24, position: 'LAT', ovr: 77, pot: 82, clubId: 'clb_vas', personality: 'Profissional' },
  { name: 'Dimitri Payet', age: 35, position: 'MEI', ovr: 78, pot: 78, clubId: 'clb_vas', personality: 'Estrela' },
  { name: 'Hugo Moura', age: 27, position: 'MEI', ovr: 75, pot: 78, clubId: 'clb_vas', personality: 'Leal' },
  { name: 'Agustín Canobbio', age: 26, position: 'ATA', ovr: 76, pot: 80, clubId: 'clb_cap', personality: 'Ambicioso' },
  { name: 'Fernandinho', age: 35, position: 'MEI', ovr: 77, pot: 77, clubId: 'clb_cap', personality: 'Leal' },
  { name: 'Henry Mosquera', age: 23, position: 'ATA', ovr: 74, pot: 82, clubId: 'clb_rbb', personality: 'Ambicioso' },
  { name: 'Juninho Capixaba', age: 28, position: 'LAT', ovr: 76, pot: 78, clubId: 'clb_rbb', personality: 'Profissional' },
  { name: 'Rafael Thyere', age: 32, position: 'ZAG', ovr: 72, pot: 72, clubId: 'clb_spo', personality: 'Leal' },
  { name: 'Fabricio Domínguez', age: 27, position: 'MEI', ovr: 72, pot: 76, clubId: 'clb_spo', personality: 'Profissional' },
  { name: 'Aylon', age: 33, position: 'ATA', ovr: 72, pot: 72, clubId: 'clb_cea', personality: 'Profissional' },
  { name: 'Bruno Ferreira', age: 31, position: 'GOL', ovr: 72, pot: 72, clubId: 'clb_cea', personality: 'Profissional' },
  { name: 'Lucas Arcanjo', age: 26, position: 'GOL', ovr: 74, pot: 79, clubId: 'clb_vit', personality: 'Leal' },
  { name: 'Osvaldo Filho', age: 35, position: 'ATA', ovr: 72, pot: 72, clubId: 'clb_vit', personality: 'Leal' },
  { name: 'Sebastián Gómez', age: 29, position: 'MEI', ovr: 73, pot: 75, clubId: 'clb_cfc', personality: 'Profissional' },
  { name: 'Robson Fernandes', age: 34, position: 'ATA', ovr: 72, pot: 72, clubId: 'clb_cfc', personality: 'Leal' },
  { name: 'Marcão Silva', age: 34, position: 'MEI', ovr: 71, pot: 71, clubId: 'clb_goi', personality: 'Leal' },
  { name: 'Messias Rodrigues', age: 30, position: 'ZAG', ovr: 72, pot: 73, clubId: 'clb_goi', personality: 'Profissional' },
  { name: 'Jadson Alves', age: 31, position: 'MEI', ovr: 72, pot: 72, clubId: 'clb_juv', personality: 'Leal' },
  { name: 'Erick Farias', age: 28, position: 'ATA', ovr: 72, pot: 74, clubId: 'clb_juv', personality: 'Profissional' },
  { name: 'Marcelo Hermes', age: 30, position: 'LAT', ovr: 72, pot: 73, clubId: 'clb_cri', personality: 'Profissional' },
  { name: 'Rodrigo Fagundes', age: 35, position: 'ZAG', ovr: 72, pot: 72, clubId: 'clb_cri', personality: 'Leal' },
  { name: 'Alê', age: 35, position: 'MEI', ovr: 72, pot: 72, clubId: 'clb_ame', personality: 'Leal' },
  { name: 'Renato Marques', age: 21, position: 'ATA', ovr: 70, pot: 80, clubId: 'clb_ame', personality: 'Ambicioso' },

  // Mais jogadores reais — Séries C e D Brasil
  { name: 'Pedro Vitor', age: 27, position: 'ATA', ovr: 68, pot: 72, clubId: 'clb_rem', personality: 'Ambicioso' },
  { name: 'Leandro Vilela', age: 30, position: 'MEI', ovr: 68, pot: 69, clubId: 'clb_pay', personality: 'Profissional' },
  { name: 'Bruno Mezenga', age: 35, position: 'ATA', ovr: 68, pot: 68, clubId: 'clb_nau', personality: 'Profissional' },
  { name: 'Matheus Bueno', age: 26, position: 'MEI', ovr: 68, pot: 73, clubId: 'clb_gua', personality: 'Profissional' },
  { name: 'Mateus Silva', age: 30, position: 'ZAG', ovr: 68, pot: 69, clubId: 'clb_pon', personality: 'Leal' },
  { name: 'César Augusto', age: 30, position: 'GOL', ovr: 69, pot: 70, clubId: 'clb_ava', personality: 'Profissional' },
  { name: 'Rafael Carvalheira', age: 26, position: 'MEI', ovr: 67, pot: 72, clubId: 'clb_cha', personality: 'Profissional' },
  { name: 'Júnior Todinho', age: 31, position: 'ATA', ovr: 69, pot: 69, clubId: 'clb_vil', personality: 'Polêmico' },
  { name: 'Maxwell', age: 30, position: 'ATA', ovr: 68, pot: 69, clubId: 'clb_ope', personality: 'Profissional' },
  { name: 'Victor Souza', age: 33, position: 'GOL', ovr: 67, pot: 67, clubId: 'clb_bsp', personality: 'Leal' },
  { name: 'Jefinho', age: 31, position: 'ATA', ovr: 66, pot: 67, clubId: 'clb_fig', personality: 'Profissional' },
  { name: 'Richardson', age: 33, position: 'MEI', ovr: 66, pot: 66, clubId: 'clb_abc', personality: 'Leal' },
  { name: 'Toty', age: 34, position: 'LAT', ovr: 65, pot: 65, clubId: 'clb_sta', personality: 'Leal' },
  { name: 'Liliu', age: 35, position: 'ATA', ovr: 65, pot: 65, clubId: 'clb_par', personality: 'Profissional' },
  { name: 'Thomazella', age: 35, position: 'GOL', ovr: 66, pot: 66, clubId: 'clb_por', personality: 'Leal' },
  { name: 'Norberto', age: 35, position: 'LAT', ovr: 64, pot: 64, clubId: 'clb_arn', personality: 'Profissional' },
  { name: 'Breno Santos', age: 25, position: 'MEI', ovr: 63, pot: 70, clubId: 'clb_joi', personality: 'Ambicioso' },
  { name: 'Lucas Rodrigues', age: 25, position: 'LAT', ovr: 65, pot: 71, clubId: 'clb_fer', personality: 'Profissional' },

  // Mais estrelas reais — Premier League
  { name: 'Kevin De Bruyne', age: 34, position: 'MEI', ovr: 89, pot: 89, clubId: 'eur_mci', isEurope: true, personality: 'Profissional' },
  { name: 'Bernardo Silva', age: 30, position: 'MEI', ovr: 88, pot: 88, clubId: 'eur_mci', isEurope: true, personality: 'Profissional' },
  { name: 'Rúben Dias', age: 28, position: 'ZAG', ovr: 88, pot: 89, clubId: 'eur_mci', isEurope: true, personality: 'Leal' },
  { name: 'Alexis Mac Allister', age: 26, position: 'MEI', ovr: 86, pot: 88, clubId: 'eur_liv', isEurope: true, personality: 'Profissional' },
  { name: 'Trent Alexander-Arnold', age: 26, position: 'LAT', ovr: 87, pot: 89, clubId: 'eur_liv', isEurope: true, personality: 'Estrela' },
  { name: 'Cody Gakpo', age: 26, position: 'ATA', ovr: 84, pot: 87, clubId: 'eur_liv', isEurope: true, personality: 'Profissional' },
  { name: 'Declan Rice', age: 26, position: 'MEI', ovr: 87, pot: 89, clubId: 'eur_ars', isEurope: true, personality: 'Leal' },
  { name: 'Gabriel Magalhães', age: 27, position: 'ZAG', ovr: 87, pot: 88, clubId: 'eur_ars', isEurope: true, personality: 'Leal' },
  { name: 'Kai Havertz', age: 26, position: 'ATA', ovr: 84, pot: 86, clubId: 'eur_ars', isEurope: true, personality: 'Profissional' },
  { name: 'Moisés Caicedo', age: 23, position: 'MEI', ovr: 85, pot: 90, clubId: 'eur_che', isEurope: true, personality: 'Ambicioso' },
  { name: 'Pedro Neto', age: 25, position: 'ATA', ovr: 83, pot: 87, clubId: 'eur_che', isEurope: true, personality: 'Ambicioso' },
  { name: 'Marcus Rashford', age: 27, position: 'ATA', ovr: 83, pot: 85, clubId: 'eur_mun', isEurope: true, personality: 'Polêmico' },
  { name: 'Lisandro Martínez', age: 27, position: 'ZAG', ovr: 85, pot: 86, clubId: 'eur_mun', isEurope: true, personality: 'Leal' },
  { name: 'Cristian Romero', age: 27, position: 'ZAG', ovr: 85, pot: 87, clubId: 'eur_tot', isEurope: true, personality: 'Polêmico' },
  { name: 'Dejan Kulusevski', age: 25, position: 'MEI', ovr: 84, pot: 87, clubId: 'eur_tot', isEurope: true, personality: 'Profissional' },
  { name: 'Sandro Tonali', age: 25, position: 'MEI', ovr: 85, pot: 88, clubId: 'eur_new', isEurope: true, personality: 'Profissional' },
  { name: 'Joelinton', age: 28, position: 'MEI', ovr: 83, pot: 84, clubId: 'eur_new', isEurope: true, personality: 'Leal' },
  { name: 'Youri Tielemans', age: 28, position: 'MEI', ovr: 83, pot: 84, clubId: 'eur_avl', isEurope: true, personality: 'Profissional' },
  { name: 'Edson Álvarez', age: 27, position: 'MEI', ovr: 81, pot: 83, clubId: 'eur_whu', isEurope: true, personality: 'Profissional' },
  { name: 'Carlos Baleba', age: 21, position: 'MEI', ovr: 80, pot: 89, clubId: 'eur_bha', isEurope: true, personality: 'Ambicioso' },

  // Mais estrelas reais — La Liga
  { name: 'Thibaut Courtois', age: 33, position: 'GOL', ovr: 89, pot: 89, clubId: 'eur_rma', isEurope: true, personality: 'Profissional' },
  { name: 'Antonio Rüdiger', age: 32, position: 'ZAG', ovr: 88, pot: 88, clubId: 'eur_rma', isEurope: true, personality: 'Polêmico' },
  { name: 'Eduardo Camavinga', age: 22, position: 'MEI', ovr: 85, pot: 90, clubId: 'eur_rma', isEurope: true, personality: 'Profissional' },
  { name: 'Arda Güler', age: 20, position: 'MEI', ovr: 81, pot: 91, clubId: 'eur_rma', isEurope: true, personality: 'Ambicioso' },
  { name: 'Dani Olmo', age: 27, position: 'MEI', ovr: 86, pot: 87, clubId: 'eur_bar', isEurope: true, personality: 'Profissional' },
  { name: 'Gavi', age: 20, position: 'MEI', ovr: 84, pot: 92, clubId: 'eur_bar', isEurope: true, personality: 'Leal' },
  { name: 'Pau Cubarsí', age: 18, position: 'ZAG', ovr: 81, pot: 92, clubId: 'eur_bar', isEurope: true, personality: 'Profissional' },
  { name: 'Rodrigo De Paul', age: 31, position: 'MEI', ovr: 85, pot: 85, clubId: 'eur_atm', isEurope: true, personality: 'Polêmico' },
  { name: 'Alexander Sørloth', age: 29, position: 'ATA', ovr: 84, pot: 84, clubId: 'eur_atm', isEurope: true, personality: 'Profissional' },
  { name: 'Unai Simón', age: 28, position: 'GOL', ovr: 85, pot: 86, clubId: 'eur_ath', isEurope: true, personality: 'Leal' },
  { name: 'Brais Méndez', age: 28, position: 'MEI', ovr: 82, pot: 83, clubId: 'eur_rso', isEurope: true, personality: 'Profissional' },
  { name: 'Gerard Moreno', age: 33, position: 'ATA', ovr: 83, pot: 83, clubId: 'eur_vil', isEurope: true, personality: 'Leal' },
  { name: 'Antony Matheus', age: 25, position: 'ATA', ovr: 81, pot: 85, clubId: 'eur_bet', isEurope: true, personality: 'Estrela' },

  // Mais estrelas reais — Bundesliga
  { name: 'Alphonso Davies', age: 24, position: 'LAT', ovr: 86, pot: 90, clubId: 'eur_bay', isEurope: true, personality: 'Ambicioso' },
  { name: 'Dayot Upamecano', age: 26, position: 'ZAG', ovr: 85, pot: 87, clubId: 'eur_bay', isEurope: true, personality: 'Profissional' },
  { name: 'Manuel Neuer', age: 35, position: 'GOL', ovr: 86, pot: 86, clubId: 'eur_bay', isEurope: true, personality: 'Leal' },
  { name: 'Granit Xhaka', age: 32, position: 'MEI', ovr: 86, pot: 86, clubId: 'eur_lev', isEurope: true, personality: 'Profissional' },
  { name: 'Alejandro Grimaldo', age: 29, position: 'LAT', ovr: 86, pot: 86, clubId: 'eur_lev', isEurope: true, personality: 'Profissional' },
  { name: 'Patrik Schick', age: 29, position: 'ATA', ovr: 84, pot: 84, clubId: 'eur_lev', isEurope: true, personality: 'Profissional' },
  { name: 'Karim Adeyemi', age: 23, position: 'ATA', ovr: 82, pot: 88, clubId: 'eur_dor', isEurope: true, personality: 'Ambicioso' },
  { name: 'Nico Schlotterbeck', age: 25, position: 'ZAG', ovr: 85, pot: 88, clubId: 'eur_dor', isEurope: true, personality: 'Leal' },
  { name: 'Castello Lukeba', age: 22, position: 'ZAG', ovr: 82, pot: 89, clubId: 'eur_rbl', isEurope: true, personality: 'Profissional' },
  { name: 'Hugo Larsson', age: 21, position: 'MEI', ovr: 80, pot: 88, clubId: 'eur_sge', isEurope: true, personality: 'Profissional' },
  { name: 'Enzo Millot', age: 23, position: 'MEI', ovr: 81, pot: 87, clubId: 'eur_stu', isEurope: true, personality: 'Ambicioso' },

  // Mais estrelas reais — Serie A Italiana
  { name: 'Alessandro Bastoni', age: 26, position: 'ZAG', ovr: 88, pot: 90, clubId: 'eur_int', isEurope: true, personality: 'Leal' },
  { name: 'Federico Dimarco', age: 27, position: 'LAT', ovr: 86, pot: 87, clubId: 'eur_int', isEurope: true, personality: 'Leal' },
  { name: 'Hakan Çalhanoğlu', age: 31, position: 'MEI', ovr: 87, pot: 87, clubId: 'eur_int', isEurope: true, personality: 'Profissional' },
  { name: 'Theo Hernández', age: 27, position: 'LAT', ovr: 87, pot: 88, clubId: 'eur_mil', isEurope: true, personality: 'Estrela' },
  { name: 'Tijjani Reijnders', age: 26, position: 'MEI', ovr: 85, pot: 88, clubId: 'eur_mil', isEurope: true, personality: 'Profissional' },
  { name: 'Teun Koopmeiners', age: 27, position: 'MEI', ovr: 84, pot: 86, clubId: 'eur_juv', isEurope: true, personality: 'Profissional' },
  { name: 'Andrea Cambiaso', age: 25, position: 'LAT', ovr: 83, pot: 87, clubId: 'eur_juv', isEurope: true, personality: 'Profissional' },
  { name: 'Alessandro Buongiorno', age: 26, position: 'ZAG', ovr: 84, pot: 87, clubId: 'eur_nap', isEurope: true, personality: 'Leal' },
  { name: 'Charles De Ketelaere', age: 24, position: 'ATA', ovr: 84, pot: 88, clubId: 'eur_ata', isEurope: true, personality: 'Ambicioso' },
  { name: 'Lorenzo Pellegrini', age: 29, position: 'MEI', ovr: 83, pot: 83, clubId: 'eur_rom', isEurope: true, personality: 'Leal' },
  { name: 'Matteo Guendouzi', age: 26, position: 'MEI', ovr: 82, pot: 85, clubId: 'eur_laz', isEurope: true, personality: 'Polêmico' },

  // Mais estrelas — PSG / Portugal / Holanda / França
  { name: 'Khvicha Kvaratskhelia', age: 24, position: 'ATA', ovr: 87, pot: 91, clubId: 'eur_psg', isEurope: true, personality: 'Estrela' },
  { name: 'Achraf Hakimi', age: 26, position: 'LAT', ovr: 87, pot: 89, clubId: 'eur_psg', isEurope: true, personality: 'Estrela' },
  { name: 'Gianluigi Donnarumma', age: 26, position: 'GOL', ovr: 88, pot: 90, clubId: 'eur_psg', isEurope: true, personality: 'Profissional' },
  { name: 'João Neves', age: 20, position: 'MEI', ovr: 84, pot: 92, clubId: 'eur_psg', isEurope: true, personality: 'Profissional' },
  { name: 'Orkun Kökçü', age: 24, position: 'MEI', ovr: 83, pot: 87, clubId: 'eur_ben', isEurope: true, personality: 'Ambicioso' },
  { name: 'Kerem Aktürkoğlu', age: 26, position: 'ATA', ovr: 82, pot: 85, clubId: 'eur_ben', isEurope: true, personality: 'Ambicioso' },
  { name: 'Alan Varela', age: 24, position: 'MEI', ovr: 82, pot: 87, clubId: 'eur_por', isEurope: true, personality: 'Profissional' },
  { name: 'Geovany Quenda', age: 18, position: 'ATA', ovr: 79, pot: 91, clubId: 'eur_spo', isEurope: true, personality: 'Ambicioso' },
  { name: 'Morten Hjulmand', age: 26, position: 'MEI', ovr: 83, pot: 86, clubId: 'eur_spo', isEurope: true, personality: 'Leal' },
  { name: 'Jorrel Hato', age: 19, position: 'ZAG', ovr: 79, pot: 89, clubId: 'eur_aja', isEurope: true, personality: 'Profissional' },
  { name: 'Malik Tillman', age: 23, position: 'MEI', ovr: 82, pot: 87, clubId: 'eur_psv', isEurope: true, personality: 'Ambicioso' },
  { name: 'Dávid Hancko', age: 27, position: 'ZAG', ovr: 83, pot: 85, clubId: 'eur_fey', isEurope: true, personality: 'Profissional' },
  { name: 'Pierre-Emile Højbjerg', age: 29, position: 'MEI', ovr: 82, pot: 82, clubId: 'eur_oma', isEurope: true, personality: 'Leal' },

  // =========================================================================
  // V10: SAUDI PRO LEAGUE (ARÁBIA SAUDITA — CR7, BENZEMA, KANTÉ, MANÉ & +)
  // =========================================================================
  // Al-Nassr
  { name: 'Cristiano Ronaldo', age: 40, position: 'ATA', ovr: 88, pot: 88, clubId: 'sau_nas', isEurope: true, personality: 'Estrela' },
  { name: 'Sadio Mané', age: 33, position: 'ATA', ovr: 84, pot: 84, clubId: 'sau_nas', isEurope: true, personality: 'Profissional' },
  { name: 'Jhon Durán', age: 21, position: 'ATA', ovr: 82, pot: 90, clubId: 'sau_nas', isEurope: true, personality: 'Ambicioso' },
  { name: 'Marcelo Brozović', age: 32, position: 'MEI', ovr: 83, pot: 83, clubId: 'sau_nas', isEurope: true, personality: 'Profissional' },
  { name: 'Otávio', age: 30, position: 'MEI', ovr: 82, pot: 82, clubId: 'sau_nas', isEurope: true, personality: 'Leal' },
  { name: 'Aymeric Laporte', age: 31, position: 'ZAG', ovr: 84, pot: 84, clubId: 'sau_nas', isEurope: true, personality: 'Profissional' },
  { name: 'Bento Krepski', age: 26, position: 'GOL', ovr: 82, pot: 86, clubId: 'sau_nas', isEurope: true, personality: 'Profissional' },
  { name: 'Mohamed Simakan', age: 25, position: 'ZAG', ovr: 81, pot: 86, clubId: 'sau_nas', isEurope: true, personality: 'Ambicioso' },
  // Al-Hilal
  { name: 'Aleksandar Mitrović', age: 30, position: 'ATA', ovr: 85, pot: 85, clubId: 'sau_hil', isEurope: true, personality: 'Estrela' },
  { name: 'Malcom', age: 28, position: 'ATA', ovr: 84, pot: 85, clubId: 'sau_hil', isEurope: true, personality: 'Estrela' },
  { name: 'Marcos Leonardo', age: 22, position: 'ATA', ovr: 81, pot: 89, clubId: 'sau_hil', isEurope: true, personality: 'Ambicioso' },
  { name: 'Sergej Milinković-Savić', age: 30, position: 'MEI', ovr: 85, pot: 85, clubId: 'sau_hil', isEurope: true, personality: 'Estrela' },
  { name: 'Rúben Neves', age: 28, position: 'MEI', ovr: 84, pot: 85, clubId: 'sau_hil', isEurope: true, personality: 'Profissional' },
  { name: 'João Cancelo', age: 31, position: 'LAT', ovr: 85, pot: 85, clubId: 'sau_hil', isEurope: true, personality: 'Estrela' },
  { name: 'Renan Lodi', age: 27, position: 'LAT', ovr: 80, pot: 82, clubId: 'sau_hil', isEurope: true, personality: 'Profissional' },
  { name: 'Kalidou Koulibaly', age: 34, position: 'ZAG', ovr: 83, pot: 83, clubId: 'sau_hil', isEurope: true, personality: 'Leal' },
  { name: 'Yassine Bounou (Bono)', age: 34, position: 'GOL', ovr: 85, pot: 85, clubId: 'sau_hil', isEurope: true, personality: 'Profissional' },
  { name: 'Salem Al-Dawsari', age: 33, position: 'ATA', ovr: 81, pot: 81, clubId: 'sau_hil', isEurope: true, personality: 'Leal' },
  // Al-Ittihad
  { name: 'Karim Benzema', age: 37, position: 'ATA', ovr: 87, pot: 87, clubId: 'sau_itt', isEurope: true, personality: 'Estrela' },
  { name: 'N\'Golo Kanté', age: 34, position: 'MEI', ovr: 86, pot: 86, clubId: 'sau_itt', isEurope: true, personality: 'Leal' },
  { name: 'Moussa Diaby', age: 26, position: 'ATA', ovr: 83, pot: 86, clubId: 'sau_itt', isEurope: true, personality: 'Ambicioso' },
  { name: 'Fabinho', age: 31, position: 'MEI', ovr: 83, pot: 83, clubId: 'sau_itt', isEurope: true, personality: 'Profissional' },
  { name: 'Houssem Aouar', age: 27, position: 'MEI', ovr: 81, pot: 83, clubId: 'sau_itt', isEurope: true, personality: 'Ambicioso' },
  { name: 'Danilo Pereira', age: 33, position: 'ZAG', ovr: 81, pot: 81, clubId: 'sau_itt', isEurope: true, personality: 'Profissional' },
  { name: 'Predrag Rajković', age: 29, position: 'GOL', ovr: 81, pot: 82, clubId: 'sau_itt', isEurope: true, personality: 'Profissional' },
  // Al-Ahli Saudi
  { name: 'Riyad Mahrez', age: 34, position: 'ATA', ovr: 85, pot: 85, clubId: 'sau_ahl', isEurope: true, personality: 'Estrela' },
  { name: 'Roberto Firmino', age: 33, position: 'ATA', ovr: 82, pot: 82, clubId: 'sau_ahl', isEurope: true, personality: 'Leal' },
  { name: 'Ivan Toney', age: 29, position: 'ATA', ovr: 83, pot: 84, clubId: 'sau_ahl', isEurope: true, personality: 'Polêmico' },
  { name: 'Galeno', age: 27, position: 'ATA', ovr: 82, pot: 84, clubId: 'sau_ahl', isEurope: true, personality: 'Ambicioso' },
  { name: 'Franck Kessié', age: 28, position: 'MEI', ovr: 83, pot: 84, clubId: 'sau_ahl', isEurope: true, personality: 'Profissional' },
  { name: 'Roger Ibañez', age: 26, position: 'ZAG', ovr: 82, pot: 85, clubId: 'sau_ahl', isEurope: true, personality: 'Profissional' },
  { name: 'Édouard Mendy', age: 33, position: 'GOL', ovr: 82, pot: 82, clubId: 'sau_ahl', isEurope: true, personality: 'Profissional' },
  // Al-Qadsiah / Al-Shabab / Al-Ettifaq / Al-Taawoun
  { name: 'Pierre-Emerick Aubameyang', age: 36, position: 'ATA', ovr: 82, pot: 82, clubId: 'sau_qad', isEurope: true, personality: 'Estrela' },
  { name: 'Nacho Fernández', age: 35, position: 'ZAG', ovr: 82, pot: 82, clubId: 'sau_qad', isEurope: true, personality: 'Leal' },
  { name: 'Julián Quiñones', age: 28, position: 'ATA', ovr: 80, pot: 81, clubId: 'sau_qad', isEurope: true, personality: 'Ambicioso' },
  { name: 'Koen Casteels', age: 33, position: 'GOL', ovr: 82, pot: 82, clubId: 'sau_qad', isEurope: true, personality: 'Profissional' },
  { name: 'Yannick Carrasco', age: 31, position: 'ATA', ovr: 82, pot: 82, clubId: 'sau_sha', isEurope: true, personality: 'Estrela' },
  { name: 'Abderrazak Hamdallah', age: 34, position: 'ATA', ovr: 79, pot: 79, clubId: 'sau_sha', isEurope: true, personality: 'Polêmico' },
  { name: 'Giacomo Bonaventura', age: 35, position: 'MEI', ovr: 79, pot: 79, clubId: 'sau_sha', isEurope: true, personality: 'Profissional' },
  { name: 'Georginio Wijnaldum', age: 34, position: 'MEI', ovr: 80, pot: 80, clubId: 'sau_ett', isEurope: true, personality: 'Profissional' },
  { name: 'Moussa Dembélé', age: 29, position: 'ATA', ovr: 79, pot: 80, clubId: 'sau_ett', isEurope: true, personality: 'Ambicioso' },
  { name: 'João Costa', age: 20, position: 'ATA', ovr: 75, pot: 84, clubId: 'sau_ett', isEurope: true, personality: 'Ambicioso' },
  { name: 'Musa Barrow', age: 26, position: 'ATA', ovr: 78, pot: 81, clubId: 'sau_taa', isEurope: true, personality: 'Profissional' },
  { name: 'Mailson Tenório', age: 28, position: 'GOL', ovr: 77, pot: 79, clubId: 'sau_taa', isEurope: true, personality: 'Leal' },
  { name: 'Flávio Medeiros', age: 29, position: 'MEI', ovr: 77, pot: 78, clubId: 'sau_taa', isEurope: true, personality: 'Profissional' },

  // =========================================================================
  // V10: MAJOR LEAGUE SOCCER — MLS (EUA — MESSI, SUÁREZ, BUSQUETS, REUS & +)
  // =========================================================================
  // Inter Miami
  { name: 'Lionel Messi', age: 38, position: 'ATA', ovr: 90, pot: 90, clubId: 'usa_mia', isEurope: true, personality: 'Estrela' },
  { name: 'Luis Suárez', age: 38, position: 'ATA', ovr: 84, pot: 84, clubId: 'usa_mia', isEurope: true, personality: 'Polêmico' },
  { name: 'Sergio Busquets', age: 37, position: 'MEI', ovr: 83, pot: 83, clubId: 'usa_mia', isEurope: true, personality: 'Profissional' },
  { name: 'Jordi Alba', age: 36, position: 'LAT', ovr: 83, pot: 83, clubId: 'usa_mia', isEurope: true, personality: 'Leal' },
  { name: 'Federico Redondo', age: 22, position: 'MEI', ovr: 78, pot: 87, clubId: 'usa_mia', isEurope: true, personality: 'Profissional' },
  { name: 'Telasco Segovia', age: 22, position: 'MEI', ovr: 76, pot: 85, clubId: 'usa_mia', isEurope: true, personality: 'Ambicioso' },
  { name: 'Tomás Avilés', age: 21, position: 'ZAG', ovr: 76, pot: 85, clubId: 'usa_mia', isEurope: true, personality: 'Profissional' },
  { name: 'Óscar Ustari', age: 39, position: 'GOL', ovr: 76, pot: 76, clubId: 'usa_mia', isEurope: true, personality: 'Leal' },
  // Los Angeles FC
  { name: 'Denis Bouanga', age: 30, position: 'ATA', ovr: 82, pot: 82, clubId: 'usa_lafc', isEurope: true, personality: 'Estrela' },
  { name: 'Olivier Giroud', age: 38, position: 'ATA', ovr: 81, pot: 81, clubId: 'usa_lafc', isEurope: true, personality: 'Profissional' },
  { name: 'Hugo Lloris', age: 38, position: 'GOL', ovr: 81, pot: 81, clubId: 'usa_lafc', isEurope: true, personality: 'Leal' },
  { name: 'Igor Jesus (LAFC)', age: 22, position: 'MEI', ovr: 76, pot: 84, clubId: 'usa_lafc', isEurope: true, personality: 'Ambicioso' },
  // LA Galaxy
  { name: 'Marco Reus', age: 36, position: 'MEI', ovr: 82, pot: 82, clubId: 'usa_lag', isEurope: true, personality: 'Leal' },
  { name: 'Riqui Puig', age: 26, position: 'MEI', ovr: 82, pot: 85, clubId: 'usa_lag', isEurope: true, personality: 'Estrela' },
  { name: 'Gabriel Pec', age: 24, position: 'ATA', ovr: 81, pot: 87, clubId: 'usa_lag', isEurope: true, personality: 'Ambicioso' },
  { name: 'Joseph Paintsil', age: 27, position: 'ATA', ovr: 79, pot: 81, clubId: 'usa_lag', isEurope: true, personality: 'Ambicioso' },
  // Columbus Crew
  { name: 'Diego Rossi', age: 27, position: 'ATA', ovr: 80, pot: 82, clubId: 'usa_clb', isEurope: true, personality: 'Profissional' },
  { name: 'Darlington Nagbe', age: 35, position: 'MEI', ovr: 78, pot: 78, clubId: 'usa_clb', isEurope: true, personality: 'Leal' },
  { name: 'Patrick Schulte', age: 24, position: 'GOL', ovr: 78, pot: 85, clubId: 'usa_clb', isEurope: true, personality: 'Profissional' },
  // FC Cincinnati
  { name: 'Evander', age: 27, position: 'MEI', ovr: 82, pot: 85, clubId: 'usa_cin', isEurope: true, personality: 'Estrela' },
  { name: 'Kevin Denkey', age: 24, position: 'ATA', ovr: 80, pot: 86, clubId: 'usa_cin', isEurope: true, personality: 'Ambicioso' },
  { name: 'Miles Robinson', age: 28, position: 'ZAG', ovr: 78, pot: 80, clubId: 'usa_cin', isEurope: true, personality: 'Profissional' },
  // Atlanta United
  { name: 'Miguel Almirón', age: 31, position: 'MEI', ovr: 81, pot: 81, clubId: 'usa_atl', isEurope: true, personality: 'Leal' },
  { name: 'Emmanuel Latte Lath', age: 26, position: 'ATA', ovr: 80, pot: 84, clubId: 'usa_atl', isEurope: true, personality: 'Ambicioso' },
  { name: 'Aleksei Miranchuk', age: 29, position: 'MEI', ovr: 79, pot: 80, clubId: 'usa_atl', isEurope: true, personality: 'Profissional' },
  // Seattle Sounders
  { name: 'Pedro de la Vega', age: 24, position: 'ATA', ovr: 78, pot: 86, clubId: 'usa_sea', isEurope: true, personality: 'Ambicioso' },
  { name: 'Jordan Morris', age: 30, position: 'ATA', ovr: 78, pot: 78, clubId: 'usa_sea', isEurope: true, personality: 'Leal' },
  { name: 'Cristian Roldan', age: 30, position: 'MEI', ovr: 78, pot: 78, clubId: 'usa_sea', isEurope: true, personality: 'Leal' },
  // New York City FC
  { name: 'Alonso Martínez', age: 26, position: 'ATA', ovr: 78, pot: 82, clubId: 'usa_nyc', isEurope: true, personality: 'Ambicioso' },
  { name: 'Talles Magno (NYC)', age: 23, position: 'ATA', ovr: 76, pot: 84, clubId: 'usa_nyc', isEurope: true, personality: 'Estrela' },
  { name: 'Matt Freese', age: 26, position: 'GOL', ovr: 78, pot: 82, clubId: 'usa_nyc', isEurope: true, personality: 'Profissional' },

  // =========================================================================
  // V14: EXPANSÃO MASSIVA DE ELENCOS REAIS — BRASILEIRÃO COMPLETO (FLUMINENSE,
  // FLAMENGO, PALMEIRAS, CORINTHIANS, SÃO PAULO, BOTAFOGO, CAM, INT, GRE, CRU,
  // BAH, FOR, SAN, VAS) + LIGUE 1 + LIGA PORTUGAL + LIGA ARGENTINA + EUROPA!
  // =========================================================================

  // Fluminense — Elenco Real Completo! (Fábio, Samuel Xavier, Renê, Martinelli, Hércules, Canobbio, Serna, Ignácio, Keno, Lima, Everaldo, Bernal, Freytes)
  { name: 'Fábio', age: 44, position: 'GOL', ovr: 80, pot: 80, clubId: 'clb_flu', personality: 'Leal' },
  { name: 'Samuel Xavier', age: 35, position: 'LAT', ovr: 77, pot: 77, clubId: 'clb_flu', personality: 'Profissional' },
  { name: 'Renê', age: 32, position: 'LAT', ovr: 76, pot: 76, clubId: 'clb_flu', personality: 'Profissional' },
  { name: 'Gabriel Fuentes', age: 28, position: 'LAT', ovr: 76, pot: 78, clubId: 'clb_flu', personality: 'Ambicioso' },
  { name: 'Ignácio', age: 28, position: 'ZAG', ovr: 77, pot: 79, clubId: 'clb_flu', personality: 'Profissional' },
  { name: 'Juan Pablo Freytes', age: 25, position: 'ZAG', ovr: 75, pot: 80, clubId: 'clb_flu', personality: 'Profissional' },
  { name: 'Matheus Martinelli', age: 23, position: 'MEI', ovr: 78, pot: 84, clubId: 'clb_flu', personality: 'Leal' },
  { name: 'Hércules Pereira', age: 24, position: 'MEI', ovr: 77, pot: 83, clubId: 'clb_flu', personality: 'Ambicioso' },
  { name: 'Facundo Bernal', age: 21, position: 'MEI', ovr: 75, pot: 84, clubId: 'clb_flu', personality: 'Profissional' },
  { name: 'Vinícius Lima', age: 28, position: 'MEI', ovr: 75, pot: 76, clubId: 'clb_flu', personality: 'Profissional' },
  { name: 'Nonato', age: 27, position: 'MEI', ovr: 74, pot: 76, clubId: 'clb_flu', personality: 'Leal' },
  { name: 'Agustín Canobbio', age: 26, position: 'ATA', ovr: 78, pot: 81, clubId: 'clb_flu', personality: 'Ambicioso' },
  { name: 'Kevin Serna', age: 27, position: 'ATA', ovr: 76, pot: 79, clubId: 'clb_flu', personality: 'Profissional' },
  { name: 'Keno', age: 35, position: 'ATA', ovr: 76, pot: 76, clubId: 'clb_flu', personality: 'Leal' },
  { name: 'Everaldo (FLU)', age: 33, position: 'ATA', ovr: 75, pot: 75, clubId: 'clb_flu', personality: 'Profissional' },

  // Flamengo — Elenco Real Completo!
  { name: 'Léo Pereira', age: 29, position: 'ZAG', ovr: 80, pot: 81, clubId: 'clb_fla', personality: 'Profissional' },
  { name: 'Danilo Luiz', age: 33, position: 'ZAG', ovr: 81, pot: 81, clubId: 'clb_fla', personality: 'Leal' },
  { name: 'Alex Sandro', age: 34, position: 'LAT', ovr: 80, pot: 80, clubId: 'clb_fla', personality: 'Profissional' },
  { name: 'Ayrton Lucas', age: 27, position: 'LAT', ovr: 78, pot: 80, clubId: 'clb_fla', personality: 'Ambicioso' },
  { name: 'Erick Pulgar', age: 31, position: 'MEI', ovr: 80, pot: 80, clubId: 'clb_fla', personality: 'Polêmico' },
  { name: 'Nicolás de la Cruz', age: 28, position: 'MEI', ovr: 82, pot: 83, clubId: 'clb_fla', personality: 'Estrela' },
  { name: 'Luiz Araújo', age: 28, position: 'ATA', ovr: 79, pot: 81, clubId: 'clb_fla', personality: 'Ambicioso' },
  { name: 'Everton Cebolinha', age: 29, position: 'ATA', ovr: 79, pot: 80, clubId: 'clb_fla', personality: 'Estrela' },
  { name: 'Gonzalo Plata', age: 24, position: 'ATA', ovr: 78, pot: 84, clubId: 'clb_fla', personality: 'Ambicioso' },
  { name: 'Michael', age: 29, position: 'ATA', ovr: 78, pot: 79, clubId: 'clb_fla', personality: 'Leal' },
  { name: 'Matheus Cunha (FLA)', age: 24, position: 'GOL', ovr: 76, pot: 82, clubId: 'clb_fla', personality: 'Profissional' },

  // Palmeiras — Elenco Real Completo!
  { name: 'Murilo Cerqueira', age: 28, position: 'ZAG', ovr: 80, pot: 82, clubId: 'clb_pal', personality: 'Profissional' },
  { name: 'Marcos Rocha', age: 36, position: 'LAT', ovr: 77, pot: 77, clubId: 'clb_pal', personality: 'Leal' },
  { name: 'Mayke', age: 32, position: 'LAT', ovr: 78, pot: 78, clubId: 'clb_pal', personality: 'Profissional' },
  { name: 'Aníbal Moreno', age: 26, position: 'MEI', ovr: 80, pot: 84, clubId: 'clb_pal', personality: 'Profissional' },
  { name: 'Maurício Prado', age: 23, position: 'MEI', ovr: 79, pot: 85, clubId: 'clb_pal', personality: 'Ambicioso' },
  { name: 'Felipe Anderson', age: 32, position: 'MEI', ovr: 80, pot: 80, clubId: 'clb_pal', personality: 'Profissional' },
  { name: 'Facundo Torres', age: 25, position: 'ATA', ovr: 79, pot: 84, clubId: 'clb_pal', personality: 'Ambicioso' },
  { name: 'Vitor Roque', age: 20, position: 'ATA', ovr: 79, pot: 89, clubId: 'clb_pal', personality: 'Estrela' },
  { name: 'Emiliano Martínez (PAL)', age: 25, position: 'MEI', ovr: 77, pot: 82, clubId: 'clb_pal', personality: 'Profissional' },
  { name: 'Marcelo Lomba', age: 38, position: 'GOL', ovr: 76, pot: 76, clubId: 'clb_pal', personality: 'Leal' },

  // Corinthians — Elenco Real Completo!
  { name: 'Félix Torres', age: 28, position: 'ZAG', ovr: 77, pot: 79, clubId: 'clb_cor', personality: 'Profissional' },
  { name: 'André Ramalho', age: 33, position: 'ZAG', ovr: 78, pot: 78, clubId: 'clb_cor', personality: 'Profissional' },
  { name: 'Gustavo Henrique', age: 32, position: 'ZAG', ovr: 76, pot: 76, clubId: 'clb_cor', personality: 'Leal' },
  { name: 'Matheuzinho (COR)', age: 24, position: 'LAT', ovr: 76, pot: 81, clubId: 'clb_cor', personality: 'Ambicioso' },
  { name: 'Fabrizio Angileri', age: 31, position: 'LAT', ovr: 77, pot: 77, clubId: 'clb_cor', personality: 'Profissional' },
  { name: 'José Martínez', age: 30, position: 'MEI', ovr: 78, pot: 79, clubId: 'clb_cor', personality: 'Polêmico' },
  { name: 'Raniele', age: 28, position: 'MEI', ovr: 77, pot: 79, clubId: 'clb_cor', personality: 'Leal' },
  { name: 'Igor Coronado', age: 32, position: 'MEI', ovr: 78, pot: 78, clubId: 'clb_cor', personality: 'Estrela' },
  { name: 'Talles Magno', age: 22, position: 'ATA', ovr: 77, pot: 84, clubId: 'clb_cor', personality: 'Ambicioso' },
  { name: 'Ángel Romero', age: 32, position: 'ATA', ovr: 76, pot: 76, clubId: 'clb_cor', personality: 'Leal' },
  { name: 'Matheus Donelli', age: 23, position: 'GOL', ovr: 73, pot: 80, clubId: 'clb_cor', personality: 'Profissional' },

  // São Paulo — Elenco Real Completo!
  { name: 'Oscar Emboaba', age: 33, position: 'MEI', ovr: 82, pot: 82, clubId: 'clb_sao', personality: 'Estrela' },
  { name: 'Alan Franco (SAO)', age: 28, position: 'ZAG', ovr: 78, pot: 80, clubId: 'clb_sao', personality: 'Profissional' },
  { name: 'Enzo Díaz', age: 29, position: 'LAT', ovr: 77, pot: 78, clubId: 'clb_sao', personality: 'Profissional' },
  { name: 'Cédric Soares', age: 33, position: 'LAT', ovr: 76, pot: 76, clubId: 'clb_sao', personality: 'Profissional' },
  { name: 'Alisson Euler', age: 31, position: 'MEI', ovr: 79, pot: 79, clubId: 'clb_sao', personality: 'Leal' },
  { name: 'Pablo Maia', age: 23, position: 'MEI', ovr: 79, pot: 86, clubId: 'clb_sao', personality: 'Profissional' },
  { name: 'Luiz Gustavo', age: 37, position: 'MEI', ovr: 77, pot: 77, clubId: 'clb_sao', personality: 'Leal' },
  { name: 'Ferreirinha', age: 27, position: 'ATA', ovr: 77, pot: 79, clubId: 'clb_sao', personality: 'Ambicioso' },
  { name: 'André Silva (SAO)', age: 28, position: 'ATA', ovr: 77, pot: 79, clubId: 'clb_sao', personality: 'Profissional' },

  // Botafogo — Elenco Real Completo!
  { name: 'Alexander Barboza', age: 30, position: 'ZAG', ovr: 79, pot: 80, clubId: 'clb_bot', personality: 'Polêmico' },
  { name: 'Alex Telles', age: 32, position: 'LAT', ovr: 80, pot: 80, clubId: 'clb_bot', personality: 'Profissional' },
  { name: 'Vitinho (BOT)', age: 25, position: 'LAT', ovr: 77, pot: 81, clubId: 'clb_bot', personality: 'Profissional' },
  { name: 'Marlon Freitas', age: 30, position: 'MEI', ovr: 80, pot: 81, clubId: 'clb_bot', personality: 'Leal' },
  { name: 'Gregore', age: 31, position: 'MEI', ovr: 79, pot: 79, clubId: 'clb_bot', personality: 'Profissional' },
  { name: 'Artur Victor', age: 27, position: 'ATA', ovr: 78, pot: 80, clubId: 'clb_bot', personality: 'Ambicioso' },
  { name: 'Matheus Martins', age: 21, position: 'ATA', ovr: 76, pot: 84, clubId: 'clb_bot', personality: 'Ambicioso' },

  // Atlético-MG — Elenco Real Completo!
  { name: 'Junior Alonso', age: 32, position: 'ZAG', ovr: 79, pot: 79, clubId: 'clb_cam', personality: 'Leal' },
  { name: 'Lyanco', age: 28, position: 'ZAG', ovr: 78, pot: 80, clubId: 'clb_cam', personality: 'Polêmico' },
  { name: 'Alan Franco (CAM)', age: 26, position: 'MEI', ovr: 78, pot: 81, clubId: 'clb_cam', personality: 'Profissional' },
  { name: 'Fausto Vera', age: 25, position: 'MEI', ovr: 77, pot: 82, clubId: 'clb_cam', personality: 'Profissional' },
  { name: 'Bernard', age: 32, position: 'MEI', ovr: 77, pot: 77, clubId: 'clb_cam', personality: 'Leal' },
  { name: 'Júnior Santos', age: 30, position: 'ATA', ovr: 79, pot: 80, clubId: 'clb_cam', personality: 'Ambicioso' },
  { name: 'Rony', age: 30, position: 'ATA', ovr: 77, pot: 77, clubId: 'clb_cam', personality: 'Leal' },
  { name: 'Tomás Cuello', age: 25, position: 'ATA', ovr: 76, pot: 80, clubId: 'clb_cam', personality: 'Ambicioso' },

  // Internacional — Elenco Real Completo!
  { name: 'Vitão', age: 25, position: 'ZAG', ovr: 79, pot: 84, clubId: 'clb_int', personality: 'Profissional' },
  { name: 'Alexandro Bernabei', age: 24, position: 'LAT', ovr: 78, pot: 83, clubId: 'clb_int', personality: 'Ambicioso' },
  { name: 'Braian Aguirre', age: 24, position: 'LAT', ovr: 75, pot: 80, clubId: 'clb_int', personality: 'Profissional' },
  { name: 'Fernando Reges', age: 37, position: 'MEI', ovr: 78, pot: 78, clubId: 'clb_int', personality: 'Leal' },
  { name: 'Thiago Maia', age: 28, position: 'MEI', ovr: 77, pot: 79, clubId: 'clb_int', personality: 'Profissional' },
  { name: 'Wesley Ribeiro', age: 26, position: 'ATA', ovr: 78, pot: 81, clubId: 'clb_int', personality: 'Ambicioso' },
  { name: 'Johan Carbonero', age: 25, position: 'ATA', ovr: 76, pot: 81, clubId: 'clb_int', personality: 'Ambicioso' },

  // Grêmio — Elenco Real Completo!
  { name: 'Tiago Volpi', age: 34, position: 'GOL', ovr: 77, pot: 77, clubId: 'clb_gre', personality: 'Profissional' },
  { name: 'Rodrigo Ely', age: 31, position: 'ZAG', ovr: 76, pot: 76, clubId: 'clb_gre', personality: 'Profissional' },
  { name: 'Jemerson', age: 32, position: 'ZAG', ovr: 76, pot: 76, clubId: 'clb_gre', personality: 'Profissional' },
  { name: 'João Pedro (GRE)', age: 28, position: 'LAT', ovr: 76, pot: 78, clubId: 'clb_gre', personality: 'Leal' },
  { name: 'Miguel Monsalve', age: 21, position: 'MEI', ovr: 76, pot: 85, clubId: 'clb_gre', personality: 'Ambicioso' },
  { name: 'Edenílson', age: 35, position: 'MEI', ovr: 75, pot: 75, clubId: 'clb_gre', personality: 'Profissional' },
  { name: 'Alexander Aravena', age: 22, position: 'ATA', ovr: 76, pot: 84, clubId: 'clb_gre', personality: 'Ambicioso' },
  { name: 'Cristian Olivera', age: 23, position: 'ATA', ovr: 76, pot: 83, clubId: 'clb_gre', personality: 'Ambicioso' },

  // Cruzeiro — Elenco Real Completo!
  { name: 'Gabriel Barbosa (Gabigol)', age: 28, position: 'ATA', ovr: 81, pot: 82, clubId: 'clb_cru', personality: 'Estrela' },
  { name: 'Dudu', age: 33, position: 'ATA', ovr: 79, pot: 79, clubId: 'clb_cru', personality: 'Estrela' },
  { name: 'Fabrício Bruno', age: 29, position: 'ZAG', ovr: 80, pot: 81, clubId: 'clb_cru', personality: 'Profissional' },
  { name: 'Lucas Villalba', age: 30, position: 'ZAG', ovr: 77, pot: 78, clubId: 'clb_cru', personality: 'Profissional' },
  { name: 'Marlon Xavier', age: 27, position: 'LAT', ovr: 77, pot: 79, clubId: 'clb_cru', personality: 'Profissional' },
  { name: 'Lucas Romero', age: 31, position: 'MEI', ovr: 78, pot: 78, clubId: 'clb_cru', personality: 'Leal' },
  { name: 'Matheus Henrique', age: 27, position: 'MEI', ovr: 79, pot: 81, clubId: 'clb_cru', personality: 'Profissional' },
  { name: 'Christian Cardoso', age: 24, position: 'MEI', ovr: 76, pot: 82, clubId: 'clb_cru', personality: 'Ambicioso' },

  // Bahia — Elenco Real Completo!
  { name: 'Marcos Felipe', age: 29, position: 'GOL', ovr: 76, pot: 78, clubId: 'clb_bah', personality: 'Profissional' },
  { name: 'Gabriel Xavier', age: 24, position: 'ZAG', ovr: 76, pot: 82, clubId: 'clb_bah', personality: 'Profissional' },
  { name: 'Santiago Ramos Mingo', age: 23, position: 'ZAG', ovr: 76, pot: 82, clubId: 'clb_bah', personality: 'Profissional' },
  { name: 'Luciano Juba', age: 25, position: 'LAT', ovr: 77, pot: 81, clubId: 'clb_bah', personality: 'Profissional' },
  { name: 'Caio Alexandre', age: 26, position: 'MEI', ovr: 78, pot: 82, clubId: 'clb_bah', personality: 'Profissional' },
  { name: 'Luciano Rodríguez', age: 21, position: 'ATA', ovr: 78, pot: 87, clubId: 'clb_bah', personality: 'Ambicioso' },
  { name: 'Ademir Silva', age: 30, position: 'ATA', ovr: 75, pot: 75, clubId: 'clb_bah', personality: 'Ambicioso' },

  // Fortaleza — Elenco Real Completo!
  { name: 'David Luiz', age: 38, position: 'ZAG', ovr: 77, pot: 77, clubId: 'clb_for', personality: 'Estrela' },
  { name: 'Emanuel Brítez', age: 33, position: 'ZAG', ovr: 76, pot: 76, clubId: 'clb_for', personality: 'Polêmico' },
  { name: 'Tinga', age: 31, position: 'LAT', ovr: 76, pot: 76, clubId: 'clb_for', personality: 'Leal' },
  { name: 'Tomás Pochettino', age: 29, position: 'MEI', ovr: 77, pot: 78, clubId: 'clb_for', personality: 'Profissional' },
  { name: 'Zé Welison', age: 30, position: 'MEI', ovr: 75, pot: 75, clubId: 'clb_for', personality: 'Profissional' },
  { name: 'Marinho', age: 35, position: 'ATA', ovr: 75, pot: 75, clubId: 'clb_for', personality: 'Polêmico' },
  { name: 'Breno Lopes', age: 29, position: 'ATA', ovr: 75, pot: 76, clubId: 'clb_for', personality: 'Leal' },

  // Santos — Elenco Real Completo!
  { name: 'Gabriel Brazão', age: 24, position: 'GOL', ovr: 77, pot: 84, clubId: 'clb_san', personality: 'Profissional' },
  { name: 'Zé Ivaldo', age: 28, position: 'ZAG', ovr: 76, pot: 78, clubId: 'clb_san', personality: 'Polêmico' },
  { name: 'Gil', age: 37, position: 'ZAG', ovr: 75, pot: 75, clubId: 'clb_san', personality: 'Leal' },
  { name: 'Gonzalo Escobar', age: 28, position: 'LAT', ovr: 75, pot: 77, clubId: 'clb_san', personality: 'Profissional' },
  { name: 'João Schmidt', age: 32, position: 'MEI', ovr: 76, pot: 76, clubId: 'clb_san', personality: 'Profissional' },
  { name: 'Benjamín Rollheiser', age: 25, position: 'MEI', ovr: 78, pot: 84, clubId: 'clb_san', personality: 'Ambicioso' },
  { name: 'Yeferson Soteldo', age: 28, position: 'ATA', ovr: 78, pot: 80, clubId: 'clb_san', personality: 'Polêmico' },
  { name: 'Tiquinho Soares', age: 34, position: 'ATA', ovr: 78, pot: 78, clubId: 'clb_san', personality: 'Profissional' },
  { name: 'Thaciano', age: 30, position: 'MEI', ovr: 75, pot: 76, clubId: 'clb_san', personality: 'Leal' },

  // Vasco da Gama — Elenco Real Completo!
  { name: 'João Victor (VAS)', age: 26, position: 'ZAG', ovr: 77, pot: 81, clubId: 'clb_vas', personality: 'Ambicioso' },
  { name: 'Lucas Piton', age: 24, position: 'LAT', ovr: 78, pot: 83, clubId: 'clb_vas', personality: 'Profissional' },
  { name: 'Paulo Henrique (VAS)', age: 28, position: 'LAT', ovr: 76, pot: 78, clubId: 'clb_vas', personality: 'Profissional' },
  { name: 'Hugo Moura', age: 27, position: 'MEI', ovr: 76, pot: 78, clubId: 'clb_vas', personality: 'Profissional' },
  { name: 'Tchê Tchê', age: 32, position: 'MEI', ovr: 75, pot: 75, clubId: 'clb_vas', personality: 'Profissional' },
  { name: 'Dimitri Payet', age: 38, position: 'MEI', ovr: 77, pot: 77, clubId: 'clb_vas', personality: 'Estrela' },
  { name: 'Nuno Moreira', age: 26, position: 'ATA', ovr: 75, pot: 79, clubId: 'clb_vas', personality: 'Ambicioso' },
  { name: 'Benjamín Garré', age: 24, position: 'ATA', ovr: 75, pot: 80, clubId: 'clb_vas', personality: 'Ambicioso' },

  // ========== LIGUE 1 (FRANÇA — MONACO, LYON, LILLE, NICE, LENS, RENNES) ==========
  { name: 'Aleksandr Golovin', age: 29, position: 'MEI', ovr: 82, pot: 82, clubId: 'fra_mon', isEurope: true, personality: 'Profissional' },
  { name: 'Maghnes Akliouche', age: 23, position: 'MEI', ovr: 80, pot: 88, clubId: 'fra_mon', isEurope: true, personality: 'Ambicioso' },
  { name: 'Eliesse Ben Seghir', age: 20, position: 'ATA', ovr: 79, pot: 88, clubId: 'fra_mon', isEurope: true, personality: 'Estrela' },
  { name: 'Denis Zakaria', age: 28, position: 'MEI', ovr: 82, pot: 83, clubId: 'fra_mon', isEurope: true, personality: 'Profissional' },
  { name: 'Vanderson', age: 24, position: 'LAT', ovr: 80, pot: 85, clubId: 'fra_mon', isEurope: true, personality: 'Ambicioso' },
  { name: 'Mika Biereth', age: 22, position: 'ATA', ovr: 79, pot: 86, clubId: 'fra_mon', isEurope: true, personality: 'Ambicioso' },
  { name: 'Alexandre Lacazette', age: 34, position: 'ATA', ovr: 82, pot: 82, clubId: 'fra_lyo', isEurope: true, personality: 'Leal' },
  { name: 'Rayan Cherki', age: 21, position: 'MEI', ovr: 82, pot: 90, clubId: 'fra_lyo', isEurope: true, personality: 'Estrela' },
  { name: 'Corentin Tolisso', age: 30, position: 'MEI', ovr: 81, pot: 81, clubId: 'fra_lyo', isEurope: true, personality: 'Profissional' },
  { name: 'Lucas Perri', age: 27, position: 'GOL', ovr: 80, pot: 83, clubId: 'fra_lyo', isEurope: true, personality: 'Profissional' },
  { name: 'Malick Fofana', age: 20, position: 'ATA', ovr: 78, pot: 87, clubId: 'fra_lyo', isEurope: true, personality: 'Ambicioso' },
  { name: 'Jonathan David', age: 25, position: 'ATA', ovr: 84, pot: 87, clubId: 'fra_lil', isEurope: true, personality: 'Ambicioso' },
  { name: 'Lucas Chevalier', age: 23, position: 'GOL', ovr: 82, pot: 88, clubId: 'fra_lil', isEurope: true, personality: 'Profissional' },
  { name: 'Edon Zhegrova', age: 26, position: 'ATA', ovr: 81, pot: 84, clubId: 'fra_lil', isEurope: true, personality: 'Estrela' },
  { name: 'Alexsandro Ribeiro', age: 25, position: 'ZAG', ovr: 80, pot: 84, clubId: 'fra_lil', isEurope: true, personality: 'Profissional' },
  { name: 'Evann Guessand', age: 24, position: 'ATA', ovr: 80, pot: 85, clubId: 'fra_nic', isEurope: true, personality: 'Ambicioso' },
  { name: 'Dante Bonfim', age: 41, position: 'ZAG', ovr: 78, pot: 78, clubId: 'fra_nic', isEurope: true, personality: 'Leal' },
  { name: 'Marcin Bulka', age: 25, position: 'GOL', ovr: 81, pot: 85, clubId: 'fra_nic', isEurope: true, personality: 'Profissional' },
  { name: 'Facundo Medina', age: 26, position: 'ZAG', ovr: 80, pot: 83, clubId: 'fra_len', isEurope: true, personality: 'Polêmico' },
  { name: 'Florian Sotoca', age: 34, position: 'ATA', ovr: 78, pot: 78, clubId: 'fra_len', isEurope: true, personality: 'Leal' },
  { name: 'Seko Fofana', age: 30, position: 'MEI', ovr: 81, pot: 81, clubId: 'fra_ren', isEurope: true, personality: 'Profissional' },
  { name: 'Arnaud Kalimuendo', age: 23, position: 'ATA', ovr: 79, pot: 85, clubId: 'fra_ren', isEurope: true, personality: 'Ambicioso' },

  // ========== LIGA PORTUGAL (BRAGA, VITÓRIA, FAMALICÃO, BOAVISTA, ESTORIL) ==========
  { name: 'Ricardo Horta', age: 30, position: 'ATA', ovr: 82, pot: 82, clubId: 'por_bra', isEurope: true, personality: 'Leal' },
  { name: 'João Moutinho', age: 38, position: 'MEI', ovr: 79, pot: 79, clubId: 'por_bra', isEurope: true, personality: 'Profissional' },
  { name: 'Roger Fernandes', age: 19, position: 'ATA', ovr: 77, pot: 87, clubId: 'por_bra', isEurope: true, personality: 'Ambicioso' },
  { name: 'Matheus Magalhães', age: 33, position: 'GOL', ovr: 80, pot: 80, clubId: 'por_bra', isEurope: true, personality: 'Profissional' },
  { name: 'Tiago Silva (VSC)', age: 32, position: 'MEI', ovr: 78, pot: 78, clubId: 'por_vit', isEurope: true, personality: 'Profissional' },
  { name: 'Bruno Varela', age: 30, position: 'GOL', ovr: 78, pot: 79, clubId: 'por_vit', isEurope: true, personality: 'Leal' },
  { name: 'Gustavo Sá', age: 20, position: 'MEI', ovr: 77, pot: 87, clubId: 'por_fam', isEurope: true, personality: 'Ambicioso' },
  { name: 'Óscar Aranda', age: 23, position: 'ATA', ovr: 76, pot: 82, clubId: 'por_fam', isEurope: true, personality: 'Ambicioso' },
  { name: 'Sebastián Pérez', age: 32, position: 'MEI', ovr: 75, pot: 75, clubId: 'por_boa', isEurope: true, personality: 'Profissional' },
  { name: 'Yanis Begraoui', age: 23, position: 'ATA', ovr: 75, pot: 81, clubId: 'por_est', isEurope: true, personality: 'Ambicioso' },

  // ========== LIGA PROFESIONAL ARGENTINA (RIVER, BOCA, RACING, INDEPENDIENTE, SAN LORENZO, ESTUDIANTES, VÉLEZ, ROSARIO) ==========
  // River Plate
  { name: 'Franco Mastantuono', age: 18, position: 'MEI', ovr: 79, pot: 92, clubId: 'arg_riv', isEurope: true, personality: 'Estrela' },
  { name: 'Miguel Borja', age: 32, position: 'ATA', ovr: 81, pot: 81, clubId: 'arg_riv', isEurope: true, personality: 'Polêmico' },
  { name: 'Gonzalo Montiel', age: 28, position: 'LAT', ovr: 81, pot: 82, clubId: 'arg_riv', isEurope: true, personality: 'Leal' },
  { name: 'Marcos Acuña', age: 33, position: 'LAT', ovr: 81, pot: 81, clubId: 'arg_riv', isEurope: true, personality: 'Polêmico' },
  { name: 'Franco Armani', age: 38, position: 'GOL', ovr: 80, pot: 80, clubId: 'arg_riv', isEurope: true, personality: 'Leal' },
  { name: 'Facundo Colidio', age: 25, position: 'ATA', ovr: 79, pot: 83, clubId: 'arg_riv', isEurope: true, personality: 'Ambicioso' },
  // Boca Juniors
  { name: 'Edinson Cavani', age: 38, position: 'ATA', ovr: 82, pot: 82, clubId: 'arg_boc', isEurope: true, personality: 'Estrela' },
  { name: 'Miguel Merentiel', age: 29, position: 'ATA', ovr: 80, pot: 81, clubId: 'arg_boc', isEurope: true, personality: 'Profissional' },
  { name: 'Kevin Zenón', age: 23, position: 'MEI', ovr: 79, pot: 86, clubId: 'arg_boc', isEurope: true, personality: 'Ambicioso' },
  { name: 'Ander Herrera', age: 35, position: 'MEI', ovr: 80, pot: 80, clubId: 'arg_boc', isEurope: true, personality: 'Profissional' },
  { name: 'Marcos Rojo', age: 35, position: 'ZAG', ovr: 78, pot: 78, clubId: 'arg_boc', isEurope: true, personality: 'Polêmico' },
  { name: 'Carlos Palacios', age: 24, position: 'MEI', ovr: 79, pot: 84, clubId: 'arg_boc', isEurope: true, personality: 'Ambicioso' },
  // Racing, Independiente, San Lorenzo, Estudiantes, Vélez, Rosario
  { name: 'Adrián Maravilla Martínez', age: 32, position: 'ATA', ovr: 81, pot: 81, clubId: 'arg_rac', isEurope: true, personality: 'Profissional' },
  { name: 'Gabriel Arias', age: 37, position: 'GOL', ovr: 79, pot: 79, clubId: 'arg_rac', isEurope: true, personality: 'Leal' },
  { name: 'Maximiliano Salas', age: 27, position: 'ATA', ovr: 78, pot: 80, clubId: 'arg_rac', isEurope: true, personality: 'Profissional' },
  { name: 'Felipe Loyola', age: 24, position: 'MEI', ovr: 78, pot: 84, clubId: 'arg_ind', isEurope: true, personality: 'Ambicioso' },
  { name: 'Rodrigo Rey', age: 34, position: 'GOL', ovr: 79, pot: 79, clubId: 'arg_ind', isEurope: true, personality: 'Leal' },
  { name: 'Iker Muniain', age: 32, position: 'MEI', ovr: 80, pot: 80, clubId: 'arg_slo', isEurope: true, personality: 'Estrela' },
  { name: 'Santiago Ascacíbar', age: 28, position: 'MEI', ovr: 80, pot: 81, clubId: 'arg_est', isEurope: true, personality: 'Leal' },
  { name: 'Guido Carrillo', age: 34, position: 'ATA', ovr: 78, pot: 78, clubId: 'arg_est', isEurope: true, personality: 'Profissional' },
  { name: 'Cristian Medina', age: 23, position: 'MEI', ovr: 79, pot: 86, clubId: 'arg_est', isEurope: true, personality: 'Ambicioso' },
  { name: 'Braian Romero', age: 34, position: 'ATA', ovr: 78, pot: 78, clubId: 'arg_vel', isEurope: true, personality: 'Profissional' },
  { name: 'Maher Carrizo', age: 19, position: 'ATA', ovr: 75, pot: 86, clubId: 'arg_vel', isEurope: true, personality: 'Ambicioso' },
  { name: 'Jaminton Campaz', age: 25, position: 'ATA', ovr: 78, pot: 83, clubId: 'arg_ros', isEurope: true, personality: 'Ambicioso' },
  { name: 'Ignacio Malcorra', age: 37, position: 'MEI', ovr: 77, pot: 77, clubId: 'arg_ros', isEurope: true, personality: 'Leal' },

  // ========== TURQUIA, ESCÓCIA & HOLANDA (GALATASARAY, FENERBAHÇE, CELTIC, RANGERS, AZ) ==========
  { name: 'Victor Osimhen', age: 26, position: 'ATA', ovr: 88, pot: 90, clubId: 'eur_gal', isEurope: true, personality: 'Estrela' },
  { name: 'Mauro Icardi', age: 32, position: 'ATA', ovr: 84, pot: 84, clubId: 'eur_gal', isEurope: true, personality: 'Polêmico' },
  { name: 'Lucas Torreira', age: 29, position: 'MEI', ovr: 83, pot: 83, clubId: 'eur_gal', isEurope: true, personality: 'Leal' },
  { name: 'Davinson Sánchez', age: 29, position: 'ZAG', ovr: 82, pot: 83, clubId: 'eur_gal', isEurope: true, personality: 'Profissional' },
  { name: 'Gabriel Sara', age: 26, position: 'MEI', ovr: 81, pot: 85, clubId: 'eur_gal', isEurope: true, personality: 'Profissional' },
  { name: 'Edin Džeko', age: 39, position: 'ATA', ovr: 82, pot: 82, clubId: 'eur_fen', isEurope: true, personality: 'Profissional' },
  { name: 'Youssef En-Nesyri', age: 28, position: 'ATA', ovr: 83, pot: 84, clubId: 'eur_fen', isEurope: true, personality: 'Ambicioso' },
  { name: 'Dušan Tadić', age: 36, position: 'MEI', ovr: 82, pot: 82, clubId: 'eur_fen', isEurope: true, personality: 'Leal' },
  { name: 'Fred Rodrigues', age: 32, position: 'MEI', ovr: 82, pot: 82, clubId: 'eur_fen', isEurope: true, personality: 'Profissional' },
  { name: 'Anderson Talisca', age: 31, position: 'MEI', ovr: 83, pot: 83, clubId: 'eur_fen', isEurope: true, personality: 'Estrela' },
  { name: 'Daizen Maeda', age: 27, position: 'ATA', ovr: 80, pot: 82, clubId: 'eur_cel', isEurope: true, personality: 'Profissional' },
  { name: 'Callum McGregor', age: 32, position: 'MEI', ovr: 80, pot: 80, clubId: 'eur_cel', isEurope: true, personality: 'Leal' },
  { name: 'Kasper Schmeichel', age: 38, position: 'GOL', ovr: 79, pot: 79, clubId: 'eur_cel', isEurope: true, personality: 'Leal' },
  { name: 'James Tavernier', age: 33, position: 'LAT', ovr: 79, pot: 79, clubId: 'eur_ran', isEurope: true, personality: 'Leal' },
  { name: 'Václav Černý', age: 27, position: 'ATA', ovr: 79, pot: 81, clubId: 'eur_ran', isEurope: true, personality: 'Ambicioso' },
  { name: 'Troy Parrott', age: 23, position: 'ATA', ovr: 78, pot: 84, clubId: 'eur_az', isEurope: true, personality: 'Ambicioso' },
];
