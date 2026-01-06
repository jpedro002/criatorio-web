import React, { useEffect } from 'react';
import { useForm, FormProvider, useFormContext, useWatch, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Camera, Upload, Eye, EyeOff, ChevronDown, ChevronRight, ArrowLeft, Database } from 'lucide-react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import Tree from 'react-d3-tree';
import { useAve, useCreateAve, useUpdateAve, useAves } from '@/hooks/use-aves';
import { useToast } from '@/hooks/use-toast';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectValue,
  SelectItem,
} from "@/components/ui/select";

// --- 1. SCHEMA ZOD RECURSIVO ---
const baseAveSchema = z.object({
  nome: z.string().min(1, "O nome é obrigatório"),
  anilha: z.string().optional(),
  nascimento: z.string().optional(),
  cig: z.string().optional(),
  sexo: z.enum(['MACHO', 'FEMEA', 'INDETERMINADO']).optional(),
});

const principalAveSchema = z.object({
  nome: z.string().min(1, "O nome é obrigatório"),
  anilha: z.string().min(1, "A anilha é obrigatória"),
  nascimento: z.string().min(1, "A data de nascimento é obrigatória"),
  cig: z.string().min(1, "O CIG é obrigatório"),
  sexo: z.enum(['MACHO', 'FEMEA', 'INDETERMINADO'], { 
    errorMap: () => ({ message: "O sexo é obrigatório" })
  }).default('INDETERMINADO')
  // .default("INDETERMINADO")
  ,
});

type Ave = z.infer<typeof baseAveSchema> & {
  pai?: Ave;
  mae?: Ave;
};

type PrincipalAve = z.infer<typeof principalAveSchema> & {
  pai?: Ave;
  mae?: Ave;
};

const aveSchema: z.ZodType<Ave> = baseAveSchema.extend({
  pai: z.lazy(() => aveSchema.optional()),
  mae: z.lazy(() => aveSchema.optional()),
});

const principalSchema: z.ZodType<PrincipalAve> = principalAveSchema.extend({
  pai: z.lazy(() => aveSchema.optional()),
  mae: z.lazy(() => aveSchema.optional()),
});

// --- 2. HELPERS ---
function getNestedError(errors: any, path: string) {
  const parts = path.split('.');
  let current = errors;
  for (const part of parts) {
    if (!current) return null;
    current = current[part];
  }
  return current?.message;
}

const generationMap = [
  "Principal", "Pais", "Avós", "Bisavós", "Trisavós", "Tetravós"
];

function getGenerationLabel(label: string, generation: number) {
  const genLabel = generationMap[generation] || `Geração ${generation}`;
  return `${label} (${genLabel})`;
}

function transformarParaD3(node: any, generation = 0, tipo: 'principal' | 'pai' | 'mae' = 'principal'): any {
  if (!node || !node.nome) return null;

  const label = generationMap[generation] || `G${generation}`;
  const d3Node: any = {
    name: node.nome,
    attributes: {
      geracao: label,
      tipo: tipo,
      generation: generation,
      nascimento: node.nascimento || '',
      anilha: node.anilha || '',
      cig: node.cig || ''
    },
    children: []
  };

  const pai = transformarParaD3(node.pai, generation + 1, 'pai');
  if (pai) d3Node.children.push(pai);

  const mae = transformarParaD3(node.mae, generation + 1, 'mae');
  if (mae) d3Node.children.push(mae);

  if (d3Node.children.length === 0) {
    delete d3Node.children;
  }
  
  return d3Node;
}

// --- 3. COMPONENTE RECURSIVO DO FORMULÁRIO ---
function NoGenealogicoForm({ path, label, generation }: { path: string, label: string, generation: number }) {
  const { register, setValue, watch, formState: { errors }, control } = useFormContext();
  const [isExpanded, setIsExpanded] = React.useState(false);
  const [showAdditionalInfo, setShowAdditionalInfo] = React.useState(false);
  const [showAveSelector, setShowAveSelector] = React.useState(false);
  
  const { data: aves = [] } = useAves();

  const no = watch(path);
  const nomePath = `${path}.nome`;
  const errorMessage = getNestedError(errors, nomePath);

  const displayLabel = getGenerationLabel(label, generation);
  
  // Filtrar aves por sexo apropriado
  const avesFiltradasPorSexo = React.useMemo(() => {
    if (label === 'Pai') {
      return aves.filter(ave => ave.sexo === 'MACHO' || ave.sexo === 'INDETERMINADO');
    } else if (label === 'Mãe') {
      return aves.filter(ave => ave.sexo === 'FEMEA' || ave.sexo === 'INDETERMINADO');
    }
    return aves;
  }, [aves, label]);

  // Função para converter Ave para AveGenealogia (remover id)
  const aveParaGenealogia = (ave: any): any => {
    if (!ave) return undefined;
    const { id, ...resto } = ave;
    return {
      ...resto,
      pai: aveParaGenealogia(ave.pai),
      mae: aveParaGenealogia(ave.mae),
    };
  };

  const handleSelecionarAve = (aveId: string) => {
    const aveSelecionada = aves.find(ave => ave.id === aveId);
    if (aveSelecionada) {
      const genealogia = aveParaGenealogia(aveSelecionada);
      setValue(path, genealogia);
      setShowAveSelector(false);
      setIsExpanded(true);
      setShowAdditionalInfo(false);
      
      // Contar ancestrais
      const contarAncestros = (ave: any): number => {
        if (!ave) return 0;
        let count = 0;
        if (ave.pai) count += 1 + contarAncestros(ave.pai);
        if (ave.mae) count += 1 + contarAncestros(ave.mae);
        return count;
      };
      
      const totalAncestros = contarAncestros(genealogia);
      if (totalAncestros > 0) {
        // Toast de sucesso será adicionado no componente pai
        console.log(`✅ Ave selecionada: ${aveSelecionada.nome} com ${totalAncestros} ancestrais`);
      }
    }
  };

  if (typeof no === 'undefined') {
    return (
      <div className="mt-3 space-y-2">
        <button
          type="button"
          onClick={() => {
            setValue(path, { nome: '' });
            setIsExpanded(true);
          }}
          className="flex items-center gap-2 text-sm font-medium text-primary hover:text-primary-glow transition-colors"
        >
          <ChevronRight className="w-4 h-4" />
          Adicionar {displayLabel}
        </button>
        
        {avesFiltradasPorSexo.length > 0 && (
          <div className="ml-6">
            <button
              type="button"
              onClick={() => setShowAveSelector(!showAveSelector)}
              className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              <ChevronRight className="w-3 h-3" />
              Ou selecionar ave cadastrada
            </button>
            
            {showAveSelector && (
              <div className="mt-2 ml-4 p-3 bg-muted/30 rounded-lg border border-border animate-in fade-in slide-in-from-top-2 duration-200">
                <label className="text-xs font-medium text-muted-foreground mb-2 block">
                  Selecione uma ave cadastrada:
                </label>
                <Select onValueChange={handleSelecionarAve}>
                  <SelectTrigger className="w-full bg-card">
                    <SelectValue placeholder="Escolha uma ave..." />
                  </SelectTrigger>
                  <SelectContent>
                    {avesFiltradasPorSexo.map(ave => (
                      <SelectItem key={ave.id} value={ave.id}>
                        {ave.nome} ({ave.anilha}) - {ave.sexo}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="mt-4 ml-4 pl-4 border-l-2 border-primary/20 hover:border-primary/40 transition-colors">
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="text-muted-foreground hover:text-foreground transition-colors"
          >
            {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          </button>
          <label htmlFor={nomePath} className="text-sm font-semibold text-foreground">
            {displayLabel}
          </label>
          {no.anilha && (
            <span className="px-2 py-0.5 text-xs bg-primary/10 text-primary rounded-full border border-primary/20 flex items-center gap-1">
              <Database className="w-3 h-3" />
              Ave Cadastrada
            </span>
          )}
        </div>
        
        <div className="flex items-center gap-2">
          <input
            id={nomePath}
            placeholder={`Nome ${label === 'Pai' ? 'do' : 'da'} ${
              generationMap[generation] 
                ? generationMap[generation].slice(0, -1)
                : `G${generation}`
            }`}
            {...register(nomePath)}
            className={`flex-1 px-4 py-2.5 bg-card border rounded-lg shadow-soft focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all ${
              errorMessage ? 'border-destructive' : 'border-input'
            }`}
          />
          {avesFiltradasPorSexo.length > 0 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowAveSelector(!showAveSelector)}
              className="text-primary hover:text-primary hover:bg-primary/10"
            >
              {showAveSelector ? 'Cancelar' : 'Trocar'}
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setValue(path, undefined)}
            className="text-destructive hover:text-destructive hover:bg-destructive/10"
          >
            Remover
          </Button>
        </div>
        {showAveSelector && (
          <div className="p-3 bg-muted/30 rounded-lg border border-border animate-in fade-in slide-in-from-top-2 duration-200">
            <label className="text-xs font-medium text-muted-foreground mb-2 block">
              Selecione uma ave cadastrada para substituir:
            </label>
            <Select onValueChange={handleSelecionarAve}>
              <SelectTrigger className="w-full bg-card">
                <SelectValue placeholder="Escolha uma ave..." />
              </SelectTrigger>
              <SelectContent>
                {avesFiltradasPorSexo.map(ave => (
                  <SelectItem key={ave.id} value={ave.id}>
                    {ave.nome} ({ave.anilha}) - {ave.sexo}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
        {errorMessage && (
          <p className="text-destructive text-xs ml-1">{errorMessage}</p>
        )}

        {/* Botão de Informações Adicionais */}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setShowAdditionalInfo(!showAdditionalInfo)}
          className="text-xs gap-1"
        >
          {showAdditionalInfo ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
          Informações Adicionais (Opcional)
        </Button>

        {/* Campos Adicionais */}
        {showAdditionalInfo && (
          <div className="ml-2 space-y-2 p-3 bg-muted/30 rounded-lg animate-in fade-in slide-in-from-top-2 duration-200">
            <div>
              <label className="text-xs font-medium text-muted-foreground">Anilha</label>
              <input
                {...register(`${path}.anilha`)}
                placeholder="Número da anilha"
                className="w-full mt-1 px-3 py-2 text-sm bg-card border border-input rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Nascimento</label>
              <input
                type="date"
                {...register(`${path}.nascimento`)}
                className="w-full mt-1 px-3 py-2 text-sm bg-card border border-input rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">CIG</label>
              <input
                {...register(`${path}.cig`)}
                placeholder="Código CIG"
                className="w-full mt-1 px-3 py-2 text-sm bg-card border border-input rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Sexo</label>
              <Controller
                control={control}
                name={`${path}.sexo`}
                defaultValue={undefined}
                render={({ field }) => (
                    <Select value={field.value} onValueChange={(v) => field.onChange(v === '' ? undefined : v)}>
                    <SelectTrigger className="w-full mt-1 px-3 py-2 text-sm bg-card border border-input rounded-md focus:outline-none focus:ring-2 focus:ring-primary">
                      <SelectValue placeholder="Selecione..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="MACHO">Macho</SelectItem>
                      <SelectItem value="FEMEA">Fêmea</SelectItem>
                      <SelectItem value="INDETERMINADO">Indeterminado</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
          </div>
        )}
      </div>

      {isExpanded && (
        <div className="mt-2 space-y-2 animate-in fade-in slide-in-from-left-2 duration-300">
          <NoGenealogicoForm
            path={`${path}.pai`}
            label="Pai"
            generation={generation + 1}
          />
          <NoGenealogicoForm
            path={`${path}.mae`}
            label="Mãe"
            generation={generation + 1}
          />
        </div>
      )}
    </div>
  );
}

// --- 4. COMPONENTES DE VISUALIZAÇÃO ---
function EstatisticasGenealogia() {
  const { control } = useFormContext();
  const formData = useWatch({ control });
  
  const contarAncestros = (ave: any): number => {
    if (!ave) return 0;
    let count = 0;
    if (ave.pai) count += 1 + contarAncestros(ave.pai);
    if (ave.mae) count += 1 + contarAncestros(ave.mae);
    return count;
  };
  
  const contarGeracoes = (ave: any, gen = 0): number => {
    if (!ave) return gen;
    const genPai = ave.pai ? contarGeracoes(ave.pai, gen + 1) : gen;
    const genMae = ave.mae ? contarGeracoes(ave.mae, gen + 1) : gen;
    return Math.max(genPai, genMae);
  };
  
  const totalAncestros = contarAncestros(formData);
  const totalGeracoes = contarGeracoes(formData);
  
  if (totalAncestros === 0) return null;
  
  return (
    <div className="flex gap-4 p-3 bg-muted/30 rounded-lg border border-border">
      <div className="flex items-center gap-2">
        <div className="w-2 h-2 bg-primary rounded-full"></div>
        <span className="text-sm text-muted-foreground">
          <span className="font-semibold text-foreground">{totalAncestros}</span> ancestrais carregados
        </span>
      </div>
      <div className="flex items-center gap-2">
        <div className="w-2 h-2 bg-accent rounded-full"></div>
        <span className="text-sm text-muted-foreground">
          <span className="font-semibold text-foreground">{totalGeracoes}</span> gerações
        </span>
      </div>
    </div>
  );
}

function VisualizacaoArvore({ node, label = "Principal", generation = 0 }: { node: any, label?: string, generation?: number }) {
  const [isExpanded, setIsExpanded] = React.useState(true);

  if (!node || !node.nome) {
    return <span className="text-muted-foreground italic text-sm">...vazio</span>;
  }
  const nome = node.nome || "???";
  const genLabel = generationMap[generation] || `G${generation}`;

  return (
    <div className="space-y-2">
      <div className="py-1">
        <div className="flex items-center gap-2">
          {(node.pai || node.mae) && (
            <button
              type="button"
              onClick={() => setIsExpanded(!isExpanded)}
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            {label} ({genLabel}):
          </button>
          <span className="font-medium text-foreground">{nome}</span>
          {node.anilha && (
            <span className="text-sm text-muted-foreground ml-2">({node.anilha})</span>
          )}
        </div>
      </div>

      {(node.pai || node.mae) && isExpanded && (
        <div className="ml-6 space-y-2">
          {node.pai && (
            <div className="border-l-2 border-blue-200 pl-3">
              <VisualizacaoArvore node={node.pai} label="Pai" generation={generation + 1} />
            </div>
          )}
          {node.mae && (
            <div className="border-l-2 border-pink-200 pl-3">
              <VisualizacaoArvore node={node.mae} label="Mãe" generation={generation + 1} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function LivePreviewLista() {
  const { control } = useFormContext();
  const formData = useWatch({ control });
  return <VisualizacaoArvore node={formData} />;
}

function LivePreviewD3() {
  const { control } = useFormContext();
  const formData = useWatch({ control });
  
  const d3Data = React.useMemo(() => transformarParaD3(formData), [formData]);

  if (!d3Data) {
    return (
      <div className="flex items-center justify-center h-[500px] text-muted-foreground italic">
        Preencha o nome principal para ver a árvore.
      </div>
    );
  }

  // Renderizar nó customizado com cores e badges
  const renderCustomNode = ({ nodeDatum }: any) => {
    const tipo = nodeDatum.attributes?.tipo || 'principal';
    const geracao = nodeDatum.attributes?.geracao || 'Principal';
    const nascimento = nodeDatum.attributes?.nascimento || '';
    const anilha = nodeDatum.attributes?.anilha || '';
    const cig = nodeDatum.attributes?.cig || '';
    
    // Cores baseadas no tipo
    const bgColor = tipo === 'pai' ? '#DBEAFE' : tipo === 'mae' ? '#FCE7F3' : '#E0E7FF';
    const borderColor = tipo === 'pai' ? '#3B82F6' : tipo === 'mae' ? '#EC4899' : '#6366F1';
    const textColor = '#1F2937';
    
    return (
      <g>
        <rect
          width="200"
          height="120"
          x="-100"
          y="-60"
          fill={bgColor}
          stroke={borderColor}
          strokeWidth="2"
          rx="8"
        />
        <text
          fill={textColor}
          strokeWidth="0"
          x="0"
          y="-35"
          textAnchor="middle"
          fontSize="14"
          fontWeight="600"
        >
          {nodeDatum.name}
        </text>
        <text
          fill={borderColor}
          strokeWidth="0"
          x="0"
          y="-15"
          textAnchor="middle"
          fontSize="11"
          fontWeight="500"
        >
          {geracao}
        </text>
        {anilha && (
          <text
            fill={textColor}
            strokeWidth="0"
            x="0"
            y="5"
            textAnchor="middle"
            fontSize="10"
          >
            Anilha: {anilha}
          </text>
        )}
        {nascimento && (
          <text
            fill={textColor}
            strokeWidth="0"
            x="0"
            y="20"
            textAnchor="middle"
            fontSize="10"
          >
            Nascimento: {nascimento}
          </text>
        )}
        {cig && (
          <text
            fill={textColor}
            strokeWidth="0"
            x="0"
            y="35"
            textAnchor="middle"
            fontSize="10"
          >
            CIG: {cig}
          </text>
        )}
      </g>
    );
  };

  return (
    <div style={{ width: '100%', height: '100%' }} className="border border-border rounded-lg bg-card">
      <Tree
        data={d3Data}
        orientation="vertical"
        pathFunc="step"
        translate={{ x: 250, y: 50 }}
        separation={{ siblings: 1.2, nonSiblings: 1.5 }}
        renderCustomNodeElement={renderCustomNode}
        nodeSize={{ x: 220, y: 140 }}
      />
    </div>
  );
}

// Modal para visualização em 90% da tela
function PreviewModal({ open, setOpen, children }: { open: boolean, setOpen: (v: boolean) => void, children: React.ReactNode }) {
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="w-[90vw] max-w-none h-[90vh]">
        <DialogHeader>
          <DialogTitle>Visualização em tela ampla</DialogTitle>
        </DialogHeader>
        <div className="h-full overflow-auto">{children}</div>
      </DialogContent>
    </Dialog>
  );
}

// --- 5. DIALOG DE IMPORTAÇÃO ---
function ImportDialog() {
  const handleGallery = () => {
    console.log('Importar da galeria');
    // Implementar lógica de importação
  };

  const handleCamera = () => {
    console.log('Tirar foto');
    // Implementar lógica de câmera
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2">
          <Upload className="w-4 h-4" />
          Importar Foto
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Importar Foto da Ave</DialogTitle>
          <DialogDescription>
            Escolha como deseja adicionar uma foto da ave
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <Button
            onClick={handleGallery}
            variant="outline"
            className="h-24 flex-col gap-3 border-2 hover:border-primary hover:bg-primary/5 transition-all"
          >
            <Upload className="w-8 h-8 text-primary" />
            <div className="text-center">
              <p className="font-semibold">Galeria</p>
              <p className="text-xs text-muted-foreground">Escolher da biblioteca</p>
            </div>
          </Button>
          <Button
            onClick={handleCamera}
            variant="outline"
            className="h-24 flex-col gap-3 border-2 hover:border-accent hover:bg-accent/5 transition-all"
          >
            <Camera className="w-8 h-8 text-accent" />
            <div className="text-center">
              <p className="font-semibold">Câmera</p>
              <p className="text-xs text-muted-foreground">Tirar uma nova foto</p>
            </div>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// --- 6. COMPONENTE PRINCIPAL ---
export default function Index() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { data: ave, isLoading: isLoadingAve } = useAve(id || '');
  const createAve = useCreateAve();
  const updateAve = useUpdateAve();

  const methods = useForm({
    resolver: zodResolver(principalSchema),
    defaultValues: { 
      nome: '', 
      anilha: '', 
      nascimento: '', 
      cig: '', 
      sexo: undefined,
      pai: undefined,
      mae: undefined,
    },
    mode: "onChange",
  });
  const { handleSubmit, register, formState: { errors }, reset } = methods;

  const [view, setView] = React.useState<'lista' | 'd3'>('lista');
  const [showPreview, setShowPreview] = React.useState(true);
  const [showModal, setShowModal] = React.useState(false);

  // Carregar dados da ave quando estiver editando
  useEffect(() => {
    if (ave && id) {
      console.log('🐦 Ave carregada para edição:', {
        id,
        nome: ave.nome,
        temPai: !!ave.pai,
        temMae: !!ave.mae,
        pai: ave.pai,
        mae: ave.mae
      });
      reset({
        nome: ave.nome,
        anilha: ave.anilha,
        nascimento: ave.nascimento,
        cig: ave.cig,
        sexo: ave.sexo,
        pai: ave.pai,
        mae: ave.mae,
      });
    }
  }, [ave, id, reset]);

  const onSubmit = async (data: any) => {
    try {
      // Converter a data para formato ISO se existir
      const formattedData = {
        ...data,
        nascimento: data.nascimento 
          ? new Date(data.nascimento + 'T00:00:00.000Z').toISOString()
          : data.nascimento,
      };

      if (id) {
        // Atualizar ave existente
        await updateAve.mutateAsync({
          id,
          data: {
            nome: formattedData.nome,
            anilha: formattedData.anilha,
            nascimento: formattedData.nascimento,
            cig: formattedData.cig,
            sexo: formattedData.sexo,
            pai: formattedData.pai,
            mae: formattedData.mae,
          },
        });
        toast({
          title: 'Sucesso!',
          description: 'Ave atualizada com sucesso.',
        });
      } else {
        // Criar nova ave
        await createAve.mutateAsync({
          nome: formattedData.nome,
          anilha: formattedData.anilha,
          nascimento: formattedData.nascimento,
          cig: formattedData.cig,
          sexo: formattedData.sexo,
          pai: formattedData.pai,
          mae: formattedData.mae,
        });
        toast({
          title: 'Sucesso!',
          description: 'Ave criada com sucesso.',
        });
      }
      navigate('/');
    } catch (error) {
      toast({
        title: 'Erro',
        description: id ? 'Não foi possível atualizar a ave.' : 'Não foi possível criar a ave.',
        variant: 'destructive',
      });
    }
  };

  const onError = (errors: any) => {
    console.warn("Erros de validação:", errors);
    // Focar no primeiro campo com erro
    try {
      focusFirstError(errors);
    } catch (e) {
      console.error('Erro ao focar primeiro campo com erro', e);
    }
  };

  // Foca e rola até o primeiro campo com erro.
  function focusFirstError(errorsObj: any) {
    if (!errorsObj) return;

    // Encontrar o primeiro path no objeto de errors (profundidade-first)
    const paths: string[] = [];

    function collectPaths(obj: any, prefix = '') {
      if (!obj || typeof obj !== 'object') return;
      for (const key of Object.keys(obj)) {
        const val = obj[key];
        const path = prefix ? `${prefix}.${key}` : key;
        // Se tiver mensagem, é um campo final
        if (val && (val.message || val.type)) {
          paths.push(path);
        }
        // Se houver nested types (ex: pai: { sexo: { message... } })
        collectPaths(val, path);
      }
    }

    collectPaths(errorsObj);

    if (paths.length === 0) return;

    const first = paths[0];

    // Procurar elemento pelo name ou id correspondente
    const selectors = [
      `[name=\"${first}\"]`,
      `#${first}`,
      // tentar transformar caminho em name para inputs aninhados com indices
      `[name=\"${first.replace(/\./g, '\\.') }\"]`,
    ];

    let el: HTMLElement | null = null;
    for (const sel of selectors) {
      try {
        el = document.querySelector(sel) as HTMLElement | null;
      } catch (e) {
        // ignore selectors que causem erro
      }
      if (el) break;
    }

    // fallback: procurar por qualquer input/select/textarea cujo name termine com a chave final
    if (!el) {
      const finalKey = first.split('.').pop();
      if (finalKey) {
        el = document.querySelector(`input[name$=\"${finalKey}\"], select[name$=\"${finalKey}\"], textarea[name$=\"${finalKey}\"]`) as HTMLElement | null;
      }
    }

    if (el) {
      // foco e rolar suavemente
      el.focus({ preventScroll: false });
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      // adicionar classe temporária para destacar (se utilitário de classes existir)
      el.classList.add('ring-2', 'ring-destructive');
      setTimeout(() => el && el.classList.remove('ring-2', 'ring-destructive'), 2000);
    }
  }

  if (isLoadingAve && id) {
    return (
      <div className="min-h-screen bg-gradient-subtle flex items-center justify-center">
        <p className="text-muted-foreground">Carregando...</p>
      </div>
    );
  }

  return (
    <FormProvider {...methods}>
      <div className="min-h-screen bg-gradient-subtle">
        <div className="container mx-auto p-4 md:p-8 max-w-7xl">
          
          {/* Header */}
          <div className="mb-8">
            <div className="mb-4">
              <Link to="/">
                <Button variant="ghost" className="gap-2 mb-4">
                  <ArrowLeft className="w-4 h-4" />
                  Voltar para Gerenciar Aves
                </Button>
              </Link>
              <div className="text-center">
                <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-3 bg-gradient-sky bg-clip-text text-transparent">
                  {id ? 'Editar Ave' : 'Nova Ave'} - Árvore Genealógica
                </h1>
                <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                  Registre a linhagem completa da sua ave com facilidade
                </p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit(onSubmit, onError)}>
            <div className={showPreview ? 'grid grid-cols-1 lg:grid-cols-2 gap-6' : 'flex justify-center'}>
              
              {/* Coluna 1: Formulário */}
              <div className={`bg-card rounded-2xl shadow-elevated p-6 md:p-8 border border-border ${!showPreview ? 'max-w-5xl w-full' : ''}`}>
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-semibold text-foreground">Formulário</h2>
                  <ImportDialog />
                </div>
                
                <div className="space-y-6">
                  <div className="space-y-3">
                    <label htmlFor="nome" className="text-sm font-semibold text-foreground flex items-center gap-2">
                      Principal (G0)
                    </label>
                    <input
                      id="nome"
                      placeholder="Nome da Ave Principal"
                      {...register("nome")}
                      className={`w-full px-4 py-3 bg-background border rounded-lg shadow-soft focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all ${
                        errors.nome ? 'border-destructive' : 'border-input'
                      }`}
                    />
                    {errors.nome && (
                      <p className="text-destructive text-xs ml-1">{errors.nome.message as string}</p>
                    )}
                  </div>

                  {/* Campos Obrigatórios do Principal */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-muted/30 rounded-lg border border-border">
                    <div className="space-y-2">
                      <label htmlFor="anilha" className="text-sm font-semibold text-foreground">
                        Anilha *
                      </label>
                      <input
                        id="anilha"
                        placeholder="Número da anilha"
                        {...register("anilha")}
                        className={`w-full px-4 py-2.5 bg-card border rounded-lg shadow-soft focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all ${
                          errors.anilha ? 'border-destructive' : 'border-input'
                        }`}
                      />
                      {errors.anilha && (
                        <p className="text-destructive text-xs ml-1">{errors.anilha.message as string}</p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <label htmlFor="nascimento" className="text-sm font-semibold text-foreground">
                        Nascimento *
                      </label>
                      <input
                        id="nascimento"
                        type="date"
                        {...register("nascimento")}
                        className={`w-full px-4 py-2.5 bg-card border rounded-lg shadow-soft focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all ${
                          errors.nascimento ? 'border-destructive' : 'border-input'
                        }`}
                      />
                      {errors.nascimento && (
                        <p className="text-destructive text-xs ml-1">{errors.nascimento.message as string}</p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <label htmlFor="cig" className="text-sm font-semibold text-foreground">
                        CIG *
                      </label>
                      <input
                        id="cig"
                        placeholder="Código CIG"
                        {...register("cig")}
                        className={`w-full px-4 py-2.5 bg-card border rounded-lg shadow-soft focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all ${
                          errors.cig ? 'border-destructive' : 'border-input'
                        }`}
                      />
                      {errors.cig && (
                        <p className="text-destructive text-xs ml-1">{errors.cig.message as string}</p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <label htmlFor="sexo" className="text-sm font-semibold text-foreground">
                        Sexo *
                      </label>
                      <Controller
                        control={methods.control}
                        name="sexo"
                        defaultValue={undefined}
                        render={({ field }) => (
                                <Select value={field.value} onValueChange={(v) => field.onChange(v === '' ? undefined : v)}>
                                  <SelectTrigger className={`w-full ${errors.sexo ? 'border-destructive' : ''}`}>
                                    <SelectValue placeholder="Selecione o sexo" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="MACHO">Macho</SelectItem>
                                    <SelectItem value="FEMEA">Fêmea</SelectItem>
                                    <SelectItem value="INDETERMINADO">Indeterminado</SelectItem>
                                  </SelectContent>
                                </Select>
                              )}
                      />
                      {errors.sexo && (
                        <p className="text-destructive text-xs ml-1">{errors.sexo.message as string}</p>
                      )}
                    </div>
                  </div>

                  <EstatisticasGenealogia />

                  <div className="space-y-2">
                    <NoGenealogicoForm path="pai" label="Pai" generation={1} />
                    <NoGenealogicoForm path="mae" label="Mãe" generation={1} />
                  </div>
                </div>
                
                <div className="mt-8 pt-6 border-t border-border">
                  <Button
                    type="submit"
                    className="w-full h-12 text-base font-semibold bg-gradient-sky hover:opacity-90 shadow-soft"
                    disabled={createAve.isPending || updateAve.isPending}
                  >
                    {createAve.isPending || updateAve.isPending 
                        ? 'Salvando...' 
                        : id 
                          ? 'Atualizar Árvore Genealógica' 
                          : 'Salvar Árvore Genealógica'}
                  </Button>
                </div>
              </div>

              {/* Coluna 2: Visualização */}
              {showPreview ? (
                <div className="bg-card rounded-2xl shadow-elevated border border-border overflow-hidden">
                  <div className="p-6 border-b border-border bg-muted/30">
                    <div className="flex items-center justify-between">
                      <h2 className="text-2xl font-semibold text-foreground">Visualização</h2>
                      <div className="flex items-center gap-2">
                        <div className="flex bg-muted rounded-lg p-1">
                          <button
                            type="button"
                            onClick={() => setView('lista')}
                            className={`px-3 py-1.5 text-sm font-medium rounded-md transition-all ${
                              view === 'lista' 
                                ? 'bg-card text-primary shadow-sm' 
                                : 'text-muted-foreground hover:text-foreground'
                            }`}
                          >
                            Lista
                          </button>
                          <button
                            type="button"
                            onClick={() => setView('d3')}
                            className={`px-3 py-1.5 text-sm font-medium rounded-md transition-all ${
                              view === 'd3' 
                                ? 'bg-card text-primary shadow-sm' 
                                : 'text-muted-foreground hover:text-foreground'
                            }`}
                          >
                            Árvore
                          </button>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setShowPreview(false)}
                          className="gap-2"
                        >
                          <EyeOff className="w-4 h-4" />
                          Ocultar
                        </Button>
                      </div>
                    </div>
                  </div>
                  
                  <div className="p-6 min-h-[400px] max-h-[700px] overflow-auto">
                    {view === 'lista' && <LivePreviewLista />}
                    {view === 'd3' && <LivePreviewD3 />}
                  </div>
                </div>
              ) : null}

            </div>
          </form>

          {/* Botão Sticky para Reexibir Visualização */}
          {!showPreview && (
            <div className="fixed bottom-6 right-6 flex flex-col gap-3">
              <Button
                onClick={() => setShowModal(true)}
                className="h-14 px-6 rounded-full shadow-elevated hover:shadow-lg transition-all bg-gradient-sky flex items-center gap-2"
              >
                <Eye className="w-5 h-5" />
                <span className="font-semibold">Abrir tela cheia</span>
              </Button>
              <Button
                onClick={() => setShowPreview(true)}
                variant="outline"
                className="h-12 px-4 rounded-full shadow-elevated hover:shadow-lg transition-all"
              >
                <Eye className="w-4 h-4 mr-2" />
                Mostrar ao lado
              </Button>
            </div>
          )}
          
          {/* Modal 90% da tela */}
          <PreviewModal open={showModal} setOpen={setShowModal}>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-semibold">Visualização Completa</h3>
                <div className="flex bg-muted rounded-lg p-1">
                  <button
                    type="button"
                    onClick={() => setView('lista')}
                    className={`px-3 py-1.5 text-sm font-medium rounded-md transition-all ${
                      view === 'lista' 
                        ? 'bg-card text-primary shadow-sm' 
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    Lista
                  </button>
                  <button
                    type="button"
                    onClick={() => setView('d3')}
                    className={`px-3 py-1.5 text-sm font-medium rounded-md transition-all ${
                      view === 'd3' 
                        ? 'bg-card text-primary shadow-sm' 
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    Árvore
                  </button>
                </div>
              </div>
              <div className="min-h-[70vh] overflow-auto">
                {view === 'lista' && <LivePreviewLista />}
                {view === 'd3' && (
                  <div style={{ width: '100%', height: '70vh' }}>
                    <LivePreviewD3 />
                  </div>
                )}
              </div>
            </div>
          </PreviewModal>
        </div>
      </div>
    </FormProvider>
  );
}
