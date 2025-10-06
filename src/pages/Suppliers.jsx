import React, { useState, useEffect } from 'react';
import { User, Product } from '@/api/entities';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Building2, Package, Star, MapPin, Verified } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

export default function SuppliersPage() {
    const [suppliers, setSuppliers] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchSuppliers = async () => {
            try {
                // Busca fornecedores aprovados
                const approvedSuppliers = await User.filter({ 
                    user_type: 'supplier',
                    approved: true 
                });
                
                // Para cada fornecedor, busca os produtos para contar
                const suppliersWithProducts = await Promise.all(
                    approvedSuppliers.map(async (supplier) => {
                        const products = await Product.filter({ 
                            supplier_id: supplier.id,
                            approved: true 
                        });
                        return {
                            ...supplier,
                            productCount: products.length
                        };
                    })
                );
                
                setSuppliers(suppliersWithProducts);
            } catch (error) {
                console.error("Erro ao buscar fornecedores:", error);
            } finally {
                setIsLoading(false);
            }
        };
        fetchSuppliers();
    }, []);

    return (
        <div className="min-h-screen bg-gray-50 py-8">
            <div className="max-w-6xl mx-auto px-4">
                <div className="text-center mb-12">
                    <h1 className="text-4xl font-bold text-gray-900 mb-4">Fornecedores de Confiança</h1>
                    <p className="text-xl text-gray-600">Conheça os fornecedores verificados da nossa plataforma.</p>
                </div>

                {/* Stats Section */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
                    <Card className="text-center">
                        <CardContent className="p-6">
                            <Verified className="w-12 h-12 mx-auto mb-4 text-green-600" />
                            <h3 className="text-2xl font-bold text-gray-900">{suppliers.length}</h3>
                            <p className="text-gray-600">Fornecedores Verificados</p>
                        </CardContent>
                    </Card>
                    <Card className="text-center">
                        <CardContent className="p-6">
                            <Package className="w-12 h-12 mx-auto mb-4 text-blue-600" />
                            <h3 className="text-2xl font-bold text-gray-900">
                                {suppliers.reduce((acc, s) => acc + s.productCount, 0)}
                            </h3>
                            <p className="text-gray-600">Produtos Disponíveis</p>
                        </CardContent>
                    </Card>
                    <Card className="text-center">
                        <CardContent className="p-6">
                            <Star className="w-12 h-12 mx-auto mb-4 text-yellow-600" />
                            <h3 className="text-2xl font-bold text-gray-900">4.8</h3>
                            <p className="text-gray-600">Avaliação Média</p>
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
                        {suppliers.map(supplier => (
                            <Card key={supplier.id} className="hover:shadow-lg transition-shadow">
                                <CardContent className="p-6 text-center">
                                    <Avatar className="w-24 h-24 mx-auto mb-4 border-4 border-white shadow-md">
                                        <AvatarImage src={supplier.logo_url || `https://avatar.vercel.sh/${supplier.company_name || supplier.full_name}`} alt={supplier.company_name || supplier.full_name} />
                                        <AvatarFallback>
                                            <Building2 className="w-8 h-8 text-gray-400" />
                                        </AvatarFallback>
                                    </Avatar>
                                    
                                    <h3 className="font-semibold text-lg mb-2">
                                        {supplier.company_name || supplier.full_name}
                                    </h3>
                                    
                                    {supplier.city && (
                                        <div className="flex items-center justify-center gap-1 mb-3">
                                            <MapPin className="w-4 h-4 text-gray-400" />
                                            <span className="text-sm text-gray-600">{supplier.city}</span>
                                        </div>
                                    )}
                                    
                                    <div className="flex justify-center items-center gap-4 text-sm text-gray-600 mb-4">
                                        <div className="flex items-center gap-1">
                                            <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                                            <span>4.8</span>
                                        </div>
                                        <div className="flex items-center gap-1">
                                            <Package className="w-4 h-4" />
                                            <span>{supplier.productCount} produtos</span>
                                        </div>
                                    </div>
                                    
                                    <Badge className="bg-green-100 text-green-800">
                                        <Verified className="w-3 h-3 mr-1" />
                                        Verificado
                                    </Badge>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                )}

                {suppliers.length === 0 && !isLoading && (
                    <div className="text-center py-12">
                        <Building2 className="w-16 h-16 mx-auto mb-4 text-gray-400" />
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">Nenhum fornecedor encontrado</h3>
                        <p className="text-gray-600">Ainda não temos fornecedores aprovados na plataforma.</p>
                    </div>
                )}
            </div>
        </div>
    );
}