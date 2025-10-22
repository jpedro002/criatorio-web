import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { faker } from '@faker-js/faker';
import { Ave, AveGenealogia } from '@/types/ave';

// Função para gerar um ancestral (recursivo)
const gerarAncestral = (geracao: number, maxGeracao: number = 5): AveGenealogia | undefined => {
  if (geracao > maxGeracao) return undefined;
  
  const sexosPai: ('Macho' | 'Indeterminado')[] = ['Macho', 'Indeterminado'];
  const sexosMae: ('Fêmea' | 'Indeterminado')[] = ['Fêmea', 'Indeterminado'];
  
  return {
    nome: faker.person.firstName(),
    anilha: `ANL-${faker.number.int({ min: 10000, max: 99999 })}`,
    nascimento: faker.date.past({ years: geracao + 2 }).toISOString().split('T')[0],
    cig: `CIG-${faker.number.int({ min: 1000, max: 9999 })}`,
    sexo: geracao % 2 === 0 ? sexosPai[Math.floor(Math.random() * 2)] : sexosMae[Math.floor(Math.random() * 2)],
    pai: gerarAncestral(geracao + 1, maxGeracao),
    mae: gerarAncestral(geracao + 1, maxGeracao),
  };
};

// Função para gerar dados iniciais
const gerarAvesMock = (): Ave[] => {
  const sexos: ('Macho' | 'Fêmea' | 'Indeterminado')[] = ['Macho', 'Fêmea', 'Indeterminado'];
  
  return Array.from({ length: 8 }, (_, i) => ({
    id: faker.string.uuid(),
    nome: faker.person.firstName(),
    anilha: `ANL-${faker.number.int({ min: 10000, max: 99999 })}`,
    nascimento: faker.date.past({ years: 2 }).toISOString().split('T')[0],
    cig: `CIG-${faker.number.int({ min: 1000, max: 9999 })}`,
    sexo: sexos[i % 3],
    pai: gerarAncestral(1, 5), // Gera até Trisavós (geração 5)
    mae: gerarAncestral(1, 5),
  }));
};

// Simulação de storage local
let avesStorage: Ave[] = gerarAvesMock();

// Simular delay de rede
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// API mockada
export const avesApi = {
  getAll: async (): Promise<Ave[]> => {
    await delay(300);
    return [...avesStorage];
  },

  getById: async (id: string): Promise<Ave | undefined> => {
    await delay(200);
    return avesStorage.find(ave => ave.id === id);
  },

  create: async (data: Omit<Ave, 'id'>): Promise<Ave> => {
    await delay(400);
    const novaAve: Ave = {
      ...data,
      id: faker.string.uuid(),
    };
    avesStorage = [...avesStorage, novaAve];
    return novaAve;
  },

  update: async (id: string, data: Omit<Ave, 'id'>): Promise<Ave> => {
    await delay(400);
    const index = avesStorage.findIndex(ave => ave.id === id);
    if (index === -1) throw new Error('Ave não encontrada');
    
    const aveAtualizada: Ave = { ...data, id };
    avesStorage = [
      ...avesStorage.slice(0, index),
      aveAtualizada,
      ...avesStorage.slice(index + 1),
    ];
    return aveAtualizada;
  },

  delete: async (id: string): Promise<void> => {
    await delay(300);
    avesStorage = avesStorage.filter(ave => ave.id !== id);
  },
};

// Hooks React Query
export const useAves = () => {
  return useQuery({
    queryKey: ['aves'],
    queryFn: avesApi.getAll,
  });
};

export const useAve = (id: string) => {
  return useQuery({
    queryKey: ['aves', id],
    queryFn: () => avesApi.getById(id),
    enabled: !!id,
  });
};

export const useCreateAve = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: avesApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['aves'] });
    },
  });
};

export const useUpdateAve = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Omit<Ave, 'id'> }) =>
      avesApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['aves'] });
    },
  });
};

export const useDeleteAve = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: avesApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['aves'] });
    },
  });
};
