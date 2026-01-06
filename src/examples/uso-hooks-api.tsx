/**
 * Exemplos de uso dos hooks da API de Aves
 * Este arquivo demonstra como utilizar todos os hooks disponíveis
 */

import { 
  useAves, 
  useAve, 
  useGenealogiaCompleta,
  useDescendentes,
  useDisponiveisPai,
  useDisponiveisMae,
  useCreateAve,
  useUpdateAve,
  useDeleteAve
} from '@/hooks/use-aves';

// ============================================
// EXEMPLO 1: Listar todas as aves
// ============================================
function ListarAves() {
  const { data: aves, isLoading, error } = useAves();

  if (isLoading) return <div>Carregando...</div>;
  if (error) return <div>Erro ao carregar aves</div>;

  return (
    <ul>
      {aves?.map(ave => (
        <li key={ave.id}>
          {ave.nome} - {ave.anilha}
        </li>
      ))}
    </ul>
  );
}

// ============================================
// EXEMPLO 2: Buscar uma ave específica
// ============================================
function DetalhesAve({ aveId }: { aveId: string }) {
  const { data: ave, isLoading } = useAve(aveId);

  if (isLoading) return <div>Carregando...</div>;
  if (!ave) return <div>Ave não encontrada</div>;

  return (
    <div>
      <h1>{ave.nome}</h1>
      <p>Anilha: {ave.anilha}</p>
      <p>CIG: {ave.cig}</p>
      <p>Nascimento: {new Date(ave.nascimento).toLocaleDateString()}</p>
      <p>Sexo: {ave.sexo}</p>
    </div>
  );
}

// ============================================
// EXEMPLO 3: Criar uma nova ave
// ============================================
function CriarAve() {
  const createAve = useCreateAve();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const novaAve = await createAve.mutateAsync({
        nome: "Canário Amarelo",
        anilha: "ANL-12345",
        cig: "CIG-1234",
        nascimento: "2024-01-15",
        sexo: "MACHO",
        paiId: null,
        maeId: null,
      });
      
      console.log("Ave criada:", novaAve);
    } catch (error) {
      console.error("Erro ao criar ave:", error);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <button type="submit" disabled={createAve.isPending}>
        {createAve.isPending ? 'Criando...' : 'Criar Ave'}
      </button>
    </form>
  );
}

// ============================================
// EXEMPLO 4: Atualizar uma ave
// ============================================
function EditarAve({ aveId }: { aveId: string }) {
  const updateAve = useUpdateAve();

  const handleUpdate = async () => {
    try {
      await updateAve.mutateAsync({
        id: aveId,
        data: {
          nome: "Canário Amarelo (Atualizado)",
          anilha: "ANL-12345",
          cig: "CIG-1234",
          nascimento: "2024-01-15",
          sexo: "MACHO",
          paiId: null,
          maeId: null,
        }
      });
      
      console.log("Ave atualizada com sucesso");
    } catch (error) {
      console.error("Erro ao atualizar ave:", error);
    }
  };

  return (
    <button onClick={handleUpdate} disabled={updateAve.isPending}>
      {updateAve.isPending ? 'Atualizando...' : 'Atualizar Ave'}
    </button>
  );
}

// ============================================
// EXEMPLO 5: Excluir uma ave
// ============================================
function ExcluirAve({ aveId }: { aveId: string }) {
  const deleteAve = useDeleteAve();

  const handleDelete = async () => {
    if (!confirm('Tem certeza que deseja excluir?')) return;

    try {
      await deleteAve.mutateAsync(aveId);
      console.log("Ave excluída com sucesso");
    } catch (error) {
      console.error("Erro ao excluir ave:", error);
    }
  };

  return (
    <button onClick={handleDelete} disabled={deleteAve.isPending}>
      {deleteAve.isPending ? 'Excluindo...' : 'Excluir Ave'}
    </button>
  );
}

// ============================================
// EXEMPLO 6: Árvore genealógica completa
// ============================================
function ArvoreGenealogica({ aveId }: { aveId: string }) {
  // Buscar até 5 gerações de ancestrais
  const { data: genealogia, isLoading } = useGenealogiaCompleta(aveId, 5);

  if (isLoading) return <div>Carregando árvore...</div>;
  if (!genealogia) return null;

  return (
    <div>
      <h2>{genealogia.nome}</h2>
      
      <div className="stats">
        <p>Total de ancestrais: {genealogia.estatisticas.totalAncestrias}</p>
        <p>Gerações encontradas: {genealogia.estatisticas.geracoes}</p>
      </div>

      {genealogia.pai && (
        <div className="pai">
          <h3>Pai: {genealogia.pai.nome}</h3>
          {/* Renderizar recursivamente os ancestrais do pai */}
        </div>
      )}

      {genealogia.mae && (
        <div className="mae">
          <h3>Mãe: {genealogia.mae.nome}</h3>
          {/* Renderizar recursivamente os ancestrais da mãe */}
        </div>
      )}
    </div>
  );
}

// ============================================
// EXEMPLO 7: Listar descendentes (filhos)
// ============================================
function ListarDescendentes({ aveId }: { aveId: string }) {
  const { data: descendentesData, isLoading } = useDescendentes(aveId);

  if (isLoading) return <div>Carregando descendentes...</div>;

  const descendentes = descendentesData?.data || [];
  const total = descendentesData?.meta.total || 0;

  return (
    <div>
      <h3>Descendentes ({total})</h3>
      <ul>
        {descendentes.map(filho => (
          <li key={filho.id}>
            {filho.nome} - Anilha: {filho.anilha}
            {filho.outroPaiMae && (
              <span> (Outro progenitor: {filho.outroPaiMae.nome})</span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

// ============================================
// EXEMPLO 8: Selecionar pai/mãe para nova ave
// ============================================
function SeletorPaiMae() {
  const { data: paisDisponiveis } = useDisponiveisPai();
  const { data: maesDisponiveis } = useDisponiveisMae();

  return (
    <div>
      <div>
        <label>Selecione o Pai:</label>
        <select>
          <option value="">Nenhum</option>
          {paisDisponiveis?.map(pai => (
            <option key={pai.id} value={pai.id}>
              {pai.nome} ({pai.anilha}) - {pai.sexo}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label>Selecione a Mãe:</label>
        <select>
          <option value="">Nenhuma</option>
          {maesDisponiveis?.map(mae => (
            <option key={mae.id} value={mae.id}>
              {mae.nome} ({mae.anilha}) - {mae.sexo}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

// ============================================
// EXEMPLO 9: Criar ave com pai e mãe
// ============================================
function CriarAveComPais() {
  const { data: paisDisponiveis } = useDisponiveisPai();
  const { data: maesDisponiveis } = useDisponiveisMae();
  const createAve = useCreateAve();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    try {
      await createAve.mutateAsync({
        nome: formData.get('nome') as string,
        anilha: formData.get('anilha') as string,
        cig: formData.get('cig') as string,
        nascimento: formData.get('nascimento') as string,
        sexo: formData.get('sexo') as 'MACHO' | 'FEMEA' | 'INDETERMINADO',
        paiId: formData.get('paiId') as string || null,
        maeId: formData.get('maeId') as string || null,
      });

      alert('Ave criada com sucesso!');
    } catch (error) {
      alert('Erro ao criar ave');
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <input name="nome" placeholder="Nome" required />
      <input name="anilha" placeholder="Anilha" required />
      <input name="cig" placeholder="CIG" required />
      <input name="nascimento" type="date" required />
      
      <select name="sexo" required>
        <option value="">Selecione o sexo</option>
        <option value="MACHO">Macho</option>
        <option value="FEMEA">Fêmea</option>
        <option value="INDETERMINADO">Indeterminado</option>
      </select>

      <select name="paiId">
        <option value="">Sem pai</option>
        {paisDisponiveis?.map(pai => (
          <option key={pai.id} value={pai.id}>
            {pai.nome} - {pai.anilha}
          </option>
        ))}
      </select>

      <select name="maeId">
        <option value="">Sem mãe</option>
        {maesDisponiveis?.map(mae => (
          <option key={mae.id} value={mae.id}>
            {mae.nome} - {mae.anilha}
          </option>
        ))}
      </select>

      <button type="submit" disabled={createAve.isPending}>
        {createAve.isPending ? 'Criando...' : 'Criar Ave'}
      </button>
    </form>
  );
}

// ============================================
// EXEMPLO 10: Tratamento de erros completo
// ============================================
function ExemploComTratamentoErros() {
  const createAve = useCreateAve();

  const handleCreate = async () => {
    try {
      await createAve.mutateAsync({
        nome: "Nova Ave",
        anilha: "ANL-99999",
        cig: "CIG-9999",
        nascimento: "2024-01-01",
        sexo: "MACHO",
      });

      alert('✅ Ave criada com sucesso!');
    } catch (error: any) {
      // Tratamento de erros específicos da API
      if (error.response?.status === 400) {
        // Validação falhou
        alert('❌ Dados inválidos: ' + error.response.data.message);
      } else if (error.response?.status === 409) {
        // Conflito (ex: anilha duplicada)
        alert('❌ Anilha já cadastrada');
      } else if (error.response?.status === 500) {
        // Erro no servidor
        alert('❌ Erro no servidor');
      } else {
        // Erro de rede
        alert('❌ Erro de conexão');
      }
    }
  };

  return (
    <button onClick={handleCreate}>
      Criar Ave com Tratamento de Erros
    </button>
  );
}

export {
  ListarAves,
  DetalhesAve,
  CriarAve,
  EditarAve,
  ExcluirAve,
  ArvoreGenealogica,
  ListarDescendentes,
  SeletorPaiMae,
  CriarAveComPais,
  ExemploComTratamentoErros,
};
