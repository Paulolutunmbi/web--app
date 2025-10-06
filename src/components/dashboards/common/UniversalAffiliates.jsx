import React, { useState, useEffect, useCallback } from "react";
import { User, AffiliateCommission } from "@/api/entities";
import { GenerateImage } from "@/api/integrations";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Share2, QrCode, Download, Copy, Gift, Trophy, TrendingUp, DollarSign, Users, 
  Star, MessageSquare, Zap, Link as LinkIcon, Facebook, Mail, Phone, Linkedin,
  CheckCircle, AlertTriangle, HandCoins, Target
} from "lucide-react";

const tierThresholds = {
  bronze: { min: 0, max: 9999, rate: 5, name: 'Bronze', color: 'text-amber-600' },
  silver: { min: 10000, max: 29999, rate: 7, name: 'Prata', color: 'text-gray-500' },
  gold: { min: 30000, max: 49999, rate: 10, name: 'Ouro', color: 'text-yellow-500' },
  platinum: { min: 50000, max: Infinity, rate: 12, name: 'Platina', color: 'text-purple-600' }
};

const calculateTier = (monthlySales) => {
  for (const [key, tier] of Object.entries(tierThresholds)) {
    if (monthlySales >= tier.min && monthlySales <= tier.max) {
      return { ...tier, key };
    }
  }
  return tierThresholds.bronze;
};

export default function UniversalAffiliates({ user }) {
  const [affiliateCode, setAffiliateCode] = useState(user.affiliate_code || '');
  const [customCode, setCustomCode] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [affiliateLink, setAffiliateLink] = useState(user.affiliate_link || '');
  const [qrCodeUrl, setQrCodeUrl] = useState(user.qr_code_url || '');
  const [commissions, setCommissions] = useState([]);
  const [stats, setStats] = useState({
    totalEarnings: 0,
    pendingEarnings: 0,
    referrals: 0,
    currentTier: 'bronze',
    monthlySales: 0
  });
  const [message, setMessage] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('bank_transfer');
  const [isLoading, setIsLoading] = useState(true);

  const currentTier = calculateTier(stats.monthlySales);
  const nextTierTarget = stats.monthlySales < 10000 ? 10000 : 
                       stats.monthlySales < 30000 ? 30000 : 
                       stats.monthlySales < 50000 ? 50000 : null;

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const userCommissions = await AffiliateCommission.filter({ affiliate_id: user.id }).catch(() => []);
      const commissionsArray = Array.isArray(userCommissions) ? userCommissions : [];
      setCommissions(commissionsArray);

      const totalEarnings = commissionsArray.filter(c => c.status === 'paid').reduce((acc, c) => acc + c.commission_amount, 0);
      const pendingEarnings = commissionsArray.filter(c => ['pending', 'approved'].includes(c.status)).reduce((acc, c) => acc + c.commission_amount, 0);
      const referrals = [...new Set(commissionsArray.map(c => c.referred_user_id))].length;
      
      setStats({
        totalEarnings,
        pendingEarnings,
        referrals,
        currentTier: currentTier.key,
        monthlySales: user.monthly_sales || 0
      });

    } catch (error) {
      console.error("Erro ao carregar dados de afiliado:", error);
    } finally {
      setIsLoading(false);
    }
  }, [user.id, currentTier.key, user.monthly_sales]);

  useEffect(() => {
    loadData();
    setAffiliateCode(user.affiliate_code || '');
    setAffiliateLink(user.affiliate_link || '');
    setQrCodeUrl(user.qr_code_url || '');
  }, [loadData, user]);

  const generateAffiliateCode = async () => {
    if (!customCode.trim()) {
      setMessage("Digite um código personalizado primeiro.");
      return;
    }

    if (customCode.length < 3 || customCode.length > 25) {
      setMessage("O código deve ter entre 3 e 25 caracteres.");
      return;
    }

    setIsGenerating(true);
    setMessage("A gerar o seu código de afiliado...");

    try {
      // Verificar se o código já existe
      const existingUsers = await User.filter({ affiliate_code: customCode });
      if (existingUsers.length > 0 && existingUsers[0].id !== user.id) {
        setMessage("Este código já está em uso. Escolha outro.");
        setIsGenerating(false);
        return;
      }

      const baseUrl = window.location.origin;
      const newAffiliateLink = `${baseUrl}${user.roles?.includes('company') ? '/empresas' : '/register'}?ref=${encodeURIComponent(customCode)}`;

      // Gerar QR Code
      const qrPrompt = `Create a professional QR code for affiliate marketing. The QR should contain: ${newAffiliateLink}. Make it high-resolution, clean design with the affiliate code "${customCode}" prominently displayed below. Professional blue and white colors.`;
      const { url: qrUrl } = await GenerateImage({ prompt: qrPrompt });

      await User.updateMyUserData({
        is_affiliate: true,
        affiliate_code: customCode,
        affiliate_link: newAffiliateLink,
        qr_code_url: qrUrl
      });

      setAffiliateCode(customCode);
      setAffiliateLink(newAffiliateLink);
      setQrCodeUrl(qrUrl);
      setMessage("Código de afiliado criado com sucesso!");
    } catch (error) {
      console.error("Erro ao criar código:", error);
      setMessage("Erro ao criar código. Tente novamente.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopy = (text, label) => {
    navigator.clipboard.writeText(text);
    setMessage(`${label} copiado!`);
    setTimeout(() => setMessage(''), 2000);
  };

  const handleShare = (platform) => {
    const text = `Descubra a melhor plataforma de materiais de construção! Use o meu código ${affiliateCode} e poupe nas suas compras.`;
    const url = affiliateLink;
    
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
    if (qrCodeUrl) {
      const link = document.createElement('a');
      link.href = qrCodeUrl;
      link.download = `qr_afiliado_${affiliateCode}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setMessage('QR Code descarregado!');
      setTimeout(() => setMessage(''), 2000);
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <span className="ml-3">A carregar dados de afiliação...</span>
      </div>
    );
  }

  // Se não é afiliado ainda, mostrar formulário de inscrição
  if (!user.is_affiliate) {
    return (
      <Card className="max-w-2xl mx-auto">
        <CardHeader className="text-center">
          <Trophy className="w-12 h-12 mx-auto text-yellow-500 mb-4" />
          <CardTitle className="text-2xl">Programa de Afiliação Construpreço</CardTitle>
          <CardDescription>
            Crie o seu código único e ganhe comissões por cada cliente que trouxer!
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="bg-blue-50 p-4 rounded-lg">
            <h3 className="font-semibold mb-2 text-blue-900">🎯 Como funciona:</h3>
            <ul className="text-sm text-blue-800 space-y-1">
              <li>• Escolha o seu código personalizado (ex: JOAO2024, CONSTRUCOES-SILVA)</li>
              <li>• Receba link único e QR Code para partilhar</li>
              <li>• Ganhe 5% de comissão sobre cada venda dos seus referidos</li>
              <li>• Comissões escaláveis: até 12% para top performers</li>
            </ul>
          </div>

          <div className="flex gap-2">
            <Input
              placeholder="Digite o seu código (ex: MINHAEMPRESA2024)"
              value={customCode}
              onChange={(e) => setCustomCode(e.target.value.toUpperCase())}
              className="flex-1"
            />
            <Button onClick={generateAffiliateCode} disabled={isGenerating}>
              {isGenerating ? 'A criar...' : 'Criar Código'}
            </Button>
          </div>

          {message && (
            <Alert className={message.includes('sucesso') ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}>
              <AlertDescription className={message.includes('sucesso') ? 'text-green-800' : 'text-red-800'}>
                {message}
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>
    );
  }

  // Interface completa de afiliado
  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold mb-2">Programa de Afiliação</h2>
        <p className="text-gray-600">Partilhe e ganhe comissões</p>
      </div>

      {message && (
        <Alert className={message.includes('copiado') || message.includes('descarregado') ? 'border-green-200 bg-green-50' : 'border-blue-200 bg-blue-50'}>
          <AlertDescription className={message.includes('copiado') || message.includes('descarregado') ? 'text-green-800' : 'text-blue-800'}>
            {message}
          </AlertDescription>
        </Alert>
      )}

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center">
              <DollarSign className="h-4 w-4 text-green-600" />
              <div className="ml-2">
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Total Ganho</p>
                <p className="text-2xl font-bold text-green-600">€{stats.totalEarnings.toFixed(2)}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center">
              <Users className="h-4 w-4 text-blue-600" />
              <div className="ml-2">
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Referidos</p>
                <p className="text-2xl font-bold text-blue-600">{stats.referrals}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center">
              <Star className={`h-4 w-4 ${currentTier.color}`} />
              <div className="ml-2">
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Nível</p>
                <p className={`text-2xl font-bold ${currentTier.color}`}>{currentTier.name}</p>
                <p className="text-xs text-gray-500">{currentTier.rate}% comissão</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center">
              <HandCoins className="h-4 w-4 text-orange-600" />
              <div className="ml-2">
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Pendente</p>
                <p className="text-2xl font-bold text-orange-600">€{stats.pendingEarnings.toFixed(2)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Código e Link */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <LinkIcon className="w-5 h-5" />
              O Meu Código de Afiliado
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="flex gap-2">
                <Input value={affiliateCode} readOnly className="font-mono" />
                <Button size="icon" onClick={() => handleCopy(affiliateCode, 'Código')}>
                  <Copy className="w-4 h-4" />
                </Button>
              </div>
            </div>

            <div>
              <label className="text-sm font-medium">Link de Partilha</label>
              <div className="flex gap-2 mt-1">
                <Input value={affiliateLink} readOnly className="text-xs" />
                <Button size="icon" onClick={() => handleCopy(affiliateLink, 'Link')}>
                  <Copy className="w-4 h-4" />
                </Button>
              </div>
            </div>

            <div className="flex gap-2">
              <Button onClick={() => handleShare('whatsapp')} size="sm" className="flex-1">
                <MessageSquare className="w-4 h-4 mr-2" />
                WhatsApp
              </Button>
              <Button onClick={() => handleShare('email')} variant="outline" size="sm" className="flex-1">
                <Mail className="w-4 h-4 mr-2" />
                Email
              </Button>
              <Button onClick={() => handleShare('linkedin')} variant="outline" size="sm" className="flex-1">
                <Linkedin className="w-4 h-4 mr-2" />
                LinkedIn
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* QR Code */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <QrCode className="w-5 h-5" />
              QR Code Personalizado
            </CardTitle>
          </CardHeader>
          <CardContent>
            {qrCodeUrl ? (
              <div className="text-center space-y-4">
                <img src={qrCodeUrl} alt="QR Code Afiliado" className="mx-auto max-w-48 border rounded-lg" />
                <Button onClick={handleDownloadQR} className="w-full">
                  <Download className="w-4 h-4 mr-2" />
                  Descarregar QR Code
                </Button>
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <QrCode className="w-12 h-12 mx-auto mb-2 text-gray-300" />
                <p>QR Code será gerado automaticamente</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Progresso do Nível */}
        {nextTierTarget && (
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="w-5 h-5" />
                Progresso para {tierThresholds[Object.keys(tierThresholds).find(key => tierThresholds[key].min === nextTierTarget)]?.name}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span>Vendas este mês: €{stats.monthlySales.toFixed(2)}</span>
                  <span>Meta: €{nextTierTarget.toFixed(2)}</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-3">
                  <div 
                    className="bg-blue-600 h-3 rounded-full transition-all duration-300" 
                    style={{width: `${Math.min((stats.monthlySales / nextTierTarget) * 100, 100)}%`}}
                  ></div>
                </div>
                <p className="text-sm text-gray-600">
                  Faltam €{Math.max(0, nextTierTarget - stats.monthlySales).toFixed(2)} para subir de nível e aumentar a comissão para {tierThresholds[Object.keys(tierThresholds).find(key => tierThresholds[key].min === nextTierTarget)]?.rate}%
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Histórico de Comissões */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Histórico de Comissões</CardTitle>
          </CardHeader>
          <CardContent>
            {commissions.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Data</TableHead>
                    <TableHead>Cliente</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Comissão</TableHead>
                    <TableHead>Estado</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {commissions.slice(0, 10).map(comm => (
                    <TableRow key={comm.id}>
                      <TableCell>{new Date(comm.created_date).toLocaleDateString()}</TableCell>
                      <TableCell>Cliente #{comm.referred_user_id.slice(-6)}</TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {comm.commission_type === 'first_purchase' ? 'Primeira Compra' : 'Recorrente'}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-bold text-green-600">€{comm.commission_amount.toFixed(2)}</TableCell>
                      <TableCell>
                        <Badge variant={
                          comm.status === 'paid' ? 'default' :
                          comm.status === 'approved' ? 'secondary' : 'destructive'
                        }>
                          {comm.status === 'paid' ? 'Pago' :
                           comm.status === 'approved' ? 'Aprovado' : 'Pendente'}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <Users className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                <p>Ainda não há comissões</p>
                <p className="text-sm">Comece a partilhar o seu código!</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Configurações de Pagamento */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Método de Pagamento</CardTitle>
            <CardDescription>Como prefere receber as suas comissões?</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="bank_transfer">Transferência Bancária</SelectItem>
                  <SelectItem value="mbway">MB Way</SelectItem>
                  <SelectItem value="store_credit">Crédito para Compras</SelectItem>
                </SelectContent>
              </Select>
              
              <p className="text-sm text-gray-600">
                💰 As comissões são processadas todo dia 15 de cada mês.
              </p>
              
              <Button className="w-full">
                Salvar Preferências de Pagamento
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}