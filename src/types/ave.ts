export type AveGenealogia = {
  nome: string;
  anilha?: string;
  nascimento?: string;
  cig?: string;
  sexo?: 'Macho' | 'Fêmea' | 'Indeterminado';
  pai?: AveGenealogia;
  mae?: AveGenealogia;
};

export type Ave = {
  id: string;
  nome: string;
  anilha: string;
  nascimento: string;
  cig: string;
  sexo: 'Macho' | 'Fêmea' | 'Indeterminado';
  pai?: AveGenealogia;
  mae?: AveGenealogia;
};
