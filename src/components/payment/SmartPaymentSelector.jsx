import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  CreditCard, 
  Smartphone, 
  Receipt, 
  Building2, 
  TrendingDown, 
  CheckCircle2, 
  AlertTriangle, 
  Info,
  Wallet,
  Zap
} from "lucide-react";

export default function SmartPaymentSelector({ orderTotal, onPaymentMethodSelect, currentBalance = 0 }) {
  const [selectedMethod, setSelectedMethod] = useState(null);
  const [showDetails, setShowDetails] = useState(false);

  // Cálculo de taxas por método
  const calculateFees = (amount, method) => {
    const fees = {
      account_balance: { fixed: 0, percentage: 0, description: "Sem taxas!" },
      mbway: { fixed: 0.25, percentage: 1.2, description: "Taxa fixa + percentual" },
      mb_reference: { fixed: 0.50, percentage: 0, description: "Taxa fixa baixa" },
      sepa: { fixed: 0.15, percentage: 0.1, description: "Super económico" },
      card: { fixed: 0.30, percentage: 2.5, description: "Conveniência extra" }
    };
    
    const fee = fees[method];
    const totalFee = fee.fixed + (amount * fee.percentage / 100);
    return {
      amount: totalFee,
      description: fee.description,
      details: `${fee.fixed > 0 ? `€${fee.fixed.toFixed(2)} fixo` : ''}${fee.fixed > 0 && fee.percentage > 0 ? ' + ' : ''}${fee.percentage > 0 ? `${fee.percentage}%` : ''}`
    };
  };

  // Determinar método recomendado com base no valor
  const getRecommendedMethod = (amount) => {
    if (currentBalance >= amount) {
      return {
        method: 'account_balance',
        title: '💰 Saldo da Conta',
        icon: Wallet,
        reason: 'Sem taxas! Use o seu saldo.',
        priority: 'high',
        color: 'bg-green-100 text-green-800'
      };
    }
    
    if (amount <= 300) {
      return {
        method: 'mbway',
        title: '📱 MB Way',
        icon: Smartphone,
        reason: 'Prático e rápido para pequenos valores',
        priority: 'high',
        color: 'bg-blue-100 text-blue-800'
      };
    } else if (amount <= 5000) {
      return {
        method: 'mb_reference',
        title: '🧾 MB Referência',
        icon: Receipt,
        reason: 'Melhor custo-benefício para valores médios',
        priority: 'high',
        color: 'bg-purple-100 text-purple-800'
      };
    } else {
      return {
        method: 'sepa',
        title: '🏦 SEPA/Open Banking',
        icon: Building2,
        reason: 'Mais barato para valores elevados',
        priority: 'high',
        color: 'bg-indigo-100 text-indigo-800'
      };
    }
  };

  const recommended = getRecommendedMethod(orderTotal);
  
  const paymentMethods = [
    {
      id: 'account_balance',
      title: '💰 Saldo da Conta',
      icon: Wallet,
      available: currentBalance >= orderTotal,
      fee: calculateFees(orderTotal, 'account_balance'),
      description: `Saldo disponível: €${currentBalance.toFixed(2)}`,
      color: currentBalance >= orderTotal ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600',
      instant: true
    },
    {
      id: 'mbway',
      title: '📱 MB Way',
      icon: Smartphone,
      available: orderTotal <= 300,
      fee: calculateFees(orderTotal, 'mbway'),
      description: orderTotal <= 300 ? 'Disponível para pedidos até €300' : 'Não disponível para este valor',
      color: orderTotal <= 300 ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-600',
      instant: true
    },
    {
      id: 'mb_reference',
      title: '🧾 MB Referência',
      icon: Receipt,
      available: orderTotal >= 300 && orderTotal <= 5000,
      fee: calculateFees(orderTotal, 'mb_reference'),
      description: 'Para pedidos entre €300 - €5.000',
      color: orderTotal >= 300 && orderTotal <= 5000 ? 'bg-purple-100 text-purple-800' : 'bg-gray-100 text-gray-600',
      instant: false
    },
    {
      id: 'sepa',
      title: '🏦 SEPA/Open Banking',
      icon: Building2,
      available: orderTotal > 5000,
      fee: calculateFees(orderTotal, 'sepa'),
      description: orderTotal > 5000 ? 'Melhor opção para pedidos > €5.000' : 'Para pedidos superiores a €5.000',
      color: orderTotal > 5000 ? 'bg-indigo-100 text-indigo-800' : 'bg-gray-100 text-gray-600',
      instant: true
    },
    {
      id: 'card',
      title: '💳 Cartão',
      icon: CreditCard,
      available: true,
      fee: calculateFees(orderTotal, 'card'),
      description: 'Sempre disponível (+1,5% taxa de conveniência)',
      color: 'bg-orange-100 text-orange-800',
      instant: true,
      extraFee: true
    }
  ];

  const handleMethodSelect = (methodId) => {
    setSelectedMethod(methodId);
    onPaymentMethodSelect(methodId);
  };

  const balanceNeeded = Math.max(0, orderTotal - currentBalance);

  return (
    <div className="space-y-6">
      {/* Header com valor do pedido */}
      <Card className="border-blue-200 bg-blue-50">
        <CardContent className="pt-6">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-lg font-semibold">Total do Pedido</h3>
              <p className="text-3xl font-bold text-blue-600">€{orderTotal.toFixed(2)}</p>
            </div>
            <Badge className={recommended.color}>
              Recomendado: {recommended.title}
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Saldo da conta em destaque */}
      {currentBalance > 0 && (
        <Alert className="border-green-200 bg-green-50">
          <Wallet className="h-4 w-4" />
          <AlertDescription>
            <div className="flex justify-between items-center">
              <span>Saldo disponível: <strong>€{currentBalance.toFixed(2)}</strong></span>
              {balanceNeeded > 0 && (
                <span className="text-sm text-gray-600">
                  Precisa de mais €{balanceNeeded.toFixed(2)}
                </span>
              )}
            </div>
          </AlertDescription>
        </Alert>
      )}

      {/* Métodos de pagamento */}
      <div className="grid gap-4">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <Zap className="w-5 h-5" />
          Escolha o método de pagamento
        </h3>

        {paymentMethods.map((method) => {
          const Icon = method.icon;
          const isRecommended = method.id === recommended.method;
          const isAvailable = method.available && (method.id !== 'account_balance' || currentBalance >= orderTotal);
          
          return (
            <Card
              key={method.id}
              className={`cursor-pointer transition-all ${
                selectedMethod === method.id 
                  ? 'ring-2 ring-blue-500 border-blue-200' 
                  : isAvailable 
                    ? 'hover:shadow-md border-gray-200' 
                    : 'opacity-50 cursor-not-allowed'
              } ${isRecommended ? 'border-green-300 bg-green-50' : ''}`}
              onClick={() => isAvailable && handleMethodSelect(method.id)}
            >
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Icon className={`w-6 h-6 ${isAvailable ? 'text-blue-600' : 'text-gray-400'}`} />
                    <div>
                      <h4 className="font-semibold flex items-center gap-2">
                        {method.title}
                        {method.instant && <Badge variant="outline" className="text-xs">Instantâneo</Badge>}
                        {isRecommended && <Badge className="bg-green-500">✨ Recomendado</Badge>}
                        {method.extraFee && <Badge variant="destructive" className="text-xs">+1,5%</Badge>}
                      </h4>
                      <p className="text-sm text-gray-600">{method.description}</p>
                    </div>
                  </div>
                  
                  <div className="text-right">
                    <div className="font-bold text-lg">
                      {method.fee.amount === 0 ? 'GRÁTIS' : `+€${method.fee.amount.toFixed(2)}`}
                    </div>
                    <div className="text-xs text-gray-500">{method.fee.description}</div>
                  </div>
                </div>
                
                {selectedMethod === method.id && (
                  <div className="mt-3 pt-3 border-t">
                    <div className="flex items-center gap-2 text-green-600">
                      <CheckCircle2 className="w-4 h-4" />
                      <span className="text-sm font-medium">Método selecionado</span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Dica sobre carregamento da conta */}
      <Alert className="border-amber-200 bg-amber-50">
        <Info className="h-4 w-4" />
        <AlertDescription>
          <div className="space-y-2">
            <h4 className="font-semibold">💡 Poupe em taxas carregando a sua conta!</h4>
            <div className="text-sm space-y-1">
              <p>• Carregue €100 → Pague só €98,50 (poupança de €1,50)</p>
              <p>• Carregue €500 → Pague só €487,50 (poupança de €12,50)</p>
              <p>• Carregue €1000 → Pague só €975,00 (poupança de €25,00)</p>
            </div>
            <Button variant="outline" size="sm" className="mt-2">
              <Wallet className="w-4 h-4 mr-2" />
              Carregar Conta Agora
            </Button>
          </div>
        </AlertDescription>
      </Alert>

      {/* Resumo de custos */}
      {selectedMethod && (
        <Card className="border-blue-200">
          <CardHeader>
            <CardTitle className="text-lg">Resumo dos Custos</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span>Subtotal do pedido:</span>
                <span>€{orderTotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>Taxa de pagamento:</span>
                <span className={selectedMethod === 'account_balance' ? 'text-green-600' : ''}>
                  {selectedMethod === 'account_balance' ? 'GRÁTIS' : `+€${paymentMethods.find(m => m.id === selectedMethod)?.fee.amount.toFixed(2)}`}
                </span>
              </div>
              <hr />
              <div className="flex justify-between font-bold text-lg">
                <span>Total a pagar:</span>
                <span>€{(orderTotal + (paymentMethods.find(m => m.id === selectedMethod)?.fee.amount || 0)).toFixed(2)}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}