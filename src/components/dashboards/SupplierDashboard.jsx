
import React, { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { User, Order, Product, Warehouse, Dispute, ProductPack, UserSubscription } from "@/api/entities";
import StatCard from "./common/StatCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  DollarSign, Package, ShoppingCart, Plus, Truck, Warehouse as WarehouseIcon,
  Users, TrendingUp, CheckCircle, AlertTriangle, Eye, Edit, MessageSquare,
  BarChart3, FileText, Bot, Lightbulb, Scale, Bell, Download, Upload,
  Factory, Building2, Calculator, MapPin, Clock, PhoneCall, Mail,
  Navigation, Star, Filter, Search, Calendar, Timer, Zap, Settings,
  PieChart, Target, Percent, CreditCard, Receipt, Send, Ban, RotateCw, Shield,
  MessageCircle, HelpCircle, RefreshCcw, ExternalLink, PlayCircle,
  PauseCircle, StopCircle, ArrowRight, ChevronRight, TrendingDown, Sparkles, Trash2, Save, Wand2,
  Banknote, Landmark // Added for finance
} from "lucide-react";
import {
  Bar, BarChart, Line, LineChart, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart as RechartsPieChart, Cell, Pie
} from 'recharts';
import RadiusMapSelector from "../supplier/RadiusMapSelector";
import StockManager from "../supplier/StockManager";
import AddProductWithAI from "../supplier/AddProductWithAI";

export default function SupplierDashboard({ user, isHybrid = false }) {
  const [stats, setStats] = useState({
    totalRevenue: 0,
    monthlyOrders: 0,
    activeProducts: 0,
    pendingDeliveries: 0,
    factoryPurchases: 0,
    marginProfit: 0,
    topProducts: [],
    notifications: [],
    myOrders: 0, // Encomendas que EU fiz às fábricas
    receivedOrders: 0 // Encomendas que recebi de empresas
  });

  const [orders, setOrders] = useState([]); // This might be redundant with receivedOrders
  const [myPurchases, setMyPurchases] = useState([]); // Compras que fiz às fábricas
  const [receivedOrders, setReceivedOrders] = useState([]); // Vendas a empresas
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [disputes, setDisputes] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [salesData, setSalesData] = useState([]);
  const [marginData, setMarginData] = useState([]); // Not used in provided outline, keep for potential future use.

  // Novos states para funcionalidades do fornecedor
  const [factoryOrders, setFactoryOrders] = useState([]);
  const [factories, setFactories] = useState([]);
  const [salesReports, setSalesReports] = useState([]); // Not used in provided outline, keep for potential future use.
  const [deliveryTracking, setDeliveryTracking] = useState([]);
  const [financialData, setFinancialData] = useState([]);
  const [customerChats, setCustomerChats] = useState([]); // Not used in provided outline, keep for potential future use.
  const [stockMovements, setStockMovements] = useState([]);

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("visao-geral"); // Changed default tab

  // Novos states para funcionalidades da dashboard
  const [selectedWarehouse, setSelectedWarehouse] = useState(null); // Used for adding/editing warehouses
  const [isRadiusMapOpen, setRadiusMapOpen] = useState(false); // Controls RadiusMapSelector dialog
  const [managingStockForWarehouseId, setManagingStockForWarehouseId] = useState(null); // Controls StockManager dialog
  const [showFactoryCatalog, setShowFactoryCatalog] = useState(false);
  const [isAddingProduct, setIsAddingProduct] = useState(false); // Novo estado

  // New states for finance tab
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [showAddPaymentMethodDialog, setShowAddPaymentMethodDialog] = useState(false);
  const [newPaymentMethod, setNewPaymentMethod] = useState({
    type: 'bank',
    iban: '',
    bank_name: '',
    card_number: '',
    cardholder_name: '',
    phone: ''
  });

  const [warehouseForm, setWarehouseForm] = useState({
    name: '',
    address: '',
    phone: '',
    city: '',
    operating_hours: '09:00-18:00',
    lunch_break_hours: '13:00-14:00',
    max_delivery_radius_km: 50,
    preferred_districts: ''
  });

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8'];

  const fetchData = useCallback(async () => {
    setIsLoading(true);

    try {
      const receivedOrdersData = await Order.filter({ supplier_id: user.id }).catch(() => []);
      const myPurchasesData = await Order.filter({ customer_id: user.id }).catch(() => []);

      const [
        productsData,
        disputesData,
        customersData,
        warehousesData
      ] = await Promise.all([
        Product.filter({ supplier_id: user.id }).catch(() => []),
        Dispute.filter({ defendant_id: user.id }).catch(() => []),
        User.filter({ roles: ['customer', 'company'] }).catch(() => []),
        Warehouse.filter({ supplier_id: user.id }).catch(() => [])
      ]);

      const receivedOrdersArray = Array.isArray(receivedOrdersData) ? receivedOrdersData : [];
      const myPurchasesArray = Array.isArray(myPurchasesData) ? myPurchasesData : [];
      const productsArray = Array.isArray(productsData) ? productsData : [];
      const warehousesArray = Array.isArray(warehousesData) ? warehousesData.map(w => ({
        ...w,
        total_products: Math.floor(Math.random() * 50) + 10, // Mock data
        total_stock_value: (Math.random() * 100000).toFixed(2), // Mock data
        max_delivery_radius_km: w.max_delivery_radius_km || Math.floor(Math.random() * 200) + 50, // Mock data
        active: w.active !== undefined ? w.active : Math.random() > 0.1, // Mock active status if not set
        operating_hours: w.operating_hours || '09:00-18:00', // Mock data
        lunch_break_hours: w.lunch_break_hours || '13:00-14:00', // Mock data
        preferred_districts: w.preferred_districts || ['Lisboa', 'Porto'], // Mock data
        latitude: w.latitude || 38.7223 + (Math.random() - 0.5) * 0.1, // Mock variations
        longitude: w.longitude || -9.1393 + (Math.random() - 0.5) * 0.1, // Mock variations
      })) : [];

      setReceivedOrders(receivedOrdersArray);
      setMyPurchases(myPurchasesArray);
      setProducts(productsArray);
      setDisputes(Array.isArray(disputesData) ? disputesData : []);
      setCustomers(Array.isArray(customersData) ? customersData : []);
      setWarehouses(warehousesArray);

      setFactoryOrders([
        {
          id: 1,
          factory: "Cimenteira do Tejo",
          product: "Cimento 32.5N",
          quantity: 1000,
          status: "entregue",
          total: 8500,
          date: "2024-12-01",
          invoice_url: "/mock-invoice.pdf"
        },
        {
          id: 2,
          factory: "Betão Central",
          product: "Betão C20/25",
          quantity: 50,
          status: "em_transporte",
          total: 3200,
          date: "2024-12-15",
          tracking_code: "TRK123456"
        },
        {
          id: 3,
          factory: "Areia & Brita Lda",
          product: "Areia de Rio",
          quantity: 200,
          status: "pendente",
          total: 1800,
          date: "2024-12-20"
        }
      ]);

      setFactories([
        {
          id: 1,
          name: "Cimenteira do Tejo",
          location: "Santarém",
          products: ["Cimento", "Cal"],
          rating: 4.8,
          delivery_days: 2,
          price_cimento: 8.5,
          price_cal: 5.2
        },
        {
          id: 2,
          name: "Betão Central",
          location: "Lisboa",
          products: ["Betão", "Argamassa"],
          rating: 4.5,
          delivery_days: 1,
          price_betao: 64.0,
          price_argamassa: 3.5
        },
        {
          id: 3,
          name: "Areia & Brita Lda",
          location: "Porto",
          products: ["Areia", "Brita"],
          rating: 4.2,
          delivery_days: 3,
          price_areia: 9.0,
          price_brita: 12.0
        }
      ]);

      setDeliveryTracking([
        {
          id: 1,
          order: "PED-001",
          customer: "Construções Silva",
          status: "em_transporte",
          driver: "João Santos",
          vehicle: "AA-11-BB",
          estimated_arrival: "14:30",
          location: "A1 - Km 25",
          kafka_topic: "entregas.localizacao",
          last_update: new Date().toLocaleTimeString()
        },
        {
          id: 2,
          order: "PED-002",
          customer: "Obras Modernas",
          status: "saiu_armazem",
          driver: "Maria Costa",
          vehicle: "BB-22-CC",
          estimated_arrival: "16:00",
          location: "Armazém Principal",
          kafka_topic: "entregas.status",
          last_update: new Date(Date.now() - 300000).toLocaleTimeString() // 5 min atrás
        }
      ]);

      // Simulação de atualização de dados Kafka
      setInterval(() => {
        setDeliveryTracking(prev => prev.map(d => ({ ...d, last_update: new Date().toLocaleTimeString() })))
      }, 5000);


      setFinancialData([
        { month: "Jan", purchases: 15000, sales: 22000, profit: 7000, commission: 1100 },
        { month: "Fev", purchases: 18000, sales: 26000, profit: 8000, commission: 1300 },
        { month: "Mar", purchases: 20000, sales: 31000, profit: 11000, commission: 1550 },
        { month: "Abr", purchases: 16000, sales: 24000, profit: 8000, commission: 1200 },
        { month: "Mai", purchases: 22000, sales: 33000, profit: 11000, commission: 1650 },
      ]);

      setStockMovements([
        { type: "in", operation: "Entrada - Cimento", quantity: "+100 sacos", time: "Hoje" },
        { type: "out", operation: "Saída - Areia", quantity: "-50 m³", time: "Ontem" },
        { type: "in", operation: "Entrada - Betão", quantity: "+20 m³", time: "2 dias atrás" },
        { type: "out", operation: "Saída - Tijolo Cerâmico", quantity: "-500 unidades", time: "3 dias atrás" },
        { type: "in", operation: "Devolução - Argamassa", quantity: "+10 sacos", time: "4 dias atrás" },
        { type: "out", operation: "Ajuste - Cal", quantity: "-5 sacos", time: "1 semana atrás" },
        { type: "in", operation: "Entrada - Brita", quantity: "+200 kg", time: "1 semana atrás" },
        { type: "out", operation: "Saída - Areia", quantity: "-30 m³", time: "2 semanas atrás" },
      ]);

      const totalRevenue = receivedOrdersArray.reduce((sum, order) => sum + (order.total_amount || 0), 0);
      const factoryPurchases = myPurchasesArray.reduce((sum, order) => sum + (order.total_amount || 0), 0);
      const marginProfit = totalRevenue - factoryPurchases;

      const today = new Date();
      const thisMonth = today.getMonth();
      const thisYear = today.getFullYear();
      const monthlyOrders = receivedOrdersArray.filter(order => {
        const orderDate = new Date(order.created_date);
        return orderDate.getMonth() === thisMonth && orderDate.getFullYear() === thisYear;
      });

      setStats({
        totalRevenue,
        factoryPurchases,
        marginProfit,
        monthlyOrders: monthlyOrders.length,
        myOrders: myPurchasesArray.length,
        receivedOrders: receivedOrdersArray.length,
        activeProducts: productsArray.filter(p => p.approved && p.stock_quantity > 0).length,
        pendingDeliveries: receivedOrdersArray.filter(o => o.status === 'awaiting_supplier_transport_decision').length,
        topProducts: [
          { name: "Cimento Portland", sales: 45, revenue: 12000 },
          { name: "Areia de Rio", sales: 32, revenue: 8500 },
          { name: "Tijolo Cerâmico", sales: 28, revenue: 6200 }
        ],
        notifications: [
          { type: "new_order", message: "Nova encomenda de Construções Silva", time: "5 min", priority: "high" },
          { type: "delivery", message: "Entrega concluída - PED-001", time: "15 min", priority: "medium" },
          { type: "stock", message: "Stock baixo: Cimento 42.5N", time: "1h", priority: "high" },
          { type: "payment", message: "Pagamento recebido - €2.500", time: "2h", priority: "low" }
        ]
      });

      setSalesData([
        { month: 'Jan', revenue: 22000, orders: 45, margin: 32 },
        { month: 'Fev', revenue: 26000, orders: 52, margin: 31 },
        { month: 'Mar', revenue: 31000, orders: 61, margin: 35 },
        { month: 'Abr', revenue: 24000, orders: 44, margin: 33 },
        { month: 'Mai', revenue: 33000, orders: 67, margin: 33 }
      ]);

      // Mock data for new finance sections
      setPaymentMethods([
        { id: 'pm_1', type: 'bank', iban: 'PT50 **** **** **** 1234', bank_name: 'Millennium BCP', isDefault: true },
        { id: 'pm_2', type: 'bank', iban: 'PT50 **** **** **** 5678', bank_name: 'Caixa Geral de Depósitos', isDefault: false },
        { id: 'pm_3', type: 'card', card_number: '**** **** **** 9012', cardholder_name: 'Fornecedor Exemplo', isDefault: false },
        { id: 'pm_4', type: 'mbway', phone: '+351 912 345 678', isDefault: false },
      ]);

      setInvoices([
        { id: 'FT2024/101', date: '2024-11-15', amount: 1250.75, status: 'Paga', pdfUrl: '/mock-invoice.pdf' },
        { id: 'FT2024/100', date: '2024-10-28', amount: 840.00, status: 'Paga', pdfUrl: '/mock-invoice.pdf' },
        { id: 'FT2024/099', date: '2024-10-12', amount: 2300.50, status: 'Pendente', pdfUrl: '/mock-invoice.pdf' },
      ]);


    } catch (error) {
      console.error("Erro ao carregar dados do fornecedor:", error);
    } finally {
      setIsLoading(false);
    }
  }, [user.id]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Consolidate add/update warehouse logic
  const handleSaveWarehouse = async () => {
    try {
      const isEditing = !!selectedWarehouse.id;
      const mockLat = selectedWarehouse.latitude || 38.7223 + (Math.random() - 0.5) * 0.1;
      const mockLng = selectedWarehouse.longitude || -9.1393 + (Math.random() - 0.5) * 0.1;

      const warehouseData = {
        ...warehouseForm,
        preferred_districts: warehouseForm.preferred_districts.split(',').map(d => d.trim()).filter(d => d !== ''),
        supplier_id: user.id,
        latitude: mockLat,
        longitude: mockLng,
        active: selectedWarehouse.active !== undefined ? selectedWarehouse.active : true // Preserve active state or default to true
      };

      let resultWarehouse;
      if (isEditing) {
        resultWarehouse = await Warehouse.update(selectedWarehouse.id, warehouseData);
        setWarehouses(prev => prev.map(w => w.id === selectedWarehouse.id ? { ...w, ...resultWarehouse } : w));
      } else {
        resultWarehouse = await Warehouse.create(warehouseData);
        setWarehouses(prev => [...prev, {
          ...resultWarehouse,
          total_products: 0, // Initial mock values
          total_stock_value: 0,
          max_delivery_radius_km: resultWarehouse.max_delivery_radius_km || 50,
          operating_hours: resultWarehouse.operating_hours || '09:00-18:00',
          lunch_break_hours: resultWarehouse.lunch_break_hours || '13:00-14:00',
          preferred_districts: resultWarehouse.preferred_districts || [],
          latitude: resultWarehouse.latitude || mockLat,
          longitude: resultWarehouse.longitude || mockLng,
        }]);
        // Kafka event for new warehouse
        try {
          await fetch('/functions/kafkaProducer', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              topic: 'armazens',
              message: {
                event: 'armazem_criado',
                warehouse_id: resultWarehouse.id,
                supplier_id: user.id
              }
            })
          });
        } catch (kafkaError) {
          console.warn("Failed to send Kafka event for new warehouse:", kafkaError);
        }
      }

      setSelectedWarehouse(null);
      setWarehouseForm({
        name: '',
        address: '',
        phone: '',
        city: '',
        operating_hours: '09:00-18:00',
        lunch_break_hours: '13:00-14:00',
        max_delivery_radius_km: 50,
        preferred_districts: ''
      });
    } catch (error) {
      console.error('Error saving warehouse:', error);
    }
  };

  const handleSaveRadius = async (radiusData) => {
    if (!selectedWarehouse) return;
    try {
      const updatedWarehouse = await Warehouse.update(selectedWarehouse.id, {
        max_delivery_radius_km: radiusData.radius,
        preferred_districts: radiusData.districts,
        latitude: radiusData.latitude,
        longitude: radiusData.longitude,
      });
      setWarehouses(prev => prev.map(w => w.id === selectedWarehouse.id ? { ...w, ...updatedWarehouse } : w));
      setSelectedWarehouse(null); // Close the edit dialog too, or just the map dialog
      setRadiusMapOpen(false);
      setWarehouseForm({
        name: '', address: '', phone: '', city: '',
        operating_hours: '09:00-18:00', lunch_break_hours: '13:00-14:00',
        max_delivery_radius_km: 50, preferred_districts: ''
      });
    } catch (error) {
      console.error('Error saving radius/districts:', error);
    }
  };


  const handleDeliveryDecision = async (orderId, accept) => {
    const status = accept ? 'accepted_by_supplier' : 'assigned_to_transporter';
    try {
      await Order.update(orderId, { status });

      // Kafka event
      try {
        await fetch('/functions/kafkaProducer', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            topic: 'entregas.status',
            message: {
              event: 'decisao_entrega',
              order_id: orderId,
              supplier_decision: accept ? "accepted" : "declined",
              new_status: status,
              timestamp: new Date().toISOString()
            }
          })
        });
      } catch (kafkaError) {
        console.warn("Failed to send Kafka event for delivery decision:", kafkaError);
      }

      fetchData();
    } catch (error) {
      console.error("Erro ao tomar decisão sobre entrega:", error);
    }
  };

  const handleAddPaymentMethod = async () => {
    // Simulate adding a payment method
    let displayInfo = {};
    if (newPaymentMethod.type === 'bank') {
      displayInfo = {
        iban: `${newPaymentMethod.iban.substring(0,4)} **** **** **** ${newPaymentMethod.iban.slice(-4)}`,
        bank_name: newPaymentMethod.bank_name
      };
    } else if (newPaymentMethod.type === 'card') {
      displayInfo = {
        card_number: `**** **** **** ${newPaymentMethod.card_number.slice(-4)}`,
        cardholder_name: newPaymentMethod.cardholder_name
      };
    } else if (newPaymentMethod.type === 'mbway') {
      displayInfo = {
        phone: newPaymentMethod.phone
      };
    }

    setPaymentMethods(prev => [...prev, { ...newPaymentMethod, ...displayInfo, id: Date.now().toString(), isDefault: false }]);
    setShowAddPaymentMethodDialog(false);
    setNewPaymentMethod({ type: 'bank', iban: '', bank_name: '', card_number: '', cardholder_name: '', phone: '' }); // Reset all fields
    alert("Método de pagamento adicionado com sucesso!");
  };

  const handleDownloadInvoice = (url) => {
    window.open(url, '_blank');
  };

  const renderOverview = () => (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Vendas (Mês)"
          value={`€${stats.totalRevenue.toLocaleString()}`}
          icon={DollarSign}
          color="green"
          description="Vendas a empresas"
        />
        <StatCard
          title="Compras às Fábricas"
          value={`€${stats.factoryPurchases.toLocaleString()}`}
          icon={Factory}
          color="blue"
          description="Investimento em stock"
        />
        <StatCard
          title="Margem de Lucro"
          value={`€${stats.marginProfit.toLocaleString()}`}
          icon={TrendingUp}
          color="purple"
          description={`${((stats.marginProfit / stats.totalRevenue) * 100).toFixed(1)}% margem`}
        />
        <StatCard
          title="Produtos Ativos"
          value={stats.activeProducts}
          icon={Package}
          color="orange"
          description="No marketplace"
        />
      </div>

      {/* Decisões de Entrega - 15 minutos para decidir */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Timer className="w-5 h-5 text-orange-500" />
            ⏰ Decisões de Entrega ({stats.pendingDeliveries})
          </CardTitle>
          <CardDescription>
            Tem <strong>15 minutos</strong> para decidir se faz a entrega com transporte próprio ou atribui a transportador
          </CardDescription>
        </CardHeader>
        <CardContent>
          {receivedOrders.filter(o => o.status === 'awaiting_supplier_transport_decision').length > 0 ?
            receivedOrders.filter(o => o.status === 'awaiting_supplier_transport_decision').map(order => (
              <div key={order.id} className="flex flex-col sm:flex-row justify-between items-start sm:items-center p-4 border rounded-lg mb-3 bg-orange-50">
                <div className="flex-1 mb-3 sm:mb-0">
                  <div className="flex items-center gap-2 mb-2">
                    <h4 className="font-semibold">Pedido #{order.order_number}</h4>
                    <Badge className="bg-orange-100 text-orange-800">
                      <Clock className="w-3 h-3 mr-1" />
                      12 min restantes
                    </Badge>
                  </div>
                  <p className="text-sm text-gray-600 mb-1">{order.delivery_address}</p>
                  <p className="text-sm font-medium text-green-600">€{order.total_amount?.toFixed(2)}</p>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => handleDeliveryDecision(order.id, true)} className="bg-green-600 hover:bg-green-700">
                    <CheckCircle className="w-4 h-4 mr-2" />
                    ✅ Aceitar (Meu Transporte)
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => handleDeliveryDecision(order.id, false)} className="border-orange-300 hover:bg-orange-50">
                    <Truck className="w-4 h-4 mr-2" />
                    🚚 Atribuir Transportador
                  </Button>
                </div>
              </div>
            )) :
            <div className="text-center py-8 text-gray-500">
              <Timer className="w-12 h-12 mx-auto mb-4 text-gray-300" />
              <p className="text-lg font-semibold">✅ Nenhuma decisão de entrega pendente</p>
              <p className="text-sm">Todas as entregas estão atribuídas</p>
            </div>
          }
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Compras vs Vendas */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5" />
              📊 Minhas Encomendas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="text-center p-4 bg-blue-50 rounded-lg">
                <div className="text-2xl font-bold text-blue-600">{stats.myOrders}</div>
                <p className="text-sm text-blue-800">🏭 Compras às Fábricas</p>
                <p className="text-xs text-blue-600">Meus pedidos de stock</p>
              </div>
              <div className="text-center p-4 bg-green-50 rounded-lg">
                <div className="text-2xl font-bold text-green-600">{stats.receivedOrders}</div>
                <p className="text-sm text-green-800">🏢 Vendas a Empresas</p>
                <p className="text-xs text-green-600">Pedidos recebidos</p>
              </div>
            </div>

            <div className="space-y-3">
              <Link to={createPageUrl("Orders")} className="block">
                <Button variant="outline" className="w-full justify-start">
                  <Eye className="w-4 h-4 mr-2" />
                  🔍 Ver Todas as Encomendas
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        {/* Top Products */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Star className="w-5 h-5" />
              🏆 Top Produtos
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {stats.topProducts.map((product, index) => (
                <div key={index} className="flex items-center justify-between p-3 border rounded-lg bg-gray-50">
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-bold ${
                      index === 0 ? 'bg-yellow-500' : index === 1 ? 'bg-gray-400' : 'bg-orange-500'
                    }`}>
                      {index + 1}
                    </div>
                    <div>
                      <p className="font-medium">{product.name}</p>
                      <p className="text-sm text-gray-500">{product.sales} vendas</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-green-600">€{product.revenue.toLocaleString()}</p>
                    <p className="text-xs text-gray-500">receita</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Notificações em Tempo Real */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="w-5 h-5" />
              🔔 Notificações Recentes
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {stats.notifications.map((notif, index) => (
                <div key={index} className={`flex items-center gap-3 p-3 border rounded-lg ${
                  notif.priority === 'high' ? 'border-red-200 bg-red-50' :
                  notif.priority === 'medium' ? 'border-yellow-200 bg-yellow-50' : 'border-gray-200 bg-gray-50'
                }`}>
                  {notif.type === 'new_order' && <ShoppingCart className="w-5 h-5 text-blue-500" />}
                  {notif.type === 'delivery' && <Truck className="w-5 h-5 text-green-500" />}
                  {notif.type === 'stock' && <AlertTriangle className="w-5 h-5 text-orange-500" />}
                  {notif.type === 'payment' && <DollarSign className="w-5 h-5 text-green-500" />}
                  <div className="flex-1">
                    <p className="text-sm font-medium">{notif.message}</p>
                    <p className="text-xs text-gray-500">há {notif.time}</p>
                  </div>
                  <Button variant="ghost" size="sm">
                    <Eye className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );

  const renderPurchases = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">🏭 Compras às Fábricas</h2>
          <p className="text-gray-600">Gerir compras e relacionamento com fabricantes</p>
        </div>
        <Button onClick={() => setShowFactoryCatalog(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Nova Compra
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Minhas Compras às Fábricas</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Fábrica</TableHead>
                  <TableHead>Produto</TableHead>
                  <TableHead>Qtd</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {factoryOrders.map(order => (
                  <TableRow key={order.id}>
                    <TableCell className="font-medium">{order.factory}</TableCell>
                    <TableCell>{order.product}</TableCell>
                    <TableCell>{order.quantity}</TableCell>
                    <TableCell>€{order.total.toLocaleString()}</TableCell>
                    <TableCell>
                      <Badge variant={
                        order.status === 'entregue' ? 'default' :
                        order.status === 'em_transporte' ? 'secondary' : 'outline'
                      }>
                        {order.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="sm">
                          <Eye className="w-4 h-4" />
                        </Button>
                        {order.invoice_url && (
                          <Button variant="ghost" size="sm">
                            <Download className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Catálogo de Fábricas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {factories.map(factory => (
                <div key={factory.id} className="border rounded-lg p-4">
                  <div className="flex justify-between items-start mb-2">
                    <h4 className="font-semibold">{factory.name}</h4>
                    <div className="flex items-center gap-1">
                      <Star className="w-4 h-4 text-yellow-400 fill-current" />
                      <span className="text-sm">{factory.rating}</span>
                    </div>
                  </div>
                  <p className="text-sm text-gray-600 mb-2">📍 {factory.location}</p>
                  <p className="text-xs text-gray-500 mb-2">
                    Produtos: {factory.products.join(', ')}
                  </p>
                  <p className="text-xs text-gray-500 mb-3">
                    🚚 Entrega: {factory.delivery_days} dias
                  </p>
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full"
                    onClick={() => setShowFactoryCatalog(true)}
                  >
                    Ver Catálogo
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );

  const renderSales = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">🏢 Vendas a Empresas</h2>
          <p className="text-gray-600">Gestão dos seus produtos no marketplace</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => setIsAddingProduct(true)}>
            <Wand2 className="w-4 h-4 mr-2" />
            Adicionar Produto com IA
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Produtos no Marketplace</CardTitle>
          <CardDescription>Gerir os produtos que estão disponíveis para venda</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {products.slice(0, 6).map(product => (
              <Card key={product.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-4">
                  <div className="flex justify-between items-start mb-2">
                    <h4 className="font-medium text-sm">{product.name}</h4>
                    <Badge variant={product.approved ? 'default' : 'secondary'}>
                      {product.approved ? '✅' : '⏳'}
                    </Badge>
                  </div>
                  <p className="text-sm text-gray-600 mb-2">€{product.price_public?.toFixed(2)}</p>
                  <p className="text-xs text-gray-500 mb-3">Stock: {product.stock_quantity} {product.unit}</p>
                  <div className="flex gap-1">
                    {/* Removed direct product edit, now managed via StockManager per warehouse */}
                    <Button size="sm" variant="outline" className="flex-1">
                      <BarChart3 className="w-3 h-3 mr-1" />
                      Stats
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {products.length > 6 && (
            <div className="text-center mt-4">
              <Button variant="outline" onClick={() => setActiveTab("armazens")}> {/* Changed to warehouse tab */}
                Ver Todos os Produtos ({products.length})
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Encomendas Recebidas</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Pedido</TableHead>
                <TableHead>Cliente</TableHead>
                <TableHead>Produto</TableHead>
                <TableHead>Valor</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {receivedOrders.slice(0, 10).map(order => (
                <TableRow key={order.id}>
                  <TableCell>#{order.order_number}</TableCell>
                  <TableCell>{order.customer_name || 'Cliente'}</TableCell>
                  <TableCell>{order.items?.[0]?.product_name || 'Produto'}</TableCell>
                  <TableCell>€{order.total_amount?.toFixed(2)}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{order.status}</Badge>
                  </TableCell>
                  <TableCell>
                    <Button variant="ghost" size="sm" onClick={() => setSelectedOrder(order)}>
                      <Eye className="w-4 h-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Sales Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Performance de Vendas</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={salesData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="revenue" fill="#3b82f6" name="Receita (€)" />
              <Bar dataKey="orders" fill="#10b981" name="Pedidos" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );

  const renderLogistics = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">🚚 Gestão de Logística</h2>
          <p className="text-gray-600">Tracking em tempo real com sistema Kafka</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => fetchData()}>
            <RefreshCcw className="w-4 h-4 mr-2" />
            Atualizar Tracking
          </Button>
          <Button onClick={() => window.open('https://transportadores-app.construpreco.pt', '_blank')}>
            <ExternalLink className="w-4 h-4 mr-2" />
            App Transportadores
          </Button>
        </div>
      </div>

      {/* Real-time Delivery Tracking */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Navigation className="w-5 h-5" />
            🔴 Tracking em Tempo Real (Kafka Stream)
          </CardTitle>
          <CardDescription>
            Sistema integrado com Apache Kafka para tracking GPS das entregas
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {deliveryTracking.map(tracking => (
              <div key={tracking.id} className="border rounded-lg p-4 bg-gradient-to-r from-blue-50 to-purple-50">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <h4 className="font-semibold">Pedido #{tracking.order}</h4>
                    <p className="text-sm text-gray-600">{tracking.customer}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <Badge className={
                      tracking.status === 'em_transporte' ? 'bg-blue-600' :
                      tracking.status === 'saiu_armazem' ? 'bg-orange-600' : 'bg-green-600'
                    }>
                      <PlayCircle className="w-3 h-3 mr-1" />
                      {tracking.status}
                    </Badge>
                    <span className="text-xs text-gray-500">
                      Kafka: {tracking.kafka_topic}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 text-sm mb-3">
                  <div>
                    <p><strong>🚗 Motorista:</strong> {tracking.driver}</p>
                    <p><strong>🚐 Veículo:</strong> {tracking.vehicle}</p>
                  </div>
                  <div>
                    <p><strong>⏰ ETA:</strong> {tracking.estimated_arrival}</p>
                    <p><strong>📍 Localização:</strong> {tracking.location}</p>
                  </div>
                </div>

                <div className="flex justify-between items-center">
                  <div className="text-xs text-gray-500">
                    Última atualização: {tracking.last_update}
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline">
                      <MapPin className="w-3 h-3 mr-1" />
                      Ver Mapa
                    </Button>
                    <Button size="sm" variant="outline">
                      <PhoneCall className="w-3 h-3 mr-1" />
                      Contactar
                    </Button>
                    <Button size="sm">
                      <Send className="w-3 h-3 mr-1" />
                      Atualizar Cliente
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 p-4 bg-gray-50 rounded-lg">
            <h4 className="font-semibold mb-2">🎛️ Controles de Logística</h4>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline">
                <Navigation className="w-4 h-4 mr-1" />
                Otimizar Rotas
              </Button>
              <Button size="sm" variant="outline">
                <Bell className="w-4 h-4 mr-1" />
                Notificar Clientes
              </Button>
              <Button size="sm" variant="outline">
                <FileText className="w-4 h-4 mr-1" />
                Gerar Relatório
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Kafka Topics Visualization */}
      <Card>
        <CardHeader>
          <CardTitle>📊 Kafka Topics Status</CardTitle>
          <CardDescription>Estado dos tópicos de streaming em tempo real</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="border rounded-lg p-4 bg-green-50">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                <h4 className="font-semibold">entregas</h4>
              </div>
              <p className="text-sm text-gray-600">Eventos de criação/cancelamento</p>
              <p className="text-xs text-green-600">✅ Active - {Math.floor(Math.random() * (1500 - 1000) + 1000)} msgs/min</p>
            </div>

            <div className="border rounded-lg p-4 bg-blue-50">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                <h4 className="font-semibold">entregas.status</h4>
              </div>
              <p className="text-sm text-gray-600">Updates de status da entrega</p>
              <p className="text-xs text-blue-600">✅ Active - {Math.floor(Math.random() * (1000 - 700) + 700)} msgs/min</p>
            </div>

            <div className="border rounded-lg p-4 bg-purple-50">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-2 h-2 bg-purple-500 rounded-full animate-pulse"></div>
                <h4 className="font-semibold">entregas.localizacao</h4>
              </div>
              <p className="text-sm text-gray-600">Posições GPS em tempo real</p>
              <p className="text-xs text-purple-600">✅ Active - {Math.floor(Math.random() * (3000 - 2000) + 2000)} msgs/min</p>
            </div>

            <div className="border rounded-lg p-4 bg-orange-50">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-2 h-2 bg-orange-500 rounded-full animate-pulse"></div>
                <h4 className="font-semibold">pagamentos</h4>
              </div>
              <p className="text-sm text-gray-600">Confirmações de pagamento</p>
              <p className="text-xs text-orange-600">✅ Active - {Math.floor(Math.random() * (600 - 300) + 300)} msgs/min</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Transport Companies Management */}
      <Card>
        <CardHeader>
          <CardTitle>Gestão de Transportadoras</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Transportadora</TableHead>
                <TableHead>Entregas</TableHead>
                <TableHead>Rating</TableHead>
                <TableHead>Custo Médio</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableCell>TransLogística</TableCell>
                <TableCell>156 entregas</TableCell>
                <TableCell>⭐ 4.8</TableCell>
                <TableCell>€15/entrega</TableCell>
                <TableCell><Badge>Ativo</Badge></TableCell>
                <TableCell>
                  <Button variant="ghost" size="sm">
                    <Settings className="w-4 h-4" />
                  </Button>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );

  const renderFinancial = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">💰 Gestão Financeira</h2>
          <p className="text-gray-600">Extrato, saldo e comissões</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline">
            <Download className="w-4 h-4 mr-2" />
            Exportar
          </Button>
          <Button>
            <Receipt className="w-4 h-4 mr-2" />
            Nova Fatura
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Resumo Financeiro</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Total Faturado (Mês)</span>
                <span className="font-semibold text-lg">€{stats.totalRevenue.toLocaleString()}</span> {/* Using totalRevenue from existing stats */}
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Comissões Marketplace</span>
                <span className="font-semibold text-lg text-red-600">- €{(stats.totalRevenue * 0.05).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span> {/* Calculate based on totalRevenue */}
              </div>
              <div className="flex justify-between items-center border-t pt-4">
                <span className="font-bold">A Receber (Estimativa)</span>
                <span className="font-bold text-xl text-green-600">€{(stats.totalRevenue * 0.95).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span> {/* Calculate based on totalRevenue */}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Payment Methods Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              Métodos de Pagamento
              <Dialog open={showAddPaymentMethodDialog} onOpenChange={setShowAddPaymentMethodDialog}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm">
                    <Plus className="w-4 h-4 mr-2" /> Adicionar
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Adicionar Método de Pagamento</DialogTitle>
                    <DialogDescription>Adicione uma conta bancária para gerir os seus pagamentos e recebimentos.</DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div>
                      <Label htmlFor="payment_type">Tipo de Método</Label>
                      <Select value={newPaymentMethod.type} onValueChange={value => setNewPaymentMethod({...newPaymentMethod, type: value, iban: '', bank_name: '', card_number: '', cardholder_name: '', phone: '' })}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="bank">Conta Bancária</SelectItem>
                          <SelectItem value="card">Cartão de Crédito</SelectItem>
                          <SelectItem value="mbway">MB Way</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    {newPaymentMethod.type === 'bank' && (
                      <>
                        <div>
                          <Label htmlFor="bank_name">Nome do Banco</Label>
                          <Input id="bank_name" placeholder="Ex: Millennium BCP" value={newPaymentMethod.bank_name} onChange={e => setNewPaymentMethod({...newPaymentMethod, bank_name: e.target.value})} />
                        </div>
                        <div>
                          <Label htmlFor="iban">IBAN</Label>
                          <Input id="iban" placeholder="PT50..." value={newPaymentMethod.iban} onChange={e => setNewPaymentMethod({...newPaymentMethod, iban: e.target.value})} />
                        </div>
                      </>
                    )}
                    {newPaymentMethod.type === 'card' && (
                      <>
                        <div>
                          <Label htmlFor="card_number">Número do Cartão</Label>
                          <Input id="card_number" placeholder="**** **** **** 1234" value={newPaymentMethod.card_number || ''} onChange={e => setNewPaymentMethod({...newPaymentMethod, card_number: e.target.value})} />
                        </div>
                        <div>
                          <Label htmlFor="cardholder_name">Nome do Portador</Label>
                          <Input id="cardholder_name" placeholder="Nome no cartão" value={newPaymentMethod.cardholder_name || ''} onChange={e => setNewPaymentMethod({...newPaymentMethod, cardholder_name: e.target.value})} />
                        </div>
                      </>
                    )}
                    {newPaymentMethod.type === 'mbway' && (
                      <div>
                        <Label htmlFor="phone">Número de Telemóvel</Label>
                        <Input id="phone" placeholder="+351 912 345 678" value={newPaymentMethod.phone || ''} onChange={e => setNewPaymentMethod({...newPaymentMethod, phone: e.target.value})} />
                      </div>
                    )}
                  </div>
                  <DialogFooter>
                    <DialogClose asChild><Button variant="outline">Cancelar</Button></DialogClose>
                    <Button onClick={handleAddPaymentMethod}>Adicionar Método</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {paymentMethods.map(method => (
                <div key={method.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center gap-3">
                    {method.type === 'bank' && <Landmark className="w-5 h-5 text-blue-500" />}
                    {method.type === 'card' && <Banknote className="w-5 h-5 text-green-500" />}
                    {method.type === 'mbway' && <Zap className="w-5 h-5 text-orange-500" />}
                    <div>
                      <p className="font-medium">
                        {method.type === 'bank' && `${method.bank_name}`}
                        {method.type === 'card' && `Cartão **** ${method.card_number?.slice(-4)}`}
                        {method.type === 'mbway' && `MB Way ${method.phone}`}
                      </p>
                      <p className="text-sm text-gray-600">
                        {method.type === 'bank' && method.iban}
                        {method.type === 'card' && 'Cartão de crédito/débito'}
                        {method.type === 'mbway' && 'Pagamentos móveis'}
                      </p>
                      {method.isDefault && <Badge variant="secondary">Padrão</Badge>}
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon"><Edit className="w-4 h-4"/></Button>
                    <Button variant="ghost" size="icon"><Trash2 className="w-4 h-4 text-red-500"/></Button>
                  </div>
                </div>
              ))}
              <div className="text-xs text-gray-500 mt-3 p-3 bg-blue-50 rounded-lg">
                💡 <strong>Dica:</strong> Pode usar estes métodos tanto para receber pagamentos dos clientes como para pagar aos seus fornecedores.
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Invoices Card */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Histórico de Faturas</CardTitle>
            <CardDescription>Consulte e descarregue as suas faturas e notas de liquidação.</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Fatura</TableHead>
                  <TableHead>Data</TableHead>
                  <TableHead>Valor</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoices.map(invoice => (
                  <TableRow key={invoice.id}>
                    <TableCell className="font-medium">{invoice.id}</TableCell>
                    <TableCell>{invoice.date}</TableCell>
                    <TableCell>€{invoice.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</TableCell>
                    <TableCell>
                      <Badge variant={invoice.status === 'Paga' ? 'default' : 'outline'}>{invoice.status}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" onClick={() => handleDownloadInvoice(invoice.pdfUrl)}>
                        <Download className="w-4 h-4 mr-2" />
                        Baixar PDF
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );

  const renderRelationship = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">💬 Relacionamento com Clientes</h2>
          <p className="text-gray-600">Chat, suporte e gestão de reclamações</p>
        </div>
        <Button>
          <MessageCircle className="w-4 h-4 mr-2" />
          Nova Conversa
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Active Chats */}
        <Card>
          <CardHeader>
            <CardTitle>Conversas Ativas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center gap-3 p-3 border rounded-lg cursor-pointer hover:bg-gray-50">
                <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center text-white font-semibold">
                  CS
                </div>
                <div className="flex-1">
                  <p className="font-medium">Construções Silva</p>
                  <p className="text-sm text-gray-500">Dúvida sobre entrega do cimento...</p>
                </div>
                <div className="text-right">
                  <div className="w-2 h-2 bg-green-500 rounded-full mb-1"></div>
                  <p className="text-xs text-gray-400">2 min</p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 border rounded-lg cursor-pointer hover:bg-gray-50">
                <div className="w-10 h-10 bg-purple-500 rounded-full flex items-center justify-center text-white font-semibold">
                  OL
                </div>
                <div className="flex-1">
                  <p className="font-medium">Obras Lisbonenses</p>
                  <p className="text-sm text-gray-500">Pedido de orçamento para areia...</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-gray-400">15 min</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Support Tickets */}
        <Card>
          <CardHeader>
            <CardTitle>Tickets de Suporte</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="border rounded-lg p-3">
                <div className="flex justify-between items-start mb-2">
                  <h4 className="font-semibold">#SUP-001</h4>
                  <Badge className="bg-orange-100 text-orange-800">Pendente</Badge>
                </div>
                <p className="text-sm text-gray-600">Produto entregue danificado - Pedido #PED-123</p>
                <p className="text-xs text-gray-400 mt-1">Cliente: João Santos</p>
              </div>

              <div className="border rounded-lg p-3">
                <div className="flex justify-between items-start mb-2">
                  <h4 className="font-semibold">#SUP-002</h4>
                  <Badge className="bg-green-100 text-green-800">Resolvido</Badge>
                </div>
                <p className="text-sm text-gray-600">Atraso na entrega - explicação necessária</p>
                <p className="text-xs text-gray-400 mt-1">Cliente: Maria Costa</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Customer Satisfaction */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Satisfação dos Clientes</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="text-center">
                <div className="text-3xl font-bold text-green-600">4.8</div>
                <p className="text-sm text-gray-500">⭐ Rating Médio</p>
              </div>
              <div className="text-center">
                <div className="text-3xl font-bold text-blue-600">94%</div>
                <p className="text-sm text-gray-500">😊 Satisfação</p>
              </div>
              <div className="text-center">
                <div className="text-3xl font-bold text-purple-600">156</div>
                <p className="text-sm text-gray-500">📝 Avaliações</p>
              </div>
              <div className="text-center">
                <div className="text-3xl font-bold text-orange-600">2.3h</div>
                <p className="text-sm text-gray-500">⏱️ Tempo Resposta</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );

  const renderReports = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">📊 Relatórios & Insights</h2>
          <p className="text-gray-600">Análises e projeções de negócio</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline">
            <Calendar className="w-4 h-4 mr-2" />
            Período
          </Button>
          <Button>
            <Download className="w-4 h-4 mr-2" />
            Exportar Tudo
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-6 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">💰 Lucro Líquido</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">€{stats.marginProfit.toLocaleString()}</div>
            <p className="text-sm text-green-600">📈 +15% vs mês anterior</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">🏆 Produtos + Vendidos</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">Cimento</div>
            <p className="text-sm text-gray-500">45 unidades este mês</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">👑 Melhor Cliente</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">Silva Ltda</div>
            <p className="text-sm text-gray-500">€12,500 em compras</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">🔮 Projeção Mensal</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">€35,000</div>
            <p className="text-sm text-gray-500">Baseado no histórico</p>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Reports */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Top Clientes por Volume</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {[
                { name: "Construções Silva", volume: 12500, orders: 8 },
                { name: "Obras Lisbonenses", volume: 9800, orders: 6 },
                { name: "Edifícios Modernos", volume: 7200, orders: 4 }
              ].map((client, index) => (
                <div key={index} className="flex justify-between items-center p-3 border rounded-lg">
                  <div>
                    <p className="font-medium">{client.name}</p>
                    <p className="text-sm text-gray-500">{client.orders} pedidos</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-green-600">€{client.volume.toLocaleString()}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Produtos com Maior Procura</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <RechartsPieChart>
                <Pie
                  data={[
                    { name: 'Cimento', value: 35, fill: COLORS[0] },
                    { name: 'Areia', value: 25, fill: COLORS[1] },
                    { name: 'Tijolo', value: 20, fill: COLORS[2] },
                    { name: 'Outros', value: 20, fill: COLORS[3] }
                  ]}
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  dataKey="value"
                  label
                >
                  {[
                    { name: 'Cimento', value: 35, fill: COLORS[0] },
                    { name: 'Areia', value: 25, fill: COLORS[1] },
                    { name: 'Tijolo', value: 20, fill: COLORS[2] },
                    { name: 'Outros', value: 20, fill: COLORS[3] }
                  ].map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip />
              </RechartsPieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Forecasting */}
      <Card>
        <CardHeader>
          <CardTitle>🤖 Projeções de Vendas (IA Predictiva)</CardTitle>
          <CardDescription>Baseado em histórico e sazonalidade</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={[
              { month: 'Jan', actual: 22000, projected: null },
              { month: 'Fev', actual: 26000, projected: null },
              { month: 'Mar', actual: 31000, projected: null },
              { month: 'Abr', actual: 34000, projected: 34000 },
              { month: 'Mai', actual: 37000, projected: 37000 },
              { month: 'Jun', actual: null, projected: 35000 }
            ]}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="actual" stroke="#10b981" name="Vendas Reais" strokeWidth={2} />
              <Line type="monotone" dataKey="projected" stroke="#ef4444" strokeDasharray="5 5" name="Projeção IA" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );

  const renderWarehouseManagement = () => (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold mb-2">📍 Os Meus Armazéns</h2>
        <p className="text-gray-600">
          Gerencie os seus pontos de stock, preços por produto e áreas de entrega.
        </p>
      </div>
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle>Lista de Armazéns ({warehouses.length})</CardTitle>
            <Button onClick={() => {
              setSelectedWarehouse({}); // Empty object for new warehouse
              setWarehouseForm({
                name: '', address: '', phone: '', city: '',
                operating_hours: '09:00-18:00', lunch_break_hours: '13:00-14:00',
                max_delivery_radius_km: 50, preferred_districts: ''
              });
            }}>
              <Plus className="w-4 h-4 mr-2" /> Adicionar Armazém
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {warehouses.length > 0 ? (
              warehouses.map((warehouse) => (
                <Card key={warehouse.id} className="flex flex-col">
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      {warehouse.name}
                      <Badge variant={warehouse.active ? "default" : "outline"}>
                        {warehouse.active ? "Ativo" : "Inativo"}
                      </Badge>
                    </CardTitle>
                    <CardDescription>{warehouse.address}, {warehouse.city}</CardDescription>
                  </CardHeader>
                  <CardContent className="flex-grow space-y-2 text-sm">
                    <div className="flex items-center gap-2"><PhoneCall className="w-4 h-4 text-gray-500" /><span>{warehouse.phone || 'N/A'}</span></div>
                    <div className="flex items-center gap-2"><Clock className="w-4 h-4 text-gray-500" /><span>{warehouse.operating_hours || 'N/A'} {warehouse.lunch_break_hours ? `(Pausa: ${warehouse.lunch_break_hours})` : ''}</span></div>
                    <div className="flex items-center gap-2"><MapPin className="w-4 h-4 text-gray-500" /><span>Raio de entrega: {warehouse.max_delivery_radius_km || 50} km</span></div>
                    <p className="text-sm text-gray-500">🗺️ Distritos Preferenciais: {(Array.isArray(warehouse.preferred_districts) ? warehouse.preferred_districts.join(', ') : warehouse.preferred_districts) || 'N/A'}</p>
                  </CardContent>
                  <div className="p-4 border-t flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setSelectedWarehouse(warehouse);
                        setWarehouseForm({
                          name: warehouse.name,
                          address: warehouse.address,
                          phone: warehouse.phone || '',
                          city: warehouse.city,
                          operating_hours: warehouse.operating_hours || '09:00-18:00',
                          lunch_break_hours: warehouse.lunch_break_hours || '13:00-14:00',
                          max_delivery_radius_km: warehouse.max_delivery_radius_km || 50,
                          preferred_districts: (warehouse.preferred_districts || []).join(',')
                        });
                      }}
                    >
                      <Edit className="w-4 h-4 mr-1" /> Editar
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setSelectedWarehouse(warehouse);
                        setRadiusMapOpen(true);
                      }}
                    >
                      <Navigation className="w-4 h-4 mr-1" /> Raio/Zonas
                    </Button>
                    <Button size="sm" onClick={() => setManagingStockForWarehouseId(warehouse.id)}>
                      <Package className="w-4 h-4 mr-1" />
                      Gerir Stock
                    </Button>
                  </div>
                </Card>
              ))
            ) : (
              <div className="text-center py-12 md:col-span-3">
                <WarehouseIcon className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-600 mb-2">Nenhum armazém configurado</h3>
                <p className="text-gray-500 mb-4">Configure o seu primeiro armazém para começar a gerir stock</p>
                <Button onClick={() => {
                  setSelectedWarehouse({});
                  setWarehouseForm({
                    name: '', address: '', phone: '', city: '',
                    operating_hours: '09:00-18:00', lunch_break_hours: '13:00-14:00',
                    max_delivery_radius_km: 50, preferred_districts: ''
                  });
                }}>
                  <Plus className="w-4 h-4 mr-2" />
                  Configurar Primeiro Armazém
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );

  const renderDisputes = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">⚖️ Gestão de Disputas</h2>
          <p className="text-gray-600">Gerir reclamações e mediação com clientes e fábricas.</p>
        </div>
        <Button>
          <Scale className="w-4 h-4 mr-2" />
          Abrir Nova Disputa
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Minhas Disputas ({disputes.length})</CardTitle>
          <CardDescription>Visualize o estado das suas disputas ativas e resolvidas.</CardDescription>
        </CardHeader>
        <CardContent>
          {disputes.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID da Disputa</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Criado em</TableHead>
                  <TableHead>Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {disputes.map(dispute => (
                  <TableRow key={dispute.id}>
                    <TableCell className="font-medium">#{dispute.id}</TableCell>
                    <TableCell>{dispute.type}</TableCell>
                    <TableCell>
                      <Badge variant={
                        dispute.status === 'open' ? 'secondary' :
                        dispute.status === 'resolved' ? 'default' : 'outline'
                      }>
                        {dispute.status}
                      </Badge>
                    </TableCell>
                    <TableCell>{new Date(dispute.created_date).toLocaleDateString()}</TableCell>
                    <TableCell>
                      <Button variant="ghost" size="sm">
                        <Eye className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="sm">
                        <MessageSquare className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <Scale className="w-12 h-12 mx-auto mb-4 text-gray-300" />
              <p className="text-lg font-semibold">Nenhuma disputa encontrada.</p>
              <p className="text-sm">Está tudo tranquilo por aqui!</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );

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
        <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
          🏪 Dashboard do Fornecedor
          {isHybrid && <Badge className="bg-purple-600">+ Transportador</Badge>}
        </h1>
        <p className="text-gray-600">O seu centro de controlo de compras, vendas e logística.</p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <div className="overflow-x-auto pb-2">
          <TabsList className="inline-flex w-max space-x-1 grid grid-cols-9">
            <TabsTrigger value="visao-geral" className="text-xs sm:text-sm whitespace-nowrap">📊 Visão Geral</TabsTrigger>
            <TabsTrigger value="encomendas" className="text-xs sm:text-sm whitespace-nowrap">🏭 Compras</TabsTrigger>
            <TabsTrigger value="produtos" className="text-xs sm:text-sm whitespace-nowrap">🏢 Vendas</TabsTrigger>
            <TabsTrigger value="logistica" className="text-xs sm:text-sm whitespace-nowrap">🚚 Logística</TabsTrigger>
            <TabsTrigger value="financeiro" className="text-xs sm:text-sm whitespace-nowrap">💰 Financeiro</TabsTrigger>
            <TabsTrigger value="relacionamento" className="text-xs sm:text-sm whitespace-nowrap">💬 Relacionamento</TabsTrigger>
            <TabsTrigger value="relatorios" className="text-xs sm:text-sm whitespace-nowrap">📊 Relatórios</TabsTrigger>
            <TabsTrigger value="armazens" className="text-xs sm:text-sm whitespace-nowrap">🏪 Armazéns</TabsTrigger>
            <TabsTrigger value="disputas" className="text-xs sm:text-sm whitespace-nowrap">⚖️ Disputas</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="visao-geral">{renderOverview()}</TabsContent>
        <TabsContent value="encomendas">{renderPurchases()}</TabsContent>
        <TabsContent value="produtos">{renderSales()}</TabsContent>
        <TabsContent value="logistica">{renderLogistics()}</TabsContent>
        <TabsContent value="financeiro">{renderFinancial()}</TabsContent>
        <TabsContent value="relacionamento">{renderRelationship()}</TabsContent>
        <TabsContent value="relatorios">{renderReports()}</TabsContent>
        <TabsContent value="armazens">{renderWarehouseManagement()}</TabsContent>
        <TabsContent value="disputas">{renderDisputes()}</TabsContent>
      </Tabs>

      {/* Add/Edit Warehouse Dialog */}
      {selectedWarehouse && !isRadiusMapOpen && (
        <Dialog open={!!selectedWarehouse && !isRadiusMapOpen} onOpenChange={() => setSelectedWarehouse(null)}>
          <DialogContent className="max-w-3xl">
            <DialogHeader>
              <DialogTitle>{selectedWarehouse.id ? 'Editar Armazém' : 'Adicionar Novo Armazém'}</DialogTitle>
              <DialogDescription>
                Preencha os detalhes do seu armazém, incluindo horários de funcionamento e informações de contacto.
              </DialogDescription>
            </DialogHeader>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-4">
              <div className="space-y-4">
                <div>
                  <Label htmlFor="name">Nome do Armazém *</Label>
                  <Input id="name" placeholder="Nome do Armazém" value={warehouseForm.name} onChange={(e) => setWarehouseForm({ ...warehouseForm, name: e.target.value })} />
                </div>
                <div>
                  <Label htmlFor="address">Morada Completa *</Label>
                  <Input id="address" placeholder="Morada Completa" value={warehouseForm.address} onChange={(e) => setWarehouseForm({ ...warehouseForm, address: e.target.value })} />
                </div>
                <div>
                  <Label htmlFor="city">Cidade *</Label>
                  <Input id="city" placeholder="Cidade" value={warehouseForm.city} onChange={(e) => setWarehouseForm({ ...warehouseForm, city: e.target.value })} />
                </div>
                <div>
                  <Label htmlFor="phone">Telefone</Label>
                  <Input id="phone" placeholder="Telefone" value={warehouseForm.phone} onChange={(e) => setWarehouseForm({ ...warehouseForm, phone: e.target.value })} />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label htmlFor="operating_hours">Horário (ex: 09:00-18:00)</Label>
                    <Input id="operating_hours" placeholder="Horário (ex: 09:00-18:00)" value={warehouseForm.operating_hours} onChange={(e) => setWarehouseForm({ ...warehouseForm, operating_hours: e.target.value })} />
                  </div>
                  <div>
                    <Label htmlFor="lunch_break_hours">Pausa Almoço (ex: 13:00-14:00)</Label>
                    <Input id="lunch_break_hours" placeholder="Pausa Almoço (ex: 13:00-14:00)" value={warehouseForm.lunch_break_hours} onChange={(e) => setWarehouseForm({ ...warehouseForm, lunch_break_hours: e.target.value })} />
                  </div>
                </div>
                <div>
                  <Label htmlFor="preferred_districts">Distritos Preferenciais (separados por vírgula)</Label>
                  <Input id="preferred_districts" placeholder="Distritos (separados por vírgula)" value={warehouseForm.preferred_districts} onChange={(e) => setWarehouseForm({ ...warehouseForm, preferred_districts: e.target.value })} />
                </div>
              </div>
              <div>
                {/* Map preview logic could go here, or only in RadiusMapSelector */}
                <p className="text-sm text-gray-500 text-center mt-4">As coordenadas do armazém serão automaticamente determinadas pelo endereço.</p>
                {selectedWarehouse.latitude && selectedWarehouse.longitude && (
                  <div className="w-full h-64 bg-gray-200 flex items-center justify-center text-gray-500 rounded">
                    Mapa aqui (apenas preview)
                    {/* Placeholder for map preview, as RadiusMapSelector is now a separate step */}
                  </div>
                )}
              </div>
            </div>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline">Cancelar</Button>
              </DialogClose>
              <Button onClick={handleSaveWarehouse}>
                <Save className="w-4 h-4 mr-2" />
                {selectedWarehouse.id ? 'Atualizar Armazém' : 'Salvar Armazém'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Radius Map Selector Dialog */}
      {isRadiusMapOpen && selectedWarehouse && (
        <Dialog open={isRadiusMapOpen} onOpenChange={setRadiusMapOpen}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden">
            <DialogHeader>
              <DialogTitle>Definir Raio de Entrega e Zonas Preferenciais</DialogTitle>
              <DialogDescription>
                Ajuste o raio de entrega e selecione os distritos/áreas onde o armazém pode operar.
              </DialogDescription>
            </DialogHeader>
            <div className="w-full h-[60vh]">
              <RadiusMapSelector
                center={{
                  lat: selectedWarehouse.latitude || 38.7223, // Default to Lisbon if not set
                  lng: selectedWarehouse.longitude || -9.1393
                }}
                radius={warehouseForm.max_delivery_radius_km}
                initialDistricts={(selectedWarehouse.preferred_districts && Array.isArray(selectedWarehouse.preferred_districts)) ? selectedWarehouse.preferred_districts.join(',') : ''}
                onRadiusChange={(newRadius) => setWarehouseForm(prev => ({ ...prev, max_delivery_radius_km: newRadius }))}
                onDistrictsChange={(newDistricts) => setWarehouseForm(prev => ({ ...prev, preferred_districts: newDistricts }))}
              />
            </div>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline">Cancelar</Button>
              </DialogClose>
              <Button onClick={() => handleSaveRadius({
                radius: warehouseForm.max_delivery_radius_km,
                districts: warehouseForm.preferred_districts.split(',').map(d => d.trim()).filter(d => d !== ''),
                latitude: selectedWarehouse.latitude, // Keep original or get from map component if it provides it
                longitude: selectedWarehouse.longitude
              })}>
                <Save className="w-4 h-4 mr-2" />
                Guardar Configurações
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Stock Manager Dialog */}
      {managingStockForWarehouseId && (
        <Dialog open={!!managingStockForWarehouseId} onOpenChange={() => setManagingStockForWarehouseId(null)}>
          <DialogContent className="max-w-6xl max-h-[90vh] overflow-hidden">
            <DialogHeader>
              <DialogTitle>Gestão de Stock e Preços</DialogTitle>
              <DialogDescription>
                Gerencie os produtos e preços específicos para o armazém selecionado.
              </DialogDescription>
            </DialogHeader>
            <div className="py-4 max-h-[calc(90vh-160px)] overflow-y-auto"> {/* Adjusted max-height */}
              <StockManager warehouseId={managingStockForWarehouseId} user={user} />
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Add Product with AI Dialog */}
      {isAddingProduct && (
        <Dialog open={isAddingProduct} onOpenChange={setIsAddingProduct}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Wand2 />
                Adicionar Novo Produto com IA
              </DialogTitle>
              <DialogDescription>
                Descreva o produto e a nossa IA irá preencher os detalhes técnicos,
                categoria e unidade por si.
              </DialogDescription>
            </DialogHeader>
            <AddProductWithAI
              onClose={() => setIsAddingProduct(false)}
              onProductCreated={() => {
                fetchData(); // Atualiza a lista de produtos
                setIsAddingProduct(false);
              }}
            />
          </DialogContent>
        </Dialog>
      )}

      {/* Factory Catalog Dialog */}
      <Dialog open={showFactoryCatalog} onOpenChange={setShowFactoryCatalog}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>🏭 Catálogo de Fábricas</DialogTitle>
          </DialogHeader>
          <div className="space-y-6">
            <div className="grid gap-4">
              {factories.map(factory => (
                <Card key={factory.id}>
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle>{factory.name}</CardTitle>
                        <CardDescription>📍 {factory.location} • 🚚 {factory.delivery_days} dias</CardDescription>
                      </div>
                      <div className="flex items-center gap-1">
                        <Star className="w-4 h-4 text-yellow-400 fill-current" />
                        <span>{factory.rating}</span>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid gap-3 md:grid-cols-3">
                      {factory.products.map((productType, idx) => (
                        <div key={idx} className="border rounded-lg p-3">
                          <h4 className="font-medium">{productType}</h4>
                          <p className="text-sm text-gray-600">A partir de €{factory[`price_${productType.toLowerCase().replace(/ /g, '_')}`] || '0.00'}</p>
                          <Button size="sm" className="w-full mt-2">
                            <Plus className="w-3 h-3 mr-1" />
                            Comprar
                          </Button>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Order Details Modal */}
      {selectedOrder && (
        <Dialog open={!!selectedOrder} onOpenChange={() => setSelectedOrder(null)}>
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Detalhes do Pedido #{selectedOrder.order_number}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Cliente</Label>
                  <p className="font-medium">{selectedOrder.customer_name || 'N/A'}</p>
                </div>
                <div>
                  <Label>Total</Label>
                  <p className="text-lg font-bold text-green-600">€{selectedOrder.total_amount?.toFixed(2)}</p>
                </div>
              </div>

              <div>
                <Label>Endereço de Entrega</Label>
                <p>{selectedOrder.delivery_address}</p>
              </div>

              <div>
                <Label>Status</Label>
                <Badge className="ml-2">{selectedOrder.status}</Badge>
              </div>

              <div className="flex gap-3 pt-4">
                <Button onClick={() => setSelectedOrder(null)}>Fechar</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
