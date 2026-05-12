import React, { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@base44/sdk';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { AlertCircle, Trash2, Edit2, Plus } from 'lucide-react';

// Tipos
interface CostCenter {
  id: string;
  name: string;
  type: 'operacional' | 'administrativo' | 'vendas' | 'outros';
  budget: number;
  spent: number;
  responsible: string;
}

interface TypeConfigItem {
  label: string;
  color: string;
  className: string;
}

// Configuração de tipos
const TYPE_CONFIG: Record<string, TypeConfigItem> = {
  operacional: {
    label: 'Operacional',
    color: '#3b82f6',
    className: 'bg-blue-100 text-blue-800',
  },
  administrativo: {
    label: 'Administrativo',
    color: '#8b5cf6',
    className: 'bg-purple-100 text-purple-800',
  },
  vendas: {
    label: 'Vendas',
    color: '#10b981',
    className: 'bg-green-100 text-green-800',
  },
  outros: {
    label: 'Outros',
    color: '#6b7280',
    className: 'bg-gray-100 text-gray-800',
  },
};

export function CostCenters() {
  const [search, setSearch] = useState('');
  const queryClient = useQueryClient();

  // Query para buscar centros de custo
  const { data: costCenters = [], isLoading } = useQuery({
    queryKey: ['costcenters'],
    queryFn: () => base44.entities.CostCenter.list(),
  });

  // Filtro memoizado - Correção 4
  const filtered = useMemo(() => {
    return costCenters.filter((cc) =>
      cc.name.toLowerCase().includes(search.toLowerCase()) ||
      cc.responsible.toLowerCase().includes(search.toLowerCase())
    );
  }, [costCenters, search]);

  // KPIs memoizados - Correção 5
  const { totalBudget, totalSpent, overBudget } = useMemo(() => {
    return {
      totalBudget: costCenters.reduce((sum, cc) => sum + (cc.budget || 0), 0),
      totalSpent: costCenters.reduce((sum, cc) => sum + (cc.spent || 0), 0),
      overBudget: costCenters.filter(
        (cc) => cc.spent > cc.budget && cc.budget > 0
      ).length,
    };
  }, [costCenters]);

  // Mutação para deletar
  const deleteMutation = useMutation({
    mutationFn: (id: string) => base44.entities.CostCenter.delete(id),
    onSuccess: () => {
      // Correção 3 - invalidateQueries React Query v5
      queryClient.invalidateQueries({ queryKey: ['costcenters'] });
    },
  });

  const handleDelete = (id: string) => {
    if (confirm('Tem certeza que deseja deletar este centro de custo?')) {
      deleteMutation.mutate(id);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-900">Centros de Custo</h1>
        <Button className="gap-2">
          <Plus size={20} />
          Novo Centro
        </Button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-6 rounded-lg shadow">
          <p className="text-sm text-gray-600 mb-2">Orçamento Total</p>
          <p className="text-2xl font-bold text-gray-900">
            {new Intl.NumberFormat('pt-BR', {
              style: 'currency',
              currency: 'BRL',
            }).format(totalBudget)}
          </p>
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <p className="text-sm text-gray-600 mb-2">Total Gasto</p>
          <p className="text-2xl font-bold text-gray-900">
            {new Intl.NumberFormat('pt-BR', {
              style: 'currency',
              currency: 'BRL',
            }).format(totalSpent)}
          </p>
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <p className="text-sm text-gray-600 mb-2">Acima do Orçamento</p>
          <p className="text-2xl font-bold text-red-600">{overBudget}</p>
        </div>
      </div>

      {/* Search */}
      <div>
        <Input
          placeholder="Buscar por nome ou responsável..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-sm"
        />
      </div>

      {/* Lista de Centros de Custo */}
      {isLoading ? (
        <div className="text-center py-12">
          <p className="text-gray-500">Carregando centros de custo...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 rounded-lg">
          <AlertCircle className="mx-auto mb-3 text-gray-400" size={32} />
          <p className="text-gray-500">Nenhum centro de custo encontrado</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {filtered.map((cc) => {
            // Correção 6 - Cálculo de porcentagem corrigido
            const pct =
              cc.budget > 0
                ? (cc.spent / cc.budget) * 100
                : 0;

            // Correção 8 - Saldo remaining corrigido
            const remaining =
              cc.budget > 0 ? cc.budget - (cc.spent || 0) : null;

            // Correção 9 - Fallback adicionado no TYPE_CONFIG
            const typeConfig =
              (TYPE_CONFIG[cc.type] || TYPE_CONFIG.outros);

            return (
              <div
                key={cc.id}
                className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow"
              >
                {/* Header do Card */}
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="font-semibold text-gray-900 text-lg">
                      {cc.name}
                    </h3>
                    <span
                      className={`inline-block mt-2 px-3 py-1 rounded-full text-sm font-medium ${typeConfig.className}`}
                    >
                      {typeConfig.label}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <button className="p-2 text-blue-600 hover:bg-blue-50 rounded">
                      <Edit2 size={18} />
                    </button>
                    <button
                      className="p-2 text-red-600 hover:bg-red-50 rounded"
                      onClick={() => handleDelete(cc.id)}
                      disabled={deleteMutation.isPending}
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>

                {/* Responsável */}
                <p className="text-sm text-gray-600 mb-4">
                  <span className="font-medium">Responsável:</span> {cc.responsible}
                </p>

                {/* Progress */}
                <div className="space-y-2 mb-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">
                      {new Intl.NumberFormat('pt-BR', {
                        style: 'currency',
                        currency: 'BRL',
                      }).format(cc.spent || 0)}{' '}
                      de{' '}
                      {new Intl.NumberFormat('pt-BR', {
                        style: 'currency',
                        currency: 'BRL',
                      }).format(cc.budget || 0)}
                    </span>
                    <span
                      className={`font-semibold ${
                        pct > 100 ? 'text-red-600' : 'text-green-600'
                      }`}
                    >
                      {pct.toFixed(1)}%
                    </span>
                  </div>
                  {/* Correção 7 - Progress com Math.min */}
                  <Progress value={Math.min(pct, 100)} />
                </div>

                {/* Saldo */}
                <div className="pt-4 border-t">
                  {remaining !== null ? (
                    <p className="text-sm text-gray-600">
                      <span className="font-medium">Saldo disponível:</span>{' '}
                      <span
                        className={`font-semibold ${
                          remaining < 0 ? 'text-red-600' : 'text-green-600'
                        }`}
                      >
                        {new Intl.NumberFormat('pt-BR', {
                          style: 'currency',
                          currency: 'BRL',
                        }).format(remaining)}
                      </span>
                    </p>
                  ) : (
                    <p className="text-sm text-gray-500">Sem orçamento definido</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
