
import React, { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import {
  Project, Order, Task, Invoice, Driver, Equipment, User, DeliveryAddress,
  AffiliateCommission, QuoteRequest, CompanyCredit, SafetyReport // Added SafetyReport entity
} from "@/api/entities";
import StatCard from "./common/StatCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { UploadFile } from "@/api/integrations";
import InteractiveMap from "../common/InteractiveMap";

import {
  Building2, HardHat, ListChecks, Euro, Wrench, FileText, ShieldCheck, PlusCircle,
  TrendingUp, BarChart, Users, Eye, Check, Clock, AlertTriangle, ShoppingCart,
  CreditCard, Share2, HelpCircle, ExternalLink, MessageSquare, Phone, Mail,
  DollarSign, Package, Award, Star, MapPin, Bell, Settings, UserIcon, Download, Trophy,
  Calendar, Navigation, Copy, QrCode, Upload, Loader2, Send, MessageCircle, ThumbsUp,
  Truck as TruckIcon, CheckCircle2, Apple, Play, Gift,
  PauseCircle, StopCircle, ArrowRight, ChevronRight, TrendingDown, Trash2,
  BarChart3, Edit, CheckCircle
} from "lucide-react";

export default function CompanyDashboard({ user }) {
  const [activeTab, setActiveTab] = useState("visao-geral");
  const [isLoading, setIsLoading] = useState(true);

  // Data states
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [orders, setOrders] = useState([]);
  const [addresses, setAddresses] = useState([]);
  const [commissions, setCommissions] = useState([]);
  const [quotes, setQuotes] = useState([]);
  const [creditLines, setCreditLines] = useState([]);
  const [personnel, setPersonnel] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [equipment, setEquipment] = useState([]);
  const [safetyReports, setSafetyReports] = useState([]);

  // Form states
  const [showProjectDialog, setShowProjectDialog] = useState(false);
  const [projectForm, setProjectForm] = useState({
    name: '',
    address: '',
    latitude: null,
    longitude: null,
    budget: '',
    start_date: '',
    end_date: ''
  });

  const [showTaskDialog, setShowTaskDialog] = useState(false);
  const [newTask, setNewTask] = useState({ title: "", scheduled_date: "", type: "purchase", project_id: "" });

  // New states for quotes and payments based on outline
  const [showQuoteRequestDialog, setShowQuoteRequestDialog] = useState(false);
  const [newQuoteRequest, setNewQuoteRequest] = useState({ title: '', project_id: '', budget: 0, deadline: '', details: '', attachments: [] });
  const [selectedQuoteRequest, setSelectedQuoteRequest] = useState(null); // For detailed view of a quote request

  // States for editing quotes and chat within quotes
  const [isEditingQuote, setIsEditingQuote] = useState(false);
  const [editingQuoteData, setEditingQuoteData] = useState({});
  const [chatMessage, setChatMessage] = useState('');
  const [isSendingMessage, setIsSendingMessage] = useState(false);

  // Payment and management states
  const [showAddPaymentMethod, setShowAddPaymentMethod] = useState(false);
  const [showVoucherPurchase, setShowVoucherPurchase] = useState(false);
  const [selectedVoucherAmount, setSelectedVoucherAmount] = useState(0);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [newPaymentMethod, setNewPaymentMethod] = useState({
    type: 'card',
    card_number: '',
    expiry_month: '',
    expiry_year: '',
    cvv: '',
    cardholder_name: '',
    iban: '',
    bank_name: ''
  });

  const [availableBalance, setAvailableBalance] = useState(0); // For the company's internal credit/balance

  // Affiliate code for companies
  const [companyAffiliateCode, setCompanyAffiliateCode] = useState(user.company_affiliate_code || '');

  // New states for chat and rating
  const [showChatDialog, setShowChatDialog] = useState(false);
  const [showRatingDialog, setShowRatingDialog] = useState(false);
  const [selectedOrderForChat, setSelectedOrderForChat] = useState(null);
  const [selectedOrderForRating, setSelectedOrderForRating] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [rating, setRating] = useState(0);
  const [ratingComment, setRatingComment] = useState('');

  // Stats
  const [kpis, setKpis] = useState({
    activeProjects: 0,
    tasksDue: 0,
    overdueInvoices: 0,
    totalBudget: 0,
    totalSpent: 0,
    totalOrders: 0,
    affiliateEarnings: 0,
    referrals: 0 // New KPI for referrals as per outline
  });

  // Payment and affiliate states (similar to customer dashboard)
  const [paymentMethods, setPaymentMethods] = useState([]);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const companyId = user?.id;

      if (!companyId) {
        console.error("Company ID not found");
        setIsLoading(false);
        return;
      }

      const promises = [
        Project.filter({ company_id: companyId }).catch(() => []),
        Order.filter({ customer_id: companyId }).catch(() => []),
        DeliveryAddress.filter({ user_id: companyId }).catch(() => []),
        AffiliateCommission.filter({ affiliate_id: companyId }).catch(() => []),
        QuoteRequest.filter({ company_id: companyId }).catch(() => []),
        CompanyCredit.filter({ company_id: companyId }).catch(() => []),
        Driver.filter({ company_id: companyId }).catch(() => []),
        Equipment.filter({ company_id: companyId }).catch(() => []),
        Task.filter({ company_id: companyId }).catch(() => []),
        Invoice.filter({ company_id: companyId }).catch(() => []),
        SafetyReport.filter({ company_id: companyId }).catch(() => [])
      ];

      const [
        userProjects = [],
        userOrders = [],
        userAddresses = [],
        userCommissions = [],
        userQuotes = [],
        userCreditLines = [],
        companyDrivers = [],
        companyEquipment = [],
        userTasks = [],
        userInvoices = [],
        userSafetyReports = []] =
        await Promise.all(promises);

      setProjects(userProjects);

      const mockOrders = userOrders.map((order, index) => ({
        ...order,
        payment_status: order.payment_status || (index % 2 === 0 ? 'paid' : 'pending'),
        estimated_arrival: new Date(Date.now() + (index * 3600000)).toISOString(),
        delivery_address: order.delivery_address || `Rua Teste ${index + 1}, Cidade`,
        customer_rating: order.customer_rating || null,
        customer_review_comment: order.customer_review_comment || null
      }));
      setOrders(mockOrders);

      setAddresses(userAddresses);
      setCommissions(userCommissions);
      setQuotes(userQuotes);
      setCreditLines(userCreditLines);
      setDrivers(companyDrivers);
      setEquipment(companyEquipment);
      setTasks(userTasks);
      setInvoices(userInvoices);
      setSafetyReports(userSafetyReports);

      setPersonnel([
        { id: 'user1', full_name: 'João Silva', email: 'joao@empresa.pt', roles: ['Engenheiro'] },
        { id: 'user2', full_name: 'Maria Santos', email: 'maria@empresa.pt', roles: ['Arquiteta'] }]
      );

      const enhancedPaymentMethods = [
        { id: 1, type: 'card', last4: '4532', brand: 'Visa', isDefault: true, cardholder_name: 'JOÃO SILVA', expiry: '12/25' },
        { id: 2, type: 'transfer', iban: 'PT50****1234', bank: 'Millennium BCP', isDefault: false },
      ];

      if (userCreditLines.length > 0) {
        userCreditLines.forEach((credit, index) => {
          if (credit && typeof credit === 'object') {
            enhancedPaymentMethods.push({
              id: 100 + index,
              type: 'credit_line',
              supplier_name: credit.supplier_name || 'Fornecedor',
              limit: credit.credit_limit || 0,
              used: credit.used_credit || 0,
              available: (credit.credit_limit || 0) - (credit.used_credit || 0),
              payment_terms: credit.payment_terms || 30,
              isDefault: false
            });
          }
        });
      }
      setPaymentMethods(enhancedPaymentMethods);

      const totalAvailableCredit = userCreditLines.reduce((sum, credit) => {
        return sum + ((credit.credit_limit || 0) - (credit.used_credit || 0));
      }, 0);
      setAvailableBalance(totalAvailableCredit);

      const totalSpent = userProjects.reduce((sum, p) => sum + (p?.spent_amount || 0), 0);
      const affiliateEarnings = userCommissions.reduce((sum, c) => sum + (c?.commission_amount || 0), 0);
      const tasksDue = userTasks.filter((t) => t && new Date(t.scheduled_date) < new Date() && t.status !== 'Concluída').length;
      const overdueInvoicesCount = userInvoices.filter((inv) => inv && inv.status !== 'Paga' && new Date(inv.due_date) < new Date()).length;

      setKpis({
        activeProjects: userProjects.filter((p) => p?.status === 'in_progress').length,
        tasksDue: tasksDue,
        overdueInvoices: overdueInvoicesCount,
        totalBudget: userProjects.reduce((sum, p) => sum + (p?.budget || 0), 0),
        totalSpent: totalSpent,
        totalOrders: userOrders.length,
        affiliateEarnings: affiliateEarnings,
        referrals: userCommissions.length > 0 ? 5 : 0
      });

      if (user && !user.company_affiliate_code) {
        const uniqueCode = `EMP${user.company_name?.substring(0, 3).toUpperCase() || 'COM'}${Date.now().toString().slice(-4)}`;
        setCompanyAffiliateCode(uniqueCode);
        try {
          await User.updateMyUserData({ company_affiliate_code: uniqueCode });
        } catch (updateError) {
          console.error("Error updating affiliate code:", updateError);
        }
      }

    } catch (error) {
      console.error("Erro ao carregar dados da empresa:", error);
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleScheduleTask = (projectId = "") => {
    setNewTask((prev) => ({ ...prev, project_id: projectId }));
    setShowTaskDialog(true);
  };

  const handleCreateTask = async () => {
    try {
      if (!newTask.title || !newTask.scheduled_date || !newTask.project_id) {
        alert("Por favor, preencha o título, a data agendada e selecione um projeto para a tarefa.");
        return;
      }
      const createdTask = await Task.create({
        title: newTask.title,
        scheduled_date: newTask.scheduled_date,
        type: newTask.type,
        project_id: newTask.project_id,
        company_id: user.id,
        status: 'Agendada'
      });

      setTasks((prev) => [...prev, createdTask]);
      setShowTaskDialog(false);
      setNewTask({ title: "", scheduled_date: "", type: "purchase", project_id: "" });
      alert("Tarefa agendada com sucesso!");
      fetchData();
    } catch (error) {
      console.error("Erro ao agendar tarefa:", error);
      alert("Ocorreu um erro ao agendar a tarefa.");
    }
  };

  const getStatusBadge = (status, type) => {
    const configs = {
      project: {
        'planning': 'bg-gray-200 text-gray-800',
        'in_progress': 'bg-blue-100 text-blue-800',
        'completed': 'bg-green-100 text-green-800'
      },
      task: {
        'A Fazer': 'bg-yellow-100 text-yellow-800',
        'Agendada': 'bg-blue-100 text-blue-800',
        'Em Curso': 'bg-indigo-100 text-indigo-800',
        'Concluída': 'bg-green-100 text-green-800',
        'Bloqueada': 'bg-red-100 text-red-800'
      },
      order: {
        'pending': 'bg-yellow-100 text-yellow-800',
        'confirmed': 'bg-blue-100 text-blue-800',
        'in_transit': 'bg-purple-100 text-purple-800',
        'delivered': 'bg-green-100 text-green-800',
        'customer_confirmed': 'bg-emerald-100 text-emerald-800',
        'cancelled': 'bg-red-100 text-red-800'
      },
      payment: {
        'Paga': 'bg-green-100 text-green-800',
        'pending': 'bg-yellow-100 text-yellow-800',
        'released': 'bg-blue-100 text-blue-800',
        'refunded': 'bg-gray-100 text-gray-800',
        'Atrasada': 'bg-red-100 text-red-800' // Added for invoices
      },
      equipment: {
        'available': 'bg-green-100 text-green-800',
        'in_use': 'bg-blue-100 text-blue-800',
        'maintenance': 'bg-yellow-100 text-yellow-800',
        'broken': 'bg-red-100 text-red-800'
      }
    };
    const style = type === 'payment' ? configs.payment[status] : configs[type]?.[status];
    return <Badge className={style || 'bg-gray-100'}>{status}</Badge>;
  };

  const handleNewQuoteRequestSubmit = async (e) => {
    e.preventDefault();

    const dataToSubmit = isEditingQuote ? editingQuoteData : newQuoteRequest;

    if (!dataToSubmit.title || !dataToSubmit.project_id || dataToSubmit.budget <= 0 || !dataToSubmit.deadline) {
      alert("Por favor, preencha todos os campos obrigatórios para o pedido de orçamento.");
      return;
    }

    try {
      if (isEditingQuote) {
        await QuoteRequest.update(dataToSubmit.id, {
          title: dataToSubmit.title,
          project_id: dataToSubmit.project_id,
          budget: dataToSubmit.budget,
          deadline: dataToSubmit.deadline,
          details: dataToSubmit.details,
        });
        alert("Pedido de orçamento atualizado com sucesso!");
      } else {
        await QuoteRequest.create({
          ...dataToSubmit,
          company_id: user.id,
          status: 'open',
          created_at: new Date().toISOString(),
          quotes_received: [],
          messages: [] // Initialize messages for new quote requests
        });
        alert("Pedido de orçamento criado com sucesso!");
      }

      setShowQuoteRequestDialog(false);
      setIsEditingQuote(false);
      setNewQuoteRequest({ title: '', project_id: '', budget: 0, deadline: '', details: '', attachments: [] });
      setEditingQuoteData({});
      fetchData();
    } catch (error) {
      console.error("Erro ao processar pedido de orçamento:", error);
      alert("Ocorreu um erro ao processar o pedido de orçamento.");
    }
  };

  const handleEditQuoteRequest = (request) => {
    setIsEditingQuote(true);
    setEditingQuoteData({
      id: request.id,
      title: request.title,
      project_id: request.project_id,
      budget: request.budget,
      deadline: request.deadline ? new Date(request.deadline).toISOString().split('T')[0] : '', // Format to YYYY-MM-DD
      details: request.details || ''
    });
    setShowQuoteRequestDialog(true);
  };

  const handleSendChatMessage = async () => {
    if (!chatMessage.trim() || !selectedQuoteRequest) return;
    setIsSendingMessage(true);
    try {
      const newMessageObj = {
        sender_id: user.id,
        sender_name: user.company_name || user.full_name,
        content: chatMessage,
        timestamp: new Date().toISOString()
      };

      const updatedMessages = [...(selectedQuoteRequest.messages || []), newMessageObj];
      await QuoteRequest.update(selectedQuoteRequest.id, { messages: updatedMessages });

      setSelectedQuoteRequest(prev => ({ ...prev, messages: updatedMessages })); // Update local state
      setChatMessage('');
    } catch (error) {
      console.error("Erro ao enviar mensagem:", error);
      alert("Não foi possível enviar a mensagem.");
    } finally {
      setIsSendingMessage(false);
    }
  };

  const detectCardBrand = (number) => {
    if (number.startsWith('4')) return 'Visa';
    if (number.startsWith('5')) return 'Mastercard';
    if (number.startsWith('3')) return 'American Express';
    return 'Cartão';
  };

  const handleAddPaymentMethod = async () => {
    setIsProcessingPayment(true);
    try {
      if (newPaymentMethod.type === 'card' && (!newPaymentMethod.card_number || !newPaymentMethod.cardholder_name || !newPaymentMethod.expiry_month || !newPaymentMethod.expiry_year || !newPaymentMethod.cvv)) {
        alert("Por favor, preencha todos os campos do cartão.");
        setIsProcessingPayment(false);
        return;
      }
      if (newPaymentMethod.type === 'transfer' && (!newPaymentMethod.iban || !newPaymentMethod.bank_name)) {
        alert("Por favor, preencha todos os campos da transferência bancária.");
        setIsProcessingPayment(false);
        return;
      }

      const newMethod = {
        id: Date.now(),
        type: newPaymentMethod.type,
        ...(newPaymentMethod.type === 'card' ? {
          last4: newPaymentMethod.card_number.slice(-4),
          brand: detectCardBrand(newPaymentMethod.card_number),
          cardholder_name: newPaymentMethod.cardholder_name,
          expiry: `${newPaymentMethod.expiry_month}/${newPaymentMethod.expiry_year}`
        } : {
          iban: `${newPaymentMethod.iban.substring(0, 6)}****${newPaymentMethod.iban.slice(-4)}`,
          bank: newPaymentMethod.bank_name
        }),
        isDefault: paymentMethods.length === 0
      };

      setPaymentMethods(prev => [...prev, newMethod]);
      setShowAddPaymentMethod(false);
      setNewPaymentMethod({
        type: 'card', card_number: '', expiry_month: '', expiry_year: '',
        cvv: '', cardholder_name: '', iban: '', bank_name: ''
      });
      alert("Método de pagamento adicionado com sucesso!");
    } catch (error) {
      alert("Erro ao adicionar método. Tente novamente.");
    } finally {
      setIsProcessingPayment(false);
    }
  };

  const handleVoucherPurchase = async (amount) => {
    if (paymentMethods.length === 0) {
      alert("Adicione um método de pagamento primeiro!");
      setShowAddPaymentMethod(true);
      return;
    }

    setIsProcessingPayment(true);
    try {
      const paymentData = {
        amount: amount,
        currency: 'EUR',
        description: `Compra de saldo - €${amount}`,
        customer_id: user.id,
        payment_method: paymentMethods.find(m => m.isDefault) || paymentMethods[0]
      };

      await new Promise(resolve => setTimeout(resolve, 2000));

      setAvailableBalance(prev => (prev || 0) + amount);
      setShowVoucherPurchase(false);

      alert(`Pagamento de €${amount.toLocaleString()} processado com sucesso! Saldo adicionado à sua conta.`);

    } catch (error) {
      alert("Erro no pagamento. Tente novamente ou contacte o suporte.");
    } finally {
      setIsProcessingPayment(false);
    }
  };

  const handleRemovePaymentMethod = async (methodId) => {
    if (confirm("Tem certeza que deseja remover este método de pagamento?")) {
      setPaymentMethods(prev => prev.filter(m => m.id !== methodId));
      alert("Método de pagamento removido!");
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <span className="ml-4 text-lg">A carregar dashboard de gestão...</span>
      </div>);

  }

  return (
    <div className="min-h-screen bg-gray-100">
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto py-4 px-4 sm:px-6 lg:px-8 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-gray-900">
            Painel de empresas
          </h1>
        </div>
      </header>

      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        {/* KPI Cards */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-5">
          <StatCard title="Obras Ativas" value={kpis.activeProjects} icon={HardHat} color="blue" />
          <StatCard title="Tarefas Atrasadas" value={kpis.tasksDue} icon={Clock} color="orange" />
          <StatCard title="Faturas Atrasadas" value={kpis.overdueInvoices} icon={FileText} color="red" />
          <StatCard title="Orçamento Total" value={`€${kpis.totalBudget.toLocaleString()}`} icon={Euro} color="green" />
          <StatCard title="Gasto Total" value={`€${kpis.totalSpent.toLocaleString()}`} icon={TrendingUp} color="purple" />
        </div>
        {/* Main Tabs */}
        <Tabs defaultValue="visao-geral" className="mt-6">
          <TabsList className="grid w-full grid-cols-9">
            <TabsTrigger value="visao-geral">📊 Visão Geral</TabsTrigger>
            <TabsTrigger value="obras">🏗️ Obras</TabsTrigger>
            <TabsTrigger value="orcamentos">💬 Orçamentos</TabsTrigger>
            <TabsTrigger value="tarefas">📋 Tarefas</TabsTrigger>
            <TabsTrigger value="custos">💰 Custos</TabsTrigger>
            <TabsTrigger value="transportes">🚛 Transportes</TabsTrigger>
            <TabsTrigger value="encomendas">📦 Encomendas</TabsTrigger>
            <TabsTrigger value="pagamentos">💳 Pagamentos</TabsTrigger>
            <TabsTrigger value="afiliados">🤝 Afiliados</TabsTrigger>
          </TabsList>

          {/* Visão Geral */}
          <TabsContent value="visao-geral" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>🏗️ Projetos Ativos</CardTitle>
              </CardHeader>
              <CardContent>
                {projects.length > 0 ?
                  <div className="space-y-4">
                    {projects.map((p) =>
                      <div key={p.id}>
                        <div className="flex justify-between mb-1">
                          <span className="text-base font-medium text-blue-700">{p.name}</span>
                          <span className="text-sm font-medium text-blue-700">{Math.round((p.spent_amount || 0) / (p.budget || 1) * 100)}%</span>
                        </div>
                        <Progress value={(p.spent_amount || 0) / (p.budget || 1) * 100} className="w-full" />
                      </div>
                    )}
                  </div> :

                  <div className="text-center py-8">
                    <HardHat className="w-12 h-12 mx-auto text-gray-300 mb-4" />
                    <h3 className="text-lg font-medium text-gray-600 mb-2">Nenhum projeto ativo</h3>
                    <p className="text-gray-500 mb-4">Comece criando o seu primeiro projeto de construção!</p>
                    <Button onClick={() => setShowProjectDialog(true)}>
                      <PlusCircle className="w-4 h-4 mr-2" />
                      Criar Primeiro Projeto
                    </Button>
                  </div>
                }
              </CardContent>
            </Card>
          </TabsContent>

          {/* Obras Tab - Enhanced with Map */}
          <TabsContent value="obras">
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-2xl font-bold">🏗️ Gestão de Obras</h2>
                  <p className="text-gray-600">Supervisione todas as suas obras em curso e planeadas</p>
                </div>
                <Dialog open={showProjectDialog} onOpenChange={setShowProjectDialog}>
                  <DialogTrigger asChild>
                    <Button>
                      <PlusCircle className="w-4 h-4 mr-2" />
                      Nova Obra
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-3xl">
                    <DialogHeader>
                      <DialogTitle>Criar Nova Obra</DialogTitle>
                      <DialogDescription>
                        Defina os detalhes da obra e selecione a localização no mapa
                      </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label>Nome da Obra</Label>
                          <Input
                            placeholder="Ex: Residencial Jardins da Colina"
                            value={projectForm.name}
                            onChange={(e) => setProjectForm({ ...projectForm, name: e.target.value })}
                          />
                        </div>
                        <div>
                          <Label>Orçamento Previsto</Label>
                          <Input
                            type="number"
                            placeholder="€50.000"
                            value={projectForm.budget}
                            onChange={(e) => setProjectForm({ ...projectForm, budget: e.target.value })}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label>Data de Início</Label>
                          <Input
                            type="date"
                            value={projectForm.start_date}
                            onChange={(e) => setProjectForm({ ...projectForm, start_date: e.target.value })}
                          />
                        </div>
                        <div>
                          <Label>Data Prevista de Fim</Label>
                          <Input
                            type="date"
                            value={projectForm.end_date}
                            onChange={(e) => setProjectForm({ ...projectForm, end_date: e.target.value })}
                          />
                        </div>
                      </div>

                      <div>
                        <Label>Localização da Obra</Label>
                        <div className="mt-2 border rounded-lg overflow-hidden" style={{ height: '300px' }}>
                          <InteractiveMap
                            initialLat={39.3999}
                            initialLng={-8.2245}
                            onLocationSelect={(lat, lng, address) => {
                              setProjectForm({
                                ...projectForm,
                                latitude: lat,
                                longitude: lng,
                                address: address
                              });
                            }}
                            showAddressSearch={true}
                          />
                        </div>
                        {projectForm.address && (
                          <p className="text-sm text-gray-600 mt-2">
                            📍 {projectForm.address}
                          </p>
                        )}
                      </div>
                    </div>
                    <DialogFooter>
                      <Button variant="outline" onClick={() => setShowProjectDialog(false)}>
                        Cancelar
                      </Button>
                      <Button onClick={async () => {
                        try {
                          await Project.create({
                            name: projectForm.name,
                            address: projectForm.address,
                            latitude: projectForm.latitude,
                            longitude: projectForm.longitude,
                            budget: parseFloat(projectForm.budget),
                            start_date: projectForm.start_date,
                            end_date: projectForm.end_date,
                            company_id: user.id,
                            status: 'planning', // Default status for new project
                            spent_amount: 0 // Initialize spent amount
                          });
                          setShowProjectDialog(false);
                          setProjectForm({
                            name: '', address: '', latitude: null, longitude: null,
                            budget: '', start_date: '', end_date: ''
                          });
                          fetchData();
                          alert("Nova obra criada com sucesso!");
                        } catch (error) {
                          console.error('Erro ao criar obra:', error);
                          alert("Ocorreu um erro ao criar a nova obra.");
                        }
                      }}>
                        <MapPin className="w-4 h-4 mr-2" />
                        Criar Obra
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>

              {projects.length > 0 ?
                <Card>
                  <CardHeader>
                    <CardTitle>As Suas Obras</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Nome da Obra</TableHead>
                          <TableHead>Endereço</TableHead>
                          <TableHead>Orçamento</TableHead>
                          <TableHead>Estado</TableHead>
                          <TableHead>Ações</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {projects.map((p) =>
                          <TableRow key={p.id}>
                            <TableCell className="font-medium">{p.name}</TableCell>
                            <TableCell>{p.address}</TableCell>
                            <TableCell>€{(p.budget || 0).toLocaleString()}</TableCell>
                            <TableCell>{getStatusBadge(p.status, 'project')}</TableCell>
                            <TableCell>
                              <Button variant="outline" size="sm" onClick={() => handleScheduleTask(p.id)}>
                                <ListChecks className="w-4 h-4" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
                :
                <div className="text-center py-8">
                  <Building2 className="w-12 h-12 mx-auto text-gray-300 mb-4" />
                  <p className="text-gray-500">Nenhum projeto criado ainda</p>
                </div>
              }

              {/* Project Locations */}
              <Card>
                <CardHeader>
                  <CardTitle>📍 Locais de Obra (Endereços de Entrega)</CardTitle>
                  <CardDescription>Estes são os endereços das suas obras ativas.</CardDescription>
                </CardHeader>
                <CardContent>
                  {projects.length > 0 ?
                    <div className="space-y-3">
                      {projects.map((p) =>
                        <div key={p.id} className="flex items-center gap-4 p-3 border rounded-lg">
                          <MapPin className="w-5 h-5 text-blue-500" />
                          <div>
                            <p className="font-semibold">{p.name}</p>
                            <p className="text-sm text-gray-600">{p.address || 'Endereço não especificado'}</p>
                          </div>
                        </div>
                      )}
                    </div> :

                    <p className="text-center text-gray-500 py-4">Nenhuma obra criada para mostrar os endereços.</p>
                  }
                </CardContent>
              </Card>
            </div>
          </TabsContent>


          {/* Orçamentos Tab - Enhanced with Edit and Chat */}
          <TabsContent value="orcamentos">
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-2xl font-bold">💬 Pedidos de Orçamento</h2>
                  <p className="text-gray-600">Gerir pedidos, analisar propostas e comunicar com administradores</p>
                </div>
                <Dialog open={showQuoteRequestDialog} onOpenChange={(open) => {
                  setShowQuoteRequestDialog(open);
                  if (!open) { // Reset on close
                    setIsEditingQuote(false);
                    setEditingQuoteData({});
                    setNewQuoteRequest({ title: '', project_id: '', budget: 0, deadline: '', details: '', attachments: [] });
                  }
                }}>
                  <DialogTrigger asChild>
                    <Button>
                      <PlusCircle className="w-4 h-4 mr-2" />
                      Novo Pedido de Orçamento
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-2xl">
                    <DialogHeader>
                      <DialogTitle>{isEditingQuote ? 'Editar Pedido de Orçamento' : 'Criar Novo Pedido de Orçamento'}</DialogTitle>
                      <DialogDescription>
                        {isEditingQuote ? 'Atualize os dados do seu pedido.' : 'Descreva o que precisa e associe a uma obra. A nossa equipa irá contactar fornecedores por si.'}
                      </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleNewQuoteRequestSubmit} className="space-y-4">
                      <div>
                        <Label htmlFor="quoteTitle">Título do Pedido</Label>
                        <Input
                          id="quoteTitle"
                          value={isEditingQuote ? editingQuoteData.title || '' : newQuoteRequest.title}
                          onChange={(e) => isEditingQuote ?
                            setEditingQuoteData({ ...editingQuoteData, title: e.target.value }) :
                            setNewQuoteRequest({ ...newQuoteRequest, title: e.target.value })}
                          placeholder="Ex: Orçamento para Betão e Aço"
                          required
                        />
                      </div>
                      <div>
                        <Label htmlFor="quoteProject">Obra Associada</Label>
                        <Select
                          value={isEditingQuote ? editingQuoteData.project_id || '' : newQuoteRequest.project_id}
                          onValueChange={(value) => isEditingQuote ?
                            setEditingQuoteData({ ...editingQuoteData, project_id: value }) :
                            setNewQuoteRequest({ ...newQuoteRequest, project_id: value })}
                          required
                        >
                          <SelectTrigger id="quoteProject">
                            <SelectValue placeholder="Selecionar Obra" />
                          </SelectTrigger>
                          <SelectContent>
                            {projects.map((p) =>
                              <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                            )}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="quoteBudget">Orçamento Pretendido (€)</Label>
                          <Input
                            id="quoteBudget"
                            type="number"
                            value={isEditingQuote ? editingQuoteData.budget || 0 : (newQuoteRequest.budget === 0 ? '' : newQuoteRequest.budget)}
                            onChange={(e) => isEditingQuote ?
                              setEditingQuoteData({ ...editingQuoteData, budget: Number(e.target.value) }) :
                              setNewQuoteRequest({ ...newQuoteRequest, budget: Number(e.target.value) })}
                            min="0"
                            step="any"
                            required
                          />
                        </div>
                        <div>
                          <Label htmlFor="quoteDeadline">Prazo Limite para Propostas</Label>
                          <Input
                            id="quoteDeadline"
                            type="date"
                            value={isEditingQuote ? editingQuoteData.deadline || '' : newQuoteRequest.deadline}
                            onChange={(e) => isEditingQuote ?
                              setEditingQuoteData({ ...editingQuoteData, deadline: e.target.value }) :
                              setNewQuoteRequest({ ...newQuoteRequest, deadline: e.target.value })}
                            required
                          />
                        </div>
                      </div>
                      <div>
                        <Label htmlFor="quoteDetails">Detalhes e Especificações</Label>
                        <Textarea
                          id="quoteDetails"
                          value={isEditingQuote ? editingQuoteData.details || '' : newQuoteRequest.details}
                          onChange={(e) => isEditingQuote ?
                            setEditingQuoteData({ ...editingQuoteData, details: e.target.value }) :
                            setNewQuoteRequest({ ...newQuoteRequest, details: e.target.value })}
                          placeholder="Ex: Necessário betão B30, 100m³, entrega faseada. Aço A500, 500kg, varões de 10 e 12mm."
                        />
                      </div>
                      <div>
                        <Label>Anexos (Opcional)</Label>
                        <p className="text-sm text-gray-500 mb-2">Carregue plantas, especificações técnicas ou outros documentos.</p>
                        <Button variant="outline" type="button" disabled>
                          <Upload className="w-4 h-4 mr-2" /> Carregar Anexo
                        </Button>
                      </div>
                      <Button type="submit" className="w-full">
                        {isEditingQuote ?
                          <>
                            <CheckCircle className="w-4 h-4 mr-2" /> Guardar Alterações
                          </> :
                          <>
                            <PlusCircle className="w-4 h-4 mr-2" /> Enviar Pedido
                          </>
                        }
                      </Button>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>

              <div className="grid gap-4">
                {quotes.length > 0 ?
                  quotes.map((request) =>
                    <Card key={request.id} className="hover:shadow-md transition-shadow">
                      <CardContent className="p-6">
                        <div className="flex justify-between items-start mb-4">
                          <div>
                            <h3 className="font-semibold text-lg">{request.title}</h3>
                            <p className="text-sm text-gray-600">
                              Obra: {projects.find((p) => p.id === request.project_id)?.name || 'N/A'} • Prazo: {new Date(request.deadline).toLocaleDateString('pt-PT')}
                            </p>
                            <Badge className={
                              request.status === 'open' ? 'bg-blue-100 text-blue-800' :
                                request.status === 'quotes_received' ? 'bg-green-100 text-green-800' :
                                  request.status === 'accepted' ? 'bg-purple-100 text-purple-800' :
                                    'bg-gray-100 text-gray-800'
                            }>
                              {request.status === 'open' ? '🟡 Em Aberto' :
                                request.status === 'quotes_received' ? '✅ Com Propostas' :
                                  request.status === 'accepted' ? '🎯 Aceite' : '❌ Cancelado'}
                            </Badge>
                          </div>
                          <div className="text-right">
                            <p className="text-sm text-gray-500">Orçamento Pretendido</p>
                            <p className="text-lg font-bold">€{request.budget?.toLocaleString()}</p>
                            <p className="text-sm text-gray-500">{request.quotes_received?.length || 0} propostas</p>
                          </div>
                        </div>

                        <div className="flex gap-2 mb-4">
                          <Button size="sm" variant="outline" onClick={() => setSelectedQuoteRequest(request)}>
                            <Eye className="w-4 h-4 mr-1" />
                            Ver Detalhes
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => handleEditQuoteRequest(request)}>
                            <Edit className="w-4 h-4 mr-1" />
                            Editar Pedido
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setSelectedQuoteRequest(request)} // Re-use selectedQuoteRequest to show chat
                          >
                            <MessageSquare className="w-4 h-4 mr-1" />
                            Chat Admin
                          </Button>
                          {request.quotes_received?.length > 0 &&
                            <Button size="sm" className="bg-green-600 hover:bg-green-700">
                              <BarChart3 className="w-4 h-4 mr-1" />
                              Analisar Propostas ({request.quotes_received.length})
                            </Button>
                          }
                        </div>

                        {/* Preview das propostas recebidas */}
                        {request.quotes_received?.length > 0 &&
                          <div className="border-t pt-4">
                            <h4 className="font-medium mb-2">Melhores Propostas:</h4>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                              {request.quotes_received.slice(0, 3).map((quote, index) =>
                                <div key={index} className="p-3 border rounded-lg">
                                  <div className="flex justify-between items-start">
                                    <div>
                                      <p className="font-medium">{quote.supplier_name}</p>
                                      <p className="text-sm text-gray-600">{quote.delivery_days} dias</p>
                                    </div>
                                    <div className="text-right">
                                      <p className="font-bold text-green-600">€{quote.total_price.toLocaleString()}</p>
                                      <div className="flex items-center gap-1">
                                        <Star className="w-3 h-3 text-yellow-400 fill-current" />
                                        <span className="text-xs">4.8</span>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        }
                      </CardContent>
                    </Card>
                  ) :

                  <div className="text-center py-8">
                    <HelpCircle className="w-12 h-12 mx-auto text-gray-300 mb-4" />
                    <h3 className="text-lg font-medium text-gray-600 mb-2">Nenhum pedido de orçamento ativo</h3>
                    <p className="text-gray-500 mb-4">Crie um pedido para que a nossa equipa possa encontrar os melhores fornecedores para si.</p>
                    <Button onClick={() => setShowQuoteRequestDialog(true)}>
                      <PlusCircle className="w-4 h-4 mr-2" />
                      Criar Primeiro Pedido
                    </Button>
                  </div>
                }
              </div>
            </div>
          </TabsContent>

          {/* Tarefas */}
          <TabsContent value="tarefas" className="space-y-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>📋 Cronograma de Tarefas</CardTitle>
                <Button onClick={() => handleScheduleTask()}><Calendar className="mr-2 h-4 w-4" /> Agendar Tarefa</Button>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Tarefa</TableHead>
                      <TableHead>Projeto</TableHead>
                      <TableHead>Tipo</TableHead>
                      <TableHead>Data Agendada</TableHead>
                      <TableHead>Estado</TableHead>
                      <TableHead>Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {tasks.map((t) =>
                      <TableRow key={t.id}>
                        <TableCell className="font-medium">{t.title}</TableCell>
                        <TableCell>{t.project_id ? projects.find((p) => p.id === t.project_id)?.name || 'N/A' : 'N/A'}</TableCell>
                        <TableCell>
                          <Badge variant="outline">
                            {t.type === 'purchase' && '🛒 Compra'}
                            {t.type === 'delivery' && '🚚 Entrega'}
                            {t.type === 'inspection' && '🔍 Inspeção'}
                          </Badge>
                        </TableCell>
                        <TableCell>{new Date(t.scheduled_date).toLocaleDateString()}</TableCell>
                        <TableCell>{getStatusBadge(t.status, 'task')}</TableCell>
                        <TableCell>
                          <Button size="sm" variant="outline">
                            <Eye className="w-4 h-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Custos */}
          <TabsContent value="custos" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>💰 Controlo de Custos por Projeto</CardTitle>
              </CardHeader>
              <CardContent>
                {projects.length > 0 ?
                  projects.map((p) =>
                    <div key={p.id} className="mb-6">
                      <h3 className="text-lg font-semibold mb-2">{p.name}</h3>
                      <div className="grid grid-cols-3 gap-4 text-center">
                        <div className="p-4 bg-gray-100 rounded-lg">
                          <p className="text-sm text-gray-600">Orçamento</p>
                          <p className="text-2xl font-bold">€{(p.budget || 0).toLocaleString()}</p>
                        </div>
                        <div className="p-4 bg-red-50 rounded-lg">
                          <p className="text-sm text-gray-600">Gasto</p>
                          <p className="text-2xl font-bold text-red-600">€{(p.spent_amount || 0).toLocaleString()}</p>
                        </div>
                        <div className="p-4 bg-green-50 rounded-lg">
                          <p className="text-sm text-gray-600">Disponível</p>
                          <p className="text-2xl font-bold text-green-600">€{((p.budget || 0) - (p.spent_amount || 0)).toLocaleString()}</p>
                        </div>
                      </div>
                      <Progress value={(p.spent_amount || 0) / (p.budget || 1) * 100} className="w-full mt-4 h-3" />
                    </div>
                  ) :

                  <div className="text-center py-8">
                    <Euro className="w-12 h-12 mx-auto text-gray-300 mb-4" />
                    <p className="text-gray-500">Nenhum custo para mostrar</p>
                  </div>
                }
              </CardContent>
            </Card>
          </TabsContent>

          {/* Transportes - Copied from CustomerDashboard */}
          <TabsContent value="transportes" className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold mb-2">🚚 Ganhe Dinheiro Extra</h2>
              <p className="text-gray-600">Torne-se transportador e faça entregas na sua zona</p>
            </div>

            <Card className="text-center">
              <CardContent className="p-12">
                <div className="w-32 h-32 mx-auto mb-6 bg-gradient-to-r from-green-500 to-blue-600 rounded-full flex items-center justify-center">
                  <TruckIcon className="w-16 h-16 text-white" />
                </div>
                <h3 className="text-2xl font-bold mb-4">💰 App Exclusivo para Transportadores</h3>
                <p className="text-gray-600 mb-6 max-w-2xl mx-auto">
                  Desenvolvemos uma aplicação dedicada só para transportadores, com ferramentas profissionais de gestão de frota, otimização de rotas e pagamentos automáticos.
                </p>

                <div className="grid gap-4 md:grid-cols-3 mb-8 max-w-4xl mx-auto">
                  <div className="p-4 border rounded-lg">
                    <DollarSign className="w-8 h-8 mx-auto mb-2 text-green-600" />
                    <h4 className="font-semibold">💵 Ganhos Imediatos</h4>
                    <p className="text-sm text-gray-600">Pagamento automático após cada entrega</p>
                  </div>
                  <div className="p-4 border rounded-lg">
                    <Navigation className="w-8 h-8 mx-auto mb-2 text-blue-600" />
                    <h4 className="font-semibold">🗺️ Rotas Otimizadas</h4>
                    <p className="text-sm text-gray-600">IA calcula as melhores rotas para maximizar ganhos</p>
                  </div>
                  <div className="p-4 border rounded-lg">
                    <TruckIcon className="w-8 h-8 mx-auto mb-2 text-purple-600" />
                    <h4 className="font-semibold">🚛 Gestão de Frota</h4>
                    <p className="text-sm text-gray-600">Controle total dos seus veículos e motoristas</p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-4 justify-center">
                  <a href="https://transportadores-app.construpreco.pt" target="_blank" rel="noopener noreferrer" className="flex-1 max-w-xs">
                    <Button size="lg" className="w-full bg-green-600 hover:bg-green-700">
                      <ExternalLink className="w-5 h-5 mr-2" />
                      🚀 Aceder à App Transportadores
                    </Button>
                  </a>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Encomendas Tab - Enhanced with Chat and Rating */}
          <TabsContent value="encomendas">
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold">📦 Gestão de Encomendas</h2>
                <p className="text-gray-600">Acompanhe o estado das suas encomendas e comunique com transportadores</p>
              </div>

              <div className="grid gap-4">
                {orders.length > 0 ? (
                  orders.map(order => (
                    <Card key={order.id} className="hover:shadow-md transition-shadow">
                      <CardContent className="p-6">
                        <div className="flex justify-between items-start mb-4">
                          <div>
                            <h3 className="font-semibold text-lg">Pedido #{order.order_number}</h3>
                            <p className="text-sm text-gray-600">
                              {order.items?.length || 0} produtos • €{order.total_amount?.toFixed(2)}
                            </p>
                            <p className="text-sm text-gray-500">
                              📍 {order.delivery_address}
                            </p>
                          </div>
                          <div className="flex flex-col items-end gap-2">
                            <Badge className={
                              order.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                                order.status === 'in_transit' ? 'bg-blue-100 text-blue-800' :
                                  order.status === 'delivered' ? 'bg-green-100 text-green-800' :
                                    'bg-gray-100 text-gray-800'
                            }>
                              {order.status === 'pending' ? '⏳ Pendente' :
                                order.status === 'in_transit' ? '🚛 Em Transporte' :
                                  order.status === 'delivered' ? '✅ Entregue' : order.status}
                            </Badge>

                            {order.estimated_arrival && (
                              <p className="text-xs text-gray-500">
                                Chegada estimada: {new Date(order.estimated_arrival).toLocaleTimeString('pt-PT')}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex gap-2">
                          <Button size="sm" variant="outline">
                            <Eye className="w-4 h-4 mr-1" />
                            Ver Detalhes
                          </Button>

                          {order.status === 'in_transit' && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setSelectedOrderForChat(order);
                                setShowChatDialog(true);
                                setChatMessages([
                                  {
                                    id: 1,
                                    sender: 'transporter',
                                    message: 'Encomenda carregada, a caminho da obra!',
                                    timestamp: new Date(Date.now() - 300000),
                                    sender_name: 'João Transportador'
                                  },
                                  {
                                    id: 2,
                                    sender: 'company',
                                    message: 'Perfeito, obrigado pela atualização!',
                                    timestamp: new Date(Date.now() - 60000),
                                    sender_name: user.company_name || user.full_name
                                  }
                                ]);
                              }}
                            >
                              <MessageCircle className="w-4 h-4 mr-1" />
                              Chat com Transportador
                            </Button>
                          )}

                          {order.status === 'delivered' && !order.customer_rating && (
                            <Button
                              size="sm"
                              className="bg-green-600 hover:bg-green-700"
                              onClick={() => {
                                setSelectedOrderForRating(order);
                                setShowRatingDialog(true);
                              }}
                            >
                              <ThumbsUp className="w-4 h-4 mr-1" />
                              Confirmar Receção & Avaliar
                            </Button>
                          )}

                          {order.customer_rating && (
                            <div className="flex items-center gap-1 text-sm text-gray-600">
                              <Star className="w-4 h-4 text-yellow-400 fill-current" />
                              Avaliado: {order.customer_rating}/5
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))
                ) : (
                  <Card>
                    <CardContent className="text-center py-12">
                      <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                      <h3 className="text-lg font-semibold text-gray-600 mb-2">Nenhuma encomenda</h3>
                      <p className="text-gray-500">As suas encomendas aparecerão aqui quando fizer pedidos.</p>
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          </TabsContent>

          {/* Pagamentos Tab - Enhanced with Invoice Management */}
          <TabsContent value="pagamentos">
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold mb-2">💳 Pagamentos & Gestão Financeira</h2>
                <p className="text-gray-600">Gerir métodos de pagamento, saldo disponível e faturas</p>
              </div>

              {/* Current Balance */}
              <Card className="bg-gradient-to-r from-green-500 to-blue-600 text-white">
                <CardContent className="p-6">
                  <div className="flex justify-between items-center">
                    <div>
                      <h3 className="text-lg font-semibold mb-1">💰 Saldo Disponível</h3>
                      <p className="text-3xl font-bold">€{(availableBalance || 0).toLocaleString()}</p>
                      <p className="text-base opacity-90">Pronto para usar em compras</p>
                    </div>
                    <div className="text-right space-y-2">
                      <Button
                        variant="secondary"
                        onClick={() => setShowVoucherPurchase(true)}
                        className="bg-white text-blue-600 hover:bg-gray-100"
                        disabled={isProcessingPayment}
                      >
                        {isProcessingPayment ? (
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        ) : (
                          <PlusCircle className="w-4 h-4 mr-2" />
                        )}
                        Comprar Saldo
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <div className="grid lg:grid-cols-2 gap-6">
                {/* Payment Methods */}
                <Card>
                  <CardHeader>
                    <CardTitle>Métodos de Pagamento</CardTitle>
                    <CardDescription>Gerir contas e cartões registados</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {paymentMethods.map((method) => (
                        <div key={method.id} className="flex items-center justify-between p-3 border rounded-lg">
                          <div className="flex items-center gap-3">
                            {method.type === 'card' && <CreditCard className="w-5 h-5 text-blue-500" />}
                            {method.type === 'transfer' && <FileText className="w-5 h-5 text-green-500" />}
                            {method.type === 'credit_line' && <Award className="w-5 h-5 text-purple-500" />}
                            <div>
                              <p className="font-medium">
                                {method.type === 'card' ?
                                  `${method.brand} ****${method.last4}` :
                                  method.type === 'transfer' ?
                                    `${method.bank} ${method.iban}` :
                                    `Crédito ${method.supplier_name}`
                                }
                              </p>
                              {method.isDefault && (
                                <Badge variant="outline" className="text-xs">Padrão</Badge>
                              )}
                              {method.type === 'credit_line' && method.limit &&
                                <p className="text-sm text-gray-600">
                                  €{method.available?.toLocaleString()} disponível de €{method.limit.toLocaleString()} - {method.payment_terms} dias
                                </p>
                              }
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <Button size="sm" variant="ghost">
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleRemovePaymentMethod(method.id)}
                            >
                              <Trash2 className="w-4 h-4 text-red-500" />
                            </Button>
                          </div>
                        </div>
                      ))}

                      <Button
                        variant="outline"
                        className="w-full"
                        onClick={() => setShowAddPaymentMethod(true)}
                      >
                        <PlusCircle className="w-4 h-4 mr-2" />
                        Adicionar Método de Pagamento
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                {/* Invoices Section */}
                <Card>
                  <CardHeader>
                    <CardTitle>Faturas Recentes</CardTitle>
                    <CardDescription>Histórico de faturas das suas encomendas</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {invoices.length > 0 ? (
                        invoices.slice(0, 5).map((invoice) => (
                          <div key={invoice.id} className="flex justify-between items-center p-3 border rounded-lg">
                            <div>
                              <p className="font-medium">Fatura #{invoice.invoice_number}</p>
                              <p className="text-sm text-gray-600">
                                {invoice.supplier_name} • {new Date(invoice.issue_date).toLocaleDateString('pt-PT')}
                              </p>
                              {getStatusBadge(invoice.status, 'payment')}
                            </div>
                            <div className="text-right">
                              <p className="font-bold">€{invoice.amount?.toLocaleString()}</p>
                              <Button size="sm" variant="ghost" asChild>
                                <a href={invoice.invoice_url || '#'} target="_blank" rel="noopener noreferrer">
                                  <Download className="w-4 h-4" />
                                </a>
                              </Button>
                            </div>
                          </div>
                        ))
                      ) : (
                        <p className="text-center text-gray-500 py-4">Nenhuma fatura disponível.</p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Transaction History */}
              <Card>
                <CardHeader>
                  <CardTitle>Histórico de Transações</CardTitle>
                  <CardDescription>Compras de saldo e movimentos da conta</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex justify-between items-center p-3 border rounded-lg">
                      <div>
                        <p className="font-medium">Compra de Saldo</p>
                        <p className="text-sm text-gray-600">15/12/2024 14:30</p>
                      </div>
                      <p className="font-bold text-green-600">+€2.500</p>
                    </div>
                    <div className="flex justify-between items-center p-3 border rounded-lg">
                      <div>
                        <p className="font-medium">Compra #PED-156</p>
                        <p className="text-sm text-gray-600">12/12/2024 09:15</p>
                      </div>
                      <p className="font-bold text-red-600">-€1.245</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Afiliados Tab */}
          <TabsContent value="afiliados">
            <div className="grid lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2">
                <Card>
                  <CardHeader>
                    <CardTitle>Programa de Afiliados da Empresa</CardTitle>
                    <CardDescription>Convide outras empresas e profissionais para a plataforma e ganhe comissões.</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <StatCard title="Total de Referidos" value={kpis.referrals} icon={Users} color="blue" />
                        <StatCard title="Ganhos Totais" value={`€${kpis.affiliateEarnings.toLocaleString()}`} icon={TrendingUp} color="green" />
                        <StatCard title="Poupança Gerada" value={`€${(kpis.affiliateEarnings * 0.15).toLocaleString()}`} icon={ShieldCheck} color="purple" description="Estimativa de poupança por afiliados" />
                      </div>
                      <div>
                        <Label>O Seu Link de Referência Único</Label>
                        <div className="flex gap-2 mt-1">
                          <Input
                            value={`${window.location.origin}${createPageUrl("Register")}?company_ref=${companyAffiliateCode}`}
                            readOnly
                            className="font-mono text-sm" />
                          <Button variant="outline" onClick={() => navigator.clipboard.writeText(`${window.location.origin}${createPageUrl("Register")}?company_ref=${companyAffiliateCode}`)}>
                            <Copy className="w-4 h-4" />
                          </Button>
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button variant="outline">
                                <QrCode className="w-4 h-4" />
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="sm:max-w-md">
                              <DialogHeader>
                                <DialogTitle>Partilhar com QR Code</DialogTitle>
                              </DialogHeader>
                              <div className="flex items-center justify-center p-4">
                                <img src={`https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(`${window.location.origin}${createPageUrl("Register")}?company_ref=${companyAffiliateCode}`)}`} alt="QR Code de Referência" />
                              </div>
                            </DialogContent>
                          </Dialog>
                          <Button variant="outline" onClick={() => window.open(`https://wa.me/?text=Junte-se à maior plataforma de construção! Use o meu link: ${encodeURIComponent(`${window.location.origin}${createPageUrl("Register")}?company_ref=${companyAffiliateCode}`)}`)}>
                            <MessageSquare className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
              <Card>
                <CardHeader>
                  <CardTitle>Seus Afiliados</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-center text-gray-500 py-6">
                    <Users className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                    <p>Em breve poderá ver aqui a lista dos seus referidos.</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </main>

      {/* Schedule Task Dialog */}
      <Dialog open={showTaskDialog} onOpenChange={setShowTaskDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>📅 Agendar Tarefa</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Título da Tarefa</Label>
              <Input
                value={newTask.title}
                onChange={(e) => setNewTask((prev) => ({ ...prev, title: e.target.value }))}
                placeholder="Ex: Compra de Cimento para Obra A" />

            </div>
            <div>
              <Label htmlFor="taskProject">Projeto Associado</Label>
              <Select value={newTask.project_id} onValueChange={(value) => setNewTask((prev) => ({ ...prev, project_id: value }))}>
                <SelectTrigger id="taskProject">
                  <SelectValue placeholder="Selecionar Projeto" />
                </SelectTrigger>
                <SelectContent>
                  {projects.map((p) =>
                    <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Tipo de Tarefa</Label>
              <Select value={newTask.type} onValueChange={(value) => setNewTask((prev) => ({ ...prev, type: value }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="purchase">🛒 Compra</SelectItem>
                  <SelectItem value="delivery">🚚 Entrega</SelectItem>
                  <SelectItem value="inspection">🔍 Inspeção</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Data Agendada</Label>
              <Input
                type="date"
                value={newTask.scheduled_date}
                onChange={(e) => setNewTask((prev) => ({ ...prev, scheduled_date: e.target.value }))} />

            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowTaskDialog(false)}>Cancelar</Button>
              <Button onClick={handleCreateTask}>Agendar</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Quote Request Details Dialog with Chat */}
      {selectedQuoteRequest && (
        <Dialog open={!!selectedQuoteRequest} onOpenChange={() => setSelectedQuoteRequest(null)}>
          <DialogContent className="max-w-4xl">
            <DialogHeader>
              <DialogTitle>Análise de Propostas - {selectedQuoteRequest.title}</DialogTitle>
            </DialogHeader>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Obra</Label>
                    <p className="font-medium">{projects.find((p) => p.id === selectedQuoteRequest.project_id)?.name || 'N/A'}</p>
                  </div>
                  <div>
                    <Label>Orçamento Pretendido</Label>
                    <p className="font-medium">€{selectedQuoteRequest.budget?.toLocaleString()}</p>
                  </div>
                </div>

                <div>
                  <h4 className="font-semibold mb-4">📋 Propostas Recebidas ({selectedQuoteRequest.quotes_received?.length || 0})</h4>
                  <div className="space-y-3">
                    {selectedQuoteRequest.quotes_received?.length > 0 ? (
                      selectedQuoteRequest.quotes_received.map((quote, index) =>
                        <div key={index} className="border rounded-lg p-4">
                          <div className="flex justify-between items-start mb-3">
                            <div>
                              <h5 className="font-semibold">{quote.supplier_name}</h5>
                              <p className="text-sm text-gray-600">Prazo: {quote.delivery_days} dias</p>
                            </div>
                            <div className="text-right">
                              <p className="text-xl font-bold text-green-600">€{quote.total_price.toLocaleString()}</p>
                              <div className="flex items-center gap-1">
                                <Star className="w-4 h-4 text-yellow-400 fill-current" />
                                <span className="text-sm">4.8 (234 avaliações)</span>
                              </div>
                            </div>
                          </div>
                          <p className="text-sm text-gray-600 mb-3">{quote.quote_details}</p>
                          <div className="flex gap-2">
                            <Button size="sm">
                              <CheckCircle className="w-4 h-4 mr-1" />
                              Aceitar Proposta
                            </Button>
                            <Button size="sm" variant="outline">
                              <MessageSquare className="w-4 h-4 mr-1" />
                              Negociar
                            </Button>
                            <Button size="sm" variant="outline">
                              <Eye className="w-4 h-4 mr-1" />
                              Ver Perfil
                            </Button>
                          </div>
                        </div>
                      )
                    ) : (
                      <p className="text-center text-gray-500 py-8">Ainda não há propostas para este pedido.</p>
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-4 border-l lg:pl-6">
                <h4 className="font-semibold">💬 Comunicação com Admin</h4>
                <div className="h-64 overflow-y-auto border rounded-md p-3 bg-gray-50">
                  {(selectedQuoteRequest.messages || []).length > 0 ? (
                    selectedQuoteRequest.messages.map((msg, index) => (
                      <div key={index} className={`flex ${msg.sender_id === user.id ? 'justify-end' : 'justify-start'}`}>
                        <div className={`rounded-lg px-3 py-2 max-w-xs mb-2 ${msg.sender_id === user.id ? 'bg-blue-500 text-white' : 'bg-gray-200'}`}>
                          <p className="font-bold text-xs">{msg.sender_name}</p>
                          <p className="text-sm">{msg.content}</p>
                          <p className="text-xs opacity-70 text-right">{new Date(msg.timestamp).toLocaleTimeString('pt-PT')}</p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-center text-sm text-gray-400 py-8">Sem mensagens. Comunique aqui com o admin da ConstruPreço para discutir o seu pedido de orçamento.</p>
                  )}
                </div>
                <div className="flex gap-2">
                  <Input
                    placeholder="Escreva a sua mensagem..."
                    value={chatMessage}
                    onChange={(e) => setChatMessage(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleSendChatMessage()}
                  />
                  <Button onClick={handleSendChatMessage} disabled={isSendingMessage}>
                    {isSendingMessage ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  </Button>
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Add Payment Method Dialog */}
      <Dialog open={showAddPaymentMethod} onOpenChange={setShowAddPaymentMethod}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Adicionar Método de Pagamento</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Tipo de Pagamento</Label>
              <Select value={newPaymentMethod.type} onValueChange={(value) => setNewPaymentMethod({ ...newPaymentMethod, type: value })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="card">💳 Cartão de Crédito/Débito</SelectItem>
                  <SelectItem value="transfer">🏦 Transferência Bancária</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {newPaymentMethod.type === 'card' ? (
              <>
                <div>
                  <Label>Número do Cartão</Label>
                  <Input
                    placeholder="1234 5678 9012 3456"
                    value={newPaymentMethod.card_number}
                    onChange={(e) => setNewPaymentMethod({ ...newPaymentMethod, card_number: e.target.value })}
                    maxLength={19}
                  />
                </div>
                <div>
                  <Label>Nome no Cartão</Label>
                  <Input
                    placeholder="João Silva"
                    value={newPaymentMethod.cardholder_name}
                    onChange={(e) => setNewPaymentMethod({ ...newPaymentMethod, cardholder_name: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <Label>Mês</Label>
                    <Input
                      placeholder="12"
                      value={newPaymentMethod.expiry_month}
                      onChange={(e) => setNewPaymentMethod({ ...newPaymentMethod, expiry_month: e.target.value })}
                      maxLength={2}
                    />
                  </div>
                  <div>
                    <Label>Ano</Label>
                    <Input
                      placeholder="25"
                      value={newPaymentMethod.expiry_year}
                      onChange={(e) => setNewPaymentMethod({ ...newPaymentMethod, expiry_year: e.target.value })}
                      maxLength={2}
                    />
                  </div>
                  <div>
                    <Label>CVV</Label>
                    <Input
                      placeholder="123"
                      value={newPaymentMethod.cvv}
                      onChange={(e) => setNewPaymentMethod({ ...newPaymentMethod, cvv: e.target.value })}
                      maxLength={4}
                      type="password"
                    />
                  </div>
                </div>
              </>
            ) : (
              <>
                <div>
                  <Label>IBAN</Label>
                  <Input
                    placeholder="PT50 1234 5678 9012 3456 789"
                    value={newPaymentMethod.iban}
                    onChange={(e) => setNewPaymentMethod({ ...newPaymentMethod, iban: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Banco</Label>
                  <Input
                    placeholder="Millennium BCP"
                    value={newPaymentMethod.bank_name}
                    onChange={(e) => setNewPaymentMethod({ ...newPaymentMethod, bank_name: e.target.value })}
                  />
                </div>
              </>
            )}

            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setShowAddPaymentMethod(false)} className="flex-1">
                Cancelar
              </Button>
              <Button onClick={handleAddPaymentMethod} disabled={isProcessingPayment} className="flex-1">
                {isProcessingPayment ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <CheckCircle className="w-4 h-4 mr-2" />
                )}
                Adicionar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Voucher Purchase Dialog */}
      <Dialog open={showVoucherPurchase} onOpenChange={setShowVoucherPurchase}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>💳 Comprar Saldo</DialogTitle>
            <DialogDescription>
              Adicione saldo à sua conta. O pagamento será processado através do seu método padrão.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {paymentMethods.length === 0 ? (
              <Alert>
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  Precisa de adicionar um método de pagamento primeiro.
                </AlertDescription>
              </Alert>
            ) : (
              <div className="grid grid-cols-2 gap-4">
                {[1000, 2500, 5000, 10000].map(amount => (
                  <Button
                    key={amount}
                    variant="outline"
                    className="h-20 border-2 hover:border-green-500"
                    onClick={() => handleVoucherPurchase(amount)}
                    disabled={isProcessingPayment}
                  >
                    <div className="text-center">
                      <p className="font-bold">€{amount.toLocaleString()}</p>
                      <p className="text-sm text-gray-600">
                        {isProcessingPayment ? 'A processar...' : 'Comprar'}
                      </p>
                    </div>
                  </Button>
                ))}
              </div>
            )}

            {paymentMethods.length > 0 && (
              <div className="text-center text-sm text-gray-600 p-3 bg-gray-50 rounded">
                <p>💳 Será cobrado no método: <strong>{
                  (paymentMethods.find(m => m.isDefault) || paymentMethods[0])?.brand ||
                  (paymentMethods.find(m => m.isDefault) || paymentMethods[0])?.bank ||
                  'Método Padrão'
                }</strong></p>
                <p>✅ Pagamento seguro • ✅ Saldo adicionado instantaneamente</p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Chat Dialog */}
      <Dialog open={showChatDialog} onOpenChange={setShowChatDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Chat - Pedido #{selectedOrderForChat?.order_number}</DialogTitle>
            <DialogDescription>
              Comunique diretamente com o transportador durante a entrega
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col h-96">
            <div className="flex-1 overflow-y-auto border rounded-lg p-4 mb-4 space-y-3">
              {chatMessages.map(msg => (
                <div key={msg.id} className={`flex ${msg.sender === 'company' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-xs px-4 py-2 rounded-lg ${
                    msg.sender === 'company'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-200 text-gray-900'
                  }`}>
                    <p className="text-sm">{msg.message}</p>
                    <p className="text-xs opacity-70 mt-1">
                      {msg.sender_name} • {msg.timestamp.toLocaleTimeString('pt-PT')}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex gap-2">
              <Input
                placeholder="Escreva a sua mensagem..."
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    if (newMessage.trim()) {
                      setChatMessages(prev => [...prev, {
                        id: Date.now(),
                        sender: 'company',
                        message: newMessage,
                        timestamp: new Date(),
                        sender_name: user.company_name || user.full_name
                      }]);
                      setNewMessage('');
                    }
                  }
                }}
              />
              <Button
                onClick={() => {
                  if (newMessage.trim()) {
                    setChatMessages(prev => [...prev, {
                      id: Date.now(),
                      sender: 'company',
                      message: newMessage,
                      timestamp: new Date(),
                      sender_name: user.company_name || user.full_name
                    }]);
                    setNewMessage('');
                  }
                }}
              >
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Rating Dialog */}
      <Dialog open={showRatingDialog} onOpenChange={setShowRatingDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirmar Receção & Avaliar Serviço</DialogTitle>
            <DialogDescription>
              Confirme que recebeu a encomenda #{selectedOrderForRating?.order_number} e avalie o serviço
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6">
            <div className="text-center">
              <p className="mb-4">Como avalia o serviço de entrega?</p>
              <div className="flex justify-center gap-2">
                {[1, 2, 3, 4, 5].map(star => (
                  <button
                    key={star}
                    onClick={() => setRating(star)}
                    className="transition-colors"
                  >
                    <Star
                      className={`w-8 h-8 ${
                        star <= rating
                          ? 'text-yellow-400 fill-current'
                          : 'text-gray-300'
                      }`}
                    />
                  </button>
                ))}
              </div>
              <p className="text-sm text-gray-500 mt-2">
                {rating === 1 ? 'Muito Insatisfeito' :
                  rating === 2 ? 'Insatisfeito' :
                    rating === 3 ? 'Neutro' :
                      rating === 4 ? 'Satisfeito' :
                        rating === 5 ? 'Muito Satisfeito' : 'Clique numa estrela'}
              </p>
            </div>

            <div>
              <Label>Comentário (opcional)</Label>
              <Textarea
                placeholder="Partilhe a sua experiência..."
                value={ratingComment}
                onChange={(e) => setRatingComment(e.target.value)}
                className="mt-2"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowRatingDialog(false)}>
              Cancelar
            </Button>
            <Button
              onClick={async () => {
                try {
                  await Order.update(selectedOrderForRating.id, {
                    customer_rating: rating,
                    customer_review_comment: ratingComment,
                    delivery_confirmed: true,
                    status: 'customer_confirmed'
                  });
                  setShowRatingDialog(false);
                  setRating(0);
                  setRatingComment('');
                  fetchData();
                } catch (error) {
                  console.error('Erro ao avaliar:', error);
                  alert("Ocorreu um erro ao avaliar o serviço.");
                }
              }}
              disabled={rating === 0}
            >
              <Star className="w-4 h-4 mr-2" />
              Confirmar Avaliação
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>);

}
