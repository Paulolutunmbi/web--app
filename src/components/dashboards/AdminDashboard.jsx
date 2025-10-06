
import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { User, Product, Order, Dispute, SiteSettings, TransporterProfile, Vehicle, AffiliateCommission, DeliveryRoute, Advertisement, ProductPack, PromoCode, ReturnRequest, UserSubscription, Warehouse, AiGeneratedQuote, QuoteRequest, Invoice, SiteContent } from "@/api/entities";
import { UploadFile } from "@/api/integrations";
import StatCard from "./common/StatCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Progress } from "@/components/ui/progress";
import { Users, Package, ShoppingCart, ShieldAlert, Settings, Ban, CheckCircle, X, FileText, Upload, Link2, Eye, TrendingUp, DollarSign, AlertTriangle, Truck, Building2, UserCheck, MessageSquare, Navigation, Leaf, Shield, Bot, MapPin, Search, Edit, Trash2, BrainCircuit, Loader2, Send, HandCoins, Scale, Megaphone, PlusCircle, Facebook, Activity, BotMessageSquare, Download, Save, Percent, UserMinus, Mail, Telescope, Sparkles, Plus, BarChart, Rss } from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import MarketingTabContent from "./admin/MarketingTabContent";

export default function AdminDashboard({ user: adminUser }) {
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");

  // State for all data
  const [users, setUsers] = useState([]);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [disputes, setDisputes] = useState([]);
  const [siteSettings, setSiteSettings] = useState({
    id: null,
    site_name: "Construpreço",
    logo_url: "",
    primary_color: "#2563eb",
    company_discount: 5,
    marketplace_commission: 5,
    sponsored_product_fee: 0.20
  });
  const [vehicles, setVehicles] = useState([]);
  const [returnRequests, setReturnRequests] = useState([]);
  const [deliveryRoutes, setDeliveryRoutes] = useState([]);

  // Form states
  const [userSearchTerm, setUserSearchTerm] = useState("");
  const [selectedUserType, setSelectedUserType] = useState('all');
  const [selectedDispute, setSelectedDispute] = useState(null);
  
  // States for forms and dialogs
  const [editingSettings, setEditingSettings] = useState(false);
  const [tempSettings, setTempSettings] = useState({});
  const [disputeResolution, setDisputeResolution] = useState('');
  const [editingContent, setEditingContent] = useState(null);
  const [contentTitle, setContentTitle] = useState('');
  const [contentBody, setContentBody] = useState('');
  const [siteContentList, setSiteContentList] = useState([]);

  const loadedTabs = useRef(new Set());

  // Safety checks for computed values
  const pendingUserApprovals = useMemo(() => {
    if (!Array.isArray(users)) return [];
    return users.filter(user => {
      const userRoles = Array.isArray(user.roles) ? user.roles : [];
      const approvedRoles = Array.isArray(user.approved_roles) ? user.approved_roles : [];
      return user && !user.banned && userRoles.some(role => !approvedRoles.includes(role));
    });
  }, [users]);

  const pendingProductApprovals = useMemo(() => {
    if (!Array.isArray(products)) return [];
    return products.filter(product => product && product.approved === false);
  }, [products]);

  const pendingVehicleApprovals = useMemo(() => {
    if (!Array.isArray(vehicles)) return [];
    return vehicles.filter(vehicle => vehicle && vehicle.approved === false);
  }, [vehicles]);

  const pendingReturnRequests = useMemo(() => {
    if (!Array.isArray(returnRequests)) return [];
    return returnRequests.filter(request => request && request.status === 'pending');
  }, [returnRequests]);

  const totalSalesVolume = useMemo(() => {
    return (Array.isArray(orders) ? orders : []).filter(o => o && o.status === 'delivered').reduce((acc, order) => acc + (order?.total_amount || 0), 0);
  }, [orders]);
  
  const quillModules = useMemo(() => ({
    toolbar: [
      [{ 'header': '1' }, { 'header': '2' }, { 'font': [] }],
      [{ 'list': 'ordered' }, { 'list': 'bullet' }],
      ['bold', 'italic', 'underline', 'strike', 'blockquote'],
      [{ 'color': [] }, { 'background': [] }],
      [{ 'align': [] }],
      ['link', 'image'],
      ['clean']
    ],
    clipboard: {
      matchVisual: false,
    },
  }), []);

  // ALL CALLBACKS MUST BE HERE - BEFORE ANY CONDITIONAL RETURNS
  const fetchDataForTab = useCallback(async (tab) => {
    if (loadedTabs.current.has(tab) && tab !== 'overview') {
      return;
    }

    console.log(`Fetching data for tab: ${tab}`);
    setIsLoading(true);

    try {
        switch (tab) {
            case 'overview':
                const [usersOverview, productsOverview, ordersOverview, settingsOverview, vehiclesOverview, returnsOverview, disputesOverview] = await Promise.all([
                    User.list().catch(() => []),
                    Product.list().catch(() => []),
                    Order.list().catch(() => []),
                    SiteSettings.list().catch(() => []),
                    Vehicle.list().catch(() => []),
                    ReturnRequest.list().catch(() => []),
                    Dispute.list().catch(() => [])
                ]);
                setUsers(Array.isArray(usersOverview) ? usersOverview : []);
                setProducts(Array.isArray(productsOverview) ? productsOverview : []);
                setOrders(Array.isArray(ordersOverview) ? ordersOverview : []);
                if (Array.isArray(settingsOverview) && settingsOverview.length > 0 && settingsOverview[0]) {
                  setSiteSettings({ ...settingsOverview[0], id: settingsOverview[0].id });
                }
                setVehicles(Array.isArray(vehiclesOverview) ? vehiclesOverview : []);
                setReturnRequests(Array.isArray(returnsOverview) ? returnsOverview : []);
                setDisputes(Array.isArray(disputesOverview) ? disputesOverview : []);
                break;
            case 'users':
                const allUsers = await User.list().catch(() => []);
                setUsers(Array.isArray(allUsers) ? allUsers : []);
                break;
            case 'approvals':
                const [usersForApprovals, productsForApprovals, vehiclesForApprovals, returnsForApprovals] = await Promise.all([
                    User.list().catch(() => []),
                    Product.list().catch(() => []),
                    Vehicle.list().catch(() => []),
                    ReturnRequest.list().catch(() => [])
                ]);
                setUsers(Array.isArray(usersForApprovals) ? usersForApprovals : []);
                setProducts(Array.isArray(productsForApprovals) ? productsForApprovals : []);
                setVehicles(Array.isArray(vehiclesForApprovals) ? vehiclesForApprovals : []);
                setReturnRequests(Array.isArray(returnsForApprovals) ? returnsForApprovals : []);
                break;
            case 'logistics':
                const routesData = await DeliveryRoute.list().catch(() => []);
                setDeliveryRoutes(Array.isArray(routesData) ? routesData : []);
                break;
            case 'disputes':
                const allDisputes = await Dispute.list().catch(() => []);
                setDisputes(Array.isArray(allDisputes) ? allDisputes : []);
                break;
             case 'settings':
                const [currentSettings, currentContent] = await Promise.all([
                    SiteSettings.list().catch(() => []),
                    SiteContent.list().catch(() => [])
                ]);
                
                if (Array.isArray(currentSettings) && currentSettings.length > 0 && currentSettings[0]) {
                  setSiteSettings({ ...currentSettings[0], id: currentSettings[0].id });
                  setTempSettings({ ...currentSettings[0], id: currentSettings[0].id });
                }
                setSiteContentList(Array.isArray(currentContent) ? currentContent : []);
                break;
            default:
                break;
        }
        loadedTabs.current.add(tab);
    } catch (error) {
        console.error(`Failed to fetch data for tab ${tab}:`, error);
    } finally {
        setIsLoading(false);
    }
  }, []);

  const handleSaveSettings = useCallback(async () => {
    if (tempSettings.id) {
        await SiteSettings.update(tempSettings.id, { ...tempSettings });
        setSiteSettings(tempSettings);
    } else {
       const newSettings = await SiteSettings.create({ ...tempSettings });
       setSiteSettings(newSettings);
    }
    setEditingSettings(false);
  }, [tempSettings]);
  
  const handleResolveDispute = useCallback(async () => {
    if(selectedDispute && disputeResolution){
        await Dispute.update(selectedDispute.id, { status: 'resolved', resolution: disputeResolution });
        setSelectedDispute(null);
        setDisputeResolution('');
        fetchDataForTab('disputes');
    }
  }, [selectedDispute, disputeResolution, fetchDataForTab]);

  const handleEditContent = useCallback(async (contentId) => {
    try {
      // Ensure contentId is not undefined before filtering, although the entity method handles it gracefully.
      if (!contentId) {
        console.warn("Attempted to edit content with an undefined contentId.");
        return;
      }
      const content = await SiteContent.filter({ id: contentId });
      if (content && content[0]) {
        setEditingContent(content[0]);
        setContentTitle(content[0].title || '');
        setContentBody(content[0].content || '');
      }
    } catch (error) {
      console.error("Error fetching content:", error);
    }
  }, []);

  const handleSaveContent = useCallback(async () => {
    if (!editingContent || !contentTitle.trim() || !contentBody.trim()) return;

    try {
      const contentData = {
        title: contentTitle,
        content: contentBody,
        slug: editingContent.slug // Preserve the slug
      };

      if (editingContent.id) {
        await SiteContent.update(editingContent.id, contentData);
      } else {
        await SiteContent.create(contentData);
      }

      setEditingContent(null);
      setContentTitle('');
      setContentBody('');
      fetchDataForTab('settings');
    } catch (error) {
      console.error("Error saving content:", error);
    }
  }, [editingContent, contentTitle, contentBody, fetchDataForTab]);

  const renderMarketing = useCallback(() => (
    <MarketingTabContent adminUser={adminUser} />
  ), [adminUser]);

  useEffect(() => {
    fetchDataForTab(activeTab);
  }, [activeTab, fetchDataForTab]);

  // Check admin permissions - AFTER ALL HOOKS
  if (!adminUser?.roles?.includes("admin") || !adminUser?.approved_roles?.includes("admin")) {
    return (
      <div className="min-h-screen bg-red-50 flex items-center justify-center">
        <div className="text-center p-8 max-w-md">
          <div className="text-red-600 mb-4">
            <Shield className="w-16 h-16 mx-auto" />
          </div>
          <h1 className="text-2xl font-bold text-red-800 mb-2">Acesso Negado</h1>
          <p className="text-red-700 mb-6">Não tem permissões para aceder ao painel de administração.</p>
          <Button onClick={() => window.location.href = createPageUrl("Dashboard")}>
            Voltar ao Seu Painel
          </Button>
        </div>
      </div>
    );
  }

  if (isLoading && !loadedTabs.current.has(activeTab)) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <Loader2 className="w-12 h-12 animate-spin text-gray-500" />
      </div>
    );
  }

  // Mock Kafka events
  const mockKafkaEvents = [
    { timestamp: new Date().toISOString(), type: 'Entrega Concluída', order_id: 'ORD-54321', status: 'success' },
    { timestamp: new Date(Date.now() - 2 * 60000).toISOString(), type: 'Transporte Iniciado', order_id: 'ORD-12345', status: 'info' },
    { timestamp: new Date(Date.now() - 5 * 60000).toISOString(), type: 'Transportador Aceitou', order_id: 'ORD-12345', status: 'info' },
    { timestamp: new Date(Date.now() - 10 * 60000).toISOString(), type: 'Pagamento Falhou', order_id: 'ORD-98765', status: 'error' },
    { timestamp: new Date(Date.now() - 12 * 60000).toISOString(), type: 'Nova Encomenda', order_id: 'ORD-98765', status: 'info' },
  ];

  const renderOverview = () => (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Card className="hover:shadow-md transition-shadow">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 text-yellow-500" />
                    Centro de Notificações
                </CardTitle>
                <CardDescription>Ações que requerem a sua atenção imediata.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="flex justify-between items-center p-3 bg-yellow-50 rounded-lg">
                    <div>
                        <p className="font-semibold">Aprovações de Utilizadores</p>
                        <p className="text-sm text-gray-600">{pendingUserApprovals.length} utilizadores aguardam.</p>
                    </div>
                    <Button size="sm" variant="outline" onClick={() => setActiveTab('approvals')}>Rever</Button>
                </div>
                <div className="flex justify-between items-center p-3 bg-yellow-50 rounded-lg">
                    <div>
                        <p className="font-semibold">Aprovações de Produtos</p>
                        <p className="text-sm text-gray-600">{pendingProductApprovals.length} produtos aguardam.</p>
                    </div>
                    <Button size="sm" variant="outline" onClick={() => setActiveTab('approvals')}>Rever</Button>
                </div>
                <div className="flex justify-between items-center p-3 bg-yellow-50 rounded-lg">
                    <div>
                        <p className="font-semibold">Disputas Abertas</p>
                        <p className="text-sm text-gray-600">{(Array.isArray(disputes) ? disputes : []).filter(d => d.status === 'open').length} disputas ativas.</p>
                    </div>
                    <Button size="sm" variant="outline" onClick={() => setActiveTab('disputes')}>Rever</Button>
                </div>
            </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <BarChart className="w-5 h-5 text-green-500" />
                    Atividade Recente
                </CardTitle>
                <CardDescription>Últimas ações na plataforma.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
                <h4 className="font-semibold text-sm">Últimas Encomendas</h4>
                {(Array.isArray(orders) ? orders : []).slice(-3).reverse().map(order => (
                    <div key={order.id} className="text-xs">
                        <p>Pedido <span className="font-bold">#{order.order_number}</span> - €{(order.total_amount || 0).toFixed(2)}</p>
                        <p className="text-gray-500">{new Date(order.created_date).toLocaleString('pt-PT')}</p>
                    </div>
                ))}
                 <h4 className="font-semibold text-sm pt-2 border-t">Novos Utilizadores</h4>
                 {(Array.isArray(users) ? users : []).slice(-3).reverse().map(user => (
                    <div key={user.id} className="text-xs">
                       <p>{user.full_name || 'Utilizador sem nome'} - {(Array.isArray(user.roles) ? user.roles : []).join(', ')}</p>
                       <p className="text-gray-500">{new Date(user.created_date).toLocaleString('pt-PT')}</p>
                    </div>
                 ))}
            </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-blue-500" />
                    Métricas Chave
                </CardTitle>
                 <CardDescription>Performance geral da plataforma.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="flex justify-between items-center">
                    <span className="text-sm">Total de Utilizadores</span>
                    <span className="font-bold">{(Array.isArray(users) ? users : []).length}</span>
                </div>
                <div className="flex justify-between items-center">
                    <span className="text-sm">Total de Produtos</span>
                    <span className="font-bold">{(Array.isArray(products) ? products : []).length}</span>
                </div>
                <div className="flex justify-between items-center">
                    <span className="text-sm">Total de Encomendas</span>
                    <span className="font-bold">{(Array.isArray(orders) ? orders : []).length}</span>
                </div>
                 <div className="flex justify-between items-center">
                    <span className="text-sm text-green-600">Volume de Vendas (Total)</span>
                    <span className="font-bold text-green-600">€{totalSalesVolume.toFixed(2)}</span>
                </div>
            </CardContent>
        </Card>
    </div>
  );

  const renderUsers = () => (
    <Card>
      <CardHeader>
        <CardTitle>Gestão de Utilizadores</CardTitle>
      </CardHeader>
      <CardContent>
         <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-2">
          <Input
            placeholder="Pesquisar utilizador..."
            value={userSearchTerm}
            onChange={e => setUserSearchTerm(e.target.value)}
            className="max-w-sm"
          />
          <Select value={selectedUserType} onValueChange={setSelectedUserType}>
            <SelectTrigger className="w-full sm:w-[180px]">
              <SelectValue placeholder="Filtrar por tipo" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              <SelectItem value="customer">Cliente</SelectItem>
              <SelectItem value="company">Empresa</SelectItem>
              <SelectItem value="supplier">Fornecedor</SelectItem>
              <SelectItem value="transporter">Transportador</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {Array.isArray(users) ? users
                .filter(u =>
                  u && (
                    (u.full_name?.toLowerCase().includes(userSearchTerm.toLowerCase()) ||
                     u.email?.toLowerCase().includes(userSearchTerm.toLowerCase())) &&
                    (selectedUserType === 'all' || (Array.isArray(u.roles) && u.roles.includes(selectedUserType)))
                  )
                )
                .map(u => (
                <TableRow key={u.id}>
                  <TableCell className="font-medium">{u.full_name}</TableCell>
                  <TableCell>{u.email}</TableCell>
                  <TableCell>{Array.isArray(u.roles) ? u.roles.join(', ') : 'N/A'}</TableCell>
                  <TableCell>
                    <Badge variant={u.banned ? 'destructive' : (Array.isArray(u.roles) && Array.isArray(u.approved_roles) && u.approved_roles.length === u.roles.length ? 'default' : 'outline')}>
                      {u.banned ? 'Banido' : (Array.isArray(u.roles) && Array.isArray(u.approved_roles) && u.approved_roles.length === u.roles.length ? 'Aprovado' : 'Pendente')}
                    </Badge>
                  </TableCell>
                </TableRow>
              )) : null}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );

  const renderProducts = () => (
    <Card>
      <CardHeader>
        <CardTitle>Gestão de Produtos</CardTitle>
        <CardDescription>Visualize e gira todos os produtos da plataforma.</CardDescription>
      </CardHeader>
      <CardContent>
         <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Produto</TableHead>
                <TableHead>Categoria</TableHead>
                <TableHead>Preço Público</TableHead>
                <TableHead>Estado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(Array.isArray(products) ? products : []).map(p => (
                <TableRow key={p.id}>
                  <TableCell>{p.name}</TableCell>
                  <TableCell>{p.category}</TableCell>
                  <TableCell>€{(p.price_public || 0).toFixed(2)}</TableCell>
                  <TableCell>
                    <Badge variant={p.approved ? "default" : "outline"}>
                      {p.approved ? "Aprovado" : "Pendente"}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
      </CardContent>
    </Card>
  );
  
  const renderOrders = () => (
      <Card>
          <CardHeader>
              <CardTitle>Gestão de Encomendas</CardTitle>
              <CardDescription>Visualize todas as encomendas realizadas na plataforma.</CardDescription>
          </CardHeader>
          <CardContent>
              <Table>
                  <TableHeader>
                      <TableRow>
                          <TableHead># Encomenda</TableHead>
                          <TableHead>Cliente</TableHead>
                          <TableHead>Total</TableHead>
                          <TableHead>Estado</TableHead>
                          <TableHead>Data</TableHead>
                      </TableRow>
                  </TableHeader>
                  <TableBody>
                      {(Array.isArray(orders) ? orders : []).map(o => {
                          const customer = (Array.isArray(users) ? users : []).find(u => u.id === o.customer_id);
                          return (
                              <TableRow key={o.id}>
                                  <TableCell>{o.order_number}</TableCell>
                                  <TableCell>{customer?.full_name || 'N/A'}</TableCell>
                                  <TableCell>€{(o.total_amount || 0).toFixed(2)}</TableCell>
                                  <TableCell><Badge>{o.status}</Badge></TableCell>
                                  <TableCell>{new Date(o.created_date).toLocaleDateString('pt-PT')}</TableCell>
                              </TableRow>
                          )
                      })}
                  </TableBody>
              </Table>
          </CardContent>
      </Card>
  );

  const renderApprovals = () => (
     <Card>
        <CardHeader><CardTitle>Aprovações Pendentes</CardTitle></CardHeader>
        <CardContent>
          <Tabs defaultValue="users" className="w-full">
            <TabsList className="grid w-full grid-cols-2 lg:grid-cols-4">
              <TabsTrigger value="users">Utilizadores ({pendingUserApprovals.length})</TabsTrigger>
              <TabsTrigger value="products">Produtos ({pendingProductApprovals.length})</TabsTrigger>
              <TabsTrigger value="vehicles">Veículos ({pendingVehicleApprovals.length})</TabsTrigger>
              <TabsTrigger value="returns">Devoluções ({pendingReturnRequests.length})</TabsTrigger>
            </TabsList>
            <TabsContent value="users">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader><TableRow><TableHead>Nome</TableHead><TableHead>Email</TableHead><TableHead>Função a Aprovar</TableHead><TableHead>Ações</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {Array.isArray(pendingUserApprovals) ? pendingUserApprovals.map(u => {
                      const userRoles = Array.isArray(u.roles) ? u.roles : [];
                      const approvedRoles = Array.isArray(u.approved_roles) ? u.approved_roles : [];
                      const rolesToApprove = userRoles.filter(r => !approvedRoles.includes(r));

                      return rolesToApprove.map(role => (
                        <TableRow key={`${u.id}-${role}`}>
                          <TableCell>{u.full_name}</TableCell>
                          <TableCell>{u.email}</TableCell>
                          <TableCell><Badge variant="outline">{role}</Badge></TableCell>
                          <TableCell>
                            <Button size="sm" onClick={async () => {
                              const updatedApprovedRoles = [...(u.approved_roles || []), role];
                              await User.update(u.id, { approved_roles: updatedApprovedRoles });
                              fetchDataForTab('approvals');
                            }}>Aprovar</Button>
                          </TableCell>
                        </TableRow>
                      ));
                    }).flat() : null}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>
            <TabsContent value="products">
              <div className="overflow-x-auto">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Nome do Produto</TableHead>
                            <TableHead>Fornecedor</TableHead>
                            <TableHead>Ações</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {Array.isArray(pendingProductApprovals) ? pendingProductApprovals.map(p => {
                            const supplier = Array.isArray(users) ? users.find(u => u.id === p.supplier_id || u.id === p.factory_id) : null;
                            return (
                                <TableRow key={p.id}>
                                    <TableCell>{p.name}</TableCell>
                                    <TableCell>{supplier?.full_name || 'N/A'}</TableCell>
                                    <TableCell>
                                        <Button size="sm" onClick={async () => {
                                          await Product.update(p.id, { approved: true });
                                          fetchDataForTab('approvals');
                                        }}>Aprovar</Button>
                                        <Button size="sm" variant="destructive" className="ml-2" onClick={async () => {
                                          await Product.delete(p.id);
                                          fetchDataForTab('approvals');
                                        }}>Rejeitar</Button>
                                    </TableCell>
                                </TableRow>
                            );
                        }) : null}
                    </TableBody>
                </Table>
              </div>
            </TabsContent>
            <TabsContent value="vehicles">
              <p className="text-center text-gray-500 py-4">Nenhum veículo pendente no momento.</p>
            </TabsContent>
            <TabsContent value="returns">
              <p className="text-center text-gray-500 py-4">Nenhuma devolução pendente no momento.</p>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
  );

  const renderLogistics = () => (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Rotas de Entrega Consolidadas</CardTitle>
          <CardDescription>Vistas gerais de rotas otimizadas para múltiplos pedidos.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Rota</TableHead>
                <TableHead>Transportador</TableHead>
                <TableHead>Nº de Pedidos</TableHead>
                <TableHead>Estado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(Array.isArray(deliveryRoutes) ? deliveryRoutes : []).map(route => (
                <TableRow key={route.id}>
                  <TableCell>{route.route_name}</TableCell>
                  <TableCell>Transportador #{route.transporter_id?.slice(-6) || 'N/A'}</TableCell>
                  <TableCell>{route.order_ids?.length || 0}</TableCell>
                  <TableCell><Badge>{route.status}</Badge></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Rss className="w-5 h-5 text-blue-500" />
            Monitor de Eventos em Tempo Real (Kafka)
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
            </span>
          </CardTitle>
          <CardDescription>Feed de eventos do sistema de logística.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-64 overflow-y-auto space-y-3 p-2 bg-gray-900 text-white rounded-md font-mono text-xs">
            {mockKafkaEvents.map((event, index) => (
              <div key={index} className="flex items-start gap-2">
                <span className="text-gray-500">{new Date(event.timestamp).toLocaleTimeString('pt-PT')}</span>
                <span className={
                  event.status === 'success' ? 'text-green-400' :
                  event.status === 'error' ? 'text-red-400' : 'text-blue-400'
                }>
                  [{event.type}]
                </span>
                <span className="flex-1 text-gray-300">
                  Pedido: {event.order_id}
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
  
  const renderDisputes = () => (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Gestão de Disputas</CardTitle>
          <CardDescription>
            Modere e resolva disputas entre clientes, fornecedores e transportadores.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Pedido</TableHead>
                <TableHead>Queixoso</TableHead>
                <TableHead>Acusado</TableHead>
                <TableHead>Motivo</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(Array.isArray(disputes) ? disputes : []).map(dispute => {
                const complainant = (Array.isArray(users) ? users : []).find(u => u.id === dispute.complainant_id);
                const defendant = (Array.isArray(users) ? users : []).find(u => u.id === dispute.defendant_id);
                return (
                  <TableRow key={dispute.id}>
                    <TableCell>#{dispute.order_id?.slice(-6)}</TableCell>
                    <TableCell>{complainant?.full_name || 'N/A'}</TableCell>
                    <TableCell>{defendant?.full_name || 'N/A'}</TableCell>
                    <TableCell>{dispute.reason}</TableCell>
                    <TableCell>
                      <Badge variant={dispute.status === 'open' ? 'destructive' : 'default'}>
                        {dispute.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Button variant="outline" size="sm" onClick={() => setSelectedDispute(dispute)} disabled={dispute.status !== 'open'}>
                        Rever
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
  
  const renderSettings = () => (
    <div className="space-y-6">
       <Card>
        <CardHeader>
          <CardTitle>Configurações Gerais</CardTitle>
          <CardDescription>Ajuste os parâmetros principais da plataforma.</CardDescription>
        </CardHeader>
        <CardContent>
          {editingSettings ? (
            <div className="space-y-4">
              <div>
                <Label htmlFor="site-name">Nome do Site</Label>
                <Input
                  id="site-name"
                  value={tempSettings.site_name || ''}
                  onChange={(e) => setTempSettings(prev => ({ ...prev, site_name: e.target.value }))}
                />
              </div>
              <div>
                <Label htmlFor="marketplace-commission">Comissão do Marketplace (%)</Label>
                <Input
                  id="marketplace-commission"
                  type="number"
                  value={tempSettings.marketplace_commission || ''}
                  onChange={(e) => setTempSettings(prev => ({ ...prev, marketplace_commission: parseFloat(e.target.value) }))}
                />
              </div>
              <div>
                <Label htmlFor="company-discount">Desconto Padrão para Empresas (%)</Label>
                <Input
                  id="company-discount"
                  type="number"
                  value={tempSettings.company_discount || ''}
                  onChange={(e) => setTempSettings(prev => ({ ...prev, company_discount: parseFloat(e.target.value) }))}
                />
              </div>
              <div>
                <Label htmlFor="sponsored-product-fee">Taxa de Produto Patrocinado (€)</Label>
                <Input
                  id="sponsored-product-fee"
                  type="number"
                  step="0.01"
                  value={tempSettings.sponsored_product_fee || ''}
                  onChange={(e) => setTempSettings(prev => ({ ...prev, sponsored_product_fee: parseFloat(e.target.value) }))}
                />
              </div>
              <div className="flex gap-2">
                <Button onClick={handleSaveSettings}>Guardar</Button>
                <Button variant="outline" onClick={() => setEditingSettings(false)}>Cancelar</Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm text-gray-500">Nome do Site</Label>
                  <p className="font-medium">{siteSettings.site_name}</p>
                </div>
                <div>
                  <Label className="text-sm text-gray-500">Comissão do Marketplace</Label>
                  <p className="font-medium">{siteSettings.marketplace_commission}%</p>
                </div>
                <div>
                  <Label className="text-sm text-gray-500">Desconto para Empresas</Label>
                  <p className="font-medium">{siteSettings.company_discount}%</p>
                </div>
                <div>
                  <Label className="text-sm text-gray-500">Taxa de Produto Patrocinado</Label>
                  <p className="font-medium">€{siteSettings.sponsored_product_fee}</p>
                </div>
              </div>
              <Button variant="outline" onClick={() => { setEditingSettings(true); setTempSettings(siteSettings); }}>
                <Edit className="w-4 h-4 mr-2" />
                Editar Configurações
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Conteúdo de Suporte e Legal */}
      <Card>
        <CardHeader>
          <CardTitle>Gestão de Conteúdo</CardTitle>
          <CardDescription>Edite o conteúdo das páginas de suporte e legais</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Suporte</h3>
            <div className="grid gap-2">
              <Button variant="outline" onClick={() => handleEditContent(siteContentList.find(c => c.slug === 'help-center')?.id)}>
                <FileText className="w-4 h-4 mr-2" />
                Central de Ajuda
              </Button>
              <Button variant="outline" onClick={() => handleEditContent(siteContentList.find(c => c.slug === 'dispute-resolution')?.id)}>
                <FileText className="w-4 h-4 mr-2" />
                Resolução de Litígios
              </Button>
              <Button variant="outline" onClick={() => handleEditContent(siteContentList.find(c => c.slug === 'returns-policy')?.id)}>
                <FileText className="w-4 h-4 mr-2" />
                Devoluções
              </Button>
            </div>

            <h3 className="text-lg font-semibold">Legal</h3>
            <div className="grid gap-2">
              <Button variant="outline" onClick={() => handleEditContent(siteContentList.find(c => c.slug === 'terms-of-use')?.id)}>
                <FileText className="w-4 h-4 mr-2" />
                Termos e Condições Gerais
              </Button>
              <Button variant="outline" onClick={() => handleEditContent(siteContentList.find(c => c.slug === 'privacy-policy')?.id)}>
                <FileText className="w-4 h-4 mr-2" />
                Política de Privacidade
              </Button>
              {/* Corrected potential logical error: Assuming 'Política de Devoluções' under Legal should have a distinct slug or link to different content than 'Devoluções' under Support. */}
              {/* If 'returns-policy' is truly the same content for both, no change is needed here. Otherwise, update the slug below to match a distinct legal returns policy content. */}
              <Button variant="outline" onClick={() => handleEditContent(siteContentList.find(c => c.slug === 'legal-returns-policy')?.id)}>
                <FileText className="w-4 h-4 mr-2" />
                Política de Devoluções
              </Button>
              <Button variant="outline">
                <FileText className="w-4 h-4 mr-2" />
                📋 Livro de Reclamações
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );

  return (
    <div className="p-4 sm:p-6 lg:p-8 bg-gray-50 min-h-screen">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Painel de Administração</h1>
        <p className="text-gray-600">Bem-vindo, {adminUser.full_name}. Gestão total da plataforma.</p>
        
        {/* Overview Stats */}
        <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <StatCard title="Vendas Totais" value={`€${totalSalesVolume.toFixed(2)}`} icon={DollarSign} color="green" />
          <StatCard title="Novos Utilizadores (Mês)" value={(Array.isArray(users) ? users : []).length} icon={Users} color="blue" />
          <StatCard title="Encomendas Ativas" value={(Array.isArray(orders) ? orders : []).filter(o => o && !['delivered', 'cancelled'].includes(o.status)).length} icon={ShoppingCart} color="yellow" />
          <StatCard title="Disputas Abertas" value={(Array.isArray(disputes) ? disputes : []).filter(d => d.status === 'open').length} icon={ShieldAlert} color="red" />
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <div className="border-b">
          <TabsList className="flex w-full overflow-x-auto pb-1">
            <TabsTrigger value="overview">Visão Geral</TabsTrigger>
            <TabsTrigger value="approvals">Aprovações</TabsTrigger>
            <TabsTrigger value="users">Utilizadores</TabsTrigger>
            <TabsTrigger value="products">Produtos</TabsTrigger>
            <TabsTrigger value="orders">Encomendas</TabsTrigger>
            <TabsTrigger value="logistics">Logística</TabsTrigger>
            <TabsTrigger value="disputes">Disputas</TabsTrigger>
            <TabsTrigger value="marketing">🚀 Marketing</TabsTrigger>
            <TabsTrigger value="settings">⚙️ Configurações</TabsTrigger>
          </TabsList>
        </div>
        <TabsContent value="overview">{renderOverview()}</TabsContent>
        <TabsContent value="approvals">{renderApprovals()}</TabsContent>
        <TabsContent value="users">{renderUsers()}</TabsContent>
        <TabsContent value="products">{renderProducts()}</TabsContent>
        <TabsContent value="orders">{renderOrders()}</TabsContent>
        <TabsContent value="logistics">{renderLogistics()}</TabsContent>
        <TabsContent value="disputes">{renderDisputes()}</TabsContent>
        <TabsContent value="marketing">
          {activeTab === 'marketing' && renderMarketing()}
        </TabsContent>
        <TabsContent value="settings">
          {activeTab === 'settings' && renderSettings()}
        </TabsContent>
      </Tabs>
      
      {/* Dialog for Dispute Resolution */}
      {selectedDispute && (
        <Dialog open={!!selectedDispute} onOpenChange={() => setSelectedDispute(null)}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Resolver Disputa - Pedido #{selectedDispute.order_id?.slice(-6)}</DialogTitle>
              <DialogDescription>
                Analise o caso e insira a sua decisão para resolver esta disputa.
              </DialogDescription>
            </DialogHeader>
            <div className="py-4 space-y-4">
              <div>
                <p><strong>Queixoso:</strong> {(Array.isArray(users) ? users : []).find(u => u.id === selectedDispute.complainant_id)?.full_name || 'N/A'}</p>
                <p><strong>Motivo:</strong> {selectedDispute.reason}</p>
                <p><strong>Descrição:</strong> {selectedDispute.description}</p>
              </div>
              <Textarea 
                placeholder="Descreva a resolução aplicada..."
                value={disputeResolution}
                onChange={(e) => setDisputeResolution(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button variant="secondary" onClick={() => setSelectedDispute(null)}>Cancelar</Button>
              <Button onClick={handleResolveDispute}>Resolver Disputa</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Dialog for Content Editing */}
      {editingContent && (
        <Dialog open={!!editingContent} onOpenChange={() => setEditingContent(null)}>
          <DialogContent className="max-w-4xl">
            <DialogHeader>
              <DialogTitle>Editar Conteúdo: {editingContent?.slug}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Título</Label>
                <Input 
                  value={contentTitle} 
                  onChange={(e) => setContentTitle(e.target.value)} 
                />
              </div>
              <div>
                <Label>Conteúdo</Label>
                <ReactQuill
                  value={contentBody}
                  onChange={setContentBody}
                  modules={quillModules}
                  style={{ height: '300px', marginBottom: '50px' }}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditingContent(null)}>
                Cancelar
              </Button>
              <Button onClick={handleSaveContent}>
                <Save className="w-4 h-4 mr-2" />
                Guardar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
