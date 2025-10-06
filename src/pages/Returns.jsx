import React, { useState, useEffect } from 'react';
import { User, Order, ReturnRequest } from '@/api/entities';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { RotateCw, Send, CheckCircle, AlertTriangle } from 'lucide-react';

export default function ReturnsPage() {
  const [currentUser, setCurrentUser] = useState(null);
  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [selectedItems, setSelectedItems] = useState({});
  const [reason, setReason] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        const user = await User.me();
        setCurrentUser(user);
        // Filtra por pedidos entregues nos últimos 30 dias para serem elegíveis para devolução
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        const userOrders = await Order.filter({ 
          customer_id: user.id, 
          status: 'delivered',
          updated_date: { $gte: thirtyDaysAgo.toISOString() }
        });
        setOrders(userOrders);
      } catch (error) {
        console.error("Erro ao carregar dados:", error);
      } finally {
        setIsLoading(false);
      }
    };
    loadData();
  }, []);

  const handleOrderSelect = (orderId) => {
    const order = orders.find(o => o.id === orderId);
    setSelectedOrder(order);
    setSelectedItems({});
    setReason("");
  };

  const handleItemSelect = (itemId, checked) => {
    setSelectedItems(prev => ({ ...prev, [itemId]: checked }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedOrder || Object.keys(selectedItems).filter(k => selectedItems[k]).length === 0) {
      setMessage({ type: 'error', text: "Selecione um pedido e pelo menos um item para devolver." });
      return;
    }
    
    setIsSubmitting(true);
    try {
      const itemsToReturn = selectedOrder.items.filter(item => selectedItems[item.product_id]);
      
      await ReturnRequest.create({
        order_id: selectedOrder.id,
        customer_id: currentUser.id,
        supplier_id: selectedOrder.supplier_id,
        items: itemsToReturn.map(item => ({ 
          product_id: item.product_id, 
          product_name: item.product_name, 
          quantity: item.quantity 
        })),
        reason: reason,
        status: "pending"
      });

      setMessage({ type: 'success', text: "Pedido de devolução enviado com sucesso! Pode acompanhar o estado no seu painel." });
      setSelectedOrder(null);
      setSelectedItems({});
      setReason("");

    } catch (error) {
      console.error("Erro ao submeter devolução:", error);
      setMessage({ type: 'error', text: "Ocorreu um erro. Tente novamente." });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
    );
  }
  
  if (!currentUser) {
     return (
        <div className="min-h-screen bg-gray-50 py-8">
            <div className="max-w-4xl mx-auto px-4">
                <Card className="text-center p-12">
                    <CardContent>
                        <AlertTriangle className="w-16 h-16 mx-auto mb-6 text-orange-400" />
                        <h1 className="text-2xl font-bold mb-4">Acesso Negado</h1>
                        <p className="mb-6 text-gray-600">Precisa de estar logado para iniciar uma devolução.</p>
                        <Link to={createPageUrl("Register")}>
                            <Button>Entrar / Cadastrar</Button>
                        </Link>
                    </CardContent>
                </Card>
            </div>
        </div>
     );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
            <div className="inline-block bg-blue-100 p-4 rounded-full mb-4">
                <RotateCw className="w-12 h-12 text-blue-600" />
            </div>
            <h1 className="text-4xl font-bold text-gray-900 mb-4">
                Sistema de Devoluções
            </h1>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
                Proceso simplificado para devolver os seus produtos de forma rápida e segura.
            </p>
        </div>
        
        {message && (
          <Alert className={`mb-6 max-w-4xl mx-auto ${message.type === 'success' ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}`}>
            <AlertDescription className={message.type === 'success' ? 'text-green-800' : 'text-red-800'}>
              {message.text}
            </AlertDescription>
          </Alert>
        )}

        <Card className="mb-8">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <CheckCircle className="w-5 h-5 text-blue-600" />
                    Como Funciona o Nosso Processo
                </CardTitle>
            </CardHeader>
            <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                    <div className="text-center">
                        <div className="w-12 h-12 bg-blue-500 text-white rounded-full flex items-center justify-center mx-auto mb-4 font-bold">1</div>
                        <h3 className="font-semibold mb-2">Solicitação</h3>
                        <p className="text-sm text-gray-600">Selecione o pedido e os itens que pretende devolver.</p>
                    </div>
                    <div className="text-center">
                        <div className="w-12 h-12 bg-blue-500 text-white rounded-full flex items-center justify-center mx-auto mb-4 font-bold">2</div>
                        <h3 className="font-semibold mb-2">Aprovação</h3>
                        <p className="text-sm text-gray-600">Aguarde a aprovação do pedido pelo fornecedor.</p>
                    </div>
                    <div className="text-center">
                        <div className="w-12 h-12 bg-blue-500 text-white rounded-full flex items-center justify-center mx-auto mb-4 font-bold">3</div>
                        <h3 className="font-semibold mb-2">Envio</h3>
                        <p className="text-sm text-gray-600">Receba as instruções e envie os produtos de volta.</p>
                    </div>
                    <div className="text-center">
                        <div className="w-12 h-12 bg-blue-500 text-white rounded-full flex items-center justify-center mx-auto mb-4 font-bold">4</div>
                        <h3 className="font-semibold mb-2">Reembolso</h3>
                        <p className="text-sm text-gray-600">Receba o seu dinheiro de volta após verificação.</p>
                    </div>
                </div>
            </CardContent>
        </Card>

        <Card className="max-w-4xl mx-auto">
            <CardHeader>
                <CardTitle>Iniciar Devolução</CardTitle>
                <CardDescription>Selecione um pedido entregue nos últimos 30 dias para começar.</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="space-y-4">
                    <div>
                        <Label>Passo 1: Selecione o Pedido</Label>
                        <Select onValueChange={handleOrderSelect} value={selectedOrder?.id || ""}>
                          <SelectTrigger>
                            <SelectValue placeholder="Escolha um pedido elegível..." />
                          </SelectTrigger>
                          <SelectContent>
                            {orders.length > 0 ? (
                              orders.map(order => (
                                <SelectItem key={order.id} value={order.id}>
                                  Pedido #{order.order_number} - Entregue em {new Date(order.updated_date).toLocaleDateString()}
                                </SelectItem>
                              ))
                            ) : (
                              <div className="p-4 text-center text-gray-500">Nenhum pedido elegível para devolução.</div>
                            )}
                          </SelectContent>
                        </Select>
                    </div>
                    
                    {selectedOrder && (
                      <form onSubmit={handleSubmit} className="space-y-6 pt-4 border-t">
                        <div>
                            <Label>Passo 2: Selecione os Itens a Devolver</Label>
                            <div className="space-y-3 mt-2">
                                {selectedOrder.items.map(item => (
                                  <div key={item.product_id} className="flex items-center gap-4 p-3 border rounded-lg bg-gray-50">
                                    <Checkbox 
                                      id={`item-${item.product_id}`}
                                      onCheckedChange={(checked) => handleItemSelect(item.product_id, checked)}
                                      checked={!!selectedItems[item.product_id]}
                                    />
                                    <Label htmlFor={`item-${item.product_id}`} className="flex-1 cursor-pointer">
                                      <p className="font-semibold">{item.product_name}</p>
                                      <p className="text-sm text-gray-500">Quantidade: {item.quantity}</p>
                                    </Label>
                                  </div>
                                ))}
                            </div>
                        </div>

                        <div>
                            <Label>Passo 3: Motivo da Devolução</Label>
                            <Textarea
                              placeholder="Descreva o motivo da devolução. Ex: Produto danificado, item errado, etc."
                              value={reason}
                              onChange={(e) => setReason(e.target.value)}
                              required
                              rows={4}
                            />
                        </div>
                        
                        <Button type="submit" disabled={isSubmitting} className="w-full">
                          {isSubmitting ? "A Enviar..." : "Submeter Pedido de Devolução"}
                          <Send className="w-4 h-4 ml-2" />
                        </Button>
                      </form>
                    )}
                </div>
            </CardContent>
        </Card>
      </div>
    </div>
  );
}