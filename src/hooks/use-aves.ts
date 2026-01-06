import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/axios';
import {
  Ave,
  AveCreateInput,
  AveUpdateInput,
  AveDisponivel,
  AveComGenealogiaCompleta,
  Descendente
} from '@/types/ave';

// API integrada com o backend
export const avesApi = {
  getAll: async (): Promise<Ave[]> => {
    const { data } = await api.get('/aves');
    return data.data;
  },

  getById: async (id: string): Promise<Ave> => {
    const { data } = await api.get(`/aves/${id}`);
    return data;
  },

  create: async (data: AveCreateInput): Promise<Ave> => {
    const { data: response } = await api.post('/aves', data);
    return response;
  },

  update: async (id: string, data: AveUpdateInput): Promise<Ave> => {
    const { data: response } = await api.put(`/aves/${id}`, data);
    return response;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/aves/${id}`);
  },

  getGenealogiaCompleta: async (id: string, geracoes: number = 5): Promise<AveComGenealogiaCompleta> => {
    const { data } = await api.get(`/aves/${id}/genealogia`, {
      params: { geracoes }
    });
    return data;
  },

  getDescendentes: async (id: string): Promise<{ data: Descendente[]; meta: { total: number } }> => {
    const { data } = await api.get(`/aves/${id}/descendentes`);
    return data;
  },

  getDisponiveisPai: async (): Promise<AveDisponivel[]> => {
    const { data } = await api.get('/aves/disponiveis/pais');
    return data.data;
  },

  getDisponiveisMae: async (): Promise<AveDisponivel[]> => {
    const { data } = await api.get('/aves/disponiveis/maes');
    return data.data;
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

export const useGenealogiaCompleta = (id: string, geracoes: number = 5) => {
  return useQuery({
    queryKey: ['aves', id, 'genealogia', geracoes],
    queryFn: () => avesApi.getGenealogiaCompleta(id, geracoes),
    enabled: !!id,
  });
};

export const useDescendentes = (id: string) => {
  return useQuery({
    queryKey: ['aves', id, 'descendentes'],
    queryFn: () => avesApi.getDescendentes(id),
    enabled: !!id,
  });
};

export const useDisponiveisPai = () => {
  return useQuery({
    queryKey: ['aves', 'disponiveis', 'pais'],
    queryFn: avesApi.getDisponiveisPai,
  });
};

export const useDisponiveisMae = () => {
  return useQuery({
    queryKey: ['aves', 'disponiveis', 'maes'],
    queryFn: avesApi.getDisponiveisMae,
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
    mutationFn: ({ id, data }: { id: string; data: AveUpdateInput }) =>
      avesApi.update(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['aves'] });
      queryClient.invalidateQueries({ queryKey: ['aves', variables.id] });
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
