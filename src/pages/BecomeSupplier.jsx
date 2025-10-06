import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { DollarSign, Package, TrendingUp, CheckCircle, ArrowRight, ClipboardList } from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { User } from '@/api/entities';
import { Loader2 } from 'lucide-react';

export default function BecomeSupplierPage() {
    const [currentUser, setCurrentUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchUser = async () => {
            try {
                const user = await User.me();
                setCurrentUser(user);
            } catch (e) {
                // User not logged in, which is fine for this page
                setCurrentUser(null);
            } finally {
                setLoading(false);
            }
        };
        fetchUser();
    }, []);

    const benefits = [
        { icon: DollarSign, title: "Aumente as suas vendas", desc: "Aceda a milhares de profissionais e empresas em todo o país." },
        { icon: Package, title: "Gestão de Stock Simplificada", desc: "Controle os seus produtos e armazéns num único painel." },
        { icon: TrendingUp, title: "Ferramentas de Marketing", desc: "Promova os seus produtos para o público certo e aumente a visibilidade." },
        { icon: CheckCircle, title: "Logística Integrada", desc: "Use a nossa rede de transportadores ou a sua própria frota para entregas." }
    ];
    
    if (loading) {
        return <div className="flex justify-center items-center h-screen"><Loader2 className="w-8 h-8 animate-spin" /></div>;
    }

    if (currentUser && (currentUser.roles?.includes('supplier') || currentUser.roles?.includes('factory'))) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12">
                <Card className="max-w-2xl mx-auto text-center p-8 shadow-lg">
                    <CardHeader>
                        <CardTitle className="text-2xl font-bold text-gray-900 mb-4 flex items-center justify-center gap-3">
                            <ClipboardList className="w-8 h-8 text-blue-600" />
                            Já é um Fornecedor/Fábrica!
                        </CardTitle>
                        <CardDescription className="text-gray-600 text-lg">
                            Pode começar a gerir os seus produtos, armazéns e encomendas.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="bg-blue-50 border border-blue-200 p-4 rounded-lg text-left my-6">
                            <h3 className="font-bold text-blue-900 mb-2">📋 IMPORTANTE - Como Definir Preços de Produtos:</h3>
                            <p className="text-blue-800 text-sm">
                                Ao adicionar um produto, defina apenas o <strong>preço do material</strong>. O custo da entrega será calculado e adicionado separadamente no checkout do cliente, com base na distância e no veículo necessário. Isto garante transparência e preços justos.
                            </p>
                        </div>
                        <Link to={createPageUrl("Dashboard")}>
                            <Button size="lg" className="w-full">
                                Ir para o Painel de Gestão
                                <ArrowRight className="w-4 h-4 ml-2" />
                            </Button>
                        </Link>
                    </CardContent>
                </Card>
            </div>
        );
    }
    
    // Default view for non-suppliers
    return (
        <div className="min-h-screen bg-gray-50 py-12">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
                {/* Header */}
                <div className="text-center mb-16">
                    <h1 className="text-4xl lg:text-5xl font-bold text-gray-900 mb-4">
                        Venda os Seus Materiais na Construpreço
                    </h1>
                    <p className="text-xl text-gray-600 max-w-3xl mx-auto">
                        Junte-se à maior plataforma de materiais de construção e expanda o seu negócio para uma nova dimensão.
                    </p>
                </div>

                {/* Benefits */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-16">
                    {benefits.map((benefit, index) => (
                        <Card key={index} className="text-center hover:shadow-lg transition-shadow">
                            <CardContent className="p-6">
                                <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <benefit.icon className="w-6 h-6 text-blue-600" />
                                </div>
                                <h3 className="font-semibold mb-2 text-lg">{benefit.title}</h3>
                                <p className="text-sm text-gray-600">{benefit.desc}</p>
                            </CardContent>
                        </Card>
                    ))}
                </div>
                
                <div className="bg-gradient-to-r from-gray-800 to-gray-900 text-white rounded-xl p-12 text-center">
                    <h2 className="text-3xl font-bold mb-4">Pronto para Vender Mais?</h2>
                    <p className="text-gray-300 mb-8 max-w-2xl mx-auto">Complete a sua candidatura nas configurações da sua conta e comece a vender hoje mesmo. O processo é simples e rápido.</p>
                    <Link to={createPageUrl("Settings")}>
                        <Button size="lg" className="bg-blue-600 hover:bg-blue-700 text-white text-lg">
                            Completar a minha Candidatura
                        </Button>
                    </Link>
                </div>
            </div>
        </div>
    );
}