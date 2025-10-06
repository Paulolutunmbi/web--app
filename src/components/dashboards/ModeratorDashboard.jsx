
import React, { useState, useEffect, useCallback } from "react";
import { User, Product, Vehicle, ReturnRequest, SiteContent } from "@/api/entities";
import StatCard from "./common/StatCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Users, Package, Truck, ShieldAlert, CheckCircle, X, Eye, RotateCw, FileText, Ban } from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';

export default function ModeratorDashboard({ user }) {
  const [stats, setStats] = useState({
    pendingUsers: 0,
    pendingProducts: 0,
    pendingVehicles: 0,
    pendingReturns: 0,
  });
  const [pendingUsers, setPendingUsers] = useState([]);
  const [pendingProducts, setPendingProducts] = useState([]);
  const [pendingVehicles, setPendingVehicles] = useState([]);
  const [pendingReturns, setPendingReturns] = useState([]);
  const [siteContent, setSiteContent] = useState([]);
  const [selectedContent, setSelectedContent] = useState(null);
  const [contentTitle, setContentTitle] = useState("");
  const [contentBody, setContentBody] = useState("");
  const [isSavingContent, setIsSavingContent] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [pUsers, pProducts, pVehicles, pReturns, contentData] = await Promise.all([
        User.filter({ 'approved_roles.length': { $lt: 'roles.length' } }).catch(() => []),
        Product.filter({ approved: false }).catch(() => []),
        Vehicle.filter({ approved: false }).catch(() => []),
        ReturnRequest.filter({ status: 'pending' }).catch(() => []),
        SiteContent.list().catch(() => [])
      ]);
      
      const pendingUsersList = Array.isArray(pUsers) ? pUsers : [];
      const pendingProductsList = Array.isArray(pProducts) ? pProducts : [];
      const pendingVehiclesList = Array.isArray(pVehicles) ? pVehicles : [];
      const pendingReturnsList = Array.isArray(pReturns) ? pReturns : [];

      setPendingUsers(pendingUsersList.filter(u => !u.banned));
      setPendingProducts(pendingProductsList);
      setPendingVehicles(pendingVehiclesList);
      setPendingReturns(pendingReturnsList);
      setSiteContent(Array.isArray(contentData) ? contentData : []);
      
      setStats({
        pendingUsers: pendingUsersList.filter(u => !u.banned).length,
        pendingProducts: pendingProductsList.length,
        pendingVehicles: pendingVehiclesList.length,
        pendingReturns: pendingReturnsList.length
      });
    } catch (error) {
      console.error("Erro ao buscar dados de moderação:", error);
      // Definir valores padrão em caso de erro para garantir a estabilidade
      setPendingUsers([]);
      setPendingProducts([]);
      setPendingVehicles([]);
      setPendingReturns([]);
      setSiteContent([]);
      setStats({ pendingUsers: 0, pendingProducts: 0, pendingVehicles: 0, pendingReturns: 0 });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleUserApproval = async (userToApprove, roleToApprove, approve) => {
    try {
      if (approve) {
        const updatedApprovedRoles = [...(userToApprove.approved_roles || []), roleToApprove];
        await User.update(userToApprove.id, { approved_roles: updatedApprovedRoles });
      } else {
        await User.update(userToApprove.id, { banned: true });
      }
      await fetchData();
    } catch (error) {
      console.error(`Erro ao ${approve ? 'aprovar' : 'banir'} utilizador:`, error);
    }
  };

  const handleProductApproval = async (productId, approve) => {
    try {
      if (approve) {
        await Product.update(productId, { approved: true });
      } else {
        await Product.delete(productId);
      }
      await fetchData();
    } catch (error) {
      console.error(`Erro ao ${approve ? 'aprovar' : 'rejeitar'} produto:`, error);
    }
  };

  const handleVehicleApproval = async (vehicleId, approve) => {
    try {
      if (approve) {
        await Vehicle.update(vehicleId, { approved: true });
      } else {
        await Vehicle.delete(vehicleId);
      }
      await fetchData();
    } catch (error) {
      console.error(`Erro ao ${approve ? 'aprovar' : 'rejeitar'} veículo:`, error);
    }
  };
  
  const handleReturnApproval = async (returnId, approve) => {
    try {
      await ReturnRequest.update(returnId, { status: approve ? 'approved' : 'rejected' });
      await fetchData();
    } catch (error) {
      console.error(`Erro ao ${approve ? 'aprovar' : 'rejeitar'} devolução:`, error);
    }
  };

  const roleLabels = {
    customer: 'Cliente',
    company: 'Empresa',
    supplier: 'Fornecedor',
    factory: 'Fábrica',
    transporter: 'Transportador',
    admin: 'Admin',
    moderator: 'Moderador'
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 bg-gray-50 min-h-screen">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Painel de Moderação</h1>
        <p className="text-gray-600">Gerencie aprovações e o conteúdo da plataforma para garantir a qualidade e segurança.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4 mb-8">
        <StatCard title="Utilizadores Pendentes" value={stats.pendingUsers} icon={Users} color="blue" description="A aguardar aprovação de função"/>
        <StatCard title="Produtos Pendentes" value={stats.pendingProducts} icon={Package} color="purple" description="Novos produtos para rever"/>
        <StatCard title="Veículos Pendentes" value={stats.pendingVehicles} icon={Truck} color="green" description="Novos veículos de transportadores"/>
        <StatCard title="Devoluções Pendentes" value={stats.pendingReturns} icon={RotateCw} color="orange" description="Pedidos de devolução para mediar"/>
      </div>

      <Tabs defaultValue="users" className="space-y-6">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="users">Utilizadores</TabsTrigger>
          <TabsTrigger value="products">Produtos</TabsTrigger>
          <TabsTrigger value="vehicles">Veículos</TabsTrigger>
          <TabsTrigger value="returns">Devoluções</TabsTrigger>
          <TabsTrigger value="content">Conteúdo</TabsTrigger>
        </TabsList>

        {/* User Approvals */}
        <TabsContent value="users">
          <Card>
            <CardHeader><CardTitle>Aprovação de Utilizadores ({pendingUsers.length})</CardTitle></CardHeader>
            <CardContent>
               {pendingUsers.map(u => {
                   const rolesToApprove = u.roles.filter(r => !u.approved_roles.includes(r));
                   return rolesToApprove.map(role => (
                       <div key={`${u.id}-${role}`} className="flex justify-between items-center p-3 border rounded-lg mb-2">
                         <div>
                             <p className="font-semibold">{u.full_name} ({u.email})</p>
                             <p className="text-sm text-gray-500">Pede aprovação como: <Badge variant="outline">{roleLabels[role] || role}</Badge></p>
                         </div>
                         <div className="flex gap-2">
                             <Button size="sm" onClick={() => handleUserApproval(u, role, true)}><CheckCircle className="w-4 h-4 mr-1" />Aprovar</Button>
                             <Button size="sm" variant="destructive" onClick={() => handleUserApproval(u, role, false)}><Ban className="w-4 h-4 mr-1" />Banir</Button>
                         </div>
                       </div>
                   ));
                })}
               {pendingUsers.length === 0 && <p className="text-center text-gray-500 py-4">Nenhum utilizador pendente.</p>}
            </CardContent>
          </Card>
        </TabsContent>
        
        {/* Product Approvals */}
        <TabsContent value="products">
            <Card>
                <CardHeader><CardTitle>Aprovação de Produtos ({pendingProducts.length})</CardTitle></CardHeader>
                <CardContent>
                   {pendingProducts.map(p => (
                      <div key={p.id} className="flex justify-between items-center p-3 border rounded-lg mb-2">
                        <div><p className="font-semibold">{p.name}</p><p className="text-sm text-gray-500">€{p.price_public?.toFixed(2)} - {p.category}</p></div>
                        <div className="flex gap-2">
                            <Button size="sm" onClick={() => handleProductApproval(p.id, true)}><CheckCircle className="w-4 h-4 mr-1" />Aprovar</Button>
                            <Button size="sm" variant="destructive" onClick={() => handleProductApproval(p.id, false)}><X className="w-4 h-4 mr-1" />Rejeitar</Button>
                        </div>
                      </div>
                   ))}
                   {pendingProducts.length === 0 && <p className="text-center text-gray-500 py-4">Nenhum produto pendente.</p>}
                </CardContent>
            </Card>
        </TabsContent>

        {/* Vehicle Approvals */}
        <TabsContent value="vehicles">
           <Card>
            <CardHeader><CardTitle>Aprovação de Veículos ({pendingVehicles.length})</CardTitle></CardHeader>
            <CardContent>
               {pendingVehicles.map(v => (
                  <div key={v.id} className="flex justify-between items-center p-3 border rounded-lg mb-2">
                    <div><p className="font-semibold">{v.brand} {v.model}</p><p className="text-sm text-gray-500">{v.license_plate} - {v.vehicle_type}</p></div>
                    <div className="flex gap-2">
                        <Button size="sm" onClick={() => handleVehicleApproval(v.id, true)}><CheckCircle className="w-4 h-4 mr-1" />Aprovar</Button>
                        <Button size="sm" variant="destructive" onClick={() => handleVehicleApproval(v.id, false)}><X className="w-4 h-4 mr-1" />Rejeitar</Button>
                    </div>
                  </div>
               ))}
               {pendingVehicles.length === 0 && <p className="text-center text-gray-500 py-4">Nenhum veículo pendente.</p>}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Return Requests */}
        <TabsContent value="returns">
          <Card>
            <CardHeader><CardTitle>Pedidos de Devolução ({pendingReturns.length})</CardTitle></CardHeader>
            <CardContent>
               {pendingReturns.map(r => (
                  <div key={r.id} className="flex justify-between items-center p-3 border rounded-lg mb-2">
                    <div><p className="font-semibold">Pedido #{r.order_id.slice(-6)}</p><p className="text-sm text-gray-500">Motivo: {r.reason}</p></div>
                    <div className="flex gap-2">
                        <Button size="sm" onClick={() => handleReturnApproval(r.id, true)}><CheckCircle className="w-4 h-4 mr-1" />Aceitar</Button>
                        <Button size="sm" variant="destructive" onClick={() => handleReturnApproval(r.id, false)}><X className="w-4 h-4 mr-1" />Recusar</Button>
                    </div>
                  </div>
               ))}
               {pendingReturns.length === 0 && <p className="text-center text-gray-500 py-4">Nenhuma devolução pendente.</p>}
            </CardContent>
          </Card>
        </TabsContent>
        
        {/* Content Management */}
        <TabsContent value="content">
            <Card>
                <CardHeader><CardTitle>Gestão de Conteúdo do Site</CardTitle></CardHeader>
                <CardContent>
                    <p className="text-center text-gray-500 py-8">Funcionalidade de edição de conteúdo não disponível para moderadores. Por favor, contacte um administrador.</p>
                </CardContent>
            </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
