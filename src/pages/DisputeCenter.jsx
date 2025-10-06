import React, { useState, useEffect } from 'react';
import { User, Dispute, Order } from '@/api/entities';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { 
    Shield, 
    FileText, 
    Clock, 
    CheckCircle, 
    AlertTriangle, 
    Upload,
    MessageSquare,
    Scale
} from 'lucide-react';
import { UploadFile } from '@/api/integrations';

export default function DisputeCenterPage() {
    const [currentUser, setCurrentUser] = useState(null);
    const [userOrders, setUserOrders] = useState([]);
    const [userDisputes, setUserDisputes] = useState([]);
    const [showForm, setShowForm] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [message, setMessage] = useState("");
    
    const [disputeData, setDisputeData] = useState({
        order_id: "",
        reason: "",
        description: "",
        evidence_urls: []
    });

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            try {
                const user = await User.me();
                setCurrentUser(user);
                
                // Buscar pedidos do usuário
                const orders = await Order.filter({ customer_id: user.id });
                setUserOrders(orders);
                
                // Buscar disputas do usuário
                const disputes = await Dispute.filter({ complainant_id: user.id });
                setUserDisputes(disputes);
            } catch (error) {
                // Usuário não logado
                setCurrentUser(null);
            }
        } catch (error) {
            console.error("Erro ao carregar dados:", error);
        } finally {
            setIsLoading(false);
        }
    };

    const handleFileUpload = async (file) => {
        try {
            const { file_url } = await UploadFile({ file });
            setDisputeData(prev => ({
                ...prev,
                evidence_urls: [...prev.evidence_urls, file_url]
            }));
        } catch (error) {
            console.error("Erro ao fazer upload:", error);
            setMessage("Erro ao carregar ficheiro.");
        }
    };

    const handleSubmitDispute = async (e) => {
        e.preventDefault();
        if (!currentUser) return;

        setIsSubmitting(true);
        try {
            const selectedOrder = userOrders.find(o => o.id === disputeData.order_id);
            
            await Dispute.create({
                ...disputeData,
                complainant_id: currentUser.id,
                defendant_id: selectedOrder?.supplier_id || selectedOrder?.transporter_id
            });

            setMessage("Disputa aberta com sucesso! A nossa equipa entrará em contacto em breve.");
            setShowForm(false);
            setDisputeData({
                order_id: "",
                reason: "",
                description: "",
                evidence_urls: []
            });
            
            await loadData();
        } catch (error) {
            console.error("Erro ao abrir disputa:", error);
            setMessage("Erro ao abrir disputa. Tente novamente.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const getStatusBadge = (status) => {
        const statusConfig = {
            open: { label: "Aberta", color: "bg-red-100 text-red-800" },
            under_review: { label: "Em Análise", color: "bg-yellow-100 text-yellow-800" },
            resolved: { label: "Resolvida", color: "bg-green-100 text-green-800" },
            closed: { label: "Encerrada", color: "bg-gray-100 text-gray-800" }
        };
        
        const config = statusConfig[status] || statusConfig.open;
        return <Badge className={config.color}>{config.label}</Badge>;
    };

    if (isLoading) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 py-8">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
                {/* Header */}
                <div className="text-center mb-12">
                    <div className="inline-block bg-blue-100 p-4 rounded-full mb-4">
                        <Scale className="w-12 h-12 text-blue-600" />
                    </div>
                    <h1 className="text-4xl font-bold text-gray-900 mb-4">
                        Centro de Resolução de Litígios
                    </h1>
                    <p className="text-xl text-gray-600 max-w-2xl mx-auto">
                        Sistema profissional para resolver qualquer problema de forma rápida e justa.
                    </p>
                </div>

                {message && (
                    <Alert className={`mb-6 ${message.includes('sucesso') ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}`}>
                        <AlertDescription className={message.includes('sucesso') ? 'text-green-800' : 'text-red-800'}>
                            {message}
                        </AlertDescription>
                    </Alert>
                )}

                {/* Processo de Resolução */}
                <Card className="mb-8">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Shield className="w-5 h-5 text-blue-600" />
                            Como Funciona o Nosso Processo
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                            <div className="text-center">
                                <div className="w-12 h-12 bg-blue-500 text-white rounded-full flex items-center justify-center mx-auto mb-4 font-bold">1</div>
                                <h3 className="font-semibold mb-2">Abertura</h3>
                                <p className="text-sm text-gray-600">Abra uma disputa com detalhes e evidências do problema.</p>
                            </div>
                            <div className="text-center">
                                <div className="w-12 h-12 bg-blue-500 text-white rounded-full flex items-center justify-center mx-auto mb-4 font-bold">2</div>
                                <h3 className="font-semibold mb-2">Notificação</h3>
                                <p className="text-sm text-gray-600">A outra parte é imediatamente notificada para responder.</p>
                            </div>
                            <div className="text-center">
                                <div className="w-12 h-12 bg-blue-500 text-white rounded-full flex items-center justify-center mx-auto mb-4 font-bold">3</div>
                                <h3 className="font-semibold mb-2">Mediação</h3>
                                <p className="text-sm text-gray-600">Moderador especializado medeia a situação.</p>
                            </div>
                            <div className="text-center">
                                <div className="w-12 h-12 bg-blue-500 text-white rounded-full flex items-center justify-center mx-auto mb-4 font-bold">4</div>
                                <h3 className="font-semibold mb-2">Resolução</h3>
                                <p className="text-sm text-gray-600">Solução justa implementada em 24-48h.</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {currentUser ? (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                        {/* Abrir Nova Disputa */}
                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between">
                                <CardTitle>Abrir Nova Disputa</CardTitle>
                                <Button onClick={() => setShowForm(!showForm)}>
                                    <FileText className="w-4 h-4 mr-2" />
                                    {showForm ? "Cancelar" : "Nova Disputa"}
                                </Button>
                            </CardHeader>
                            <CardContent>
                                {showForm ? (
                                    <form onSubmit={handleSubmitDispute} className="space-y-4">
                                        <div>
                                            <Label>Pedido Relacionado</Label>
                                            <Select value={disputeData.order_id} onValueChange={(value) => setDisputeData({...disputeData, order_id: value})} required>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Selecione um pedido..." />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {userOrders.map(order => (
                                                        <SelectItem key={order.id} value={order.id}>
                                                            Pedido #{order.order_number} - €{order.total_amount.toFixed(2)}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>

                                        <div>
                                            <Label>Motivo da Disputa</Label>
                                            <Select value={disputeData.reason} onValueChange={(value) => setDisputeData({...disputeData, reason: value})} required>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Selecione o motivo..." />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="product_defect">Produto com Defeito</SelectItem>
                                                    <SelectItem value="delivery_delay">Atraso na Entrega</SelectItem>
                                                    <SelectItem value="wrong_product">Produto Errado</SelectItem>
                                                    <SelectItem value="damage_in_transport">Danos no Transporte</SelectItem>
                                                    <SelectItem value="other">Outro</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>

                                        <div>
                                            <Label>Descrição Detalhada</Label>
                                            <Textarea
                                                value={disputeData.description}
                                                onChange={(e) => setDisputeData({...disputeData, description: e.target.value})}
                                                placeholder="Descreva o problema em detalhe..."
                                                rows={4}
                                                required
                                            />
                                        </div>

                                        <div>
                                            <Label>Evidências (Fotos/Documentos)</Label>
                                            <Input
                                                type="file"
                                                onChange={(e) => handleFileUpload(e.target.files[0])}
                                                accept="image/*,.pdf"
                                                className="mb-2"
                                            />
                                            {disputeData.evidence_urls.length > 0 && (
                                                <div className="text-sm text-green-600">
                                                    {disputeData.evidence_urls.length} ficheiro(s) carregado(s)
                                                </div>
                                            )}
                                        </div>

                                        <Button type="submit" disabled={isSubmitting} className="w-full">
                                            {isSubmitting ? "A abrir disputa..." : "Abrir Disputa"}
                                        </Button>
                                    </form>
                                ) : (
                                    <div className="text-center py-8">
                                        <MessageSquare className="w-16 h-16 mx-auto mb-4 text-gray-400" />
                                        <p className="text-gray-600">
                                            Tem algum problema com um pedido? Clique em "Nova Disputa" para começar.
                                        </p>
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        {/* Minhas Disputas */}
                        <Card>
                            <CardHeader>
                                <CardTitle>Minhas Disputas</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="space-y-4 max-h-96 overflow-y-auto">
                                    {userDisputes.map(dispute => (
                                        <div key={dispute.id} className="p-4 border rounded-lg">
                                            <div className="flex justify-between items-start mb-2">
                                                <p className="font-semibold">Pedido #{dispute.order_id.slice(-6)}</p>
                                                {getStatusBadge(dispute.status)}
                                            </div>
                                            <p className="text-sm text-gray-600 mb-2">{dispute.reason.replace('_', ' ')}</p>
                                            <p className="text-xs text-gray-500">
                                                Aberta em {new Date(dispute.created_date).toLocaleDateString()}
                                            </p>
                                        </div>
                                    ))}
                                    {userDisputes.length === 0 && (
                                        <p className="text-center text-gray-500 py-4">
                                            Nenhuma disputa aberta.
                                        </p>
                                    )}
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                ) : (
                    <Card>
                        <CardContent className="text-center py-12">
                            <AlertTriangle className="w-16 h-16 mx-auto mb-4 text-orange-500" />
                            <h3 className="text-xl font-semibold mb-4">Acesso Restrito</h3>
                            <p className="text-gray-600 mb-6">
                                Para abrir uma disputa, é necessário ter uma conta e ter efetuado pedidos na plataforma.
                            </p>
                            <Button className="bg-blue-600 hover:bg-blue-700">
                                Fazer Login
                            </Button>
                        </CardContent>
                    </Card>
                )}
            </div>
        </div>
    );
}