import React, { useState, useEffect, useCallback } from "react";
import { User, Product, Order, Warehouse, AffiliateCommission } from "@/api/entities";
import StatCard from "./common/StatCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import {
  Package, ShoppingCart, Truck, DollarSign, Users, BarChart, 
  Plus, Edit, Trash2, Eye, Settings, Building2, Factory,
  TrendingUp, Receipt, Download, CreditCard, Phone, FileText
} from "lucide-react";

export default function FactoryDashboard({ user }) {
  const [stats, setStats] = useState({
    totalProducts: 0,
    totalOrders: 0,
    totalRevenue: 0,
    totalCommissions: 0
  });

  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [affiliateCodes, setAffiliateCodes] = useState([]);
  const [preferences, setPreferences] = useState({
    email_notifications: true,
    sms_notifications: false,
    promotional_emails: true
  });
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [userProducts, userOrders, userWarehouses, userCommissions] = await Promise.all([
        Product.filter({ factory_id: user.id }).catch(() => []),
        Order.filter({ supplier_id: user.id }).catch(() => []),
        Warehouse.filter({ supplier_id: user.id }).catch(() => []),
        AffiliateCommission.filter({ affiliate_id: user.id }).catch(() => [])
      ]);

      const productsArray = Array.isArray(userProducts) ? userProducts : [];
      const ordersArray = Array.isArray(userOrders) ? userOrders : [];
      const warehousesArray = Array.isArray(userWarehouses) ? userWarehouses : [];
      const commissionsArray = Array.isArray(userCommissions) ? userCommissions : [];

      setProducts(productsArray);
      setOrders(ordersArray);
      setWarehouses(warehousesArray);

      // Mock payment methods - sem vouchers
      setPaymentMethods([
        { id: 1, type: 'card', last4: '4532', brand: 'Visa', isDefault: true },
        { id: 2, type: 'mbway', phone: '+351 912 345 678', isDefault: false }
      ]);

      // Mock affiliate codes
      setAffiliateCodes([
        { code: 'FABRICA2024', link: 'https://example.com/ref/FABRICA2024', earnings: 450.30 },
        { code: 'INVERNO25', link: 'https://example.com/ref/INVERNO25', earnings: 120.75 }
      ]);

      const totalRevenue = ordersArray.reduce((acc, order) => acc + (order.total_amount || 0), 0);
      const totalCommissions = commissionsArray.reduce((acc, comm) => acc + (comm.commission_amount || 0), 0);

      setStats({
        totalProducts: productsArray.length,
        totalOrders: ordersArray.length,
        totalRevenue,
        totalCommissions
      });

    } catch (error) {
      console.error("Erro ao carregar dados da fábrica:", error);
    } finally {
      setIsLoading(false);
    }
  }, [user.id]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 bg-gray-50 min-h-screen">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">
          🏭 Painel da Fábrica
        </h1>
        <p className="text-gray-600">
          Bem-vindo de volta, {user.company_name || user.full_name}!
        </p>
      </div>

      {/* Estatísticas Principais */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4 mb-8">
        <StatCard
          title="Total Produtos"
          value={stats.totalProducts}
          icon={Package}
          color="blue"
          description="Produtos no catálogo"
        />
        <StatCard
          title="Pedidos"
          value={stats.totalOrders}
          icon={ShoppingCart}
          color="green"
          description="Encomendas recebidas"
        />
        <StatCard
          title="Receitas"
          value={`€${stats.totalRevenue.toFixed(2)}`}
          icon={DollarSign}
          color="purple"
          description="Total faturado"
        />
        <StatCard
          title="Comissões"
          value={stats.totalCommissions}
          icon={Users}
          color="orange"
          description="Afiliados ativos"
        />
      </div>

      <Tabs defaultValue="overview" className="space-y-6">
        <div className="overflow-x-auto">
          <TabsList className="flex w-max min-w-full">
            <TabsTrigger value="overview" className="text-xs sm:text-sm whitespace-nowrap">Visão Geral</TabsTrigger>
            <TabsTrigger value="products" className="text-xs sm:text-sm whitespace-nowrap">Produtos</TabsTrigger>
            <TabsTrigger value="orders" className="text-xs sm:text-sm whitespace-nowrap">Pedidos</TabsTrigger>
            <TabsTrigger value="warehouses" className="text-xs sm:text-sm whitespace-nowrap">Armazéns</TabsTrigger>
            <TabsTrigger value="pagamentos" className="text-xs sm:text-sm whitespace-nowrap">Pagamentos</TabsTrigger>
            <TabsTrigger value="perfil" className="text-xs sm:text-sm whitespace-nowrap">Dados Comerciais</TabsTrigger>
            <TabsTrigger value="afiliados" className="text-xs sm:text-sm whitespace-nowrap">Afiliados</TabsTrigger>
          </TabsList>
        </div>

        {/* Visão Geral */}
        <TabsContent value="overview" className="space-y-6">
          <div>
            <h2 className="text-2xl font-bold mb-2">📊 Resumo da Atividade</h2>
            <p className="text-gray-600">Visão geral do desempenho da sua fábrica</p>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Produtos Mais Vendidos</CardTitle>
              </CardHeader>
              <CardContent>
                {products.length > 0 ? (
                  <div className="space-y-3">
                    {products.slice(0, 3).map((product) => (
                      <div key={product.id} className="flex justify-between">
                        <span className="font-medium">{product.name}</span>
                        <Badge variant="secondary">{product.sales_count || 0} vendas</Badge>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500">Nenhum produto encontrado</p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Últimos Pedidos</CardTitle>
              </CardHeader>
              <CardContent>
                {orders.length > 0 ? (
                  <div className="space-y-3">
                    {orders.slice(0, 3).map((order) => (
                      <div key={order.id} className="flex justify-between">
                        <span>#{order.order_number}</span>
                        <div className="text-right">
                          <p className="font-semibold">€{order.total_amount?.toFixed(2)}</p>
                          <Badge variant={order.status === 'delivered' ? 'default' : 'secondary'}>
                            {order.status}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500">Nenhum pedido encontrado</p>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Produtos */}
        <TabsContent value="products" className="space-y-6">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-2xl font-bold mb-2">📦 Gestão de Produtos</h2>
              <p className="text-gray-600">Gerir catálogo e stock de produtos</p>
            </div>
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              Novo Produto
            </Button>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Lista de Produtos</CardTitle>
            </CardHeader>
            <CardContent>
              {products.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Produto</TableHead>
                      <TableHead>Categoria</TableHead>
                      <TableHead>Preço</TableHead>
                      <TableHead>Stock</TableHead>
                      <TableHead>Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {products.map((product) => (
                      <TableRow key={product.id}>
                        <TableCell className="font-medium">{product.name}</TableCell>
                        <TableCell>{product.category}</TableCell>
                        <TableCell>€{product.price_public?.toFixed(2)}</TableCell>
                        <TableCell>{product.stock_quantity || 0}</TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button variant="ghost" size="icon">
                              <Eye className="w-4 h-4" />
                            </Button>
                            <Button variant="ghost" size="icon">
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button variant="ghost" size="icon">
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <p className="text-gray-500 text-center py-8">Nenhum produto encontrado</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Pedidos */}
        <TabsContent value="orders" className="space-y-6">
          <div>
            <h2 className="text-2xl font-bold mb-2">🛒 Gestão de Pedidos</h2>
            <p className="text-gray-600">Acompanhar encomendas e entregas</p>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Pedidos Recentes</CardTitle>
            </CardHeader>
            <CardContent>
              {orders.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nº Pedido</TableHead>
                      <TableHead>Cliente</TableHead>
                      <TableHead>Valor</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {orders.map((order) => (
                      <TableRow key={order.id}>
                        <TableCell className="font-medium">#{order.order_number}</TableCell>
                        <TableCell>{order.customer_id}</TableCell>
                        <TableCell>€{order.total_amount?.toFixed(2)}</TableCell>
                        <TableCell>
                          <Badge variant={order.status === 'delivered' ? 'default' : 'secondary'}>
                            {order.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Button variant="ghost" size="icon">
                            <Eye className="w-4 h-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <p className="text-gray-500 text-center py-8">Nenhum pedido encontrado</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Armazéns */}
        <TabsContent value="warehouses" className="space-y-6">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-2xl font-bold mb-2">🏪 Gestão de Armazéns</h2>
              <p className="text-gray-600">Gerir localizações e stock</p>
            </div>
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              Novo Armazém
            </Button>
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {warehouses.length > 0 ? (
              warehouses.map((warehouse) => (
                <Card key={warehouse.id}>
                  <CardHeader>
                    <CardTitle className="text-lg">{warehouse.name}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <p className="text-sm text-gray-600">{warehouse.address}</p>
                      <div className="flex justify-between">
                        <span className="text-sm">Produtos:</span>
                        <Badge>{warehouse.total_products || 0}</Badge>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm">Status:</span>
                        <Badge variant={warehouse.active ? 'default' : 'secondary'}>
                          {warehouse.active ? 'Ativo' : 'Inativo'}
                        </Badge>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            ) : (
              <Card className="col-span-full">
                <CardContent className="text-center py-8">
                  <p className="text-gray-500">Nenhum armazém encontrado</p>
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>

        {/* Pagamentos - Enhanced without Vouchers */}
        <TabsContent value="pagamentos" className="space-y-6">
          <div>
            <h2 className="text-2xl font-bold mb-2">💳 Pagamentos & Faturação</h2>
            <p className="text-gray-600">Gerir métodos de pagamento e histórico financeiro</p>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CreditCard className="w-5 h-5" />
                  Métodos de Pagamento
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {paymentMethods.map((method) =>
                    <div key={method.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center gap-3">
                        {method.type === 'card' && <CreditCard className="w-5 h-5 text-gray-400" />}
                        {method.type === 'mbway' && <Phone className="w-5 h-5 text-green-500" />}
                        
                        <div>
                          <p className="font-medium">
                            {method.type === 'card' ? `${method.brand} ****${method.last4}` :
                              method.type === 'mbway' ? `MB Way ${method.phone}` : method.type}
                          </p>
                          {method.isDefault && <Badge variant="secondary">Predefinido</Badge>}
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="icon">
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="icon">
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  )}
                  <Button variant="outline" className="w-full">
                    <Plus className="w-4 h-4 mr-2" />
                    Adicionar Método
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Receipt className="w-5 h-5" />
                  Resumo Financeiro
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Total Faturado (2024)</span>
                    <span className="font-semibold">€{stats.totalRevenue.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Média por Pedido</span>
                    <span className="font-semibold">
                      €{stats.totalOrders > 0 ? (stats.totalRevenue / stats.totalOrders).toFixed(2) : '0.00'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Comissões Pagas</span>
                    <span className="font-semibold text-purple-600">{stats.totalCommissions}</span>
                  </div>
                  <Button variant="outline" className="w-full">
                    <Download className="w-4 h-4 mr-2" />
                    Exportar Relatório
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Perfil - Changed to Commercial Data */}
        <TabsContent value="perfil" className="space-y-6">
          <div>
            <h2 className="text-2xl font-bold mb-2">🏭 Dados Comerciais</h2>
            <p className="text-gray-600">Gerir os dados da sua empresa e preferências de faturação</p>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Building2 className="w-5 h-5" />
                  Informações da Empresa
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <Label>Nome da Empresa</Label>
                    <Input value={user.company_name || ''} placeholder="Nome da sua empresa" />
                  </div>
                  <div>
                    <Label>NIF</Label>
                    <Input value={user.nif || ''} placeholder="Número de Identificação Fiscal" />
                  </div>
                  <div>
                    <Label>Morada da Sede</Label>
                    <Input value={user.address || ''} placeholder="Morada completa" />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Cidade</Label>
                      <Input value={user.city || ''} placeholder="Cidade" />
                    </div>
                    <div>
                      <Label>Código Postal</Label>
                      <Input value={user.postal_code || ''} placeholder="0000-000" />
                    </div>
                  </div>
                  <div>
                    <Label>Telefone</Label>
                    <Input value={user.phone || ''} placeholder="+351 000 000 000" />
                  </div>
                  <div>
                    <Label>Email Comercial</Label>
                    <Input value={user.email || ''} placeholder="comercial@empresa.pt" />
                  </div>
                  <Button className="w-full">
                    <FileText className="w-4 h-4 mr-2" />
                    Guardar Alterações
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Settings className="w-5 h-5" />
                  Preferências de Faturação
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Notificações por Email</Label>
                      <p className="text-sm text-gray-500">Receber emails sobre novos pedidos</p>
                    </div>
                    <Switch
                      checked={preferences.email_notifications}
                      onCheckedChange={(checked) => 
                        setPreferences(prev => ({ ...prev, email_notifications: checked }))
                      }
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Notificações SMS</Label>
                      <p className="text-sm text-gray-500">Receber SMS para pedidos urgentes</p>
                    </div>
                    <Switch
                      checked={preferences.sms_notifications}
                      onCheckedChange={(checked) => 
                        setPreferences(prev => ({ ...prev, sms_notifications: checked }))
                      }
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Emails Promocionais</Label>
                      <p className="text-sm text-gray-500">Receber ofertas e promoções</p>
                    </div>
                    <Switch
                      checked={preferences.promotional_emails}
                      onCheckedChange={(checked) => 
                        setPreferences(prev => ({ ...prev, promotional_emails: checked }))
                      }
                    />
                  </div>
                  <Button variant="outline" className="w-full">
                    <Download className="w-4 h-4 mr-2" />
                    Exportar Dados (RGPD)
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Afiliados */}
        <TabsContent value="afiliados" className="space-y-6">
          <div>
            <h2 className="text-2xl font-bold mb-2">👥 Programa de Afiliados</h2>
            <p className="text-gray-600">Ganhe comissões ao trazer novos clientes</p>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Os Meus Códigos</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {affiliateCodes.map((affiliate, idx) => (
                    <div key={idx} className="p-3 border rounded-lg">
                      <div className="flex justify-between items-start mb-2">
                        <code className="font-mono text-sm bg-gray-100 px-2 py-1 rounded">
                          {affiliate.code}
                        </code>
                        <Badge variant="outline">€{affiliate.earnings.toFixed(2)}</Badge>
                      </div>
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm" className="flex-1">
                          Copiar Link
                        </Button>
                        <Button variant="outline" size="sm">
                          QR Code
                        </Button>
                      </div>
                    </div>
                  ))}
                  <Button variant="outline" className="w-full">
                    <Plus className="w-4 h-4 mr-2" />
                    Gerar Novo Código
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Estatísticas</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between">
                    <span>Total Ganho:</span>
                    <span className="font-semibold text-green-600">
                      €{affiliateCodes.reduce((acc, code) => acc + code.earnings, 0).toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Códigos Ativos:</span>
                    <span className="font-semibold">{affiliateCodes.length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Referidos:</span>
                    <span className="font-semibold">12</span>
                  </div>
                  <Button className="w-full">
                    <Download className="w-4 h-4 mr-2" />
                    Solicitar Pagamento
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}