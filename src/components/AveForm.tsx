import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Ave } from '@/types/ave';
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
  sexo: z.enum(['Macho', 'Fêmea', 'Indeterminado'], {
    errorMap: () => ({ message: 'O sexo é obrigatório' }),
  }),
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
    defaultValues: defaultValues || {
      nome: '',
      anilha: '',
      nascimento: '',
      cig: '',
      sexo: undefined,
    },
  });

  const sexo = watch('sexo');

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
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
              setValue('sexo', value as 'Macho' | 'Fêmea' | 'Indeterminado')
            }
          >
            <SelectTrigger className={errors.sexo ? 'border-destructive' : ''}>
              <SelectValue placeholder="Selecione o sexo" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Macho">Macho</SelectItem>
              <SelectItem value="Fêmea">Fêmea</SelectItem>
              <SelectItem value="Indeterminado">Indeterminado</SelectItem>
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
