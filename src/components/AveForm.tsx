import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Ave, Sexo } from '@/types/ave';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const aveFormSchema = z.object({
  nome: z.string().trim().min(1, 'O nome é obrigatório').max(100, 'Nome muito longo'),
  anilha: z.string().trim().min(1, 'A anilha é obrigatória').max(50, 'Anilha muito longa'),
  nascimento: z.string().min(1, 'A data de nascimento é obrigatória'),
  cig: z.string().trim().min(1, 'O CIG é obrigatório').max(50, 'CIG muito longo'),
  sexo: z.enum(['MACHO', 'FEMEA', 'INDETERMINADO'], {
    errorMap: () => ({ message: 'O sexo é obrigatório' }),
  }),
  paiId: z.string().nullable().optional(),
  maeId: z.string().nullable().optional(),
});

type AveFormData = z.infer<typeof aveFormSchema>;

interface AveFormProps {
  defaultValues?: Partial<Ave>;
  onSubmit: (data: AveFormData) => void;
  onCancel: () => void;
  isLoading?: boolean;
}

export function AveForm({ defaultValues, onSubmit, onCancel, isLoading }: AveFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm<AveFormData>({
    resolver: zodResolver(aveFormSchema),
    defaultValues: defaultValues ? {
      ...defaultValues,
      nascimento: defaultValues.nascimento ? new Date(defaultValues.nascimento).toISOString().split('T')[0] : '',
    } : {
      nome: '',
      anilha: '',
      nascimento: '',
      cig: '',
      sexo: undefined,
    },
  });

  const sexo = watch('sexo');

  const handleFormSubmit = (data: AveFormData) => {
    // Converter a data para formato ISO completo, se existir
    const formattedData = {
      ...data,
      nascimento: data.nascimento 
        ? new Date(data.nascimento + 'T00:00:00.000Z').toISOString()
        : data.nascimento,
    };
    onSubmit(formattedData);
  };

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="nome">Nome *</Label>
        <Input
          id="nome"
          placeholder="Nome da ave"
          {...register('nome')}
          className={errors.nome ? 'border-destructive' : ''}
        />
        {errors.nome && (
          <p className="text-sm text-destructive">{errors.nome.message}</p>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="anilha">Anilha *</Label>
          <Input
            id="anilha"
            placeholder="ANL-12345"
            {...register('anilha')}
            className={errors.anilha ? 'border-destructive' : ''}
          />
          {errors.anilha && (
            <p className="text-sm text-destructive">{errors.anilha.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="nascimento">Nascimento *</Label>
          <Input
            id="nascimento"
            type="date"
            {...register('nascimento')}
            className={errors.nascimento ? 'border-destructive' : ''}
          />
          {errors.nascimento && (
            <p className="text-sm text-destructive">{errors.nascimento.message}</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="cig">CIG *</Label>
          <Input
            id="cig"
            placeholder="CIG-1234"
            {...register('cig')}
            className={errors.cig ? 'border-destructive' : ''}
          />
          {errors.cig && (
            <p className="text-sm text-destructive">{errors.cig.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="sexo">Sexo *</Label>
          <Select
            value={sexo}
            onValueChange={(value) =>
              setValue('sexo', value as Sexo)
            }
          >
            <SelectTrigger className={errors.sexo ? 'border-destructive' : ''}>
              <SelectValue placeholder="Selecione o sexo" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="MACHO">Macho</SelectItem>
              <SelectItem value="FEMEA">Fêmea</SelectItem>
              <SelectItem value="INDETERMINADO">Indeterminado</SelectItem>
            </SelectContent>
          </Select>
          {errors.sexo && (
            <p className="text-sm text-destructive">{errors.sexo.message}</p>
          )}
        </div>
      </div>

      <div className="flex gap-3 pt-4">
        <Button type="submit" disabled={isLoading} className="flex-1">
          {isLoading ? 'Salvando...' : 'Salvar'}
        </Button>
        <Button type="button" variant="outline" onClick={onCancel} disabled={isLoading}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}
