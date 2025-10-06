
import React, { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Order, User, Product, DeliveryAddress, Vehicle, AffiliateCommission, QuoteRequest } from "@/api/entities"; // Adicionar QuoteRequest
import { GenerateImage } from "@/api/integrations"; // Keep GenerateImage in case it's used elsewhere, though not for QR anymore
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
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription, // Adicionar DialogDescription
  DialogFooter,     // Adicionar DialogFooter
  DialogClose,      // Adicionar DialogClose
  DialogTrigger,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  ShoppingCart, DollarSign, Package, Gift, Plus, Heart, Truck, Settings, User as UserIcon,
  Repeat, Eye, AlertTriangle, CheckCircle, Award, MapPin, Calendar, Bell, CreditCard,
  FileText, Download, Star, MessageSquare, HelpCircle, Phone, Share2, Navigation,
  Clock, Target, TrendingUp, Receipt, Search, Filter, Edit, Trash2, Copy, QrCode,
  Users, Trophy, Loader2, Mail, ExternalLink, Sparkles, PlusCircle, Car, Settings2, Bot, Lightbulb, TrendingDown, BarChart3, Send
} from "lucide-react";

export default function CustomerDashboard({ user }) {
  const [orders, setOrders] = useState([]);
  const [addresses, setAddresses] = useState([]);
  const [commissions, setCommissions] = useState([]);
  const [inactiveReferrals, setInactiveReferrals] = useState([]);

  const [stats, setStats] = useState({
    totalSpent: 0,
    totalOrders: 0,
    loyaltyPoints: 0,
    averageRating: 4.8,
    affiliateEarnings: 0,
    referrals: 0,
    yearlyReferrals: 0
  });

  // Enhanced Affiliate states
  const [affiliateCodes, setAffiliateCodes] = useState([]); // Multiple codes
  const [activeCodeIndex, setActiveCodeIndex] = useState(0); // Index of the currently selected code
  const [customCode, setCustomCode] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [affiliateMessage, setAffiliateMessage] = useState('');
  const [discountMode, setDiscountMode] = useState('full'); // 'full' or 'split'

  // Enhanced Payment methods
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [availableVouchers, setAvailableVouchers] = useState([]);
  // New state for Invoices
  const [invoices, setInvoices] = useState([]);

  // New state for Vehicles (Resource Management)
  const [vehicles, setVehicles] = useState([]);

  // New state for AI Recommendations (Marketing com IA)
  const [aiRecommendations, setAiRecommendations] = useState([]);

  // States para Orçamentos
  const [quoteRequests, setQuoteRequests] = useState([]);
  const [showQuoteRequestDialog, setShowQuoteRequestDialog] = useState(false);
  const [selectedQuoteRequest, setSelectedQuoteRequest] = useState(null);
  const [isEditingQuote, setIsEditingQuote] = useState(false);
  const [newQuoteRequest, setNewQuoteRequest] = useState({
    title: '',
    description: '',
    deadline: '',
    budget: '',
    delivery_address_id: '',
    project_file_url: ''
  });
  const [chatMessage, setChatMessage] = useState('');
  const [isSendingMessage, setIsSendingMessage] = useState(false);

  const [preferences, setPreferences] = useState({
    email_notifications: true,
    sms_notifications: false,
    promotional_emails: true,
    delivery_reminders: true
  });

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const isTransporter = user.roles?.includes('transporter'); // Updated as per outline
  // isApplicant removed as it becomes redundant with the new isTransporter definition

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [
        userOrders,
        userAddresses,
        userCommissions,
        userQuotes // Adicionar fetch de orçamentos
      ] = await Promise.all([
        Order.filter({ customer_id: user.id }).catch(() => []),
        DeliveryAddress.filter({ user_id: user.id }).catch(() => []),
        AffiliateCommission.filter({ affiliate_id: user.id }).catch(() => []),
        QuoteRequest.filter({ company_id: user.id }).catch(() => []) // Usar user.id como company_id
      ]);

      const ordersArray = Array.isArray(userOrders) ? userOrders : [];
      const addressesArray = Array.isArray(userAddresses) ? userAddresses : [];
      const commissionsArray = Array.isArray(userCommissions) ? userCommissions : [];
      const quotesArray = Array.isArray(userQuotes) ? userQuotes : [];

      setOrders(ordersArray);
      setAddresses(addressesArray);
      setCommissions(commissionsArray);
      setQuoteRequests(quotesArray); // Set state para orçamentos

      // Mock Invoices data
      setInvoices([
        { id: 'INV-2024-001', date: '2024-05-10', amount: 150.75, status: 'Paid', pdfUrl: '/mock-invoice-1.pdf' },
        { id: 'INV-2024-002', date: '2024-04-22', amount: 320.00, status: 'Paid', pdfUrl: '/mock-invoice-2.pdf' },
        { id: 'INV-2024-003', date: '2024-03-15', amount: 95.50, status: 'Paid', pdfUrl: '/mock-invoice-3.pdf' },
        { id: 'INV-2024-004', date: '2024-02-28', amount: 500.00, status: 'Paid', pdfUrl: '/mock-invoice-4.pdf' }]
      );

      // Mock Vehicles data (for transporters)
      if (isTransporter) {
        setVehicles([
          { id: 'V1', make: 'Ford', model: 'Transit', year: 2020, licensePlate: 'AA-12-BB', type: 'Van', capacity: '1.5 ton' },
          { id: 'V2', make: 'Mercedes-Benz', model: 'Sprinter', year: 2022, licensePlate: 'CC-34-DD', type: 'Luton', capacity: '2.0 ton' }]
        );
      } else {
        setVehicles([]); // Clear if not a transporter
      }

      // Mock AI Recommendations data
      setAiRecommendations([
        { id: 'rec-1', name: 'Cimento Portland 50kg', image: 'https://via.placeholder.com/150/0000FF/FFFFFF?text=Cimento', price: 7.99, url: createPageUrl('ProductDetail', { id: 'cement' }) },
        { id: 'rec-2', name: 'Placa Gesso Cartonado', image: 'https://via.placeholder.com/150/FF0000/FFFFFF?text=Gesso', price: 12.50, url: createPageUrl('ProductDetail', { id: 'plasterboard' }) },
        { id: 'rec-3', name: 'Tijolo Cerâmico', image: 'https://via.placeholder.com/150/00FF00/FFFFFF?text=Tijolo', price: 0.85, url: createPageUrl('ProductDetail', { id: 'brick' }) }]
      );


      // Load multiple affiliate codes
      if (user.is_affiliate) {
        let userCodes = user.affiliate_codes;
        if (!userCodes || userCodes.length === 0) {
          // If no new 'affiliate_codes' array, initialize from old single fields
          userCodes = [{
            code: user.affiliate_code || '',
            link: user.affiliate_link || '',
            qr_url: user.qr_code_url || '',
            mode: 'full', // Default mode for existing users
            name: user.affiliate_code ? `Código ${user.affiliate_code}` : 'Código Principal',
            created_date: new Date().toISOString()
          }];
        }
        setAffiliateCodes(userCodes);
        setActiveCodeIndex(0); // Set first code as active by default
      }

      // Calcular afiliados inativos (+60 dias sem compras)
      if (user.is_affiliate) {
        const referredUserIds = [...new Set(commissionsArray.map((c) => c.referred_user_id))];
        const allUsers = await User.list().catch(() => []);
        const referredUsers = referredUserIds.map((id) => allUsers.find((u) => u.id === id)).filter(Boolean);

        const inactiveUsers = referredUsers.filter((refUser) => {
          const userCommissions = commissionsArray.filter((c) => c.referred_user_id === refUser.id);
          if (userCommissions.length === 0) return false;

          const lastPurchase = Math.max(...userCommissions.map((c) => new Date(c.created_date).getTime()));
          const daysSinceLastPurchase = (Date.now() - lastPurchase) / (1000 * 60 * 60 * 24);

          return daysSinceLastPurchase > 60;
        }).map((refUser) => {
          const userCommissions = commissionsArray.filter((c) => c.referred_user_id === refUser.id);
          const lastPurchase = Math.max(...userCommissions.map((c) => new Date(c.created_date).getTime()));

          return {
            ...refUser,
            lastPurchaseDate: new Date(lastPurchase),
            daysSinceLastPurchase: Math.floor((Date.now() - lastPurchase) / (1000 * 60 * 60 * 24))
          };
        });

        setInactiveReferrals(inactiveUsers);
      }

      const totalSpent = ordersArray.reduce((acc, order) => acc + (order.total_amount || 0), 0);
      const affiliateEarnings = commissionsArray.reduce((sum, c) => sum + c.commission_amount, 0);
      const referrals = [...new Set(commissionsArray.map((c) => c.referred_user_id))].length;

      // Calcular referidos no ano atual para desconto
      const currentYear = new Date().getFullYear();
      const yearlyCommissions = commissionsArray.filter((c) =>
        new Date(c.created_date).getFullYear() === currentYear
      );
      const yearlyReferrals = [...new Set(yearlyCommissions.map((c) => c.referred_user_id))].length;

      setStats({
        totalSpent,
        totalOrders: ordersArray.length,
        loyaltyPoints: Math.floor(totalSpent / 10),
        averageRating: 4.8,
        affiliateEarnings,
        referrals,
        yearlyReferrals
      });

      // Enhanced payment methods with vouchers
      setPaymentMethods([
        { id: 1, type: 'card', last4: '4532', brand: 'Visa', isDefault: true },
        { id: 2, type: 'mbway', phone: '+351 912 345 678', isDefault: false },
        { id: 3, type: 'voucher', provider: 'Marketplace', balance: 125.50, isDefault: false },
        { id: 4, type: 'fuel_voucher', provider: 'Galp', balance: 75.00, isDefault: false },
        { id: 5, type: 'electricity_voucher', provider: 'EDP', balance: 200.00, isDefault: false }]
      );

      setAvailableVouchers([
        { type: 'marketplace', balance: 125.50, expires: '2025-06-30' },
        { type: 'fuel', provider: 'Galp', balance: 75.00, expires: '2025-03-31' },
        { type: 'electricity', provider: 'EDP', balance: 200.00, expires: '2025-12-31' },
        { type: 'phone', provider: 'MEO', balance: 50.00, expires: '2025-04-30' }]
      );

    } catch (error) {
      console.error("Erro ao carregar dados:", error);
    } finally {
      setIsLoading(false);
    }
  }, [user.id, user.is_affiliate, user.affiliate_code, user.affiliate_link, user.qr_code_url, user.affiliate_codes, isTransporter]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Enhanced Affiliate functions
  const generateAffiliateCode = async () => {
    if (!customCode.trim()) {
      setAffiliateMessage("Digite um código personalizado primeiro.");
      return;
    }

    if (customCode.length < 3 || customCode.length > 25) {
      setAffiliateMessage("O código deve ter entre 3 e 25 caracteres.");
      return;
    }

    setIsGenerating(true);
    setAffiliateMessage("A gerar o seu código de afiliado...");

    try {
      // Verificar se o código já existe entre os próprios códigos do usuário
      const existsLocally = affiliateCodes.some((codeObj) => codeObj.code === customCode);
      if (existsLocally) {
        setAffiliateMessage("Este código já existe na sua lista. Escolha outro.");
        setIsGenerating(false);
        return;
      }

      // Verificar se o código já existe globalmente, excluindo o próprio usuário
      const existingUsers = await User.filter({ affiliate_code: customCode });
      if (existingUsers.length > 0 && existingUsers[0].id !== user.id) {
        setAffiliateMessage("Este código já está em uso por outro afiliado. Escolha outro.");
        setIsGenerating(false);
        return;
      }

      const baseUrl = window.location.origin;
      const newAffiliateLink = `${baseUrl}${createPageUrl("Register")}?ref=${encodeURIComponent(customCode)}&mode=${discountMode}`;

      // Generate unique QR code for this specific affiliate code using a free QR service
      const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(newAffiliateLink)}&bgcolor=ffffff&color=2563eb&format=png&margin=20&qzone=2`;

      const newCodeObj = {
        code: customCode,
        link: newAffiliateLink,
        qr_url: qrUrl,
        mode: discountMode,
        name: `Código ${customCode}`,
        created_date: new Date().toISOString()
      };

      const updatedCodes = [...affiliateCodes, newCodeObj];

      await User.updateMyUserData({
        is_affiliate: true,
        affiliate_codes: updatedCodes,
        // Keep main code/link/qr_url pointing to the first code for backward compatibility
        affiliate_code: updatedCodes[0]?.code || '',
        affiliate_link: updatedCodes[0]?.link || '',
        qr_code_url: updatedCodes[0]?.qr_url || ''
      });

      setAffiliateCodes(updatedCodes);
      setActiveCodeIndex(updatedCodes.length - 1); // Select the newly created code
      setCustomCode('');
      setAffiliateMessage("Código de afiliado criado com sucesso!");
      await fetchData(); // Re-fetch to update overall stats if needed
    } catch (error) {
      console.error("Erro ao criar código:", error);
      setAffiliateMessage("Erro ao criar código. Tente novamente.");
    } finally {
      setIsGenerating(false);
    }
  };

  const deleteAffiliateCode = async (index) => {
    if (affiliateCodes.length <= 1) {
      setAffiliateMessage("Não pode eliminar o último código. Deve manter pelo menos um código ativo.");
      return;
    }

    const updatedCodes = affiliateCodes.filter((_, i) => i !== index);
    setAffiliateCodes(updatedCodes);
    setActiveCodeIndex(0); // Reset to the first code

    await User.updateMyUserData({
      affiliate_codes: updatedCodes,
      affiliate_code: updatedCodes[0]?.code || '', // Update main fields
      affiliate_link: updatedCodes[0]?.link || '',
      qr_code_url: updatedCodes[0]?.qr_url || ''
    });

    setAffiliateMessage("Código removido com sucesso!");
  };

  const handleCopy = (text, label) => {
    navigator.clipboard.writeText(text);
    setAffiliateMessage(`${label} copiado para área de transferência!`);
    setTimeout(() => setAffiliateMessage(''), 2000);
  };

  const handleShare = (platform) => {
    const currentAffiliateCode = affiliateCodes[activeCodeIndex]?.code;
    const currentAffiliateLink = affiliateCodes[activeCodeIndex]?.link;

    if (!currentAffiliateCode || !currentAffiliateLink) {
      setAffiliateMessage("Nenhum código de afiliado ativo para partilhar.");
      return;
    }

    const text = `Descubra a melhor plataforma de materiais de construção! Use o meu código ${currentAffiliateCode} e poupe nas suas compras.`;
    const url = currentAffiliateLink;

    const shareUrls = {
      whatsapp: `https://wa.me/?text=${encodeURIComponent(text + ' ' + url)}`,
      email: `mailto:?subject=Construpreço - Materiais de Construção&body=${encodeURIComponent(text + '\n\n' + url)}`,
      linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`
    };

    if (shareUrls[platform]) {
      window.open(shareUrls[platform], '_blank');
    }
  };

  const handleDownloadQR = () => {
    const currentCode = affiliateCodes[activeCodeIndex];
    if (!currentCode?.qr_url) {
      setAffiliateMessage("Nenhum QR code disponível para download.");
      return;
    }

    // Create download link
    const link = document.createElement('a');
    link.href = currentCode.qr_url;
    link.download = `QR-${currentCode.code}-Construpreco.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setAffiliateMessage("QR code descarregado com sucesso!");
  };

  const handleDownloadInvoice = (pdfUrl) => {
    if (!pdfUrl) {
      setAffiliateMessage("Link da fatura indisponível.");
      return;
    }
    // In a real application, you might trigger a backend API call to generate/fetch the PDF.
    // For this mock, we'll just open the mock PDF URL.
    window.open(pdfUrl, '_blank');
    setAffiliateMessage("Fatura descarregada com sucesso!");
  };

  const handleAddVehicle = () => {
    // Mock function for adding a vehicle
    console.log("Adding new vehicle...");
    setAffiliateMessage("Funcionalidade de adicionar veículo (mock).");
  };

  const handleManageVehicle = (vehicleId) => {
    // Mock function for managing a vehicle
    console.log(`Managing vehicle: ${vehicleId}`);
    setAffiliateMessage(`Funcionalidade de gerir veículo ${vehicleId} (mock).`);
  };

  const handleOpenNewQuoteDialog = () => {
    setIsEditingQuote(false);
    setNewQuoteRequest({
      title: '',
      description: '',
      deadline: '',
      budget: '',
      delivery_address_id: addresses[0]?.id || '', // Pre-select first address if available
      project_file_url: ''
    });
    setShowQuoteRequestDialog(true);
  };

  const handleOpenEditQuoteDialog = (quote) => {
    setIsEditingQuote(true);
    setNewQuoteRequest({
      id: quote.id,
      title: quote.title,
      description: quote.description,
      deadline: quote.deadline ? new Date(quote.deadline).toISOString().split('T')[0] : '', // Format date for input type="date"
      budget: quote.budget || '',
      delivery_address_id: quote.delivery_address_id || '',
      project_file_url: quote.project_file_url || ''
    });
    setShowQuoteRequestDialog(true);
  };

  const handleQuoteSubmit = async () => {
    if (!newQuoteRequest.title || !newQuoteRequest.description || !newQuoteRequest.deadline || !newQuoteRequest.delivery_address_id) {
      alert("Por favor, preencha todos os campos obrigatórios, incluindo o endereço.");
      return;
    }

    try {
      const dataToSave = {
        ...newQuoteRequest,
        company_id: user.id,
        budget: parseFloat(newQuoteRequest.budget) || 0,
        status: isEditingQuote && selectedQuoteRequest ? selectedQuoteRequest.status : 'open', // Preserve status on edit
      };

      if (isEditingQuote) {
        await QuoteRequest.update(newQuoteRequest.id, dataToSave);
        alert("Pedido de orçamento atualizado com sucesso!");
      } else {
        await QuoteRequest.create(dataToSave);
        alert("Pedido de orçamento criado com sucesso!");
      }

      setShowQuoteRequestDialog(false);
      fetchData(); // Refresh data
    } catch (error) {
      console.error("Erro ao guardar pedido de orçamento:", error);
      alert("Ocorreu um erro. Tente novamente.");
    }
  };

  const handleSendChatMessage = async () => {
    if (!chatMessage.trim() || !selectedQuoteRequest) return;
    setIsSendingMessage(true);
    try {
      const newMessageObj = {
        sender_id: user.id,
        sender_name: user.full_name,
        content: chatMessage,
        timestamp: new Date().toISOString()
      };

      const updatedMessages = [...(selectedQuoteRequest.messages || []), newMessageObj];
      await QuoteRequest.update(selectedQuoteRequest.id, { messages: updatedMessages });

      // Atualizar o estado local para feedback imediato
      setSelectedQuoteRequest(prev => ({...prev, messages: updatedMessages}));
      setChatMessage('');
    } catch (error) {
      console.error("Erro ao enviar mensagem:", error);
      alert("Não foi possível enviar a mensagem.");
    } finally {
      setIsSendingMessage(false);
    }
  };


  const getStatusBadge = (status) => {
    const statusConfig = {
      'pending': { variant: 'outline', label: 'Pendente', color: 'text-yellow-600' },
      'confirmed': { variant: 'default', label: 'Confirmado', color: 'text-blue-600' },
      'in_transit': { variant: 'secondary', label: 'Em Transporte', color: 'text-purple-600' },
      'delivered': { variant: 'default', label: 'Entregue', color: 'text-green-600' },
      'cancelled': { variant: 'destructive', label: 'Cancelado', color: 'text-red-600' },
      'open': { variant: 'default', label: 'Aberto', color: 'text-blue-600' }, // For quotes
      'in_progress': { variant: 'secondary', label: 'Em Análise', color: 'text-yellow-600' }, // For quotes
      'closed': { variant: 'destructive', label: 'Fechado', color: 'text-red-600' }, // For quotes
      'completed': { variant: 'default', label: 'Concluído', color: 'text-green-600' } // For quotes
    };

    const config = statusConfig[status] || statusConfig.pending;
    return <Badge variant={config.variant} className={config.color}>{config.label}</Badge>;
  };

  const filteredOrders = orders.filter((order) =>
    order.order_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    order.items?.some((item) => item.product_name?.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const hasAffiliateDiscount = stats.yearlyReferrals >= 12;

  const currentCode = affiliateCodes[activeCodeIndex];

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>);

  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 bg-gray-50 min-h-screen">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">
          ✨ O Meu Painel
        </h1>
        <p className="text-gray-600">
          Bem-vindo de volta, {user.full_name?.split(' ')[0]}!
          {isTransporter && <span className="ml-2 text-blue-600 font-medium">• Transportador Ativo</span>}
          {hasAffiliateDiscount && <span className="ml-2 text-green-600 font-medium">• 💎 Desconto VIP Ativo (12+ referidos)</span>}
        </p>
      </div>

      {/* Estatísticas Principais */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-6 mb-8">
        <StatCard
          title="Total Gasto"
          value={`€${stats.totalSpent.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
          icon={DollarSign}
          color="green"
          description="Total investido" />

        <StatCard
          title="Encomendas"
          value={stats.totalOrders}
          icon={ShoppingCart}
          color="blue"
          description="Compras realizadas" />

        <StatCard
          title="Pontos Fidelidade"
          value={stats.loyaltyPoints}
          icon={Award}
          color="purple"
          description={`€${(stats.loyaltyPoints / 100).toFixed(2)} em descontos`} />

        <StatCard
          title="Avaliação"
          value={`${stats.averageRating} ⭐`}
          icon={Star}
          color="yellow"
          description="Como cliente" />

        <StatCard
          title="Ganhos Afiliados"
          value={`€${stats.affiliateEarnings.toFixed(2)}`}
          icon={TrendingUp}
          color="green"
          description="Comissões recebidas" />

        <StatCard
          title="Referidos (Ano)"
          value={`${stats.yearlyReferrals}/12`}
          icon={Users}
          color={hasAffiliateDiscount ? "green" : "blue"}
          description={hasAffiliateDiscount ? "🎉 Desconto VIP!" : "Para desconto"} />

      </div>

      <Tabs defaultValue="visao-geral" className="space-y-6">
        {/* Updated TabsList to accommodate new "Orçamentos" tab */}
        <TabsList className="grid w-full grid-cols-9">
          <TabsTrigger value="visao-geral">📊 Visão Geral</TabsTrigger>
          <TabsTrigger value="encomendas">📦 Encomendas</TabsTrigger>
          <TabsTrigger value="orcamentos">💬 Orçamentos</TabsTrigger> {/* New Tab Trigger */}
          <TabsTrigger value="pagamentos">💳 Pagamentos</TabsTrigger>
          <TabsTrigger value="fidelizacao">🎁 Fidelização</TabsTrigger>
          <TabsTrigger value="perfil">👤 Perfil</TabsTrigger>
          <TabsTrigger value="suporte">❓ Suporte</TabsTrigger>
          <TabsTrigger value="transporte">🚚 Transporte</TabsTrigger>
          <TabsTrigger value="afiliados">🤝 Afiliados</TabsTrigger>
        </TabsList>

        {/* Visão Geral */}
        <TabsContent value="visao-geral" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-3"> {/* Added xl column */}
            <Card>
              <CardHeader>
                <CardTitle>📊 Resumo da Atividade</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between">
                    <span className="text-gray-600">💸 Gasto este mês</span>
                    <span className="font-semibold">€{stats.totalSpent.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">📦 Encomendas ativas</span>
                    <span className="font-semibold">{orders.filter((o) => !['delivered', 'cancelled'].includes(o.status)).length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">🎁 Pontos disponíveis</span>
                    <span className="font-semibold text-purple-600">{stats.loyaltyPoints} pts</span>
                  </div>
                  {user.is_affiliate &&
                    <div className="flex justify-between">
                      <span className="text-gray-600">💰 Ganhos afiliados</span>
                      <span className="font-semibold text-green-600">€{stats.affiliateEarnings.toFixed(2)}</span>
                    </div>
                  }
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>🚀 Ações Rápidas</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid gap-3">
                  <Link to={createPageUrl("Products")}>
                    <Button className="w-full justify-start">
                      <ShoppingCart className="w-4 h-4 mr-2" />
                      🛒 Fazer Nova Compra
                    </Button>
                  </Link>
                  <Link to={createPageUrl("Orders")}>
                    <Button variant="outline" className="w-full justify-start">
                      <Eye className="w-4 h-4 mr-2" />
                      👀 Rastrear Encomendas
                    </Button>
                  </Link>
                  <Button variant="outline" className="w-full justify-start" onClick={handleOpenNewQuoteDialog}>
                    <PlusCircle className="w-4 h-4 mr-2" />
                    💬 Pedir Orçamento
                  </Button>
                  {!user.is_affiliate &&
                    <Button variant="outline" className="w-full justify-start" onClick={() => document.querySelector('[value="afiliados"]').click()}>
                      <Trophy className="w-4 h-4 mr-2" />
                      🤝 Tornar-me Afiliado
                    </Button>
                  }
                  {isTransporter &&
                    <a href="https://transportadores-app.construpreco.pt" target="_blank" rel="noopener noreferrer">
                      <Button variant="outline" className="w-full justify-start">
                        <ExternalLink className="w-4 h-4 mr-2" />
                        🚚 App Transportadores
                      </Button>
                    </a>
                  }
                </div>
              </CardContent>
            </Card>

            {/* AI Marketing: Recommendations Card */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Bot className="w-5 h-5 text-indigo-600" />
                  Sugestões Personalizadas <Badge className="bg-indigo-500 hover:bg-indigo-600">IA</Badge>
                </CardTitle>
                <CardDescription>Baseado nas suas compras e interesses</CardDescription>
              </CardHeader>
              <CardContent>
                {aiRecommendations.length > 0 ?
                  <div className="space-y-3">
                    {aiRecommendations.map((product) =>
                      <Link to={product.url} key={product.id} className="flex items-center gap-3 p-2 border rounded-lg hover:bg-gray-50 transition-colors">
                        <img src={product.image} alt={product.name} className="w-12 h-12 object-cover rounded-md" />
                        <div className="flex-1">
                          <p className="font-medium text-sm line-clamp-1">{product.name}</p>
                          <p className="text-xs text-gray-500">A partir de €{product.price.toFixed(2)}</p>
                        </div>
                        <PlusCircle className="w-5 h-5 text-blue-600" />
                      </Link>
                    )}
                    <Button variant="outline" className="w-full mt-2">
                      <Eye className="w-4 h-4 mr-2" /> Ver mais sugestões
                    </Button>
                  </div> :

                  <p className="text-center text-gray-500 py-4">Nenhuma sugestão de produto no momento.</p>
                }
              </CardContent>
            </Card>
          </div>

          {hasAffiliateDiscount &&
            <Alert className="border-green-200 bg-green-50">
              <Sparkles className="h-4 w-4 text-green-600" />
              <AlertTitle className="text-green-800">🎉 Parabéns! Desconto VIP Ativo</AlertTitle>
              <AlertDescription className="text-green-700">
                Trouxe {stats.yearlyReferrals} clientes este ano (meta: 12). Tem desconto automático em todas as compras + comissões pelos referidos!
              </AlertDescription>
            </Alert>
          }

          {/* Encomendas Recentes */}
          <Card>
            <CardHeader>
              <CardTitle>📦 Encomendas Recentes</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {filteredOrders.slice(0, 3).map((order) =>
                  <div key={order.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div>
                      <h4 className="font-semibold">Pedido #{order.order_number}</h4>
                      <p className="text-sm text-gray-600">{new Date(order.created_date).toLocaleDateString('pt-PT')}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <p className="font-bold">€{order.total_amount?.toFixed(2)}</p>
                        {getStatusBadge(order.status)}
                      </div>
                    </div>
                  </div>
                )}
                {filteredOrders.length === 0 &&
                  <p className="text-center text-gray-500 py-4">Nenhuma encomenda ainda</p>
                }
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Encomendas */}
        <TabsContent value="encomendas" className="space-y-6">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-2xl font-bold">📦 As Minhas Encomendas</h2>
              <p className="text-gray-600">Acompanhe o estado de todas as suas compras</p>
            </div>
            <Link to={createPageUrl("Products")}>
              <Button>
                <Plus className="w-4 h-4 mr-2" />
                Nova Compra
              </Button>
            </Link>
          </div>

          {/* Barra de Pesquisa */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <Input
              placeholder="🔍 Pesquisar por produto ou número da encomenda..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10" />

          </div>

          {/* Lista de Encomendas */}
          <div className="space-y-4">
            {filteredOrders.length > 0 ? filteredOrders.map((order) =>
              <Card key={order.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="font-semibold text-lg">Pedido #{order.order_number}</h3>
                      <p className="text-sm text-gray-600">
                        {new Date(order.created_date).toLocaleDateString('pt-PT')}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <p className="text-lg font-bold">€{order.total_amount?.toFixed(2)}</p>
                        <p className="text-sm text-gray-500">{order.items?.length} produtos</p>
                      </div>
                      {getStatusBadge(order.status)}
                    </div>
                  </div>

                  <div className="flex gap-2 pt-4 border-t">
                    <Button variant="outline" size="sm" onClick={() => setSelectedOrder(order)}>
                      <Eye className="w-4 h-4 mr-2" />
                      Detalhes
                    </Button>
                    {order.status === 'in_transit' &&
                      <Button variant="outline" size="sm">
                        <Navigation className="w-4 h-4 mr-2" />
                        🔍 Rastreio GPS
                      </Button>
                    }
                    {order.status === 'delivered' &&
                      <Button variant="default" size="sm"> {/* Changed variant to default as per outline */}
                        <Download className="w-4 h-4 mr-2" />
                        Fatura
                      </Button>
                    }
                  </div>
                </CardContent>
              </Card>
            ) :
              <Card>
                <CardContent className="text-center py-12">
                  <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-600 mb-2">Nenhuma encomenda encontrada</h3>
                  <p className="text-gray-500 mb-4">
                    {searchTerm ? 'Tente ajustar os termos de pesquisa' : 'Ainda não fez nenhuma compra'}
                  </p>
                  <Link to={createPageUrl("Products")}>
                    <Button>
                      <Plus className="w-4 h-4 mr-2" />
                      Fazer Primeira Compra
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            }
          </div>
        </TabsContent>

        {/* Orçamentos Tab (New) */}
        <TabsContent value="orcamentos" className="space-y-6">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-2xl font-bold">💬 Meus Pedidos de Orçamento</h2>
              <p className="text-gray-600">Peça cotações para os seus projetos e compare propostas.</p>
            </div>
            <Button onClick={handleOpenNewQuoteDialog}>
              <PlusCircle className="w-4 h-4 mr-2" />
              Novo Pedido
            </Button>
          </div>

          {quoteRequests.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {quoteRequests.map(request => (
                <Card key={request.id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="font-semibold text-lg">{request.title}</h3>
                        <p className="text-sm text-gray-500">Prazo: {new Date(request.deadline).toLocaleDateString('pt-PT')}</p>
                        {getStatusBadge(request.status)}
                      </div>
                      <div className="text-right">
                        {request.budget > 0 && <p className="text-sm text-gray-500">Orçamento: €{request.budget?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>}
                        <p className="text-sm font-bold">{request.quotes_received?.length || 0} propostas</p>
                      </div>
                    </div>
                    <div className="mt-4 flex gap-2 pt-4 border-t">
                      <Button size="sm" variant="outline" onClick={() => setSelectedQuoteRequest(request)}>
                        <Eye className="w-4 h-4 mr-1" />
                        Ver Detalhes
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => handleOpenEditQuoteDialog(request)}>
                        <Edit className="w-4 h-4 mr-1" />
                        Editar
                      </Button>
                      {request.quotes_received?.length > 0 && (
                        <Button size="sm">
                          <BarChart3 className="w-4 h-4 mr-1" />
                          Analisar Propostas
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="text-center py-12">
                <FileText className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                <h3 className="mt-2 text-lg font-semibold text-gray-900">Nenhum pedido de orçamento</h3>
                <p className="mt-1 text-sm text-gray-500 mb-4">Comece por criar o seu primeiro pedido para receber propostas.</p>
                <Button onClick={handleOpenNewQuoteDialog}>
                  <PlusCircle className="w-4 h-4 mr-2" />
                  Criar Pedido
                </Button>
              </CardContent>
            </Card>
          )}
        </TabsContent>


        {/* Pagamentos - Enhanced */}
        <TabsContent value="pagamentos" className="space-y-6">
          <div>
            <h2 className="text-2xl font-bold mb-2">💳 Pagamentos & Faturação</h2>
            <p className="text-gray-600">Gerir métodos de pagamento, vouchers e histórico financeiro</p>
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
                        {method.type === 'voucher' && <Gift className="w-5 h-5 text-purple-500" />}
                        {method.type === 'fuel_voucher' && <Truck className="w-5 h-5 text-red-500" />}
                        {method.type === 'electricity_voucher' && <AlertTriangle className="w-5 h-5 text-yellow-500" />}

                        <div>
                          <p className="font-medium">
                            {method.type === 'card' ? `${method.brand} ****${method.last4}` :
                              method.type === 'mbway' ? `MB Way ${method.phone}` :
                                method.type === 'voucher' ? `Voucher Marketplace` :
                                  method.type === 'fuel_voucher' ? `Voucher ${method.provider}` :
                                    method.type === 'electricity_voucher' ? `Voucher ${method.provider}` : method.type}
                          </p>
                          {method.balance !== undefined &&
                            <p className="text-sm text-green-600 font-semibold">€{method.balance.toFixed(2)} disponível</p>
                          }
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
                  <Gift className="w-5 h-5" />
                  Vouchers Disponíveis
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {availableVouchers.map((voucher, index) =>
                    <div key={index} className="flex items-center justify-between p-3 border rounded-lg bg-green-50">
                      <div className="flex items-center gap-3">
                        {voucher.type === 'marketplace' && <ShoppingCart className="w-5 h-5 text-purple-500" />}
                        {voucher.type === 'fuel' && <Truck className="w-5 h-5 text-red-500" />}
                        {voucher.type === 'electricity' && <AlertTriangle className="w-5 h-5 text-yellow-500" />}
                        {voucher.type === 'phone' && <Phone className="w-5 h-5 text-blue-500" />}

                        <div>
                          <p className="font-medium">
                            {voucher.type === 'marketplace' ? 'Compras Marketplace' :
                              voucher.type === 'fuel' ? `Combustível ${voucher.provider}` :
                                voucher.type === 'electricity' ? `Eletricidade ${voucher.provider}` :
                                  `Telemóvel ${voucher.provider}`}
                          </p>
                          <p className="text-sm text-gray-500">Expira: {new Date(voucher.expires).toLocaleDateString('pt-PT')}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-bold text-green-600">€{voucher.balance.toFixed(2)}</p>
                        <Button size="sm" variant="outline">Usar</Button>
                      </div>
                    </div>
                  )}

                  <Button variant="outline" className="w-full">
                    <Plus className="w-4 h-4 mr-2" />
                    Resgatar Voucher
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* New Card: Invoice History (Faturação) */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="w-5 h-5" />
                  Histórico de Faturas
                </CardTitle>
                <CardDescription>Consulte e descarregue as suas faturas</CardDescription>
              </CardHeader>
              <CardContent>
                {invoices.length > 0 ?
                  <div className="space-y-3">
                    {invoices.map((invoice) =>
                      <div key={invoice.id} className="flex items-center justify-between p-3 border rounded-lg">
                        <div>
                          <p className="font-medium">Fatura #{invoice.id}</p>
                          <p className="text-sm text-gray-600">{new Date(invoice.date).toLocaleDateString('pt-PT')}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold">€{invoice.amount.toFixed(2)}</p>
                          <Button size="sm" variant="ghost" onClick={() => handleDownloadInvoice(invoice.pdfUrl)}>
                            <Download className="w-4 h-4 mr-1" /> PDF
                          </Button>
                        </div>
                      </div>
                    )}
                    <Button variant="outline" className="w-full">
                      <Search className="w-4 h-4 mr-2" />
                      Ver Todas as Faturas
                    </Button>
                  </div> :

                  <p className="text-center text-gray-500 py-4">Nenhuma fatura encontrada.</p>
                }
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
                    <span className="text-gray-600">Total Gasto (2024)</span>
                    <span className="font-semibold">€{stats.totalSpent.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Média por Encomenda</span>
                    <span className="font-semibold">
                      €{stats.totalOrders > 0 ? (stats.totalSpent / stats.totalOrders).toFixed(2) : '0.00'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Pontos Acumulados</span>
                    <span className="font-semibold text-purple-600">{stats.loyaltyPoints} pontos</span>
                  </div>
                  {hasAffiliateDiscount &&
                    <>
                      <hr />
                      <div className="flex justify-between">
                        <span className="text-gray-600">🎉 Desconto VIP Ativo</span>
                        <span className="font-semibold text-green-600">✅ {stats.yearlyReferrals}/12 referidos</span>
                      </div>
                    </>
                  }
                  <Button variant="outline" className="w-full">
                    <Download className="w-4 h-4 mr-2" />
                    Exportar Relatório
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Fidelização */}
        <TabsContent value="fidelizacao" className="space-y-6">
          <div>
            <h2 className="text-2xl font-bold mb-2">🎁 Programa de Fidelização</h2>
            <p className="text-gray-600">Ganhe pontos, descontos e recompensas exclusivas</p>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Award className="w-5 h-5 text-purple-600" />
                  Os Meus Pontos
                </CardTitle>
                <CardDescription>1 ponto por cada €1 gasto • 100 pontos = €1 desconto</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center p-6 bg-gradient-to-br from-purple-50 to-blue-50 rounded-lg">
                  <div className="text-6xl font-bold text-purple-600 mb-2">
                    {stats.loyaltyPoints}
                  </div>
                  <p className="text-lg text-purple-800 mb-1">pontos disponíveis</p>
                  <p className="text-sm text-purple-600">
                    Equivalente a €{(stats.loyaltyPoints / 100).toFixed(2)} de desconto
                  </p>

                  <div className="mt-4 pt-4 border-t border-purple-200">
                    <p className="text-sm text-gray-600 mb-2">Próximo nível em:</p>
                    <Progress value={stats.loyaltyPoints % 500 / 5} className="h-2 mb-2" />
                    <p className="text-xs text-gray-500">
                      {500 - stats.loyaltyPoints % 500} pontos para nível Gold
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex gap-2">
                  <Button className="flex-1 bg-purple-600 hover:bg-purple-700">
                    <Gift className="w-4 h-4 mr-2" />
                    Usar Pontos
                  </Button>
                  <Button variant="outline" className="flex-1">
                    <TrendingUp className="w-4 h-4 mr-2" />
                    Histórico
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Share2 className="w-5 h-5 text-green-600" />
                  Recomende e Ganhe
                </CardTitle>
                <CardDescription>Para desconto, traga 12 amigos por ano</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="text-center">
                    <div className="text-4xl font-bold text-green-600">
                      {stats.yearlyReferrals}/12
                    </div>
                    <p className="text-sm text-gray-600">
                      {hasAffiliateDiscount ? '✅ Meta atingida! Desconto ativo' : `Faltam ${12 - stats.yearlyReferrals} para desconto`}
                    </p>
                    <Progress value={stats.yearlyReferrals / 12 * 100} className="h-2 my-2" />
                  </div>

                  <div className="grid grid-cols-2 gap-4 text-center">
                    <div>
                      <div className="text-2xl font-bold text-green-600">
                        {stats.referrals}
                      </div>
                      <p className="text-sm text-gray-600">Total referidos</p>
                    </div>
                    <div>
                      <div className="text-2xl font-bold text-green-600">
                        €{stats.affiliateEarnings.toFixed(2)}
                      </div>
                      <p className="text-sm text-gray-600">Ganhos totais</p>
                    </div>
                  </div>

                  <Button className="w-full bg-green-600 hover:bg-green-700" onClick={() => document.querySelector('[value="afiliados"]').click()}>
                    <Trophy className="w-4 h-4 mr-2" />
                    🎯 Programa Afiliados
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Perfil */}
        <TabsContent value="perfil" className="space-y-6">
          <div>
            <h2 className="text-2xl font-bold mb-2">👤 Perfil & Preferências</h2>
            <p className="text-gray-600">Gerir os seus dados pessoais e preferências</p>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <UserIcon className="w-5 h-5" />
                  Dados Pessoais
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <Label>Nome Completo</Label>
                    <Input value={user.full_name || ''} disabled />
                  </div>
                  <div>
                    <Label>Email</Label>
                    <Input value={user.email || ''} disabled />
                  </div>
                  <div>
                    <Label>Telefone</Label>
                    <Input value={user.phone || ''} placeholder="Adicionar telefone" />
                  </div>
                  <Button>
                    <Edit className="w-4 h-4 mr-2" />
                    Atualizar Dados
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="w-5 h-5" />
                  Endereços de Entrega
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {addresses.map((address) =>
                    <div key={address.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div>
                        <p className="font-medium">{address.name}</p>
                        <p className="text-sm text-gray-600 truncate">{address.full_address}</p>
                        {address.is_default && <Badge variant="secondary">Predefinido</Badge>}
                      </div>
                      <Button variant="ghost" size="icon">
                        <Edit className="w-4 h-4" />
                      </Button>
                    </div>
                  )}
                  <Button variant="outline" className="w-full">
                    <Plus className="w-4 h-4 mr-2" />
                    Adicionar Endereço
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Bell className="w-5 h-5" />
                  Preferências de Notificação
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Notificações por Email</Label>
                      <p className="text-sm text-gray-500">Atualizações de encomendas</p>
                    </div>
                    <Switch
                      checked={preferences.email_notifications}
                      onCheckedChange={(checked) =>
                        setPreferences((prev) => ({ ...prev, email_notifications: checked }))
                      } />

                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <Label>SMS de Entrega</Label>
                      <p className="text-sm text-gray-500">Alertas de chegada</p>
                    </div>
                    <Switch
                      checked={preferences.sms_notifications}
                      onCheckedChange={(checked) =>
                        setPreferences((prev) => ({ ...prev, sms_notifications: checked }))
                      } />

                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Emails Promocionais</Label>
                      <p className="text-sm text-gray-500">Ofertas e descontos</p>
                    </div>
                    <Switch
                      checked={preferences.promotional_emails}
                      onCheckedChange={(checked) =>
                        setPreferences((prev) => ({ ...prev, promotional_emails: checked }))
                      } />

                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Lembretes de Entrega</Label>
                      <p className="text-sm text-gray-500">Avisos 1h antes</p>
                    </div>
                    <Switch
                      checked={preferences.delivery_reminders}
                      onCheckedChange={(checked) =>
                        setPreferences((prev) => ({ ...prev, delivery_reminders: checked }))
                      } />

                  </div>
                </div>

                <div className="mt-6">
                  <Button>
                    <Settings className="w-4 h-4 mr-2" />
                    Guardar Preferências
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Suporte */}
        <TabsContent value="suporte" className="space-y-6">
          <div>
            <h2 className="text-2xl font-bold mb-2">❓ Centro de Ajuda</h2>
            <p className="text-gray-600">Obtenha ajuda rápida para qualquer questão</p>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <HelpCircle className="w-5 h-5" />
                  Perguntas Frequentes
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <Button variant="ghost" className="w-full justify-start">
                    Como posso acompanhar a minha encomenda?
                  </Button>
                  <Button variant="ghost" className="w-full justify-start">
                    Posso alterar o endereço de entrega?
                  </Button>
                  <Button variant="ghost" className="w-full justify-start">
                    Como funciona o programa de pontos?
                  </Button>
                  <Button variant="ghost" className="w-full justify-start">
                    Como me torno afiliado?
                  </Button>
                  <Button variant="outline" className="w-full">
                    <Eye className="w-4 h-4 mr-2" />
                    Ver Todas as FAQ
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MessageSquare className="w-5 h-5" />
                  Contacto Direto
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <Button className="w-full justify-start bg-blue-600 hover:bg-blue-700">
                    <Bot className="w-4 h-4 mr-2" /> {/* Changed icon to Bot for AI emphasis */}
                    Chat ao Vivo com IA
                    <Badge className="ml-auto bg-green-500">24/7</Badge>
                  </Button>
                  <p className="text-xs text-gray-500 text-center">
                    O nosso assistente virtual pode responder a 90% das suas questões em segundos!
                  </p>

                  <Button variant="outline" className="w-full justify-start">
                    <Phone className="w-4 h-4 mr-2" />
                    Telefone: +351 800 123 456
                  </Button>

                  <Button variant="outline" className="w-full justify-start">
                    <Mail className="w-4 h-4 mr-2" />
                    Email: ajuda@construpreco.pt
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Transporte */}
        <TabsContent value="transporte" className="space-y-6">
          <div>
            <h2 className="text-2xl font-bold mb-2">🚚 Ganha Dinheiro Extra</h2>
            <p className="text-gray-600">Torne-se transportador e faça entregas na sua zona</p>
          </div>

          <Card className="text-center">
            <CardContent className="p-12">
              <div className="w-32 h-32 mx-auto mb-6 bg-gradient-to-r from-green-500 to-blue-600 rounded-full flex items-center justify-center">
                <Truck className="w-16 h-16 text-white" />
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
                  <Truck className="w-8 h-8 mx-auto mb-2 text-purple-600" />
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

          {/* Resource Management: My Vehicles (Conditional for transporters) */}
          {isTransporter && vehicles.length > 0 &&
            <Card className="mt-8">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Car className="w-5 h-5" />
                  Os Meus Veículos (Gestão de Recursos)
                </CardTitle>
                <CardDescription>Gerir a sua frota para entregas</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {vehicles.map((vehicle) =>
                    <div key={vehicle.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div>
                        <p className="font-medium">{vehicle.make} {vehicle.model} ({vehicle.year})</p>
                        <p className="text-sm text-gray-600">{vehicle.licensePlate} - {vehicle.type} ({vehicle.capacity})</p>
                      </div>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="icon" onClick={() => handleManageVehicle(vehicle.id)}>
                          <Settings2 className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="icon">
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  )}
                  <Button variant="outline" className="w-full" onClick={handleAddVehicle}>
                    <Plus className="w-4 h-4 mr-2" />
                    Adicionar Novo Veículo
                  </Button>
                </div>
              </CardContent>
            </Card>
          }

        </TabsContent>

        {/* Afiliados - Enhanced */}
        <TabsContent value="afiliados">
          <div className="space-y-6">
            <div className="text-center mb-8">
              <h2 className="text-3xl font-bold mb-2 flex items-center justify-center gap-2">🤝 Gerir Afiliados</h2>
              <p className="text-gray-600">Crie múltiplos códigos únicos, controle descontos e ganhe comissões por divulgar.</p>
            </div>

            {affiliateMessage &&
              <Alert className={affiliateMessage.includes('sucesso') || affiliateMessage.includes('copiado') || affiliateMessage.includes('descarregado') ? 'border-green-200 bg-green-50' : affiliateMessage.includes('Erro') ? 'border-red-200 bg-red-50' : 'border-blue-200 bg-blue-50'}>
                <AlertDescription className={affiliateMessage.includes('sucesso') || affiliateMessage.includes('copiado') || affiliateMessage.includes('descarregado') ? 'text-green-800' : affiliateMessage.includes('Erro') ? 'text-red-800' : 'text-blue-800'}>
                  {affiliateMessage}
                </AlertDescription>
              </Alert>
            }

            <div className="grid gap-4 md:grid-cols-4">
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center">
                    <DollarSign className="h-6 w-6 text-green-600" />
                    <div className="ml-3">
                      <p className="text-xs font-medium text-gray-500 uppercase">💰 Total Ganho</p>
                      <p className="text-2xl font-bold text-green-600">€{stats.affiliateEarnings.toFixed(2)}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center">
                    <Users className="h-6 w-6 text-blue-600" />
                    <div className="ml-3">
                      <p className="text-xs font-medium text-gray-500 uppercase">👥 Total Referidos</p>
                      <p className="2xl font-bold text-blue-600">{stats.referrals}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center">
                    <Target className="h-6 w-6 text-purple-600" />
                    <div className="ml-3">
                      <p className="text-xs font-medium text-gray-500 uppercase">🎯 Meta Anual</p>
                      <p className="2xl font-bold text-purple-600">{stats.yearlyReferrals}/12</p>
                      <p className="text-xs text-gray-500">Para desconto VIP</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center">
                    <Sparkles className="h-6 w-6 text-yellow-500" />
                    <div className="ml-3">
                      <p className="text-xs font-medium text-gray-500 uppercase">✨ Status</p>
                      <p className="lg font-bold text-yellow-600">
                        {hasAffiliateDiscount ? '💎 VIP' : '🥉 Bronze'}
                      </p>
                      <p className="text-xs text-gray-500">
                        {hasAffiliateDiscount ? 'Desconto ativo' : '5% comissão'}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {hasAffiliateDiscount &&
              <Alert className="border-green-200 bg-green-50">
                <Trophy className="h-4 w-4 text-green-600" />
                <AlertTitle className="text-green-800">🎉 Parabéns! Status VIP Ativo</AlertTitle>
                <AlertDescription className="text-green-700">
                  Trouxe {stats.yearlyReferrals} clientes este ano. Tem desconto automático em todas as compras + comissões escaláveis!
                </AlertDescription>
              </Alert>
            }

            {user.is_affiliate ?
              <div className="space-y-6">
                {/* Seção de Códigos */}
                <div className="grid gap-6 lg:grid-cols-2">
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Share2 className="w-5 h-5" />
                        🎫 Os Meus Códigos de Afiliado ({affiliateCodes.length})
                      </CardTitle>
                      <CardDescription>Códigos únicos para diferentes campanhas</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {/* Code Selector */}
                      <div>
                        <Label className="text-sm font-medium">Código Ativo</Label>
                        <Select value={activeCodeIndex.toString()} onValueChange={(value) => setActiveCodeIndex(parseInt(value))}>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione um código" />
                          </SelectTrigger>
                          <SelectContent>
                            {affiliateCodes.map((code, index) =>
                              <SelectItem key={index} value={index.toString()}>
                                {code.code} - {code.mode === 'full' ? '10% Cliente' : '5% Cliente + 5% Comissão'}
                              </SelectItem>
                            )}
                          </SelectContent>
                        </Select>
                      </div>

                      {currentCode &&
                        <>
                          <div>
                            <Label className="text-sm font-medium">Código</Label>
                            <div className="flex gap-2 mt-1">
                              <Input value={currentCode.code} readOnly className="font-mono font-bold text-center" />
                              <Button size="icon" onClick={() => handleCopy(currentCode.code, 'Código')}>
                                <Copy className="w-4 h-4" />
                              </Button>
                              {affiliateCodes.length > 1 &&
                                <Button size="icon" variant="destructive" onClick={() => deleteAffiliateCode(activeCodeIndex)}>
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              }
                            </div>
                            <p className="text-xs text-gray-500 mt-1">
                              Modo: {currentCode.mode === 'full' ?
                                '🎁 Cliente recebe 10% desconto total' :
                                '💰 Cliente recebe 5% + Você ganha 5% comissão'}
                            </p>
                          </div>

                          <div>
                            <Label className="text-sm font-medium">🔗 Link de Partilha</Label>
                            <div className="flex gap-2 mt-1">
                              <Input value={currentCode.link} readOnly className="text-xs" />
                              <Button size="icon" onClick={() => handleCopy(currentCode.link, 'Link')}>
                                <Copy className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>

                          <div className="grid grid-cols-3 gap-2">
                            <Button onClick={() => handleShare('whatsapp')} size="sm" className="bg-green-600 hover:bg-green-700">
                              <MessageSquare className="w-4 h-4 mr-1" />
                              WhatsApp
                            </Button>
                            <Button onClick={() => handleShare('email')} variant="outline" size="sm">
                              <Mail className="w-4 h-4 mr-1" />
                              Email
                            </Button>
                            <Button onClick={() => handleShare('linkedin')} variant="outline" size="sm">
                              <Users className="w-4 h-4 mr-1" />
                              LinkedIn
                            </Button>
                          </div>
                        </>
                      }
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <PlusCircle className="w-5 h-5" />
                        ➕ Criar Novo Código
                      </CardTitle>
                      <CardDescription>Personalize como quer distribuir os descontos</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <Label>Modo de Desconto</Label>
                        <Select value={discountMode} onValueChange={setDiscountMode}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="full">🎁 Cliente recebe 10% desconto total</SelectItem>
                            <SelectItem value="split">💰 Cliente 5% + Você 5% comissão</SelectItem>
                          </SelectContent>
                        </Select>
                        <p className="text-xs text-gray-500 mt-1">
                          {discountMode === 'full' ?
                            'Cliente fica mais satisfeito com desconto maior' :
                            'Você ganha comissão imediata de cada compra'}
                        </p>
                      </div>

                      <div>
                        <Label>Código Personalizado</Label>
                        <Input
                          placeholder="🎫 Ex: INVERNO2025, OBRA123..."
                          value={customCode}
                          onChange={(e) => setCustomCode(e.target.value.toUpperCase())}
                        />

                      </div>

                      <Button
                        onClick={generateAffiliateCode}
                        disabled={isGenerating}
                        className="w-full bg-green-600 hover:bg-green-700">

                        {isGenerating ?
                          <><Loader2 className="w-4 h-4 mr-2 animate-spin" />A criar...</> :

                          <><PlusCircle className="w-4 h-4 mr-2" />🎯 Criar Código</>
                        }
                      </Button>
                    </CardContent>
                  </Card>
                </div>

                {/* Seção de Descontos Mensais */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Calendar className="w-5 h-5" />
                      📅 Descontos Mensais Ganhos
                    </CardTitle>
                    <CardDescription>1 referido por mês = 5% desconto permanente nas suas compras</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="text-center">
                        <div className="text-4xl font-bold text-green-600">
                          {Math.min(stats.yearlyReferrals, 12)}
                        </div>
                        <p className="text-sm text-gray-600">
                          meses de desconto ganhos este ano
                        </p>
                        <Progress value={Math.min(stats.yearlyReferrals, 12) / 12 * 100} className="h-2 my-2" />
                        <p className="text-xs text-gray-500">
                          {stats.yearlyReferrals >= 12 ? '🎉 Desconto permanente ativo!' : `Traga mais ${12 - stats.yearlyReferrals} para desconto permanente`}
                        </p>
                      </div>

                      <div className="bg-green-50 p-3 rounded-lg">
                        <p className="text-sm text-green-800 font-semibold">💡 Como Funciona:</p>
                        <ul className="text-xs text-green-700 mt-1 space-y-1">
                          <li>• 1 referido/ano = 1 mês de 5% desconto</li>
                          <li>• 12 referidos/ano = Desconto permanente</li>
                          <li>• Desconto aplicado automaticamente no checkout</li>
                        </ul>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Seção de Todos os Referidos */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Users className="w-5 h-5" />
                      👥 Todos os Meus Referidos ({stats.referrals})
                    </CardTitle>
                    <CardDescription>Lista completa de pessoas que trouxe para a plataforma</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {stats.referrals > 0 ?
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>👤 Cliente</TableHead>
                            <TableHead>📧 Contacto</TableHead>
                            <TableHead>📅 Registo</TableHead>
                            <TableHead>💰 Comissões</TableHead>
                            <TableHead>🛒 Última Compra</TableHead>
                            <TableHead>📞 Ações</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {/* Dados simulados - em produção viriam das comissões */}
                          <TableRow>
                            <TableCell>
                              <div>
                                <p className="font-medium">João Silva</p>
                                <p className="text-xs text-gray-500">Cliente ativo</p>
                              </div>
                            </TableCell>
                            <TableCell>
                              <p className="text-sm">joao@email.com</p>
                              <p className="text-xs text-gray-500">+351 912 345 678</p>
                            </TableCell>
                            <TableCell>15/11/2024</TableCell>
                            <TableCell>
                              <p className="text-green-600 font-semibold">€45.30</p>
                              <p className="text-xs text-gray-500">3 compras</p>
                            </TableCell>
                            <TableCell>
                              <Badge className="bg-green-100 text-green-800">Há 2 dias</Badge>
                            </TableCell>
                            <TableCell>
                              <div className="flex gap-1">
                                <Button size="sm" variant="ghost" onClick={() => window.open('mailto:joao@email.com?subject=Novidades Construpreço', '_blank')}>
                                  <Mail className="w-3 h-3" />
                                </Button>
                                <Button size="sm" variant="ghost" onClick={() => window.open('tel:+351912345678', '_blank')}>
                                  <Phone className="w-3 h-3" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>

                          {/* Cliente Inativo */}
                          <TableRow className="bg-red-50">
                            <TableCell>
                              <div>
                                <p className="font-medium">Maria Santos</p>
                                <p className="text-xs text-red-500">⚠️ Sem compras há 65 dias</p>
                              </div>
                            </TableCell>
                            <TableCell>
                              <p className="text-sm">maria@email.com</p>
                              <p className="text-xs text-gray-500">+351 913 456 789</p>
                            </TableCell>
                            <TableCell>02/10/2024</TableCell>
                            <TableCell>
                              <p className="text-green-600 font-semibold">€28.50</p>
                              <p className="text-xs text-gray-500">1 compra</p>
                            </TableCell>
                            <TableCell>
                              <Badge variant="destructive">Há 65 dias</Badge>
                            </TableCell>
                            <TableCell>
                              <div className="flex gap-1">
                                <Button size="sm" variant="outline" onClick={() => window.open(`mailto:maria@email.com?subject=Sentimos a sua falta no Construpreço&body=Olá Maria, notámos que não faz compras connosco há algum tempo. Há alguma coisa que possamos melhorar?`, '_blank')}>
                                  <Mail className="w-3 h-3" /> Reativar
                                </Button>
                                <Button size="sm" variant="ghost" onClick={() => window.open('tel:+351913456789', '_blank')}>
                                  <Phone className="w-3 h-3" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        </TableBody>
                      </Table> :

                      <div className="text-center py-8 text-gray-500">
                        <Users className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                        <p className="text-lg font-semibold">Ainda não há referidos</p>
                        <p className="text-sm">Comece a partilhar os seus códigos!</p>
                      </div>
                    }
                  </CardContent>
                </Card>

                {/* QR Code se existir */}
                {currentCode?.qr_url &&
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <QrCode className="w-5 h-5" />
                        📱 QR Code - {currentCode.code}
                      </CardTitle>
                      <CardDescription>QR code único que redireciona para registo com o seu código</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="text-center space-y-4">
                        <div className="mx-auto max-w-64 border-2 border-gray-200 rounded-lg p-4 bg-white shadow-md">
                          <img
                            src={currentCode.qr_url}
                            alt={`QR Code ${currentCode.code}`}
                            className="w-full h-auto mx-auto" />

                          <p className="text-sm font-semibold text-gray-700 mt-2">{currentCode.code}</p>
                          <p className="text-xs text-gray-500">Construpreço</p>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            onClick={handleDownloadQR}
                            className="flex-1 bg-blue-600 hover:bg-blue-700">

                            <Download className="w-4 h-4 mr-2" />
                            💾 Descarregar PNG
                          </Button>
                          <Button
                            onClick={() => handleCopy(currentCode.link, 'Link do QR Code')}
                            variant="outline"
                            className="flex-1">

                            <Copy className="w-4 h-4 mr-2" />
                            📋 Copiar Link
                          </Button>
                        </div>
                        <p className="text-xs text-gray-500">
                          💡 Este QR code é único e específico para o código "{currentCode.code}".
                          Quando alguém digitalizar, será redirecionado para criar conta com o seu código de afiliado.
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                }
              </div> :

              <Card className="max-w-2xl mx-auto">
                <CardHeader className="text-center">
                  <Trophy className="w-16 h-16 mx-auto text-yellow-500 mb-4" />
                  <CardTitle className="text-2xl">🎯 Torne-se um Afiliado VIP</CardTitle>
                  <CardDescription>
                    Crie códigos únicos, controle descontos e ganhe comissões!
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="bg-blue-50 p-4 rounded-lg">
                    <h3 className="font-semibold mb-2 text-blue-900">🎯 Modalidades Disponíveis:</h3>
                    <div className="grid gap-3 text-sm">
                      <div className="bg-white p-3 rounded border">
                        <p className="font-semibold text-green-600">🎁 Modo Generoso</p>
                        <p className="text-blue-800">Cliente recebe 10% desconto total</p>
                        <p className="text-xs text-gray-600">Ideal para fidelizar clientes</p>
                      </div>
                      <div className="bg-white p-3 rounded border">
                        <p className="font-semibold text-purple-600">💰 Modo Comissão</p>
                        <p className="text-blue-800">Cliente recebe 5% + Você ganha 5% comissão</p>
                        <p className="text-xs text-gray-600">Ganho imediato por cada venda</p>
                      </div>
                      <div className="bg-white p-3 rounded border">
                        <p className="font-semibold text-orange-600">📅 Desconto Mensal</p>
                        <p className="text-blue-800">1 referido/mês = 5% desconto nas suas compras</p>
                        <p className="text-xs text-gray-600">12 referidos/ano = Desconto permanente</p>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Input placeholder="🎫 Digite o seu primeiro código" value={customCode} onChange={(e) => setCustomCode(e.target.value.toUpperCase())} className="flex-1" />
                    <Button onClick={generateAffiliateCode} disabled={isGenerating} className="bg-green-600 hover:bg-green-700">
                      {isGenerating ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />A criar...</> : <><Trophy className="w-4 h-4 mr-2" />🎯 Começar</>}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            }
          </div>
        </TabsContent>
      </Tabs>

      {/* New/Edit Quote Request Dialog */}
      <Dialog open={showQuoteRequestDialog} onOpenChange={setShowQuoteRequestDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{isEditingQuote ? 'Editar Pedido de Orçamento' : 'Novo Pedido de Orçamento'}</DialogTitle>
            <DialogDescription>Descreva o que precisa e os fornecedores enviarão as suas melhores propostas.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div>
              <Label htmlFor="title">Título do Pedido *</Label>
              <Input id="title" value={newQuoteRequest.title} onChange={(e) => setNewQuoteRequest({ ...newQuoteRequest, title: e.target.value })} placeholder="Ex: Materiais para telhado de moradia" />
            </div>
            <div>
              <Label htmlFor="description">Descrição Detalhada *</Label>
              <Textarea id="description" value={newQuoteRequest.description} onChange={(e) => setNewQuoteRequest({ ...newQuoteRequest, description: e.target.value })} placeholder="Liste os materiais, quantidades e especificações necessárias..." />
            </div>
             <div>
              <Label htmlFor="delivery_address">Endereço de Descarga *</Label>
              <Select value={newQuoteRequest.delivery_address_id} onValueChange={(value) => setNewQuoteRequest({ ...newQuoteRequest, delivery_address_id: value })}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione um endereço" />
                </SelectTrigger>
                <SelectContent>
                  {addresses.map(address => (
                    <SelectItem key={address.id} value={address.id}>{address.name} - {address.full_address}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="deadline">Prazo para Receber Propostas *</Label>
                <Input id="deadline" type="date" value={newQuoteRequest.deadline} onChange={(e) => setNewQuoteRequest({ ...newQuoteRequest, deadline: e.target.value })} />
              </div>
              <div>
                <Label htmlFor="budget">Orçamento Estimado (Opcional)</Label>
                <Input id="budget" type="number" value={newQuoteRequest.budget} onChange={(e) => setNewQuoteRequest({ ...newQuoteRequest, budget: e.target.value })} placeholder="€" />
              </div>
            </div>
            <div>
              <Label htmlFor="file">Anexar Ficheiro do Projeto (Opcional)</Label>
              <Input id="file" type="file" />
            </div>
          </div>
          <DialogFooter>
            <DialogClose asChild><Button variant="outline">Cancelar</Button></DialogClose>
            <Button onClick={handleQuoteSubmit}>{isEditingQuote ? 'Guardar Alterações' : 'Enviar Pedido'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Quote Request Details Dialog */}
      {selectedQuoteRequest && (
        <Dialog open={!!selectedQuoteRequest} onOpenChange={() => setSelectedQuoteRequest(null)}>
          <DialogContent className="max-w-3xl">
            <DialogHeader>
              <DialogTitle>Detalhes do Pedido: {selectedQuoteRequest.title}</DialogTitle>
            </DialogHeader>
            <div className="max-h-[70vh] overflow-y-auto p-4 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <h4 className="font-semibold">Detalhes do Pedido</h4>
                <p><strong>Descrição:</strong> {selectedQuoteRequest.description}</p>
                <p><strong>Prazo:</strong> {new Date(selectedQuoteRequest.deadline).toLocaleDateString('pt-PT')}</p>
                {selectedQuoteRequest.budget > 0 && <p><strong>Orçamento Estimado:</strong> €{selectedQuoteRequest.budget.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>}
                <p><strong>Endereço de Entrega:</strong> {addresses.find(a => a.id === selectedQuoteRequest.delivery_address_id)?.full_address || 'N/A'}</p>

                <h4 className="font-semibold mt-4">Propostas Recebidas ({selectedQuoteRequest.quotes_received?.length || 0})</h4>
                {selectedQuoteRequest.quotes_received?.length > 0 ? (
                  // This would be replaced with actual proposal data
                  <ul className="space-y-2 mt-2">
                    {/* Mocked proposals */}
                    <li className="p-3 border rounded-md">
                      <p className="font-medium">Proposta da Empresa A - €1200.00</p>
                      <p className="text-sm text-gray-600">Disponível em 5 dias úteis. Inclui transporte.</p>
                    </li>
                    <li className="p-3 border rounded-md">
                      <p className="font-medium">Proposta da Empresa B - €1150.00</p>
                      <p className="text-sm text-gray-600">Entrega em 7 dias. Orçamento válido por 30 dias.</p>
                    </li>
                  </ul>
                ) : (
                  <p className="text-sm text-gray-500">Ainda nenhuma proposta recebida.</p>
                )}
              </div>

              <div className="space-y-4 border-l md:pl-6">
                <h4 className="font-semibold">Comunicação com Admin</h4>
                <div className="h-64 overflow-y-auto space-y-4 p-3 bg-gray-50 rounded-md">
                  {(selectedQuoteRequest.messages || []).map((msg, index) => (
                    <div key={index} className={`flex ${msg.sender_id === user.id ? 'justify-end' : 'justify-start'}`}>
                      <div className={`rounded-lg px-3 py-2 max-w-xs ${msg.sender_id === user.id ? 'bg-blue-500 text-white' : 'bg-gray-200'}`}>
                        <p className="font-bold text-xs">{msg.sender_name}</p>
                        <p className="text-sm">{msg.content}</p>
                        <p className="text-xs opacity-70 text-right">{new Date(msg.timestamp).toLocaleTimeString()}</p>
                      </div>
                    </div>
                  ))}
                   {(selectedQuoteRequest.messages || []).length === 0 && (
                    <p className="text-center text-sm text-gray-400">Sem mensagens. Peça mais detalhes aqui.</p>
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
                    {isSendingMessage ? <Loader2 className="w-4 h-4 animate-spin"/> : <Send className="w-4 h-4" />}
                  </Button>
                </div>
              </div>
            </div>
            <DialogFooter>
              <DialogClose asChild><Button variant="outline">Fechar</Button></DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

    </div>
  );
}
