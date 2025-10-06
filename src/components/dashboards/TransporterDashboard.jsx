
import React, { useState, useEffect, useCallback } from "react";
import { Order, Vehicle, User, TransporterProfile } from "@/api/entities";
import { UploadFile } from "@/api/integrations";
import StatCard from "./common/StatCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { MapPin, Truck, DollarSign, CheckCircle, Clock, Star, Navigation, Phone, AlertTriangle, PlayCircle, XCircle, Upload, FileText, Settings, TrendingUp, MessageSquare, Award, CreditCard, Shield, Plus, Trash2, Edit, Eye, Calendar, Timer, Package, User as UserIcon } from "lucide-react";
import VehicleForm from "./common/VehicleForm"; // Importar o novo formulário

export default function TransporterDashboard({ user }) {
  const [availableJobs, setAvailableJobs] = useState([]);
  const [myJobs, setMyJobs] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [profile, setProfile] = useState(null);
  const [stats, setStats] = useState({ 
    completed: 0,
    earnings: 0,
    rating: 0,
    successRate: 0,
    rankPosition: 0,
    lostEarnings: 75.50 // Added for new financial summary
  });
  
  const [bankDetails, setBankDetails] = useState({ iban: "", account_holder: "" }); // Not used in this version but kept for consistency
  const [documents, setDocuments] = useState({
    civil_liability_url: "", 
    transport_insurance_url: "", // Re-added for consistency with UI checks and handleDocumentUpload
    license_url: "", 
  });
  const [availability, setAvailability] = useState({
    monday: { active: true, start: "08:00", end: "18:00" },
    tuesday: { active: true, start: "08:00", end: "18:00" },
    wednesday: { active: true, start: "08:00", end: "18:00" },
    thursday: { active: true, start: "08:00", end: "18:00" },
    friday: { active: true, start: "08:00", end: "18:00" },
    saturday: { active: false, start: "08:00", end: "14:00" },
    sunday: { active: false, start: "08:00", end: "14:00" }
  });
  const [editingVehicle, setEditingVehicle] = useState(null); // Para controlar o formulário
  const [uploadingDoc, setUploadingDoc] = useState(null);
  const [selectedJob, setSelectedJob] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [
        availableJobsData, 
        myJobsData, 
        vehiclesData, 
        profileData
      ] = await Promise.all([
        Order.filter({ 
          status: { $in: ['assigned_to_transporter', 'awaiting_transporter_acceptance'] },
          $or: [
            { transporter_id: null },
            { transporter_id: user.id }
          ]
        }),
        Order.filter({ transporter_id: user.id }),
        Vehicle.filter({ transporter_id: user.id }),
        TransporterProfile.filter({ user_id: user.id })
      ]);

      setAvailableJobs(availableJobsData?.filter(job => 
        !job.transporter_id || job.transporter_id === user.id
      ) || []);
      setMyJobs(myJobsData || []);
      setVehicles(vehiclesData || []);
      
      let currentProfile = profileData?.[0] || null;
      if (!currentProfile) {
        // Criar perfil se não existir
        currentProfile = await TransporterProfile.create({
            user_id: user.id,
            public_name: user.company_name || user.full_name,
            profile_image_url: user.picture || ""
        });
      }
      setProfile(currentProfile);
      
      setDocuments(prev => ({
        ...prev,
        civil_liability_url: user.civil_liability_url || "",
        transport_insurance_url: user.transport_insurance_url || "", 
        license_url: user.license_url || "",
      }));


      const completedJobs = myJobsData?.filter(job => job.status === 'delivered') || [];
      const totalEarnings = completedJobs.reduce((sum, job) => sum + (job.delivery_cost || 0), 0);
      const avgRating = 4.8; // This seems to be a hardcoded placeholder
      const successRate = completedJobs.length > 0 ? 
        (completedJobs.filter(job => job.transporter_rating >= 4).length / completedJobs.length) * 100 : 100;

      setStats({
        completed: completedJobs.length,
        earnings: totalEarnings,
        rating: avgRating,
        successRate: successRate,
        rankPosition: 15, // This seems to be a hardcoded placeholder
        lostEarnings: 75.50 // Placeholder value, could be calculated based on negative feedback jobs
      });

    } catch (error) {
      console.error("Erro ao carregar dados do transportador:", error);
    } finally {
      setIsLoading(false);
    }
  }, [user.id, user.civil_liability_url, user.transport_insurance_url, user.license_url, user.company_name, user.full_name, user.picture]);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 15000); // Refresh data every 15 seconds to simulate real-time
    return () => clearInterval(interval);
  }, [fetchData]);

  const handleJobAction = async (jobId, action) => {
    try {
      const updates = {
        accept: { transporter_id: user.id, status: 'accepted_by_transporter' },
        reject: { transporter_id: null, status: 'awaiting_transporter_acceptance' }, // Volta para a pool
        start: { status: 'in_transit' },
        complete: { status: 'delivered' }
      };
      
      await Order.update(jobId, updates[action]);
      await fetchData();
    } catch (error) {
      console.error(`Erro ao ${action} trabalho:`, error);
    }
  };

  const handleDocumentUpload = async (docType, file) => {
    if (!file) return;
    setUploadingDoc(docType);
    try {
      const { file_url } = await UploadFile({ file });
      let updates = {};
      if (docType === 'license') {
        updates = { license_url: file_url };
        setDocuments(prev => ({ ...prev, license_url: file_url }));
      } else if (docType === 'civil_liability') {
        updates = { civil_liability_url: file_url };
        setDocuments(prev => ({ ...prev, civil_liability_url: file_url }));
      } else if (docType === 'transport_insurance') {
        // This is now handled per vehicle, but keeping the state and upload for consistency
        updates = { transport_insurance_url: file_url };
        setDocuments(prev => ({ ...prev, transport_insurance_url: file_url }));
      }
      
      await User.updateMyUserData(updates);
      await fetchData(); 
    } catch (error) {
      console.error("Erro ao fazer upload do documento:", error);
    } finally {
      setUploadingDoc(null);
    }
  };

  const handleVehicleSubmit = async (vehicleData) => {
    try {
        if (editingVehicle && editingVehicle.id) {
            // Atualizar
            await Vehicle.update(editingVehicle.id, vehicleData);
        } else {
            // Criar
            await Vehicle.create({ ...vehicleData, transporter_id: user.id });
        }
        setEditingVehicle(null); // Fechar formulário
        fetchData();
    } catch (error) {
        console.error("Erro ao salvar veículo:", error);
    }
  };
  
  const handleProfileSave = async (profileData) => {
    try {
        let finalProfileData = { ...profileData };
        if (profileData.new_image) {
            const { file_url } = await UploadFile({ file: profileData.new_image });
            finalProfileData.profile_image_url = file_url;
            delete finalProfileData.new_image;
        }
        await TransporterProfile.update(profile.id, finalProfileData);
        await fetchData();
    } catch (error) {
      console.error("Erro ao atualizar perfil:", error);
    }
  };

  const getJobTypeCompatibility = (job) => {
    const compatibleVehicles = vehicles.filter(vehicle => {
      if (job.delivery_details?.needs_crane && !vehicle.has_crane) return false;
      if ((job.estimated_weight_kg || 0) > vehicle.max_weight_kg) return false;
      if ((job.total_volume_m3 || 0) > vehicle.max_volume_m3) return false;
      // Check for tipper truck requirement
      if (job.delivery_details?.requires_tipper_truck && !vehicle.has_tipper_truck) return false;
      
      if (job.delivery_details?.specialization_required && vehicle.specialized_for) {
        if (!vehicle.specialized_for.includes(job.delivery_details.specialization_required)) {
          return false;
        }
      }
      return true;
    });
    return compatibleVehicles.length > 0;
  };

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
        <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
          <Truck className="w-8 h-8 text-blue-600" />
          Dashboard do Transportador
        </h1>
        <p className="text-gray-600">Gerencie as suas entregas, frota e ganhos profissionalmente.</p>
      </div>

      {!user.approved_roles?.includes('transporter') && (
        <Alert variant="destructive" className="mb-8">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            A sua conta ainda não foi aprovada como transportador. Complete os seus dados e documentos para aprovação.
          </AlertDescription>
        </Alert>
      )}

      {/* Estatísticas Principais */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4 mb-8">
        <StatCard
          title="Entregas Concluídas"
          value={stats.completed}
          icon={CheckCircle}
          color="green"
          description="Total de entregas realizadas"
        />
        <StatCard
          title="Ganhos Totais"
          value={`€${stats.earnings.toFixed(2)}`}
          icon={DollarSign}
          color="blue"
          description="Receita bruta acumulada"
        />
        <StatCard
          title="Avaliação Média"
          value={`${stats.rating} ★`}
          icon={Star}
          color="yellow"
          description={`${stats.successRate.toFixed(1)}% de sucesso`}
        />
        <StatCard
          title="Ranking"
          value={`#${stats.rankPosition}`}
          icon={Award}
          color="purple"
          description="Posição no ranking regional"
        />
      </div>

      <Tabs defaultValue="jobs" className="space-y-6">
        <TabsList className="grid w-full grid-cols-7">
          <TabsTrigger value="jobs">Entregas</TabsTrigger>
          <TabsTrigger value="fleet">Frota</TabsTrigger>
          <TabsTrigger value="profile">Perfil</TabsTrigger>
          <TabsTrigger value="financials">Financeiro</TabsTrigger>
          <TabsTrigger value="reviews">Avaliações</TabsTrigger>
          <TabsTrigger value="support">Suporte</TabsTrigger>
          <TabsTrigger value="documents">Documentos</TabsTrigger>
        </TabsList>

        {/* Tab: Entregas Disponíveis e Minhas Entregas */}
        <TabsContent value="jobs">
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Coluna de Entregas Disponíveis */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Package className="w-5 h-5" />
                  Entregas Disponíveis ({availableJobs.length})
                </CardTitle>
                <CardDescription>
                  Aceite entregas compatíveis com a sua frota. Tem 15 minutos para decidir.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4 max-h-96 overflow-y-auto">
                  {availableJobs.length > 0 ? availableJobs.map(job => {
                    const isCompatible = getJobTypeCompatibility(job);
                    
                    return (
                      <div key={job.id} className={`p-4 border rounded-lg ${isCompatible ? 'border-green-200 bg-green-50' : 'border-gray-200 bg-gray-50'}`}>
                        <div className="flex justify-between items-start mb-3">
                          <div>
                            <h4 className="font-semibold">Pedido #{job.order_number}</h4>
                            <p className="text-sm text-gray-600">
                              <MapPin className="w-4 h-4 inline mr-1" />
                              {job.delivery_address}
                            </p>
                          </div>
                          <div className="text-right">
                            <div className="text-lg font-bold text-green-600">
                              €{job.delivery_cost?.toFixed(2) || '25.00'}
                            </div>
                          </div>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-4 text-sm text-gray-600 mb-3">
                          <div>📏 {job.distance_km || 'N/A'} km</div>
                          <div>⚖️ {job.estimated_weight_kg || 'N/A'} kg</div>
                          <div>📦 {job.total_volume_m3 || 'N/A'} m³</div>
                          <div>⏰ 2h para entrega</div>
                        </div>

                        {job.delivery_details && (
                          <div className="flex gap-2 mb-3 flex-wrap">
                            {job.delivery_details.needs_crane && (
                              <Badge className="bg-orange-100 text-orange-800">Precisa Grua</Badge>
                            )}
                            {job.delivery_details.needs_helpers > 0 && (
                              <Badge className="bg-blue-100 text-blue-800">
                                {job.delivery_details.needs_helpers} Ajudante(s)
                              </Badge>
                            )}
                            {!job.delivery_details.truck_accessible && (
                              <Badge className="bg-red-100 text-red-800">Só Carrinha</Badge>
                            )}
                            {job.delivery_details.specialization_required && (
                                <Badge className="bg-purple-100 text-purple-800">
                                    Especialidade: {job.delivery_details.specialization_required}
                                </Badge>
                            )}
                            {job.delivery_details.requires_tipper_truck && (
                              <Badge className="bg-yellow-100 text-yellow-800">Precisa Báscula</Badge>
                            )}
                          </div>
                        )}

                        <div className="flex gap-2">
                          {isCompatible ? (
                            <>
                              <Button 
                                size="sm" 
                                onClick={() => handleJobAction(job.id, 'accept')}
                                className="bg-green-600 hover:bg-green-700"
                              >
                                <CheckCircle className="w-4 h-4 mr-2" />
                                Aceitar
                              </Button>
                              <Button 
                                size="sm" 
                                variant="outline" 
                                onClick={() => setSelectedJob(job)}
                              >
                                <Eye className="w-4 h-4 mr-2" />
                                Detalhes
                              </Button>
                            </>
                          ) : (
                            <Button size="sm" disabled variant="outline">
                              Veículo Incompatível
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  }) : (
                    <div className="text-center py-8 text-gray-500">
                      <Package className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                      <p>Nenhuma entrega disponível no momento.</p>
                      <p className="text-sm">Volte em breve para novas oportunidades!</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Coluna de Minhas Entregas e Disponibilidade */}
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Navigation className="w-5 h-5" />
                    Minhas Entregas ({myJobs.filter(job => ['accepted_by_transporter', 'in_transit'].includes(job.status)).length})
                  </CardTitle>
                  <CardDescription>
                    Entregas aceites e em progresso.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4 max-h-64 overflow-y-auto">
                    {myJobs.filter(job => ['accepted_by_transporter', 'in_transit'].includes(job.status)).map(job => (
                      <div key={job.id} className="p-4 border rounded-lg bg-blue-50 border-blue-200">
                        <div className="flex justify-between items-start mb-3">
                          <div>
                            <h4 className="font-semibold">Pedido #{job.order_number}</h4>
                            <p className="text-sm text-gray-600">
                              <MapPin className="w-4 h-4 inline mr-1" />
                              {job.delivery_address}
                            </p>
                            <Badge className={
                              job.status === 'accepted_by_transporter' ? 'bg-orange-100 text-orange-800' :
                              job.status === 'in_transit' ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-800'
                            }>
                              {job.status.replace('_', ' ')}
                            </Badge>
                          </div>
                          <div className="text-lg font-bold text-green-600">
                            €{job.delivery_cost?.toFixed(2)}
                          </div>
                        </div>
                        
                        <div className="flex gap-2">
                          {job.status === 'accepted_by_transporter' && (
                            <Button size="sm" onClick={() => handleJobAction(job.id, 'start')}>
                              <PlayCircle className="w-4 h-4 mr-2" />
                              Iniciar Transporte
                            </Button>
                          )}
                          {job.status === 'in_transit' && (
                            <Button size="sm" onClick={() => handleJobAction(job.id, 'complete')}>
                              <CheckCircle className="w-4 h-4 mr-2" />
                              Concluir Entrega
                            </Button>
                          )}
                          <Button size="sm" variant="outline">
                            <Navigation className="w-4 h-4 mr-2" />
                            Navegar
                          </Button>
                        </div>
                      </div>
                    ))}
                    
                    {myJobs.filter(job => ['accepted_by_transporter', 'in_transit'].includes(job.status)).length === 0 && (
                      <div className="text-center py-8 text-gray-500">
                        <Navigation className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                        <p>Nenhuma entrega em curso.</p>
                        <p className="text-sm">Aceite entregas da lista ao lado!</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Horários de Disponibilidade */}
              <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <Calendar className="w-5 h-5" />
                      Disponibilidade Semanal
                    </CardTitle>
                    <CardDescription className="text-sm">Quando pretende fazer entregas?</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="space-y-3">
                      {Object.entries(availability).map(([day, schedule]) => (
                        <div key={day} className="flex items-center justify-between text-sm">
                          <div className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={schedule.active}
                              id={`check-${day}`}
                              onChange={(e) => setAvailability(prev => ({
                                ...prev,
                                [day]: { ...prev[day], active: e.target.checked }
                              }))}
                              className="form-checkbox h-4 w-4 rounded text-blue-600 focus:ring-blue-500"
                            />
                            <label htmlFor={`check-${day}`} className="font-medium capitalize">{day}</label>
                          </div>
                          {schedule.active && (
                            <div className="flex items-center gap-1">
                              <Input
                                type="time"
                                value={schedule.start}
                                onChange={(e) => setAvailability(prev => ({
                                  ...prev,
                                  [day]: { ...prev[day], start: e.target.value }
                                }))}
                                className="text-xs h-8 w-24"
                              />
                              <span>-</span>
                              <Input
                                type="time"
                                value={schedule.end}
                                onChange={(e) => setAvailability(prev => ({
                                  ...prev,
                                  [day]: { ...prev[day], end: e.target.value }
                                }))}
                                className="text-xs h-8 w-24"
                              />
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                    <Button className="mt-4 w-full">
                      <Settings className="w-4 h-4 mr-2" />
                      Salvar Horários
                    </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        {/* Tab: Gestão de Frota */}
        <TabsContent value="fleet">
            <Card>
                <CardHeader>
                  <div className="flex justify-between items-center">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        <Truck className="w-5 h-5" />
                        Gestão de Frota ({vehicles.length} veículos)
                      </CardTitle>
                      <CardDescription>
                        Adicione e configure os seus veículos e respetivos preços.
                      </CardDescription>
                    </div>
                    <Button onClick={() => setEditingVehicle({})}>
                      <Plus className="w-4 h-4 mr-2" />
                      Adicionar Veículo
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  {editingVehicle && (
                    <VehicleForm
                        initialVehicle={editingVehicle}
                        onSubmit={handleVehicleSubmit}
                        onCancel={() => setEditingVehicle(null)}
                    />
                  )}
                  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 mt-6">
                    {vehicles.map(vehicle => (
                      <Card key={vehicle.id} className="border-l-4 border-l-blue-500">
                        <CardContent className="p-4">
                          <div className="flex justify-between items-start mb-3">
                            <div>
                              <h4 className="font-semibold">{vehicle.brand} {vehicle.model}</h4>
                              <p className="text-sm text-gray-600">{vehicle.license_plate}</p>
                            </div>
                            <Badge variant={vehicle.approved ? 'default' : 'outline'}>
                              {vehicle.approved ? 'Aprovado' : 'Pendente'}
                            </Badge>
                          </div>
                          
                          <div className="grid grid-cols-2 gap-2 text-sm text-gray-600 mb-3">
                            <div>🚛 {vehicle.vehicle_type}</div>
                            <div>⚖️ {vehicle.max_weight_kg}kg</div>
                            <div>📦 {vehicle.max_volume_m3}m³</div>
                            <div>🔧 {vehicle.has_crane ? 'Com grua' : 'Sem grua'}</div>
                            {vehicle.has_crane && (
                              <Badge className="bg-orange-100 text-orange-800">
                                Grua
                              </Badge>
                            )}
                            {vehicle.has_tipper_truck && (
                              <Badge className="bg-yellow-100 text-yellow-800">Báscula</Badge>
                            )}
                            {vehicle.pricing_model && (
                              <Badge className="bg-purple-100 text-purple-800">
                                Preço: {vehicle.pricing_model.replace('_', ' ')}
                              </Badge>
                            )}
                          </div>

                          <div className="flex gap-2">
                            <Button size="sm" variant="outline" onClick={() => setEditingVehicle(vehicle)}>
                              <Edit className="w-4 h-4 mr-2" />
                              Editar
                            </Button>
                            <Button size="sm" variant="outline">
                              <Trash2 className="w-4 h-4 mr-2 text-red-500" />
                              Remover
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                    
                    {vehicles.length === 0 && !editingVehicle && (
                      <div className="col-span-full text-center py-12 text-gray-500">
                        <Truck className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                        <p className="text-lg font-semibold">Nenhum veículo registado</p>
                        <p>Adicione o seu primeiro veículo para começar a receber entregas!</p>
                      </div>
                    )}
                  </div>
                </CardContent>
            </Card>
        </TabsContent>
        
        {/* Tab: Perfil */}
        <TabsContent value="profile">
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <UserIcon className="w-5 h-5" />
                        Perfil Público
                    </CardTitle>
                    <CardDescription>Como os outros o verão na plataforma.</CardDescription>
                </CardHeader>
                <CardContent>
                    {profile && <ProfileForm initialProfile={profile} onSave={handleProfileSave} />}
                </CardContent>
            </Card>
        </TabsContent>

        {/* Tab: Financeiro (Simplificado) */}
        <TabsContent value="financials">
          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CreditCard className="w-5 h-5" />
                  Histórico de Ganhos
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Data</TableHead>
                      <TableHead>Pedido</TableHead>
                      <TableHead>Veículo</TableHead>
                      <TableHead>Distância</TableHead>
                      <TableHead>Valor Recebido</TableHead>
                      <TableHead>Estado</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {myJobs.filter(job => job.status === 'delivered').slice(0, 10).map(job => {
                      const netAmount = (job.delivery_cost || 0); // Removed commission calculation
                      return (
                        <TableRow key={job.id}>
                          <TableCell>{new Date(job.created_date).toLocaleDateString()}</TableCell>
                          <TableCell>#{job.order_number}</TableCell>
                          <TableCell>
                            {vehicles.find(v => v.id === job.vehicle_id)?.license_plate || 'N/A'}
                          </TableCell>
                          <TableCell>{job.distance_km || 'N/A'} km</TableCell>
                          <TableCell className="font-semibold text-green-600">€{netAmount.toFixed(2)}</TableCell>
                          <TableCell>
                            <Badge className="bg-green-100 text-green-800">Pago</Badge>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                    {myJobs.filter(job => job.status === 'delivered').length === 0 && (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-4 text-gray-500">
                          Nenhum ganho registado ainda.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Resumo Financeiro</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between">
                  <span className="text-gray-600">Ganhos Brutos (Mês)</span>
                  <span className="font-semibold">€{stats.earnings.toFixed(2)}</span>
                </div>
                 <div className="flex justify-between">
                  <span className="text-gray-600">Ganhos perdidos (feedback negativo)</span>
                  <span className="text-red-600">- €{stats.lostEarnings.toFixed(2)}</span>
                </div>
                <div className="flex justify-between border-t pt-2 text-lg">
                  <span className="font-semibold">Líquido a Receber</span>
                  <span className="font-bold text-green-600">€{stats.earnings.toFixed(2)}</span>
                </div>
                
                <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg">
                  <h4 className="font-semibold text-green-900">🎯 Meta Mensal</h4>
                  <p className="text-sm text-green-700">
                    Objetivo: €500/mês<br />
                    <strong>Faltam: €{(500 - stats.earnings).toFixed(2)} ({((stats.earnings / 500) * 100).toFixed(0)}%)</strong>
                  </p>
                  <Progress value={(stats.earnings / 500) * 100} className="mt-2" />
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Tab: Avaliações */}
        <TabsContent value="reviews">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Star className="w-5 h-5" />
                Avaliações dos Clientes
              </CardTitle>
              <CardDescription>
                Veja o feedback dos clientes sobre as suas entregas.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4">
                {myJobs.filter(job => job.transporter_rating && job.transporter_review_comment).map(job => (
                  <div key={job.id} className="p-4 border rounded-lg">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <h4 className="font-semibold">Pedido #{job.order_number}</h4>
                        <p className="text-sm text-gray-600">
                          {new Date(job.created_date).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        {[...Array(5)].map((_, i) => (
                          <Star 
                            key={i} 
                            className={`w-4 h-4 ${i < job.transporter_rating ? 'text-yellow-400 fill-current' : 'text-gray-300'}`} 
                          />
                        ))}
                      </div>
                    </div>
                    <p className="text-gray-700">{job.transporter_review_comment}</p>
                  </div>
                ))}
                
                {myJobs.filter(job => job.transporter_rating).length === 0 && (
                  <div className="text-center py-8 text-gray-500">
                    <Star className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                    <p>Ainda sem avaliações.</p>
                    <p className="text-sm">Complete mais entregas para receber feedback dos clientes!</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab: Suporte */}
        <TabsContent value="support">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MessageSquare className="w-5 h-5" />
                  Suporte ao Transportador
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <Button className="w-full justify-start">
                    <Phone className="w-4 h-4 mr-2" />
                    Contacto Telefónico: +351 800 123 456
                  </Button>
                  <Button variant="outline" className="w-full justify-start">
                    <MessageSquare className="w-4 h-4 mr-2" />
                    Chat Online
                  </Button>
                  <Button variant="outline" className="w-full justify-start">
                    <FileText className="w-4 h-4 mr-2" />
                    FAQ - Perguntas Frequentes
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Dicas para Melhorar o Ranking</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 text-sm">
                  <div className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-green-500 mt-0.5" />
                    <span>Aceite entregas rapidamente (menos de 5 minutos)</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-green-500 mt-0.5" />
                    <span>Cumpra sempre os prazos de entrega</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-green-500 mt-0.5" />
                    <span>Mantenha comunicação com o cliente</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-green-500 mt-0.5" />
                    <span>Tire fotos da entrega como comprovativo</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-green-500 mt-0.5" />
                    <span>Mantenha os seus preços competitivos</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Tab: Documentos (CORRIGIDOS) */}
        <TabsContent value="documents">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="w-5 h-5" />
                Documentos Obrigatórios
              </CardTitle>
              <CardDescription>
                <strong>Obrigatório para todos os transportadores:</strong> Seguro RC e Carta de Condução válidos. O seguro de transporte de mercadorias será pedido ao adicionar cada veículo.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-6">
                  <div>
                    <Label className="flex items-center gap-2 font-semibold">
                      <Shield className="w-4 h-4" />
                      Seguro de Responsabilidade Civil *
                    </Label>
                    <div className="flex items-center gap-4 mt-2">
                      <Input 
                        type="file" 
                        accept=".pdf,.jpg,.jpeg,.png" 
                        onChange={(e) => handleDocumentUpload('civil_liability', e.target.files[0])}
                        disabled={uploadingDoc === 'civil_liability'}
                      />
                      {uploadingDoc === 'civil_liability' && (
                        <div className="animate-spin w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full"></div>
                      )}
                      {user.civil_liability_url && ( 
                        <CheckCircle className="w-5 h-5 text-green-500" />
                      )}
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      Cobertura mínima: €500.000 para danos a terceiros
                    </p>
                  </div>

                  <div>
                    <Label className="flex items-center gap-2 font-semibold">
                      <FileText className="w-4 h-4" />
                      Carta de Condução *
                    </Label>
                    <div className="flex items-center gap-4 mt-2">
                      <Input 
                        type="file" 
                        accept=".pdf,.jpg,.jpeg,.png" 
                        onChange={(e) => handleDocumentUpload('license', e.target.files[0])}
                        disabled={uploadingDoc === 'license'}
                      />
                      {uploadingDoc === 'license' && (
                        <div className="animate-spin w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full"></div>
                      )}
                      {user.license_url && ( 
                        <CheckCircle className="w-5 h-5 text-green-500" />
                      )}
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      Categoria B para carrinhas, C para camiões
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  {user.civil_liability_url && user.license_url ? (
                    <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                      <h4 className="font-semibold text-green-800 flex items-center gap-2">
                        <CheckCircle className="w-5 h-5" />
                        Documentação Completa ✅
                      </h4>
                      <p className="text-sm text-green-700 mt-1">
                        Todos os documentos obrigatórios foram submetidos.
                      </p>
                      <div className="mt-3 space-y-1 text-xs text-green-600">
                        <p>✓ Seguro RC válido</p>
                        <p>✓ Carta de condução válida</p>
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                      <h4 className="font-semibold text-red-800 flex items-center gap-2">
                        <AlertTriangle className="w-5 h-5" />
                        Documentação Incompleta
                      </h4>
                      <p className="text-sm text-red-700 mt-1">
                        Submeta todos os documentos obrigatórios para poder receber entregas.
                      </p>
                    </div>
                  )}

                  <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                    <h4 className="font-semibold text-blue-800">📋 Importante</h4>
                    <ul className="text-sm text-blue-700 mt-2 space-y-1">
                      <li>• Renove documentos antes da expiração</li>
                      <li>• Sem documentos válidos = sem entregas</li>
                      <li>• Verificação feita automaticamente</li>
                      <li>• Notificação 30 dias antes do vencimento</li>
                    </ul>
                  </div>

                  <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                    <h4 className="font-semibold text-yellow-800">⚡ Próximos Vencimentos</h4>
                    <div className="text-sm text-yellow-700 mt-2 space-y-1">
                      <div className="flex justify-between">
                        <span>Seguro RC:</span>
                        <span className="font-semibold">15/06/2025</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Carta de Condução:</span>
                        <span className="font-semibold">22/08/2027</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Diálogo de Detalhes da Entrega */}
      {selectedJob && (
        <Dialog open={!!selectedJob} onOpenChange={() => setSelectedJob(null)}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Detalhes da Entrega #{selectedJob.order_number}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Endereço de Entrega</Label>
                  <p className="font-medium">{selectedJob.delivery_address}</p>
                </div>
                <div>
                  <Label>Valor da Entrega</Label>
                  <p className="text-lg font-bold text-green-600">
                    €{selectedJob.delivery_cost?.toFixed(2)}
                  </p>
                </div>
                <div>
                  <Label>Distância</Label>
                  <p>{selectedJob.distance_km || 'N/A'} km</p>
                </div>
                <div>
                  <Label>Peso Estimado</Label>
                  <p>{selectedJob.estimated_weight_kg || 'N/A'} kg</p>
                </div>
              </div>
              
              {selectedJob.delivery_details && (
                <div>
                  <Label>Requisitos Especiais</Label>
                  <div className="flex gap-2 mt-1 flex-wrap">
                    {selectedJob.delivery_details.needs_crane && (
                      <Badge className="bg-orange-100 text-orange-800">Grua necessária</Badge>
                    )}
                    {selectedJob.delivery_details.needs_helpers > 0 && (
                      <Badge className="bg-blue-100 text-blue-800">
                        {selectedJob.delivery_details.needs_helpers} ajudante(s)
                      </Badge>
                    )}
                    {!selectedJob.delivery_details.truck_accessible && (
                      <Badge className="bg-red-100 text-red-800">Só carrinha</Badge>
                    )}
                    {selectedJob.delivery_details.specialization_required && (
                        <Badge className="bg-purple-100 text-purple-800">
                            Especialidade: {selectedJob.delivery_details.specialization_required}
                        </Badge>
                    )}
                    {selectedJob.delivery_details.requires_tipper_truck && (
                        <Badge className="bg-yellow-100 text-yellow-800">Báscula necessária</Badge>
                    )}
                  </div>
                </div>
              )}
              
              <div className="flex gap-3 pt-4">
                <Button 
                  onClick={() => {
                    handleJobAction(selectedJob.id, 'accept');
                    setSelectedJob(null);
                  }}
                  className="bg-green-600 hover:bg-green-700"
                >
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Aceitar Entrega
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => setSelectedJob(null)}
                >
                  Fechar
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

// Novo componente para o formulário do perfil
function ProfileForm({ initialProfile, onSave }) {
    const [profileData, setProfileData] = useState(initialProfile);
    const [imagePreview, setImagePreview] = useState(initialProfile.profile_image_url);

    useEffect(() => {
      // Update local state if initialProfile changes (e.g., after save and re-fetch)
      setProfileData(initialProfile);
      setImagePreview(initialProfile.profile_image_url);
    }, [initialProfile]);

    const handleInputChange = (field, value) => {
        setProfileData(prev => ({...prev, [field]: value}));
    };

    const handleImageChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setProfileData(prev => ({ ...prev, new_image: file }));
            setImagePreview(URL.createObjectURL(file));
        }
    };
    
    const handleSubmit = (e) => {
        e.preventDefault();
        onSave(profileData);
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-6">
            <div className="flex items-center gap-6">
                <div className="w-24 h-24 rounded-full bg-gray-100 overflow-hidden flex-shrink-0 flex items-center justify-center">
                    {imagePreview ? (
                        <img src={imagePreview} alt="Profile" className="w-full h-full object-cover" />
                    ) : (
                        <UserIcon className="w-12 h-12 text-gray-400" />
                    )}
                </div>
                <div>
                    <Label htmlFor="profile-image">Foto de Perfil ou Logótipo</Label>
                    <Input id="profile-image" type="file" onChange={handleImageChange} accept="image/*" />
                    <p className="text-xs text-gray-500 mt-1">Recomendado: 200x200px</p>
                </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <Label>Nome Público</Label>
                    <Input value={profileData.public_name || ''} onChange={(e) => handleInputChange('public_name', e.target.value)} />
                </div>
                 <div>
                    <Label>Cidade Principal de Operação</Label>
                    <Input value={profileData.city || ''} onChange={(e) => handleInputChange('city', e.target.value)} placeholder="Lisboa" />
                </div>
            </div>
            <Button type="submit">Guardar Perfil</Button>
        </form>
    );
}
