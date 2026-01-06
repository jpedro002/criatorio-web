import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAves, useDeleteAve } from '@/hooks/use-aves';
import { Ave } from '@/types/ave';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';

export default function Aves() {
  const { data: aves = [], isLoading } = useAves();
  const deleteAve = useDeleteAve();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [deletingAve, setDeletingAve] = useState<Ave | null>(null);

  const handleDelete = async () => {
    if (!deletingAve) return;

    try {
      await deleteAve.mutateAsync(deletingAve.id);
      toast({
        title: 'Sucesso!',
        description: 'Ave excluída com sucesso.',
      });
      setDeletingAve(null);
    } catch (error) {
      toast({
        title: 'Erro',
        description: 'Não foi possível excluir a ave.',
        variant: 'destructive',
      });
    }
  };

  const getSexoBadgeVariant = (sexo: string) => {
    switch (sexo) {
      case 'MACHO':
        return 'default';
      case 'FEMEA':
        return 'secondary';
      default:
        return 'outline';
    }
  };

  const formatSexo = (sexo: string) => {
    switch (sexo) {
      case 'MACHO':
        return 'Macho';
      case 'FEMEA':
        return 'Fêmea';
      case 'INDETERMINADO':
        return 'Indeterminado';
      default:
        return sexo;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-subtle">
      <div className="container mx-auto p-4 md:p-8 max-w-7xl">
        {/* Header */}
        <div className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-2 bg-gradient-sky bg-clip-text text-transparent">
              Gerenciar Aves
            </h1>
            <p className="text-muted-foreground text-lg">
              Cadastre e gerencie suas aves
            </p>
          </div>
          <Link to="/arvore-genealogica">
            <Button size="lg" className="gap-2">
              <Plus className="w-5 h-5" />
              Nova Ave
            </Button>
          </Link>
        </div>

        {/* Lista de Aves */}
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <p className="text-muted-foreground">Carregando...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            { aves && aves?.map((ave) => (
              <Card key={ave.id} className="hover:shadow-elevated transition-shadow">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-xl mb-1">{ave.nome}</CardTitle>
                      <div className="mt-1">
                        <Badge variant={getSexoBadgeVariant(ave.sexo)}>
                          {formatSexo(ave.sexo)}
                        </Badge>
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <Link to={`/arvore-genealogica/${ave.id}`}>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="hover:bg-primary/10 hover:text-primary"
                        >
                          <Pencil className="w-4 h-4" />
                        </Button>
                      </Link>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setDeletingAve(ave)}
                        className="hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <dl className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <dt className="text-muted-foreground">Anilha:</dt>
                      <dd className="font-medium">{ave.anilha}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-muted-foreground">CIG:</dt>
                      <dd className="font-medium">{ave.cig}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-muted-foreground">Nascimento:</dt>
                      <dd className="font-medium">
                        {new Date(ave.nascimento).toLocaleDateString('pt-BR')}
                      </dd>
                    </div>
                  </dl>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {aves && aves.length === 0 && (
          <Card className="text-center py-12">
            <CardContent>
              <p className="text-muted-foreground mb-4">
                Nenhuma ave cadastrada ainda.
              </p>
              <Link to="/arvore-genealogica">
                <Button className="gap-2">
                  <Plus className="w-4 h-4" />
                  Cadastrar primeira ave
                </Button>
              </Link>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Dialog de Exclusão */}
      <AlertDialog open={!!deletingAve} onOpenChange={() => setDeletingAve(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar exclusão</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir a ave{' '}
              <strong>{deletingAve?.nome}</strong>? Esta ação não pode ser
              desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
