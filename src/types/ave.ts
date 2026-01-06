export type Sexo = 'MACHO' | 'FEMEA' | 'INDETERMINADO';

export type AveGenealogia = {
  id?: string;
  nome: string;
  anilha?: string;
  nascimento?: string;
  cig?: string;
  sexo?: Sexo;
  pai?: AveGenealogia | null;
  mae?: AveGenealogia | null;
};

export type Ave = {
  id: string;
  nome: string;
  anilha: string;
  nascimento: string;
  cig: string;
  sexo: Sexo;
  paiId?: string | null;
  maeId?: string | null;
  pai?: AveGenealogia | null;
  mae?: AveGenealogia | null;
};

export type AveCreateInput = {
  nome: string;
  anilha: string;
  nascimento: string;
  cig: string;
  sexo: Sexo;
  paiId?: string | null;
  maeId?: string | null;
};

export type AveUpdateInput = AveCreateInput;

export type AveDisponivel = {
  id: string;
  nome: string;
  anilha: string;
  sexo: Sexo;
  nascimento: string;
};

export type AveComGenealogiaCompleta = Ave & {
  estatisticas: {
    totalAncestrias: number;
    geracoes: number;
  };
};

export type Descendente = Ave & {
  outroPaiMae: {
    id: string;
    nome: string;
    anilha: string;
  } | null;
};
