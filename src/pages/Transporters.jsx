import React, { useState, useEffect } from 'react';
import { TransporterProfile } from '@/api/entities';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Star, Truck, MapPin, Euro, TrendingUp, Clock, ArrowRight } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';

export default function TransportersPage() {
    const [transporters, setTransporters] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchTransporters = async () => {
            try {
                // Busca perfis de transportadores que foram aprovados
                const profiles = await TransporterProfile.list();
                setTransporters(profiles);
            } catch (error) {
                console.error("Erro ao buscar transportadores:", error);
            } finally {
                setIsLoading(false);
            }
        };
        fetchTransporters();
    }, []);

    // Função para gerar rendimentos aleatórios (simulação)
    const generateEarnings = () => {
        return Math.floor(Math.random() * 2000) + 800; // Entre €800 e €2800
    };

    return (
        <div className="min-h-screen bg-gray-50 py-8">
            <div className="max-w-6xl mx-auto px-4">
                <div className="text-center mb-12">
                    <h1 className="text-4xl font-bold text-gray-900 mb-4">Nossa Rede de Transportadores</h1>
                    <p className="text-xl text-gray-600">Conheça os profissionais que garantem as suas entregas e descobra o potencial de ganhos.</p>
                </div>

                {/* Stats Section */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
                    <Card className="text-center">
                        <CardContent className="p-6">
                            <Euro className="w-12 h-12 mx-auto mb-4 text-green-600" />
                            <h3 className="text-2xl font-bold text-gray-900">€1,450</h3>
                            <p className="text-gray-600">Rendimento Médio/Mês</p>
                        </CardContent>
                    </Card>
                    <Card className="text-center">
                        <CardContent className="p-6">
                            <TrendingUp className="w-12 h-12 mx-auto mb-4 text-blue-600" />
                            <h3 className="text-2xl font-bold text-gray-900">500+</h3>
                            <p className="text-gray-600">Transportadores Ativos</p>
                        </CardContent>
                    </Card>
                    <Card className="text-center">
                        <CardContent className="p-6">
                            <Clock className="w-12 h-12 mx-auto mb-4 text-purple-600" />
                            <h3 className="text-2xl font-bold text-gray-900">95%</h3>
                            <p className="text-gray-600">Entregas no Prazo</p>
                        </CardContent>
                    </Card>
                </div>
                
                {isLoading ? (
                     <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                        {[...Array(8)].map((_, i) => (
                            <Card key={i}><CardContent className="p-4"><Skeleton className="h-48 w-full" /></CardContent></Card>
                        ))}
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                        {transporters.map(t => {
                            const monthlyEarnings = generateEarnings();
                            return (
                                <Card key={t.id} className="hover:shadow-lg transition-shadow">
                                    <CardContent className="p-6 text-center">
                                        <Avatar className="w-24 h-24 mx-auto mb-4 border-4 border-white shadow-md">
                                            <AvatarImage src={t.profile_image_url || 'https://i.pravatar.cc/150?u=' + t.id} alt={t.public_name} />
                                            <AvatarFallback>{t.public_name.charAt(0)}</AvatarFallback>
                                        </Avatar>
                                        <h3 className="font-semibold text-lg">{t.public_name}</h3>
                                        
                                        {/* País de Operação */}
                                        <div className="flex items-center justify-center gap-1 mb-2">
                                            <span className="text-2xl">🇵🇹</span>
                                            <span className="text-sm font-medium text-blue-600">Portugal</span>
                                        </div>
                                        
                                        <p className="text-sm text-gray-500 mb-3">{t.city}</p>
                                        
                                        {/* Rendimento Mensal */}
                                        <div className="bg-green-50 rounded-lg p-3 mb-4">
                                            <div className="flex items-center justify-center gap-1 mb-1">
                                                <Euro className="w-4 h-4 text-green-600" />
                                                <span className="text-lg font-bold text-green-700">€{monthlyEarnings}</span>
                                            </div>
                                            <span className="text-xs text-green-600">Rendimento/Mês</span>
                                        </div>
                                        
                                        <div className="flex justify-center items-center gap-4 text-sm text-gray-600">
                                            <div className="flex items-center gap-1">
                                                <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                                                <span>{t.average_rating?.toFixed(1) || '4.8'}</span>
                                            </div>
                                            <div className="flex items-center gap-1">
                                                <Truck className="w-4 h-4" />
                                                <span>{t.completed_deliveries || Math.floor(Math.random() * 500 + 50)} entregas</span>
                                            </div>
                                        </div>
                                        
                                        {/* Veículo */}
                                        <div className="mt-3">
                                            <Badge variant="outline" className="text-xs">
                                                {t.vehicle_summary || 'Camião com Grua'}
                                            </Badge>
                                        </div>
                                    </CardContent>
                                </Card>
                            );
                        })}
                    </div>
                )}

                {/* Call to Action Permanente */}
                <div className="sticky bottom-0 mt-16 bg-gradient-to-r from-blue-600 to-blue-700 rounded-2xl p-8 text-white text-center shadow-2xl">
                    <div className="max-w-2xl mx-auto">
                        <h2 className="text-3xl font-bold mb-4">
                            Pronto para Começar a Ganhar?
                        </h2>
                        <p className="text-xl mb-6 text-blue-100">
                            Junte-se aos nossos transportadores e ganhe até €2,500 por mês fazendo entregas na sua área.
                        </p>
                        <div className="flex flex-col sm:flex-row gap-4 justify-center">
                            <Link to={createPageUrl("BecomeTransporter")}>
                                <Button size="lg" className="bg-yellow-500 hover:bg-yellow-400 text-black font-semibold">
                                    <Truck className="w-5 h-5 mr-2" />
                                    Tornar-me Transportador
                                    <ArrowRight className="w-5 h-5 ml-2" />
                                </Button>
                            </Link>
                            <Button size="lg" variant="outline" className="bg-transparent border-white text-white hover:bg-white hover:text-blue-700">
                                Saber Mais
                            </Button>
                        </div>
                        <p className="text-sm text-blue-200 mt-4">
                            ✓ Sem custos iniciais • ✓ Horários flexíveis • ✓ Pagamentos semanais
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}