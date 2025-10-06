
import React, { useState, useEffect, useCallback } from 'react';
import { User, AffiliateCommission } from '@/api/entities';
import { GenerateImage } from '@/api/integrations';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CheckCircle, DollarSign, Share2, Users, ArrowRight, Copy, TrendingUp, Eye, Link as LinkIcon, Target, Award, BarChart3, QrCode, Download, Gift, Trophy, Star, Loader2, MessageSquare, ArrowLeft } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '@/components/ui/table';

const tierThresholds = {
    bronze: { min: 0, max: 9999, rate: 5, name: 'Bronze' },
    silver: { min: 10000, max: 29999, rate: 7, name: 'Prata' },
    gold: { min: 30000, max: 49999, rate: 10, name: 'Ouro' },
    platinum: { min: 50000, max: Infinity, rate: 12, name: 'Platina' }
};

const benefits = [
    {
      icon: DollarSign,
      title: "Comissões Escaláveis",
      description: "5% base → 7% aos €10k → 10% aos €30k → 12% aos €50k mensais"
    },
    {
      icon: Target,
      title: "Ferramentas Profissionais",
      description: "Links personalizados, banners, QR codes e materiais de marketing"
    },
    {
      icon: Award,
      title: "Ranking & Prémios",
      description: "Competição mensal com prémios para os melhores afiliados"
    },
    {
      icon: BarChart3,
      title: "Analytics Completo",
      description: "Dashboard em tempo real com todas as suas métricas"
    }
];

const affiliateAds = [
  {
    id: 1,
    title: "Campanha de Natal: Duplique Suas Comissões!",
    description: "Promoção especial para o mês de Dezembro. Ganhe o dobro da comissão em todas as vendas!",
    image: "https://images.unsplash.com/photo-1513540605929-2708f51086a4?q=80&w=1974&auto=format&fit=crop&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
    link: "#", // Replace with actual campaign link
    cta: "Saber Mais"
  },
  {
    id: 2,
    title: "Novo Produto: Integrador Premium para Construção",
    description: "Conheça o nosso novo integrador que está a revolucionar o setor. Alta demanda, altas comissões!",
    image: "https://images.unsplash.com/photo-1517404215234-a1789bc44f0b?q=80&w=2070&auto=format&fit=crop&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
    link: "#", // Replace with actual product link
    cta: "Ver Produto"
  },
  {
    id: 3,
    title: "Webinar Exclusivo para Afiliados TOP",
    description: "Participe no nosso webinar com dicas de marketing e estratégias para maximizar os seus ganhos. Vagas limitadas!",
    image: "https://images.unsplash.com/photo-1542626991-cbc4e32371cc?q=80&w=2070&auto=format&fit=crop&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
    link: "#", // Replace with actual webinar link
    cta: "Inscrever-me"
  }
];

const calculateTier = (monthlySales) => {
    for (const [key, tier] of Object.entries(tierThresholds)) {
      if (monthlySales >= tier.min && monthlySales <= tier.max) {
        return { ...tier, key };
      }
    }
    return tierThresholds.bronze;
};

const getNextTierTarget = (monthlySales) => {
    if (monthlySales < 10000) return 10000;
    if (monthlySales < 30000) return 30000;
    if (monthlySales < 50000) return 50000;
    return null;
};

export default function AffiliatesPage() {
  const [currentUser, setCurrentUser] = useState(null);
  const [customCode, setCustomCode] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [affiliateLink, setAffiliateLink] = useState('');
  const [commissions, setCommissions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [ranking, setRanking] = useState([]);
  const [currentRank, setCurrentRank] = useState(null);
  const [stats, setStats] = useState({ 
    totalEarnings: 0, 
    pendingEarnings: 0, 
    referrals: 0,
    conversions: 0,
    clickThrough: 0,
    monthlyProjection: 0,
  });
  const [currentTierDisplay, setCurrentTierDisplay] = useState('Bronze'); // New state for current tier name display
  const [nextTierGoal, setNextTierGoal] = useState(10000); // New state for next tier target display
  const [inactiveReferrals, setInactiveReferrals] = useState([]);
  const [profitability, setProfitability] = useState([]); // New state for profitability data

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const user = await User.me();
      setCurrentUser(user);
      
      if (user.is_affiliate) {
        setCustomCode(user.affiliate_code || '');
        setAffiliateLink(user.affiliate_link || '');
        
        const userCommissions = await AffiliateCommission.filter({ affiliate_id: user.id }, '-created_date');
        setCommissions(userCommissions);
        
        const currentTierInfo = calculateTier(user.monthly_sales || 0);
        
        const totalEarnings = userCommissions.filter(c => c.status === 'paid').reduce((acc, c) => acc + c.commission_amount, 0);
        const pendingEarnings = userCommissions.filter(c => ['pending', 'approved'].includes(c.status)).reduce((acc, c) => acc + c.commission_amount, 0);
        
        setStats({
          totalEarnings,
          pendingEarnings,
          referrals: [...new Set(userCommissions.map(c => c.referred_user_id))].length,
          conversions: userCommissions.filter(c => c.commission_type === 'first_purchase').length,
          clickThrough: Math.round(Math.random() * 15 + 5),
          monthlyProjection: (user.monthly_sales || 0),
        });
        setCurrentTierDisplay(currentTierInfo.name); // Set new state variable
        setNextTierGoal(getNextTierTarget(user.monthly_sales || 0)); // Set new state variable
      }
    } catch (error) {
      console.error("Erro ao carregar dados:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);
  
  useEffect(() => {
    const loadRanking = async () => {
      if (!currentUser || !currentUser.is_affiliate) return;
      try {
        const affiliates = await User.filter({ is_affiliate: true });
        const sortedAffiliates = affiliates
          .sort((a, b) => (b.monthly_sales || 0) - (a.monthly_sales || 0))
          .slice(0, 10);
        
        setRanking(sortedAffiliates);
        
        const myRank = sortedAffiliates.findIndex(a => a.id === currentUser.id) + 1;
        setCurrentRank(myRank > 0 ? myRank : null);
      } catch (error) {
        console.error("Erro ao carregar ranking:", error);
      }
    };
    loadRanking();
  }, [currentUser]);

  useEffect(() => {
    const loadInactiveReferrals = async () => {
      if (!currentUser || !currentUser.is_affiliate) return;
      try {
        // Buscar todas as comissões do afiliado
        const myCommissions = await AffiliateCommission.filter({ affiliate_id: currentUser.id });
        
        // Obter IDs únicos dos referidos
        const referredUserIds = [...new Set(myCommissions.map(c => c.referred_user_id))];
        
        // Fetch all users once, then filter locally
        const allUsers = await User.list(); 

        // Buscar dados dos utilizadores referidos
        const referredUsers = referredUserIds.map(id => allUsers.find(u => u.id === id)).filter(Boolean); // Filter out undefined if user not found
        
        // Filtrar referidos que não compraram nos últimos 60 dias
        const inactiveUsers = referredUsers.filter(user => {
          if (!user) return false;
          
          const userCommissions = myCommissions.filter(c => c.referred_user_id === user.id);
          if (userCommissions.length === 0) return false; // If no commissions, cannot determine last purchase
          
          const lastPurchase = Math.max(...userCommissions.map(c => new Date(c.created_date).getTime()));
          const daysSinceLastPurchase = (Date.now() - lastPurchase) / (1000 * 60 * 60 * 24);
          
          return daysSinceLastPurchase > 60;
        }).map(user => {
          const userCommissions = myCommissions.filter(c => c.referred_user_id === user.id);
          const lastPurchase = Math.max(...userCommissions.map(c => new Date(c.created_date).getTime()));
          
          return {
            ...user,
            lastPurchaseDate: new Date(lastPurchase),
            totalSpent: userCommissions.reduce((acc, c) => acc + (c.commission_amount / (c.commission_rate || 5) * 100), 0), // Updated calculation
            daysSinceLastPurchase: Math.floor((Date.now() - lastPurchase) / (1000 * 60 * 60 * 24))
          };
        });
        
        setInactiveReferrals(inactiveUsers);
      } catch (error) {
        console.error("Erro ao carregar referidos inativos:", error);
      }
    };
    
    if (currentUser?.is_affiliate) {
      loadInactiveReferrals();
    }
  }, [currentUser]);

  useEffect(() => {
    const loadProfitability = async () => {
        if (!currentUser || !currentUser.is_affiliate) return;
        try {
            const myCommissions = await AffiliateCommission.filter({ affiliate_id: currentUser.id });
            const referredUserIds = [...new Set(myCommissions.map(c => c.referred_user_id))];
            
            const allUsers = await User.list();
            
            const profitData = referredUserIds.map(userId => {
                const user = allUsers.find(u => u.id === userId);
                if (!user) return null;

                const userCommissions = myCommissions.filter(c => c.referred_user_id === userId);
                const totalCommission = userCommissions.reduce((acc, c) => acc + c.commission_amount, 0);
                
                return {
                    id: user.id,
                    name: user.full_name,
                    email: user.email,
                    commission: totalCommission,
                    since: new Date(user.created_date).toLocaleDateString()
                };
            }).filter(Boolean);

            setProfitability(profitData.sort((a, b) => b.commission - a.commission));
        } catch (error) {
            console.error("Erro ao carregar rentabilidade:", error);
        }
    };
    if (currentUser?.is_affiliate) {
        loadProfitability();
    }
  }, [currentUser]);

  const generateAffiliateCode = async () => {
    if (!customCode.trim()) {
      setMessage("Por favor, digite um código personalizado.");
      return;
    }

    // Validação mais flexível - permitir mais caracteres
    if (customCode.length < 3 || customCode.length > 25) {
      setMessage("O código deve ter entre 3 e 25 caracteres.");
      return;
    }

    setIsGenerating(true);
    setMessage("A gerar o seu código de afiliado personalizado...");
    
    try {
      // Verificar se o código já existe
      const existingUsers = await User.filter({ affiliate_code: customCode });
      if (existingUsers.length > 0 && existingUsers[0].id !== currentUser.id) {
        setMessage("Este código já está em uso. Escolha outro.");
        setIsGenerating(false);
        return;
      }
      
      const baseUrl = window.location.origin;
      const newAffiliateLink = `${baseUrl}${createPageUrl("Register")}?ref=${encodeURIComponent(customCode)}`;
      
      // Gerar QR Code que abre diretamente o registo
      const qrCodePrompt = `Create a clean, professional QR code image for affiliate marketing. The QR code should contain the URL: ${newAffiliateLink}. Make it high-resolution, black on white background, with the affiliate code "${customCode}" displayed prominently below in a modern font. The QR code should be easily scannable and direct users to registration.`;
      
      const { url: qrCodeUrl } = await GenerateImage({ prompt: qrCodePrompt });
      
      await User.updateMyUserData({
        is_affiliate: true,
        affiliate_code: customCode,
        affiliate_link: newAffiliateLink,
        qr_code_url: qrCodeUrl
      });

      setMessage("Código de afiliado criado com sucesso! O seu QR Code está pronto para usar.");
      await loadData();

    } catch (error) {
      console.error("Erro ao criar código de afiliado:", error);
      setMessage("Erro ao criar o código de afiliado. Tente novamente.");
    } finally {
      setIsGenerating(false);
    }
  };
  
  const handleCopy = (textToCopy) => {
    navigator.clipboard.writeText(textToCopy);
    setMessage('Copiado para a área de transferência!');
    setTimeout(() => setMessage(''), 2000);
  };

  const handleDownloadQrCode = () => {
    if (currentUser && currentUser.qr_code_url) {
        const link = document.createElement('a');
        link.href = currentUser.qr_code_url;
        link.download = `qr_code_${currentUser.affiliate_code}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setMessage('QR Code descarregado!');
        setTimeout(() => setMessage(''), 2000);
    }
  };


  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 className="w-12 h-12 text-blue-600 animate-spin" />
      </div>
    );
  }

  // Se o usuário não está logado
  if (!currentUser) {
    return (
        <div className="text-center p-20">
            <h2 className="text-2xl font-bold mb-4">Aceda ao seu painel de Afiliado</h2>
            <p className="mb-6">Faça login para ver as suas estatísticas ou para se juntar ao nosso programa.</p>
            <Button asChild>
                <Link to={createPageUrl("Home")}>Ir para Login</Link>
            </Button>
        </div>
    );
  }

  // Se o usuário está logado mas ainda não é afiliado
  if (!currentUser.is_affiliate) {
    return (
      <div className="max-w-3xl mx-auto text-center p-8 bg-white rounded-lg shadow-xl mt-10">
        <Trophy className="mx-auto w-16 h-16 text-yellow-500" />
        <h2 className="text-3xl font-bold text-gray-800 mt-4 mb-2">Torne-se um Afiliado Profissional</h2>
        <p className="text-gray-600 mb-6">Crie o seu código único e personalizado para começar a ganhar comissões.</p>
        
        <div className="bg-gray-50 p-4 rounded-lg mb-6">
          <h3 className="font-semibold mb-2">🎯 Como funciona:</h3>
          <ul className="text-sm text-gray-600 text-left space-y-1">
            <li>• Escolha o seu código personalizado (ex: JOAO2024, CONSTRUCOES-SILVA, BEMVINDO10)</li>
            <li>• Receba link único e QR Code personalizado</li>
            <li>• Ganhe 5% sobre cada venda dos seus referidos</li>
            <li>• Comissões aumentam até 12% conforme suas vendas</li>
          </ul>
        </div>

        <div className="flex w-full max-w-sm mx-auto items-center space-x-2">
          <Input 
            type="text" 
            placeholder="Escreva o seu código (ex: JOAO2024)" 
            value={customCode}
            onChange={(e) => setCustomCode(e.target.value)}
          />
          <Button onClick={generateAffiliateCode} className="bg-green-600 hover:bg-green-700 whitespace-nowrap" disabled={isGenerating}>
            {isGenerating ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
            {isGenerating ? 'A criar...' : 'Criar Código'}
          </Button>
        </div>
        
        {message && <p className="mt-4 text-sm text-red-600">{message}</p>}
      </div>
    );
  }

  // Painel de Afiliado completo
  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-block bg-gradient-to-r from-green-400 to-blue-500 p-4 rounded-full mb-4">
            <Trophy className="w-12 h-12 text-white" />
          </div>
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Painel de Afiliado
          </h1>
          <p className="text-xl text-gray-600">
            {currentUser.full_name}, bem-vindo ao seu dashboard profissional
          </p>
        </div>

        {message && (
          <Alert className={`mb-6 max-w-4xl mx-auto ${message.includes('sucesso') || message.includes('Copiado') || message.includes('descarregado') ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}`}>
            <AlertDescription className={message.includes('sucesso') || message.includes('Copiado') || message.includes('descarregado') ? 'text-green-800' : 'text-red-800'}>
              {message}
            </AlertDescription>
          </Alert>
        )}

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="bg-gradient-to-r from-green-500 to-green-600 text-white">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-green-100 text-sm font-medium">Total Ganho</p>
                  <p className="text-3xl font-bold">€{stats.totalEarnings.toFixed(2)}</p>
                </div>
                <DollarSign className="h-8 w-8 text-green-200" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-r from-blue-500 to-blue-600 text-white">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-blue-100 text-sm font-medium">Pendente</p>
                  <p className="text-3xl font-bold">€{stats.pendingEarnings.toFixed(2)}</p>
                </div>
                <Eye className="h-8 w-8 text-blue-200" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-r from-purple-500 to-purple-600 text-white">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-purple-100 text-sm font-medium">Referidos</p>
                  <p className="text-3xl font-bold">{stats.referrals}</p>
                </div>
                <Users className="h-8 w-8 text-purple-200" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-r from-orange-500 to-orange-600 text-white">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-orange-100 text-sm font-medium">Rank</p>
                  <p className="text-3xl font-bold">#{currentRank || 'N/A'}</p>
                </div>
                <Trophy className="h-8 w-8 text-orange-200" />
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="grid w-full grid-cols-6">
            <TabsTrigger value="overview">Visão Geral</TabsTrigger>
            <TabsTrigger value="tools">Ferramentas</TabsTrigger>
            <TabsTrigger value="profitability">Rentabilidade</TabsTrigger>
            <TabsTrigger value="ranking">Ranking</TabsTrigger>
            <TabsTrigger value="earnings">Ganhos</TabsTrigger>
            <TabsTrigger value="inactive">Referidos Inativos</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Star className="w-5 h-5 text-yellow-500" />
                    Nível Atual: {currentTierDisplay}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex justify-between text-sm">
                      <span>Taxa de Comissão:</span>
                      <span className="font-bold text-green-600">{tierThresholds[currentTierDisplay.toLowerCase()]?.rate}%</span>
                    </div>
                    {nextTierGoal && (
                      <div>
                        <div className="flex justify-between text-sm mb-2">
                          <span>Progresso para {tierThresholds[Object.keys(tierThresholds).find(key => tierThresholds[key].min === nextTierGoal)]?.name}:</span>
                          <span>€{(currentUser.monthly_sales || 0).toFixed(2)} / €{nextTierGoal.toFixed(2)}</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div className="bg-blue-600 h-2 rounded-full" style={{width: `${Math.min(((currentUser.monthly_sales || 0) / nextTierGoal) * 100, 100)}%`}}></div>
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Estatísticas do Mês</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span>Conversões:</span>
                      <span className="font-bold">{stats.conversions}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Taxa de Clique:</span>
                      <span className="font-bold">{stats.clickThrough}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Vendas Mensais:</span>
                      <span className="font-bold text-green-600">€{stats.monthlyProjection.toFixed(2)}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="tools" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <LinkIcon className="w-5 h-5" />
                    Seu Link de Afiliado
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex gap-2">
                      <Input value={affiliateLink} readOnly className="flex-1" />
                      <Button onClick={() => handleCopy(affiliateLink)} size="icon">
                        <Copy className="w-4 h-4" />
                      </Button>
                    </div>
                    <p className="text-sm text-gray-600">
                      Partilhe este link para ganhar comissão sobre cada venda!
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <QrCode className="w-5 h-5" />
                    QR Code Personalizado
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {currentUser.qr_code_url ? (
                    <div className="text-center space-y-4">
                      <img src={currentUser.qr_code_url} alt="QR Code" className="mx-auto max-w-48" />
                      <Button onClick={handleDownloadQrCode} className="w-full">
                        <Download className="w-4 h-4 mr-2" />
                        Descarregar QR Code
                      </Button>
                    </div>
                  ) : (
                    <p className="text-gray-600 text-center">QR Code será gerado automaticamente quando o seu código de afiliado for definido.</p>
                  )}
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Seu Código de Afiliado</CardTitle>
                <CardDescription>Pode alterar o seu código a qualquer momento. O link e QR Code serão atualizados.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex w-full max-w-md items-center space-x-2">
                  <Input 
                    type="text" 
                    placeholder="Escreva o seu código" 
                    value={customCode}
                    onChange={(e) => setCustomCode(e.target.value)}
                  />
                  <Button onClick={generateAffiliateCode} disabled={isGenerating}>
                    {isGenerating ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                    {isGenerating ? 'A guardar...' : 'Guardar Código'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="profitability" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-green-500" />
                  Rentabilidade por Cliente
                </CardTitle>
                <CardDescription>
                  Veja quais dos seus referidos geraram mais comissões para si.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Cliente</TableHead>
                      <TableHead>Membro Desde</TableHead>
                      <TableHead className="text-right">Comissão Total Gerada</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {profitability.map(p => (
                      <TableRow key={p.id}>
                        <TableCell>
                            <div className="font-medium">{p.name}</div>
                            <div className="text-sm text-muted-foreground">{p.email}</div>
                        </TableCell>
                        <TableCell>{p.since}</TableCell>
                        <TableCell className="text-right font-bold text-green-600">€{p.commission.toFixed(2)}</TableCell>
                      </TableRow>
                    ))}
                    {profitability.length === 0 && (
                      <TableRow>
                        <TableCell colSpan="3" className="text-center">Nenhum cliente gerou comissão ainda.</TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="ranking" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-yellow-500" />
                  Top 10 Afiliados
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {ranking.length > 0 ? (
                    ranking.map((affiliate, index) => (
                      <div key={affiliate.id} className={`flex items-center justify-between p-3 rounded-lg ${affiliate.id === currentUser.id ? 'bg-blue-50 border border-blue-200' : 'bg-gray-50'}`}>
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${index < 3 ? 'bg-yellow-400 text-yellow-900' : 'bg-gray-300 text-gray-700'}`}>
                            #{index + 1}
                          </div>
                          <div>
                            <p className="font-semibold">{affiliate.full_name}</p>
                            <p className="text-sm text-gray-500">
                              Nível {calculateTier(affiliate.monthly_sales || 0).name}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-bold">€{(affiliate.monthly_sales || 0).toFixed(2)}</p>
                          <p className="text-sm text-gray-500">Este mês</p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-center text-gray-500 py-4">Nenhum afiliado no ranking ainda.</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="earnings" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Histórico de Comissões</CardTitle>
              </CardHeader>
              <CardContent>
                {commissions.length > 0 ? (
                  <div className="space-y-3">
                    {commissions.slice(0, 10).map((commission) => (
                      <div key={commission.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div>
                          <p className="font-semibold">€{commission.commission_amount.toFixed(2)}</p>
                          <p className="text-sm text-gray-500">
                            {commission.commission_type === 'first_purchase' ? 'Primeira Compra' : 'Comissão'}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className={`text-sm font-medium ${commission.status === 'paid' ? 'text-green-600' : commission.status === 'pending' ? 'text-yellow-600' : 'text-blue-600'}`}>
                            {commission.status === 'paid' ? 'Pago' : commission.status === 'pending' ? 'Pendente' : 'Aprovado'}
                          </p>
                          <p className="text-xs text-gray-500">
                            {new Date(commission.created_date).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-center text-gray-500 py-8">
                    Ainda não há comissões. Comece a partilhar o seu link!
                  </p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="inactive" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MessageSquare className="w-5 h-5 text-orange-500" />
                  Referidos Inativos ({inactiveReferrals.length})
                </CardTitle>
                <CardDescription>
                  Utilizadores que trouxe mas que não compram há mais de 60 dias. Contacte-os para reativar!
                </CardDescription>
              </CardHeader>
              <CardContent>
                {inactiveReferrals.length > 0 ? (
                  <div className="space-y-4">
                    {inactiveReferrals.map(user => (
                      <div key={user.id} className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 border rounded-lg bg-orange-50">
                        <div>
                          <p className="font-semibold">{user.full_name}</p>
                          <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1 text-sm text-gray-600">
                             <a href={`mailto:${user.email}`} className="hover:underline">{user.email}</a>
                             {user.phone && <a href={`tel:${user.phone}`} className="hover:underline">{user.phone}</a>}
                          </div>
                          <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-xs text-gray-500">
                            <span>Último pedido: {user.lastPurchaseDate.toLocaleDateString()}</span>
                            <span>Há {user.daysSinceLastPurchase} dias</span>
                            <span>Total gasto: €{user.totalSpent.toFixed(2)}</span>
                          </div>
                        </div>
                        <div className="flex gap-2 mt-3 sm:mt-0">
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => window.open(`mailto:${user.email}?subject=Sentimos a sua falta no Construpreço&body=Olá ${user.full_name},%0D%0A%0D%0ANotámos que não faz compras connosco há algum tempo. Há alguma coisa que possamos melhorar?%0D%0A%0D%0ACumprimentos`, '_blank')}
                          >
                            <MessageSquare className="w-3 h-3 mr-1" />
                            Contactar
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <CheckCircle className="w-12 h-12 mx-auto mb-4 text-green-500" />
                    <p className="text-gray-600">Excelente! Todos os seus referidos estão ativos.</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
